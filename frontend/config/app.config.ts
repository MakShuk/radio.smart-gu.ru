/**
 * Общая конфигурация приложения
 */

import { envConfig } from "./env.config";

export const appConfig = {
  // Основная информация
  name: "ПЕРЕЗАГРУЗКА 2.0",
  version: "1.0.0",
  description:
    "Перезагрузка 2.0 — обновлённый тренинг по работе с эмоциями: как избегать откатов, останавливать внутренний диалог и жить в текущем моменте.",

  // Настройки приложения
  app: {
    locale: "ru-RU",
    timezone: "Europe/Moscow",
    currency: "RUB",
  },

  // Настройки производительности
  performance: {
    // Включить оптимизацию изображений для ускорения загрузки страниц
    enableImageOptimization: true,
    // Включить сжатие данных для уменьшения объема передаваемой информации
    enableCompression: true,
    // Включить кэширование для повышения производительности приложения
    enableCaching: true,
    // Время жизни кэша в секундах (3600 секунд = 1 час)
    cacheDuration: 3600, // 1 час
  },

  // Настройки SEO
  seo: {
    defaultTitle: "Перезагрузка 2.0",
    titleTemplate: "%s | Перезагрузка 2.0",
    defaultDescription:
      "Перезагрузка 2.0 — обновлённый тренинг по работе с эмоциями: как избегать откатов, останавливать внутренний диалог и жить в текущем моменте.",
    keywords: ["перезагрузка", "эмоции", "стресс", "саморазвитие", "осознанность"],
    author: "Maksim Shukin",
    robots: envConfig.IS_PRODUCTION ? "index,follow" : "noindex,nofollow",
  },

  // Настройки метрик
  analytics: {
    enabled: envConfig.IS_PRODUCTION,
    providers: {
      googleAnalytics: {
        enabled: false,
        trackingId: process.env.NEXT_PUBLIC_GA_TRACKING_ID,
      },
      vercelAnalytics: {
        enabled: true,
      },
    },
  },

  // Настройки PWA
  pwa: {
    enabled: true,
    name: "Перезагрузка 2.0",
    shortName: "Перезагрузка 2.0",
    description: "Перезагрузка 2.0 — обновлённый тренинг по работе с эмоциями: как избегать откатов, останавливать внутренний диалог и жить в текущем моменте.",
    themeColor: "#1a1a1a", // Мягкий темный фон для темной темы
    backgroundColor: "#1a1a1a", // Мягкий черный фон для темной темы
    display: "standalone",
    orientation: "portrait",
  },
};
