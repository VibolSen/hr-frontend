"use client";

import { useEffect, useState } from "react";
import { FiAlertTriangle, FiCheck, FiClock, FiMapPin, FiX } from "react-icons/fi";
import { ApiError, apiRequest } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { useLocale } from "@/components/LocaleProvider";

interface AttendanceRow {
  id: number;
  work_date: string;
  clock_in_at?: string;
  clock_out_at?: string;
  source: string;
  geo_verified: boolean;
  worked_minutes: number;
  late_minutes: number;
  status: string;
  employee?: { employee_code: string; full_name: string };
}

interface ShiftRow {
  id: number;
  code: string;
  name_en: string;
  name_km?: string;
  start_time: string;
  end_time: string;
}

interface OvertimeRow {
  id: number;
  work_date: string;
  hours: string;
  rate_multiplier: string;
  reason?: string;
  status: string;
  employee?: { full_name: string };
}

interface TimesheetRow {
  id: number;
  week_start: string;
  week_end: string;
  total_hours: string;
  status: string;
  employee?: { full_name: string };
  entries: { id: number; project_code: string; task_description: string; hours: string }[];
}

export default function AttendancePage() {
  const { hasPermission } = useAuth();
  const { t, pickText } = useLocale();
  const canApprove = hasPermission("leave.approve");

  const [tab, setTab] = useState<"clock" | "shifts" | "overtime" | "timesheets" | "exceptions">("clock");
  const [logs, setLogs] = useState<AttendanceRow[]>([]);
  const [exceptions, setExceptions] = useState<AttendanceRow[]>([]);
  const [shifts, setShifts] = useState<ShiftRow[]>([]);
  const [overtimes, setOvertimes] = useState<OvertimeRow[]>([]);
  const [timesheets, setTimesheets] = useState<TimesheetRow[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const todayStr = new Date().toISOString().slice(0, 10);
  const [otForm, setOtForm] = useState({ work_date: todayStr, hours: "2", reason: "" });
  const [tsForm, setTsForm] = useState({
    week_start: todayStr,
    entry_date: todayStr,
    project_code: "HRM-CORE",
    task_description: "",
    hours: "8",
  });

  const loadAll = async () => {
    try {
      const [l, ex, sh, ot, ts] = await Promise.all([
        apiRequest<{ data: AttendanceRow[] }>("/v1/attendance/logs"),
        apiRequest<{ data: AttendanceRow[] }>("/v1/attendance/exceptions"),
        apiRequest<{ shifts: ShiftRow[] }>("/v1/attendance/shifts"),
        apiRequest<{ data: OvertimeRow[] }>("/v1/attendance/overtime"),
        apiRequest<{ data: TimesheetRow[] }>("/v1/attendance/timesheets"),
      ]);
      setLogs(l.data);
      setExceptions(ex.data);
      setShifts(sh.shifts);
      setOvertimes(ot.data);
      setTimesheets(ts.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadAll();
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleClockIn = async () => {
    setError(null);
    const sendClockIn = async (lat?: number, lng?: number) => {
      try {
        const res = await apiRequest<{ message: string; data: AttendanceRow }>("/v1/attendance/clock-in", {
          method: "POST",
          body: JSON.stringify({
            source: "web",
            ...(lat !== undefined && lng !== undefined ? { latitude: lat, longitude: lng } : {}),
          }),
        });
        setNotice(`${res.message} (${res.data.geo_verified ? t.attendance.geoVerified : t.attendance.geoUnverified})`);
        await loadAll();
      } catch (err) {
        setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
      }
    };

    if (typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => void sendClockIn(pos.coords.latitude, pos.coords.longitude),
        () => void sendClockIn(undefined, undefined)
      );
    } else {
      await sendClockIn(undefined, undefined);
    }
  };

  const handleClockOut = async () => {
    setError(null);
    try {
      const res = await apiRequest<{ message: string }>("/v1/attendance/clock-out", { method: "POST" });
      setNotice(res.message);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Clock-out failed");
    }
  };

  const submitOt = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiRequest<{ message: string }>("/v1/attendance/overtime", {
      method: "POST",
      body: JSON.stringify({ ...otForm, hours: Number(otForm.hours) }),
    });
    setNotice(res.message);
    setOtForm((p) => ({ ...p, reason: "" }));
    await loadAll();
  };

  const decideOt = async (id: number, status: "approved" | "rejected") => {
    await apiRequest(`/v1/attendance/overtime/${id}/decide`, { method: "POST", body: JSON.stringify({ status }) });
    await loadAll();
  };

  const submitTs = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiRequest<{ message: string }>("/v1/attendance/timesheets", {
      method: "POST",
      body: JSON.stringify({
        week_start: tsForm.week_start,
        entries: [{
          entry_date: tsForm.entry_date,
          project_code: tsForm.project_code,
          task_description: tsForm.task_description,
          hours: Number(tsForm.hours),
          is_billable: true,
        }],
      }),
    });
    setNotice(res.message);
    setTsForm((p) => ({ ...p, task_description: "" }));
    await loadAll();
  };

  const decideTs = async (id: number, status: "approved" | "rejected") => {
    await apiRequest(`/v1/attendance/timesheets/${id}/decide`, { method: "POST", body: JSON.stringify({ status }) });
    await loadAll();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <FiClock className="w-6 h-6 text-blue-600" />
            {t.attendance.title}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">{t.attendance.subtitle}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleClockIn} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold">
            <FiMapPin className="w-4 h-4" /> {t.attendance.clockIn}
          </button>
          <button onClick={handleClockOut} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 dark:bg-slate-700 text-white text-sm font-semibold">
            <FiClock className="w-4 h-4" /> {t.attendance.clockOut}
          </button>
        </div>
      </div>

      {notice && <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-sm text-emerald-700 dark:text-emerald-300">{notice}</div>}
      {error && <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300">{error}</div>}

      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        {(["clock", "shifts", "overtime", "timesheets", "exceptions"] as const).map((k) => (
          <button key={k} onClick={() => setTab(k)} className={`px-4 py-2 rounded-xl text-sm font-semibold ${tab === k ? "bg-blue-600 text-white" : "text-slate-600 dark:text-slate-300"}`}>
            {k === "clock" ? t.attendance.clockTab : k === "shifts" ? t.attendance.shiftsTab : k === "overtime" ? t.attendance.overtimeTab : k === "timesheets" ? t.attendance.timesheetsTab : t.attendance.exceptionsTab}
          </button>
        ))}
      </div>

      {tab === "clock" && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-left text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">{t.org.name}</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">In / Out</th>
                <th className="px-4 py-3">Geo</th>
                <th className="px-4 py-3">{t.app.status}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {logs.map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-3 font-medium">{row.employee?.full_name}</td>
                  <td className="px-4 py-3 font-mono text-xs">{row.work_date?.slice(0, 10)}</td>
                  <td className="px-4 py-3 font-mono text-xs">{row.clock_in_at?.slice(11, 16) ?? "—"} / {row.clock_out_at?.slice(11, 16) ?? "—"}</td>
                  <td className="px-4 py-3 text-xs">{row.geo_verified ? t.attendance.geoVerified : t.attendance.geoUnverified}</td>
                  <td className="px-4 py-3"><span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">{row.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "shifts" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {shifts.map((s) => (
            <div key={s.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <p className="font-bold text-sm">{pickText(s.name_en, s.name_km)}</p>
              <p className="text-xs font-mono text-blue-600 mt-1">{s.start_time.slice(0, 5)} – {s.end_time.slice(0, 5)} ({s.code})</p>
            </div>
          ))}
        </div>
      )}

      {tab === "overtime" && (
        <div className="space-y-4">
          <form onSubmit={submitOt} className="grid grid-cols-1 md:grid-cols-4 gap-3 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <input required type="date" value={otForm.work_date} onChange={(e) => setOtForm({ ...otForm, work_date: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <input required type="number" step="0.5" placeholder={t.attendance.hours} value={otForm.hours} onChange={(e) => setOtForm({ ...otForm, hours: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <input placeholder={t.leave.reason} value={otForm.reason} onChange={(e) => setOtForm({ ...otForm, reason: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold">{t.attendance.submitOvertime}</button>
          </form>
          <div className="space-y-2">
            {overtimes.map((ot) => (
              <div key={ot.id} className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex justify-between items-center">
                <div>
                  <p className="font-semibold text-sm">{ot.employee?.full_name} · {ot.hours}h ({ot.rate_multiplier}x)</p>
                  <p className="text-xs text-slate-500">{ot.work_date?.slice(0, 10)} — {ot.reason}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800">{ot.status}</span>
                  {canApprove && ot.status === "pending" && (
                    <>
                      <button onClick={() => decideOt(ot.id, "approved")} className="p-1.5 rounded-lg bg-emerald-600 text-white"><FiCheck className="w-3.5 h-3.5" /></button>
                      <button onClick={() => decideOt(ot.id, "rejected")} className="p-1.5 rounded-lg bg-red-600 text-white"><FiX className="w-3.5 h-3.5" /></button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "timesheets" && (
        <div className="space-y-4">
          <form onSubmit={submitTs} className="grid grid-cols-1 md:grid-cols-5 gap-3 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <input required type="date" value={tsForm.entry_date} onChange={(e) => setTsForm({ ...tsForm, entry_date: e.target.value, week_start: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <input required placeholder={t.attendance.projectCode} value={tsForm.project_code} onChange={(e) => setTsForm({ ...tsForm, project_code: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <input required placeholder={t.helpdesk.description} value={tsForm.task_description} onChange={(e) => setTsForm({ ...tsForm, task_description: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <input required type="number" step="0.5" placeholder={t.attendance.hours} value={tsForm.hours} onChange={(e) => setTsForm({ ...tsForm, hours: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold">{t.attendance.submitTimesheet}</button>
          </form>
          <div className="space-y-2">
            {timesheets.map((ts) => (
              <div key={ts.id} className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex justify-between items-center">
                <div>
                  <p className="font-semibold text-sm">{ts.employee?.full_name} · {ts.total_hours}h</p>
                  <p className="text-xs text-slate-500">{ts.week_start?.slice(0, 10)} → {ts.week_end?.slice(0, 10)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800">{ts.status}</span>
                  {canApprove && ts.status === "submitted" && (
                    <>
                      <button onClick={() => decideTs(ts.id, "approved")} className="p-1.5 rounded-lg bg-emerald-600 text-white"><FiCheck className="w-3.5 h-3.5" /></button>
                      <button onClick={() => decideTs(ts.id, "rejected")} className="p-1.5 rounded-lg bg-red-600 text-white"><FiX className="w-3.5 h-3.5" /></button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "exceptions" && (
        <div className="space-y-2">
          {exceptions.length === 0 ? (
            <p className="text-sm text-slate-500">{t.app.noData}</p>
          ) : (
            exceptions.map((ex) => (
              <div key={ex.id} className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 flex justify-between items-center">
                <span className="flex items-center gap-2 text-sm font-semibold text-amber-800 dark:text-amber-300">
                  <FiAlertTriangle className="w-4 h-4" /> {ex.employee?.full_name} — {ex.status} ({ex.late_minutes}m late)
                </span>
                <span className="text-xs font-mono">{ex.work_date?.slice(0, 10)}</span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
