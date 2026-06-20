# Этап сборки
FROM node:18-alpine AS builder
WORKDIR /app

# Определяем аргументы сборки для переменных окружения Next.js
ARG NEXT_PUBLIC_API_URL=http://localhost:5691
ARG NEXT_PUBLIC_ENABLE_API_LOGGING=false
ARG NODE_ENV=production

# Устанавливаем переменные окружения на этапе сборки
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_ENABLE_API_LOGGING=$NEXT_PUBLIC_ENABLE_API_LOGGING
ENV NODE_ENV=$NODE_ENV

# Копируем package.json и устанавливаем зависимости
COPY package.json package-lock.json .npmrc* ./
# Включаем dev-зависимости: Next.js читает пути (paths) из tsconfig.json
# только при установленном пакете typescript (devDependency); иначе @/* не резолвится.
RUN NODE_ENV=development npm ci

# Копируем исходный код и собираем приложение
COPY . .
RUN npm run build

# Финальный образ
FROM node:18-alpine
WORKDIR /app
ENV NODE_ENV=production

# Ставим только production-зависимости (без devDeps — typescript/jest/eslint не нужны в runtime)
COPY package.json package-lock.json ./
RUN npm ci --only=production

# Копируем собранное приложение из builder стадии
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next ./.next

EXPOSE 2997
CMD ["npm", "start"]
