/**
 * Централизованная обработка переменных окружения
 */

export const envConfig = {
  // API настройки
  API_BASE_URL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:5686",
  API_TIMEOUT: parseInt(process.env.NEXT_PUBLIC_API_TIMEOUT || "10000"),

  // Функциональные настройки
  ENABLE_API_LOGGING: process.env.NEXT_PUBLIC_ENABLE_API_LOGGING === "true",
  ENABLE_DEBUG_MODE: process.env.NEXT_PUBLIC_DEBUG_MODE === "true",

  // Окружение
  NODE_ENV: process.env.NODE_ENV || "development",
  IS_PRODUCTION: process.env.NODE_ENV === "production",
  IS_DEVELOPMENT: process.env.NODE_ENV === "development",

  // Сетевые настройки
  FRONTEND_PORT: parseInt(process.env.FRONTEND_PORT || "2998"),
  BACKEND_PORT: parseInt(process.env.BACKEND_PORT || "5686"),
};
