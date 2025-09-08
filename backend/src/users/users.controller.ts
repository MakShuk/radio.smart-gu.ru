import {
  Controller,
  Post,
  Body,
  Get,
  Req,
  UnauthorizedException,
  Query,
  Param,
  ParseIntPipe,
  Patch,
  Delete,
  Version,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiOkResponse,
  ApiNotFoundResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Public } from 'decorators/custom.decorator';
import { Roles, UserRole } from 'decorators/roles.decorator';
import { Request } from 'express';

import { AUTH_RATE_LIMITING, GENERAL_RATE_LIMITING } from '../constants/rate-limiting.constants';
import { AdminListUsersDto } from './dto/admin-list-users.dto';
import { BlockUserDto } from './dto/block-user.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserRoleDto } from './dto/update-user-role.dto';
import { UsersService } from './users.service';

@ApiTags('Admin: Users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  /**
   * Создает нового пользователя в системе
   * @param createUserDto - данные для создания пользователя (email, username, password)
   * @returns созданный пользователь без поля passwordHash
   * @throws ConflictException если пользователь с таким email уже существует
   * @throws TooManyRequestsException при превышении лимита попыток регистрации
   */
  @Post()
  @ApiOperation({ summary: 'Создать нового пользователя' })
  @ApiBody({ type: CreateUserDto })
  @ApiResponse({
    status: 201,
    description: 'Пользователь успешно создан',
    schema: {
      example: {
        id: '6445c85b8c5f3c9d3a1b4f7e',
        email: 'user@example.com',
        username: 'username',
        createdAt: '2024-04-25T04:05:00.000Z',
        updatedAt: '2024-04-25T04:05:00.000Z',
      },
    },
  })
  @ApiResponse({ status: 409, description: 'Пользователь с таким email уже существует' })
  @ApiResponse({ status: 429, description: 'Слишком много попыток регистрации' })
  @ApiResponse({ status: 401, description: 'Доступ запрещен - требуется авторизация' })
  @Public()
  @Throttle({
    default: { limit: AUTH_RATE_LIMITING.REGISTER.LIMIT, ttl: AUTH_RATE_LIMITING.REGISTER.TTL },
  })
  create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  @Get('me')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Получить информацию о текущем пользователе' })
  @ApiOkResponse({
    description: 'Информация о пользователе',
    schema: {
      example: {
        id: '6445c85b8c5f3c9d3a1b4f7e',
        email: 'user@example.com',
        username: 'username',
        createdAt: '2024-04-25T04:05:00.000Z',
        updatedAt: '2024-04-25T04:05:00.000Z',
      },
    },
  })
  @ApiNotFoundResponse({ description: 'Пользователь не найден' })
  @ApiResponse({ status: 429, description: 'Слишком много запросов' })
  @Throttle({
    default: {
      limit: GENERAL_RATE_LIMITING.PROFILE_READ.LIMIT,
      ttl: GENERAL_RATE_LIMITING.PROFILE_READ.TTL,
    },
  })
  async findOne(@Req() req: Request) {
    const userIdHeader = req.headers['x-user-id'] as string;
    if (!userIdHeader) {
      throw new UnauthorizedException('User ID not found in request');
    }

    const userId = parseInt(userIdHeader);
    if (isNaN(userId)) {
      throw new UnauthorizedException('Invalid User ID format');
    }

    // Ошибки Prisma теперь обрабатываются глобальным PrismaExceptionFilter
    return await this.usersService.findOneById(userId);
  }

  // ===== Admin endpoints =====
  @Get()
  @Version('1')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Список пользователей (админ)' })
  @Roles('ADMIN', 'SUPER_ADMIN')
  async adminList(@Query() query: AdminListUsersDto) {
    return this.usersService.adminListUsers(query);
  }

  @Get(':id')
  @Version('1')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Получить пользователя по ID (админ)' })
  @Roles('ADMIN', 'SUPER_ADMIN')
  async adminGet(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.adminGetUserById(id);
  }

  @Patch(':id/role')
  @Version('1')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Обновить роль пользователя (админ)' })
  @Roles('ADMIN', 'SUPER_ADMIN')
  async adminUpdateRole(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateUserRoleDto,
    @Req() req: Request,
  ) {
    const actor = (req as any)['user'] as { id: number; role: UserRole } | undefined;
    const actorRole = actor?.role as UserRole;
    return this.usersService.adminUpdateRole(id, body.role, actorRole);
  }

  @Patch(':id/block')
  @Version('1')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Заблокировать/разблокировать пользователя (админ)' })
  @Roles('ADMIN', 'SUPER_ADMIN')
  async adminBlock(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: BlockUserDto,
    @Req() req: Request,
  ) {
    const actor = (req as any)['user'] as { id: number; role: UserRole } | undefined;
    const actorRole = actor?.role as UserRole;
    return this.usersService.adminBlockUser(id, body.isBlocked, actorRole);
  }

  @Delete(':id')
  @Version('1')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Удалить пользователя (админ)' })
  @Roles('ADMIN', 'SUPER_ADMIN')
  async adminDelete(@Param('id', ParseIntPipe) id: number, @Req() req: Request) {
    const actor = (req as any)['user'] as { id: number; role: UserRole } | undefined;
    const actorRole = actor?.role as UserRole;
    return this.usersService.adminDeleteUser(id, actorRole);
  }
}
