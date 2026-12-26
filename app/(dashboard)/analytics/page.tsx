"use client";

import { useEffect, useState } from "react";
import { FiBarChart2, FiPlay, FiPlus } from "react-icons/fi";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { apiRequest } from "@/lib/api";
import { useLocale } from "@/components/LocaleProvider";
import { Modal } from "@/components/Modal";

interface AnalyticsData {
  kpis: {
    active_headcount: number;
    turnover_rate_percent: number;
    absenteeism_rate_percent: number;
    avg_monthly_cost_per_employee: number;
  };
  headcount_by_department: Record<string, number>;
  predictive_attrition: {
    employee_id: number;
    employee_code: string;
    full_name: string;
    department?: string;
    attrition_risk_percent: number;
    risk_level: string;
    trajectory: string;
  }[];
  custom_reports: { id: number; name: string; dataset: string; fields: string[] }[];
}

export default function AnalyticsPage() {
  const { t } = useLocale();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [reportName, setReportName] = useState("");
  const [dataset, setDataset] = useState("employees");
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportPreview, setReportPreview] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await apiRequest<AnalyticsData>("/v1/analytics/hr");
      setData(res);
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

  const createReport = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest("/v1/analytics/reports", {
      method: "POST",
      body: JSON.stringify({ name: reportName, dataset, fields: ["employee_code", "first_name", "job_title"] }),
    });
    setReportName("");
    setReportModalOpen(false);
    await load();
  };

  const runReport = async (id: number) => {
    const res = await apiRequest<Record<string, unknown>>(`/v1/analytics/reports/${id}/run`);
    setReportPreview(JSON.stringify(res, null, 2));
  };

  if (loadError) return <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300">{loadError}</div>;
  if (!data) return <p className="text-sm text-slate-500">{t.app.loading}</p>;

  const chartData = Object.entries(data.headcount_by_department).map(([name, count]) => ({ name, count }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <FiBarChart2 className="w-6 h-6 text-blue-600" />
          {t.analytics.title}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">{t.analytics.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500">{t.analytics.headcount}</p>
          <p className="text-2xl font-bold mt-1">{data.kpis.active_headcount}</p>
        </div>
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500">{t.analytics.turnover}</p>
          <p className="text-2xl font-bold mt-1 text-amber-600">{data.kpis.turnover_rate_percent}%</p>
        </div>
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500">{t.analytics.absenteeism}</p>
          <p className="text-2xl font-bold mt-1 text-red-600">{data.kpis.absenteeism_rate_percent}%</p>
        </div>
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500">{t.analytics.avgCost}</p>
          <p className="text-2xl font-bold mt-1 text-emerald-600">${data.kpis.avg_monthly_cost_per_employee.toLocaleString()}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="font-bold text-sm">{t.org.departments}</h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" fontSize={12} />
                <YAxis fontSize={12} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <h2 className="font-bold text-sm">{t.analytics.predictiveTab}</h2>
          <div className="space-y-2">
            {data.predictive_attrition.map((p) => (
              <div key={p.employee_id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 flex justify-between items-center text-xs">
                <div>
                  <p className="font-bold">{p.full_name} ({p.employee_code})</p>
                  <p className="text-slate-500">{p.department} · {p.trajectory}</p>
                </div>
                <span className={`px-2 py-0.5 rounded-full font-semibold ${
                  p.risk_level === "high" ? "bg-red-100 text-red-700" : p.risk_level === "medium" ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"
                }`}>
                  {p.attrition_risk_percent}% risk
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Custom Report Builder */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-bold text-sm">{t.analytics.reportsTab}</h2>
          <button
            type="button"
            onClick={() => setReportModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
          >
            <FiPlus className="w-4 h-4" /> {t.analytics.createReport}
          </button>
        </div>

        <Modal open={reportModalOpen} onClose={() => setReportModalOpen(false)} title={t.analytics.createReport} maxWidth="md">
          <form onSubmit={createReport} className="space-y-3">
            <input required placeholder="Report Name" value={reportName} onChange={(e) => setReportName(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <select value={dataset} onChange={(e) => setDataset(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
              <option value="employees">Employees</option>
              <option value="leave_requests">Leave Requests</option>
              <option value="attendance">Attendance</option>
              <option value="payroll">Payroll</option>
            </select>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button type="button" onClick={() => setReportModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm">{t.app.cancel}</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">{t.analytics.createReport}</button>
            </div>
          </form>
        </Modal>

        <div className="flex flex-wrap gap-2">
          {data.custom_reports.map((r) => (
            <button key={r.id} onClick={() => runReport(r.id)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800">
              <FiPlay className="w-3.5 h-3.5 text-blue-600" /> {r.name} ({r.dataset})
            </button>
          ))}
        </div>

        {reportPreview && (
          <pre className="p-4 rounded-xl bg-slate-950 text-emerald-300 text-xs overflow-x-auto max-h-64">{reportPreview}</pre>
        )}
      </div>
    </div>
  );
}
