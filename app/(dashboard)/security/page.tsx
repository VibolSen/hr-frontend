"use client";

import { useState } from "react";
import { FiCheckCircle, FiGlobe, FiShield } from "react-icons/fi";
import { ApiError, apiRequest } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { useLocale } from "@/components/LocaleProvider";

export default function SecurityPage() {
  const { user, refreshUser } = useAuth();
  const { locale, setLocale, t } = useLocale();
  const [setupData, setSetupData] = useState<{ secret: string; otpauth_uri: string } | null>(null);
  const [code, setCode] = useState("");
  const [disablePassword, setDisablePassword] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const startMfaSetup = async () => {
    setError(null);
    setMessage(null);
    try {
      const res = await apiRequest<{ secret: string; otpauth_uri: string }>("/v1/auth/mfa/setup", { method: "POST" });
      setSetupData(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed");
    }
  };

  const confirmEnableMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await apiRequest<{ message: string; recovery_codes: string[] }>("/v1/auth/mfa/enable", {
        method: "POST",
        body: JSON.stringify({ code }),
      });
      setMessage(res.message);
      setRecoveryCodes(res.recovery_codes);
      setSetupData(null);
      setCode("");
      await refreshUser();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Invalid code");
    }
  };

  const handleDisableMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await apiRequest<{ message: string }>("/v1/auth/mfa/disable", {
        method: "POST",
        body: JSON.stringify({ password: disablePassword }),
      });
      setMessage(res.message);
      setDisablePassword("");
      setRecoveryCodes(null);
      await refreshUser();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to disable MFA");
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold">{t.nav.security}</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">{t.auth.mfaTitle}</p>
      </div>

      {message && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-sm text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <FiCheckCircle className="w-4 h-4 shrink-0" />
          {message}
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Language & Session Preference */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center gap-2 font-semibold">
          <FiGlobe className="w-5 h-5 text-blue-600" />
          <span>{t.app.language} (English / ខ្មែរ)</span>
        </div>
        <div className="flex gap-3">
          {(["en", "km"] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setLocale(lang, true)}
              className={`px-4 py-2.5 rounded-xl text-sm font-semibold border transition-colors ${
                locale === lang
                  ? "bg-blue-600 text-white border-blue-600"
                  : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              {lang === "en" ? t.app.english : t.app.khmer}
            </button>
          ))}
        </div>
      </div>

      {/* MFA Card */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FiShield className="w-5 h-5 text-blue-600" />
            <div>
              <h2 className="font-semibold">{t.auth.mfaTitle}</h2>
              <p className="text-xs text-slate-500">
                {user?.mfa_enabled ? t.auth.mfaEnabled : t.auth.mfaDisabled}
              </p>
            </div>
          </div>
          <span
            className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
              user?.mfa_enabled
                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
            }`}
          >
            {user?.mfa_enabled ? "ON" : "OFF"}
          </span>
        </div>

        {!user?.mfa_enabled && !setupData && (
          <button
            type="button"
            onClick={startMfaSetup}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
          >
            {t.auth.setupMfa}
          </button>
        )}

        {setupData && (
          <form onSubmit={confirmEnableMfa} className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs space-y-1">
              <p className="font-semibold">TOTP Secret Key:</p>
              <p className="font-mono break-all text-blue-600 dark:text-blue-400">{setupData.secret}</p>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                required
                maxLength={6}
                placeholder="123456"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
              >
                {t.auth.enableMfa}
              </button>
            </div>
          </form>
        )}

        {recoveryCodes && (
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 space-y-2">
            <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">{t.auth.recoveryCodes}</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs">
              {recoveryCodes.map((c) => (
                <div key={c} className="px-2 py-1 rounded bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 text-center">
                  {c}
                </div>
              ))}
            </div>
          </div>
        )}

        {user?.mfa_enabled && (
          <form onSubmit={handleDisableMfa} className="flex gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <input
              type="password"
              required
              placeholder={t.auth.password}
              value={disablePassword}
              onChange={(e) => setDisablePassword(e.target.value)}
              className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold"
            >
              {t.auth.disableMfa}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
