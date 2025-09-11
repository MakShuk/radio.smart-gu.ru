/**
 * next.config.js — основной файл конфигурации для Next.js.
 *
 * Зачем он нужен:
 * 1. Позволяет настраивать поведение Next.js проекта (например, маршрутизацию, оптимизацию, поддержку плагинов и др.).
 * 2. Здесь можно включать или отключать экспериментальные функции, добавлять алиасы, изменять параметры сборки и т.д.
 * 3. Этот файл автоматически подхватывается Next.js при запуске dev-сервера или сборке проекта.
 *
 * Подробнее: https://nextjs.org/docs/app/building-your-application/configuring/next-config-js
 */

/**
 * Данная конфигурация настраивает безопасность и заголовки для Next.js приложения.
 */

// Импортируем конфигурацию безопасности
const path = require('path');
const fs = require('fs');

// Читаем конфигурацию безопасности напрямую
const securityConfig = {
  csp: {
    directives: {
      "default-src": ["'self'"],
      "script-src": [
        "'self'",
        "'unsafe-inline'",
        "'unsafe-eval'",
        "https://cdn.jsdelivr.net",
        "https://unpkg.com",
      ],
      "style-src": [
        "'self'",
        "'unsafe-inline'",
        "https://fonts.googleapis.com",
        "https://cdn.jsdelivr.net",
      ],
      "font-src": ["'self'", "https://fonts.gstatic.com"],
      "img-src": ["'self'", "data:", "https:", "http:", "blob:"],
      "media-src": [
        "'self'",
        "blob:",
        "data:",
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:5686",
      ],
      "worker-src": ["'self'", "blob:"],
      "connect-src": [
        "'self'",
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:5686",
        "https://api.github.com",
      ],
      "frame-ancestors": ["'none'"],
      "base-uri": ["'self'"],
      "form-action": ["'self'"],
    },
  },
  headers: {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "X-XSS-Protection": "1; mode=block",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  },
};

// Дополнительные источники для connect-src из переменных окружения
const extraConnectSrc = [];
if (process.env.NEXT_PUBLIC_EXTRA_CONNECT_SRC) {
  process.env.NEXT_PUBLIC_EXTRA_CONNECT_SRC.split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .forEach((u) => extraConnectSrc.push(u.replace(/\/$/, "")));
}

// Утилита для построения CSP строки
function buildCSPString(csp) {
  return Object.entries(csp.directives)
    .map(([key, values]) => `${key} ${values.join(" ")}`)
    .join("; ");
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    // Временно игнорируем ESLint во время сборки, чтобы предупреждения не блокировали build
    ignoreDuringBuilds: true,
  },
  // Разрешаем запросы к dev-ресурсам Next.js из указанных источников (только в dev)
  // Подробнее: https://nextjs.org/docs/app/api-reference/config/next-config-js/allowedDevOrigins
  allowedDevOrigins: [
    'localhost',
    '127.0.0.1',
    // Разрешаем локальный доступ по сети (пример из предупреждения)
    '192.168.0.12',
  ],
  // headers — асинхронная функция, возвращающая массив правил для добавления HTTP-заголовков к маршрутам
  async headers() {
    // Используем централизованную конфигурацию безопасности
    // Добавляем дополнительные источники для connect-src
    const cspConfig = {
      ...securityConfig.csp,
      directives: {
        ...securityConfig.csp.directives,
        "connect-src": (() => {
          const base = [
            ...securityConfig.csp.directives["connect-src"],
            ...extraConnectSrc,
          ];
          // В dev-разработке разрешаем подключения к локальным dev-оригинам (HTTP/WS)
          if (process.env.NODE_ENV === "development") {
            const devHosts = ["localhost", "127.0.0.1", "192.168.0.12"];
            const devSources = devHosts.flatMap((h) => [
              `http://${h}:*`,
              `ws://${h}:*`,
            ]);
            return [...base, ...devSources];
          }
          return base;
        })(),
      }
    };
    
    const cspValue = buildCSPString(cspConfig);

    return [
      {
        // CSP и security заголовки для всех страниц
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: cspValue,
          },
          ...Object.entries(securityConfig.headers).map(([key, value]) => ({
            key,
            value,
          })),
        ],
      },
    ];
  },
};

module.exports = nextConfig;
