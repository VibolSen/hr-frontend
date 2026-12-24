"use client";

import { useEffect, useState } from "react";
import { FiClipboard } from "react-icons/fi";
import { apiRequest } from "@/lib/api";
import { useLocale } from "@/components/LocaleProvider";
import { Pagination } from "@/components/Pagination";

interface AuditRow {
  id: number;
  action: string;
  auditable_type: string;
  auditable_id?: number | null;
  old_values?: Record<string, unknown> | null;
  new_values?: Record<string, unknown> | null;
  ip_address?: string | null;
  created_at: string;
  user?: { id: number; name: string; email: string } | null;
}

export default function AuditLogsPage() {
  const { t } = useLocale();
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [summary, setSummary] = useState<{ total: number; today: number }>({ total: 0, today: 0 });
  const [actionFilter, setActionFilter] = useState("");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0 });
  const [selected, setSelected] = useState<AuditRow | null>(null);

  useEffect(() => {
    const params = new URLSearchParams();
    if (actionFilter) params.set("action", actionFilter);
    params.set("page", String(page));
    Promise.all([
      apiRequest<{ data: AuditRow[]; current_page?: number; last_page?: number; total?: number }>(
        `/v1/audit-logs?${params.toString()}`
      ),
      apiRequest<{ total: number; today: number }>("/v1/audit-logs/summary"),
    ])
      .then(([l, s]) => {
        setLogs(l.data);
        setMeta({
          current_page: l.current_page ?? 1,
          last_page: l.last_page ?? 1,
          total: l.total ?? l.data.length,
        });
        setSummary(s);
      })
      .catch(() => {});
  }, [actionFilter, page]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <FiClipboard className="w-6 h-6 text-blue-600" />
          {t.audit.title}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">{t.audit.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500">{t.audit.totalLogs}</p>
          <p className="text-2xl font-bold mt-1">{summary.total}</p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500">{t.audit.todayLogs}</p>
          <p className="text-2xl font-bold mt-1 text-blue-600">{summary.today}</p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center">
          <select
            value={actionFilter}
            onChange={(e) => {
              setPage(1);
              setActionFilter(e.target.value);
            }}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          >
            <option value="">All Actions</option>
            <option value="login">login</option>
            <option value="created">created</option>
            <option value="updated">updated</option>
            <option value="deleted">deleted</option>
            <option value="approved">approved</option>
            <option value="rejected">rejected</option>
            <option value="imported">imported</option>
          </select>
        </div>
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 dark:bg-slate-800/60 text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">{t.audit.timestamp}</th>
              <th className="px-4 py-3">{t.audit.actor}</th>
              <th className="px-4 py-3">{t.audit.action}</th>
              <th className="px-4 py-3">{t.audit.entity}</th>
              <th className="px-4 py-3">{t.audit.details}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {logs.map((row) => (
              <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                <td className="px-4 py-3 text-xs font-mono text-slate-500">{row.created_at?.replace("T", " ").slice(0, 19)}</td>
                <td className="px-4 py-3 font-medium">{row.user?.name ?? "System"}</td>
                <td className="px-4 py-3">
                  <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                    {row.action}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs font-mono">{row.auditable_type} #{row.auditable_id ?? "-"}</td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => setSelected(row)}
                    className="text-xs text-blue-600 dark:text-blue-400 font-semibold hover:underline"
                  >
                    Inspect Diff
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Pagination
        currentPage={meta.current_page}
        lastPage={meta.last_page}
        total={meta.total}
        onPageChange={setPage}
      />

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setSelected(null)}>
          <div className="max-w-2xl w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center">
              <h3 className="font-bold">{selected.auditable_type} — {selected.action}</h3>
              <button onClick={() => setSelected(null)} className="text-sm text-slate-500">{t.app.close}</button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div>
                <p className="font-semibold mb-1 text-red-600">Before</p>
                <pre className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 overflow-x-auto max-h-72">{JSON.stringify(selected.old_values, null, 2)}</pre>
              </div>
              <div>
                <p className="font-semibold mb-1 text-emerald-600">After</p>
                <pre className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 overflow-x-auto max-h-72">{JSON.stringify(selected.new_values, null, 2)}</pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
