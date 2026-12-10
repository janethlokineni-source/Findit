'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';

export interface UserSession {
  id: string;
  name: string;
  email: string;
  campusId?: string;
  role: 'student' | 'finder' | 'admin';
}

interface AuthContextValue {
  user: UserSession | null;
  loading: boolean;
  dark: boolean;
  toggleDark: () => void;
  refreshUser: () => Promise<void>;
  demoLogin: (role: 'student' | 'finder' | 'admin') => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [dark, setDark] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      const data = await res.json();
      setUser(data.user || null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
    const saved = localStorage.getItem('findit_theme');
    const isDark = saved ? saved === 'dark' : true;
    setDark(isDark);
    document.documentElement.classList.toggle('dark', isDark);
  }, [refreshUser]);

  const toggleDark = () => {
    const next = !dark;
    setDark(next);
    localStorage.setItem('findit_theme', next ? 'dark' : 'light');
    document.documentElement.classList.toggle('dark', next);
  };

  const demoLogin = async (demoRole: 'student' | 'finder' | 'admin') => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ demoRole }),
    });
    const data = await res.json();
    if (data.user) {
      setUser(data.user);
      router.push('/dashboard');
      router.refresh();
    }
  };

  const signOut = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    router.push('/login');
    router.refresh();
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, dark, toggleDark, refreshUser, demoLogin, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
