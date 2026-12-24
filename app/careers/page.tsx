"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { FiBriefcase, FiCheckCircle, FiGlobe, FiSearch, FiUpload, FiX } from "react-icons/fi";
import { ApiError, apiRequest } from "@/lib/api";
import { useLocale } from "@/components/LocaleProvider";

interface PublicPosting {
  id: number;
  slug: string;
  title_en: string;
  title_km?: string | null;
  description_en: string;
  description_km?: string | null;
  employment_type: string;
  published_at?: string | null;
}

export default function PublicCareersPage() {
  const { locale, setLocale, t, pickText } = useLocale();
  const [postings, setPostings] = useState<PublicPosting[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<PublicPosting | null>(null);
  const [form, setForm] = useState({ full_name: "", email: "", phone: "", notes: "" });
  const [resume, setResume] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      apiRequest<{ data: PublicPosting[] }>("/v1/careers")
        .then((res) => setPostings(res.data))
        .catch(() => {})
        .finally(() => setLoading(false));
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const filtered = postings.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.title_en.toLowerCase().includes(q) ||
      (p.title_km ?? "").toLowerCase().includes(q) ||
      p.description_en.toLowerCase().includes(q) ||
      (p.description_km ?? "").toLowerCase().includes(q)
    );
  });

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setError(null);
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("job_posting_id", String(selected.id));
      fd.append("full_name", form.full_name);
      fd.append("email", form.email);
      if (form.phone) fd.append("phone", form.phone);
      if (form.notes) fd.append("notes", form.notes);
      if (resume) fd.append("resume", resume);

      const res = await apiRequest<{ message: string }>("/v1/careers/apply", {
        method: "POST",
        body: fd,
      });
      setNotice(res.message);
      setSelected(null);
      setForm({ full_name: "", email: "", phone: "", notes: "" });
      setResume(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <header className="sticky top-0 z-30 h-16 px-4 lg:px-10 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Image src="/logo/HR.svg" alt={t.app.name} width={34} height={34} priority />
          <div>
            <p className="font-bold text-sm">{t.app.name}</p>
            <p className="text-[11px] text-slate-500">{t.careers.openPositions}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-100 dark:bg-slate-800">
            <FiGlobe className="w-3.5 h-3.5 mx-2 text-slate-500" />
            {(["en", "km"] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setLocale(lang, false)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                  locale === lang
                    ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs"
                    : "text-slate-600 dark:text-slate-400"
                }`}
              >
                {lang === "en" ? "EN" : "ខ្មែរ"}
              </button>
            ))}
          </div>
          <Link
            href="/login"
            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
          >
            {t.careers.backToLogin}
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 lg:px-8 py-10 space-y-8">
        <div className="rounded-3xl bg-gradient-to-br from-blue-600 via-indigo-600 to-slate-900 text-white p-8 md:p-10 space-y-4 shadow-lg">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold">
            <FiBriefcase className="w-3.5 h-3.5" /> {filtered.length} {t.careers.openPositions}
          </span>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">{t.careers.title}</h1>
          <p className="text-sm md:text-base text-blue-100 max-w-2xl">{t.careers.subtitle}</p>
          <div className="relative max-w-md pt-2">
            <FiSearch className="w-4 h-4 absolute left-3.5 top-5 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.app.search}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white text-slate-900 text-sm shadow-xs focus:outline-none"
            />
          </div>
        </div>

        {notice && (
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-sm text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
            <FiCheckCircle className="w-5 h-5 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {loading ? (
          <div className="p-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-sm text-slate-500">
            {t.app.loading}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-sm text-slate-500">
            {t.careers.noOpenings}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filtered.map((job) => (
              <div
                key={job.id}
                className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-4 shadow-xs hover:shadow-md transition-shadow"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
                      {t.enums[job.employment_type as keyof typeof t.enums] ?? job.employment_type}
                    </span>
                    {job.published_at && (
                      <span className="text-xs text-slate-400 font-mono">
                        {job.published_at.slice(0, 10)}
                      </span>
                    )}
                  </div>
                  <h2 className="font-bold text-lg">{pickText(job.title_en, job.title_km)}</h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-3">
                    {pickText(job.description_en, job.description_km)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setSelected(job);
                  }}
                  className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
                >
                  {t.careers.applyNow}
                </button>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Apply Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleApply}
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-blue-600 uppercase">{t.careers.applyNow}</p>
                <h3 className="font-bold text-lg">{pickText(selected.title_en, selected.title_km)}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
                {error}
              </div>
            )}

            <input
              required
              placeholder={t.auth.fullName}
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                type="email"
                placeholder={t.auth.email}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
              <input
                placeholder={t.dashboard.phone}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <textarea
              rows={3}
              placeholder={t.careers.coverNote}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                {t.careers.cvUpload}
              </label>
              <input
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={(e) => setResume(e.target.files?.[0] ?? null)}
                className="w-full text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold"
              >
                {t.app.cancel}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold"
              >
                <FiUpload className="w-4 h-4" />
                {submitting ? t.app.saving : t.careers.submitApplication}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
