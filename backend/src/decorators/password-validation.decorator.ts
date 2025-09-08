import { applyDecorators } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength, Matches } from 'class-validator';

/**
 * Декоратор для валидации паролей
 * Объединяет все правила валидации пароля в один декоратор
 *
 * Правила валидации:
 * - Минимум 8 символов
 * - Должен содержать строчные буквы (a-z)
 * - Должен содержать заглавные буквы (A-Z)
 * - Должен содержать цифры (0-9)
 */
export function IsStrongPassword() {
  return applyDecorators(
    IsString(),
    MinLength(8),
    Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
      message: 'Пароль должен содержать заглавные, строчные буквы и цифры',
    }),
  );
}

/**
 * Декоратор для API документации пароля
 * Используется вместе с @IsStrongPassword() для Swagger документации
 */
export function PasswordApiProperty() {
  return ApiProperty({
    description:
      'Пароль пользователя (минимум 8 символов, должен содержать заглавные, строчные буквы и цифры)',
    example: 'Password123',
    minLength: 8,
  });
}
