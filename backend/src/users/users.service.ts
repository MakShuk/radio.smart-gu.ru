import { Injectable, ConflictException, ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { genSalt, hash } from 'bcrypt';

import { CreateUserDto } from './dto/create-user.dto';
import type { UserRole } from '../decorators/roles.decorator';
import { AdminListUsersDto } from './dto/admin-list-users.dto';
import { PrismaService } from '../services/prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {}

  /**
   * Создает нового пользователя
   * @param createUserDto - данные для создания пользователя
   * @returns созданный пользователь без поля passwordHash
   * @throws ConflictException если пользователь с таким email уже существует
   */
  async create(createUserDto: CreateUserDto): Promise<{
    id: number;
    email: string;
    username: string;
    createdAt: Date;
    updatedAt: Date;
  }> {
    // Проверяем, существует ли пользователь с таким email (оптимизированный запрос)
    const existingUser = await this.prisma.user.findUnique({
      where: { email: createUserDto.email },
      select: { id: true }, // Выбираем только id для проверки существования
    });

    if (existingUser) {
      throw new ConflictException('Пользователь с таким email уже существует');
    }

    // Хешируем пароль
    const passwordHash = await this.getPasswordHash(createUserDto.password);

    // Создаем нового пользователя с оптимизированным select
    const user = await this.prisma.user.create({
      data: {
        email: createUserDto.email,
        username: createUserDto.username,
        passwordHash,
      },
      select: {
        id: true,
        email: true,
        username: true,
        createdAt: true,
        updatedAt: true,
        // passwordHash исключен из select
      },
    });

    return user;
  }

  /**
   * Находит пользователя по email
   * @param email - email пользователя
   * @returns пользователь с указанным email или null если не найден
   */
  async findOneByEmail(
    email: string,
  ): Promise<import('@prisma/client').User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  /**
   * Находит пользователя по ID
   * @param id - ID пользователя
   * @returns Пользователь без поля passwordHash
   * @throws NotFoundException если пользователь не найден (обрабатывается PrismaExceptionFilter)
   */
  async findOneById(id: number): Promise<{
    id: number;
    email: string;
    username: string;
    role: import('@prisma/client').UserRole;
    isBlocked: boolean;
    createdAt: Date;
    updatedAt: Date;
  }> {
    return await this.prisma.user.findUniqueOrThrow({
      where: { id },
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
        isBlocked: true,
        createdAt: true,
        updatedAt: true,
        // passwordHash исключен из select для безопасности
      },
    });
  }

  /**
   * Генерирует хеш пароля с использованием bcrypt
   * @param password - пароль для хеширования
   * @returns хеш пароля
   */
  private async getPasswordHash(password: string): Promise<string> {
    const saltRounds = this.configService.get<number>('BCRYPT_SALT_ROUNDS') || 12;
    const salt = await genSalt(saltRounds);
    return await hash(password, salt);
  }

  /**
   * Админ: список пользователей с фильтрами и пагинацией
   */
  async adminListUsers(query: AdminListUsersDto): Promise<{
    total: number;
    skip: number;
    take: number;
    data: Array<{
      id: number;
      email: string;
      username: string;
      role: import('@prisma/client').UserRole;
      isBlocked: boolean;
      createdAt: Date;
      updatedAt: Date;
    }>;
  }> {
    const {
      search,
      role,
      isBlocked,
      createdFrom,
      createdTo,
      skip = 0,
      take = 20,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const where: any = {};

    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' as const } },
        { username: { contains: search, mode: 'insensitive' as const } },
      ];
    }

    if (role) {
      where.role = role;
    }

    if (typeof isBlocked === 'boolean') {
      where.isBlocked = isBlocked;
    }

    if (createdFrom || createdTo) {
      where.createdAt = {} as any;
      if (createdFrom) where.createdAt.gte = new Date(createdFrom);
      if (createdTo) where.createdAt.lte = new Date(createdTo);
    }

    const [total, data] = await Promise.all([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        skip,
        take,
        orderBy: { [sortBy]: sortOrder },
        select: {
          id: true,
          email: true,
          username: true,
          role: true,
          isBlocked: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
    ]);

    return { total, skip, take, data };
  }

  /**
   * Админ: получить пользователя по id (без passwordHash)
   */
  async adminGetUserById(id: number): Promise<{
    id: number;
    email: string;
    username: string;
    role: import('@prisma/client').UserRole;
    isBlocked: boolean;
    createdAt: Date;
    updatedAt: Date;
  }> {
    return this.prisma.user.findUniqueOrThrow({
      where: { id },
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
        isBlocked: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  /**
   * Админ: смена роли пользователя
   */
  async adminUpdateRole(
    id: number,
    newRole: UserRole,
    actorRole: UserRole,
  ): Promise<{
    id: number;
    email: string;
    username: string;
    role: import('@prisma/client').UserRole;
    isBlocked: boolean;
    createdAt: Date;
    updatedAt: Date;
  }> {
    const target = await this.prisma.user.findUniqueOrThrow({
      where: { id },
      select: { role: true },
    });
    if (target.role === 'SUPER_ADMIN' && actorRole !== 'SUPER_ADMIN') {
      throw new ForbiddenException('Нельзя изменять роль пользователя с ролью SUPER_ADMIN');
    }
    const updated = await this.prisma.user.update({
      where: { id },
      data: { role: newRole },
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
        isBlocked: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    // Аудит отключен
    return updated;
  }

  /**
   * Админ: блокировка/разблокировка пользователя
   */
  async adminBlockUser(
    id: number,
    isBlocked: boolean,
    actorRole: UserRole,
  ): Promise<{
    id: number;
    email: string;
    username: string;
    role: import('@prisma/client').UserRole;
    isBlocked: boolean;
    createdAt: Date;
    updatedAt: Date;
  }> {
    const target = await this.prisma.user.findUniqueOrThrow({
      where: { id },
      select: { role: true },
    });
    if (target.role === 'SUPER_ADMIN' && actorRole !== 'SUPER_ADMIN') {
      throw new ForbiddenException('Нельзя блокировать пользователя с ролью SUPER_ADMIN');
    }
    const updated = await this.prisma.user.update({
      where: { id },
      data: { isBlocked },
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
        isBlocked: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    // Аудит отключен
    return updated;
  }

  /**
   * Админ: удаление пользователя
   */
  async adminDeleteUser(
    id: number,
    actorRole: UserRole,
  ): Promise<{ success: true }> {
    const target = await this.prisma.user.findUniqueOrThrow({
      where: { id },
      select: { role: true },
    });
    if (target.role === 'SUPER_ADMIN' && actorRole !== 'SUPER_ADMIN') {
      throw new ForbiddenException('Нельзя удалять пользователя с ролью SUPER_ADMIN');
    }
    await this.prisma.user.delete({ where: { id } });
    // Аудит отключен
    return { success: true };
  }
}
