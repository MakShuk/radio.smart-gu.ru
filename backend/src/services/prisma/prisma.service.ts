// src/prisma.service.ts || src/services/prisma/prisma.service.ts

import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

/**
 * Сервис для работы с базой данных через Prisma ORM
 * Расширяет PrismaClient и автоматически подключается к БД при инициализации модуля
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  /**
   * Инициализирует подключение к базе данных при запуске модуля
   * Автоматически вызывается NestJS при инициализации приложения
   */
  async onModuleInit() {
    // Позволяет пропускать подключение к БД при генерации Swagger/SDK
    // чтобы не требовать доступной БД в окружении сборки
    if (process.env.SKIP_DB_CONNECT_FOR_DOCS === 'true') {
      return;
    }

    await this.$connect();
  }
}
