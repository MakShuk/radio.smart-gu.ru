import { webcrypto } from 'crypto';

import { ValidationPipe, VersioningType, VERSION_NEUTRAL, RequestMethod } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import * as fs from 'fs';
import * as path from 'path';

import { AppModule } from './app.module';
import { setupCors } from './setup/cors.setup';
import { setupRequestLogging, logServerInfo } from './setup/logging.setup';
import { setupSecurity } from './setup/security.setup';
import { setupSwagger } from './setup/swagger.setup';
import { TranscodeService } from 'transcode/transcode.service';

// Полифилл для crypto в Node.js 18+ для совместимости с @nestjs/schedule
if (!globalThis.crypto) {
  globalThis.crypto = webcrypto as Crypto;
}

/**
 * Основная функция запуска приложения
 */
async function bootstrap(): Promise<void> {
  const port = Number(process.env.BACKEND_PORT) || 5691;

  const app = await NestFactory.create(AppModule);
  app.use(cookieParser());

  // Глобальный префикс только для Admin API с исключениями публичных маршрутов
  app.setGlobalPrefix('admin/api', {
    exclude: [
      { path: 'auth/(.*)', method: RequestMethod.ALL },
      { path: 'users', method: RequestMethod.POST },
      { path: 'users/me', method: RequestMethod.GET },
      { path: 'feedback', method: RequestMethod.POST },
      { path: 'hls/(.*)', method: RequestMethod.ALL },
      { path: 'api/(.*)', method: RequestMethod.ALL },
    ],
  });

  // Включаем версионирование только для Admin API (маршруты по умолчанию нейтральны)
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: VERSION_NEUTRAL,
    prefix: 'v',
  });

  // Настройка глобального ValidationPipe с трансформацией для input sanitization
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true, // Включаем трансформацию для работы декораторов @Transform
      transformOptions: {
        enableImplicitConversion: true, // Автоматическое преобразование типов
      },
      whitelist: true, // Удаляем свойства, не описанные в DTO
      forbidNonWhitelisted: true, // Выбрасываем ошибку при наличии недопустимых свойств
    }),
  );

  // Настройка middleware и конфигураций
  setupSecurity(app);
  setupRequestLogging(app);
  setupCors(app);
  setupSwagger(app);

  await app.init();

  // Автозагрузка плейлиста из папки audio при старте
  try {
    const transcode = app.get(TranscodeService);
    const audioDir = path.resolve(process.cwd(), 'audio');
    let uris: string[] = [];
    if (fs.existsSync(audioDir)) {
      uris = fs
        .readdirSync(audioDir)
        .filter((f) => f.toLowerCase().endsWith('.mp3'))
        .sort()
        .map((f) => `audio/${f}`);
    }
    if (uris.length > 0) {
      await transcode.applyPlaylistAndRestart(uris, true);
    } else {
      await transcode.ensureStarted();
    }
  } catch {}

  await app.listen(port);

  // Логирование информации о запуске
  logServerInfo(port);
}

bootstrap();
