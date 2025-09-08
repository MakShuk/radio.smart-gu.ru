/**
 * Утилиты для работы с конфигурацией
 * Базовые вспомогательные функции
 */

/**
 * Проверяет, является ли текущее окружение продакшеном
 */
export function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

/**
 * Проверяет, является ли текущее окружение разработкой
 */
export function isDevelopment(): boolean {
  return process.env.NODE_ENV === "development";
}
