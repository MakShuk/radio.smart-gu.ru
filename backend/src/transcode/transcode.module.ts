import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { TranscodeService } from './transcode.service';

@Module({
  imports: [ConfigModule],
  providers: [TranscodeService],
  exports: [TranscodeService],
})
export class TranscodeModule {}


