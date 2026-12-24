"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { FiArrowLeft, FiCheckCircle, FiMail } from "react-icons/fi";
import { ApiError, apiRequest } from "@/lib/api";
import { useLocale } from "@/components/LocaleProvider";

export default function ForgotPasswordPage() {
  const { t } = useLocale();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [devToken, setDevToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setDevToken(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ message: string; reset_token?: string }>(
        "/v1/auth/forgot-password",
        {
          method: "POST",
          body: JSON.stringify({ email }),
        }
      );
      setNotice(res.message);
      if (res.reset_token) setDevToken(res.reset_token);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 dark:bg-slate-950 p-4">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 space-y-6 shadow-xl">
        <div className="flex items-center gap-3">
          <Image src="/logo/HR.svg" alt={t.app.name} width={36} height={36} priority />
          <div>
            <h1 className="font-bold text-xl">{t.passwordReset.forgotTitle}</h1>
            <p className="text-xs text-slate-500">{t.passwordReset.forgotSubtitle}</p>
          </div>
        </div>

        {notice && (
          <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-700 dark:text-emerald-300 space-y-2">
            <p className="flex items-center gap-1.5 font-semibold">
              <FiCheckCircle className="w-4 h-4 shrink-0" /> {notice}
            </p>
            {devToken && (
              <div className="pt-1">
                <Link
                  href={`/reset-password?email=${encodeURIComponent(email)}&token=${encodeURIComponent(devToken)}`}
                  className="inline-block px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold"
                >
                  {t.passwordReset.resetAction} →
                </Link>
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <FiMail className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t.auth.email}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold"
          >
            {loading ? t.app.saving : t.passwordReset.sendInstructions}
          </button>
        </form>

        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline"
        >
          <FiArrowLeft className="w-3.5 h-3.5" /> {t.passwordReset.backToSignIn}
        </Link>
      </div>
    </div>
  );
}
