"use client";

import { useEffect, useState } from "react";
import { FiPlus, FiTarget } from "react-icons/fi";
import { apiRequest } from "@/lib/api";
import { useLocale } from "@/components/LocaleProvider";

interface PerfOverview {
  goals: { id: number; framework: string; title_en: string; title_km?: string; progress_percent: number; status: string; employee?: { full_name: string } }[];
  feedback: { id: number; type: string; message: string; from_user?: { name: string }; to_employee?: { full_name: string } }[];
  cycles: { id: number; name_en: string; name_km?: string; status: string }[];
  reviews: { id: number; review_type: string; performance_score: string; potential_score: string; nine_box_label: string; employee?: { full_name: string } }[];
  pips: { id: number; title: string; status: string; employee?: { full_name: string } }[];
  succession_plans: { id: number; critical_role: string; readiness: string; successor?: { full_name: string } }[];
}

export default function PerformancePage() {
  const { t, pickText } = useLocale();
  const [tab, setTab] = useState<"goals" | "reviews" | "succession">("goals");
  const [data, setData] = useState<PerfOverview | null>(null);
  const [goalTitle, setGoalTitle] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await apiRequest<PerfOverview>("/v1/performance/overview");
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

  const addGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiRequest<{ message: string }>("/v1/performance/goals", {
      method: "POST",
      body: JSON.stringify({ title_en: goalTitle, framework: "OKR", progress_percent: 10 }),
    });
    setNotice(res.message);
    setGoalTitle("");
    await load();
  };

  const bumpGoal = async (id: number, current: number) => {
    const next = Math.min(100, current + 25);
    await apiRequest(`/v1/performance/goals/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ progress_percent: next }),
    });
    await load();
  };

  if (loadError) return <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300">{loadError}</div>;
  if (!data) return <p className="text-sm text-slate-500">{t.app.loading}</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <FiTarget className="w-6 h-6 text-blue-600" />
          {t.performance.title}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">{t.performance.subtitle}</p>
      </div>

      {notice && <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-sm text-emerald-700 dark:text-emerald-300">{notice}</div>}

      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        {(["goals", "reviews", "succession"] as const).map((k) => (
          <button key={k} onClick={() => setTab(k)} className={`px-4 py-2 rounded-xl text-sm font-semibold ${tab === k ? "bg-blue-600 text-white" : "text-slate-600 dark:text-slate-300"}`}>
            {k === "goals" ? t.performance.goalsTab : k === "reviews" ? t.performance.reviewsTab : t.performance.successionTab}
          </button>
        ))}
      </div>

      {tab === "goals" && (
        <div className="space-y-4">
          <form onSubmit={addGoal} className="flex gap-3 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <input required placeholder={t.performance.addGoal} value={goalTitle} onChange={(e) => setGoalTitle(e.target.value)} className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold">
              <FiPlus className="w-4 h-4" /> {t.app.create}
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.goals.map((g) => (
              <div key={g.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-mono text-blue-600">{g.framework}</span>
                  <button onClick={() => bumpGoal(g.id, g.progress_percent)} className="text-xs px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-semibold">
                    +25%
                  </button>
                </div>
                <p className="font-bold text-sm">{pickText(g.title_en, g.title_km)}</p>
                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full bg-blue-600 transition-all" style={{ width: `${g.progress_percent}%` }} />
                </div>
                <p className="text-xs text-slate-500">{g.employee?.full_name} · {g.progress_percent}%</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "reviews" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.reviews.length === 0 ? (
            <p className="text-sm text-slate-500">{t.app.noData}</p>
          ) : (
            data.reviews.map((r) => (
              <div key={r.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
                <div className="flex justify-between">
                  <span className="font-bold text-sm">{r.employee?.full_name}</span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">{r.nine_box_label}</span>
                </div>
                <p className="text-xs text-slate-500">Performance: {r.performance_score}/5 · Potential: {r.potential_score}/5 ({r.review_type})</p>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "succession" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.succession_plans.length === 0 && data.pips.length === 0 ? (
            <p className="text-sm text-slate-500">{t.app.noData}</p>
          ) : (
            <>
              {data.succession_plans.map((sp) => (
                <div key={sp.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <p className="font-bold text-sm">{sp.critical_role}</p>
                  <p className="text-xs text-slate-500">Successor: {sp.successor?.full_name} ({sp.readiness})</p>
                </div>
              ))}
              {data.pips.map((p) => (
                <div key={p.id} className="p-5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900">
                  <p className="font-bold text-sm">PIP: {p.title}</p>
                  <p className="text-xs text-slate-500">{p.employee?.full_name} ({p.status})</p>
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
