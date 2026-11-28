'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from 'react';
import { useHris } from '@/context/HrisContext';
import { verifyEmployeeCredentials } from '@/lib/hris-logic';
import type { AuthSession } from '@/types/hris';

const AUTH_STORAGE_KEY = 'GENILANGIT_AUTH_SESSION_V1';
const AUTH_CHANGE_EVENT = 'genilangit-auth-change';
const SERVER_SENTINEL = '__ssr__';

export const ADMIN_DEFAULT_PASSCODE =
  process.env.NEXT_PUBLIC_ADMIN_PASSCODE || 'GENILANGIT2026';

interface AuthContextValue {
  session: AuthSession | null;
  isReady: boolean;
  loginAsEmployee: (
    petugasId: number,
    pinInput: string
  ) => { ok: true } | { ok: false; error: string };
  loginAsAdmin: (passcode: string) => { ok: true } | { ok: false; error: string };
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function subscribeAuth(onStoreChange: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === AUTH_STORAGE_KEY) {
      onStoreChange();
    }
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(AUTH_CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(AUTH_CHANGE_EVENT, onStoreChange);
  };
}

function getAuthSnapshot(): string {
  try {
    return window.localStorage.getItem(AUTH_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

function getAuthServerSnapshot(): string {
  return SERVER_SENTINEL;
}

function persistSession(next: AuthSession | null): void {
  try {
    if (next) {
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(next));
    } else {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

function parseSession(raw: string): AuthSession | null {
  if (!raw || raw === SERVER_SENTINEL) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (parsed.role === 'admin') {
      return { role: 'admin' };
    }
    if (parsed.role === 'karyawan' && typeof parsed.petugasId === 'number') {
      return { role: 'karyawan', petugasId: parsed.petugasId };
    }
  } catch {
    // Corrupted session falls back to signed-out cleanly
  }
  return null;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { db, isLoading: isDbLoading } = useHris();
  const rawSnapshot = useSyncExternalStore(
    subscribeAuth,
    getAuthSnapshot,
    getAuthServerSnapshot
  );

  const isClientMounted = rawSnapshot !== SERVER_SENTINEL;
  const parsedSession = useMemo(() => parseSession(rawSnapshot), [rawSnapshot]);

  const isInvalidEmployeeSession = useMemo(() => {
    if (!isClientMounted || isDbLoading || parsedSession?.role !== 'karyawan') {
      return false;
    }
    const found = db.petugas.find((p) => p.id === parsedSession.petugasId);
    return !found || found.status !== 'Aktif';
  }, [db.petugas, isClientMounted, isDbLoading, parsedSession]);

  useEffect(() => {
    if (isInvalidEmployeeSession) {
      persistSession(null);
    }
  }, [isInvalidEmployeeSession]);

  const session = isInvalidEmployeeSession ? null : parsedSession;
  const isReady = isClientMounted && !isDbLoading;

  const loginAsEmployee = useCallback(
    (
      petugasId: number,
      pinInput: string
    ): { ok: true } | { ok: false; error: string } => {
      const check = verifyEmployeeCredentials(db.petugas, petugasId, pinInput);
      if (!check.ok) {
        return { ok: false, error: check.error };
      }
      persistSession({ role: 'karyawan', petugasId: check.petugas.id });
      return { ok: true };
    },
    [db.petugas]
  );

  const loginAsAdmin = useCallback(
    (passcode: string): { ok: true } | { ok: false; error: string } => {
      if (passcode.trim() !== ADMIN_DEFAULT_PASSCODE) {
        return { ok: false, error: 'Kode akses Admin SDM tidak sesuai.' };
      }
      persistSession({ role: 'admin' });
      return { ok: true };
    },
    []
  );

  const logout = useCallback(() => {
    persistSession(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      isReady,
      loginAsEmployee,
      loginAsAdmin,
      logout,
    }),
    [session, isReady, loginAsEmployee, loginAsAdmin, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
