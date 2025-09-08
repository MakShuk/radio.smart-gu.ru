import { Logger } from '@nestjs/common';

/**
 * Утилита для очистки error messages от технических деталей в production
 */
export class ErrorSanitizer {
  private static readonly logger = new Logger(ErrorSanitizer.name);

  /**
   * Очищает сообщение об ошибке от технических деталей для production
   * @param error - исходная ошибка
   * @param fallbackMessage - сообщение по умолчанию
   * @returns очищенное сообщение
   */
  static sanitizeErrorMessage(
    error: any,
    fallbackMessage: string = 'Внутренняя ошибка сервера',
  ): string {
    const isProduction = process.env.NODE_ENV === 'production';

    if (!isProduction) {
      // В development возвращаем оригинальное сообщение для отладки
      return error?.message || fallbackMessage;
    }

    // В production возвращаем безопасное сообщение
    return fallbackMessage;
  }

  /**
   * Очищает stack trace от технических деталей для production
   * @param error - исходная ошибка
   * @returns stack trace или null в production
   */
  static sanitizeStackTrace(error: any): string | null {
    const isProduction = process.env.NODE_ENV === 'production';

    if (!isProduction) {
      return error?.stack || null;
    }

    // В production не возвращаем stack trace
    return null;
  }

  /**
   * Логирует полную информацию об ошибке для мониторинга
   * @param error - ошибка для логирования
   * @param context - контекст ошибки
   * @param additionalInfo - дополнительная информация
   */
  static logError(error: any, context: string, additionalInfo?: Record<string, any>): void {
    const errorInfo = {
      message: error?.message,
      stack: error?.stack,
      name: error?.constructor?.name,
      ...additionalInfo,
    };

    this.logger.error(`Error in ${context}:`, errorInfo);
  }

  /**
   * Проверяет, содержит ли сообщение об ошибке технические детали
   * @param message - сообщение для проверки
   * @returns true если содержит технические детали
   */
  static containsTechnicalDetails(message: string): boolean {
    const technicalPatterns = [
      /prisma/i,
      /database/i,
      /sql/i,
      /connection/i,
      /timeout/i,
      /constraint/i,
      /foreign key/i,
      /unique/i,
      /validation/i,
      /schema/i,
      /table/i,
      /column/i,
      /index/i,
      /transaction/i,
      /mongodb/i,
      /replica/i,
      /jwt/i,
      /token/i,
      /secret/i,
      /hash/i,
      /bcrypt/i,
      /unauthorized/i,
      /forbidden/i,
      /internal server error/i,
      /500/i,
      /404/i,
      /401/i,
      /403/i,
      /400/i,
    ];

    return technicalPatterns.some(pattern => pattern.test(message));
  }

  /**
   * Создает безопасный ответ об ошибке для клиента
   * @param error - исходная ошибка
   * @param statusCode - HTTP статус код
   * @param path - путь запроса
   * @param fallbackMessage - сообщение по умолчанию
   * @returns объект ответа
   */
  static createSafeErrorResponse(
    error: any,
    statusCode: number,
    path: string,
    fallbackMessage: string = 'Произошла ошибка при обработке запроса',
  ): Record<string, any> {
    const isProduction = process.env.NODE_ENV === 'production';
    const sanitizedMessage = this.sanitizeErrorMessage(error, fallbackMessage);

    const response: Record<string, any> = {
      statusCode,
      message: sanitizedMessage,
      timestamp: new Date().toISOString(),
      path,
    };

    // В development добавляем дополнительную информацию для отладки
    if (!isProduction) {
      response.error = error?.name || 'Unknown Error';
      response.details = error?.message;

      // Добавляем stack trace только в development
      if (error?.stack) {
        response.stack = error.stack;
      }
    }

    return response;
  }

  /**
   * Получает пользовательское сообщение для известных типов ошибок
   * @param error - ошибка
   * @returns пользовательское сообщение или null
   */
  static getUserFriendlyMessage(error: any): string | null {
    const errorName = error?.constructor?.name;
    const errorMessage = error?.message?.toLowerCase() || '';

    // Маппинг известных ошибок на пользовательские сообщения
    const errorMappings: Record<string, string> = {
      ValidationError: 'Переданы некорректные данные',
      UnauthorizedException: 'Требуется авторизация',
      ForbiddenException: 'Недостаточно прав для выполнения операции',
      NotFoundException: 'Запрашиваемый ресурс не найден',
      ConflictException: 'Конфликт данных',
      BadRequestException: 'Некорректный запрос',
      InternalServerErrorException: 'Внутренняя ошибка сервера',
      ThrottlerException: 'Превышен лимит запросов. Попробуйте позже',
    };

    // Проверяем по имени класса ошибки
    if (errorName && errorMappings[errorName]) {
      return errorMappings[errorName];
    }

    // Проверяем по содержимому сообщения
    if (errorMessage.includes('rate limit')) {
      return 'Превышен лимит запросов. Попробуйте позже';
    }

    if (errorMessage.includes('timeout')) {
      return 'Превышено время ожидания. Попробуйте позже';
    }

    if (errorMessage.includes('connection')) {
      return 'Проблемы с подключением к серверу';
    }

    if (errorMessage.includes('validation')) {
      return 'Переданы некорректные данные';
    }

    return null;
  }
}
