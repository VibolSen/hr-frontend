"use client";

import { useEffect, useRef, useState } from "react";
import { FiBell, FiCamera, FiCheckCircle, FiHome, FiLock, FiSave } from "react-icons/fi";
import { ApiError, apiRequest } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { useLocale } from "@/components/LocaleProvider";

export function NotificationSettingsPanel() {
  const { hasPermission } = useAuth();
  const { t } = useLocale();
  const canManage = hasPermission("rbac.manage");

  const [prefs, setPrefs] = useState({
    email_enabled: true,
    telegram_enabled: false,
    slack_enabled: false,
    in_app_enabled: true,
  });
  const [channels, setChannels] = useState<{ channel: string; enabled: boolean }[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      apiRequest<{ data: typeof prefs }>("/v1/auth/notification-preferences")
        .then((res) => setPrefs(res.data))
        .catch(() => {});
      if (canManage) {
        apiRequest<{ data: { channel: string; enabled: boolean }[] }>("/v1/settings/notification-channels")
          .then((res) => setChannels(res.data))
          .catch(() => {});
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [canManage]);

  const savePrefs = async (next: typeof prefs) => {
    const prev = prefs;
    setError(null);
    setPrefs(next);
    try {
      const res = await apiRequest<{ message: string }>("/v1/auth/notification-preferences", {
        method: "PUT",
        body: JSON.stringify(next),
      });
      setNotice(res.message);
    } catch (err) {
      setPrefs(prev);
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    }
  };

  const toggleChannel = async (channel: string, enabled: boolean) => {
    setError(null);
    try {
      const res = await apiRequest<{ message: string }>(`/v1/settings/notification-channels/${channel}`, {
        method: "PUT",
        body: JSON.stringify({ enabled }),
      });
      setChannels((prev) => prev.map((c) => (c.channel === channel ? { ...c, enabled } : c)));
      setNotice(res.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    }
  };

  return (
    <div className="space-y-6">
      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <FiCheckCircle className="w-4 h-4" /> {notice}
        </div>
      )}
      {error && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center gap-2 font-bold text-base">
          <FiBell className="w-5 h-5 text-blue-600" />
          <h2>{t.phase8.userAlertPrefs}</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {([
            ["in_app_enabled", "In-App Alerts"],
            ["email_enabled", "Email (SMTP)"],
            ["telegram_enabled", "Telegram Bot"],
            ["slack_enabled", "Slack Webhook"],
          ] as const).map(([key, label]) => (
            <label
              key={key}
              className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-sm font-medium cursor-pointer"
            >
              <span>{label}</span>
              <input
                type="checkbox"
                checked={prefs[key]}
                onChange={(e) => void savePrefs({ ...prefs, [key]: e.target.checked })}
                className="h-4 w-4 accent-blue-600"
              />
            </label>
          ))}
        </div>
      </div>

      {canManage && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <h2 className="font-bold text-base">{t.phase8.adminChannels}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {channels.map((ch) => (
              <div
                key={ch.channel}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between"
              >
                <span className="font-semibold text-sm uppercase">{ch.channel}</span>
                <button
                  type="button"
                  onClick={() => void toggleChannel(ch.channel, !ch.enabled)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    ch.enabled
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                      : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                  }`}
                >
                  {ch.enabled ? "ON" : "OFF"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function CompanyBrandingPanel() {
  const { t } = useLocale();
  const logoRef = useRef<HTMLInputElement | null>(null);
  const [form, setForm] = useState({
    name_en: "HRM System",
    name_km: "ប្រព័ន្ធ HRM",
    tax_id: "",
    nssf_number: "",
    address: "",
    work_start_time: "08:30",
    work_end_time: "17:30",
    logo_url: "" as string | null,
  });
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      apiRequest<{ data: typeof form }>("/v1/settings/company")
        .then((res) =>
          setForm({
            name_en: res.data.name_en ?? "HRM System",
            name_km: res.data.name_km ?? "",
            tax_id: res.data.tax_id ?? "",
            nssf_number: res.data.nssf_number ?? "",
            address: res.data.address ?? "",
            work_start_time: res.data.work_start_time ?? "08:30",
            work_end_time: res.data.work_end_time ?? "17:30",
            logo_url: res.data.logo_url ?? null,
          })
        )
        .catch(() => {});
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await apiRequest("/v1/settings/company", {
        method: "PUT",
        body: JSON.stringify(form),
      });
      setNotice(t.settings.savePreferences);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("logo", file);
      const res = await apiRequest<{ data: { logo_url: string | null } }>("/v1/settings/company/logo", {
        method: "POST",
        body: fd,
      });
      setForm((prev) => ({ ...prev, logo_url: res.data.logo_url }));
      setNotice(t.settings.profilePhoto);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    } finally {
      setSaving(false);
      if (logoRef.current) logoRef.current.value = "";
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 font-bold text-base">
          <FiHome className="w-5 h-5 text-blue-600" />
          <h2>{t.phase8.companyBranding}</h2>
        </div>
        <div className="flex items-center gap-3">
          {form.logo_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={form.logo_url} alt="Company Logo" className="h-9 w-9 rounded-lg object-contain border border-slate-200" />
          )}
          <input ref={logoRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={handleLogoUpload} className="hidden" />
          <button
            type="button"
            disabled={saving}
            onClick={() => logoRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <FiCamera className="w-3.5 h-3.5" /> {t.phase8.uploadLogo}
          </button>
        </div>
      </div>

      {notice && <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-xs text-emerald-700 dark:text-emerald-300">{notice}</div>}
      {error && <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <input required placeholder="Company Name (EN)" value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
        <input placeholder="Company Name (ខ្មែរ)" value={form.name_km} onChange={(e) => setForm({ ...form, name_km: e.target.value })} className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
        <input placeholder={t.phase8.taxId} value={form.tax_id} onChange={(e) => setForm({ ...form, tax_id: e.target.value })} className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
        <input placeholder={t.phase8.nssfNumber} value={form.nssf_number} onChange={(e) => setForm({ ...form, nssf_number: e.target.value })} className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
        <input placeholder={t.settings.address} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="md:col-span-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
        <input type="time" value={form.work_start_time} onChange={(e) => setForm({ ...form, work_start_time: e.target.value })} className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
        <input type="time" value={form.work_end_time} onChange={(e) => setForm({ ...form, work_end_time: e.target.value })} className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
      </div>

      <div className="flex justify-end">
        <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold">
          <FiSave className="w-4 h-4" /> {saving ? t.app.saving : t.app.save}
        </button>
      </div>
    </form>
  );
}

export function SecurityPolicyPanel() {
  const { t } = useLocale();
  const [policy, setPolicy] = useState({
    min_password_length: 8,
    require_uppercase: false,
    require_numbers: false,
    require_symbols: false,
    password_expiry_days: 0,
    mfa_enforcement: "optional",
    max_login_attempts: 5,
    lockout_minutes: 15,
    session_lifetime_minutes: 1440,
  });
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      apiRequest<{ data: typeof policy }>("/v1/settings/security-policy")
        .then((res) => setPolicy(res.data))
        .catch(() => {});
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      const res = await apiRequest<{ message: string; data: typeof policy }>(
        "/v1/settings/security-policy",
        {
          method: "PUT",
          body: JSON.stringify(policy),
        }
      );
      setPolicy(res.data);
      setNotice(res.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5"
    >
      <div>
        <div className="flex items-center gap-2 font-bold text-base">
          <FiLock className="w-5 h-5 text-blue-600" />
          <h2>{t.securityPolicy.title}</h2>
        </div>
        <p className="text-xs text-slate-500 mt-1">{t.securityPolicy.subtitle}</p>
      </div>

      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <FiCheckCircle className="w-4 h-4 shrink-0" /> {notice}
        </div>
      )}
      {error && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-300">
            {t.securityPolicy.minPasswordLength}
          </label>
          <input
            type="number"
            min={6}
            max={32}
            value={policy.min_password_length}
            onChange={(e) => setPolicy({ ...policy, min_password_length: Number(e.target.value) })}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-300">
            {t.securityPolicy.passwordExpiryDays}
          </label>
          <input
            type="number"
            min={0}
            max={365}
            value={policy.password_expiry_days}
            onChange={(e) => setPolicy({ ...policy, password_expiry_days: Number(e.target.value) })}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-300">
            {t.securityPolicy.mfaEnforcement}
          </label>
          <select
            value={policy.mfa_enforcement}
            onChange={(e) => setPolicy({ ...policy, mfa_enforcement: e.target.value })}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          >
            <option value="optional">{t.securityPolicy.mfaOptional}</option>
            <option value="admins_only">{t.securityPolicy.mfaAdminsOnly}</option>
            <option value="all_users">{t.securityPolicy.mfaAllUsers}</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-300">
            {t.securityPolicy.sessionLifetime}
          </label>
          <input
            type="number"
            min={15}
            max={43200}
            value={policy.session_lifetime_minutes}
            onChange={(e) => setPolicy({ ...policy, session_lifetime_minutes: Number(e.target.value) })}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-300">
            {t.securityPolicy.maxLoginAttempts}
          </label>
          <input
            type="number"
            min={1}
            max={20}
            value={policy.max_login_attempts}
            onChange={(e) => setPolicy({ ...policy, max_login_attempts: Number(e.target.value) })}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-300">
            {t.securityPolicy.lockoutMinutes}
          </label>
          <input
            type="number"
            min={1}
            max={1440}
            value={policy.lockout_minutes}
            onChange={(e) => setPolicy({ ...policy, lockout_minutes: Number(e.target.value) })}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {([
          ["require_uppercase", t.securityPolicy.requireUppercase],
          ["require_numbers", t.securityPolicy.requireNumbers],
          ["require_symbols", t.securityPolicy.requireSymbols],
        ] as const).map(([key, label]) => (
          <label
            key={key}
            className="flex items-center justify-between gap-2 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-xs font-medium cursor-pointer"
          >
            <span>{label}</span>
            <input
              type="checkbox"
              checked={policy[key]}
              onChange={(e) => setPolicy({ ...policy, [key]: e.target.checked })}
              className="h-4 w-4 accent-blue-600"
            />
          </label>
        ))}
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold"
        >
          <FiSave className="w-4 h-4" />
          {saving ? t.app.saving : t.securityPolicy.savePolicy}
        </button>
      </div>
    </form>
  );
}
