import { Body, Controller, Get, Header, HttpCode, Param, Post, Res } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { ApiOkResponse, ApiOperation, ApiProduces, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import * as fs from 'fs';
import * as path from 'path';

import { Public } from '../decorators/custom.decorator';
import { HlsService } from './hls.service';
import { MasterPlaylistOptions, MediaPlaylistOptions, HlsBitrate, SegmentInfo, SetPlaylistDto, SetSingleDto } from './hls.types';
import { TranscodeService } from 'transcode/transcode.service';
import { MetadataService } from 'metadata/metadata.service';
import { ListenersService } from 'metadata/listeners.service';

@ApiTags('HLS')
@SkipThrottle()
@Controller('hls')
export class HlsController {
  
  constructor(
    private readonly hlsService: HlsService,
    private readonly transcodeService: TranscodeService,
    private readonly metadataService: MetadataService,
    private readonly listenersService: ListenersService,
  ) {}

  @Public()
  @Get('master.m3u8')
  @HttpCode(200)
  @Header('Content-Type', 'application/vnd.apple.mpegurl')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'LL-HLS мастер-плейлист', description: 'Возвращает master.m3u8 с вариантами 64/128/192 kbps (AAC).' })
  @ApiProduces('application/vnd.apple.mpegurl')
  @ApiOkResponse({ description: 'Успех. Текст M3U8.', type: String })
  getMaster(): string {
    const options: MasterPlaylistOptions = {
      baseUrl: '/hls',
      lowLatency: false,
      allowCache: false,
      independentSegments: true,
      variants: [
        { bitrateKbps: 64, averageBandwidth: 64000, peakBandwidth: 70400, codecs: 'mp4a.40.2' },
        { bitrateKbps: 128, averageBandwidth: 128000, peakBandwidth: 140800, codecs: 'mp4a.40.2' },
        { bitrateKbps: 192, averageBandwidth: 192000, peakBandwidth: 211200, codecs: 'mp4a.40.2' },
      ],
    };
    return this.hlsService.generateMasterPlaylist(options);
  }

  @Public()
  @Get(':br/index.m3u8')
  @HttpCode(200)
  @Header('Content-Type', 'application/vnd.apple.mpegurl')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'LL-HLS медиа‑плейлист', description: 'Возвращает index.m3u8 c частичными сегментами (#EXT-X-PART).' })
  @ApiProduces('application/vnd.apple.mpegurl')
  @ApiOkResponse({ description: 'Успех. Текст M3U8.', type: String })
  async getIndex(@Param('br') br: string): Promise<string> {
    const bitrate = Number(br) as HlsBitrate;
    await this.transcodeService.ensureStarted();
    const recent = this.transcodeService.listRecentSegments(bitrate, 6);
    const parseSeq = (file: string) => {
      const m = file.match(/seg-(\d+)\.m4s$/);
      return m ? Number(m[1]) : 0;
    };
    const now = Date.now();
    const segments: SegmentInfo[] = recent.map((f, idx) => {
      const seq = parseSeq(f);
      const startMs = now - Math.max(0, recent.length - 1 - idx) * 1000;
      return {
        sequenceNumber: seq,
        duration: 1.0,
        uri: `/hls/${bitrate}/${f}`,
        programDateTimeIso: new Date(startMs).toISOString(),
      };
    });

    const mediaSequence = segments.length ? segments[0].sequenceNumber : Math.floor(Date.now() / 1000);

    const options: MediaPlaylistOptions = {
      bitrateKbps: bitrate,
      targetDuration: 1,
      partTargetDuration: 0.333,
      mediaSequence,
      allowCache: false,
      independentSegments: true,
      version: 7,
      playlistType: 'LIVE',
      mapUri: `/hls/${bitrate}/init.m4s`,
      segments,
      dateRanges: this.metadataService.buildDateRangesForSegments(segments),
    };
    return this.hlsService.generateMediaPlaylist(options);
  }

  @Public()
  @Post('playlist')
  @HttpCode(204)
  @ApiOperation({ summary: 'Установить JSON-плейлист', description: 'Принимает список треков (пути/URL). Перезапускает трансляцию на основе concat.' })
  async postPlaylist(@Body() dto: SetPlaylistDto): Promise<void> {
    const uris = Array.isArray(dto?.tracks) ? dto.tracks.map((t) => t.uri).filter(Boolean) : [];
    await this.transcodeService.applyPlaylistAndRestart(uris, dto?.loop ?? true);
  }

  @Public()
  @Post('single')
  @HttpCode(204)
  @ApiOperation({ summary: 'Установить одиночный источник', description: 'Меняет источник аудио и перезапускает трансляцию.' })
  async postSingle(@Body() dto: SetSingleDto): Promise<void> {
    await this.transcodeService.setSingleSourceAndRestart(dto?.uri, dto?.loop ?? true);
  }

  @Public()
  @Get(':br/init.m4s')
  @HttpCode(200)
  @Header('Content-Type', 'video/iso.segment')
  @Header('Cache-Control', 'public, max-age=60, s-maxage=60, stale-while-revalidate=120')
  @ApiOperation({ summary: 'CMAF init сегмент', description: 'Возвращает init.m4s для выбранного битрейта.' })
  @ApiProduces('video/iso.segment')
  async getInit(@Param('br') br: string, @Res() res: Response) {
    const bitrate = Number(br) as HlsBitrate;
    await this.transcodeService.ensureStarted();
    const filePath = this.transcodeService.getInitSegmentPath(bitrate);
    let resolvedPath = filePath;
    if (!fs.existsSync(resolvedPath)) {
      const backendRoot = process.cwd();
      const repoRoot = path.resolve(backendRoot, '..');

      const candidates = [
        path.resolve(backendRoot, `init_${bitrate}.m4s`),
        path.resolve(backendRoot, 'init.m4s'),
        path.resolve(repoRoot, `init_${bitrate}.m4s`),
        path.resolve(backendRoot, 'init_64.m4s'),
        path.resolve(repoRoot, 'init_64.m4s'),
        path.resolve(repoRoot, 'init.m4s'),
      ];

      const found = candidates.find((p) => fs.existsSync(p));
      if (found) {
        resolvedPath = found;
      } else {
        return res.status(404).send('init segment not found');
      }
    }
    return res.sendFile(resolvedPath, { headers: { 'Content-Type': 'video/iso.segment' } });
  }

  @Public()
  @Get(':br/:file')
  @HttpCode(200)
  @Header('Content-Type', 'video/iso.segment')
  @Header('Cache-Control', 'public, max-age=1, s-maxage=1, stale-while-revalidate=5')
  @ApiOperation({ summary: 'Сегмент fMP4/HLS', description: 'Возвращает сегмент m4s.' })
  @ApiProduces('video/iso.segment')
  async getSegment(@Param('br') br: string, @Param('file') file: string, @Res() res: Response) {
    const bitrate = Number(br) as HlsBitrate;
    await this.transcodeService.ensureStarted();
    const filePath = this.transcodeService.getSegmentPath(bitrate, file);
    if (!fs.existsSync(filePath)) {
      return res.status(404).send('segment not found');
    }
    // Регистрируем слушателя по IP на запросе сегмента
    // В реальности лучше трекать по /master.m3u8 и /index.m3u8, но сегменты приходят чаще
    // и надёжнее отражают активное воспроизведение.
    const ip = (res.req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || res.req.ip || '';
    this.listenersService.record(ip);
    return res.sendFile(filePath, { headers: { 'Content-Type': 'video/iso.segment' } });
  }
}


