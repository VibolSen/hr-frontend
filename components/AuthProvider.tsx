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
import { apiRequest, getAuthToken, setAuthToken } from "@/lib/api";
import { useLocale, type Locale } from "@/components/LocaleProvider";

export interface ProfileContact {
  id: number;
  name: string;
  relationship: string;
  phone: string;
  email?: string | null;
  address?: string | null;
  is_primary: boolean;
}

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  locale: Locale;
  timezone: string;
  currency: string;
  status: string;
  mfa_enabled: boolean;
  mfa_setup_required?: boolean;
  must_change_password?: boolean;
  password_expired?: boolean;
  avatar_path?: string | null;
  avatar_url?: string | null;
  roles: { id: number; name: string; slug: string }[];
  permissions: string[];
  employee?: {
    id: number;
    employee_code: string;
    first_name?: string;
    last_name?: string;
    full_name: string;
    khmer_name?: string | null;
    phone?: string | null;
    address?: string | null;
    date_of_birth?: string | null;
    gender?: string | null;
    nationality?: string | null;
    job_title: string;
    department?: { id: number; name: string; code: string } | null;
    location?: { id: number; name: string; code: string } | null;
    contacts?: ProfileContact[];
  } | null;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
  setUserProfile: (user: AuthUser) => void;
  setAuthenticatedUser: (user: AuthUser, token: string) => void;
  logout: () => Promise<void>;
  hasPermission: (perm: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const { setLocale } = useLocale();

  const refreshUser = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const res = await apiRequest<{ user: AuthUser }>("/v1/auth/me");
      setUser(res.user);
      if (res.user.locale === "en" || res.user.locale === "km") {
        setLocale(res.user.locale, false);
      }
    } catch {
      setAuthToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [setLocale]);

  useEffect(() => {
    let active = true;
    const token = getAuthToken();
    if (!token) {
      queueMicrotask(() => {
        if (active) {
          setUser(null);
          setLoading(false);
        }
      });
      return () => {
        active = false;
      };
    }

    apiRequest<{ user: AuthUser }>("/v1/auth/me")
      .then((res) => {
        if (!active) return;
        setUser(res.user);
        if (res.user.locale === "en" || res.user.locale === "km") {
          setLocale(res.user.locale, false);
        }
      })
      .catch(() => {
        if (!active) return;
        setAuthToken(null);
        setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [setLocale]);

  const setUserProfile = useCallback(
    (nextUser: AuthUser) => {
      setUser(nextUser);
      if (nextUser.locale === "en" || nextUser.locale === "km") {
        setLocale(nextUser.locale, false);
      }
    },
    [setLocale]
  );

  const setAuthenticatedUser = useCallback(
    (nextUser: AuthUser, token: string) => {
      setAuthToken(token);
      setUser(nextUser);
      if (nextUser.locale === "en" || nextUser.locale === "km") {
        setLocale(nextUser.locale, false);
      }
    },
    [setLocale]
  );

  const logout = useCallback(async () => {
    try {
      await apiRequest("/v1/auth/logout", { method: "POST" });
    } catch {
      // ignore
    } finally {
      setAuthToken(null);
      setUser(null);
    }
  }, []);

  const hasPermission = useCallback(
    (perm: string) => {
      if (!user) return false;
      if (user.roles.some((r) => r.slug === "super_admin")) return true;
      return user.permissions.includes(perm);
    },
    [user]
  );

  const value = useMemo(
    () => ({
      user,
      loading,
      refreshUser,
      setUserProfile,
      setAuthenticatedUser,
      logout,
      hasPermission,
    }),
    [user, loading, refreshUser, setUserProfile, setAuthenticatedUser, logout, hasPermission]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
