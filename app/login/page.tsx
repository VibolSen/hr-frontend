"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  FiCheckCircle,
  FiEye,
  FiEyeOff,
  FiGlobe,
  FiLock,
  FiMail,
  FiMoon,
  FiShield,
  FiSun,
} from "react-icons/fi";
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
  const [showPassword, setShowPassword] = useState(false);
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
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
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
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    }
  };

  const highlights =
    locale === "km"
      ? [
          "គ្រប់គ្រងបុគ្គលិក រចនាសម្ព័ន្ធអង្គភាព និងច្បាប់ឈប់សម្រាក",
          "គណនាប្រាក់បៀវត្ស ពន្ធ និង ប.ស.ស ដោយស្វ័យប្រវត្តិ",
          "គាំទ្រពេញលេញ ២ ភាសា (English / ខ្មែរ) និងជំនួយការ AI",
        ]
      : [
          "Core HR, Org Chart, Leave, Attendance & Payroll in one workspace",
          "Enterprise RBAC, TOTP MFA, Audit Logs & MinIO E-Signatures",
          "Seamless English / ខ្មែរ bilingual experience with AI Assistant",
        ];

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-slate-50 dark:bg-slate-950">
      {/* Left Brand Showcase Panel */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-blue-700 via-indigo-700 to-slate-900 text-white relative overflow-hidden">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-blue-400/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -right-24 w-[28rem] h-[28rem] rounded-full bg-indigo-400/20 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="h-12 w-12 rounded-2xl bg-white/95 p-1.5 shadow-lg flex items-center justify-center">
            <Image src="/logo/HR.svg" alt={t.app.name} width={40} height={40} className="object-contain" priority />
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight">{t.app.name}</p>
            <p className="text-xs text-blue-200">{t.app.subtitle}</p>
          </div>
        </div>

        <div className="relative z-10 space-y-6 max-w-lg">
          <h2 className="text-3xl font-bold leading-tight">{t.auth.welcomeBack}</h2>
          <p className="text-sm text-blue-100/90 leading-relaxed">{t.auth.signInSubtitle}</p>
          <ul className="space-y-3 pt-2">
            {highlights.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-blue-50">
                <FiCheckCircle className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 text-xs text-blue-200/70">
          © 2026 {t.app.name} · Laravel 13 + Next.js 16 + MinIO
        </p>
      </div>

      {/* Right Auth Form Panel */}
      <div className="flex flex-col items-center justify-center p-6 sm:p-10 relative">
        <div className="absolute top-5 right-5 flex items-center gap-2">
          <Link
            href="/careers"
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-800 shadow-xs"
          >
            {t.careers.openPositions} →
          </Link>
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
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800"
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
          className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xl shadow-slate-200/50 dark:shadow-none p-8"
        >
          <div className="flex items-center gap-3 mb-6 lg:mb-5">
            <div className="lg:hidden h-11 w-11 rounded-2xl bg-blue-50 dark:bg-blue-950/50 p-1.5 flex items-center justify-center">
              <Image src="/logo/HR.svg" alt={t.app.name} width={36} height={36} priority />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">{t.auth.signIn}</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t.app.name} · {t.app.subtitle}
              </p>
            </div>
          </div>

          {error && (
            <div className="mb-4 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs font-medium text-red-700 dark:text-red-300">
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
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/80 text-sm focus:bg-white dark:focus:bg-slate-800 transition-colors"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t.auth.password}
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                >
                  {t.passwordReset.forgotLink}
                </Link>
              </div>
              <div className="relative">
                <FiLock className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/80 text-sm focus:bg-white dark:focus:bg-slate-800 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label="Toggle password visibility"
                  className="absolute right-3 top-2.5 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  {showPassword ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
                </button>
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
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-60 text-white font-semibold text-sm shadow-md shadow-blue-600/20 transition-all"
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
                <span className="relative bg-white dark:bg-slate-900 px-3 text-[11px] text-slate-400">
                  {t.auth.ssoDivider}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {ssoProviders.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSso(p.driver)}
                    className="py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium truncate transition-colors"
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
            <div className="grid grid-cols-2 gap-2 text-xs">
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
                  className={`px-3 py-2 rounded-xl border text-left truncate transition-all ${
                    email === demo.email
                      ? "border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-semibold"
                      : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 hover:border-blue-300"
                  }`}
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
    </div>
  );
}
