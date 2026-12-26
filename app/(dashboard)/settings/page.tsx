"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  FiBell,
  FiCamera,
  FiCheckCircle,
  FiGlobe,
  FiHome,
  FiKey,
  FiLock,
  FiMonitor,
  FiMoon,
  FiPlus,
  FiSave,
  FiShield,
  FiSliders,
  FiSun,
  FiTrash2,
  FiUser,
} from "react-icons/fi";
import { ApiError, apiRequest } from "@/lib/api";
import { useAuth, type AuthUser } from "@/components/AuthProvider";
import { useLocale } from "@/components/LocaleProvider";
import { useTheme } from "@/components/ThemeProvider";
import { SubSidebarLayout } from "@/components/SubSidebarLayout";
import { DependentsPanel } from "@/components/DependentsPanel";
import { Modal } from "@/components/Modal";
import { CompanyBrandingPanel, NotificationSettingsPanel, SecurityPolicyPanel } from "@/components/SettingsEnterprisePanels";

type SettingsTab = "profile" | "preferences" | "notifications" | "company" | "security_policy" | "security" | "sessions";

interface SessionRow {
  id: number;
  name: string;
  is_current: boolean;
  last_used_at: string | null;
  created_at: string | null;
}

function SettingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const tab: SettingsTab =
    tabParam === "preferences" ||
    tabParam === "notifications" ||
    tabParam === "company" ||
    tabParam === "security_policy" ||
    tabParam === "security" ||
    tabParam === "sessions"
      ? tabParam
      : "profile";

  const setTab = (next: SettingsTab) => {
    router.replace(`/settings?tab=${next}`, { scroll: false });
  };

  const { user, refreshUser, setUserProfile, hasPermission } = useAuth();
  const canManageCompany = hasPermission("rbac.manage");
  const { locale, setLocale, t } = useLocale();
  const { theme, toggleTheme } = useTheme();

  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Profile form state
  const [profileForm, setProfileForm] = useState({
    name: user?.name ?? "",
    email: user?.email ?? "",
    first_name: user?.employee?.first_name ?? "",
    last_name: user?.employee?.last_name ?? "",
    khmer_name: user?.employee?.khmer_name ?? "",
    phone: user?.employee?.phone ?? "",
    date_of_birth: user?.employee?.date_of_birth ?? "",
    gender: user?.employee?.gender ?? "",
    nationality: user?.employee?.nationality ?? "",
    address: user?.employee?.address ?? "",
  });

  // Avatar upload ref
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Emergency contact form
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [contactForm, setContactForm] = useState({
    name: "",
    relationship: "",
    phone: "",
    email: "",
    is_primary: false,
  });

  // Preferences form
  const [prefForm, setPrefForm] = useState({
    timezone: user?.timezone ?? "Asia/Phnom_Penh",
    currency: user?.currency ?? "USD",
  });

  // Password form
  const [pwdForm, setPwdForm] = useState({
    current_password: "",
    password: "",
    password_confirmation: "",
  });

  // MFA state
  const [setupData, setSetupData] = useState<{ secret: string; otpauth_uri: string } | null>(null);
  const [mfaCode, setMfaCode] = useState("");
  const [disablePassword, setDisablePassword] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);

  // Active sessions
  const [sessions, setSessions] = useState<SessionRow[]>([]);

  const loadSessions = async () => {
    try {
      const res = await apiRequest<{ data: SessionRow[] }>("/v1/auth/sessions");
      setSessions(res.data);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadSessions();
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const clearAlerts = () => {
    setNotice(null);
    setError(null);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAlerts();
    setSaving(true);
    try {
      const res = await apiRequest<{ message: string; user: AuthUser }>("/v1/auth/profile", {
        method: "PUT",
        body: JSON.stringify({
          ...profileForm,
          date_of_birth: profileForm.date_of_birth || null,
          gender: profileForm.gender || null,
        }),
      });
      setUserProfile(res.user);
      setNotice(res.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    clearAlerts();
    setUploadingAvatar(true);
    try {
      const fd = new FormData();
      fd.append("avatar", file);
      const res = await apiRequest<{ message: string; user: AuthUser }>("/v1/auth/profile/avatar", {
        method: "POST",
        body: fd,
      });
      setUserProfile(res.user);
      setNotice(res.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    } finally {
      setUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleRemoveAvatar = async () => {
    clearAlerts();
    setUploadingAvatar(true);
    try {
      const res = await apiRequest<{ message: string; user: AuthUser }>("/v1/auth/profile/avatar", {
        method: "DELETE",
      });
      setUserProfile(res.user);
      setNotice(res.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAlerts();
    try {
      const res = await apiRequest<{ message: string; user: AuthUser }>("/v1/auth/profile/contacts", {
        method: "POST",
        body: JSON.stringify(contactForm),
      });
      setUserProfile(res.user);
      setContactForm({ name: "", relationship: "", phone: "", email: "", is_primary: false });
      setContactModalOpen(false);
      setNotice(res.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    }
  };

  const handleDeleteContact = async (id: number) => {
    clearAlerts();
    try {
      const res = await apiRequest<{ message: string; user: AuthUser }>(
        `/v1/auth/profile/contacts/${id}`,
        { method: "DELETE" }
      );
      setUserProfile(res.user);
      setNotice(res.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    }
  };

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAlerts();
    setSaving(true);
    try {
      const res = await apiRequest<{ message: string; user: AuthUser }>("/v1/auth/preferences", {
        method: "PATCH",
        body: JSON.stringify({
          locale,
          timezone: prefForm.timezone,
          currency: prefForm.currency,
        }),
      });
      setUserProfile(res.user);
      setNotice(res.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAlerts();
    setSaving(true);
    try {
      const res = await apiRequest<{ message: string }>("/v1/auth/password", {
        method: "POST",
        body: JSON.stringify(pwdForm),
      });
      setPwdForm({ current_password: "", password: "", password_confirmation: "" });
      setNotice(res.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    } finally {
      setSaving(false);
    }
  };

  const startMfaSetup = async () => {
    clearAlerts();
    try {
      const res = await apiRequest<{ secret: string; otpauth_uri: string }>("/v1/auth/mfa/setup", {
        method: "POST",
      });
      setSetupData(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    }
  };

  const confirmEnableMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAlerts();
    try {
      const res = await apiRequest<{ message: string; recovery_codes: string[] }>(
        "/v1/auth/mfa/enable",
        {
          method: "POST",
          body: JSON.stringify({ code: mfaCode }),
        }
      );
      setNotice(res.message);
      setRecoveryCodes(res.recovery_codes);
      setSetupData(null);
      setMfaCode("");
      await refreshUser();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    }
  };

  const handleDisableMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAlerts();
    try {
      const res = await apiRequest<{ message: string }>("/v1/auth/mfa/disable", {
        method: "POST",
        body: JSON.stringify({ password: disablePassword }),
      });
      setNotice(res.message);
      setDisablePassword("");
      setRecoveryCodes(null);
      await refreshUser();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    }
  };

  const handleRevokeSession = async (id: number) => {
    clearAlerts();
    try {
      const res = await apiRequest<{ message: string }>(`/v1/auth/sessions/${id}`, {
        method: "DELETE",
      });
      setNotice(res.message);
      await loadSessions();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    }
  };

  const initials = (user?.name ?? "U")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const contacts = user?.employee?.contacts ?? [];

  return (
    <SubSidebarLayout
      title={t.settings.title}
      subtitle={t.settings.subtitle}
      items={[
        { key: "profile", label: t.settings.profileTab, icon: FiUser },
        { key: "preferences", label: t.settings.preferencesTab, icon: FiSliders },
        { key: "notifications", label: t.phase8.notificationsTab, icon: FiBell },
        { key: "company", label: t.phase8.companyTab, icon: FiHome, hidden: !canManageCompany },
        { key: "security_policy", label: t.securityPolicy.tabTitle, icon: FiLock, hidden: !canManageCompany },
        { key: "security", label: t.settings.securityTab, icon: FiShield },
        { key: "sessions", label: t.settings.sessionsTab, icon: FiMonitor, badge: sessions.length },
      ]}
      activeKey={tab}
      onChange={(next) => {
        clearAlerts();
        setTab(next);
      }}
    >
      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-sm text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <FiCheckCircle className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* TAB 1: MY PROFILE (AVATAR UPLOAD + PERSONAL INFO + EMERGENCY CONTACTS) */}
      {tab === "profile" && (
        <div className="space-y-6">
          {/* Avatar Card */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <div className="relative h-20 w-20 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white text-xl font-bold flex items-center justify-center shrink-0 overflow-hidden shadow-md">
              {user?.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.avatar_url}
                  alt={user.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                initials
              )}
            </div>
            <div className="flex-1 min-w-0 space-y-2">
              <div>
                <h2 className="font-bold text-base">{t.settings.profilePhoto}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t.settings.profilePhotoHint}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleAvatarChange}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingAvatar}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold transition-colors"
                >
                  <FiCamera className="w-3.5 h-3.5" />
                  {uploadingAvatar ? t.app.saving : t.settings.uploadPhoto}
                </button>
                {user?.avatar_url && (
                  <button
                    type="button"
                    disabled={uploadingAvatar}
                    onClick={handleRemoveAvatar}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-semibold transition-colors"
                  >
                    <FiTrash2 className="w-3.5 h-3.5" />
                    {t.settings.removePhoto}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Personal Info Form */}
          <form
            onSubmit={handleSaveProfile}
            className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4"
          >
            <h2 className="font-bold text-base">{t.settings.personalInfo}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-300">
                  {t.auth.fullName}
                </label>
                <input
                  required
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-300">
                  {t.auth.email}
                </label>
                <input
                  required
                  type="email"
                  value={profileForm.email}
                  onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
              </div>
              {user?.employee && (
                <>
                  <div>
                    <label className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-300">
                      {t.settings.firstName}
                    </label>
                    <input
                      value={profileForm.first_name}
                      onChange={(e) => setProfileForm({ ...profileForm, first_name: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-300">
                      {t.settings.lastName}
                    </label>
                    <input
                      value={profileForm.last_name}
                      onChange={(e) => setProfileForm({ ...profileForm, last_name: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-300">
                      {t.settings.khmerName}
                    </label>
                    <input
                      value={profileForm.khmer_name}
                      onChange={(e) => setProfileForm({ ...profileForm, khmer_name: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-300">
                      {t.settings.phone}
                    </label>
                    <input
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-300">
                      {t.settings.dateOfBirth}
                    </label>
                    <input
                      type="date"
                      value={profileForm.date_of_birth}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, date_of_birth: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-300">
                      {t.settings.gender}
                    </label>
                    <select
                      value={profileForm.gender}
                      onChange={(e) => setProfileForm({ ...profileForm, gender: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                    >
                      <option value="">—</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-300">
                      {t.settings.nationality}
                    </label>
                    <input
                      value={profileForm.nationality}
                      onChange={(e) => setProfileForm({ ...profileForm, nationality: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-300">
                      {t.settings.address}
                    </label>
                    <input
                      value={profileForm.address}
                      onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                    />
                  </div>
                </>
              )}
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold"
              >
                <FiSave className="w-4 h-4" />
                {saving ? t.app.saving : t.settings.saveProfile}
              </button>
            </div>
          </form>

          {/* Emergency Contacts CRUD */}
          {user?.employee && (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-bold text-base">{t.settings.emergencyContacts}</h2>
                <button
                  type="button"
                  onClick={() => setContactModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                >
                  <FiPlus className="w-4 h-4" />
                  {t.settings.addContact}
                </button>
              </div>

              <Modal open={contactModalOpen} onClose={() => setContactModalOpen(false)} title={t.settings.addContact} maxWidth="md">
                <form onSubmit={handleAddContact} className="space-y-3">
                  <input
                    required
                    placeholder={t.settings.contactName}
                    value={contactForm.name}
                    onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                  <input
                    required
                    placeholder={t.settings.relationship}
                    value={contactForm.relationship}
                    onChange={(e) => setContactForm({ ...contactForm, relationship: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                  <input
                    required
                    placeholder={t.settings.phone}
                    value={contactForm.phone}
                    onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                  <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <button type="button" onClick={() => setContactModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm">
                      {t.app.cancel}
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
                    >
                      {t.settings.addContact}
                    </button>
                  </div>
                </form>
              </Modal>

              {contacts.length === 0 ? (
                <p className="text-sm text-slate-500">{t.app.noData}</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {contacts.map((c) => (
                    <div key={c.id} className="py-3 flex items-center justify-between gap-4">
                      <div>
                        <p className="font-semibold text-sm">
                          {c.name}{" "}
                          <span className="text-xs font-normal text-slate-500">
                            ({c.relationship})
                          </span>
                        </p>
                        <p className="text-xs text-slate-500">
                          {c.phone}
                          {c.email ? ` · ${c.email}` : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteContact(c.id)}
                        className="p-2 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                        aria-label={t.app.delete}
                      >
                        <FiTrash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {user?.employee && <DependentsPanel employeeId={user.employee.id} />}
        </div>
      )}

      {/* TAB 2: PREFERENCES (LANGUAGE, THEME, TIMEZONE, CURRENCY) */}
      {tab === "preferences" && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center gap-2 font-bold text-base">
              <FiGlobe className="w-5 h-5 text-blue-600" />
              <span>{t.app.language} (English / ខ្មែរ)</span>
            </div>
            <div className="flex flex-wrap gap-3">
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

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <h2 className="font-bold text-base">{t.settings.appearance}</h2>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  if (theme !== "light") toggleTheme();
                }}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-colors ${
                  theme === "light"
                    ? "bg-blue-600 text-white border-blue-600"
                    : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                }`}
              >
                <FiSun className="w-4 h-4" />
                {t.app.lightMode}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (theme !== "dark") toggleTheme();
                }}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-colors ${
                  theme === "dark"
                    ? "bg-blue-600 text-white border-blue-600"
                    : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                }`}
              >
                <FiMoon className="w-4 h-4" />
                {t.app.darkMode}
              </button>
            </div>
          </div>

          <form
            onSubmit={handleSavePreferences}
            className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4"
          >
            <h2 className="font-bold text-base">{t.settings.regional}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-300">
                  {t.settings.timezone}
                </label>
                <select
                  value={prefForm.timezone}
                  onChange={(e) => setPrefForm({ ...prefForm, timezone: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                >
                  <option value="Asia/Phnom_Penh">Asia/Phnom_Penh (UTC+7)</option>
                  <option value="Asia/Bangkok">Asia/Bangkok (UTC+7)</option>
                  <option value="Asia/Singapore">Asia/Singapore (UTC+8)</option>
                  <option value="UTC">UTC</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-300">
                  {t.settings.currency}
                </label>
                <select
                  value={prefForm.currency}
                  onChange={(e) => setPrefForm({ ...prefForm, currency: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                >
                  <option value="USD">USD ($)</option>
                  <option value="KHR">KHR (៛)</option>
                  <option value="EUR">EUR (€)</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold"
              >
                <FiSave className="w-4 h-4" />
                {saving ? t.app.saving : t.settings.savePreferences}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB: NOTIFICATIONS */}
      {tab === "notifications" && <NotificationSettingsPanel />}

      {/* TAB: COMPANY & BRANDING */}
      {tab === "company" && canManageCompany && <CompanyBrandingPanel />}

      {/* TAB: ORGANIZATION SECURITY POLICY */}
      {tab === "security_policy" && canManageCompany && <SecurityPolicyPanel />}

      {/* TAB 3: PASSWORD & MFA */}
      {tab === "security" && (
        <div className="space-y-6">
          <form
            onSubmit={handleChangePassword}
            className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4"
          >
            <div className="flex items-center gap-2 font-bold text-base">
              <FiKey className="w-5 h-5 text-blue-600" />
              <span>{t.settings.changePassword}</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-300">
                  {t.settings.currentPassword}
                </label>
                <input
                  type="password"
                  required
                  value={pwdForm.current_password}
                  onChange={(e) => setPwdForm({ ...pwdForm, current_password: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-300">
                  {t.settings.newPassword}
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={pwdForm.password}
                  onChange={(e) => setPwdForm({ ...pwdForm, password: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-300">
                  {t.settings.confirmNewPassword}
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={pwdForm.password_confirmation}
                  onChange={(e) =>
                    setPwdForm({ ...pwdForm, password_confirmation: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold"
              >
                {t.settings.updatePassword}
              </button>
            </div>
          </form>

          {/* MFA Card */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <FiShield className="w-5 h-5 text-blue-600" />
                <div>
                  <h2 className="font-bold text-base">{t.auth.mfaTitle}</h2>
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
              <form
                onSubmit={confirmEnableMfa}
                className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800"
              >
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs space-y-1">
                  <p className="font-semibold">TOTP Secret Key:</p>
                  <p className="font-mono break-all text-blue-600 dark:text-blue-400">
                    {setupData.secret}
                  </p>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={mfaCode}
                    onChange={(e) => setMfaCode(e.target.value)}
                    placeholder="123456"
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
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 space-y-2">
                <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                  {t.auth.recoveryCodes}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs">
                  {recoveryCodes.map((c) => (
                    <span
                      key={c}
                      className="px-2 py-1 rounded bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 text-center"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {user?.mfa_enabled && (
              <form
                onSubmit={handleDisableMfa}
                className="flex gap-2 pt-2 border-t border-slate-200 dark:border-slate-800"
              >
                <input
                  type="password"
                  required
                  value={disablePassword}
                  onChange={(e) => setDisablePassword(e.target.value)}
                  placeholder={t.auth.password}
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
      )}

      {/* TAB 4: ACTIVE SESSIONS */}
      {tab === "sessions" && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <h2 className="font-bold text-base">{t.settings.activeSessions}</h2>
          {sessions.length === 0 ? (
            <p className="text-sm text-slate-500">{t.app.noData}</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {sessions.map((s) => (
                <div key={s.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                      <FiMonitor className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-sm truncate">{s.name}</p>
                        {s.is_current && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                            {t.settings.currentSession}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        {t.settings.createdAt}: {s.created_at?.slice(0, 16).replace("T", " ") ?? "—"}
                        {s.last_used_at
                          ? ` · ${t.settings.lastUsed}: ${s.last_used_at.slice(0, 16).replace("T", " ")}`
                          : ""}
                      </p>
                    </div>
                  </div>
                  {!s.is_current && (
                    <button
                      type="button"
                      onClick={() => handleRevokeSession(s.id)}
                      className="px-3 py-1.5 rounded-xl border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-semibold"
                    >
                      {t.settings.revokeSession}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </SubSidebarLayout>
  );
}

function SettingsHydrated() {
  const { user } = useAuth();
  return <SettingsContent key={user?.id ?? "guest"} />;
}

export default function SettingsPage() {
  return (
    <Suspense fallback={null}>
      <SettingsHydrated />
    </Suspense>
  );
}
