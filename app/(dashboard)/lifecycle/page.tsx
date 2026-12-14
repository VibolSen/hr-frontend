"use client";

import { useEffect, useState } from "react";
import { FiCheckSquare, FiRefreshCw, FiSquare, FiUserCheck } from "react-icons/fi";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { useLocale } from "@/components/LocaleProvider";

interface OnboardingCaseRow {
  id: number;
  start_date: string;
  status: string;
  employee: { id: number; full_name: string; khmer_name?: string; job_title: string };
  tasks: { id: number; title_en: string; title_km?: string; assigned_role: string; status: string }[];
  provisioning_requests: { id: number; item_name: string; status: string }[];
}

interface OffboardingCaseRow {
  id: number;
  last_working_day: string;
  reason: string;
  status: string;
  access_revoked: boolean;
  final_settlement_amount: string;
  settlement_status: string;
  employee: { id: number; full_name: string; job_title: string };
  asset_returns: { id: number; asset_name: string; returned: boolean }[];
}

export default function LifecyclePage() {
  const { hasPermission } = useAuth();
  const { t, pickText } = useLocale();
  const canManage = hasPermission("employees.manage");

  const [tab, setTab] = useState<"onboarding" | "offboarding">("onboarding");
  const [onboardingCases, setOnboardingCases] = useState<OnboardingCaseRow[]>([]);
  const [offboardingCases, setOffboardingCases] = useState<OffboardingCaseRow[]>([]);
  const [employees, setEmployees] = useState<{ id: number; full_name: string; employee_code: string }[]>([]);
  const [onbEmpId, setOnbEmpId] = useState("");
  const [offForm, setOffForm] = useState({ employee_id: "", last_working_day: "2026-12-31", reason: "resignation", final_settlement_amount: "1000" });
  const [notice, setNotice] = useState<string | null>(null);

  const loadAll = async () => {
    const [onb, off, emps] = await Promise.all([
      apiRequest<{ data: OnboardingCaseRow[] }>("/v1/lifecycle/onboarding/cases"),
      canManage
        ? apiRequest<{ data: OffboardingCaseRow[] }>("/v1/lifecycle/offboarding/cases")
        : Promise.resolve({ data: [] }),
      hasPermission("employees.view")
        ? apiRequest<{ data: { id: number; full_name: string; employee_code: string }[] }>("/v1/employees")
        : Promise.resolve({ data: [] }),
    ]);
    setOnboardingCases(onb.data);
    setOffboardingCases(off.data);
    setEmployees(emps.data);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadAll().catch(() => {});
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canManage]);

  const startOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiRequest<{ message: string }>("/v1/lifecycle/onboarding/cases", {
      method: "POST",
      body: JSON.stringify({ employee_id: Number(onbEmpId), start_date: "2026-12-14" }),
    });
    setNotice(res.message);
    setOnbEmpId("");
    await loadAll();
  };

  const toggleTask = async (taskId: number) => {
    await apiRequest(`/v1/lifecycle/onboarding/tasks/${taskId}/toggle`, { method: "POST" });
    await loadAll();
  };

  const startOffboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiRequest<{ message: string }>("/v1/lifecycle/offboarding/cases", {
      method: "POST",
      body: JSON.stringify({
        ...offForm,
        employee_id: Number(offForm.employee_id),
        final_settlement_amount: Number(offForm.final_settlement_amount),
      }),
    });
    setNotice(res.message);
    await loadAll();
  };

  const returnAsset = async (assetId: number) => {
    await apiRequest(`/v1/lifecycle/offboarding/assets/${assetId}/return`, { method: "POST" });
    await loadAll();
  };

  const runAutoDeactivate = async () => {
    const res = await apiRequest<{ message: string; deactivated_count: number }>("/v1/lifecycle/offboarding/auto-deactivate", { method: "POST" });
    setNotice(`${res.message} (${res.deactivated_count})`);
    await loadAll();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <FiUserCheck className="w-6 h-6 text-blue-600" />
            {t.lifecycle.title}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">{t.lifecycle.subtitle}</p>
        </div>
        {canManage && tab === "offboarding" && (
          <button onClick={runAutoDeactivate} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold">
            <FiRefreshCw className="w-4 h-4" /> {t.lifecycle.autoDeactivate}
          </button>
        )}
      </div>

      {notice && <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-sm text-emerald-700 dark:text-emerald-300">{notice}</div>}

      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <button onClick={() => setTab("onboarding")} className={`px-4 py-2 rounded-xl text-sm font-semibold ${tab === "onboarding" ? "bg-blue-600 text-white" : "text-slate-600 dark:text-slate-300"}`}>
          {t.lifecycle.onboardingTab}
        </button>
        <button onClick={() => setTab("offboarding")} className={`px-4 py-2 rounded-xl text-sm font-semibold ${tab === "offboarding" ? "bg-blue-600 text-white" : "text-slate-600 dark:text-slate-300"}`}>
          {t.lifecycle.offboardingTab}
        </button>
      </div>

      {tab === "onboarding" && (
        <div className="space-y-4">
          {canManage && (
            <form onSubmit={startOnboarding} className="flex flex-wrap gap-3 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <select required value={onbEmpId} onChange={(e) => setOnbEmpId(e.target.value)} className="flex-1 min-w-[220px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                <option value="">Select Employee</option>
                {employees.map((e) => <option key={e.id} value={e.id}>{e.employee_code} — {e.full_name}</option>)}
              </select>
              <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold">{t.lifecycle.startOnboarding}</button>
            </form>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {onboardingCases.map((c) => (
              <div key={c.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-bold">{c.employee?.full_name}</p>
                    <p className="text-xs text-slate-500">{c.employee?.job_title}</p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">{c.status}</span>
                </div>
                <div className="space-y-1.5">
                  {c.tasks.map((tk) => (
                    <button key={tk.id} onClick={() => toggleTask(tk.id)} className="w-full flex items-center gap-2.5 text-left text-xs p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800">
                      {tk.status === "completed" ? <FiCheckSquare className="w-4 h-4 text-emerald-600 shrink-0" /> : <FiSquare className="w-4 h-4 text-slate-400 shrink-0" />}
                      <span className={tk.status === "completed" ? "line-through text-slate-400" : ""}>
                        [{tk.assigned_role.toUpperCase()}] {pickText(tk.title_en, tk.title_km)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "offboarding" && (
        <div className="space-y-4">
          {canManage && (
            <form onSubmit={startOffboarding} className="grid grid-cols-1 md:grid-cols-5 gap-3 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <select required value={offForm.employee_id} onChange={(e) => setOffForm({ ...offForm, employee_id: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                <option value="">Select Employee</option>
                {employees.map((e) => <option key={e.id} value={e.id}>{e.employee_code} — {e.full_name}</option>)}
              </select>
              <input required type="date" value={offForm.last_working_day} onChange={(e) => setOffForm({ ...offForm, last_working_day: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
              <select value={offForm.reason} onChange={(e) => setOffForm({ ...offForm, reason: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                <option value="resignation">Resignation</option>
                <option value="contract_end">Contract End</option>
                <option value="retirement">Retirement</option>
                <option value="termination">Termination</option>
              </select>
              <input type="number" placeholder={t.lifecycle.settlement} value={offForm.final_settlement_amount} onChange={(e) => setOffForm({ ...offForm, final_settlement_amount: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
              <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold">{t.lifecycle.startOffboarding}</button>
            </form>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {offboardingCases.map((c) => (
              <div key={c.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-bold">{c.employee?.full_name}</p>
                    <p className="text-xs text-slate-500">{t.lifecycle.lastWorkingDay}: {c.last_working_day?.slice(0, 10)} · ${c.final_settlement_amount}</p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                    {c.access_revoked ? "Revoked" : c.status}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {c.asset_returns.map((a) => (
                    <div key={a.id} className="flex justify-between items-center text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                      <span>{a.asset_name}</span>
                      {a.returned ? (
                        <span className="text-emerald-600 font-semibold">Returned</span>
                      ) : (
                        <button onClick={() => returnAsset(a.id)} className="px-2 py-0.5 rounded bg-blue-600 text-white">Mark Returned</button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
