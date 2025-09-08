import { Logger, INestApplication } from '@nestjs/common';
import helmet from 'helmet';

/**
 * Настройка заголовков безопасности HTTP с помощью Helmet
 */
export function setupSecurity(app: INestApplication): void {
  const isProduction = process.env.NODE_ENV === 'production';

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"], // Разрешаем inline стили для UI фреймворков
          scriptSrc: ["'self'"],
          imgSrc: ["'self'", 'data:', 'https:'], // Разрешаем data: для base64 изображений
          connectSrc: ["'self'"], // Для API запросов
          frameSrc: ["'none'"], // Блокируем iframe
          objectSrc: ["'none'"], // Блокируем object/embed
          baseUri: ["'self'"],
          formAction: ["'self'"],
        },
      },
      // HSTS только для production
      hsts: isProduction
        ? {
            maxAge: 31536000, // 1 год
            includeSubDomains: true,
            preload: true,
          }
        : false,
      // Другие заголовки безопасности
      noSniff: true, // X-Content-Type-Options: nosniff
      frameguard: { action: 'deny' }, // X-Frame-Options: DENY
      xssFilter: true, // X-XSS-Protection: 1; mode=block
    }),
  );

  Logger.log(
    '🛡️ Заголовки безопасности HTTP настроены (Content Security Policy, HSTS, X-Frame-Options)',
    'SecuritySetup',
  );
}
