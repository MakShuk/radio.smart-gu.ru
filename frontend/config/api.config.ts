/**
 * Конфигурация API
 */

import { envConfig } from "./env.config";

export const apiConfig = {
  // Базовые URL
  baseURL: envConfig.API_BASE_URL,
  timeout: envConfig.API_TIMEOUT,

  // Эндпоинты
  endpoints: {
    auth: {
      login: "/auth/login",
      logout: "/auth/logout",
      refresh: "/auth/refresh",
      me: "/auth/me",
    },
    users: {
      list: "/users",
      detail: (id: string) => `/users/${id}`,
      create: "/users",
      update: (id: string) => `/users/${id}`,
      delete: (id: string) => `/users/${id}`,
    },
  },

  // Настройки запросов
  requestConfig: {
    headers: {
      "Content-Type": "application/json",
    },
    withCredentials: true,
  },

  // Настройки логирования
  logging: {
    enabled: envConfig.ENABLE_API_LOGGING,
    excludeEndpoints: ["/health", "/metrics"],
  },
};
