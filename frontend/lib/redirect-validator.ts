/**
 * Утилита для валидации redirect URL
 * Предотвращает Open Redirect атаки
 */

import { securityConfig } from "@/config/security.config";

// Используем разрешенные пути из конфигурации
const ALLOWED_REDIRECT_PATHS = [
  ...securityConfig.protectedRoutes,
  ...securityConfig.publicRoutes,
  "/profile",
  "/dashboard",
  "/admin",
  "/settings",
  "/login",
  "/register",
  "/",
];

// Список разрешенных доменов (если нужно разрешить внешние redirects)
const ALLOWED_DOMAINS: string[] = [
  // Добавить только проверенные домены если нужно
  // 'trusted-domain.com'
];

/**
 * Проверяет, является ли URL безопасным для redirect
 * @param url - URL для проверки
 * @returns true если URL безопасен, false иначе
 */
function isValidRedirectUrl(url: string): boolean {
  try {
    // Проверяем пустую строку
    if (!url || url.trim() === "") {
      return false;
    }

    // Удаляем ведущие и завершающие пробелы
    const trimmedUrl = url.trim();

    // Проверяем на вредоносные протоколы
    const dangerousProtocols = [
      "javascript:",
      "data:",
      "vbscript:",
      "file:",
      "ftp:",
    ];
    const lowerUrl = trimmedUrl.toLowerCase();

    for (const protocol of dangerousProtocols) {
      if (lowerUrl.startsWith(protocol)) {
        return false;
      }
    }

    // Если это относительный путь (начинается с /)
    if (trimmedUrl.startsWith("/")) {
      // Проверяем, что это не попытка перейти на другой домен (//example.com)
      if (trimmedUrl.startsWith("//")) {
        return false;
      }

      // Проверяем path в whitelist
      const pathOnly = trimmedUrl.split("?")[0].split("#")[0];

      return ALLOWED_REDIRECT_PATHS.includes(pathOnly);
    }

    // Если это абсолютный URL
    if (trimmedUrl.startsWith("http://") || trimmedUrl.startsWith("https://")) {
      // Парсим URL
      const parsedUrl = new URL(trimmedUrl);

      // Проверяем домен в whitelist
      return ALLOWED_DOMAINS.includes(parsedUrl.hostname);
    }

    // Все остальные случаи считаем небезопасными
    return false;
  } catch (error) {
    // Если произошла ошибка парсинга, считаем URL небезопасным
    return false;
  }
}

/**
 * Проверяет и очищает redirect параметр от потенциально опасных значений
 * @param redirectParam - значение redirect параметра
 * @returns очищенное значение или null если небезопасно
 */
export function sanitizeRedirectParam(
  redirectParam: string | null,
): string | null {
  if (!redirectParam) {
    return null;
  }

  const trimmed = redirectParam.trim();

  // Проверяем на безопасность
  if (isValidRedirectUrl(trimmed)) {
    return trimmed;
  }

  return null;
}
