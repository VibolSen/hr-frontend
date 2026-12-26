"use client";

import { useEffect, useState } from "react";
import { FiAlertTriangle, FiBarChart2, FiCalendar, FiCheck, FiClock, FiFileText, FiMapPin, FiPlus, FiTrendingUp, FiUpload, FiUsers, FiX } from "react-icons/fi";
import { ApiError, apiRequest } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { useLocale } from "@/components/LocaleProvider";
import { SubSidebarLayout } from "@/components/SubSidebarLayout";
import { Modal } from "@/components/Modal";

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
  const canManageOrg = hasPermission("organization.manage");

  const [tab, setTab] = useState<"clock" | "team" | "shifts" | "overtime" | "timesheets" | "exceptions" | "import" | "reports">("clock");
  const [logs, setLogs] = useState<AttendanceRow[]>([]);
  const [teamRows, setTeamRows] = useState<{ employee_id: number; employee_code: string; full_name: string; department?: string; status: string; clock_in_at?: string; clock_out_at?: string }[]>([]);
  const [reportRows, setReportRows] = useState<{ employee_id: number; employee_code: string; full_name: string; present_days: number; late_days: number; absent_days: number; total_worked_hours: number }[]>([]);
  const [markForm, setMarkForm] = useState({ employee_id: "", work_date: new Date().toISOString().slice(0, 10), status: "present", clock_in_time: "08:30", clock_out_time: "17:30" });
  const [bulkCsv, setBulkCsv] = useState("employee_code,work_date,status,clock_in_time,clock_out_time\nEMP-001,2026-12-24,present,08:30,17:30");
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
  const [openModal, setOpenModal] = useState<null | "overtime" | "timesheet" | "mark">(null);

  const loadAll = async () => {
    try {
      const [l, ex, sh, ot, ts, tm, rp] = await Promise.all([
        apiRequest<{ data: AttendanceRow[] }>("/v1/attendance/logs"),
        apiRequest<{ data: AttendanceRow[] }>("/v1/attendance/exceptions"),
        apiRequest<{ shifts: ShiftRow[] }>("/v1/attendance/shifts"),
        apiRequest<{ data: OvertimeRow[] }>("/v1/attendance/overtime"),
        apiRequest<{ data: TimesheetRow[] }>("/v1/attendance/timesheets"),
        canApprove ? apiRequest<{ data: typeof teamRows }>("/v1/attendance/team") : Promise.resolve({ data: [] }),
        canApprove ? apiRequest<{ data: typeof reportRows }>("/v1/attendance/reports") : Promise.resolve({ data: [] }),
      ]);
      setLogs(l.data);
      setExceptions(ex.data);
      setShifts(sh.shifts);
      setOvertimes(ot.data);
      setTimesheets(ts.data);
      setTeamRows(tm.data);
      setReportRows(rp.data);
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
    setError(null);
    try {
      const res = await apiRequest<{ message: string }>("/v1/attendance/overtime", {
        method: "POST",
        body: JSON.stringify({ ...otForm, hours: Number(otForm.hours) }),
      });
      setNotice(res.message);
      setOtForm((p) => ({ ...p, reason: "" }));
      setOpenModal(null);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    }
  };

  const decideOt = async (id: number, status: "approved" | "rejected") => {
    await apiRequest(`/v1/attendance/overtime/${id}/decide`, { method: "POST", body: JSON.stringify({ status }) });
    await loadAll();
  };

  const submitTs = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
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
      setOpenModal(null);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    }
  };

  const decideTs = async (id: number, status: "approved" | "rejected") => {
    await apiRequest(`/v1/attendance/timesheets/${id}/decide`, { method: "POST", body: JSON.stringify({ status }) });
    await loadAll();
  };

  const handleMarkAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await apiRequest<{ message: string }>("/v1/attendance/mark", {
        method: "POST",
        body: JSON.stringify({ ...markForm, employee_id: Number(markForm.employee_id) }),
      });
      setNotice(res.message);
      setOpenModal(null);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    }
  };

  const handleBulkImport = async () => {
    setError(null);
    try {
      const lines = bulkCsv.trim().split(/\r?\n/);
      const headers = lines[0].split(",").map((h) => h.trim());
      const rows = lines.slice(1).map((line) => {
        const cols = line.split(",").map((c) => c.trim());
        const obj: Record<string, string> = {};
        headers.forEach((h, i) => {
          if (cols[i]) obj[h] = cols[i];
        });
        return obj;
      });
      const res = await apiRequest<{ message: string; imported: number }>("/v1/attendance/import", {
        method: "POST",
        body: JSON.stringify({ rows }),
      });
      setNotice(`${res.message} (${res.imported})`);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    }
  };

  return (
    <SubSidebarLayout
      title={t.attendance.title}
      subtitle={t.attendance.subtitle}
      actions={
        <>
          <button onClick={handleClockIn} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold">
            <FiMapPin className="w-4 h-4" /> {t.attendance.clockIn}
          </button>
          <button onClick={handleClockOut} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 dark:bg-slate-700 text-white text-sm font-semibold">
            <FiClock className="w-4 h-4" /> {t.attendance.clockOut}
          </button>
        </>
      }
      items={[
        { key: "clock", label: t.attendance.clockTab, icon: FiClock, badge: logs.length },
        { key: "team", label: t.phase6.teamAttendanceTab, icon: FiUsers, badge: teamRows.length, hidden: !canApprove },
        { key: "shifts", label: t.attendance.shiftsTab, icon: FiCalendar, badge: shifts.length },
        { key: "overtime", label: t.attendance.overtimeTab, icon: FiTrendingUp, badge: overtimes.length },
        { key: "timesheets", label: t.attendance.timesheetsTab, icon: FiFileText, badge: timesheets.length },
        { key: "exceptions", label: t.attendance.exceptionsTab, icon: FiAlertTriangle, badge: exceptions.length },
        { key: "import", label: t.phase6.bulkImportTab, icon: FiUpload, hidden: !canManageOrg },
        { key: "reports", label: t.phase6.reportsTab, icon: FiBarChart2, badge: reportRows.length, hidden: !canApprove },
      ]}
      activeKey={tab}
      onChange={setTab}
    >
      {notice && <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-sm text-emerald-700 dark:text-emerald-300">{notice}</div>}
      {error && <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300">{error}</div>}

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
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setOpenModal("overtime")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
            >
              <FiPlus className="w-4 h-4" /> {t.attendance.submitOvertime}
            </button>
          </div>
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
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setOpenModal("timesheet")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
            >
              <FiPlus className="w-4 h-4" /> {t.attendance.submitTimesheet}
            </button>
          </div>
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

      {tab === "team" && canApprove && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setOpenModal("mark")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
            >
              <FiPlus className="w-4 h-4" /> {t.phase6.markAttendance}
            </button>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-left text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">{t.employees.employeeCode}</th>
                  <th className="px-4 py-3">{t.org.name}</th>
                  <th className="px-4 py-3">{t.employees.department}</th>
                  <th className="px-4 py-3">In / Out</th>
                  <th className="px-4 py-3">{t.app.status}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {teamRows.map((r) => (
                  <tr key={r.employee_id}>
                    <td className="px-4 py-3 font-mono text-xs">{r.employee_code}</td>
                    <td className="px-4 py-3 font-medium">{r.full_name}</td>
                    <td className="px-4 py-3 text-slate-500">{r.department ?? "—"}</td>
                    <td className="px-4 py-3 font-mono text-xs">{r.clock_in_at?.slice(11, 16) ?? "—"} / {r.clock_out_at?.slice(11, 16) ?? "—"}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800">
                        {t.enums[r.status as keyof typeof t.enums] ?? r.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "import" && canManageOrg && (
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="font-bold text-base">{t.phase6.bulkImportTab}</h2>
          <textarea
            rows={6}
            value={bulkCsv}
            onChange={(e) => setBulkCsv(e.target.value)}
            className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs"
          />
          <button type="button" onClick={handleBulkImport} className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold">
            {t.employees.runImport}
          </button>
        </div>
      )}

      {tab === "reports" && canApprove && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-left text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">{t.employees.employeeCode}</th>
                <th className="px-4 py-3">{t.org.name}</th>
                <th className="px-4 py-3">{t.enums.present}</th>
                <th className="px-4 py-3">{t.enums.late}</th>
                <th className="px-4 py-3">{t.enums.absent}</th>
                <th className="px-4 py-3">Hours</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {reportRows.map((r) => (
                <tr key={r.employee_id}>
                  <td className="px-4 py-3 font-mono text-xs">{r.employee_code}</td>
                  <td className="px-4 py-3 font-medium">{r.full_name}</td>
                  <td className="px-4 py-3 text-emerald-600 font-semibold">{r.present_days}</td>
                  <td className="px-4 py-3 text-amber-600 font-semibold">{r.late_days}</td>
                  <td className="px-4 py-3 text-red-600 font-semibold">{r.absent_days}</td>
                  <td className="px-4 py-3 font-mono text-xs">{r.total_worked_hours}h</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Modal open={openModal === "overtime"} onClose={() => setOpenModal(null)} title={t.attendance.submitOvertime} maxWidth="md">
        <form onSubmit={submitOt} className="space-y-3">
          <input required type="date" value={otForm.work_date} onChange={(e) => setOtForm({ ...otForm, work_date: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input required type="number" step="0.5" placeholder={t.attendance.hours} value={otForm.hours} onChange={(e) => setOtForm({ ...otForm, hours: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input placeholder={t.leave.reason} value={otForm.reason} onChange={(e) => setOtForm({ ...otForm, reason: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setOpenModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm">{t.app.cancel}</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">{t.app.save}</button>
          </div>
        </form>
      </Modal>

      <Modal open={openModal === "timesheet"} onClose={() => setOpenModal(null)} title={t.attendance.submitTimesheet} maxWidth="md">
        <form onSubmit={submitTs} className="space-y-3">
          <input required type="date" value={tsForm.entry_date} onChange={(e) => setTsForm({ ...tsForm, entry_date: e.target.value, week_start: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input required placeholder={t.attendance.projectCode} value={tsForm.project_code} onChange={(e) => setTsForm({ ...tsForm, project_code: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input required placeholder={t.helpdesk.description} value={tsForm.task_description} onChange={(e) => setTsForm({ ...tsForm, task_description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input required type="number" step="0.5" placeholder={t.attendance.hours} value={tsForm.hours} onChange={(e) => setTsForm({ ...tsForm, hours: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setOpenModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm">{t.app.cancel}</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">{t.app.save}</button>
          </div>
        </form>
      </Modal>

      <Modal open={openModal === "mark"} onClose={() => setOpenModal(null)} title={t.phase6.markAttendance} maxWidth="md">
        <form onSubmit={handleMarkAttendance} className="space-y-3">
          <select required value={markForm.employee_id} onChange={(e) => setMarkForm({ ...markForm, employee_id: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
            <option value="">{t.employees.title}</option>
            {teamRows.map((r) => (
              <option key={r.employee_id} value={r.employee_id}>{r.employee_code} — {r.full_name}</option>
            ))}
          </select>
          <input type="date" required value={markForm.work_date} onChange={(e) => setMarkForm({ ...markForm, work_date: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <select value={markForm.status} onChange={(e) => setMarkForm({ ...markForm, status: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
            <option value="present">{t.enums.present}</option>
            <option value="late">{t.enums.late}</option>
            <option value="absent">{t.enums.absent}</option>
            <option value="on_leave">{t.enums.on_leave}</option>
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input type="time" value={markForm.clock_in_time} onChange={(e) => setMarkForm({ ...markForm, clock_in_time: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            <input type="time" value={markForm.clock_out_time} onChange={(e) => setMarkForm({ ...markForm, clock_out_time: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setOpenModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm">{t.app.cancel}</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">{t.app.save}</button>
          </div>
        </form>
      </Modal>
    </SubSidebarLayout>
  );
}
