"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { FiGlobe, FiLock, FiMail, FiMoon, FiShield, FiSun } from "react-icons/fi";
import { ApiError, apiRequest } from "@/lib/api";
import { useAuth, type AuthUser } from "@/components/AuthProvider";
import { useLocale } from "@/components/LocaleProvider";
import { useTheme } from "@/components/ThemeProvider";

interface SsoProvider {
  id: number;
  name: string;
  driver: string;
}

export default function LoginPage() {
  const router = useRouter();
  const { setAuthenticatedUser, user } = useAuth();
  const { locale, setLocale, t } = useLocale();
  const { theme, toggleTheme } = useTheme();

  const [email, setEmail] = useState("admin@hrm.local");
  const [password, setPassword] = useState("password123");
  const [mfaRequired, setMfaRequired] = useState(false);
  const [mfaCode, setMfaCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [ssoProviders, setSsoProviders] = useState<SsoProvider[]>([]);

  useEffect(() => {
    if (user) {
      router.replace("/dashboard");
    }
  }, [user, router]);

  useEffect(() => {
    apiRequest<{ providers: SsoProvider[] }>("/v1/auth/sso/providers")
      .then((res) => setSsoProviders(res.providers))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await apiRequest<{
        token?: string;
        user?: AuthUser;
        mfa_required?: boolean;
        message?: string;
      }>("/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email,
          password,
          ...(mfaRequired ? { mfa_code: mfaCode } : {}),
        }),
      });

      if (res.mfa_required) {
        setMfaRequired(true);
        setSubmitting(false);
        return;
      }

      if (res.token && res.user) {
        setAuthenticatedUser(res.user, res.token);
        router.replace("/dashboard");
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Login failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSso = async (driver: string) => {
    try {
      const res = await apiRequest<{ authorization_url: string }>(
        `/v1/auth/sso/${driver}/authorize`
      );
      window.alert(`SSO Redirect URL ready:\n${res.authorization_url}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "SSO error");
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-br from-slate-50 via-blue-50/40 to-indigo-50/50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <div className="fixed top-4 right-4 flex items-center gap-2">
        <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 p-0.5 bg-white dark:bg-slate-900 shadow-xs">
          <FiGlobe className="w-3.5 h-3.5 mx-2 text-slate-500" />
          <button
            type="button"
            onClick={() => setLocale("en", false)}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
              locale === "en"
                ? "bg-blue-600 text-white"
                : "text-slate-600 dark:text-slate-300"
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => setLocale("km", false)}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
              locale === "km"
                ? "bg-blue-600 text-white"
                : "text-slate-600 dark:text-slate-300"
            }`}
          >
            ខ្មែរ
          </button>
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
        >
          {theme === "dark" ? (
            <FiSun className="w-4 h-4 text-amber-400" />
          ) : (
            <FiMoon className="w-4 h-4 text-slate-600" />
          )}
        </button>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-8"
      >
        <div className="flex items-center gap-3 mb-6">
          <Image
            src="/logo/HR.svg"
            alt={t.app.name}
            width={44}
            height={44}
            className="h-11 w-11 rounded-xl object-contain shrink-0"
            priority
          />
          <div>
            <h1 className="text-xl font-bold">{t.auth.welcomeBack}</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.auth.signInSubtitle}
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-sm text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">
              {t.auth.email}
            </label>
            <div className="relative">
              <FiMail className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">
              {t.auth.password}
            </label>
            <div className="relative">
              <FiLock className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {mfaRequired && (
            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 space-y-2">
              <p className="text-xs text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                <FiShield className="w-4 h-4 shrink-0" />
                {t.auth.mfaPrompt}
              </p>
              <input
                type="text"
                required
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value)}
                placeholder="123456"
                className="w-full px-3.5 py-2 rounded-lg border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 text-sm font-mono tracking-widest"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold text-sm shadow-sm transition-colors"
          >
            {submitting ? t.app.loading : t.auth.signIn}
          </button>
        </form>

        {ssoProviders.length > 0 && (
          <div className="mt-5">
            <div className="relative my-4 text-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200 dark:border-slate-800" />
              </div>
              <span className="relative bg-white dark:bg-slate-900 px-3 text-xs text-slate-400">
                {t.auth.ssoDivider}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {ssoProviders.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSso(p.driver)}
                  className="py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium truncate"
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800">
          <p className="text-[11px] font-semibold text-slate-500 mb-2">
            {t.auth.demoAccounts}
          </p>
          <div className="grid grid-cols-2 gap-1.5 text-xs">
            {[
              { label: "Super Admin (EN)", email: "admin@hrm.local" },
              { label: "HR Admin (ខ្មែរ)", email: "hr@hrm.local" },
              { label: "Manager (EN)", email: "manager@hrm.local" },
              { label: "Employee (ខ្មែរ)", email: "employee@hrm.local" },
            ].map((demo) => (
              <button
                key={demo.email}
                type="button"
                onClick={() => {
                  setEmail(demo.email);
                  setPassword("password123");
                }}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-left truncate"
              >
                {demo.label}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-5 text-center text-xs text-slate-500">
          {t.auth.noAccount}{" "}
          <Link
            href="/register"
            className="text-blue-600 dark:text-blue-400 font-semibold hover:underline"
          >
            {t.auth.signUp}
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
