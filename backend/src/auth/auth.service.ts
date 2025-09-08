import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { compare } from 'bcrypt';
import { Response } from 'express';

import { JwtTokenService } from './jwt-token.service';
import { PrismaService } from '../services/prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { TimeUtils } from '../utils/time.utils';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private readonly jwtTokenService: JwtTokenService,
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Создает настройки cookie с безопасными параметрами
   * @param maxAge - время жизни cookie в миллисекундах
   * @returns объект с настройками cookie
   */
  private getCookieOptions(maxAge: number): {
    httpOnly: true;
    sameSite: 'lax';
    secure: boolean | undefined;
    maxAge: number;
  } {
    return {
      httpOnly: true,
      sameSite: 'lax' as const,
      secure: this.configService.get<boolean>('COOKIE_SECURE'),
      maxAge,
    };
  }

  /**
   * Устанавливает токены в cookie
   * @param res - объект Response
   * @param accessToken - access токен
   * @param refreshToken - refresh токен
   */
  private setTokenCookies(res: Response, accessToken: string, refreshToken: string): void {
    const accessExpiresIn = this.jwtTokenService.getAccessTokenExpirationTime();
    const accessExpiresInMs = TimeUtils.parseExpirationTimeToMs(accessExpiresIn);

    const refreshExpiresIn = this.jwtTokenService.getRefreshTokenExpirationTime();
    const refreshExpiresInMs = TimeUtils.parseExpirationTimeToMs(refreshExpiresIn);

    res.cookie('access_token', accessToken, this.getCookieOptions(accessExpiresInMs));
    res.cookie('refresh_token', refreshToken, this.getCookieOptions(refreshExpiresInMs));
  }

  /**
   * Очищает токены из cookie
   * @param res - объект Response
   */
  private clearTokenCookies(res: Response): void {
    res.clearCookie('access_token');
    res.clearCookie('refresh_token');
  }

  /**
   * Получает refresh токен из cookie
   * @param res - объект Response
   * @returns refresh токен или null
   */
  private getRefreshTokenFromCookie(res: Response): string | null {
    return res.req.cookies['refresh_token'] || null;
  }

  /**
   * Проверяет учетные данные пользователя
   * @param email - email пользователя для проверки
   * @param pass - пароль пользователя
   * @returns объект с ID пользователя при успешной проверке
   * @throws UnauthorizedException если пользователь не найден или пароль не задан
   * @throws BadRequestException если пароль неверный
   */
  async signIn(email: string, pass: string): Promise<{ id: number }> {
    const user = await this.usersService.findOneByEmail(email);
    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Пользователь не найден или не задан пароль');
    }
    const isCorrectPassword = await compare(pass, user.passwordHash);
    if (!isCorrectPassword) {
      throw new BadRequestException(`Пароль или логин неверный`);
    }

    return { id: user.id };
  }

  /**
   * Полный процесс авторизации с установкой HTTP-only cookies
   * @param email - email пользователя для авторизации
   * @param password - пароль пользователя
   * @param res - объект Response для установки cookies с токенами
   * @returns объект с сообщением об успешной авторизации
   * @throws UnauthorizedException при неверных учетных данных
   * @throws BadRequestException при некорректных данных
   */
  async signInWithCookies(
    email: string,
    password: string,
    res: Response,
  ): Promise<{ message: string }> {
    const { id } = await this.signIn(email, password);
    const { access_token, refresh_token } = await this.login(id);

    this.setTokenCookies(res, access_token, refresh_token);

    // Аудит отключен

    return { message: 'Успешная авторизация' };
  }

  /**
   * Создает пару токенов (access и refresh) для пользователя и сохраняет refresh токен в БД
   * @param id - ID пользователя для создания токенов
   * @returns объект с access и refresh токенами
   */
  async login(id: number): Promise<{ access_token: string; refresh_token: string }> {
    // Получаем роль пользователя для включения в access токен
    const user = await this.prisma.user.findUnique({ where: { id }, select: { role: true } });
    const payload = { id, role: user?.role };
    const { access_token, refresh_token } = await this.jwtTokenService.createTokenPair(payload);

    // Сохраняем refresh token в базу данных
    const refreshExpiresIn = this.jwtTokenService.getRefreshTokenExpirationTime();
    const expiresAt = TimeUtils.parseExpirationTimeToDate(refreshExpiresIn);

    await this.prisma.refreshToken.create({
      data: {
        token: refresh_token,
        userId: id,
        expiresAt,
      },
    });

    return { access_token, refresh_token };
  }

  /**
   * Обновляет токены с использованием refresh токена из cookies
   * @param res - объект Response для работы с cookies
   * @returns объект с сообщением об успешном обновлении токенов
   * @throws UnauthorizedException если refresh токен не найден или невалидный
   */
  async refreshTokensWithCookies(res: Response): Promise<{ message: string }> {
    const refreshToken = this.getRefreshTokenFromCookie(res);

    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token не найден');
    }

    // Верифицируем refresh token
    const payload = await this.jwtTokenService.verifyRefreshTokenOrThrow(refreshToken);

    const { access_token, refresh_token } = await this.refreshTokens(payload.id, refreshToken);

    this.setTokenCookies(res, access_token, refresh_token);

    // Аудит отключен

    return { message: 'Токены успешно обновлены' };
  }

  /**
   * Выход из системы с очисткой cookie
   * @param res - объект Response для работы с cookie
   * @returns объект с сообщением об успешном выходе
   */
  async logoutWithCookies(res: Response): Promise<{ message: string }> {
    try {
      const refreshToken = this.getRefreshTokenFromCookie(res);
      if (refreshToken) {
        // Верифицируем refresh token чтобы получить id пользователя
        const payload = await this.jwtTokenService.verifyRefreshTokenOrThrow(refreshToken);
        // Удаляем все refresh токены пользователя из базы
        await this.logout(payload.id);

        // Аудит отключен
      }
    } catch (error) {
      // Игнорируем ошибки верификации токена при logout
    }

    this.clearTokenCookies(res);
    return { message: 'Успешный выход из системы' };
  }

  /**
   * Удаляет все refresh токены пользователя из базы данных
   * @param userId - ID пользователя для удаления токенов
   */
  async logout(userId: number): Promise<void> {
    // Удаляем все refresh токены пользователя при выходе (использует индекс userId)
    await this.prisma.refreshToken.deleteMany({
      where: {
        userId: userId,
      },
    });
  }

  /**
   * Очищает истекшие refresh токены из базы данных
   * Использует составной индекс (userId, expiresAt) для оптимальной производительности
   * @param userId - ID пользователя (опционально, для очистки токенов конкретного пользователя)
   */
  async cleanupExpiredTokens(userId?: number): Promise<void> {
    const now = new Date();

    if (userId) {
      // Очищаем истекшие токены конкретного пользователя (использует составной индекс)
      await this.prisma.refreshToken.deleteMany({
        where: {
          userId: userId,
          expiresAt: {
            lt: now,
          },
        },
      });
    } else {
      // Очищаем все истекшие токены (использует индекс expiresAt)
      await this.prisma.refreshToken.deleteMany({
        where: {
          expiresAt: {
            lt: now,
          },
        },
      });
    }
  }

  /**
   * Обновляет токены пользователя, заменяя старый refresh токен на новый
   * @param userId - ID пользователя
   * @param oldRefreshToken - старый refresh токен для замены
   * @returns объект с новыми access и refresh токенами
   * @throws UnauthorizedException если токен невалидный или истек
   */
  async refreshTokens(
    userId: number,
    oldRefreshToken: string,
  ): Promise<{ access_token: string; refresh_token: string }> {
    // Оптимизированный запрос с составными условиями и select только нужных полей
    const tokenRecord = await this.prisma.refreshToken.findUnique({
      where: {
        token: oldRefreshToken,
      },
      select: {
        id: true,
        userId: true,
        expiresAt: true,
        // token и timestamps исключены для оптимизации
      },
    });

    if (!tokenRecord || tokenRecord.userId !== userId || tokenRecord.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Удаляем старый refresh token
    await this.prisma.refreshToken.delete({
      where: {
        id: tokenRecord.id,
      },
    });

    // Создаем новые токены
    return this.login(userId);
  }
}
