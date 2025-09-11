import { Module } from '@nestjs/common';
import { TranscodeModule } from 'transcode/transcode.module';

import { HlsController } from 'hls/hls.controller';
import { HlsService } from 'hls/hls.service';

@Module({
  imports: [TranscodeModule],
  controllers: [HlsController],
  providers: [HlsService],
  exports: [HlsService],
})
export class HlsModule {}


