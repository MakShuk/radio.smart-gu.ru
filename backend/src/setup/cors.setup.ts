import { INestApplication } from '@nestjs/common';

/**
 * Настройка CORS с учётом окружения и ALLOWED_ORIGINS
 */
export function setupCors(app: INestApplication): void {
  const rawAllowedOrigins = process.env.ALLOWED_ORIGINS ?? '';
  const allowedOrigins = rawAllowedOrigins
    .split(',')
    .map(o => o.trim())
    .filter(Boolean);

  const originOption =
    allowedOrigins.length > 0
      ? function (
          origin: string | undefined,
          callback: (err: Error | null, allow?: boolean) => void,
        ) {
          if (!origin) {
            // Разрешаем запросы без Origin (например, от серверов/healthchecks)
            return callback(null, true);
          }
          if (allowedOrigins.includes(origin)) {
            return callback(null, true);
          }
          return callback(new Error('CORS: Origin is not allowed'));
        }
      : true; // поведение по умолчанию (как было раньше)

  app.enableCors({
    origin: originOption,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
    maxAge: 86400, // кэширование preflight на 24 часа
  });
}
