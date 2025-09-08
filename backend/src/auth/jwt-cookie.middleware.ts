import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

import { JwtTokenService } from './jwt-token.service';

/**
 * Middleware для автоматического извлечения JWT токена из cookies
 * и добавления его в заголовок Authorization для последующей обработки AuthGuard
 */
@Injectable()
export class JwtCookieMiddleware implements NestMiddleware {
  constructor(private readonly jwtTokenService: JwtTokenService) {}

  /**
   * Обрабатывает входящий запрос, извлекая access токен из cookies
   * и устанавливая заголовки Authorization и x-user-id
   * @param req - объект запроса Express
   * @param _ - объект ответа Express (не используется)
   * @param next - функция для передачи управления следующему middleware
   */
  async use(req: Request, _: Response, next: NextFunction) {
    const token = req.cookies?.access_token;
    if (token) {
      req.headers.authorization = `Bearer ${token}`;
      try {
        const result = await this.jwtTokenService.verifyAccessToken(token);
        if (
          result.isValid &&
          result.payload &&
          typeof result.payload === 'object' &&
          'id' in result.payload
        ) {
          req.headers['x-user-id'] = result.payload.id.toString();
        }
      } catch {
        // Если токен невалидный, просто пропускаем добавление x-user-id
        // AuthGuard позже обработает невалидный токен
      }
    }
    next();
  }
}
