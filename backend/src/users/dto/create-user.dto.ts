import { ApiProperty } from '@nestjs/swagger';
import { IsEmail } from 'class-validator';

import {
  IsStrongPassword,
  PasswordApiProperty,
} from '../../decorators/password-validation.decorator';
import {
  SanitizeUsername,
  SafeUsernameApiProperty,
  SanitizeEmail,
} from '../../decorators/sanitization.decorator';

export class CreateUserDto {
  @SafeUsernameApiProperty()
  @SanitizeUsername()
  username!: string;

  @ApiProperty({
    description: 'Email пользователя (автоматически очищается от XSS)',
    example: 'john@example.com',
  })
  @SanitizeEmail()
  @IsEmail()
  email!: string;

  @PasswordApiProperty()
  @IsStrongPassword()
  password!: string;
}
