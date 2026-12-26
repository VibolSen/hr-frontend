"use client";

import { useEffect, useState } from "react";
import { FiPlus, FiTrash2, FiUsers } from "react-icons/fi";
import { ApiError, apiRequest } from "@/lib/api";
import { useLocale } from "@/components/LocaleProvider";
import { Modal } from "@/components/Modal";

interface DependentRow {
  id: number;
  full_name: string;
  relationship: string;
  date_of_birth?: string | null;
  national_id?: string | null;
  phone?: string | null;
  is_tax_dependent: boolean;
  is_insurance_beneficiary: boolean;
}

export function DependentsPanel({ employeeId }: { employeeId: number }) {
  const { t } = useLocale();
  const [dependents, setDependents] = useState<DependentRow[]>([]);
  const [form, setForm] = useState({
    full_name: "",
    relationship: "child",
    date_of_birth: "",
    phone: "",
    is_tax_dependent: true,
    is_insurance_beneficiary: true,
  });
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const load = async () => {
    const res = await apiRequest<{ data: DependentRow[] }>(`/v1/employees/${employeeId}/dependents`);
    setDependents(res.data);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      load().catch(() => {});
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [employeeId]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await apiRequest<{ message: string }>(`/v1/employees/${employeeId}/dependents`, {
        method: "POST",
        body: JSON.stringify({
          ...form,
          date_of_birth: form.date_of_birth || null,
        }),
      });
      setNotice(res.message);
      setForm({
        full_name: "",
        relationship: "child",
        date_of_birth: "",
        phone: "",
        is_tax_dependent: true,
        is_insurance_beneficiary: true,
      });
      setModalOpen(false);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    }
  };

  const handleDelete = async (id: number) => {
    setError(null);
    try {
      const res = await apiRequest<{ message: string }>(
        `/v1/employees/${employeeId}/dependents/${id}`,
        { method: "DELETE" }
      );
      setNotice(res.message);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    }
  };

  const relLabel = (r: string) => {
    if (r === "spouse") return t.phase6.spouse;
    if (r === "child") return t.phase6.child;
    if (r === "parent") return t.phase6.parent;
    return t.phase6.other;
  };

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-bold text-base">
          <FiUsers className="w-5 h-5 text-blue-600" />
          <h2>{t.phase6.dependents}</h2>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
        >
          <FiPlus className="w-4 h-4" />
          {t.phase6.addDependent}
        </button>
      </div>

      {notice && (
        <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-xs text-emerald-700 dark:text-emerald-300">
          {notice}
        </div>
      )}
      {error && (
        <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={t.phase6.addDependent} maxWidth="md">
        <form onSubmit={handleAdd} className="space-y-3">
          <input
            required
            placeholder={t.auth.fullName}
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
          <select
            value={form.relationship}
            onChange={(e) => setForm({ ...form, relationship: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          >
            <option value="spouse">{t.phase6.spouse}</option>
            <option value="child">{t.phase6.child}</option>
            <option value="parent">{t.phase6.parent}</option>
            <option value="other">{t.phase6.other}</option>
          </select>
          <input
            type="date"
            value={form.date_of_birth}
            onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
          <div className="flex flex-col gap-2 text-xs">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.is_tax_dependent}
                onChange={(e) => setForm({ ...form, is_tax_dependent: e.target.checked })}
              />
              {t.phase6.taxDependent}
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.is_insurance_beneficiary}
                onChange={(e) => setForm({ ...form, is_insurance_beneficiary: e.target.checked })}
              />
              {t.phase6.insuranceBeneficiary}
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm">{t.app.cancel}</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">{t.phase6.addDependent}</button>
          </div>
        </form>
      </Modal>

      {dependents.length === 0 ? (
        <p className="text-sm text-slate-500">{t.app.noData}</p>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {dependents.map((d) => (
            <div key={d.id} className="py-3 flex items-center justify-between gap-4">
              <div>
                <p className="font-semibold text-sm">
                  {d.full_name}{" "}
                  <span className="text-xs font-normal text-slate-500">
                    ({relLabel(d.relationship)})
                  </span>
                </p>
                <div className="flex flex-wrap gap-2 mt-1 text-[11px]">
                  {d.date_of_birth && (
                    <span className="font-mono text-slate-500">{d.date_of_birth.slice(0, 10)}</span>
                  )}
                  {d.is_tax_dependent && (
                    <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 font-semibold">
                      {t.phase6.taxDependent}
                    </span>
                  )}
                  {d.is_insurance_beneficiary && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 font-semibold">
                      {t.phase6.insuranceBeneficiary}
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleDelete(d.id)}
                aria-label={t.app.delete}
                className="p-2 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
              >
                <FiTrash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
