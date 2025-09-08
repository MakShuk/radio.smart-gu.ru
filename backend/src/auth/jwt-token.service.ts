import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { JsonWebTokenError, TokenExpiredError } from 'jsonwebtoken';

import type { UserRole } from '../decorators/roles.decorator';
import { ErrorSanitizer } from '../utils/error-sanitizer.util';

/**
 * Интерфейс для payload JWT токена
 */
export interface JwtPayload {
  id: number;
  role?: UserRole;
  iat?: number;
  exp?: number;
}

/**
 * Интерфейс для результата верификации токена
 */
export interface TokenVerificationResult {
  payload: JwtPayload | null;
  isValid: boolean;
  error?: string;
}

/**
 * Сервис для работы с JWT токенами
 * Инкапсулирует всю логику создания, верификации и управления токенами
 */
@Injectable()
export class JwtTokenService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Создает access токен
   * @param payload - данные для включения в токен
   * @returns access токен
   */
  async createAccessToken(payload: JwtPayload): Promise<string> {
    return this.jwtService.signAsync(payload, {
      secret: this.configService.get('JWT_SECRET'),
      expiresIn: this.configService.get('JWT_EXPIRATION_TIME'),
    });
  }

  /**
   * Создает refresh токен
   * @param payload - данные для включения в токен
   * @returns refresh токен
   */
  async createRefreshToken(payload: JwtPayload): Promise<string> {
    return this.jwtService.signAsync(payload, {
      secret: this.configService.get('JWT_REFRESH_SECRET'),
      expiresIn: this.configService.get('JWT_REFRESH_EXPIRATION_TIME'),
    });
  }

  /**
   * Создает пару токенов (access и refresh)
   * @param payload - данные для включения в токены
   * @returns объект с access и refresh токенами
   */
  async createTokenPair(
    payload: JwtPayload,
  ): Promise<{ access_token: string; refresh_token: string }> {
    const [access_token, refresh_token] = await Promise.all([
      this.createAccessToken(payload),
      this.createRefreshToken(payload),
    ]);

    return { access_token, refresh_token };
  }

  /**
   * Верифицирует access токен
   * @param token - токен для верификации
   * @returns результат верификации
   */
  async verifyAccessToken(token: string): Promise<TokenVerificationResult> {
    try {
      const payload = await this.jwtService.verifyAsync(token, {
        secret: this.configService.get('JWT_SECRET'),
      });
      return { payload, isValid: true };
    } catch (error) {
      return this.handleVerificationError(error);
    }
  }

  /**
   * Верифицирует refresh токен
   * @param token - токен для верификации
   * @returns результат верификации
   */
  async verifyRefreshToken(token: string): Promise<TokenVerificationResult> {
    try {
      const payload = await this.jwtService.verifyAsync(token, {
        secret: this.configService.get('JWT_REFRESH_SECRET'),
      });
      return { payload, isValid: true };
    } catch (error) {
      return this.handleVerificationError(error);
    }
  }

  /**
   * Верифицирует access токен и выбрасывает исключение при ошибке
   * @param token - токен для верификации
   * @returns payload токена
   * @throws UnauthorizedException при невалидном токене
   */
  async verifyAccessTokenOrThrow(token: string): Promise<JwtPayload> {
    const result = await this.verifyAccessToken(token);
    if (!result.isValid || !result.payload) {
      throw new UnauthorizedException(result.error || 'Invalid access token');
    }
    return result.payload;
  }

  /**
   * Верифицирует refresh токен и выбрасывает исключение при ошибке
   * @param token - токен для верификации
   * @returns payload токена
   * @throws UnauthorizedException при невалидном токене
   */
  async verifyRefreshTokenOrThrow(token: string): Promise<JwtPayload> {
    const result = await this.verifyRefreshToken(token);
    if (!result.isValid || !result.payload) {
      throw new UnauthorizedException(result.error || 'Invalid refresh token');
    }
    return result.payload;
  }

  /**
   * Получает время жизни access токена в миллисекундах
   * @returns время жизни в миллисекундах
   */
  getAccessTokenExpirationTime(): string {
    return this.configService.get('JWT_EXPIRATION_TIME') || '15m';
  }

  /**
   * Получает время жизни refresh токена в миллисекундах
   * @returns время жизни в миллисекундах
   */
  getRefreshTokenExpirationTime(): string {
    return this.configService.get('JWT_REFRESH_EXPIRATION_TIME') || '7d';
  }

  /**
   * Обрабатывает ошибки верификации токена
   * @param error - ошибка верификации
   * @returns результат с описанием ошибки
   */
  private handleVerificationError(error: any): TokenVerificationResult {
    if (error instanceof TokenExpiredError) {
      return { payload: null, isValid: false, error: 'Token expired' };
    } else if (error instanceof JsonWebTokenError) {
      return { payload: null, isValid: false, error: 'Invalid token' };
    } else {
      // Логируем неожиданные ошибки для мониторинга с использованием ErrorSanitizer
      ErrorSanitizer.logError(error, 'JwtTokenService.handleVerificationError');
      return { payload: null, isValid: false, error: 'Authentication failed' };
    }
  }
}
