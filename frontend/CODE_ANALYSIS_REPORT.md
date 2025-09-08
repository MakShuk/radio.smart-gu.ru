# Отчет по анализу неиспользуемого и избыточного кода

**Дата анализа:** 2025-01-08  
**Проект:** radio.smart-guru/frontend  
**Версия:** 0.0.1

## Резюме

Проект представляет собой Next.js приложение с TypeScript, содержащее конфигурационные файлы, контексты, утилиты и основные страницы. В ходе анализа выявлено несколько категорий неиспользуемого и избыточного кода.

---

## 🔴 Критические проблемы

### 1. Отсутствующие компоненты
**Файл:** `app/page.tsx`  
**Проблема:** Импортируются несуществующие компоненты

```typescript
// Эти компоненты импортируются, но файлы не существуют:
import HomeHero from "./components/home-hero";
import ProgramCard from "./components/program-card";
import PortalCard from "./components/portal-card";
import LocationCard from "./components/location-card";
import ReviewsCard from "./components/reviews-card";
import FaqCard from "./components/faq-card";
import LastCard from "./components/last-card";
import ScrollRegistrationButton from "./components/scroll-registration-button";
```

**Рекомендация:** Удалить импорты или создать недостающие компоненты.

### 2. Закомментированный импорт
**Файл:** `app/page.tsx`  
**Строка:** 9

```typescript
/* import PriceCard from "./components/price-card"; */
```

**Рекомендация:** Полностью удалить закомментированный код.

---

## 🟡 Неиспользуемые зависимости в package.json

### UI библиотеки (возможно избыточные)
```json
{
  "@headlessui/react": "^2.2.2",
  "@heroicons/react": "^2.2.0",
  "@heroui/avatar": "^2.2.15",
  "@heroui/button": "2.2.17",
  "@heroui/card": "^2.2.18",
  "@heroui/chip": "^2.2.15",
  "@heroui/code": "2.2.12",
  "@heroui/divider": "^2.2.13",
  "@heroui/dropdown": "^2.3.19",
  "@heroui/input": "2.4.17",
  "@heroui/kbd": "2.2.13",
  "@heroui/link": "2.2.14",
  "@heroui/listbox": "2.3.16",
  "@heroui/navbar": "2.2.15",
  "@heroui/snippet": "2.2.18",
  "@heroui/switch": "2.2.15",
  "@heroui/system": "2.4.13",
  "@heroui/theme": "2.4.13",
  "@heroui/user": "^2.2.15"
}
```

**Статус:** Большинство компонентов из HeroUI не используются в коде  
**Рекомендация:** Провести аудит и удалить неиспользуемые пакеты

### Дополнительные потенциально неиспользуемые пакеты
```json
{
  "@tanstack/react-table": "^8.21.3",
  "@tiptap/react": "3.0.9",
  "@tiptap/starter-kit": "3.0.9",
  "intl-messageformat": "^10.5.0",
  "typed.js": "^2.1.0"
}
```

---

## 🟡 Неиспользуемые конфигурации

### 1. Конфигурация шрифтов
**Файл:** `config/fonts.ts`  
**Проблема:** Шрифты определены, но не используются в приложении

```typescript
export const fontSans = Roboto({
  subsets: ["latin"],
  weight: ["300", "400", "500", "700"],
  variable: "--font-sans",
});

export const fontHeading = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-heading",
});

export const fontMono = FontMono({
  subsets: ["latin"],
  variable: "--font-mono",
});
```

**Рекомендация:** Интегрировать шрифты в layout.tsx или удалить файл.

### 2. Избыточная конфигурация UI
**Файл:** `config/ui.config.ts`  
**Проблема:** Много неиспользуемых настроек навигации и компонентов

```typescript
// Неиспользуемые конфигурации:
navigation: {
  mainNav: [
    { title: "Главная", href: "/" },
    { title: "О нас", href: "/about" },
    { title: "Контакты", href: "/contact" }
  ],
  sidebarNav: [
    { title: "Панель управления", href: "/dashboard", icon: "dashboard" },
    { title: "Настройки", href: "/settings", icon: "settings" }
  ]
},
components: {
  button: { variants: [...], sizes: [...] },
  input: { variants: [...] },
  card: { variants: [...] }
}
```

### 3. Неиспользуемый site.ts
**Файл:** `config/site.ts`  
**Проблема:** Файл создает конфигурацию сайта, но она не импортируется нигде

---

## 🟡 Неиспользуемые контексты

### 1. AuthContext
**Файл:** `contexts/auth-context.tsx`  
**Проблема:** Контекст аутентификации не используется в приложении  
**Размер:** 119 строк

**Используемые методы:** Нет  
**Рекомендация:** Удалить или интегрировать в layout.tsx

### 2. PreloaderContext
**Файл:** `contexts/preloader-context.tsx`  
**Проблема:** Контекст прелоадера не используется в приложении  
**Размер:** 145 строк

---

## 🟡 Неиспользуемые утилиты

### 1. Утилиты конфигурации
**Файл:** `lib/config.utils.ts`  
**Проблема:** Функции экспортируются в `config/index.ts`, но не используются

```typescript
// Неиспользуемые функции:
export function getConfigValue<T>(value: T | undefined, defaultValue: T): T
export function validateConfig(config: Record<string, any>): boolean  
export function buildCSPString(csp: Record<string, string>): string
export function isProduction(): boolean
export function isDevelopment(): boolean
export function parseIntSafe(value: string | undefined, defaultValue: number): number
export function parseBooleanSafe(value: string | undefined, defaultValue: boolean): boolean
```

### 2. Валидатор редиректов
**Файл:** `lib/redirect-validator.ts`  
**Проблема:** Используется только `sanitizeRedirectParam` в middleware, остальные функции не используются

```typescript
// Неиспользуемые функции:
export function isValidRedirectUrl(url: string): boolean
export function getSafeRedirectUrl(url: string | null, defaultUrl: string = "/profile"): string
```

### 3. Toast утилиты
**Файл:** `lib/toast.ts`  
**Проблема:** Утилиты для уведомлений не используются в приложении

---

## 🟡 Неиспользуемые типы

### 1. API типы
**Файл:** `types/api.ts`  
**Проблема:** Определены интерфейсы, но они не используются

```typescript
// Неиспользуемые типы:
interface LoginCredentials
interface RegisterData  
interface AuthResponse
interface ApiErrorResponse
interface PaginationParams
interface PaginatedResponse<T>
```

### 2. SDK типы
**Файл:** `types/sdk.ts`  
**Проблема:** Автогенерированный файл размером 1473 строки, но не используется в коде  
**Размер:** 32.5KB

---

## 🔵 Избыточный код

### 1. Дублирование CSP конфигурации
**Файлы:** `config/security.config.ts` и `next.config.js`  
**Проблема:** CSP конфигурация дублируется в двух местах

### 2. Множественные конфигурационные файлы
Проект содержит 8 конфигурационных файлов, многие из которых пересекаются по функциональности:
- `api.config.ts`
- `app.config.ts`  
- `env.config.ts`
- `security.config.ts`
- `ui.config.ts`
- `site.ts`
- `fonts.ts`
- `index.ts`

---

## 📊 Статистика

| Категория | Количество файлов | Размер (приблизительно) |
|-----------|-------------------|-------------------------|
| Неиспользуемые компоненты | 8 импортов | - |
| Неиспользуемые конфигурации | 4 файла | ~4KB |
| Неиспользуемые контексты | 2 файла | ~7KB |
| Неиспользуемые утилиты | 3 файла | ~6KB |
| Неиспользуемые типы | 2 файла | ~33KB |
| **Общий размер** | **11 файлов** | **~50KB** |

---

## 🚀 Рекомендации по оптимизации

### Высокий приоритет
1. **Исправить критические ошибки импорта** в `app/page.tsx`
2. **Удалить закомментированный код**
3. **Провести аудит зависимостей** в package.json

### Средний приоритет  
1. **Консолидировать конфигурации** - объединить похожие файлы
2. **Очистить неиспользуемые утилиты** и контексты
3. **Интегрировать или удалить** конфигурацию шрифтов

### Низкий приоритет
1. **Оптимизировать** автогенерированный SDK файл
2. **Рефакторить** дублирующуюся CSP конфигурацию

---

## ✅ Что работает хорошо

1. **Четкая структура проекта** с разделением на логические папки
2. **Хорошая типизация** с TypeScript
3. **Правильная настройка** ESLint с правилами для неиспользуемых импортов
4. **Безопасность** - настроен middleware с проверками безопасности

---

**Примечание:** Данный анализ основан на статическом анализе кода. Рекомендуется дополнительно запустить инструменты автоматического анализа (ESLint, unused-imports) для выявления дополнительных проблем.