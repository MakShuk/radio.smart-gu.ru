import { ApiProperty } from '@nestjs/swagger';
import { IsEmail } from 'class-validator';

import {
  IsStrongPassword,
  PasswordApiProperty,
} from '../../decorators/password-validation.decorator';
import { SanitizeEmail } from '../../decorators/sanitization.decorator';

export class SignInDto {
  @ApiProperty({
    example: 'john@example.com',
    description: 'Email пользователя (автоматически очищается от XSS)',
  })
  @SanitizeEmail()
  @IsEmail()
  email!: string;

  @PasswordApiProperty()
  @IsStrongPassword()
  password!: string;
}
