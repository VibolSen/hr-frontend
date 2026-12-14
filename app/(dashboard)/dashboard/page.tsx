"use client";

import { useEffect, useState } from "react";
import { FiBell, FiCalendar, FiCheckCircle, FiGift, FiHelpCircle, FiUsers } from "react-icons/fi";
import { apiRequest } from "@/lib/api";
import { useLocale } from "@/components/LocaleProvider";

interface DashboardPayload {
  stats: {
    total_employees: number;
    total_departments: number;
    pending_leave_approvals: number;
    open_tickets: number;
  };
  leave_balances: {
    id: number;
    entitled_days: string;
    used_days: string;
    pending_days: string;
    available_days: number;
    leave_type: { code: string; name_en: string; name_km?: string; color: string };
  }[];
  announcements: {
    id: number;
    title_en: string;
    title_km?: string;
    body_en: string;
    body_km?: string;
    category: string;
    is_pinned: boolean;
  }[];
  upcoming_holidays: {
    id: number;
    name_en: string;
    name_km?: string;
    holiday_date: string;
  }[];
  celebrations: {
    id: number;
    full_name: string;
    khmer_name?: string;
    job_title: string;
    date_of_birth?: string;
    hire_date?: string;
  }[];
}

interface PolicyRow {
  id: number;
  title_en: string;
  title_km?: string;
  version: string;
  content_en: string;
  content_km?: string;
  acknowledged: boolean;
}

export default function DashboardPage() {
  const { t, pickText } = useLocale();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [policies, setPolicies] = useState<PolicyRow[]>([]);
  const [profileForm, setProfileForm] = useState({ phone: "", address: "", reason: "" });
  const [notice, setNotice] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = async () => {
    try {
      const [d, p] = await Promise.all([
        apiRequest<DashboardPayload>("/v1/ess/dashboard"),
        apiRequest<{ data: PolicyRow[] }>("/v1/ess/policies"),
      ]);
      setData(d);
      setPolicies(p.data);
      setLoadError(null);
    } catch {
      setLoadError(t.app.errorGeneric);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const acknowledge = async (id: number) => {
    const res = await apiRequest<{ message: string }>(`/v1/ess/policies/${id}/acknowledge`, {
      method: "POST",
    });
    setNotice(res.message);
    await load();
  };

  const submitProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    const changes: Record<string, string> = {};
    if (profileForm.phone) changes.phone = profileForm.phone;
    if (profileForm.address) changes.address = profileForm.address;
    const res = await apiRequest<{ message: string }>("/v1/ess/profile-requests", {
      method: "POST",
      body: JSON.stringify({ requested_changes: changes, reason: profileForm.reason }),
    });
    setNotice(res.message);
    setProfileForm({ phone: "", address: "", reason: "" });
  };

  if (loadError) return <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300">{loadError}</div>;
  if (!data) {
    return <p className="text-sm text-slate-500">{t.app.loading}</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t.dashboard.title}</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">{t.dashboard.subtitle}</p>
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-sm text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <FiCheckCircle className="w-4 h-4" /> {notice}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: t.dashboard.totalEmployees, value: data.stats.total_employees, icon: FiUsers, color: "text-blue-600" },
          { label: t.dashboard.departments, value: data.stats.total_departments, icon: FiCalendar, color: "text-indigo-600" },
          { label: t.dashboard.pendingApprovals, value: data.stats.pending_leave_approvals, icon: FiBell, color: "text-amber-600" },
          { label: t.dashboard.openTickets, value: data.stats.open_tickets, icon: FiHelpCircle, color: "text-emerald-600" },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{card.label}</p>
                <p className="text-2xl font-bold mt-1">{card.value}</p>
              </div>
              <Icon className={`w-7 h-7 ${card.color} opacity-80`} />
            </div>
          );
        })}
      </div>

      {/* Leave Balances */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <h2 className="font-bold text-lg">{t.dashboard.leaveBalances}</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {data.leave_balances.map((b) => (
            <div key={b.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold text-sm">{pickText(b.leave_type.name_en, b.leave_type.name_km)}</span>
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: b.leave_type.color }} />
              </div>
              <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">{b.available_days}</p>
              <p className="text-xs text-slate-500 mt-1">
                {t.dashboard.available} · {t.dashboard.used}: {b.used_days} · {t.dashboard.pending}: {b.pending_days}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bilingual Announcements */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <h2 className="font-bold flex items-center gap-2"><FiBell className="w-4 h-4 text-blue-600" /> {t.dashboard.announcements}</h2>
          <div className="space-y-3">
            {data.announcements.map((a) => (
              <div key={a.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                <p className="font-semibold text-sm">{pickText(a.title_en, a.title_km)}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{pickText(a.body_en, a.body_km)}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Holidays & Celebrations */}
        <div className="space-y-6">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
            <h2 className="font-bold flex items-center gap-2"><FiCalendar className="w-4 h-4 text-indigo-600" /> {t.dashboard.holidays}</h2>
            {data.upcoming_holidays.map((h) => (
              <div key={h.id} className="flex justify-between items-center text-sm py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-0">
                <span>{pickText(h.name_en, h.name_km)}</span>
                <span className="text-xs font-mono text-slate-500">{h.holiday_date?.slice(0, 10)}</span>
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
            <h2 className="font-bold flex items-center gap-2"><FiGift className="w-4 h-4 text-pink-600" /> {t.dashboard.celebrations}</h2>
            {data.celebrations.map((c) => (
              <div key={c.id} className="flex justify-between items-center text-sm">
                <div>
                  <p className="font-medium">{c.full_name} {c.khmer_name ? `(${c.khmer_name})` : ""}</p>
                  <p className="text-xs text-slate-500">{c.job_title}</p>
                </div>
                <span className="text-xs text-slate-500">{c.date_of_birth?.slice(5, 10)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Policies & Profile Change Request */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
          <h2 className="font-bold">{t.dashboard.policies}</h2>
          {policies.map((p) => (
            <div key={p.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-sm">{pickText(p.title_en, p.title_km)} (v{p.version})</p>
                {p.acknowledged ? (
                  <span className="text-xs font-semibold text-emerald-600">{t.dashboard.acknowledged}</span>
                ) : (
                  <button
                    onClick={() => acknowledge(p.id)}
                    className="px-3 py-1 rounded-lg bg-blue-600 text-white text-xs font-semibold"
                  >
                    {t.dashboard.acknowledge}
                  </button>
                )}
              </div>
              <p className="text-xs text-slate-500">{pickText(p.content_en, p.content_km)}</p>
            </div>
          ))}
        </div>

        <form onSubmit={submitProfileUpdate} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
          <h2 className="font-bold">{t.dashboard.profileUpdate}</h2>
          <input placeholder={t.dashboard.phone} value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input placeholder={t.dashboard.address} value={profileForm.address} onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input placeholder={t.dashboard.reason} value={profileForm.reason} onChange={(e) => setProfileForm({ ...profileForm, reason: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold">
            {t.app.submit}
          </button>
        </form>
      </div>
    </div>
  );
}
