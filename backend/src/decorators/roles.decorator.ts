import { SetMetadata } from '@nestjs/common';
import type { UserRole as PrismaUserRole } from '@prisma/client';

export const ROLES_KEY = 'roles';

export type UserRole = PrismaUserRole;

export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
