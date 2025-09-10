import { Controller, Get, Header, HttpCode } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiProduces, ApiTags } from '@nestjs/swagger';

import { Public } from '../decorators/custom.decorator';
import { HlsService } from './hls.service';
import { MasterPlaylistOptions } from './hls.types';

@ApiTags('HLS')
@Controller('hls')
export class HlsController {
  constructor(private readonly hlsService: HlsService) {}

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
      lowLatency: true,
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
}


