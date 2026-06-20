# Этап сборки
FROM node:18-alpine AS builder

WORKDIR /app

# Определяем аргументы сборки для переменных окружения
ARG NODE_ENV=production
ARG BACKEND_PORT=5691
ARG ENABLE_REQUEST_LOGGING=false

# Устанавливаем переменные окружения на этапе сборки
ENV NODE_ENV=$NODE_ENV
ENV BACKEND_PORT=$BACKEND_PORT
ENV ENABLE_REQUEST_LOGGING=$ENABLE_REQUEST_LOGGING

# Копируем файлы зависимостей
COPY package*.json ./

# Устанавливаем зависимости (включая dev-зависимости для nest build;
# NODE_ENV=production иначе заставил бы npm пропустить devDependencies)
RUN NODE_ENV=development npm ci

# Копируем исходный код (envs/ исключён через .dockerignore — секреты не попадают в контекст сборки)
COPY . .

# Генерируем Prisma клиент (generate не требует DATABASE_URL — читает только схему)
RUN npx prisma generate

# Собираем приложение
RUN npm run build

# Этап production
FROM node:18-alpine AS production

WORKDIR /app

# Получаем аргументы для production этапа
ARG NODE_ENV=production
ARG BACKEND_PORT=5691
ARG ENABLE_REQUEST_LOGGING=false

# Устанавливаем переменные окружения для runtime
ENV NODE_ENV=$NODE_ENV
ENV BACKEND_PORT=$BACKEND_PORT
ENV ENABLE_REQUEST_LOGGING=$ENABLE_REQUEST_LOGGING


# Копируем файлы зависимостей
COPY package*.json ./

# Устанавливаем только production зависимости, ffmpeg и prisma CLI
# (prisma CLI нужен для `npx prisma migrate deploy` в runtime; это devDependency,
# поэтому ставим явно, иначе npx пытается тащить его из сети при каждом старте).
# Версия пиннингуется точно в 6.6.0 — должна совпадать с @prisma/client и сгенерированным
# в builder клиентом (node_modules/.prisma), иначе migrate deploy и query engine разойдутся.
RUN apk add --no-cache ffmpeg && npm ci --only=production && npm install --no-save prisma@6.6.0

# Копируем собранное приложение из этапа сборки
COPY --from=builder /app/dist ./dist

# Копируем Prisma схему и сгенерированный клиент
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma

# Открываем порт
EXPOSE $BACKEND_PORT

# Миграции выполняются отдельным одноразовым сервисом `migrate` в compose (зависимость
# service_completed_successfully), поэтому здесь только запуск приложения.
# DATABASE_URL берётся из compose, остальные секреты (JWT_SECRET и т.д.) — из env_file
# (envs/.env.production) в compose; сам файл в образ не попадает (исключён через .dockerignore),
# а volume-mount позволяет @nestjs/config читать его напрямую с подстановкой ${VAR}.
CMD ["node", "dist/main"]