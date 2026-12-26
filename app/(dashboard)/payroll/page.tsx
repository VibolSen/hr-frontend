"use client";

import { useEffect, useState } from "react";
import { FiCheck, FiCreditCard, FiDollarSign, FiDownload, FiFileText, FiGlobe, FiHeart, FiPlay, FiPlus, FiPrinter } from "react-icons/fi";
import { API_BASE_URL, apiRequest, getAuthToken } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { useLocale } from "@/components/LocaleProvider";
import { SubSidebarLayout } from "@/components/SubSidebarLayout";
import { Modal } from "@/components/Modal";

interface PayrollRunRow {
  id: number;
  run_code: string;
  year: number;
  month: number;
  status: string;
  total_gross: string;
  total_deductions: string;
  total_net: string;
  employee_count: number;
}

interface PayslipRow {
  id: number;
  base_salary: string;
  allowances: string;
  overtime_pay: string;
  gross_pay: string;
  tax_amount: string;
  statutory_nssf: string;
  net_pay: string;
  currency: string;
  payroll_run?: { run_code: string; year: number; month: number };
  employee?: { employee_code: string; full_name: string };
}

interface BenefitRow {
  id: number;
  code: string;
  name_en: string;
  name_km?: string;
  category: string;
  provider?: string;
  employer_contribution: string;
  employee_contribution: string;
  enrolled: boolean;
}

interface ExpenseRow {
  id: number;
  claim_number: string;
  category: string;
  expense_date: string;
  amount: string;
  merchant?: string;
  status: string;
  employee?: { full_name: string };
}

export default function PayrollPage() {
  const { hasPermission } = useAuth();
  const { t, pickText } = useLocale();
  const canManagePayroll = hasPermission("payroll.manage");
  const canApprove = hasPermission("leave.approve");

  const [tab, setTab] = useState<"runs" | "benefits" | "expenses" | "global_config" | "ytd">("runs");
  const [runs, setRuns] = useState<PayrollRunRow[]>([]);
  const [payslips, setPayslips] = useState<PayslipRow[]>([]);
  const [benefits, setBenefits] = useState<BenefitRow[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRow[]>([]);
  const [countries, setCountries] = useState<{ id: number; code: string; name_en: string; name_km?: string; currency: string; is_default: boolean }[]>([]);
  const [groups, setGroups] = useState<{ id: number; code: string; name: string; pay_frequency: string; pay_day: number; country_profile?: { code: string; currency: string } | null }[]>([]);
  const [groupForm, setGroupForm] = useState({ code: "", name: "", country_profile_id: "", pay_frequency: "monthly", pay_day: "25" });
  const [ytdCert, setYtdCert] = useState<{ year: number; payslip_count: number; ytd_gross: number; ytd_tax: number; ytd_nssf: number; ytd_net: number; currency: string; employee: { employee_code: string; full_name: string; department?: string } } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const [expForm, setExpForm] = useState({ category: "travel", expense_date: todayStr, amount: "", merchant: "", description: "" });
  const [openModal, setOpenModal] = useState<null | "expense" | "group">(null);

  const loadAll = async () => {
    try {
      const [r, ps, ben, exp, cfg, ytd] = await Promise.all([
        canManagePayroll
          ? apiRequest<{ data: PayrollRunRow[] }>("/v1/payroll/runs")
          : Promise.resolve({ data: [] }),
        apiRequest<{ data: PayslipRow[] }>("/v1/payroll/payslips"),
        apiRequest<{ data: BenefitRow[] }>("/v1/payroll/benefits"),
        apiRequest<{ data: ExpenseRow[] }>("/v1/payroll/expenses"),
        canManagePayroll
          ? apiRequest<{ countries: typeof countries; groups: typeof groups }>("/v1/payroll/config/countries")
          : Promise.resolve({ countries: [], groups: [] }),
        apiRequest<typeof ytdCert>("/v1/payroll/ytd-certificate").catch(() => null),
      ]);
      setRuns(r.data);
      setPayslips(ps.data);
      setBenefits(ben.data);
      setExpenses(exp.data);
      setCountries(cfg.countries);
      setGroups(cfg.groups);
      setYtdCert(ytd);
    } catch {
      setError(t.app.errorGeneric);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadAll();
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canManagePayroll]);

  const processPayroll = async () => {
    const current = new Date();
    const res = await apiRequest<{ message: string }>("/v1/payroll/runs/process", {
      method: "POST",
      body: JSON.stringify({ year: current.getFullYear(), month: current.getMonth() + 1 }),
    });
    setNotice(res.message);
    await loadAll();
  };

  const enrollBenefit = async (id: number) => {
    const res = await apiRequest<{ message: string }>(`/v1/payroll/benefits/${id}/enroll`, { method: "POST" });
    setNotice(res.message);
    await loadAll();
  };

  const submitExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiRequest<{ message: string }>("/v1/payroll/expenses", {
      method: "POST",
      body: JSON.stringify({ ...expForm, amount: Number(expForm.amount) }),
    });
    setNotice(res.message);
    setExpForm({ category: "travel", expense_date: todayStr, amount: "", merchant: "", description: "" });
    setOpenModal(null);
    await loadAll();
  };

  const decideExpense = async (id: number, status: "approved" | "reimbursed") => {
    await apiRequest(`/v1/payroll/expenses/${id}/decide`, { method: "POST", body: JSON.stringify({ status }) });
    await loadAll();
  };

  const openPrintablePayslip = async (id: number) => {
    const token = getAuthToken();
    const res = await fetch(`${API_BASE_URL}/v1/payroll/payslips/${id}/print`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) return;
    const html = await res.text();
    const win = window.open("", "_blank");
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
    }
  };

  const downloadStatutoryCsv = async (runId: number, runCode: string, type: "gdt" | "nssf" | "bank-transfer") => {
    const token = getAuthToken();
    const res = await fetch(`${API_BASE_URL}/v1/payroll/runs/${runId}/export/${type}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${runCode}_${type}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const createGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiRequest<{ message: string }>("/v1/payroll/config/groups", {
      method: "POST",
      body: JSON.stringify({
        ...groupForm,
        country_profile_id: groupForm.country_profile_id ? Number(groupForm.country_profile_id) : null,
        pay_day: Number(groupForm.pay_day),
      }),
    });
    setNotice(res.message);
    setGroupForm({ code: "", name: "", country_profile_id: "", pay_frequency: "monthly", pay_day: "25" });
    setOpenModal(null);
    await loadAll();
  };

  return (
    <SubSidebarLayout
      title={t.payroll.title}
      subtitle={t.payroll.subtitle}
      actions={
        canManagePayroll ? (
          <button onClick={processPayroll} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">
            <FiPlay className="w-4 h-4" /> {t.payroll.processPayroll}
          </button>
        ) : undefined
      }
      items={[
        { key: "runs", label: t.payroll.runsTab, icon: FiDollarSign, badge: runs.length || payslips.length },
        { key: "benefits", label: t.payroll.benefitsTab, icon: FiHeart, badge: benefits.length },
        { key: "expenses", label: t.payroll.expensesTab, icon: FiCreditCard, badge: expenses.length },
        { key: "global_config", label: t.phase7.globalConfigTab, icon: FiGlobe, badge: countries.length, hidden: !canManagePayroll },
        { key: "ytd", label: t.phase7.ytdCertTab, icon: FiFileText },
      ]}
      activeKey={tab}
      onChange={setTab}
    >
      {notice && <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-sm text-emerald-700 dark:text-emerald-300">{notice}</div>}
      {error && <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300">{error}</div>}

      {tab === "runs" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {runs.map((r) => (
              <div key={r.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
                <div className="flex justify-between items-center">
                  <span className="font-bold font-mono text-sm">{r.run_code}</span>
                  <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">{r.status}</span>
                </div>
                <p className="text-2xl font-bold text-blue-600">${Number(r.total_net).toLocaleString()}</p>
                <p className="text-xs text-slate-500">
                  {t.payroll.grossPay}: ${Number(r.total_gross).toLocaleString()} · {r.employee_count} staff
                </p>
                {canManagePayroll && (
                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <button type="button" onClick={() => void downloadStatutoryCsv(r.id, r.run_code, "gdt")} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold hover:bg-blue-50 dark:hover:bg-blue-950/40 text-blue-700 dark:text-blue-300">
                      <FiDownload className="w-3 h-3" /> {t.phase7.exportGdt}
                    </button>
                    <button type="button" onClick={() => void downloadStatutoryCsv(r.id, r.run_code, "nssf")} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300">
                      <FiDownload className="w-3 h-3" /> {t.phase7.exportNssf}
                    </button>
                    <button type="button" onClick={() => void downloadStatutoryCsv(r.id, r.run_code, "bank-transfer")} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300">
                      <FiDownload className="w-3 h-3" /> {t.phase7.exportBank}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-left text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Period</th>
                  <th className="px-4 py-3">{t.org.name}</th>
                  <th className="px-4 py-3">{t.payroll.grossPay}</th>
                  <th className="px-4 py-3">{t.payroll.deductions}</th>
                  <th className="px-4 py-3">{t.payroll.netPay}</th>
                  <th className="px-4 py-3">{t.app.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {payslips.map((ps) => (
                  <tr key={ps.id}>
                    <td className="px-4 py-3 font-mono text-xs">{ps.payroll_run?.run_code}</td>
                    <td className="px-4 py-3 font-medium">{ps.employee?.full_name}</td>
                    <td className="px-4 py-3">${Number(ps.gross_pay).toLocaleString()}</td>
                    <td className="px-4 py-3 text-red-600">-${(Number(ps.tax_amount) + Number(ps.statutory_nssf)).toLocaleString()}</td>
                    <td className="px-4 py-3 font-bold text-emerald-600">${Number(ps.net_pay).toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => void openPrintablePayslip(ps.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <FiPrinter className="w-3.5 h-3.5 text-blue-600" /> {t.phase7.printPdf}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "benefits" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {benefits.map((b) => (
            <div key={b.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex justify-between items-center gap-4">
              <div>
                <span className="text-xs font-mono text-blue-600">{b.code}</span>
                <h3 className="font-bold text-sm">{pickText(b.name_en, b.name_km)}</h3>
                <p className="text-xs text-slate-500">{b.provider} · Employer ${b.employer_contribution} / Employee ${b.employee_contribution}</p>
              </div>
              {b.enrolled ? (
                <span className="text-xs font-semibold text-emerald-600">{t.payroll.enrolled}</span>
              ) : (
                <button onClick={() => enrollBenefit(b.id)} className="px-3.5 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold">{t.payroll.enroll}</button>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === "expenses" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setOpenModal("expense")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
            >
              <FiPlus className="w-4 h-4" /> {t.payroll.submitExpense}
            </button>
          </div>

          <div className="space-y-2">
            {expenses.map((ex) => (
              <div key={ex.id} className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex justify-between items-center">
                <div>
                  <p className="font-semibold text-sm">{ex.claim_number} — ${ex.amount} ({ex.category})</p>
                  <p className="text-xs text-slate-500">{ex.employee?.full_name} · {ex.merchant} · {ex.expense_date?.slice(0, 10)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800">{ex.status}</span>
                  {canApprove && ex.status === "pending" && (
                    <button onClick={() => decideExpense(ex.id, "reimbursed")} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold">
                      <FiCheck className="w-3.5 h-3.5" /> {t.payroll.reimburse}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "global_config" && canManagePayroll && (
        <div className="space-y-6">
          <div className="space-y-3">
            <h2 className="font-bold text-base">{t.phase7.countryProfiles}</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {countries.map((c) => (
                <div key={c.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-sm">{pickText(c.name_en, c.name_km)}</span>
                    <span className="px-2 py-0.5 rounded-full text-xs font-mono bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                      {c.code} · {c.currency}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold text-base">{t.phase7.payrollGroups}</h2>
              <button
                type="button"
                onClick={() => setOpenModal("group")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
              >
                <FiPlus className="w-4 h-4" /> {t.phase7.addGroup}
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {groups.map((g) => (
                <div key={g.id} className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <p className="font-bold text-sm">{g.name}</p>
                  <p className="text-xs text-slate-500 font-mono">{g.code} · {g.pay_frequency} (Day {g.pay_day})</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "ytd" && (
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-bold text-base">{t.phase7.ytdTitle}</h2>
            {ytdCert && <span className="font-mono text-xs px-2.5 py-1 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">{ytdCert.year}</span>}
          </div>
          {!ytdCert ? (
            <p className="text-sm text-slate-500">{t.app.noData}</p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <p className="text-xs text-slate-500">{t.payroll.grossPay}</p>
                <p className="text-xl font-bold mt-1">${ytdCert.ytd_gross.toLocaleString()}</p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <p className="text-xs text-slate-500">GDT Tax</p>
                <p className="text-xl font-bold text-red-600 mt-1">-${ytdCert.ytd_tax.toLocaleString()}</p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <p className="text-xs text-slate-500">NSSF</p>
                <p className="text-xl font-bold text-amber-600 mt-1">-${ytdCert.ytd_nssf.toLocaleString()}</p>
              </div>
              <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/40">
                <p className="text-xs text-blue-600 dark:text-blue-300">{t.payroll.netPay}</p>
                <p className="text-xl font-bold text-blue-700 dark:text-blue-200 mt-1">${ytdCert.ytd_net.toLocaleString()}</p>
              </div>
            </div>
          )}
        </div>
      )}
      <Modal open={openModal === "expense"} onClose={() => setOpenModal(null)} title={t.payroll.submitExpense} maxWidth="md">
        <form onSubmit={submitExpense} className="space-y-3">
          <select value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
            <option value="travel">Travel</option>
            <option value="meals">Meals</option>
            <option value="equipment">Equipment</option>
            <option value="training">Training</option>
            <option value="software">Software</option>
          </select>
          <input required type="number" step="0.01" placeholder="Amount (USD)" value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input placeholder="Merchant" value={expForm.merchant} onChange={(e) => setExpForm({ ...expForm, merchant: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input placeholder={t.helpdesk.description} value={expForm.description} onChange={(e) => setExpForm({ ...expForm, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setOpenModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm">{t.app.cancel}</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">{t.app.save}</button>
          </div>
        </form>
      </Modal>

      <Modal open={openModal === "group"} onClose={() => setOpenModal(null)} title={t.phase7.addGroup} maxWidth="md">
        <form onSubmit={createGroup} className="space-y-3">
          <input required placeholder={t.org.code} value={groupForm.code} onChange={(e) => setGroupForm({ ...groupForm, code: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input required placeholder={t.org.name} value={groupForm.name} onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <select value={groupForm.country_profile_id} onChange={(e) => setGroupForm({ ...groupForm, country_profile_id: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
            <option value="">{t.phase7.countryProfiles}</option>
            {countries.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.name_en}</option>)}
          </select>
          <select value={groupForm.pay_frequency} onChange={(e) => setGroupForm({ ...groupForm, pay_frequency: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
            <option value="monthly">Monthly</option>
            <option value="biweekly">Bi-Weekly</option>
            <option value="weekly">Weekly</option>
          </select>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setOpenModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm">{t.app.cancel}</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">{t.app.save}</button>
          </div>
        </form>
      </Modal>
    </SubSidebarLayout>
  );
}
