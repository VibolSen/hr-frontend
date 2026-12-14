"use client";

import { useEffect, useState } from "react";
import { FiBookOpen, FiHelpCircle, FiPlus, FiSearch } from "react-icons/fi";
import { apiRequest } from "@/lib/api";
import { useLocale } from "@/components/LocaleProvider";

interface TicketRow {
  id: number;
  ticket_number: string;
  category: string;
  priority: string;
  subject: string;
  description: string;
  status: string;
  created_at: string;
  employee?: { full_name: string };
  comments: { id: number; body: string; user?: { name: string } }[];
}

interface KbArticle {
  id: number;
  category: string;
  title_en: string;
  title_km?: string;
  content_en: string;
  content_km?: string;
}

export default function HelpdeskPage() {
  const { t, pickText } = useLocale();
  const [tab, setTab] = useState<"tickets" | "kb">("tickets");
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [articles, setArticles] = useState<KbArticle[]>([]);
  const [kbSearch, setKbSearch] = useState("");
  const [form, setForm] = useState({ category: "general", priority: "medium", subject: "", description: "" });
  const [notice, setNotice] = useState<string | null>(null);

  const loadTickets = async () => {
    const res = await apiRequest<{ data: TicketRow[] }>("/v1/ess/tickets");
    setTickets(res.data);
  };

  const loadKb = async (q = "") => {
    const res = await apiRequest<{ data: KbArticle[] }>(`/v1/ess/knowledge-base?search=${encodeURIComponent(q)}`);
    setArticles(res.data);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadTickets().catch(() => {});
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadKb(kbSearch).catch(() => {});
    }, 0);
    return () => clearTimeout(timer);
  }, [kbSearch]);

  const submitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiRequest<{ message: string }>("/v1/ess/tickets", {
      method: "POST",
      body: JSON.stringify(form),
    });
    setNotice(res.message);
    setForm({ category: "general", priority: "medium", subject: "", description: "" });
    await loadTickets();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <FiHelpCircle className="w-6 h-6 text-blue-600" />
          {t.helpdesk.title}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">{t.helpdesk.subtitle}</p>
      </div>

      {notice && <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-sm text-emerald-700 dark:text-emerald-300">{notice}</div>}

      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <button onClick={() => setTab("tickets")} className={`px-4 py-2 rounded-xl text-sm font-semibold ${tab === "tickets" ? "bg-blue-600 text-white" : "text-slate-600 dark:text-slate-300"}`}>
          {t.helpdesk.tickets}
        </button>
        <button onClick={() => setTab("kb")} className={`px-4 py-2 rounded-xl text-sm font-semibold ${tab === "kb" ? "bg-blue-600 text-white" : "text-slate-600 dark:text-slate-300"}`}>
          {t.helpdesk.knowledgeBase}
        </button>
      </div>

      {tab === "tickets" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={submitTicket} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3 h-fit">
            <h2 className="font-bold text-sm flex items-center gap-1.5"><FiPlus className="w-4 h-4 text-blue-600" /> {t.helpdesk.newTicket}</h2>
            <input required placeholder={t.helpdesk.subject} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <div className="grid grid-cols-2 gap-2">
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                <option value="general">General</option>
                <option value="payroll">Payroll</option>
                <option value="leave">Leave</option>
                <option value="benefits">Benefits</option>
                <option value="it">IT</option>
                <option value="policy">Policy</option>
              </select>
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <textarea required rows={4} placeholder={t.helpdesk.description} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold">{t.app.submit}</button>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {tickets.map((tk) => (
              <div key={tk.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-mono text-blue-600">{tk.ticket_number}</span>
                    <h3 className="font-bold text-sm">{tk.subject}</h3>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                    {tk.status}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{tk.description}</p>
                <p className="text-[11px] text-slate-400">
                  {tk.category} · {tk.priority} · {tk.created_at?.slice(0, 10)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "kb" && (
        <div className="space-y-4">
          <div className="relative max-w-md">
            <FiSearch className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
            <input
              value={kbSearch}
              onChange={(e) => setKbSearch(e.target.value)}
              placeholder={t.helpdesk.searchKb}
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {articles.map((art) => (
              <div key={art.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center gap-2 text-blue-600 text-xs font-semibold uppercase">
                  <FiBookOpen className="w-4 h-4" /> {art.category}
                </div>
                <h3 className="font-bold">{pickText(art.title_en, art.title_km)}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">{pickText(art.content_en, art.content_km)}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
