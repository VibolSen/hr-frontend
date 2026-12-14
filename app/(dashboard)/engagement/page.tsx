"use client";

import { useEffect, useState } from "react";
import { FiAward, FiHeart } from "react-icons/fi";
import { apiRequest } from "@/lib/api";
import { useLocale } from "@/components/LocaleProvider";

interface EngagementOverview {
  surveys: {
    id: number;
    title_en: string;
    title_km?: string;
    type: string;
    is_anonymous: boolean;
    response_count: number;
    average_score: number;
    sentiment_breakdown: Record<string, number>;
  }[];
  recognitions: {
    id: number;
    badge: string;
    points: number;
    message: string;
    from_user?: { name: string };
    to_employee?: { full_name: string };
  }[];
}

export default function EngagementPage() {
  const { t, pickText } = useLocale();
  const [tab, setTab] = useState<"surveys" | "recognition">("surveys");
  const [data, setData] = useState<EngagementOverview | null>(null);
  const [score, setScore] = useState("5");
  const [comment, setComment] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await apiRequest<EngagementOverview>("/v1/engagement/overview");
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

  const submitSurvey = async (surveyId: number) => {
    const res = await apiRequest<{ message: string }>(`/v1/engagement/surveys/${surveyId}/respond`, {
      method: "POST",
      body: JSON.stringify({ overall_score: Number(score), comment }),
    });
    setNotice(res.message);
    setComment("");
    await load();
  };

  if (loadError) return <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300">{loadError}</div>;
  if (!data) return <p className="text-sm text-slate-500">{t.app.loading}</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <FiHeart className="w-6 h-6 text-pink-600" />
          {t.engagement.title}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">{t.engagement.subtitle}</p>
      </div>

      {notice && <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-sm text-emerald-700 dark:text-emerald-300">{notice}</div>}

      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <button onClick={() => setTab("surveys")} className={`px-4 py-2 rounded-xl text-sm font-semibold ${tab === "surveys" ? "bg-blue-600 text-white" : "text-slate-600 dark:text-slate-300"}`}>
          {t.engagement.surveysTab}
        </button>
        <button onClick={() => setTab("recognition")} className={`px-4 py-2 rounded-xl text-sm font-semibold ${tab === "recognition" ? "bg-blue-600 text-white" : "text-slate-600 dark:text-slate-300"}`}>
          {t.engagement.recognitionTab}
        </button>
      </div>

      {tab === "surveys" && (
        <div className="space-y-4">
          {data.surveys.map((s) => (
            <div key={s.id} className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="font-bold">{pickText(s.title_en, s.title_km)}</h2>
                  <p className="text-xs text-slate-500">
                    {s.response_count} responses · Avg {s.average_score}/5 · {s.is_anonymous ? "Anonymous" : "Named"}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <select value={score} onChange={(e) => setScore(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                  <option value="5">5 — Very Satisfied</option>
                  <option value="4">4 — Satisfied</option>
                  <option value="3">3 — Neutral</option>
                  <option value="2">2 — Dissatisfied</option>
                  <option value="1">1 — Very Dissatisfied</option>
                </select>
                <input placeholder="Optional anonymous comment..." value={comment} onChange={(e) => setComment(e.target.value)} className="md:col-span-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
                <button onClick={() => submitSurvey(s.id)} className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold">
                  {t.engagement.submitSurvey}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "recognition" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.recognitions.length === 0 ? (
            <p className="text-sm text-slate-500">{t.app.noData}</p>
          ) : (
            data.recognitions.map((r) => (
              <div key={r.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-600 uppercase">
                    <FiAward className="w-4 h-4" /> {r.badge} (+{r.points} pts)
                  </span>
                </div>
                <p className="text-sm font-semibold">{r.to_employee?.full_name}</p>
                <p className="text-xs text-slate-600 dark:text-slate-300">{r.message}</p>
                <p className="text-[11px] text-slate-400">From: {r.from_user?.name}</p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
