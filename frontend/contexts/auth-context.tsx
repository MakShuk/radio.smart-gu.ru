"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";

import { authApi } from "@/lib/api";

type UserRole = "USER" | "MODERATOR" | "ADMIN" | "SUPER_ADMIN";

interface User {
  id: string;
  email: string;
  username: string;
  role: UserRole;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: { email: string; password: string }) => Promise<User>;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const isAuthenticated = user !== null;

  // Проверка аутентификации при загрузке
  const checkAuth = async () => {
    try {
      const userData = await authApi.getProfile();

      setUser(userData);
    } catch (_error) {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  // Функция входа
  const login = async (credentials: {
    email: string;
    password: string;
  }): Promise<User> => {
    try {
      await authApi.login(credentials);
      // После успешного входа получаем данные пользователя и сохраняем
      const userData = await authApi.getProfile<User>();

      setUser(userData);

      return userData;
    } catch (error) {
      setUser(null);
      throw error;
    }
  };

  // Функция выхода
  const logout = async () => {
    try {
      await authApi.logout();
    } catch (_error) {
      console.error("Ошибка при выходе:", _error);
    } finally {
      setUser(null);
      // Перенаправляем на главную страницу
      window.location.href = "/";
    }
  };

  // Функция обновления данных аутентификации
  const refreshAuth = async () => {
    await checkAuth();
  };

  useEffect(() => {
    // Отключаем автоматическую проверку профиля на всех страницах
    setIsLoading(false);
  }, []);

  const value: AuthContextType = {
    user,
    isAuthenticated,
    isLoading,
    login,
    logout,
    refreshAuth,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error("useAuth должен использоваться внутри AuthProvider");
  }

  return context;
}
