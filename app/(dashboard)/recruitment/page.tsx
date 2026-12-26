"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FiBarChart2, FiBriefcase, FiCheck, FiColumns, FiExternalLink, FiPlus, FiShare2, FiTrash2, FiUsers } from "react-icons/fi";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { useLocale } from "@/components/LocaleProvider";
import { SubSidebarLayout } from "@/components/SubSidebarLayout";
import { Modal } from "@/components/Modal";

interface Overview {
  requisitions: { id: number; req_code: string; title: string; headcount: number; status: string }[];
  postings: { id: number; slug: string; title_en: string; title_km?: string; status: string; applications_count: number }[];
  applications: {
    id: number;
    stage: string;
    rating?: number;
    candidate: { id: number; full_name: string; email: string; source: string; tags?: string[] };
    job_posting: { id: number; title_en: string; title_km?: string };
  }[];
  analytics: {
    open_postings: number;
    total_candidates: number;
    total_hired: number;
    avg_time_to_hire_days: number;
    avg_cost_per_hire: number;
    by_source: Record<string, number>;
  };
}

const STAGES = ["screening", "interview", "assessment", "offer", "hired"] as const;

export default function RecruitmentPage() {
  const { hasPermission } = useAuth();
  const { t, pickText } = useLocale();
  const canManage = hasPermission("employees.manage");

  const [tab, setTab] = useState<"pipeline" | "requisitions" | "talent_pool" | "referrals" | "analytics">("pipeline");
  const [data, setData] = useState<Overview | null>(null);
  const [talentPool, setTalentPool] = useState<{ id: number; availability_status: string; notes?: string; candidate: { id: number; full_name: string; email: string } }[]>([]);
  const [referrals, setReferrals] = useState<{ id: number; referral_type: string; agency_name?: string; status: string; bonus_amount: string; candidate: { full_name: string; email: string } }[]>([]);
  const [refForm, setRefForm] = useState({ candidate_name: "", candidate_email: "", referral_type: "employee", agency_name: "", bonus_amount: "250" });
  const [reqTitle, setReqTitle] = useState("");
  const [candForm, setCandForm] = useState({ full_name: "", email: "", source: "linkedin", job_posting_id: "" });
  const [notice, setNotice] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [openModal, setOpenModal] = useState<null | "candidate" | "requisition" | "referral">(null);

  const load = async () => {
    try {
      const [res, tp, rf] = await Promise.all([
        apiRequest<Overview>("/v1/recruitment/overview"),
        apiRequest<{ data: typeof talentPool }>("/v1/recruitment/talent-pool").catch(() => ({ data: [] })),
        apiRequest<{ data: typeof referrals }>("/v1/recruitment/referrals").catch(() => ({ data: [] })),
      ]);
      setData(res);
      setTalentPool(tp.data);
      setReferrals(rf.data);
      setLoadError(null);
      if (res.postings.length > 0 && !candForm.job_posting_id) {
        setCandForm((p) => ({ ...p, job_posting_id: String(res.postings[0].id) }));
      }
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

  const createReq = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiRequest<{ message: string }>("/v1/recruitment/requisitions", {
      method: "POST",
      body: JSON.stringify({ title: reqTitle, headcount: 1 }),
    });
    setNotice(res.message);
    setReqTitle("");
    setOpenModal(null);
    await load();
  };

  const approveReq = async (id: number) => {
    await apiRequest(`/v1/recruitment/requisitions/${id}/approve`, {
      method: "POST",
      body: JSON.stringify({ status: "approved" }),
    });
    await load();
  };

  const deleteReq = async (id: number) => {
    const res = await apiRequest<{ message: string }>(`/v1/recruitment/requisitions/${id}`, {
      method: "DELETE",
    });
    setNotice(res.message);
    await load();
  };

  const addCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiRequest<{ message: string }>("/v1/recruitment/candidates", {
      method: "POST",
      body: JSON.stringify({
        ...candForm,
        job_posting_id: candForm.job_posting_id ? Number(candForm.job_posting_id) : null,
      }),
    });
    setNotice(res.message);
    setCandForm((p) => ({ ...p, full_name: "", email: "" }));
    setOpenModal(null);
    await load();
  };

  const moveStage = async (appId: number, stage: string) => {
    await apiRequest(`/v1/recruitment/applications/${appId}/stage`, {
      method: "POST",
      body: JSON.stringify({ stage }),
    });
    await load();
  };

  const addToPool = async (candidateId: number) => {
    const res = await apiRequest<{ message: string }>("/v1/recruitment/talent-pool", {
      method: "POST",
      body: JSON.stringify({ candidate_id: candidateId, availability_status: "available" }),
    });
    setNotice(res.message);
    await load();
  };

  const removeFromPool = async (entryId: number) => {
    await apiRequest(`/v1/recruitment/talent-pool/${entryId}`, { method: "DELETE" });
    await load();
  };

  const submitReferral = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiRequest<{ message: string }>("/v1/recruitment/referrals", {
      method: "POST",
      body: JSON.stringify({ ...refForm, bonus_amount: Number(refForm.bonus_amount) }),
    });
    setNotice(res.message);
    setRefForm({ candidate_name: "", candidate_email: "", referral_type: "employee", agency_name: "", bonus_amount: "250" });
    setOpenModal(null);
    await load();
  };

  if (loadError) return <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300">{loadError}</div>;
  if (!data) return <p className="text-sm text-slate-500">{t.app.loading}</p>;

  return (
    <SubSidebarLayout
      title={t.recruitment.title}
      subtitle={t.recruitment.subtitle}
      actions={
        <Link
          href="/careers"
          target="_blank"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <FiExternalLink className="w-4 h-4 text-blue-600" />
          {t.careers.openPositions}
        </Link>
      }
      items={[
        { key: "pipeline", label: t.recruitment.pipelineTab, icon: FiColumns, badge: data.applications.length },
        { key: "requisitions", label: t.recruitment.requisitionsTab, icon: FiBriefcase, badge: data.requisitions.length },
        { key: "talent_pool", label: t.phase7.talentPoolTab, icon: FiUsers, badge: talentPool.length },
        { key: "referrals", label: t.phase7.referralsTab, icon: FiShare2, badge: referrals.length },
        { key: "analytics", label: t.recruitment.analyticsTab, icon: FiBarChart2 },
      ]}
      activeKey={tab}
      onChange={setTab}
    >
      {notice && <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-sm text-emerald-700 dark:text-emerald-300">{notice}</div>}

      {tab === "pipeline" && (
        <div className="space-y-4">
          {canManage && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setOpenModal("candidate")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
              >
                <FiPlus className="w-4 h-4" /> {t.recruitment.addCandidate}
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            {STAGES.map((stage) => {
              const items = data.applications.filter((a) => a.stage === stage);
              return (
                <div key={stage} className="p-3 rounded-2xl bg-slate-100/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-2.5">
                  <div className="flex justify-between items-center px-1">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">{stage}</span>
                    <span className="text-xs font-mono text-slate-400">{items.length}</span>
                  </div>
                  {items.map((app) => (
                    <div key={app.id} className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5 shadow-xs">
                      <p className="font-bold text-xs">{app.candidate.full_name}</p>
                      <p className="text-[11px] text-slate-500 truncate">{pickText(app.job_posting.title_en, app.job_posting.title_km)}</p>
                      {canManage && (
                        <div className="flex flex-col gap-1">
                          <select
                            value={app.stage}
                            onChange={(e) => moveStage(app.id, e.target.value)}
                            className="w-full mt-1 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px]"
                          >
                            {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                          <button
                            type="button"
                            onClick={() => void addToPool(app.candidate.id)}
                            className="text-[10px] font-semibold text-blue-600 hover:underline text-left"
                          >
                            + {t.phase7.addToPool}
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === "requisitions" && (
        <div className="space-y-4">
          {canManage && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setOpenModal("requisition")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
              >
                <FiPlus className="w-4 h-4" /> {t.recruitment.newRequisition}
              </button>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.requisitions.map((r) => (
              <div key={r.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex justify-between items-center gap-3">
                <div>
                  <span className="text-xs font-mono text-blue-600">{r.req_code}</span>
                  <p className="font-bold text-sm">{r.title}</p>
                  <p className="text-xs text-slate-500">
                    {t.enums[r.status as keyof typeof t.enums] ?? r.status}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {canManage && r.status === "pending" && (
                    <button onClick={() => approveReq(r.id)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold">
                      <FiCheck className="w-3.5 h-3.5" /> {t.app.approve}
                    </button>
                  )}
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => void deleteReq(r.id)}
                      aria-label={t.app.delete}
                      className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                    >
                      <FiTrash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "analytics" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <p className="text-xs text-slate-500">{t.recruitment.openPostings}</p>
            <p className="text-2xl font-bold mt-1">{data.analytics.open_postings}</p>
          </div>
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <p className="text-xs text-slate-500">{t.recruitment.totalCandidates}</p>
            <p className="text-2xl font-bold mt-1">{data.analytics.total_candidates}</p>
          </div>
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <p className="text-xs text-slate-500">{t.recruitment.timeToHire}</p>
            <p className="text-2xl font-bold mt-1 text-blue-600">{data.analytics.avg_time_to_hire_days}d</p>
          </div>
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <p className="text-xs text-slate-500">{t.recruitment.costPerHire}</p>
            <p className="text-2xl font-bold mt-1 text-emerald-600">${data.analytics.avg_cost_per_hire}</p>
          </div>
        </div>
      )}

      {tab === "talent_pool" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {talentPool.length === 0 ? (
            <p className="text-sm text-slate-500">{t.app.noData}</p>
          ) : (
            talentPool.map((tp) => (
              <div key={tp.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex justify-between items-center gap-3">
                <div>
                  <p className="font-bold text-sm">{tp.candidate.full_name}</p>
                  <p className="text-xs text-slate-500">{tp.candidate.email}</p>
                  <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                    {tp.availability_status}
                  </span>
                </div>
                {canManage && (
                  <button type="button" onClick={() => void removeFromPool(tp.id)} className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40">
                    <FiTrash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === "referrals" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setOpenModal("referral")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
            >
              <FiPlus className="w-4 h-4" /> {t.phase7.submitReferral}
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {referrals.map((rf) => (
              <div key={rf.id} className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex justify-between items-center">
                <div>
                  <p className="font-bold text-sm">{rf.candidate.full_name}</p>
                  <p className="text-xs text-slate-500">{rf.referral_type}{rf.agency_name ? ` · ${rf.agency_name}` : ""} · ${rf.bonus_amount}</p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800">
                  {rf.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
      <Modal open={openModal === "candidate"} onClose={() => setOpenModal(null)} title={t.recruitment.addCandidate} maxWidth="md">
        <form onSubmit={addCandidate} className="space-y-3">
          <input required placeholder={t.auth.fullName} value={candForm.full_name} onChange={(e) => setCandForm({ ...candForm, full_name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input required type="email" placeholder={t.auth.email} value={candForm.email} onChange={(e) => setCandForm({ ...candForm, email: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <select value={candForm.source} onChange={(e) => setCandForm({ ...candForm, source: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
            <option value="linkedin">LinkedIn</option>
            <option value="career_page">Career Page</option>
            <option value="referral">Referral</option>
            <option value="job_board">Job Board</option>
          </select>
          <select value={candForm.job_posting_id} onChange={(e) => setCandForm({ ...candForm, job_posting_id: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
            {data.postings.map((p) => <option key={p.id} value={p.id}>{pickText(p.title_en, p.title_km)}</option>)}
          </select>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setOpenModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm">{t.app.cancel}</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">{t.app.save}</button>
          </div>
        </form>
      </Modal>

      <Modal open={openModal === "requisition"} onClose={() => setOpenModal(null)} title={t.recruitment.newRequisition} maxWidth="md">
        <form onSubmit={createReq} className="space-y-3">
          <input required placeholder={t.recruitment.newRequisition} value={reqTitle} onChange={(e) => setReqTitle(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setOpenModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm">{t.app.cancel}</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">{t.app.create}</button>
          </div>
        </form>
      </Modal>

      <Modal open={openModal === "referral"} onClose={() => setOpenModal(null)} title={t.phase7.submitReferral} maxWidth="md">
        <form onSubmit={submitReferral} className="space-y-3">
          <input required placeholder={t.auth.fullName} value={refForm.candidate_name} onChange={(e) => setRefForm({ ...refForm, candidate_name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input required type="email" placeholder={t.auth.email} value={refForm.candidate_email} onChange={(e) => setRefForm({ ...refForm, candidate_email: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <select value={refForm.referral_type} onChange={(e) => setRefForm({ ...refForm, referral_type: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
            <option value="employee">{t.phase7.referralTypeEmployee}</option>
            <option value="agency">{t.phase7.referralTypeAgency}</option>
          </select>
          <input placeholder="Agency / Bonus ($)" value={refForm.agency_name} onChange={(e) => setRefForm({ ...refForm, agency_name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setOpenModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm">{t.app.cancel}</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">{t.app.save}</button>
          </div>
        </form>
      </Modal>
    </SubSidebarLayout>
  );
}
