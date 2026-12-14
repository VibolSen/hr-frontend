"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FiDownload, FiPlus, FiSearch, FiUpload, FiUsers } from "react-icons/fi";
import { API_BASE_URL, ApiError, apiRequest, getAuthToken } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { useLocale } from "@/components/LocaleProvider";

interface EmployeeRow {
  id: number;
  employee_code: string;
  full_name: string;
  khmer_name?: string | null;
  email: string;
  job_title: string;
  grade?: string | null;
  employment_status: string;
  department?: { id: number; name: string } | null;
  location?: { id: number; name: string } | null;
}

interface CustomField {
  id: number;
  field_key: string;
  label_en: string;
  label_km?: string | null;
  field_type: string;
}

export default function EmployeesPage() {
  const { hasPermission } = useAuth();
  const { t, pickText } = useLocale();
  const canManage = hasPermission("employees.manage");

  const [tab, setTab] = useState<"list" | "custom_fields" | "import">("list");
  const [employees, setEmployees] = useState<EmployeeRow[]>([]);
  const [search, setSearch] = useState("");
  const [departments, setDepartments] = useState<{ id: number; name: string }[]>([]);
  const [locations, setLocations] = useState<{ id: number; name: string }[]>([]);
  const [customFields, setCustomFields] = useState<CustomField[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    employee_code: "",
    first_name: "",
    last_name: "",
    khmer_name: "",
    email: "",
    phone: "",
    job_title: "",
    grade: "G5",
    hire_date: "2026-12-14",
    department_id: "",
    location_id: "",
  });

  const [cfForm, setCfForm] = useState({ field_key: "", label_en: "", label_km: "", field_type: "text" });
  const [csvText, setCsvText] = useState(
    "employee_code,first_name,last_name,email,job_title,hire_date,department_code,location_code\nEMP-010,Nita,Pich,nita@hrm.local,HR Specialist,2026-12-01,HR,KH-PP"
  );
  const [importResult, setImportResult] = useState<string | null>(null);

  const loadData = async () => {
    const [empRes, dRes, lRes, cfRes] = await Promise.all([
      apiRequest<{ data: EmployeeRow[] }>(`/v1/employees?search=${encodeURIComponent(search)}`),
      apiRequest<{ data: { id: number; name: string }[] }>("/v1/organization/departments"),
      apiRequest<{ data: { id: number; name: string }[] }>("/v1/organization/locations"),
      apiRequest<{ data: CustomField[] }>("/v1/custom-fields"),
    ]);
    setEmployees(empRes.data);
    setDepartments(dRes.data);
    setLocations(lRes.data);
    setCustomFields(cfRes.data);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData().catch((err) => {
        setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
      });
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await apiRequest<{ message: string }>("/v1/employees", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          department_id: form.department_id ? Number(form.department_id) : null,
          location_id: form.location_id ? Number(form.location_id) : null,
        }),
      });
      setNotice(res.message);
      setShowCreate(false);
      setForm({
        employee_code: "",
        first_name: "",
        last_name: "",
        khmer_name: "",
        email: "",
        phone: "",
        job_title: "",
        grade: "G5",
        hire_date: "2026-12-14",
        department_id: "",
        location_id: "",
      });
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to create employee");
    }
  };

  const handleCreateCustomField = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest("/v1/custom-fields", {
      method: "POST",
      body: JSON.stringify(cfForm),
    });
    setCfForm({ field_key: "", label_en: "", label_km: "", field_type: "text" });
    await loadData();
  };

  const parseCsvRows = () => {
    const lines = csvText.trim().split(/\r?\n/);
    if (lines.length < 2) return [];
    const headers = lines[0].split(",").map((h) => h.trim());
    return lines.slice(1).map((line) => {
      const cols = line.split(",").map((c) => c.trim());
      const obj: Record<string, string> = {};
      headers.forEach((h, i) => {
        if (cols[i] !== undefined && cols[i] !== "") obj[h] = cols[i];
      });
      return obj;
    });
  };

  const runImport = async (dryRun: boolean) => {
    setError(null);
    setImportResult(null);
    try {
      const rows = parseCsvRows();
      const res = await apiRequest<Record<string, unknown>>("/v1/employees/import", {
        method: "POST",
        body: JSON.stringify({ dry_run: dryRun, rows }),
      });
      setImportResult(JSON.stringify(res, null, 2));
      if (!dryRun) await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Import failed");
    }
  };

  const handleExport = async () => {
    setError(null);
    try {
      const token = getAuthToken();
      const res = await fetch(`${API_BASE_URL}/v1/employees/export`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        throw new Error(`Export failed (${res.status})`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "employees_export.csv";
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.app.errorGeneric);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <FiUsers className="w-6 h-6 text-blue-600" />
            {t.employees.title}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">{t.employees.subtitle}</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <FiDownload className="w-4 h-4" />
            {t.app.exportCsv}
          </button>
          {canManage && (
            <button
              onClick={() => setShowCreate((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
            >
              <FiPlus className="w-4 h-4" />
              {t.employees.addEmployee}
            </button>
          )}
        </div>
      </div>

      {notice && <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-sm text-emerald-700 dark:text-emerald-300">{notice}</div>}
      {error && <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300">{error}</div>}

      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <button onClick={() => setTab("list")} className={`px-4 py-2 rounded-xl text-sm font-semibold ${tab === "list" ? "bg-blue-600 text-white" : "text-slate-600 dark:text-slate-300"}`}>
          {t.employees.title}
        </button>
        <button onClick={() => setTab("custom_fields")} className={`px-4 py-2 rounded-xl text-sm font-semibold ${tab === "custom_fields" ? "bg-blue-600 text-white" : "text-slate-600 dark:text-slate-300"}`}>
          {t.employees.customFields}
        </button>
        {canManage && (
          <button onClick={() => setTab("import")} className={`px-4 py-2 rounded-xl text-sm font-semibold ${tab === "import" ? "bg-blue-600 text-white" : "text-slate-600 dark:text-slate-300"}`}>
            {t.app.importCsv}
          </button>
        )}
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-3">
          <input required placeholder={t.employees.employeeCode} value={form.employee_code} onChange={(e) => setForm({ ...form, employee_code: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input required placeholder={t.employees.firstName} value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input required placeholder={t.employees.lastName} value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input placeholder={t.employees.khmerName} value={form.khmer_name} onChange={(e) => setForm({ ...form, khmer_name: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input required type="email" placeholder={t.auth.email} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input required placeholder={t.employees.jobTitle} value={form.job_title} onChange={(e) => setForm({ ...form, job_title: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input required type="date" value={form.hire_date} onChange={(e) => setForm({ ...form, hire_date: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <select value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
            <option value="">{t.employees.department}</option>
            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <select value={form.location_id} onChange={(e) => setForm({ ...form, location_id: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
            <option value="">{t.employees.location}</option>
            {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
          <div className="md:col-span-3 flex justify-end gap-2">
            <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm">
              {t.app.cancel}
            </button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold">
              {t.app.save}
            </button>
          </div>
        </form>
      )}

      {tab === "list" && (
        <div className="space-y-4">
          <div className="relative max-w-md">
            <FiSearch className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.app.search}
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            />
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-left text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">{t.employees.employeeCode}</th>
                  <th className="px-4 py-3">{t.org.name}</th>
                  <th className="px-4 py-3">{t.employees.jobTitle}</th>
                  <th className="px-4 py-3">{t.employees.department}</th>
                  <th className="px-4 py-3">{t.employees.location}</th>
                  <th className="px-4 py-3">{t.app.status}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {employees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono text-xs">{emp.employee_code}</td>
                    <td className="px-4 py-3">
                      <Link href={`/employees/${emp.id}`} className="font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                        {emp.full_name}
                      </Link>
                      {emp.khmer_name && <p className="text-xs text-slate-500">{emp.khmer_name}</p>}
                    </td>
                    <td className="px-4 py-3">{emp.job_title}</td>
                    <td className="px-4 py-3 text-slate-500">{emp.department?.name ?? "—"}</td>
                    <td className="px-4 py-3 text-slate-500">{emp.location?.name ?? "—"}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                        {emp.employment_status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "custom_fields" && (
        <div className="space-y-4">
          {canManage && (
            <form onSubmit={handleCreateCustomField} className="grid grid-cols-1 md:grid-cols-5 gap-3 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <input required placeholder="field_key" value={cfForm.field_key} onChange={(e) => setCfForm({ ...cfForm, field_key: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
              <input required placeholder="Label (EN)" value={cfForm.label_en} onChange={(e) => setCfForm({ ...cfForm, label_en: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
              <input placeholder="Label (ខ្មែរ)" value={cfForm.label_km} onChange={(e) => setCfForm({ ...cfForm, label_km: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
              <select value={cfForm.field_type} onChange={(e) => setCfForm({ ...cfForm, field_type: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                <option value="text">Text</option>
                <option value="number">Number</option>
                <option value="date">Date</option>
                <option value="select">Select</option>
                <option value="boolean">Boolean</option>
              </select>
              <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold">{t.app.create}</button>
            </form>
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {customFields.map((cf) => (
              <div key={cf.id} className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <p className="font-bold text-sm">{pickText(cf.label_en, cf.label_km)}</p>
                <p className="text-xs font-mono text-slate-500 mt-1">{cf.field_key} ({cf.field_type})</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "import" && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <h2 className="font-bold flex items-center gap-2"><FiUpload className="w-5 h-5 text-blue-600" /> {t.employees.bulkImportTitle}</h2>
          <p className="text-xs text-slate-500">{t.employees.bulkImportHint}</p>
          <textarea
            rows={6}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs"
          />
          <div className="flex gap-2">
            <button onClick={() => runImport(true)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold">
              {t.employees.validateRows}
            </button>
            <button onClick={() => runImport(false)} className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold">
              {t.employees.runImport}
            </button>
          </div>
          {importResult && (
            <pre className="p-4 rounded-xl bg-slate-950 text-emerald-300 text-xs overflow-x-auto">{importResult}</pre>
          )}
        </div>
      )}
    </div>
  );
}
