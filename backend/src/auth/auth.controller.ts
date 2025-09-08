import {
  Body,
  Controller,
  Post,
  HttpCode,
  HttpStatus,
  UnauthorizedException,
  Res,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Public } from 'decorators/custom.decorator';
import { Response } from 'express';

import { AuthService } from './auth.service';
import { SignInDto } from './dto/sign-in.dto';
import { AUTH_RATE_LIMITING } from '../constants/rate-limiting.constants';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  /**
   * Авторизация пользователя с установкой HTTP-only cookies
   * @param signInDto - данные для входа (email и пароль)
   * @param res - объект Response для установки cookies
   * @returns объект с сообщением об успешной авторизации
   * @throws UnauthorizedException при неверных учетных данных
   * @throws TooManyRequestsException при превышении лимита попыток входа
   */
  @ApiOperation({ summary: 'Авторизация пользователя' })
  @ApiBody({ type: SignInDto })
  @ApiResponse({ status: 200, description: 'Успешная авторизация' })
  @ApiResponse({ status: 401, description: 'Неверный email или пароль' })
  @ApiResponse({ status: 429, description: 'Слишком много попыток входа' })
  @HttpCode(HttpStatus.OK)
  @Public()
  @Throttle({
    default: { limit: AUTH_RATE_LIMITING.LOGIN.LIMIT, ttl: AUTH_RATE_LIMITING.LOGIN.TTL },
  })
  @Post('login')
  async signIn(@Body() signInDto: SignInDto, @Res() res: Response) {
    try {
      const result = await this.authService.signInWithCookies(
        signInDto.email,
        signInDto.password,
        res,
      );
      return res.status(HttpStatus.OK).json(result);
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw new UnauthorizedException('Неверный email или пароль');
      }
      throw error;
    }
  }

  /**
   * Обновление access токена с использованием refresh токена из cookies
   * @param res - объект Response для работы с cookies
   * @returns объект с сообщением об успешном обновлении токенов
   * @throws UnauthorizedException при невалидном или истекшем refresh токене
   * @throws TooManyRequestsException при превышении лимита попыток обновления
   */
  @ApiOperation({ summary: 'Обновление access токена' })
  @ApiResponse({ status: 200, description: 'Токены успешно обновлены' })
  @ApiResponse({ status: 401, description: 'Невалидный refresh token' })
  @ApiResponse({ status: 429, description: 'Слишком много попыток обновления токена' })
  @HttpCode(HttpStatus.OK)
  @Public()
  @Throttle({
    default: { limit: AUTH_RATE_LIMITING.REFRESH.LIMIT, ttl: AUTH_RATE_LIMITING.REFRESH.TTL },
  })
  @Post('refresh')
  async refresh(@Res() res: Response) {
    try {
      const result = await this.authService.refreshTokensWithCookies(res);
      return res.json(result);
    } catch (error) {
      throw new UnauthorizedException('Невалидный refresh token');
    }
  }

  /**
   * Выход из системы с очисткой всех токенов и cookies
   * @param res - объект Response для очистки cookies
   * @returns объект с сообщением об успешном выходе из системы
   */
  @ApiOperation({ summary: 'Выход из системы' })
  @ApiResponse({ status: 200, description: 'Успешный выход' })
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('access-token')
  @Public()
  @Post('logout')
  async logout(@Res() res: Response) {
    const result = await this.authService.logoutWithCookies(res);
    return res.json(result);
  }
}
