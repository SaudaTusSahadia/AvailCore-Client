"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { useData } from "@/context/DataContext";
import {
  demoAccountFor,
  getPublicUser,
  googleDemoAccount,
  loginWithPassword,
  SESSION_COOKIE,
  SESSION_KEY,
  syncRemoteUser,
  verifyLoginTotp,
  type LoginResult,
} from "@/lib/db";
import { authApi, clearAccessToken, isApiNetworkError } from "@/lib/api";
import type { Role, User } from "@/types";

const PENDING_KEY = "availcore.pending2fa";

export type TwoFactorPending = { userId: string; expiresAt: string; pendingToken?: string };

export function setPendingTwoFactor(userId: string, pendingToken?: string) {
  const payload: TwoFactorPending = {
    userId,
    expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
    ...(pendingToken ? { pendingToken } : {}),
  };
  try {
    window.sessionStorage.setItem(PENDING_KEY, JSON.stringify(payload));
  } catch {
    // Pending state is optional when sessionStorage is blocked.
  }
}

export function getPendingTwoFactor(): TwoFactorPending | null {
  try {
    const raw = window.sessionStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TwoFactorPending;
    if (!parsed.userId || new Date(parsed.expiresAt).getTime() < Date.now()) {
      window.sessionStorage.removeItem(PENDING_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearPendingTwoFactor() {
  try {
    window.sessionStorage.removeItem(PENDING_KEY);
  } catch {
    // Ignore storage errors.
  }
}

export type ResetState = { email: string; otp: string; demoCode: string };

type AuthContextValue = {
  user: User | null;
  ready: boolean;
  isAuthenticated: boolean;
  reset: ResetState;
  startReset: (email: string, demoCode?: string) => void;
  setResetOtp: (otp: string) => void;
  clearReset: () => void;
  login: (email: string, password: string) => LoginResult;
  loginDemo: (role: Role) => User;
  loginGoogle: () => User;
  verifyPendingTotp: (code: string) => Promise<User>;
  signInAfterVerification: (userId: string) => void;
  adoptRemoteUser: (user: User) => User;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function writeSession(userId: string) {
  window.localStorage.setItem(SESSION_KEY, JSON.stringify({ userId, createdAt: new Date().toISOString() }));
  document.cookie = `${SESSION_COOKIE}=1; path=/; max-age=${60 * 60 * 24 * 30}; SameSite=Lax`;
}

function clearSession() {
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore.
  }
  document.cookie = `${SESSION_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
}

function readSession(): { userId: string } | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { userId?: string };
    return parsed.userId ? { userId: parsed.userId } : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { db, ready: dataReady } = useData();
  const [session, setSession] = useState<{ userId: string } | null | undefined>(undefined);
  const [reset, setReset] = useState<ResetState>({ email: "", otp: "", demoCode: "" });

  useEffect(() => {
    setSession(readSession());
    const onStorage = (event: StorageEvent) => {
      if (event.key === SESSION_KEY) setSession(readSession());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const sessionUser = session && db ? db.users.find((u) => u.id === session.userId) ?? null : null;

  // A blocked account loses its session as soon as the change is observed.
  // A missing user is treated as "not loaded yet" rather than a reason to sign out, so a
  // freshly verified account is never kicked out while the tab's copy of the data catches up.
  useEffect(() => {
    if (!session || !db) return;
    const current = db.users.find((u) => u.id === session.userId);
    if (current?.isBlocked) {
      clearSession();
      setSession(null);
      toast.error("Your account has been blocked. You have been signed out.");
    }
  }, [db, session]);

  const adoptSession = useCallback((userId: string) => {
    writeSession(userId);
    setSession({ userId });
  }, []);

  const login = useCallback(
    (email: string, password: string): LoginResult => {
      const result = loginWithPassword(email, password);
      if (result.status === "ok") {
        adoptSession(result.user.id);
      } else if (result.status === "two-factor") {
        setPendingTwoFactor(result.user.id);
      }
      return result;
    },
    [adoptSession],
  );

  const loginDemo = useCallback(
    (role: Role) => {
      const account = demoAccountFor(role);
      adoptSession(account.id);
      return account;
    },
    [adoptSession],
  );

  const loginGoogle = useCallback(() => {
    const account = googleDemoAccount();
    adoptSession(account.id);
    return account;
  }, [adoptSession]);

  const adoptRemoteUser = useCallback(
    (remote: User) => {
      const synced = syncRemoteUser(remote);
      writeSession(synced.id);
      setSession({ userId: synced.id });
      return synced;
    },
    [],
  );

  const verifyPendingTotp = useCallback(
    async (code: string) => {
      const pending = getPendingTwoFactor();
      if (!pending) {
        throw new Error("Your sign-in attempt has expired. Please log in again.");
      }
      if (pending.pendingToken) {
        try {
          const result = await authApi.verifyTotp(code, pending.pendingToken);
          const account = adoptRemoteUser(result.user);
          clearPendingTwoFactor();
          return account;
        } catch (error) {
          if (!isApiNetworkError(error)) throw error;
        }
      }
      const account = await verifyLoginTotp(pending.userId, code);
      clearPendingTwoFactor();
      adoptSession(account.id);
      return account;
    },
    [adoptRemoteUser, adoptSession],
  );

  const signInAfterVerification = useCallback(
    (userId: string) => {
      adoptSession(userId);
    },
    [adoptSession],
  );

  const logout = useCallback(() => {
    void authApi.logout().catch(() => undefined);
    clearAccessToken();
    clearSession();
    clearPendingTwoFactor();
    setSession(null);
    setReset({ email: "", otp: "", demoCode: "" });
  }, []);

  const startReset = useCallback((email: string, demoCode = "") => {
    setReset({ email, otp: "", demoCode });
  }, []);

  const setResetOtp = useCallback((otp: string) => {
    setReset((prev) => ({ ...prev, otp }));
  }, []);

  const clearReset = useCallback(() => {
    setReset({ email: "", otp: "", demoCode: "" });
  }, []);

  const user = useMemo(() => (sessionUser ? getPublicUser(sessionUser) : null), [sessionUser]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      ready: dataReady && session !== undefined,
      isAuthenticated: Boolean(user),
      reset,
      startReset,
      setResetOtp,
      clearReset,
      login,
      loginDemo,
      loginGoogle,
      verifyPendingTotp,
      signInAfterVerification,
      adoptRemoteUser,
      logout,
    }),
    [
      user,
      dataReady,
      session,
      reset,
      startReset,
      setResetOtp,
      clearReset,
      login,
      loginDemo,
      loginGoogle,
      verifyPendingTotp,
      signInAfterVerification,
      adoptRemoteUser,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
