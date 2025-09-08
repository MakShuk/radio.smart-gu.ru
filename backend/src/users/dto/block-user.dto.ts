import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class BlockUserDto {
  @ApiProperty({ description: 'Заблокировать (true) или разблокировать (false) пользователя' })
  @IsBoolean()
  isBlocked!: boolean;
}
