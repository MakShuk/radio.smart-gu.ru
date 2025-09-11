import { spawn, ChildProcessWithoutNullStreams } from 'child_process';
import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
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
    const configuredSource = sourceUri ?? this.configService.get<string>('AUDIO_SOURCE');
    const input = this.normalizeSource(configuredSource);
    for (const br of this.bitrates) {
      if (this.processes.has(br)) continue;
      const dir = path.join(this.outputRoot, String(br));
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      this.spawnFfmpegForBitrate(input, br, dir);
    }
  }

  private spawnFfmpegForBitrate(input: string, bitrate: Bitrate, outDir: string): void {
    const hlsFlagsBase = 'independent_segments+append_list+split_by_time+temp_file';
    const hlsFlags = this.hlsDeleteSegments ? `${hlsFlagsBase}+delete_segments` : hlsFlagsBase;

    const args = [
      '-nostdin',
      '-re',
      '-stream_loop', '-1',
      '-i', input,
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

    // Лог PID только после успешного запуска процесса
    child.once('spawn', () => {
      this.logger.log(`Spawned ffmpeg for ${bitrate} kbps, pid=${child.pid}`);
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
      if (data.includes('frame=')) return;
      this.logger.verbose(data.trim());
    });
    child.on('exit', (code, signal) => {
      this.logger.warn(`ffmpeg ${bitrate} exited code=${code} signal=${signal}`);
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
}


