"use client";

import { useEffect, useState } from "react";
import { FiBriefcase, FiCheck, FiDollarSign, FiUsers, FiX } from "react-icons/fi";
import { apiRequest } from "@/lib/api";
import { useLocale } from "@/components/LocaleProvider";

interface ManagerOverview {
  headcount: number;
  total_annual_budget: number;
  team: { id: number; employee_code: string; full_name: string; khmer_name?: string; job_title: string; department?: { name: string } }[];
  inbox: {
    leave_requests: { id: number; total_days: string; employee?: { full_name: string }; leave_type?: { name_en: string; name_km?: string } }[];
    overtime_requests: { id: number; hours: string; employee?: { full_name: string } }[];
    timesheets: { id: number; total_hours: string; employee?: { full_name: string } }[];
    expense_claims: { id: number; amount: string; merchant?: string; employee?: { full_name: string } }[];
  };
  change_requests: { id: number; change_type: string; status: string; effective_date: string; employee?: { full_name: string } }[];
}

export default function ManagerPage() {
  const { t, pickText } = useLocale();
  const [data, setData] = useState<ManagerOverview | null>(null);
  const [form, setForm] = useState({ employee_id: "", change_type: "promotion", job_title: "", grade: "", effective_date: "2027-01-01", justification: "" });
  const [notice, setNotice] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await apiRequest<ManagerOverview>("/v1/manager/overview");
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

  const submitChange = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiRequest<{ message: string }>("/v1/manager/change-requests", {
      method: "POST",
      body: JSON.stringify({
        employee_id: Number(form.employee_id),
        change_type: form.change_type,
        proposed_changes: { job_title: form.job_title, grade: form.grade },
        effective_date: form.effective_date,
        justification: form.justification,
      }),
    });
    setNotice(res.message);
    setForm((p) => ({ ...p, job_title: "", grade: "", justification: "" }));
    await load();
  };

  const quickApproveLeave = async (id: number, decision: "approved" | "rejected") => {
    await apiRequest(`/v1/leave/requests/${id}/decide`, { method: "POST", body: JSON.stringify({ decision }) });
    await load();
  };

  if (loadError) return <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300">{loadError}</div>;
  if (!data) return <p className="text-sm text-slate-500">{t.app.loading}</p>;

  const totalInbox =
    data.inbox.leave_requests.length +
    data.inbox.overtime_requests.length +
    data.inbox.timesheets.length +
    data.inbox.expense_claims.length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <FiBriefcase className="w-6 h-6 text-blue-600" />
          {t.manager.title}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">{t.manager.subtitle}</p>
      </div>

      {notice && <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-sm text-emerald-700 dark:text-emerald-300">{notice}</div>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex justify-between items-center">
          <div>
            <p className="text-xs text-slate-500">{t.manager.headcount}</p>
            <p className="text-2xl font-bold mt-1">{data.headcount}</p>
          </div>
          <FiUsers className="w-7 h-7 text-blue-600" />
        </div>
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex justify-between items-center">
          <div>
            <p className="text-xs text-slate-500">{t.manager.budget}</p>
            <p className="text-2xl font-bold mt-1">${data.total_annual_budget.toLocaleString()}</p>
          </div>
          <FiDollarSign className="w-7 h-7 text-emerald-600" />
        </div>
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex justify-between items-center">
          <div>
            <p className="text-xs text-slate-500">{t.manager.inbox}</p>
            <p className="text-2xl font-bold mt-1 text-amber-600">{totalInbox}</p>
          </div>
          <FiBriefcase className="w-7 h-7 text-amber-600" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Unified Approval Inbox */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
          <h2 className="font-bold">{t.manager.inbox}</h2>
          {totalInbox === 0 ? (
            <p className="text-xs text-slate-500">{t.app.noData}</p>
          ) : (
            <div className="space-y-2">
              {data.inbox.leave_requests.map((lr) => (
                <div key={`l-${lr.id}`} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 flex justify-between items-center text-sm">
                  <span>{lr.employee?.full_name} — {pickText(lr.leave_type?.name_en, lr.leave_type?.name_km)} ({lr.total_days}d)</span>
                  <div className="flex gap-1.5">
                    <button onClick={() => quickApproveLeave(lr.id, "approved")} className="p-1.5 rounded-lg bg-emerald-600 text-white"><FiCheck className="w-3.5 h-3.5" /></button>
                    <button onClick={() => quickApproveLeave(lr.id, "rejected")} className="p-1.5 rounded-lg bg-red-600 text-white"><FiX className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              ))}
              {data.inbox.overtime_requests.map((ot) => (
                <div key={`ot-${ot.id}`} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-sm">
                  OT: {ot.employee?.full_name} ({ot.hours}h)
                </div>
              ))}
              {data.inbox.expense_claims.map((ex) => (
                <div key={`ex-${ex.id}`} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-sm">
                  Expense: {ex.employee?.full_name} — ${ex.amount} ({ex.merchant})
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Initiate Promotion / Transfer */}
        <form onSubmit={submitChange} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
          <h2 className="font-bold">{t.manager.initiateChange}</h2>
          <select required value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
            <option value="">Select Team Member</option>
            {data.team.map((m) => <option key={m.id} value={m.id}>{m.employee_code} — {m.full_name}</option>)}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <select value={form.change_type} onChange={(e) => setForm({ ...form, change_type: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
              <option value="promotion">Promotion</option>
              <option value="transfer">Transfer</option>
              <option value="salary_adjustment">Salary Adjustment</option>
            </select>
            <input required type="date" value={form.effective_date} onChange={(e) => setForm({ ...form, effective_date: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input placeholder={t.employees.jobTitle} value={form.job_title} onChange={(e) => setForm({ ...form, job_title: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <input placeholder={t.employees.grade} value={form.grade} onChange={(e) => setForm({ ...form, grade: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          </div>
          <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold">{t.app.submit}</button>
        </form>
      </div>
    </div>
  );
}
