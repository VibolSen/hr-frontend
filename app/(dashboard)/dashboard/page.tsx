"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  FiArrowRight,
  FiBell,
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiDollarSign,
  FiGift,
  FiHelpCircle,
  FiUsers,
} from "react-icons/fi";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { useLocale } from "@/components/LocaleProvider";
import { DashboardSkeleton } from "@/components/Skeletons";
import { RoleDashboardWidgets } from "@/components/RoleDashboardWidgets";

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
  const { user } = useAuth();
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

  if (loadError) {
    return (
      <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-sm text-red-700 dark:text-red-300">
        {loadError}
      </div>
    );
  }
  if (!data) {
    return <DashboardSkeleton />;
  }

  const kpiCards = [
    {
      label: t.dashboard.totalEmployees,
      value: data.stats.total_employees,
      icon: FiUsers,
      badgeBg: "bg-blue-100 dark:bg-blue-950/70 text-blue-600 dark:text-blue-400",
    },
    {
      label: t.dashboard.departments,
      value: data.stats.total_departments,
      icon: FiCalendar,
      badgeBg: "bg-indigo-100 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400",
    },
    {
      label: t.dashboard.pendingApprovals,
      value: data.stats.pending_leave_approvals,
      icon: FiBell,
      badgeBg: "bg-amber-100 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400",
    },
    {
      label: t.dashboard.openTickets,
      value: data.stats.open_tickets,
      icon: FiHelpCircle,
      badgeBg: "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400",
    },
  ];

  const quickActions = [
    { href: "/leave", label: t.leave.requestLeave, icon: FiCalendar },
    { href: "/attendance", label: t.attendance.clockIn, icon: FiClock },
    { href: "/payroll", label: t.payroll.submitExpense, icon: FiDollarSign },
    { href: "/helpdesk", label: t.helpdesk.newTicket, icon: FiHelpCircle },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Hero Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 text-white p-6 lg:p-7 shadow-lg shadow-blue-600/15 relative overflow-hidden">
        <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-100">
              {t.dashboard.welcome}
            </p>
            <h1 className="text-2xl lg:text-3xl font-bold mt-1 tracking-tight">
              {user?.name}
            </h1>
            <p className="text-xs sm:text-sm text-blue-100/90 mt-1">
              {t.dashboard.subtitle}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {quickActions.map((qa) => {
              const Icon = qa.icon;
              return (
                <Link
                  key={qa.href}
                  href={qa.href}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-xs border border-white/20 text-xs font-semibold transition-all"
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{qa.label}</span>
                  <FiArrowRight className="w-3 h-3 opacity-75" />
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {notice && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-sm text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <FiCheckCircle className="w-4 h-4 shrink-0" /> {notice}
        </div>
      )}

      {/* Role-Based Executive Dashboards & Charts (Task 43) */}
      <RoleDashboardWidgets />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:shadow-md transition-shadow flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{card.label}</p>
                <p className="text-3xl font-bold mt-1.5 tracking-tight">{card.value}</p>
              </div>
              <div className={`h-12 w-12 rounded-2xl flex items-center justify-center ${card.badgeBg}`}>
                <Icon className="w-5 h-5" />
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Leave Balances with Visual Progress Bars */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-base">{t.dashboard.leaveBalances}</h2>
          <Link href="/leave" className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline">
            {t.leave.requestLeave} →
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {data.leave_balances.map((b) => {
            const total = Math.max(1, Number(b.entitled_days));
            const pct = Math.min(100, Math.round((b.available_days / total) * 100));
            return (
              <div key={b.id} className="p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm">{pickText(b.leave_type.name_en, b.leave_type.name_km)}</span>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                    {b.leave_type.code}
                  </span>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold tracking-tight" style={{ color: b.leave_type.color }}>
                    {b.available_days}
                  </span>
                  <span className="text-xs text-slate-500">/ {b.entitled_days} {t.leave.days}</span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%`, backgroundColor: b.leave_type.color }}
                  />
                </div>
                <p className="text-[11px] text-slate-500">
                  {t.dashboard.used}: {b.used_days} · {t.dashboard.pending}: {b.pending_days}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Announcements + Holidays & Celebrations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs space-y-4">
          <h2 className="font-bold text-base flex items-center gap-2">
            <FiBell className="w-4 h-4 text-blue-600" /> {t.dashboard.announcements}
          </h2>
          <div className="space-y-3">
            {data.announcements.map((a) => (
              <div key={a.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                <p className="font-semibold text-sm">{pickText(a.title_en, a.title_km)}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                  {pickText(a.body_en, a.body_km)}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs space-y-3">
            <h2 className="font-bold text-base flex items-center gap-2">
              <FiCalendar className="w-4 h-4 text-indigo-600" /> {t.dashboard.holidays}
            </h2>
            {data.upcoming_holidays.map((h) => (
              <div key={h.id} className="flex justify-between items-center text-sm py-2 border-b border-slate-100 dark:border-slate-800 last:border-0">
                <span className="font-medium">{pickText(h.name_en, h.name_km)}</span>
                <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {h.holiday_date?.slice(0, 10)}
                </span>
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs space-y-3">
            <h2 className="font-bold text-base flex items-center gap-2">
              <FiGift className="w-4 h-4 text-pink-600" /> {t.dashboard.celebrations}
            </h2>
            {data.celebrations.map((c) => (
              <div key={c.id} className="flex justify-between items-center text-sm py-1">
                <div>
                  <p className="font-medium">{c.full_name} {c.khmer_name ? `(${c.khmer_name})` : ""}</p>
                  <p className="text-xs text-slate-500">{c.job_title}</p>
                </div>
                <span className="text-xs font-mono text-pink-600 dark:text-pink-400">
                  {c.date_of_birth?.slice(5, 10)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Policies & Profile Change Request */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs space-y-3">
          <h2 className="font-bold text-base">{t.dashboard.policies}</h2>
          {policies.map((p) => (
            <div key={p.id} className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-sm">{pickText(p.title_en, p.title_km)} (v{p.version})</p>
                {p.acknowledged ? (
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                    {t.dashboard.acknowledged}
                  </span>
                ) : (
                  <button
                    onClick={() => acknowledge(p.id)}
                    className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
                  >
                    {t.dashboard.acknowledge}
                  </button>
                )}
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">{pickText(p.content_en, p.content_km)}</p>
            </div>
          ))}
        </div>

        <form onSubmit={submitProfileUpdate} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs space-y-3">
          <h2 className="font-bold text-base">{t.dashboard.profileUpdate}</h2>
          <input placeholder={t.dashboard.phone} value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input placeholder={t.dashboard.address} value={profileForm.address} onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input placeholder={t.dashboard.reason} value={profileForm.reason} onChange={(e) => setProfileForm({ ...profileForm, reason: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <button type="submit" className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-sm font-semibold shadow-sm transition-all">
            {t.app.submit}
          </button>
        </form>
      </div>
    </div>
  );
}
