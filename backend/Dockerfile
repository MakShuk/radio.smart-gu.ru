# Этап сборки
FROM node:18-alpine AS builder

WORKDIR /app

# Определяем аргументы сборки для переменных окружения
ARG NODE_ENV=production
ARG BACKEND_PORT=5686
ARG ENABLE_REQUEST_LOGGING=false
ARG DATABASE_URL

# Устанавливаем переменные окружения на этапе сборки
ENV NODE_ENV=$NODE_ENV
ENV BACKEND_PORT=$BACKEND_PORT
ENV ENABLE_REQUEST_LOGGING=$ENABLE_REQUEST_LOGGING

# Копируем файлы зависимостей
COPY package*.json ./

# Устанавливаем зависимости
RUN npm ci

# Копируем исходный код
COPY . .

# Загружаем переменные окружения из файла envs/.env.production для этапа сборки
RUN DATABASE_URL=$(grep DATABASE_URL envs/.env.production | cut -d '=' -f2- | tr -d '"') && \
    export DATABASE_URL && \
    echo "DATABASE_URL для сборки: $DATABASE_URL"

# Генерируем Prisma клиент
RUN npx prisma generate

# Собираем приложение
RUN npm run build

# Этап production
FROM node:18-alpine AS production

WORKDIR /app

# Получаем аргументы для production этапа
ARG NODE_ENV=production
ARG BACKEND_PORT=5686
ARG ENABLE_REQUEST_LOGGING=false
ARG DATABASE_URL

# Устанавливаем переменные окружения для runtime
ENV NODE_ENV=$NODE_ENV
ENV BACKEND_PORT=$BACKEND_PORT
ENV ENABLE_REQUEST_LOGGING=$ENABLE_REQUEST_LOGGING


# Копируем файлы зависимостей
COPY package*.json ./

# Устанавливаем только production зависимости и ffmpeg
RUN apk add --no-cache ffmpeg && npm ci --only=production

# Копируем собранное приложение из этапа сборки
COPY --from=builder /app/dist ./dist

# Копируем Prisma схему и сгенерированный клиент
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma

# Копируем env файлы если они существуют
COPY envs/ ./envs/

# Загружаем переменные окружения из файла envs/.env.production
RUN DATABASE_URL=$(grep DATABASE_URL envs/.env.production | cut -d '=' -f2- | tr -d '"') && \
    export DATABASE_URL && \
    JWT_SECRET=$(grep JWT_SECRET envs/.env.production | cut -d '=' -f2-) && \
    export JWT_SECRET && \
    S3_ENDPOINT=$(grep S3_ENDPOINT envs/.env.production | cut -d '=' -f2- | tr -d '"') && \
    export S3_ENDPOINT && \
    echo "Переменные окружения загружены:" && \
    echo "DATABASE_URL = $DATABASE_URL" && \
    echo "JWT_SECRET = ${JWT_SECRET:0:10}..." && \
    echo "S3_ENDPOINT = $S3_ENDPOINT"

# Генерируем Prisma Client в продакшн-среде
RUN npx prisma generate

# Создаем директорию для базы данных и выполняем миграции с принудительным сбросом
# Устанавливаем переменные окружения напрямую и выполняем миграции
RUN DATABASE_URL=$(grep DATABASE_URL envs/.env.production | cut -d '=' -f2- | tr -d '"') && \
    export DATABASE_URL && \
    echo "DATABASE_URL установлена: $DATABASE_URL" && \
    mkdir -p ./prisma && \
    npx prisma migrate deploy

# Открываем порт
EXPOSE $BACKEND_PORT

# Запускаем приложение
CMD ["npm", "run", "start:prod"]