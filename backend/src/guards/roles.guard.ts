import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { IS_PUBLIC_KEY } from '../decorators/custom.decorator';
import { ROLES_KEY, UserRole } from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // Публичные маршруты пропускаем
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      // Роли не заданы — доступ открыт (контролируется другими гардами)
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request['user'] as { id: number; role?: UserRole } | undefined;

    // Дополнительный fallback: если user отсутствует в запросе (например, тесты/обход),
    // пробуем взять роль из заголовка x-user-role
    const roleFromHeader = request.headers['x-user-role'] as string | undefined as
      | UserRole
      | undefined;

    const userRole: UserRole | undefined = user?.role ?? roleFromHeader;

    if (!userRole) {
      throw new ForbiddenException('Недостаточно прав');
    }

    const hasRole = requiredRoles.includes(userRole);
    if (!hasRole) {
      throw new ForbiddenException('Недостаточно прав');
    }

    return true;
  }
}
