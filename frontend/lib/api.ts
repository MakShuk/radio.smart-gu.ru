/**
 * Утилиты для работы с API
 * Централизованная логика для всех fetch запросов
 */

// Импорт конфигурации
import { apiConfig } from "@/config/api.config";
import { envConfig } from "@/config/env.config";

// Базовые настройки API из конфигурации
const API_BASE_URL = apiConfig.baseURL;
const ENABLE_API_LOGGING = envConfig.ENABLE_API_LOGGING;

// На сервере (SSR) предпочитаем явный INTERNAL_API_URL, иначе используем публичный API_BASE_URL.
// Жёсткий fallback на хост `backend` убран, т.к. он доступен только внутри docker-compose сети.
const SERVER_INTERNAL_API_BASE: string =
  (typeof process !== "undefined" && process?.env?.["INTERNAL_API_URL"]) ||
  API_BASE_URL;

/**
 * Функция для логирования API запросов
 */
function logApiRequest(method: string, url: string, config?: RequestInit) {
  if (!ENABLE_API_LOGGING || process.env.NODE_ENV !== "development") return;

  const timestamp = new Date().toISOString();

  // Логирование только в development режиме
  if (process.env.NODE_ENV === "development") {
    console.info(`🌐 API Request [${timestamp}] ${method} ${url}`);
    if (config?.headers) {
      console.info(`📋 Headers:`, config.headers);
    }
    if (config?.body) {
      try {
        const body =
          typeof config.body === "string"
            ? JSON.parse(config.body)
            : config.body;

        console.info(`📦 Body:`, body);
      } catch {
        console.info(`📦 Body:`, config.body);
      }
    }
  }
}

/**
 * Функция для логирования ответов API
 */
function logApiResponse(
  method: string,
  url: string,
  response: Response,
  data?: any,
) {
  if (!ENABLE_API_LOGGING || process.env.NODE_ENV !== "development") return;

  const timestamp = new Date().toISOString();
  const statusColor = response.ok ? "✅" : "❌";

  // Логирование только в development режиме
  if (process.env.NODE_ENV === "development") {
    console.info(
      `🌐 API Response [${timestamp}] ${statusColor} ${method} ${url} -> ${response.status} ${response.statusText}`,
    );
    if (data) {
      console.info(`📥 Response Data:`, data);
    }
  }
}

// Типы для конфигурации запросов
export interface ApiRequestConfig extends RequestInit {
  requiresAuth?: boolean;
  skipAuthRefresh?: boolean;
}

// Типы ответов API
export interface ApiResponse<T = any> {
  data?: T;
  message?: string;
  error?: string;
}

// Класс для обработки ошибок API
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public response?: any,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/**
 * Обновляет токен доступа
 */
async function refreshToken(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      credentials: "include",
    });

    return response.ok;
  } catch (error) {
    // Логирование только в development режиме
    if (process.env.NODE_ENV === "development") {
      console.error("Ошибка обновления токена:", error);
    }

    return false;
  }
}

/**
 * Универсальная функция для выполнения API запросов
 */
export async function apiRequest<T = any>(
  endpoint: string,
  config: ApiRequestConfig = {},
): Promise<T> {
  const {
    requiresAuth = false,
    skipAuthRefresh = false,
    headers = {},
    ...restConfig
  } = config;

  // Формируем полный URL
  // - на клиенте используем относительные пути → пойдём через тот же origin (Nginx проксирует к бэку)
  // - на сервере (SSR) используем внутренний BASE (nginx или INTERNAL_API_URL)
  const isBrowser = typeof window !== "undefined";
  const baseForRequest = isBrowser ? "" : SERVER_INTERNAL_API_BASE;
  const url = endpoint.startsWith("http")
    ? endpoint
    : `${baseForRequest}${endpoint}`;

  // Базовые заголовки
  const defaultHeaders: HeadersInit = {
    "Content-Type": "application/json",
    ...headers,
  };

  // Конфигурация запроса
  const requestConfig: RequestInit = {
    headers: defaultHeaders,
    credentials: requiresAuth ? "include" : "same-origin",
    ...restConfig,
  };

  try {
    // Логируем запрос
    logApiRequest(restConfig.method || "GET", url, requestConfig);

    let response = await fetch(url, requestConfig);

    // Если требуется авторизация и получили 401, пытаемся обновить токен
    if (requiresAuth && response.status === 401 && !skipAuthRefresh) {
      const isRefreshSuccessful = await refreshToken();

      if (isRefreshSuccessful) {
        // Повторяем запрос с обновленным токеном
        logApiRequest(restConfig.method || "GET", url, requestConfig);
        response = await fetch(url, requestConfig);
      } else {
        // Перенаправляем на страницу входа
        if (typeof window !== "undefined") {
          window.location.href = "/login";
        }
        throw new ApiError("Требуется повторная авторизация", 401);
      }
    }

    // Обрабатываем ответ
    let data: any;
    const contentType = response.headers.get("content-type");

    if (contentType && contentType.includes("application/json")) {
      data = await response.json();
    } else {
      data = await response.text();
    }

    if (!response.ok) {
      // Логируем ошибочный ответ
      logApiResponse(restConfig.method || "GET", url, response, data);

      const errorMessage =
        data?.message || `HTTP ${response.status}: ${response.statusText}`;

      throw new ApiError(errorMessage, response.status, data);
    }

    // Логируем успешный ответ
    logApiResponse(restConfig.method || "GET", url, response, data);

    return data;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    // Детальная обработка сетевых ошибок (только в development)
    if (process.env.NODE_ENV === "development") {
      console.error("Ошибка сети:", error);
      console.error("URL запроса:", url);
      console.error("Конфигурация запроса:", requestConfig);
    }

    // Определяем тип ошибки для более точного сообщения
    let errorMessage = "Ошибка сети. Проверьте подключение к серверу.";

    if (
      error instanceof TypeError &&
      error.message.includes("Failed to fetch")
    ) {
      errorMessage = `Не удается подключиться к серверу ${baseForRequest || "<same-origin>"}. Проверьте доступность сервера.`;
    } else if (
      error instanceof TypeError &&
      error.message.includes("NetworkError")
    ) {
      errorMessage = "Ошибка сети. Проверьте подключение к интернету.";
    }

    throw new ApiError(errorMessage, 0);
  }
}

/**
 * Специализированные методы для разных типов запросов
 */
export const api = {
  // GET запрос
  get: <T = any>(
    endpoint: string,
    config?: Omit<ApiRequestConfig, "method" | "body">,
  ) => apiRequest<T>(endpoint, { ...config, method: "GET" }),

  // POST запрос
  post: <T = any>(
    endpoint: string,
    data?: any,
    config?: Omit<ApiRequestConfig, "method">,
  ) =>
    apiRequest<T>(endpoint, {
      ...config,
      method: "POST",
      body: data ? JSON.stringify(data) : undefined,
    }),

  // PUT запрос
  put: <T = any>(
    endpoint: string,
    data?: any,
    config?: Omit<ApiRequestConfig, "method">,
  ) =>
    apiRequest<T>(endpoint, {
      ...config,
      method: "PUT",
      body: data ? JSON.stringify(data) : undefined,
    }),

  // DELETE запрос
  delete: <T = any>(
    endpoint: string,
    data?: any,
    config?: Omit<ApiRequestConfig, "method">,
  ) =>
    apiRequest<T>(endpoint, {
      ...config,
      method: "DELETE",
      body: data ? JSON.stringify(data) : undefined,
    }),

  // PATCH запрос
  patch: <T = any>(
    endpoint: string,
    data?: any,
    config?: Omit<ApiRequestConfig, "method">,
  ) =>
    apiRequest<T>(endpoint, {
      ...config,
      method: "PATCH",
      body: data ? JSON.stringify(data) : undefined,
    }),
};

/**
 * Методы для работы с аутентификацией
 */
export const authApi = {
  // Регистрация пользователя
  register: (userData: { username: string; email: string; password: string }) =>
    api.post("/users", userData),

  // Вход в систему
  login: (credentials: { email: string; password: string }) =>
    api.post("/auth/login", credentials, { credentials: "include" }),

  // Выход из системы
  logout: () => api.post("/auth/logout", {}, { credentials: "include" }),

  // Получение профиля пользователя
  getProfile: <T = any>() =>
    api.get<T>("/users/me", { credentials: "include" }),

  // Обновление токена
  refreshToken: () => api.post("/auth/refresh", {}, { skipAuthRefresh: true }),
};

/**
 * Типы и методы Admin Users API
 */
export type AdminUserRole = "USER" | "MODERATOR" | "ADMIN" | "SUPER_ADMIN";

export interface AdminUsersListItem {
  id: number;
  email: string;
  username: string;
  role: AdminUserRole;
  isBlocked: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUsersListParams {
  search?: string;
  role?: AdminUserRole;
  isBlocked?: boolean;
  createdFrom?: string; // ISO
  createdTo?: string; // ISO
  skip?: number;
  take?: number;
  sortBy?: "createdAt" | "updatedAt" | "email" | "username" | "role";
  sortOrder?: "asc" | "desc";
}

export interface AdminUsersListResponse {
  total: number;
  skip: number;
  take: number;
  data: AdminUsersListItem[];
}

function buildQuery(params: Record<string, any>): string {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    if (typeof value === "boolean") {
      searchParams.set(key, value ? "true" : "false");
    } else {
      searchParams.set(key, String(value));
    }
  });
  const qs = searchParams.toString();

  return qs ? `?${qs}` : "";
}

export const usersApi = {
  list: (
    params: AdminUsersListParams = {},
  ): Promise<AdminUsersListResponse> => {
    const qs = buildQuery(params);

    // Admin API использует глобальный префикс /admin/api и версию v1
    return api.get(`/admin/api/v1/users${qs}`, {
      requiresAuth: true,
      credentials: "include",
    });
  },
  getById: (id: number): Promise<AdminUsersListItem> =>
    api.get(`/admin/api/v1/users/${id}`, {
      requiresAuth: true,
      credentials: "include",
    }),
  updateRole: (id: number, role: AdminUserRole): Promise<AdminUsersListItem> =>
    api.patch(
      `/admin/api/v1/users/${id}/role`,
      { role },
      {
        requiresAuth: true,
        credentials: "include",
      },
    ),
  setBlocked: (id: number, isBlocked: boolean): Promise<AdminUsersListItem> =>
    api.patch(
      `/admin/api/v1/users/${id}/block`,
      { isBlocked },
      {
        requiresAuth: true,
        credentials: "include",
      },
    ),
  delete: (id: number): Promise<{ success: boolean }> =>
    api.delete(`/admin/api/v1/users/${id}`, {
      requiresAuth: true,
      credentials: "include",
    }),
};

/**
 * Типы и методы Articles API
 */
export type ArticleStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED" | "DELETED";

export interface ArticleRefTag {
  id?: string;
  name: string;
  slug: string;
}

export interface ArticleRefCategory {
  id?: string;
  name: string;
  slug: string;
}

export interface ContentBlockDto {
  id?: string;
  type: string;
  order: number;
  content: Record<string, any>;
  settings?: Record<string, any> | null;
  metadata?: Record<string, any> | null;
}

export interface ArticleItem {
  id: number;
  title: string;
  slug: string;
  excerpt?: string | null;
  metadata?: Record<string, any> | null;
  settings?: Record<string, any> | null;
  status: ArticleStatus;
  metaTitle?: string | null;
  metaDescription?: string | null;
  featuredImage?: string | null;
  gallery?: Array<Record<string, any>> | null;
  publishedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  author: { id: number; username: string; email: string };
  tags: ArticleRefTag[];
  categories: ArticleRefCategory[];
  contentBlocks: ContentBlockDto[];
}

export interface ArticlesListParams {
  status?: ArticleStatus;
  authorId?: number;
  skip?: number;
  take?: number;
}

export const articlesApi = {
  list: (params: ArticlesListParams = {}): Promise<ArticleItem[]> => {
    const qs = buildQuery(params as Record<string, any>);

    // Публичный список (исключён из admin префикса на бэкенде)
    return api.get(`/articles${qs}`, {
      credentials: "include",
    });
  },

  getBySlug: (slug: string): Promise<ArticleItem> =>
    api.get(`/articles/${encodeURIComponent(slug)}`, {
      credentials: "include",
    }),

  // Админские операции требуют авторизации и версии v1
  create: (
    data: Partial<ArticleItem> & { title: string; slug: string },
  ): Promise<ArticleItem> =>
    api.post(`/admin/api/v1/articles`, data, {
      requiresAuth: true,
      credentials: "include",
    }),

  update: (id: number, data: Partial<ArticleItem>): Promise<ArticleItem> =>
    api.patch(`/admin/api/v1/articles/${id}`, data, {
      requiresAuth: true,
      credentials: "include",
    }),

  publish: (id: number): Promise<ArticleItem> =>
    api.patch(`/admin/api/v1/articles/${id}/publish`, undefined, {
      requiresAuth: true,
      credentials: "include",
    }),

  unpublish: (id: number): Promise<ArticleItem> =>
    api.patch(`/admin/api/v1/articles/${id}/unpublish`, undefined, {
      requiresAuth: true,
      credentials: "include",
    }),

  archive: (id: number): Promise<ArticleItem> =>
    api.patch(`/admin/api/v1/articles/${id}/archive`, undefined, {
      requiresAuth: true,
      credentials: "include",
    }),

  unarchive: (id: number): Promise<ArticleItem> =>
    api.patch(`/admin/api/v1/articles/${id}/unarchive`, undefined, {
      requiresAuth: true,
      credentials: "include",
    }),

  delete: (id: number): Promise<{ success: boolean }> =>
    api.delete(`/admin/api/v1/articles/${id}`, {
      requiresAuth: true,
      credentials: "include",
    }),

  bulkPublish: (ids: number[]) =>
    api.post(
      `/admin/api/v1/articles/bulk/publish`,
      { ids },
      { requiresAuth: true, credentials: "include" },
    ),

  bulkUnpublish: (ids: number[]) =>
    api.post(
      `/admin/api/v1/articles/bulk/unpublish`,
      { ids },
      { requiresAuth: true, credentials: "include" },
    ),

  bulkArchive: (ids: number[]) =>
    api.post(
      `/admin/api/v1/articles/bulk/archive`,
      { ids },
      { requiresAuth: true, credentials: "include" },
    ),

  bulkDelete: (ids: number[]) =>
    api.post(
      `/admin/api/v1/articles/bulk/delete`,
      { ids },
      { requiresAuth: true, credentials: "include" },
    ),
};

/**
 * Media API (S3/MinIO presign + delete)
 */
export interface PresignRequest {
  key: string;
  contentType: string;
  contentLength: number;
}

export interface PresignResponse {
  uploadUrl: string;
  key: string;
  publicUrl?: string;
  expiresInSeconds: number;
}

export const mediaApi = {
  presign: (data: PresignRequest): Promise<PresignResponse> =>
    api.post(`/admin/api/v1/media/presign`, data, {
      requiresAuth: true,
      credentials: "include",
    }),
  delete: (key: string): Promise<void> =>
    api.delete(`/admin/api/v1/media`, {
      requiresAuth: true,
      credentials: "include",
      body: JSON.stringify({ key }),
      headers: { "Content-Type": "application/json" },
    }),
};

/**
 * Типы и методы Taxonomy API (Tags & Categories)
 */
export interface TaxonomyTagItem {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  updatedAt: string;
}

export interface TaxonomyCategoryItem {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  updatedAt: string;
}

export interface TaxonomyListParams {
  search?: string;
  skip?: number;
  take?: number;
}

export const taxonomyApi = {
  tags: {
    list: (params: TaxonomyListParams = {}): Promise<TaxonomyTagItem[]> => {
      const qs = buildQuery(params as Record<string, any>);

      return api.get(`/taxonomy/tags${qs}`);
    },
    getBySlug: (slug: string): Promise<TaxonomyTagItem> =>
      api.get(`/taxonomy/tags/${encodeURIComponent(slug)}`),
    create: (data: { name: string; slug: string }): Promise<TaxonomyTagItem> =>
      api.post(`/admin/api/v1/taxonomy/tags`, data, {
        requiresAuth: true,
        credentials: "include",
      }),
    update: (
      id: string,
      data: { name?: string; slug?: string },
    ): Promise<TaxonomyTagItem> =>
      api.patch(`/admin/api/v1/taxonomy/tags/${id}`, data, {
        requiresAuth: true,
        credentials: "include",
      }),
    delete: (id: string): Promise<TaxonomyTagItem> =>
      api.delete(`/admin/api/v1/taxonomy/tags/${id}`, {
        requiresAuth: true,
        credentials: "include",
      }),
  },
  categories: {
    list: (
      params: TaxonomyListParams = {},
    ): Promise<TaxonomyCategoryItem[]> => {
      const qs = buildQuery(params as Record<string, any>);

      return api.get(`/taxonomy/categories${qs}`);
    },
    getBySlug: (slug: string): Promise<TaxonomyCategoryItem> =>
      api.get(`/taxonomy/categories/${encodeURIComponent(slug)}`),
    create: (data: {
      name: string;
      slug: string;
    }): Promise<TaxonomyCategoryItem> =>
      api.post(`/admin/api/v1/taxonomy/categories`, data, {
        requiresAuth: true,
        credentials: "include",
      }),
    update: (
      id: string,
      data: { name?: string; slug?: string },
    ): Promise<TaxonomyCategoryItem> =>
      api.patch(`/admin/api/v1/taxonomy/categories/${id}`, data, {
        requiresAuth: true,
        credentials: "include",
      }),
    delete: (id: string): Promise<TaxonomyCategoryItem> =>
      api.delete(`/admin/api/v1/taxonomy/categories/${id}`, {
        requiresAuth: true,
        credentials: "include",
      }),
  },
};

/**
 * Типы и методы Audit Logs API
 */
export interface AuditActor {
  id: number;
  email: string;
  username: string;
  role: AdminUserRole;
}

export interface AuditLogItem {
  id: number;
  actorId?: number | null;
  actor?: AuditActor | null;
  action: string;
  entity?: string | null;
  entityId?: string | null;
  before?: Record<string, any> | null;
  after?: Record<string, any> | null;
  ip?: string | null;
  userAgent?: string | null;
  metadata?: Record<string, any> | null;
  createdAt: string;
}

export interface AuditLogsListResponse {
  total: number;
  skip: number;
  take: number;
  data: AuditLogItem[];
}

export interface AuditLogsListParams {
  actorId?: number;
  action?: string;
  entity?: string;
  entityId?: string;
  createdFrom?: string; // ISO
  createdTo?: string; // ISO
  skip?: number;
  take?: number;
}

export const auditApi = {
  list: (params: AuditLogsListParams = {}): Promise<AuditLogsListResponse> => {
    const qs = buildQuery(params as Record<string, any>);

    return api.get(`/admin/api/v1/audit-logs${qs}`, {
      requiresAuth: true,
      credentials: "include",
    });
  },
  getById: (id: number): Promise<AuditLogItem> =>
    api.get(`/admin/api/v1/audit-logs/${id}`, {
      requiresAuth: true,
      credentials: "include",
    }),
};

/**
 * Settings API (Admin, SUPER_ADMIN only)
 */
export interface AppSettings {
  site: { name: string; description: string; url: string };
  flags: {
    registrationEnabled: boolean;
    commentsEnabled: boolean;
    maintenanceMode: boolean;
  };
}

export const settingsApi = {
  get: (): Promise<AppSettings> =>
    api.get(`/admin/api/v1/settings`, {
      requiresAuth: true,
      credentials: "include",
    }),
  update: (data: Partial<AppSettings>): Promise<AppSettings> =>
    api.patch(`/admin/api/v1/settings`, data, {
      requiresAuth: true,
      credentials: "include",
    }),
};

/**
 * Admin Stats API
 */
export interface AdminStats {
  usersTotal: number;
  articlesTotal: number;
}

export const statsApi = {
  get: (): Promise<AdminStats> =>
    api.get(`/admin/api/v1/stats`, {
      requiresAuth: true,
      credentials: "include",
    }),
};

/**
 * Feedback API
 */
export type FeedbackStatus = "NEW" | "IN_PROGRESS" | "RESOLVED" | "ARCHIVED";

export interface FeedbackItem {
  id: number;
  name: string;
  email?: string | null;
  phone?: string | null;
  subject?: string | null;
  message: string;
  status: FeedbackStatus;
  source?: string | null;
  metadata?: Record<string, any> | null;
  createdAt: string;
  updatedAt: string;
  processedAt?: string | null;
  processedById?: number | null;
}

export interface FeedbackListResponse {
  total: number;
  skip: number;
  take: number;
  data: FeedbackItem[];
}

export const feedbackApi = {
  createPublic: (data: {
    name: string;
    email?: string;
    phone?: string;
    subject?: string;
    message: string;
    source?: string;
  }): Promise<FeedbackItem> => api.post(`/feedback`, data),

  list: (
    params: {
      skip?: number;
      take?: number;
      status?: FeedbackStatus;
      search?: string;
    } = {},
  ): Promise<FeedbackListResponse> => {
    const qs = buildQuery(params as Record<string, any>);

    return api.get(`/admin/api/v1/feedback${qs}`, {
      requiresAuth: true,
      credentials: "include",
    });
  },

  getById: (id: number): Promise<FeedbackItem> =>
    api.get(`/admin/api/v1/feedback/${id}`, {
      requiresAuth: true,
      credentials: "include",
    }),

  updateStatus: (id: number, status: FeedbackStatus): Promise<FeedbackItem> =>
    api.patch(
      `/admin/api/v1/feedback/${id}/status`,
      { status },
      { requiresAuth: true, credentials: "include" },
    ),

  delete: (id: number): Promise<{ success: boolean }> =>
    api.delete(`/admin/api/v1/feedback/${id}`, {
      requiresAuth: true,
      credentials: "include",
    }),
};

/**
 * Типизированный SDK
 * После генерации `frontend/types/sdk.ts` можно импортировать типы и пути.
 */
export type {
  paths as ApiPaths,
  components as ApiComponents,
} from "@/types/sdk";

/**
 * Хук для обработки ошибок API
 */
export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Произошла неизвестная ошибка";
}
