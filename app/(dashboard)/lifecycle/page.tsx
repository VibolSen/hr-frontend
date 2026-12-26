"use client";

import { useEffect, useState } from "react";
import { FiCheckSquare, FiClock, FiPlus, FiRefreshCw, FiSquare, FiUserCheck, FiUserMinus } from "react-icons/fi";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { useLocale } from "@/components/LocaleProvider";
import { SubSidebarLayout } from "@/components/SubSidebarLayout";
import { Modal } from "@/components/Modal";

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

interface PreboardingCaseRow {
  id: number;
  expected_start_date: string;
  background_check_status: string;
  welcome_kit_status: string;
  status: string;
  notes?: string;
  candidate: { id: number; full_name: string; email: string };
  milestones: { id: number; title_en: string; title_km?: string; is_completed: boolean }[];
}

export default function LifecyclePage() {
  const { hasPermission } = useAuth();
  const { t, pickText } = useLocale();
  const canManage = hasPermission("employees.manage");

  const [tab, setTab] = useState<"preboarding" | "onboarding" | "offboarding">("onboarding");
  const [preboardingCases, setPreboardingCases] = useState<PreboardingCaseRow[]>([]);
  const [onboardingCases, setOnboardingCases] = useState<OnboardingCaseRow[]>([]);
  const [offboardingCases, setOffboardingCases] = useState<OffboardingCaseRow[]>([]);
  const [employees, setEmployees] = useState<{ id: number; full_name: string; employee_code: string }[]>([]);
  const [onbEmpId, setOnbEmpId] = useState("");
  const [offForm, setOffForm] = useState({ employee_id: "", last_working_day: "2026-12-31", reason: "resignation", final_settlement_amount: "1000" });
  const [notice, setNotice] = useState<string | null>(null);
  const [openModal, setOpenModal] = useState<null | "onboarding" | "offboarding">(null);

  const loadAll = async () => {
    const [pre, onb, off, emps] = await Promise.all([
      canManage
        ? apiRequest<{ data: PreboardingCaseRow[] }>("/v1/lifecycle/preboarding/cases")
        : Promise.resolve({ data: [] }),
      apiRequest<{ data: OnboardingCaseRow[] }>("/v1/lifecycle/onboarding/cases"),
      canManage
        ? apiRequest<{ data: OffboardingCaseRow[] }>("/v1/lifecycle/offboarding/cases")
        : Promise.resolve({ data: [] }),
      hasPermission("employees.view")
        ? apiRequest<{ data: { id: number; full_name: string; employee_code: string }[] }>("/v1/employees")
        : Promise.resolve({ data: [] }),
    ]);
    setPreboardingCases(pre.data);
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
    setOpenModal(null);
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
    setOpenModal(null);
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

  const togglePreMilestone = async (milestoneId: number) => {
    await apiRequest(`/v1/lifecycle/preboarding/milestones/${milestoneId}/toggle`, { method: "POST" });
    await loadAll();
  };

  const updatePreStatus = async (caseId: number, patch: Record<string, string>) => {
    await apiRequest(`/v1/lifecycle/preboarding/cases/${caseId}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
    await loadAll();
  };

  return (
    <SubSidebarLayout
      title={t.lifecycle.title}
      subtitle={t.lifecycle.subtitle}
      actions={
        canManage && tab === "offboarding" ? (
          <button onClick={runAutoDeactivate} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold">
            <FiRefreshCw className="w-4 h-4" /> {t.lifecycle.autoDeactivate}
          </button>
        ) : undefined
      }
      items={[
        { key: "preboarding", label: t.phase6.preboardingTab, icon: FiClock, badge: preboardingCases.length, hidden: !canManage },
        { key: "onboarding", label: t.lifecycle.onboardingTab, icon: FiUserCheck, badge: onboardingCases.length },
        { key: "offboarding", label: t.lifecycle.offboardingTab, icon: FiUserMinus, badge: offboardingCases.length },
      ]}
      activeKey={tab}
      onChange={setTab}
    >
      {notice && <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-sm text-emerald-700 dark:text-emerald-300">{notice}</div>}

      {tab === "preboarding" && canManage && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {preboardingCases.length === 0 ? (
            <p className="text-sm text-slate-500">{t.app.noData}</p>
          ) : (
            preboardingCases.map((c) => (
              <div key={c.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <h3 className="font-bold text-sm">{c.candidate.full_name}</h3>
                    <p className="text-xs text-slate-500">{c.candidate.email}</p>
                    <p className="text-xs font-mono text-blue-600 mt-0.5">
                      {t.phase6.expectedStart}: {c.expected_start_date.slice(0, 10)}
                    </p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                    {c.status}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <label className="space-y-1">
                    <span className="text-slate-500">{t.phase6.backgroundCheck}</span>
                    <select
                      value={c.background_check_status}
                      onChange={(e) => void updatePreStatus(c.id, { background_check_status: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    >
                      <option value="pending">pending</option>
                      <option value="in_progress">in_progress</option>
                      <option value="cleared">cleared</option>
                      <option value="flagged">flagged</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-slate-500">{t.phase6.welcomeKit}</span>
                    <select
                      value={c.welcome_kit_status}
                      onChange={(e) => void updatePreStatus(c.id, { welcome_kit_status: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    >
                      <option value="pending">pending</option>
                      <option value="ordered">ordered</option>
                      <option value="shipped">shipped</option>
                      <option value="delivered">delivered</option>
                    </select>
                  </label>
                </div>
                <div className="space-y-1.5 pt-1">
                  {c.milestones.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => void togglePreMilestone(m.id)}
                      className="w-full flex items-center gap-2 text-left text-xs p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      {m.is_completed ? (
                        <FiCheckSquare className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <FiSquare className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <span className={m.is_completed ? "line-through text-slate-400" : ""}>
                        {pickText(m.title_en, m.title_km)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "onboarding" && (
        <div className="space-y-4">
          {canManage && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setOpenModal("onboarding")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
              >
                <FiPlus className="w-4 h-4" /> {t.lifecycle.startOnboarding}
              </button>
            </div>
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
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setOpenModal("offboarding")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
              >
                <FiPlus className="w-4 h-4" /> {t.lifecycle.startOffboarding}
              </button>
            </div>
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
      <Modal open={openModal === "onboarding"} onClose={() => setOpenModal(null)} title={t.lifecycle.startOnboarding} maxWidth="md">
        <form onSubmit={startOnboarding} className="space-y-3">
          <select required value={onbEmpId} onChange={(e) => setOnbEmpId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
            <option value="">Select Employee</option>
            {employees.map((e) => <option key={e.id} value={e.id}>{e.employee_code} — {e.full_name}</option>)}
          </select>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setOpenModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm">{t.app.cancel}</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">{t.lifecycle.startOnboarding}</button>
          </div>
        </form>
      </Modal>

      <Modal open={openModal === "offboarding"} onClose={() => setOpenModal(null)} title={t.lifecycle.startOffboarding} maxWidth="md">
        <form onSubmit={startOffboarding} className="space-y-3">
          <select required value={offForm.employee_id} onChange={(e) => setOffForm({ ...offForm, employee_id: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
            <option value="">Select Employee</option>
            {employees.map((e) => <option key={e.id} value={e.id}>{e.employee_code} — {e.full_name}</option>)}
          </select>
          <input required type="date" value={offForm.last_working_day} onChange={(e) => setOffForm({ ...offForm, last_working_day: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <select value={offForm.reason} onChange={(e) => setOffForm({ ...offForm, reason: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
            <option value="resignation">Resignation</option>
            <option value="contract_end">Contract End</option>
            <option value="retirement">Retirement</option>
            <option value="termination">Termination</option>
          </select>
          <input type="number" placeholder={t.lifecycle.settlement} value={offForm.final_settlement_amount} onChange={(e) => setOffForm({ ...offForm, final_settlement_amount: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setOpenModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm">{t.app.cancel}</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">{t.lifecycle.startOffboarding}</button>
          </div>
        </form>
      </Modal>
    </SubSidebarLayout>
  );
}
