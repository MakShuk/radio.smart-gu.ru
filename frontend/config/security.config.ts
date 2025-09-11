/**
 * Конфигурация безопасности
 */

import { envConfig } from "./env.config";

export const securityConfig = {
  // Content Security Policy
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
      "media-src": ["'self'", "blob:", "data:"],
      "worker-src": ["'self'", "blob:"],
      "connect-src": [
        "'self'",
        envConfig.API_BASE_URL,
        "https://api.github.com",
        // Dev-only источники для локальной разработки
        ...(envConfig.IS_DEVELOPMENT
          ? [
              "http://localhost:*",
              "ws://localhost:*",
              "http://127.0.0.1:*",
              "ws://127.0.0.1:*",
              "http://192.168.0.12:*",
              "ws://192.168.0.12:*",
            ]
          : []),
      ],
      "frame-ancestors": ["'none'"],
      "base-uri": ["'self'"],
      "form-action": ["'self'"],
    },
  },

  // Защищенные маршруты
  protectedRoutes: [
    "/dashboard",
    "/admin",
    "/profile",
    "/settings",
    "/api/protected",
  ],

  // Публичные маршруты (доступны без авторизации)
  publicRoutes: [
    "/",
    "/login",
    "/about",
    "/contact",
    "/api/auth/login",
    "/api/health",
  ],

  // Security headers
  headers: {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "X-XSS-Protection": "1; mode=block",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  },

  // Настройки сессии
  session: {
    maxAge: 30 * 24 * 60 * 60, // 30 дней
    secure: envConfig.IS_PRODUCTION,
    httpOnly: true,
    sameSite: "lax" as const,
  },
};
