import { Controller, Get, Header, HttpCode, Req } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';

import { Public } from 'decorators/custom.decorator';

import { MetadataService } from './metadata.service';
import { ListenersService } from './listeners.service';

@ApiTags('Public API')
@Controller('api')
export class MetadataController {
  constructor(
    private readonly metadataService: MetadataService,
    private readonly listenersService: ListenersService,
  ) {}

  @Public()
  @Get('current-track')
  @HttpCode(200)
  @Header('Cache-Control', 'public, max-age=3, s-maxage=3, stale-while-revalidate=5')
  @ApiOperation({ summary: 'Текущий трек' })
  @ApiOkResponse({ description: 'Информация о текущем треке' })
  getCurrentTrack() {
    return this.metadataService.getCurrentTrack();
  }

  @Public()
  @Get('playlist')
  @HttpCode(200)
  @Header('Cache-Control', 'public, max-age=5, s-maxage=5, stale-while-revalidate=10')
  @ApiOperation({ summary: 'Текущий плейлист/расписание (MVP статичное)' })
  @ApiOkResponse({ description: 'Список ближайших треков' })
  getPlaylist() {
    // MVP: заглушка. Можно позже подключить к TranscodeService/источнику расписания
    const current = this.metadataService.getCurrentTrack();
    return {
      now: current,
      next: [],
    };
  }

  @Public()
  @Get('listeners')
  @HttpCode(200)
  @Header('Cache-Control', 'public, max-age=3, s-maxage=3, stale-while-revalidate=5')
  @ApiOperation({ summary: 'Количество активных слушателей' })
  @ApiOkResponse({ description: 'Текущий счётчик слушателей' })
  getListeners(@Req() req: Request) {
    const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip || '';
    this.listenersService.record(ip);
    return { count: this.listenersService.getActiveCount() };
  }
}


