import { Module } from '@nestjs/common';

import { MetadataService } from './metadata.service';
import { ListenersService } from './listeners.service';
import { MetadataController } from './metadata.controller';

@Module({
  controllers: [MetadataController],
  providers: [MetadataService, ListenersService],
  exports: [MetadataService, ListenersService],
})
export class MetadataModule {}


