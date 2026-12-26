"use client";

import { useEffect, useState } from "react";
import { FiCheckCircle, FiCopy, FiEdit3, FiFolder, FiUpload } from "react-icons/fi";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { useLocale } from "@/components/LocaleProvider";
import { SubSidebarLayout } from "@/components/SubSidebarLayout";
import { Modal } from "@/components/Modal";

interface DocRow {
  id: number;
  title_en: string;
  title_km?: string;
  category: string;
  current_version: number;
  expiry_date?: string;
  requires_signature: boolean;
}

interface TemplateRow {
  id: number;
  code: string;
  title_en: string;
  title_km?: string;
  category: string;
  body_en: string;
  body_km?: string;
}

interface SigRow {
  id: number;
  status: string;
  signer_name?: string;
  signed_at?: string;
  document?: { title_en: string; title_km?: string };
  employee?: { full_name: string };
}

export default function DocumentsPage() {
  const { user, hasPermission } = useAuth();
  const { t, pickText } = useLocale();
  const canManage = hasPermission("employees.manage");

  const [tab, setTab] = useState<"repo" | "templates" | "signatures">("repo");
  const [docs, setDocs] = useState<DocRow[]>([]);
  const [templates, setTemplates] = useState<TemplateRow[]>([]);
  const [sigs, setSigs] = useState<SigRow[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const [docForm, setDocForm] = useState({ title_en: "", title_km: "", category: "policy", expiry_date: "" });
  const [file, setFile] = useState<File | null>(null);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);

  const loadAll = async () => {
    const [d, tp, sg] = await Promise.all([
      apiRequest<{ data: DocRow[] }>("/v1/documents"),
      apiRequest<{ data: TemplateRow[] }>("/v1/documents/templates"),
      apiRequest<{ data: SigRow[] }>("/v1/documents/signatures"),
    ]);
    setDocs(d.data);
    setTemplates(tp.data);
    setSigs(sg.data);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadAll().catch(() => {});
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const uploadDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append("title_en", docForm.title_en);
    if (docForm.title_km) fd.append("title_km", docForm.title_km);
    fd.append("category", docForm.category);
    if (docForm.expiry_date) fd.append("expiry_date", docForm.expiry_date);
    if (file) fd.append("file", file);

    const res = await apiRequest<{ message: string }>("/v1/documents", { method: "POST", body: fd });
    setNotice(res.message);
    setDocForm({ title_en: "", title_km: "", category: "policy", expiry_date: "" });
    setFile(null);
    setUploadModalOpen(false);
    await loadAll();
  };

  const signDocument = async (id: number) => {
    const signer = user?.name ?? "Employee";
    const res = await apiRequest<{ message: string }>(`/v1/documents/signatures/${id}/sign`, {
      method: "POST",
      body: JSON.stringify({ signer_name: signer, signature_data: `${signer} — Electronic Signature` }),
    });
    setNotice(res.message);
    await loadAll();
  };

  return (
    <SubSidebarLayout
      title={t.documents.title}
      subtitle={t.documents.subtitle}
      items={[
        { key: "repo", label: t.documents.repoTab, icon: FiFolder, badge: docs.length },
        { key: "templates", label: t.documents.templatesTab, icon: FiCopy, badge: templates.length },
        { key: "signatures", label: t.documents.signaturesTab, icon: FiEdit3, badge: sigs.length },
      ]}
      activeKey={tab}
      onChange={setTab}
    >
      {notice && <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-sm text-emerald-700 dark:text-emerald-300">{notice}</div>}

      {tab === "repo" && (
        <div className="space-y-4">
          {canManage && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setUploadModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
              >
                <FiUpload className="w-4 h-4" /> {t.documents.uploadDocument}
              </button>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {docs.map((d) => (
              <div key={d.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex justify-between items-start">
                <div>
                  <span className="text-xs uppercase font-bold text-blue-600">{d.category} · v{d.current_version}</span>
                  <h3 className="font-bold text-sm mt-0.5">{pickText(d.title_en, d.title_km)}</h3>
                  {d.expiry_date && <p className="text-xs text-slate-500 mt-1">{t.documents.expiryDate}: {d.expiry_date.slice(0, 10)}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "templates" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {templates.map((tp) => (
            <div key={tp.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex justify-between">
                <span className="font-bold text-sm">{pickText(tp.title_en, tp.title_km)}</span>
                <span className="text-xs font-mono text-slate-500">{tp.code}</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">{pickText(tp.body_en, tp.body_km)}</p>
            </div>
          ))}
        </div>
      )}

      {tab === "signatures" && (
        <div className="space-y-3">
          {sigs.map((sg) => (
            <div key={sg.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap justify-between items-center gap-3">
              <div>
                <p className="font-bold text-sm">{pickText(sg.document?.title_en, sg.document?.title_km)}</p>
                <p className="text-xs text-slate-500">{sg.employee?.full_name}</p>
              </div>
              {sg.status === "signed" ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
                  <FiCheckCircle className="w-4 h-4" /> {t.documents.signed} ({sg.signer_name})
                </span>
              ) : (
                <button onClick={() => signDocument(sg.id)} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold">
                  <FiEdit3 className="w-3.5 h-3.5" /> {t.documents.signNow}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      <Modal open={uploadModalOpen} onClose={() => setUploadModalOpen(false)} title={t.documents.uploadDocument} maxWidth="md">
        <form onSubmit={uploadDoc} className="space-y-3">
          <input required placeholder="Title (EN)" value={docForm.title_en} onChange={(e) => setDocForm({ ...docForm, title_en: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input placeholder="Title (ខ្មែរ)" value={docForm.title_km} onChange={(e) => setDocForm({ ...docForm, title_km: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <select value={docForm.category} onChange={(e) => setDocForm({ ...docForm, category: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
            <option value="policy">Policy</option>
            <option value="contract">Contract</option>
            <option value="letter">Letter</option>
            <option value="compliance">Compliance</option>
            <option value="certificate">Certificate</option>
          </select>
          <input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="w-full text-xs py-1.5" />
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setUploadModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm">{t.app.cancel}</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">{t.documents.uploadDocument}</button>
          </div>
        </form>
      </Modal>
    </SubSidebarLayout>
  );
}
