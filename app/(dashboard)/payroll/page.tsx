"use client";

import { useEffect, useState } from "react";
import { FiCheck, FiDollarSign, FiPlay, FiPlus } from "react-icons/fi";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { useLocale } from "@/components/LocaleProvider";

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

  const [tab, setTab] = useState<"runs" | "benefits" | "expenses">("runs");
  const [runs, setRuns] = useState<PayrollRunRow[]>([]);
  const [payslips, setPayslips] = useState<PayslipRow[]>([]);
  const [benefits, setBenefits] = useState<BenefitRow[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRow[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const [expForm, setExpForm] = useState({ category: "travel", expense_date: todayStr, amount: "", merchant: "", description: "" });

  const loadAll = async () => {
    try {
      const [r, ps, ben, exp] = await Promise.all([
        canManagePayroll
          ? apiRequest<{ data: PayrollRunRow[] }>("/v1/payroll/runs")
          : Promise.resolve({ data: [] }),
        apiRequest<{ data: PayslipRow[] }>("/v1/payroll/payslips"),
        apiRequest<{ data: BenefitRow[] }>("/v1/payroll/benefits"),
        apiRequest<{ data: ExpenseRow[] }>("/v1/payroll/expenses"),
      ]);
      setRuns(r.data);
      setPayslips(ps.data);
      setBenefits(ben.data);
      setExpenses(exp.data);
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
    setExpForm({ category: "travel", expense_date: "2026-12-14", amount: "", merchant: "", description: "" });
    await loadAll();
  };

  const decideExpense = async (id: number, status: "approved" | "reimbursed") => {
    await apiRequest(`/v1/payroll/expenses/${id}/decide`, { method: "POST", body: JSON.stringify({ status }) });
    await loadAll();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <FiDollarSign className="w-6 h-6 text-blue-600" />
            {t.payroll.title}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">{t.payroll.subtitle}</p>
        </div>
        {canManagePayroll && (
          <button onClick={processPayroll} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">
            <FiPlay className="w-4 h-4" /> {t.payroll.processPayroll}
          </button>
        )}
      </div>

      {notice && <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-sm text-emerald-700 dark:text-emerald-300">{notice}</div>}
      {error && <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300">{error}</div>}

      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <button onClick={() => setTab("runs")} className={`px-4 py-2 rounded-xl text-sm font-semibold ${tab === "runs" ? "bg-blue-600 text-white" : "text-slate-600 dark:text-slate-300"}`}>
          {t.payroll.runsTab}
        </button>
        <button onClick={() => setTab("benefits")} className={`px-4 py-2 rounded-xl text-sm font-semibold ${tab === "benefits" ? "bg-blue-600 text-white" : "text-slate-600 dark:text-slate-300"}`}>
          {t.payroll.benefitsTab}
        </button>
        <button onClick={() => setTab("expenses")} className={`px-4 py-2 rounded-xl text-sm font-semibold ${tab === "expenses" ? "bg-blue-600 text-white" : "text-slate-600 dark:text-slate-300"}`}>
          {t.payroll.expensesTab}
        </button>
      </div>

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
          <form onSubmit={submitExpense} className="grid grid-cols-1 md:grid-cols-5 gap-3 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <select value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
              <option value="travel">Travel</option>
              <option value="meals">Meals</option>
              <option value="equipment">Equipment</option>
              <option value="training">Training</option>
              <option value="software">Software</option>
            </select>
            <input required type="number" step="0.01" placeholder="Amount (USD)" value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <input placeholder="Merchant" value={expForm.merchant} onChange={(e) => setExpForm({ ...expForm, merchant: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <input placeholder={t.helpdesk.description} value={expForm.description} onChange={(e) => setExpForm({ ...expForm, description: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold">
              <FiPlus className="w-4 h-4" /> {t.payroll.submitExpense}
            </button>
          </form>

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
    </div>
  );
}
