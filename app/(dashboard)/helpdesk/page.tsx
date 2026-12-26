"use client";

import { useEffect, useState } from "react";
import { FiBookOpen, FiMessageSquare, FiPlus, FiSearch } from "react-icons/fi";
import { apiRequest } from "@/lib/api";
import { useLocale } from "@/components/LocaleProvider";
import { SubSidebarLayout } from "@/components/SubSidebarLayout";
import { Modal } from "@/components/Modal";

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
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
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
    setTicketModalOpen(false);
    await loadTickets();
  };

  return (
    <SubSidebarLayout
      title={t.helpdesk.title}
      subtitle={t.helpdesk.subtitle}
      actions={
        <button
          type="button"
          onClick={() => setTicketModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
        >
          <FiPlus className="w-4 h-4" /> {t.helpdesk.newTicket}
        </button>
      }
      items={[
        { key: "tickets", label: t.helpdesk.tickets, icon: FiMessageSquare, badge: tickets.length },
        { key: "kb", label: t.helpdesk.knowledgeBase, icon: FiBookOpen, badge: articles.length },
      ]}
      activeKey={tab}
      onChange={setTab}
    >
      {notice && <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-sm text-emerald-700 dark:text-emerald-300">{notice}</div>}

      {tab === "tickets" && (
        <div className="space-y-3">
          {tickets.map((tk) => (
            <div key={tk.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-mono text-blue-600">{tk.ticket_number}</span>
                  <h3 className="font-bold text-sm">{tk.subject}</h3>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                  {t.enums[tk.status as keyof typeof t.enums] ?? tk.status}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">{tk.description}</p>
              <p className="text-[11px] text-slate-400">
                {t.enums[tk.category as keyof typeof t.enums] ?? tk.category} · {t.enums[tk.priority as keyof typeof t.enums] ?? tk.priority} · {tk.created_at?.slice(0, 10)}
              </p>
            </div>
          ))}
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
      <Modal open={ticketModalOpen} onClose={() => setTicketModalOpen(false)} title={t.helpdesk.newTicket} maxWidth="md">
        <form onSubmit={submitTicket} className="space-y-3">
          <input required placeholder={t.helpdesk.subject} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <div className="grid grid-cols-2 gap-2">
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
              <option value="general">{t.enums.general}</option>
              <option value="payroll">{t.enums.payroll}</option>
              <option value="leave">{t.enums.leave}</option>
              <option value="benefits">{t.enums.benefits}</option>
              <option value="it">{t.enums.it}</option>
              <option value="policy">{t.enums.policy}</option>
            </select>
            <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
              <option value="low">{t.enums.low}</option>
              <option value="medium">{t.enums.medium}</option>
              <option value="high">{t.enums.high}</option>
              <option value="urgent">{t.enums.urgent}</option>
            </select>
          </div>
          <textarea required rows={4} placeholder={t.helpdesk.description} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setTicketModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm">{t.app.cancel}</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">{t.app.submit}</button>
          </div>
        </form>
      </Modal>
    </SubSidebarLayout>
  );
}
