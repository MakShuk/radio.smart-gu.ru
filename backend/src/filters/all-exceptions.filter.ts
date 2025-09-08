import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import { Request, Response } from 'express';

import { ErrorSanitizer } from '../utils/error-sanitizer.util';

/**
 * Глобальный фильтр для обработки всех необработанных исключений
 * Предотвращает утечку технической информации в production
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status: HttpStatus;
    let message: string;

    // Определяем статус и сообщение в зависимости от типа исключения
    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const responseObj = exceptionResponse as any;
        message = responseObj.message || responseObj.error || exception.message;
      } else {
        message = exception.message;
      }
    } else {
      // Для всех остальных ошибок
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      message = 'Внутренняя ошибка сервера';
    }

    // Получаем пользовательское сообщение если возможно
    const userFriendlyMessage = ErrorSanitizer.getUserFriendlyMessage(exception);
    if (userFriendlyMessage) {
      message = userFriendlyMessage;
    }

    // Логируем полную информацию об ошибке для мониторинга
    ErrorSanitizer.logError(exception, 'AllExceptionsFilter', {
      url: request.url,
      method: request.method,
      userAgent: request.get('User-Agent'),
      ip: request.ip,
      statusCode: status,
    });

    // Создаем безопасный ответ
    const errorResponse = ErrorSanitizer.createSafeErrorResponse(
      exception,
      status,
      request.url,
      message,
    );

    // Дополнительная информация для development
    const isProduction = process.env.NODE_ENV === 'production';
    if (!isProduction && exception instanceof HttpException) {
      const exceptionResponse = exception.getResponse();
      if (typeof exceptionResponse === 'object') {
        errorResponse.originalResponse = exceptionResponse;
      }
    }

    // Отправляем ответ
    response.status(status).json(errorResponse);
  }
}
