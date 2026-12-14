"use client";

import { useEffect, useState } from "react";
import { FiAward, FiBookOpen } from "react-icons/fi";
import { apiRequest } from "@/lib/api";
import { useLocale } from "@/components/LocaleProvider";

interface LearningOverview {
  courses: { id: number; code: string; title_en: string; title_km?: string; provider: string; duration_hours: number; cost: string }[];
  my_enrollments: { id: number; course_id: number; status: string; progress_percent: number; course?: { title_en: string; title_km?: string } }[];
  certifications: { id: number; name: string; issuing_org?: string; expiry_date?: string; employee?: { full_name: string } }[];
  skill_gaps: { id: number; current_level: number; target_level: number; employee?: { full_name: string }; skill?: { name: string } }[];
  budgets: { id: number; year: number; allocated_amount: string; spent_amount: string; department?: { name: string } }[];
}

export default function LearningPage() {
  const { t, pickText } = useLocale();
  const [tab, setTab] = useState<"catalog" | "skills" | "budgets">("catalog");
  const [data, setData] = useState<LearningOverview | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await apiRequest<LearningOverview>("/v1/learning/overview");
      setData(res);
      setLoadError(null);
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

  const enroll = async (courseId: number) => {
    const res = await apiRequest<{ message: string }>(`/v1/learning/courses/${courseId}/enroll`, { method: "POST" });
    setNotice(res.message);
    await load();
  };

  const complete = async (enrollmentId: number) => {
    await apiRequest(`/v1/learning/enrollments/${enrollmentId}`, {
      method: "PATCH",
      body: JSON.stringify({ progress_percent: 100 }),
    });
    await load();
  };

  if (loadError) return <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300">{loadError}</div>;
  if (!data) return <p className="text-sm text-slate-500">{t.app.loading}</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <FiBookOpen className="w-6 h-6 text-blue-600" />
          {t.learning.title}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">{t.learning.subtitle}</p>
      </div>

      {notice && <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-sm text-emerald-700 dark:text-emerald-300">{notice}</div>}

      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        {(["catalog", "skills", "budgets"] as const).map((k) => (
          <button key={k} onClick={() => setTab(k)} className={`px-4 py-2 rounded-xl text-sm font-semibold ${tab === k ? "bg-blue-600 text-white" : "text-slate-600 dark:text-slate-300"}`}>
            {k === "catalog" ? t.learning.catalogTab : k === "skills" ? t.learning.skillsTab : t.learning.budgetsTab}
          </button>
        ))}
      </div>

      {tab === "catalog" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.courses.map((c) => {
            const enr = data.my_enrollments.find((e) => e.course_id === c.id);
            return (
              <div key={c.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex justify-between items-center gap-4">
                <div>
                  <span className="text-xs font-mono text-blue-600">{c.code} · {c.duration_hours}h</span>
                  <h3 className="font-bold text-sm">{pickText(c.title_en, c.title_km)}</h3>
                  <p className="text-xs text-slate-500">{c.provider} · ${c.cost}</p>
                </div>
                {enr ? (
                  enr.status === "completed" ? (
                    <span className="text-xs font-semibold text-emerald-600">Completed</span>
                  ) : (
                    <button onClick={() => complete(enr.id)} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold">
                      {t.learning.markComplete}
                    </button>
                  )
                ) : (
                  <button onClick={() => enroll(c.id)} className="px-3.5 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold">
                    {t.learning.enroll}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === "skills" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h2 className="font-bold text-sm">Skill Gaps</h2>
            {data.skill_gaps.map((g) => (
              <div key={g.id} className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex justify-between items-center">
                <div>
                  <p className="font-semibold text-sm">{g.skill?.name}</p>
                  <p className="text-xs text-slate-500">{g.employee?.full_name}</p>
                </div>
                <span className="text-xs font-mono text-amber-600">Lv {g.current_level} → Lv {g.target_level}</span>
              </div>
            ))}
          </div>
          <div className="space-y-3">
            <h2 className="font-bold text-sm flex items-center gap-1.5"><FiAward className="w-4 h-4 text-blue-600" /> Certifications</h2>
            {data.certifications.map((cert) => (
              <div key={cert.id} className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex justify-between items-center">
                <div>
                  <p className="font-semibold text-sm">{cert.name}</p>
                  <p className="text-xs text-slate-500">{cert.employee?.full_name} · {cert.issuing_org}</p>
                </div>
                <span className="text-xs font-mono text-slate-500">{cert.expiry_date?.slice(0, 10) ?? "No expiry"}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "budgets" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.budgets.map((b) => (
            <div key={b.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <p className="font-bold text-sm">{b.department?.name ?? "Company"} ({b.year})</p>
              <p className="text-xl font-bold text-blue-600 mt-1">${Number(b.spent_amount).toLocaleString()} / ${Number(b.allocated_amount).toLocaleString()}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
