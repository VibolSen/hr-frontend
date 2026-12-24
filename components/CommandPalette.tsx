"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FiFileText, FiHelpCircle, FiSearch, FiUsers, FiX } from "react-icons/fi";
import { apiRequest } from "@/lib/api";
import { useLocale } from "@/components/LocaleProvider";

interface SearchResult {
  employees: { id: number; employee_code: string; full_name: string; job_title: string }[];
  documents: { id: number; title_en: string; title_km?: string; category: string }[];
  tickets: { id: number; ticket_number: string; subject: string; status: string }[];
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  navItems: { href: string; label: string }[];
}

export function CommandPalette({ open, onClose, navItems }: CommandPaletteProps) {
  const router = useRouter();
  const { t, pickText } = useLocale();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult>({ employees: [], documents: [], tickets: [] });

  useEffect(() => {
    if (!open || query.trim().length < 2) {
      return;
    }
    const timer = setTimeout(() => {
      apiRequest<SearchResult>(`/v1/search?q=${encodeURIComponent(query.trim())}`)
        .then((res) => setResults(res))
        .catch(() => {});
    }, 180);
    return () => clearTimeout(timer);
  }, [open, query]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const matchedPages = q
    ? navItems.filter((n) => n.label.toLowerCase().includes(q) || n.href.toLowerCase().includes(q))
    : navItems.slice(0, 6);

  const navigate = (href: string) => {
    onClose();
    setQuery("");
    router.push(href);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-start justify-center pt-20 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <FiSearch className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.phase8.quickSearchPlaceholder}
            className="flex-1 bg-transparent text-sm focus:outline-none"
          />
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
            <FiX className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-3 space-y-4">
          {matchedPages.length > 0 && (
            <div className="space-y-1">
              <p className="px-2 text-[11px] font-bold uppercase text-slate-400">Pages</p>
              {matchedPages.map((p) => (
                <button
                  key={p.href}
                  type="button"
                  onClick={() => navigate(p.href)}
                  className="w-full text-left px-3 py-2 rounded-xl text-sm hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center justify-between"
                >
                  <span className="font-medium">{p.label}</span>
                  <span className="text-xs font-mono text-slate-400">{p.href}</span>
                </button>
              ))}
            </div>
          )}

          {q.length >= 2 && results.employees.length > 0 && (
            <div className="space-y-1">
              <p className="px-2 text-[11px] font-bold uppercase text-slate-400 flex items-center gap-1">
                <FiUsers className="w-3 h-3" /> {t.nav.employees}
              </p>
              {results.employees.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => navigate(`/employees/${e.id}`)}
                  className="w-full text-left px-3 py-2 rounded-xl text-sm hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center justify-between"
                >
                  <span className="font-medium">{e.full_name}</span>
                  <span className="text-xs text-slate-500">{e.employee_code} · {e.job_title}</span>
                </button>
              ))}
            </div>
          )}

          {q.length >= 2 && results.documents.length > 0 && (
            <div className="space-y-1">
              <p className="px-2 text-[11px] font-bold uppercase text-slate-400 flex items-center gap-1">
                <FiFileText className="w-3 h-3" /> {t.nav.documents}
              </p>
              {results.documents.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => navigate("/documents")}
                  className="w-full text-left px-3 py-2 rounded-xl text-sm hover:bg-blue-50 dark:hover:bg-slate-800"
                >
                  {pickText(d.title_en, d.title_km)}
                </button>
              ))}
            </div>
          )}

          {q.length >= 2 && results.tickets.length > 0 && (
            <div className="space-y-1">
              <p className="px-2 text-[11px] font-bold uppercase text-slate-400 flex items-center gap-1">
                <FiHelpCircle className="w-3 h-3" /> {t.nav.helpdesk}
              </p>
              {results.tickets.map((tk) => (
                <button
                  key={tk.id}
                  type="button"
                  onClick={() => navigate("/helpdesk")}
                  className="w-full text-left px-3 py-2 rounded-xl text-sm hover:bg-blue-50 dark:hover:bg-slate-800 flex justify-between"
                >
                  <span>{tk.subject}</span>
                  <span className="text-xs font-mono text-slate-400">{tk.ticket_number}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
