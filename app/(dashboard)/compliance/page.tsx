"use client";

import { useEffect, useState } from "react";
import { FiCheckSquare, FiShield } from "react-icons/fi";
import { apiRequest } from "@/lib/api";
import { useLocale } from "@/components/LocaleProvider";

interface ComplianceData {
  security_posture: {
    score: number;
    mfa_adoption_percent: number;
    active_consents: number;
    audit_events: number;
    gdpr_ready: boolean;
  };
  retention_policies: { id: number; entity_type: string; retention_days: number; auto_anonymize: boolean }[];
  consents: { id: number; purpose: string; granted: boolean }[];
  reminders: { id: number; title_en: string; title_km?: string; jurisdiction: string; due_date: string; status: string }[];
}

interface WorkflowRow {
  id: number;
  name_en: string;
  name_km?: string;
  module: string;
  steps: { level: number; role_slug: string; escalate_after_hours: number }[];
}

export default function CompliancePage() {
  const { t, pickText } = useLocale();
  const [data, setData] = useState<ComplianceData | null>(null);
  const [workflows, setWorkflows] = useState<WorkflowRow[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = async () => {
    try {
      const [c, w] = await Promise.all([
        apiRequest<ComplianceData>("/v1/compliance/overview"),
        apiRequest<{ data: WorkflowRow[] }>("/v1/workflows"),
      ]);
      setData(c);
      setWorkflows(w.data);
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

  const toggleConsent = async (purpose: string, granted: boolean) => {
    const res = await apiRequest<{ message: string }>("/v1/compliance/consents", {
      method: "POST",
      body: JSON.stringify({ purpose, granted }),
    });
    setNotice(res.message);
    await load();
  };

  if (loadError) return <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300">{loadError}</div>;
  if (!data) return <p className="text-sm text-slate-500">{t.app.loading}</p>;

  const purposes = ["personal_data", "payroll_processing", "analytics", "marketing"] as const;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <FiCheckSquare className="w-6 h-6 text-blue-600" />
          {t.compliance.title}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">{t.compliance.subtitle}</p>
      </div>

      {notice && <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-sm text-emerald-700 dark:text-emerald-300">{notice}</div>}

      <div className="p-6 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex flex-wrap justify-between items-center gap-4">
        <div className="flex items-center gap-3">
          <FiShield className="w-9 h-9" />
          <div>
            <p className="text-xs uppercase opacity-80">{t.compliance.postureScore}</p>
            <p className="text-3xl font-bold">{data.security_posture.score} / 100</p>
          </div>
        </div>
        <div className="text-xs space-y-1 opacity-90">
          <p>MFA Adoption: {data.security_posture.mfa_adoption_percent}%</p>
          <p>Audit Events Recorded: {data.security_posture.audit_events}</p>
          <p>GDPR Retention Rules: {data.security_posture.gdpr_ready ? "Active" : "Missing"}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <h2 className="font-bold text-sm">{t.compliance.consents}</h2>
          {purposes.map((purpose) => {
            const current = data.consents.find((c) => c.purpose === purpose)?.granted ?? false;
            return (
              <div key={purpose} className="flex justify-between items-center p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-sm">
                <span className="font-mono text-xs">{purpose}</span>
                <button
                  onClick={() => toggleConsent(purpose, !current)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                    current ? "bg-emerald-600 text-white" : "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200"
                  }`}
                >
                  {current ? "Granted" : "Grant"}
                </button>
              </div>
            );
          })}
        </div>

        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <h2 className="font-bold text-sm">{t.compliance.reminders}</h2>
          {data.reminders.map((r) => (
            <div key={r.id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 space-y-1">
              <div className="flex justify-between">
                <p className="font-semibold text-sm">{pickText(r.title_en, r.title_km)}</p>
                <span className="text-xs font-mono text-blue-600">{r.due_date?.slice(0, 10)}</span>
              </div>
              <p className="text-xs text-slate-500">{r.jurisdiction}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
        <h2 className="font-bold text-sm">{t.compliance.workflows}</h2>
        {workflows.map((wf) => (
          <div key={wf.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800">
            <p className="font-bold text-sm">{pickText(wf.name_en, wf.name_km)} ({wf.module})</p>
            <p className="text-xs text-slate-500 mt-1">
              {wf.steps.map((s) => `L${s.level}: ${s.role_slug} (${s.escalate_after_hours}h)`).join(" → ")}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
