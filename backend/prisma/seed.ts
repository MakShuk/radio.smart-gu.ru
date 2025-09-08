/**
 * Назначение:
 * - Гарантированно создать или обновить учетную запись SUPER_ADMIN в БД.
 *
 * Что делает:
 * - Ищет пользователя по ADMIN_EMAIL. Если нет — создает SUPER_ADMIN.
 * - Если пользователь существует — обновляет роль до SUPER_ADMIN, помечает как подтвержденного,
 *   и при FORCE_RESET_ADMIN_PASSWORD=true — сбрасывает пароль.
 * - В dev-среде предупреждает, если ADMIN_PASSWORD не задан (используется дефолтный пароль).
 *
 * Переменные окружения:
 * - ADMIN_EMAIL (обязательно для prod; по умолчанию admin@example.com)
 * - ADMIN_USERNAME (по умолчанию superadmin)
 * - ADMIN_NAME (по умолчанию Super Admin)
 * - ADMIN_PASSWORD (обязательно для prod; по умолчанию ChangeMe123!)
 * - FORCE_RESET_ADMIN_PASSWORD (true/false; по умолчанию false)
 *
 * Запуск:
 * - Через Prisma: `npx prisma db seed`
 * - Либо напрямую: `ts-node prisma/seed.ts` (если настроен ts-node)
 *
 * Безопасность:
 * - Никогда не используйте дефолтный пароль в production. Обязательно задайте ADMIN_PASSWORD.
 */
import { PrismaClient, UserRole } from '@prisma/client';
import { genSalt, hash } from 'bcrypt';

const prisma = new PrismaClient();

async function ensureSuperAdmin(): Promise<void> {
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@example.com';
  const adminUsername = process.env.ADMIN_USERNAME || 'superadmin';
  const adminName = process.env.ADMIN_NAME || 'Super Admin';
  const adminPassword = process.env.ADMIN_PASSWORD || 'ChangeMe123!';
  const forceResetPassword = String(process.env.FORCE_RESET_ADMIN_PASSWORD || 'false')
    .toLowerCase()
    .trim() === 'true';

  // Минимальная проверка пароля в dev окружении
  if (!process.env.ADMIN_PASSWORD) {
    // eslint-disable-next-line no-console
    console.warn(
      '[seed] Переменная окружения ADMIN_PASSWORD не задана. Используется дефолтный пароль для dev: "ChangeMe123!"',
    );
  }

  const existingByEmail = await prisma.user.findUnique({ where: { email: adminEmail } });

  const salt = await genSalt(12);
  const passwordHash = await hash(adminPassword, salt);

  if (!existingByEmail) {
    await prisma.user.create({
      data: {
        email: adminEmail,
        username: adminUsername,
        name: adminName,
        role: UserRole.SUPER_ADMIN,
        passwordHash,
        isVerified: true,
      },
    });
    // eslint-disable-next-line no-console
    console.log(`[seed] Создан SUPER_ADMIN: ${adminEmail} / username: ${adminUsername}`);
    return;
  }

  // Обновляем роль и при необходимости пароль
  await prisma.user.update({
    where: { id: existingByEmail.id },
    data: {
      role: UserRole.SUPER_ADMIN,
      ...(forceResetPassword ? { passwordHash } : {}),
      isVerified: true,
    },
  });

  // eslint-disable-next-line no-console
  console.log(
    `[seed] Пользователь ${adminEmail} обновлен до роли SUPER_ADMIN${
      forceResetPassword ? ' (пароль сброшен)' : ''
    }`,
  );
}

async function main() {
  await ensureSuperAdmin();
}

main()
  .catch((e) => {
    // eslint-disable-next-line no-console
    console.error('[seed] Ошибка сидирования:', e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });


