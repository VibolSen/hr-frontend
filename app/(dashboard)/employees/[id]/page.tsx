"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { FiArrowLeft, FiFileText, FiPlus, FiUpload } from "react-icons/fi";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { useLocale } from "@/components/LocaleProvider";
import { DependentsPanel } from "@/components/DependentsPanel";

interface EmployeeDetail {
  id: number;
  employee_code: string;
  full_name: string;
  khmer_name?: string | null;
  email: string;
  phone?: string | null;
  job_title: string;
  grade?: string | null;
  employment_type: string;
  employment_status: string;
  hire_date: string;
  address?: string | null;
  department?: { name: string } | null;
  location?: { name: string } | null;
  manager?: { id: number; full_name: string; job_title: string } | null;
  contacts: { id: number; name: string; relationship: string; phone: string }[];
  documents: { id: number; title: string; document_type: string; file_path: string; created_at: string }[];
  employment_histories: { id: number; change_type: string; job_title: string; grade?: string; effective_date: string; notes?: string }[];
  custom_field_values: { id: number; value: string; definition: { label_en: string; label_km?: string; field_key: string } }[];
}

export default function EmployeeDetailPage() {
  const params = useParams<{ id: string }>();
  const { hasPermission } = useAuth();
  const { t, pickText } = useLocale();
  const canManage = hasPermission("employees.manage");

  const [emp, setEmp] = useState<EmployeeDetail | null>(null);
  const [tab, setTab] = useState<"overview" | "history" | "contacts" | "documents">("overview");
  const [contactForm, setContactForm] = useState({ name: "", relationship: "", phone: "" });
  const [historyForm, setHistoryForm] = useState({ change_type: "promotion", job_title: "", grade: "", effective_date: "2026-12-14", notes: "" });
  const [docTitle, setDocTitle] = useState("");
  const [docType, setDocType] = useState("contract");
  const [docFile, setDocFile] = useState<File | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await apiRequest<{ data: EmployeeDetail }>(`/v1/employees/${params.id}`);
      setEmp(res.data);
      setLoadError(null);
    } catch {
      setLoadError(t.app.errorGeneric);
    }
  };

  useEffect(() => {
    if (!params.id) return;
    const timer = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  const addContact = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest(`/v1/employees/${params.id}/contacts`, {
      method: "POST",
      body: JSON.stringify(contactForm),
    });
    setContactForm({ name: "", relationship: "", phone: "" });
    await load();
  };

  const addHistory = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest(`/v1/employees/${params.id}/histories`, {
      method: "POST",
      body: JSON.stringify(historyForm),
    });
    setHistoryForm({ change_type: "promotion", job_title: "", grade: "", effective_date: "2026-12-14", notes: "" });
    await load();
  };

  const uploadDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docFile) return;
    const fd = new FormData();
    fd.append("title", docTitle);
    fd.append("document_type", docType);
    fd.append("file", docFile);
    await apiRequest(`/v1/employees/${params.id}/documents`, {
      method: "POST",
      body: fd,
    });
    setDocTitle("");
    setDocFile(null);
    await load();
  };

  if (loadError) return <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300">{loadError}</div>;
  if (!emp) {
    return <p className="text-sm text-slate-500">{t.app.loading}</p>;
  }

  return (
    <div className="space-y-6">
      <Link href="/employees" className="inline-flex items-center gap-1.5 text-sm text-blue-600 hover:underline">
        <FiArrowLeft className="w-4 h-4" /> {t.employees.title}
      </Link>

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-mono text-blue-600">{emp.employee_code}</span>
          <h1 className="text-2xl font-bold">{emp.full_name}</h1>
          {emp.khmer_name && <p className="text-sm text-slate-500">{emp.khmer_name}</p>}
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            {emp.job_title} · {emp.department?.name ?? "—"} · {emp.location?.name ?? "—"}
          </p>
        </div>
        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
          {emp.employment_status}
        </span>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        {(["overview", "history", "contacts", "documents"] as const).map((k) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold ${tab === k ? "bg-blue-600 text-white" : "text-slate-600 dark:text-slate-300"}`}
          >
            {k === "overview" ? t.employees.overview : k === "history" ? t.employees.history : k === "contacts" ? t.employees.contacts : t.employees.documents}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 text-sm">
            <p><span className="text-slate-500">{t.auth.email}:</span> {emp.email}</p>
            <p><span className="text-slate-500">{t.dashboard.phone}:</span> {emp.phone ?? "—"}</p>
            <p><span className="text-slate-500">{t.employees.grade}:</span> {emp.grade ?? "—"}</p>
            <p><span className="text-slate-500">{t.employees.hireDate}:</span> {emp.hire_date?.slice(0, 10)}</p>
            <p><span className="text-slate-500">{t.dashboard.address}:</span> {emp.address ?? "—"}</p>
          </div>
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 text-sm">
            <h3 className="font-bold mb-2">{t.employees.customFields}</h3>
            {emp.custom_field_values.length === 0 ? (
              <p className="text-slate-500 text-xs">{t.app.noData}</p>
            ) : (
              emp.custom_field_values.map((cfv) => (
                <p key={cfv.id}>
                  <span className="text-slate-500">{pickText(cfv.definition.label_en, cfv.definition.label_km)}:</span>{" "}
                  <span className="font-medium">{cfv.value}</span>
                </p>
              ))
            )}
          </div>
        </div>
      )}

      {tab === "history" && (
        <div className="space-y-4">
          {canManage && (
            <form onSubmit={addHistory} className="grid grid-cols-1 md:grid-cols-5 gap-3 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <select value={historyForm.change_type} onChange={(e) => setHistoryForm({ ...historyForm, change_type: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                <option value="promotion">Promotion</option>
                <option value="transfer">Transfer</option>
                <option value="grade_change">Grade Change</option>
              </select>
              <input required placeholder={t.employees.jobTitle} value={historyForm.job_title} onChange={(e) => setHistoryForm({ ...historyForm, job_title: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
              <input placeholder={t.employees.grade} value={historyForm.grade} onChange={(e) => setHistoryForm({ ...historyForm, grade: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
              <input required type="date" value={historyForm.effective_date} onChange={(e) => setHistoryForm({ ...historyForm, effective_date: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
              <button type="submit" className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold">
                <FiPlus className="w-4 h-4" /> {t.app.save}
              </button>
            </form>
          )}
          <div className="space-y-2">
            {emp.employment_histories.map((h) => (
              <div key={h.id} className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex justify-between items-center">
                <div>
                  <span className="text-xs uppercase font-bold text-blue-600">{h.change_type}</span>
                  <p className="font-semibold text-sm">{h.job_title} {h.grade ? `(${h.grade})` : ""}</p>
                  {h.notes && <p className="text-xs text-slate-500">{h.notes}</p>}
                </div>
                <span className="text-xs font-mono text-slate-500">{h.effective_date?.slice(0, 10)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "contacts" && (
        <div className="space-y-4">
          {canManage && (
            <form onSubmit={addContact} className="grid grid-cols-1 md:grid-cols-4 gap-3 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <input required placeholder={t.org.name} value={contactForm.name} onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
              <input required placeholder="Relationship" value={contactForm.relationship} onChange={(e) => setContactForm({ ...contactForm, relationship: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
              <input required placeholder={t.dashboard.phone} value={contactForm.phone} onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
              <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold">{t.employees.addContact}</button>
            </form>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {emp.contacts.map((c) => (
              <div key={c.id} className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <p className="font-bold text-sm">{c.name}</p>
                <p className="text-xs text-slate-500">{c.relationship} · {c.phone}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "documents" && (
        <div className="space-y-4">
          {canManage && (
            <form onSubmit={uploadDoc} className="grid grid-cols-1 md:grid-cols-4 gap-3 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <input required placeholder="Document Title" value={docTitle} onChange={(e) => setDocTitle(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
              <select value={docType} onChange={(e) => setDocType(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                <option value="contract">Contract</option>
                <option value="national_id">National ID</option>
                <option value="passport">Passport</option>
                <option value="certificate">Certificate</option>
              </select>
              <input required type="file" onChange={(e) => setDocFile(e.target.files?.[0] ?? null)} className="text-xs py-1.5" />
              <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold">
                <FiUpload className="w-4 h-4" /> {t.employees.uploadDoc}
              </button>
            </form>
          )}
          <div className="space-y-2">
            {emp.documents.map((d) => (
              <div key={d.id} className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <FiFileText className="w-4 h-4 text-blue-600" />
                  <div>
                    <p className="font-semibold text-sm">{d.title}</p>
                    <p className="text-xs text-slate-500">{d.document_type} · {d.file_path}</p>
                  </div>
                </div>
                <span className="text-xs text-slate-400">{d.created_at?.slice(0, 10)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <DependentsPanel employeeId={emp.id} />
    </div>
  );
}
