import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { apiFetch } from '@/services/api';
import { User } from '@/types';
import { useTranslation } from 'react-i18next';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isEditorOrAdmin: boolean;
  isStaff: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const { i18n } = useTranslation();

  const refreshUser = useCallback(async () => {
    try {
      const res = await apiFetch<{ success: boolean; user: User }>('/auth/me');
      setUser(res.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    const res = await apiFetch<{ success: boolean; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setUser(res.user);
    if (res.user.preferences?.language) {
      i18n.changeLanguage(res.user.preferences.language);
    }
    return res.user;
  };

  const register = async (name: string, email: string, password: string) => {
    const res = await apiFetch<{ success: boolean; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, language: i18n.language === 'hi' ? 'hi' : 'en' }),
    });
    setUser(res.user);
    return res.user;
  };

  const logout = async () => {
    await apiFetch('/auth/logout', { method: 'POST' });
    setUser(null);
  };

  const isEditorOrAdmin = Boolean(user && ['editor', 'admin'].includes(user.role));
  const isStaff = Boolean(user && ['author', 'editor', 'admin'].includes(user.role));

  return (
    <AuthContext.Provider
      value={{ user, loading, isEditorOrAdmin, isStaff, login, register, logout, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
