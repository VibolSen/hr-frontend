"use client";

import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiRequest } from "@/lib/api";
import { useLocale } from "@/components/LocaleProvider";

interface DashboardSummary {
  active_view: string;
  allowed_views: string[];
  kpis: {
    active_employees: number;
    departments: number;
    pending_leaves: number;
    open_tickets: number;
    open_jobs: number;
    active_candidates: number;
    preboarding_count: number;
    latest_payroll_net: number;
    pending_expenses: number;
    today_present: number;
  };
  headcount_trend: { month: string; headcount: number }[];
  attendance_leave_trends: { month: string; attendance: number; leave_days: number }[];
  leave_usage_breakdown: { code: string; name_en: string; name_km?: string; days: number; color: string }[];
}

export function RoleDashboardWidgets() {
  const { t, pickText } = useLocale();
  const [roleView, setRoleView] = useState<string>("");
  const [data, setData] = useState<DashboardSummary | null>(null);

  useEffect(() => {
    const query = roleView ? `?role_view=${encodeURIComponent(roleView)}` : "";
    const timer = setTimeout(() => {
      apiRequest<DashboardSummary>(`/v1/dashboard/summary${query}`)
        .then((res) => setData(res))
        .catch(() => {});
    }, 0);
    return () => clearTimeout(timer);
  }, [roleView]);

  if (!data) return null;

  const roleLabels: Record<string, string> = {
    super_admin: t.phase6.roleSuperAdmin,
    hr_admin: t.phase6.roleHrAdmin,
    manager: t.phase6.roleManager,
    finance: t.phase6.roleFinance,
    recruiter: t.phase6.roleRecruiter,
    employee: t.phase6.roleEmployee,
  };

  const showExecutiveCharts = data.active_view !== "employee";

  return (
    <div className="space-y-5">
      {/* Role Switcher Bar */}
      {data.allowed_views.length > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
            {t.phase6.roleDashboard}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {data.allowed_views.map((v) => {
              const active = data.active_view === v;
              return (
                <button
                  key={v}
                  type="button"
                  onClick={() => setRoleView(v)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                    active
                      ? "bg-blue-600 text-white shadow-xs"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  {roleLabels[v] ?? v}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Role-Specific Executive KPIs */}
      {showExecutiveCharts && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
              <p className="text-xs text-slate-500">{t.phase6.todayPresent}</p>
              <p className="text-2xl font-bold text-emerald-600 mt-1">{data.kpis.today_present}</p>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
              <p className="text-xs text-slate-500">{t.phase6.openJobs}</p>
              <p className="text-2xl font-bold text-blue-600 mt-1">{data.kpis.open_jobs}</p>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
              <p className="text-xs text-slate-500">{t.phase6.activeCandidates}</p>
              <p className="text-2xl font-bold text-indigo-600 mt-1">{data.kpis.active_candidates}</p>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
              <p className="text-xs text-slate-500">{t.phase6.preboardingCount}</p>
              <p className="text-2xl font-bold text-amber-600 mt-1">{data.kpis.preboarding_count}</p>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
              <p className="text-xs text-slate-500">{t.phase6.latestPayrollNet}</p>
              <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">
                ${data.kpis.latest_payroll_net.toLocaleString()}
              </p>
            </div>
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-3">
              <h3 className="font-bold text-sm">{t.phase6.headcountTrend}</h3>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.headcount_trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                    <Tooltip />
                    <Area type="monotone" dataKey="headcount" stroke="#2563eb" fill="#93c5fd" fillOpacity={0.35} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-3">
              <h3 className="font-bold text-sm">{t.phase6.attendanceLeaveTrend}</h3>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.attendance_leave_trends}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="attendance" fill="#10b981" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="leave_days" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-3">
              <h3 className="font-bold text-sm">{t.phase6.leaveUsageBreakdown}</h3>
              <div className="space-y-2.5 pt-1">
                {data.leave_usage_breakdown.map((item) => {
                  const maxDays = Math.max(1, ...data.leave_usage_breakdown.map((x) => x.days));
                  const pct = Math.min(100, Math.round((item.days / maxDays) * 100));
                  return (
                    <div key={item.code} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium truncate">{pickText(item.name_en, item.name_km)}</span>
                        <span className="font-mono text-slate-500">{item.days}d</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${pct}%`, backgroundColor: item.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
