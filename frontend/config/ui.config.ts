/**
 * Конфигурация пользовательского интерфейса
 * Минимальная конфигурация для базовых настроек темы
 */

export const uiConfig = {
  // Настройки темы
  theme: {
    default: "system" as const,
    themes: ["light", "dark", "system"] as const,
    enableSystem: true,
    disableTransitionOnChange: false,
  },
};
