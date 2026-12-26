"use client";

import { useEffect, useState } from "react";
import { FiAlertTriangle, FiCalendar, FiCheck, FiFileText, FiList, FiPlus, FiRefreshCw, FiSun, FiTrash2, FiX } from "react-icons/fi";
import { ApiError, apiRequest } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { useLocale } from "@/components/LocaleProvider";
import { SubSidebarLayout } from "@/components/SubSidebarLayout";
import { Modal } from "@/components/Modal";

interface LeaveTypeRow {
  id: number;
  code: string;
  name_en: string;
  name_km?: string;
  default_days_per_year: string;
  color: string;
}

interface LeaveRequestRow {
  id: number;
  start_date: string;
  end_date: string;
  total_days: string;
  reason?: string;
  status: string;
  employee: { id: number; employee_code: string; full_name: string; khmer_name?: string };
  leave_type: { code: string; name_en: string; name_km?: string; color: string };
}

interface HolidayRow {
  id: number;
  name_en: string;
  name_km?: string;
  holiday_date: string;
}

interface CalendarPayload {
  events: LeaveRequestRow[];
  holidays: HolidayRow[];
  conflicts: { date: string; department_id: number; employees: string[] }[];
}

export default function LeavePage() {
  const { hasPermission } = useAuth();
  const { t, pickText } = useLocale();
  const canManage = hasPermission("leave.manage");
  const canApprove = hasPermission("leave.approve");

  const [tab, setTab] = useState<"requests" | "calendar" | "policies" | "holidays">("requests");
  const [types, setTypes] = useState<LeaveTypeRow[]>([]);
  const [requests, setRequests] = useState<LeaveRequestRow[]>([]);
  const [holidays, setHolidays] = useState<HolidayRow[]>([]);
  const [calendar, setCalendar] = useState<CalendarPayload | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [reqForm, setReqForm] = useState({
    leave_type_id: "",
    start_date: "2026-12-21",
    end_date: "2026-12-22",
    is_half_day: false,
    reason: "",
  });

  const [holidayForm, setHolidayForm] = useState({ name_en: "", name_km: "", holiday_date: "" });
  const [openModal, setOpenModal] = useState<null | "leave" | "holiday">(null);

  const loadAll = async () => {
    const now = new Date();
    const [lt, lr, hol, cal] = await Promise.all([
      apiRequest<{ data: LeaveTypeRow[] }>("/v1/leave/types"),
      apiRequest<{ data: LeaveRequestRow[] }>("/v1/leave/requests"),
      apiRequest<{ data: HolidayRow[] }>("/v1/leave/holidays"),
      apiRequest<CalendarPayload>(`/v1/leave/calendar?month=${now.getMonth() + 1}&year=${now.getFullYear()}`),
    ]);
    setTypes(lt.data);
    setRequests(lr.data);
    setHolidays(hol.data);
    setCalendar(cal);
    if (lt.data.length > 0 && !reqForm.leave_type_id) {
      setReqForm((prev) => ({ ...prev, leave_type_id: String(lt.data[0].id) }));
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadAll().catch((err) => {
        setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
      });
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submitLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      const res = await apiRequest<{ message: string }>("/v1/leave/requests", {
        method: "POST",
        body: JSON.stringify({
          ...reqForm,
          leave_type_id: Number(reqForm.leave_type_id),
        }),
      });
      setNotice(res.message);
      setReqForm((prev) => ({ ...prev, reason: "" }));
      setOpenModal(null);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to submit leave");
    }
  };

  const decide = async (id: number, decision: "approved" | "rejected") => {
    const res = await apiRequest<{ message: string }>(`/v1/leave/requests/${id}/decide`, {
      method: "POST",
      body: JSON.stringify({ decision }),
    });
    setNotice(res.message);
    await loadAll();
  };

  const runAccrual = async () => {
    const res = await apiRequest<{ message: string }>("/v1/leave/accrual/run", {
      method: "POST",
      body: JSON.stringify({ year: new Date().getFullYear() }),
    });
    setNotice(res.message);
    await loadAll();
  };

  const addHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest("/v1/leave/holidays", {
        method: "POST",
        body: JSON.stringify(holidayForm),
      });
      setHolidayForm({ name_en: "", name_km: "", holiday_date: "" });
      setOpenModal(null);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    }
  };

  const deleteHoliday = async (id: number) => {
    await apiRequest(`/v1/leave/holidays/${id}`, { method: "DELETE" });
    await loadAll();
  };

  return (
    <SubSidebarLayout
      title={t.leave.title}
      subtitle={t.leave.subtitle}
      actions={
        <>
          <button
            type="button"
            onClick={() => setOpenModal("leave")}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
          >
            <FiPlus className="w-4 h-4" />
            {t.leave.requestLeave}
          </button>
          {canManage && (
            <button
              onClick={runAccrual}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
            >
              <FiRefreshCw className="w-4 h-4" />
              {t.leave.runAccrual}
            </button>
          )}
        </>
      }
      items={[
        { key: "requests", label: t.leave.requests, icon: FiList, badge: requests.length },
        { key: "calendar", label: t.leave.calendar, icon: FiCalendar },
        { key: "policies", label: t.leave.policies, icon: FiFileText, badge: types.length },
        { key: "holidays", label: t.leave.holidays, icon: FiSun, badge: holidays.length },
      ]}
      activeKey={tab}
      onChange={setTab}
    >
      {notice && <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-sm text-emerald-700 dark:text-emerald-300">{notice}</div>}
      {error && <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300">{error}</div>}

      {tab === "requests" && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-left text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">{t.org.name}</th>
                  <th className="px-4 py-3">{t.leave.leaveType}</th>
                  <th className="px-4 py-3">{t.leave.startDate}</th>
                  <th className="px-4 py-3">{t.leave.days}</th>
                  <th className="px-4 py-3">{t.app.status}</th>
                  {canApprove && <th className="px-4 py-3">{t.app.actions}</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {requests.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3 font-medium">{r.employee?.full_name}</td>
                    <td className="px-4 py-3">{pickText(r.leave_type?.name_en, r.leave_type?.name_km)}</td>
                    <td className="px-4 py-3 text-xs font-mono">{r.start_date?.slice(0, 10)} → {r.end_date?.slice(0, 10)}</td>
                    <td className="px-4 py-3 font-semibold">{r.total_days}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                        {r.status}
                      </span>
                    </td>
                    {canApprove && (
                      <td className="px-4 py-3 flex gap-1.5">
                        {r.status.startsWith("pending") && (
                          <>
                            <button onClick={() => decide(r.id, "approved")} className="p-1.5 rounded-lg bg-emerald-600 text-white" title={t.app.approve}>
                              <FiCheck className="w-3.5 h-3.5" />
                            </button>
                            <button onClick={() => decide(r.id, "rejected")} className="p-1.5 rounded-lg bg-red-600 text-white" title={t.app.reject}>
                              <FiX className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "calendar" && calendar && (
        <div className="space-y-4">
          {calendar.conflicts.length > 0 ? (
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 space-y-2">
              <p className="font-bold text-sm text-amber-800 dark:text-amber-300 flex items-center gap-2">
                <FiAlertTriangle className="w-4 h-4" /> {t.leave.conflicts}
              </p>
              {calendar.conflicts.map((c, idx) => (
                <p key={idx} className="text-xs text-amber-700 dark:text-amber-300">
                  {c.date}: {c.employees.join(", ")}
                </p>
              ))}
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 text-sm text-emerald-700 dark:text-emerald-300">
              {t.leave.noConflicts}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {calendar.events.map((ev) => (
              <div key={ev.id} className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex justify-between items-center">
                <div>
                  <p className="font-semibold text-sm">{ev.employee?.full_name}</p>
                  <p className="text-xs text-slate-500">{pickText(ev.leave_type?.name_en, ev.leave_type?.name_km)} ({ev.status})</p>
                </div>
                <span className="text-xs font-mono text-slate-500">{ev.start_date?.slice(0, 10)} → {ev.end_date?.slice(0, 10)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "policies" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {types.map((lt) => (
            <div key={lt.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm">{pickText(lt.name_en, lt.name_km)}</span>
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: lt.color }} />
              </div>
              <p className="text-2xl font-bold text-blue-600">{lt.default_days_per_year} {t.leave.days}</p>
              <p className="text-xs font-mono text-slate-500">{lt.code}</p>
            </div>
          ))}
        </div>
      )}

      {tab === "holidays" && (
        <div className="space-y-4">
          {canManage && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setOpenModal("holiday")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
              >
                <FiPlus className="w-4 h-4" /> {t.leave.addHoliday}
              </button>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {holidays.map((h) => (
              <div key={h.id} className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex justify-between items-center gap-2">
                <span className="font-semibold text-sm">{pickText(h.name_en, h.name_km)}</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-slate-500">{h.holiday_date?.slice(0, 10)}</span>
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => void deleteHoliday(h.id)}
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

      <Modal open={openModal === "leave"} onClose={() => setOpenModal(null)} title={t.leave.requestLeave} maxWidth="md">
        <form onSubmit={submitLeave} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold mb-1">{t.leave.leaveType}</label>
            <select value={reqForm.leave_type_id} onChange={(e) => setReqForm({ ...reqForm, leave_type_id: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
              {types.map((lt) => (
                <option key={lt.id} value={lt.id}>{pickText(lt.name_en, lt.name_km)}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">{t.leave.startDate}</label>
              <input type="date" required value={reqForm.start_date} onChange={(e) => setReqForm({ ...reqForm, start_date: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{t.leave.endDate}</label>
              <input type="date" required value={reqForm.end_date} onChange={(e) => setReqForm({ ...reqForm, end_date: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{t.leave.reason}</label>
            <input placeholder={t.leave.reason} value={reqForm.reason} onChange={(e) => setReqForm({ ...reqForm, reason: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setOpenModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm">{t.app.cancel}</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">{t.leave.requestLeave}</button>
          </div>
        </form>
      </Modal>

      <Modal open={openModal === "holiday"} onClose={() => setOpenModal(null)} title={t.leave.addHoliday} maxWidth="md">
        <form onSubmit={addHoliday} className="space-y-3">
          <input required placeholder="Holiday (EN)" value={holidayForm.name_en} onChange={(e) => setHolidayForm({ ...holidayForm, name_en: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input placeholder="Holiday (ខ្មែរ)" value={holidayForm.name_km} onChange={(e) => setHolidayForm({ ...holidayForm, name_km: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input required type="date" value={holidayForm.holiday_date} onChange={(e) => setHolidayForm({ ...holidayForm, holiday_date: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setOpenModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm">{t.app.cancel}</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">{t.app.save}</button>
          </div>
        </form>
      </Modal>
    </SubSidebarLayout>
  );
}
