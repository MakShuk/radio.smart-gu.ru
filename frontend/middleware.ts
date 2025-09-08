import type { NextRequest } from "next/server";

import { NextResponse } from "next/server";

import { sanitizeRedirectParam } from "./lib/redirect-validator";

import { securityConfig } from "@/config/security.config";

// Используем конфигурацию из security.config
const protectedRoutes = securityConfig.protectedRoutes;
const publicRoutes = securityConfig.publicRoutes;
const securityHeaders = securityConfig.headers;

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Получаем JWT токен из cookies
  const token = request.cookies.get("access_token")?.value;
  const isAuthenticated = !!token;

  // Проверка защищенных роутов
  if (protectedRoutes.some((route) => pathname.startsWith(route))) {
    if (!isAuthenticated) {
      // Перенаправляем на страницу входа
      const loginUrl = new URL("/login", request.url);

      // Валидируем pathname перед установкой redirect параметра
      const safeRedirect = sanitizeRedirectParam(pathname);

      if (safeRedirect) {
        loginUrl.searchParams.set("redirect", safeRedirect);
      }

      return NextResponse.redirect(loginUrl);
    }
  }

  // Проверка публичных роутов (redirect if already authenticated)
  // Корневой путь '/' должен сравниваться строго, иначе он матчится на все пути
  const isPublicRoute = publicRoutes.some((route) =>
    route === "/" ? pathname === "/" : pathname.startsWith(route),
  );

  if (
    isPublicRoute &&
    isAuthenticated &&
    pathname !== "/" &&
    pathname !== "/login"
  ) {
    // Перенаправляем на главную страницу
    return NextResponse.redirect(new URL("/", request.url));
  }

  // Создаем response с дополнительными security заголовками
  const response = NextResponse.next();

  // Добавляем security заголовки из конфигурации
  Object.entries(securityHeaders).forEach(([key, value]) => {
    response.headers.set(key, value);
  });

  // Устанавливаем Strict-Transport-Security для production
  if (process.env.NODE_ENV === "production") {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains",
    );
  }

  return response;
}

// Конфигурация для каких роутов запускать middleware
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (public folder)
     */
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.).*)",
  ],
};
