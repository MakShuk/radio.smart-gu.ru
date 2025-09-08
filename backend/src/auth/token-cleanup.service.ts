import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';

import { AuthService } from './auth.service';

/**
 * Сервис для автоматической очистки истекших refresh токенов
 * Выполняет очистку каждый час с помощью cron job
 */
@Injectable()
export class TokenCleanupService {
  private readonly logger = new Logger(TokenCleanupService.name);

  constructor(private readonly authService: AuthService) {}

  /**
   * Автоматическая очистка истекших refresh токенов
   * Выполняется каждый час (в начале часа)
   * Cron выражение: '0 0 * * * *' означает выполнение в 0 секунд, 0 минут каждого часа
   */
  @Cron(CronExpression.EVERY_HOUR)
  async cleanupExpiredTokens(): Promise<void> {
    try {
      this.logger.log('Начинаем автоматическую очистку истекших refresh токенов...');

      const startTime = Date.now();

      // Вызываем метод очистки из AuthService
      await this.authService.cleanupExpiredTokens();

      const duration = Date.now() - startTime;
      this.logger.log(`Автоматическая очистка истекших токенов завершена за ${duration}ms`);
    } catch (error) {
      this.logger.error('Ошибка при автоматической очистке истекших токенов:', error);

      // Не выбрасываем ошибку, чтобы не прерывать работу cron job
      // В продакшене можно добавить отправку уведомлений об ошибках
    }
  }

  /**
   * Дополнительная очистка в полночь каждый день
   * Более агрессивная очистка для поддержания чистоты БД
   */
  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async dailyCleanup(): Promise<void> {
    try {
      this.logger.log('Начинаем ежедневную очистку истекших refresh токенов...');

      const startTime = Date.now();

      // Выполняем очистку всех истекших токенов
      await this.authService.cleanupExpiredTokens();

      const duration = Date.now() - startTime;
      this.logger.log(`Ежедневная очистка истекших токенов завершена за ${duration}ms`);
    } catch (error) {
      this.logger.error('Ошибка при ежедневной очистке истекших токенов:', error);
    }
  }

  /**
   * Метод для ручного запуска очистки (для тестирования или административных целей)
   * @returns Promise<void>
   */
  async manualCleanup(): Promise<void> {
    this.logger.log('Запуск ручной очистки истекших refresh токенов...');

    try {
      const startTime = Date.now();

      await this.authService.cleanupExpiredTokens();

      const duration = Date.now() - startTime;
      this.logger.log(`Ручная очистка истекших токенов завершена за ${duration}ms`);
    } catch (error) {
      this.logger.error('Ошибка при ручной очистке истекших токенов:', error);
      throw error; // Выбрасываем ошибку для ручного вызова
    }
  }
}
