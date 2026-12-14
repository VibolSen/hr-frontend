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
import { en } from "@/locales/en";
import { km } from "@/locales/km";
import { apiRequest, getAuthToken } from "@/lib/api";

export type Locale = "en" | "km";

const dictionaries = { en, km } as const;

interface LocaleContextValue {
  locale: Locale;
  setLocale: (next: Locale, syncBackend?: boolean) => void;
  toggleLocale: () => void;
  t: (typeof dictionaries)[Locale];
  pickText: (enText?: string | null, kmText?: string | null) => string;
}

const LocaleContext = createContext<LocaleContextValue | undefined>(undefined);

function readInitialLocale(): Locale {
  if (typeof window === "undefined") return "en";
  const stored = window.localStorage.getItem("hrm_locale");
  if (stored === "en" || stored === "km") return stored;

  const match = document.cookie.match(/(?:^|;\s*)hrm_locale=(en|km)/);
  if (match && (match[1] === "en" || match[1] === "km")) {
    return match[1];
  }
  return "en";
}

function persistLocaleClient(next: Locale) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem("hrm_locale", next);
  document.cookie = `hrm_locale=${next}; path=/; max-age=31536000; SameSite=Lax`;
  document.documentElement.lang = next;
  document.documentElement.dataset.locale = next;
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    const initial = readInitialLocale();
    setLocaleState(initial);
    persistLocaleClient(initial);
  }, []);

  const setLocale = useCallback((next: Locale, syncBackend = true) => {
    setLocaleState(next);
    persistLocaleClient(next);

    if (syncBackend && getAuthToken()) {
      apiRequest("/v1/auth/preferences", {
        method: "PATCH",
        body: JSON.stringify({ locale: next }),
      }).catch(() => {
        // Ignore network errors while persisting preference
      });
    }
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === "en" ? "km" : "en", true);
  }, [locale, setLocale]);

  const pickText = useCallback(
    (enText?: string | null, kmText?: string | null) => {
      if (locale === "km" && kmText && kmText.trim().length > 0) {
        return kmText;
      }
      return enText ?? kmText ?? "";
    },
    [locale]
  );

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      setLocale,
      toggleLocale,
      t: dictionaries[locale],
      pickText,
    }),
    [locale, setLocale, toggleLocale, pickText]
  );

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error("useLocale must be used within a LocaleProvider");
  }
  return ctx;
}
