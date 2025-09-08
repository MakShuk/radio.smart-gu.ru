import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import {
  PrismaClientKnownRequestError,
  PrismaClientUnknownRequestError,
  PrismaClientValidationError,
} from '@prisma/client/runtime/library';
import { Response } from 'express';

import { ErrorSanitizer } from '../utils/error-sanitizer.util';

/**
 * Глобальный фильтр для обработки ошибок Prisma
 * Преобразует ошибки Prisma в соответствующие HTTP ответы
 */
@Catch(PrismaClientKnownRequestError, PrismaClientUnknownRequestError, PrismaClientValidationError)
export class PrismaExceptionFilter implements ExceptionFilter {
  catch(
    exception:
      | PrismaClientKnownRequestError
      | PrismaClientUnknownRequestError
      | PrismaClientValidationError,
    host: ArgumentsHost,
  ) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest();

    let status: HttpStatus;
    let message: string;

    if (exception instanceof PrismaClientKnownRequestError) {
      // Обработка известных ошибок Prisma
      ({ status, message } = this.handleKnownRequestError(exception));
    } else if (exception instanceof PrismaClientValidationError) {
      // Обработка ошибок валидации Prisma
      status = HttpStatus.BAD_REQUEST;
      message = 'Ошибка валидации данных';
    } else if (exception instanceof PrismaClientUnknownRequestError) {
      // Обработка неизвестных ошибок Prisma
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      message = 'Внутренняя ошибка сервера';
    } else {
      // Fallback для других типов ошибок
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      message = 'Внутренняя ошибка сервера';
    }

    // Логируем полную информацию об ошибке для мониторинга
    ErrorSanitizer.logError(exception, 'PrismaExceptionFilter', {
      url: request.url,
      method: request.method,
      code: exception instanceof PrismaClientKnownRequestError ? exception.code : 'UNKNOWN',
      userAgent: request.get('User-Agent'),
      ip: request.ip,
    });

    // Создаем безопасный ответ с использованием ErrorSanitizer
    const errorResponse = ErrorSanitizer.createSafeErrorResponse(
      exception,
      status,
      request.url,
      message,
    );

    response.status(status).json(errorResponse);
  }

  /**
   * Обрабатывает известные ошибки Prisma и возвращает соответствующий HTTP статус и сообщение
   */
  private handleKnownRequestError(exception: PrismaClientKnownRequestError): {
    status: HttpStatus;
    message: string;
  } {
    switch (exception.code) {
      case 'P2000':
        return {
          status: HttpStatus.BAD_REQUEST,
          message: 'Значение слишком длинное для поля базы данных',
        };
      case 'P2001':
        return {
          status: HttpStatus.NOT_FOUND,
          message: 'Запись не найдена',
        };
      case 'P2002':
        return {
          status: HttpStatus.CONFLICT,
          message: this.getUniqueConstraintMessage(exception),
        };
      case 'P2003':
        return {
          status: HttpStatus.BAD_REQUEST,
          message: 'Нарушение внешнего ключа',
        };
      case 'P2004':
        return {
          status: HttpStatus.BAD_REQUEST,
          message: 'Нарушение ограничения базы данных',
        };
      case 'P2005':
        return {
          status: HttpStatus.BAD_REQUEST,
          message: 'Недопустимое значение для поля',
        };
      case 'P2006':
        return {
          status: HttpStatus.BAD_REQUEST,
          message: 'Недопустимое значение',
        };
      case 'P2007':
        return {
          status: HttpStatus.BAD_REQUEST,
          message: 'Ошибка валидации данных',
        };
      case 'P2008':
        return {
          status: HttpStatus.BAD_REQUEST,
          message: 'Ошибка парсинга запроса',
        };
      case 'P2009':
        return {
          status: HttpStatus.BAD_REQUEST,
          message: 'Ошибка валидации запроса',
        };
      case 'P2010':
        return {
          status: HttpStatus.INTERNAL_SERVER_ERROR,
          message: 'Ошибка выполнения запроса',
        };
      case 'P2011':
        return {
          status: HttpStatus.BAD_REQUEST,
          message: 'Нарушение ограничения NOT NULL',
        };
      case 'P2012':
        return {
          status: HttpStatus.BAD_REQUEST,
          message: 'Отсутствует обязательное значение',
        };
      case 'P2013':
        return {
          status: HttpStatus.BAD_REQUEST,
          message: 'Отсутствует обязательный аргумент',
        };
      case 'P2014':
        return {
          status: HttpStatus.BAD_REQUEST,
          message: 'Изменение нарушает связь между записями',
        };
      case 'P2015':
        return {
          status: HttpStatus.NOT_FOUND,
          message: 'Связанная запись не найдена',
        };
      case 'P2016':
        return {
          status: HttpStatus.BAD_REQUEST,
          message: 'Ошибка интерпретации запроса',
        };
      case 'P2017':
        return {
          status: HttpStatus.BAD_REQUEST,
          message: 'Записи не связаны',
        };
      case 'P2018':
        return {
          status: HttpStatus.BAD_REQUEST,
          message: 'Обязательные связанные записи не найдены',
        };
      case 'P2019':
        return {
          status: HttpStatus.BAD_REQUEST,
          message: 'Ошибка ввода',
        };
      case 'P2020':
        return {
          status: HttpStatus.BAD_REQUEST,
          message: 'Значение вне допустимого диапазона',
        };
      case 'P2021':
        return {
          status: HttpStatus.NOT_FOUND,
          message: 'Таблица не существует',
        };
      case 'P2022':
        return {
          status: HttpStatus.NOT_FOUND,
          message: 'Столбец не существует',
        };
      case 'P2023':
        return {
          status: HttpStatus.BAD_REQUEST,
          message: 'Несогласованные данные столбца',
        };
      case 'P2024':
        return {
          status: HttpStatus.REQUEST_TIMEOUT,
          message: 'Превышено время ожидания подключения к базе данных',
        };
      case 'P2025':
        return {
          status: HttpStatus.NOT_FOUND,
          message: 'Запись не найдена',
        };
      case 'P2026':
        return {
          status: HttpStatus.BAD_REQUEST,
          message: 'Текущий провайдер базы данных не поддерживает функцию',
        };
      case 'P2027':
        return {
          status: HttpStatus.INTERNAL_SERVER_ERROR,
          message: 'Множественные ошибки базы данных',
        };
      case 'P2028':
        return {
          status: HttpStatus.INTERNAL_SERVER_ERROR,
          message: 'Ошибка API транзакции',
        };
      case 'P2030':
        return {
          status: HttpStatus.NOT_FOUND,
          message: 'Не найден полнотекстовый индекс',
        };
      case 'P2031':
        return {
          status: HttpStatus.INTERNAL_SERVER_ERROR,
          message: 'MongoDB требует реплика-сет для транзакций',
        };
      case 'P2033':
        return {
          status: HttpStatus.BAD_REQUEST,
          message: 'Число не помещается в 64-битное целое число',
        };
      case 'P2034':
        return {
          status: HttpStatus.CONFLICT,
          message: 'Конфликт транзакции',
        };
      default:
        return {
          status: HttpStatus.INTERNAL_SERVER_ERROR,
          message: `Ошибка базы данных: ${exception.code}`,
        };
    }
  }

  /**
   * Формирует понятное сообщение для ошибок уникальности
   */
  private getUniqueConstraintMessage(exception: PrismaClientKnownRequestError): string {
    const meta = exception.meta as { target?: string[] };

    if (meta?.target) {
      const fields = meta.target;
      if (fields.includes('email')) {
        return 'Пользователь с таким email уже существует';
      }
      if (fields.includes('username')) {
        return 'Пользователь с таким именем уже существует';
      }
      return `Запись с такими значениями полей (${fields.join(', ')}) уже существует`;
    }

    return 'Нарушение уникальности данных';
  }
}
