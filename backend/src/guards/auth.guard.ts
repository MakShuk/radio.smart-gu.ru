import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from 'decorators/custom.decorator';
import { Request } from 'express';

import { JwtTokenService } from '../auth/jwt-token.service';
import { ErrorSanitizer } from '../utils/error-sanitizer.util';

/**
 * Guard для проверки JWT токенов и авторизации пользователей
 * Проверяет наличие и валидность access токена в заголовке Authorization
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private jwtTokenService: JwtTokenService,
    private reflector: Reflector,
  ) {}

  /**
   * Проверяет, может ли пользователь получить доступ к маршруту
   * @param context - контекст выполнения запроса
   * @returns true если доступ разрешен, иначе выбрасывает исключение
   * @throws UnauthorizedException если токен отсутствует или невалидный
   */
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const token = this.extractTokenFromHeader(request);

    if (!token) {
      throw new UnauthorizedException();
    }
    try {
      const payload = await this.jwtTokenService.verifyAccessTokenOrThrow(token);
      request['user'] = payload;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      } else {
        // Логируем неожиданные ошибки для мониторинга с использованием ErrorSanitizer
        ErrorSanitizer.logError(error, 'AuthGuard.canActivate');
        throw new UnauthorizedException('Authentication failed');
      }
    }
    return true;
  }

  /**
   * Извлекает JWT токен из заголовка Authorization
   * @param request - объект запроса Express
   * @returns JWT токен или undefined если токен не найден
   */
  private extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}
