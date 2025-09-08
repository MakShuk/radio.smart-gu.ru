import { applyDecorators } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString } from 'class-validator';
import * as DOMPurify from 'isomorphic-dompurify';

/**
 * Функция для очистки строки от потенциально опасного содержимого
 * Удаляет HTML теги, скрипты и другие XSS векторы
 */
function sanitizeString(value: string): string {
  if (typeof value !== 'string') {
    return value;
  }

  // Базовая очистка от HTML тегов и скриптов
  let sanitized = DOMPurify.sanitize(value, {
    ALLOWED_TAGS: [], // Не разрешаем никаких HTML тегов
    ALLOWED_ATTR: [], // Не разрешаем никаких атрибутов
    KEEP_CONTENT: true, // Сохраняем текстовое содержимое
  });

  // Дополнительная очистка от потенциально опасных символов
  sanitized = sanitized
    .replace(/[<>]/g, '') // Удаляем оставшиеся угловые скобки
    .replace(/javascript:/gi, '') // Удаляем javascript: протокол
    .replace(/on\w+\s*=/gi, '') // Удаляем event handlers (onclick, onload, etc.)
    .replace(/data:/gi, '') // Удаляем data: протокол
    .trim(); // Убираем лишние пробелы

  return sanitized;
}

/**
 * Функция для очистки имени пользователя
 * Более строгая очистка для usernames
 */
function sanitizeUsername(value: string): string {
  if (typeof value !== 'string') {
    return value;
  }

  // Разрешаем только буквы, цифры, подчеркивания и дефисы
  return value
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .trim()
    .toLowerCase();
}

/**
 * Декоратор для очистки строковых полей от XSS
 * Применяет DOMPurify для удаления потенциально опасного содержимого
 */
export function SanitizeString() {
  return applyDecorators(
    IsString(),
    Transform(({ value }: { value: any }) => sanitizeString(value)),
  );
}

/**
 * Декоратор для очистки имени пользователя
 * Более строгая очистка, разрешает только безопасные символы
 */
export function SanitizeUsername() {
  return applyDecorators(
    IsString(),
    Transform(({ value }: { value: any }) => sanitizeUsername(value)),
  );
}

/**
 * Декоратор для API документации безопасного строкового поля
 */
export function SafeStringApiProperty(description: string, example?: string) {
  return ApiProperty({
    description: `${description} (автоматически очищается от XSS)`,
    example: example || 'Безопасная строка',
  });
}

/**
 * Декоратор для API документации безопасного имени пользователя
 */
export function SafeUsernameApiProperty() {
  return ApiProperty({
    description: 'Имя пользователя (только буквы, цифры, _ и -, автоматически очищается)',
    example: 'john_doe',
    pattern: '^[a-zA-Z0-9_-]+$',
  });
}

/**
 * Функция для очистки email адреса
 * Удаляет потенциально опасные символы, сохраняя валидный email формат
 */
function sanitizeEmail(value: string): string {
  if (typeof value !== 'string') {
    return value;
  }

  // Базовая очистка от HTML и скриптов
  let sanitized = DOMPurify.sanitize(value, {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
    KEEP_CONTENT: true,
  });

  // Удаляем потенциально опасные символы, сохраняя email формат
  sanitized = sanitized
    .replace(/[<>]/g, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .replace(/data:/gi, '')
    .trim()
    .toLowerCase(); // Email обычно case-insensitive

  return sanitized;
}

/**
 * Декоратор для очистки email полей
 * Применяет sanitization перед валидацией email
 */
export function SanitizeEmail() {
  return applyDecorators(Transform(({ value }: { value: any }) => sanitizeEmail(value)));
}
