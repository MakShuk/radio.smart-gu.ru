import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule, JwtService } from '@nestjs/jwt';
import type { StringValue } from 'ms';
import { AuthGuard } from 'guards/auth.guard';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtTokenService } from './jwt-token.service';
import { TokenCleanupService } from './token-cleanup.service';
import { PrismaService } from '../services/prisma/prisma.service';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [
    UsersModule,
    ConfigModule,
    // Базовый JwtModule для совместимости с AuthGuard
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: {
          // @nestjs/jwt v11 типирует expiresIn как StringValue (branded-тип из ms);
          // значения env валидируются Joi-схемой как корректные duration-строки.
          expiresIn: configService.get<string>('JWT_EXPIRATION_TIME') as StringValue,
        },
      }),
      inject: [ConfigService],
    }),
  ],
  providers: [
    AuthService,
    AuthGuard,
    PrismaService,
    JwtTokenService,
    TokenCleanupService,
    // Provider для access токенов
    {
      provide: 'ACCESS_TOKEN_JWT',
      useFactory: (jwtService: JwtService) => jwtService,
      inject: [JwtService],
    },
    // Provider для refresh токенов
    {
      provide: 'REFRESH_TOKEN_JWT',
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        return new JwtService({
          secret: configService.get<string>('JWT_REFRESH_SECRET'),
          signOptions: {
            expiresIn: configService.get<string>(
              'JWT_REFRESH_EXPIRATION_TIME',
            ) as StringValue,
          },
        });
      },
    },
  ],
  controllers: [AuthController],
  exports: [JwtModule, AuthGuard, JwtTokenService, 'ACCESS_TOKEN_JWT', 'REFRESH_TOKEN_JWT'],
})
export class AuthModule {}
