"use client";

import { useEffect, useState } from "react";
import { FiBox, FiCornerUpLeft, FiPlus, FiTrash2, FiUserCheck } from "react-icons/fi";
import { ApiError, apiRequest } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { useLocale } from "@/components/LocaleProvider";
import { Modal } from "@/components/Modal";

interface AssetRow {
  id: number;
  asset_tag: string;
  name: string;
  category: string;
  serial_number?: string | null;
  status: string;
  assigned_at?: string | null;
  assigned_employee?: { id: number; employee_code: string; full_name: string } | null;
}

export default function AssetsPage() {
  const { hasPermission } = useAuth();
  const { t } = useLocale();
  const canManage = hasPermission("employees.manage");

  const [assets, setAssets] = useState<AssetRow[]>([]);
  const [employees, setEmployees] = useState<{ id: number; employee_code: string; full_name: string }[]>([]);
  const [form, setForm] = useState({ asset_tag: "", name: "", category: "laptop", serial_number: "" });
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [assignMap, setAssignMap] = useState<Record<number, string>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = async () => {
    const [aRes, eRes] = await Promise.all([
      apiRequest<{ data: AssetRow[] }>("/v1/assets"),
      canManage
        ? apiRequest<{ data: { id: number; employee_code: string; full_name: string }[] }>("/v1/employees?per_page=100")
        : Promise.resolve({ data: [] }),
    ]);
    setAssets(aRes.data);
    setEmployees(eRes.data);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadAll().catch(() => {});
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canManage]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await apiRequest<{ message: string }>("/v1/assets", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setNotice(res.message);
      setForm({ asset_tag: "", name: "", category: "laptop", serial_number: "" });
      setCreateModalOpen(false);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    }
  };

  const handleAssign = async (assetId: number) => {
    const empId = assignMap[assetId];
    if (!empId) return;
    setError(null);
    try {
      const res = await apiRequest<{ message: string }>(`/v1/assets/${assetId}/assign`, {
        method: "POST",
        body: JSON.stringify({ employee_id: Number(empId) }),
      });
      setNotice(res.message);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    }
  };

  const handleReturn = async (assetId: number) => {
    setError(null);
    try {
      const res = await apiRequest<{ message: string }>(`/v1/assets/${assetId}/return`, { method: "POST" });
      setNotice(res.message);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    }
  };

  const handleDelete = async (assetId: number) => {
    setError(null);
    try {
      const res = await apiRequest<{ message: string }>(`/v1/assets/${assetId}`, { method: "DELETE" });
      setNotice(res.message);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <FiBox className="w-6 h-6 text-blue-600" />
            {t.phase8.assetsTitle}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">{t.phase8.assetsSubtitle}</p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={() => setCreateModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
          >
            <FiPlus className="w-4 h-4" /> {t.phase8.addAsset}
          </button>
        )}
      </div>

      {notice && <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-sm text-emerald-700 dark:text-emerald-300">{notice}</div>}
      {error && <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300">{error}</div>}

      <Modal open={createModalOpen} onClose={() => setCreateModalOpen(false)} title={t.phase8.addAsset} maxWidth="md">
        <form onSubmit={handleCreate} className="space-y-3">
          <input required placeholder={t.phase8.assetTag} value={form.asset_tag} onChange={(e) => setForm({ ...form, asset_tag: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input required placeholder={t.org.name} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
            <option value="laptop">Laptop</option>
            <option value="monitor">Monitor</option>
            <option value="phone">Phone</option>
            <option value="badge">Access Badge</option>
            <option value="accessory">Accessory</option>
          </select>
          <input placeholder={t.phase8.serialNumber} value={form.serial_number} onChange={(e) => setForm({ ...form, serial_number: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setCreateModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm">{t.app.cancel}</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">{t.app.save}</button>
          </div>
        </form>
      </Modal>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {assets.length === 0 ? (
          <p className="text-sm text-slate-500">{t.app.noData}</p>
        ) : (
          assets.map((a) => (
            <div key={a.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <span className="text-xs font-mono text-blue-600">{a.asset_tag} · {a.category}</span>
                  <h3 className="font-bold text-sm">{a.name}</h3>
                  {a.serial_number && <p className="text-xs text-slate-500 font-mono">S/N: {a.serial_number}</p>}
                </div>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${a.status === "assigned" ? "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300" : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"}`}>
                  {a.status}
                </span>
              </div>

              {a.assigned_employee ? (
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <FiUserCheck className="w-3.5 h-3.5 text-blue-600" />
                    {a.assigned_employee.employee_code} — {a.assigned_employee.full_name}
                  </span>
                  {canManage && (
                    <button type="button" onClick={() => void handleReturn(a.id)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-semibold hover:bg-amber-50 text-amber-700 dark:text-amber-300">
                      <FiCornerUpLeft className="w-3.5 h-3.5" /> {t.phase8.markReturned}
                    </button>
                  )}
                </div>
              ) : (
                canManage && (
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <select
                      value={assignMap[a.id] ?? ""}
                      onChange={(e) => setAssignMap({ ...assignMap, [a.id]: e.target.value })}
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                    >
                      <option value="">{t.phase8.assignTo}</option>
                      {employees.map((e) => (
                        <option key={e.id} value={e.id}>{e.employee_code} — {e.full_name}</option>
                      ))}
                    </select>
                    <button type="button" onClick={() => void handleAssign(a.id)} className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold">
                      {t.app.save}
                    </button>
                    <button type="button" onClick={() => void handleDelete(a.id)} aria-label={t.app.delete} className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40">
                      <FiTrash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
