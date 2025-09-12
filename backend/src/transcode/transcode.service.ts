import { spawn, ChildProcessWithoutNullStreams } from 'child_process';
import { Injectable, Logger, OnModuleDestroy, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as path from 'path';
import * as fs from 'fs';

type Bitrate = 64 | 128 | 192;

interface FfmpegProcessHandle {
  bitrate: Bitrate;
  process: ChildProcessWithoutNullStreams;
  startedAt: number;
}

@Injectable()
export class TranscodeService implements OnModuleDestroy {
  private readonly logger = new Logger(TranscodeService.name);
  private readonly outputRoot: string;
  private readonly segmentDurationSec: number;
  private readonly hlsListSize: number;
  private readonly hlsDeleteThreshold: number;
  private readonly hlsDeleteSegments: boolean;
  private readonly bitrates: Bitrate[] = [64, 128, 192];
  private readonly ffmpegPath: string;

  private readonly processes: Map<Bitrate, FfmpegProcessHandle> = new Map();

  // Input management
  private currentMode: 'single' | 'concat' = 'single';
  private currentSingleSource?: string;
  private playlistFilePath?: string;
  private loopInput = true;

  constructor(private readonly configService: ConfigService) {
    const configuredOutput = this.configService.get<string>('HLS_OUTPUT_DIR');
    this.outputRoot = configuredOutput
      ? (path.isAbsolute(configuredOutput) ? configuredOutput : path.resolve(process.cwd(), configuredOutput))
      : path.resolve(process.cwd(), 'storage', 'hls');
    this.segmentDurationSec = Number(this.configService.get<string>('HLS_SEGMENT_DURATION') || 1);
    this.hlsListSize = Number(this.configService.get<string>('HLS_LIST_SIZE') || 30);
    this.hlsDeleteThreshold = Number(this.configService.get<string>('HLS_DELETE_THRESHOLD') || 1);
    const deleteCfg = this.configService.get<string>('HLS_DELETE_SEGMENTS');
    this.hlsDeleteSegments = deleteCfg !== undefined
      ? ['1', 'true', 'yes', 'on'].includes(String(deleteCfg).toLowerCase())
      : true;
    this.ffmpegPath = this.configService.get<string>('FFMPEG_PATH') || 'ffmpeg';

    if (!fs.existsSync(this.outputRoot)) {
      fs.mkdirSync(this.outputRoot, { recursive: true });
    }
  }

  async ensureStarted(sourceUri?: string): Promise<void> {
    // Initialize default single source if not set
    if (!this.currentSingleSource) {
      this.currentSingleSource = this.normalizeSource(
        sourceUri ?? this.configService.get<string>('AUDIO_SOURCE'),
      );
    }
    const inputPath = this.getEffectiveInputPath();
    for (const br of this.bitrates) {
      if (this.processes.has(br)) continue;
      const dir = path.join(this.outputRoot, String(br));
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      this.spawnFfmpegForBitrate(inputPath, br, dir);
    }
  }

  private spawnFfmpegForBitrate(input: string, bitrate: Bitrate, outDir: string): void {
    const hlsFlagsBase = 'independent_segments+append_list+split_by_time+temp_file';
    const hlsFlags = this.hlsDeleteSegments ? `${hlsFlagsBase}+delete_segments` : hlsFlagsBase;

    const inputArgs = this.buildInputArgs(input);

    const args = [
      '-nostdin',
      '-re',
      ...inputArgs,
      '-vn',
      '-c:a', 'aac',
      '-b:a', `${bitrate}k`,
      '-ar', '44100',
      '-ac', '2',
      '-f', 'hls',
      '-hls_time', `${this.segmentDurationSec}`,
      '-hls_list_size', `${this.hlsListSize}`,
      '-hls_flags', hlsFlags,
      ...(this.hlsDeleteSegments && this.hlsDeleteThreshold > 0 ? ['-hls_delete_threshold', `${this.hlsDeleteThreshold}`] : []),
      '-hls_segment_type', 'fmp4',
      '-hls_fmp4_init_filename', 'init.m4s',
      '-hls_segment_filename', path.join(outDir, 'seg-%d.m4s'),
      path.join(outDir, 'index.m3u8'),
    ];

    const child = spawn(this.ffmpegPath, args, { stdio: 'pipe' });

    // Лог PID только после успешного запуска процесса (понижен до debug)
    child.once('spawn', () => {
      this.logger.debug(`Spawned ffmpeg for ${bitrate} kbps, pid=${child.pid}`);
      this.processes.set(bitrate, { bitrate, process: child, startedAt: Date.now() });
    });

    // Корректная обработка ошибок (в т.ч. ENOENT при отсутствии бинарника ffmpeg)
    child.once('error', (err: NodeJS.ErrnoException) => {
      const code = (err && (err as NodeJS.ErrnoException).code) || 'UNKNOWN';
      this.logger.error(`ffmpeg error for ${bitrate} kbps: ${code} ${err?.message ?? ''}`.trim());
      this.processes.delete(bitrate);
      if (code === 'ENOENT') {
        this.logger.error(
          'ffmpeg не найден. Установите ffmpeg и/или задайте переменную окружения FFMPEG_PATH с полным путем до бинарника.',
        );
        // Нет смысла немедленно перезапускать, пока не будет установлен ffmpeg
        return;
      }
      setTimeout(() => this.spawnFfmpegForBitrate(input, bitrate, outDir), 5000);
    });

    child.stderr.setEncoding('utf-8');
    child.stderr.on('data', (data: string) => {
      // Логируем только предупреждения и ошибки, остальное шум игнорируем
      const lines = data.split('\n');
      for (const raw of lines) {
        const line = raw.trim();
        if (!line) continue;
        const lower = line.toLowerCase();
        if (
          lower.includes('error') ||
          lower.includes('fatal') ||
          lower.includes('invalid') ||
          lower.includes('no such file') ||
          lower.includes('could not') ||
          lower.includes('connection refused') ||
          lower.includes('http error') ||
          lower.includes('server returned')
        ) {
          this.logger.error(`[ffmpeg ${bitrate}] ${line}`);
        } else if (lower.includes('warn')) {
          this.logger.warn(`[ffmpeg ${bitrate}] ${line}`);
        }
      }
    });
    child.on('exit', (code, signal) => {
      const message = `ffmpeg ${bitrate} exited code=${code} signal=${signal}`;
      if (signal === 'SIGTERM' || code === 0) {
        this.logger.debug(message);
      } else {
        this.logger.warn(message);
      }
      this.processes.delete(bitrate);
      // Простейший перезапуск с задержкой
      setTimeout(() => this.spawnFfmpegForBitrate(input, bitrate, outDir), 2000);
    });
  }

  private normalizeSource(source: string | undefined): string {
    if (!source) {
      return path.resolve(process.cwd(), 'audio', 'input.mp3');
    }
    try {
      // Если это валидный URL — возвращаем как есть
      // eslint-disable-next-line no-new
      new URL(source);
      return source;
    } catch {
      // Иначе трактуем как путь к файлу
      return path.isAbsolute(source) ? source : path.resolve(process.cwd(), source);
    }
  }

  getInitSegmentPath(bitrate: Bitrate): string {
    return path.join(this.outputRoot, String(bitrate), 'init.m4s');
  }

  getSegmentPath(bitrate: Bitrate, segmentFileName: string): string {
    return path.join(this.outputRoot, String(bitrate), segmentFileName);
  }

  listRecentSegments(bitrate: Bitrate, maxCount = 10): string[] {
    const dir = path.join(this.outputRoot, String(bitrate));
    if (!fs.existsSync(dir)) return [];
    const files = fs
      .readdirSync(dir)
      .filter((f) => f.startsWith('seg-') && f.endsWith('.m4s'))
      .sort((a, b) => {
        const na = Number((a.match(/seg-(\d+)\.m4s$/) || [])[1] || 0);
        const nb = Number((b.match(/seg-(\d+)\.m4s$/) || [])[1] || 0);
        return na - nb;
      });
    return files.slice(-maxCount);
  }

  onModuleDestroy() {
    for (const h of this.processes.values()) {
      try { h.process.kill('SIGTERM'); } catch {}
    }
    this.processes.clear();
  }

  // ===== Playlist / input control API =====

  async setPlaylist(uris: string[], loop = true): Promise<void> {
    if (!Array.isArray(uris) || uris.length === 0) {
      throw new BadRequestException('Playlist must contain at least one track');
    }

    const playlistDir = path.join(this.outputRoot, 'playlist');
    if (!fs.existsSync(playlistDir)) fs.mkdirSync(playlistDir, { recursive: true });
    const concatFile = path.join(playlistDir, 'concat.txt');

    const lines: string[] = [];
    for (const uri of uris) {
      const normalized = this.normalizeSource(uri);
      // ffmpeg concat demuxer expects: file '<path or URL>'
      lines.push(`file '${normalized.replace(/'/g, "'\\''")}'`);
    }
    fs.writeFileSync(concatFile, lines.join('\n') + '\n', { encoding: 'utf-8' });

    this.playlistFilePath = concatFile;
    this.currentMode = 'concat';
    this.loopInput = !!loop;
  }

  async applyPlaylistAndRestart(uris: string[], loop = true): Promise<void> {
    await this.setPlaylist(uris, loop);
    await this.restartAll();
  }

  async setSingleSourceAndRestart(uri: string, loop = true): Promise<void> {
    this.currentSingleSource = this.normalizeSource(uri);
    this.currentMode = 'single';
    this.loopInput = !!loop;
    await this.restartAll();
  }

  private getEffectiveInputPath(): string {
    if (this.currentMode === 'concat') {
      if (!this.playlistFilePath) {
        // Fallback to single if playlist path is missing
        this.currentMode = 'single';
      } else {
        return this.playlistFilePath;
      }
    }
    if (!this.currentSingleSource) {
      this.currentSingleSource = this.normalizeSource(this.configService.get<string>('AUDIO_SOURCE'));
    }
    return this.currentSingleSource!;
  }

  private buildInputArgs(input: string): string[] {
    const loopArgs = this.loopInput ? ['-stream_loop', '-1'] : [];
    if (this.currentMode === 'concat') {
      // Allow remote URLs inside concat file
      return [
        ...loopArgs,
        '-f', 'concat',
        '-safe', '0',
        '-protocol_whitelist', 'file,http,https,tcp,tls,crypto',
        '-i', input,
      ];
    }
    return [
      ...loopArgs,
      '-i', input,
    ];
  }

  private async restartAll(): Promise<void> {
    // Stop existing ffmpeg processes
    for (const handle of this.processes.values()) {
      try {
        handle.process.kill('SIGTERM');
      } catch {}
    }
    this.processes.clear();

    // Clear output directories to avoid stale segment numbering collisions
    for (const br of this.bitrates) {
      const dir = path.join(this.outputRoot, String(br));
      if (!fs.existsSync(dir)) continue;
      try {
        const files = fs.readdirSync(dir);
        for (const f of files) {
          try { fs.unlinkSync(path.join(dir, f)); } catch {}
        }
      } catch {}
    }

    // Start new ones
    const inputPath = this.getEffectiveInputPath();
    for (const br of this.bitrates) {
      const dir = path.join(this.outputRoot, String(br));
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      this.spawnFfmpegForBitrate(inputPath, br, dir);
    }
  }
}


