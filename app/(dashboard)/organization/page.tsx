"use client";

import { useEffect, useState } from "react";
import { FiBriefcase, FiDollarSign, FiMapPin, FiPlus, FiTrash2, FiUsers } from "react-icons/fi";
import { RiOrganizationChart } from "react-icons/ri";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { useLocale } from "@/components/LocaleProvider";
import { SubSidebarLayout } from "@/components/SubSidebarLayout";
import { Modal } from "@/components/Modal";

interface OrgNode {
  id: number;
  employee_code: string;
  full_name: string;
  khmer_name?: string | null;
  job_title: string;
  grade?: string | null;
  department?: string | null;
  location?: string | null;
  children: OrgNode[];
}

interface DepartmentRow {
  id: number;
  code: string;
  name: string;
  description?: string;
  employees_count: number;
  teams_count: number;
  location?: { id: number; name: string } | null;
  cost_center?: { id: number; name: string } | null;
  head?: { id: number; name: string } | null;
}

interface LocationRow {
  id: number;
  code: string;
  name: string;
  city?: string;
  country: string;
  timezone: string;
  currency: string;
  employees_count: number;
}

interface CostCenterRow {
  id: number;
  code: string;
  name: string;
  annual_budget: string;
  currency: string;
  departments_count: number;
}

interface TeamRow {
  id: number;
  code: string;
  name: string;
  employees_count: number;
  department?: { id: number; name: string } | null;
  lead?: { id: number; name: string } | null;
}

function OrgTreeNode({ node }: { node: OrgNode }) {
  return (
    <div className="space-y-3">
      <div className="inline-flex flex-col p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xs min-w-[230px]">
        <div className="flex items-center justify-between gap-2">
          <span className="font-bold text-sm">{node.full_name}</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 font-mono">
            {node.employee_code}
          </span>
        </div>
        {node.khmer_name && (
          <span className="text-xs text-slate-500">{node.khmer_name}</span>
        )}
        <span className="text-xs font-medium text-blue-600 dark:text-blue-400 mt-1">
          {node.job_title}
        </span>
        <span className="text-[11px] text-slate-500 mt-0.5">
          {node.department ?? "—"} · {node.location ?? "—"}
        </span>
      </div>
      {node.children.length > 0 && (
        <div className="pl-6 ml-4 border-l-2 border-slate-200 dark:border-slate-700 space-y-3">
          {node.children.map((child) => (
            <OrgTreeNode key={child.id} node={child} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function OrganizationPage() {
  const { hasPermission } = useAuth();
  const { t } = useLocale();
  const canManage = hasPermission("organization.manage");

  const [tab, setTab] = useState<"chart" | "departments" | "teams" | "locations" | "cost_centers">("chart");
  const [tree, setTree] = useState<OrgNode[]>([]);
  const [departments, setDepartments] = useState<DepartmentRow[]>([]);
  const [teams, setTeams] = useState<TeamRow[]>([]);
  const [locations, setLocations] = useState<LocationRow[]>([]);
  const [costCenters, setCostCenters] = useState<CostCenterRow[]>([]);

  const [deptForm, setDeptForm] = useState({ code: "", name: "", description: "", location_id: "" });
  const [locForm, setLocForm] = useState({ code: "", name: "", city: "", country: "Cambodia" });
  const [ccForm, setCcForm] = useState({ code: "", name: "", annual_budget: "100000" });
  const [teamForm, setTeamForm] = useState({ code: "", name: "", department_id: "" });
  const [openModal, setOpenModal] = useState<null | "department" | "team" | "location" | "cost_center">(null);

  const loadAll = async () => {
    const [chart, d, tm, l, c] = await Promise.all([
      apiRequest<{ reporting_tree: OrgNode[] }>("/v1/organization/org-chart"),
      apiRequest<{ data: DepartmentRow[] }>("/v1/organization/departments"),
      apiRequest<{ data: TeamRow[] }>("/v1/organization/teams"),
      apiRequest<{ data: LocationRow[] }>("/v1/organization/locations"),
      apiRequest<{ data: CostCenterRow[] }>("/v1/organization/cost-centers"),
    ]);
    setTree(chart.reporting_tree);
    setDepartments(d.data);
    setTeams(tm.data);
    setLocations(l.data);
    setCostCenters(c.data);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadAll().catch(() => {});
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const createDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest("/v1/organization/departments", {
      method: "POST",
      body: JSON.stringify({
        ...deptForm,
        location_id: deptForm.location_id ? Number(deptForm.location_id) : null,
      }),
    });
    setDeptForm({ code: "", name: "", description: "", location_id: "" });
    setOpenModal(null);
    await loadAll();
  };

  const createLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest("/v1/organization/locations", {
      method: "POST",
      body: JSON.stringify(locForm),
    });
    setLocForm({ code: "", name: "", city: "", country: "Cambodia" });
    setOpenModal(null);
    await loadAll();
  };

  const createCostCenter = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest("/v1/organization/cost-centers", {
      method: "POST",
      body: JSON.stringify({ ...ccForm, annual_budget: Number(ccForm.annual_budget) }),
    });
    setCcForm({ code: "", name: "", annual_budget: "100000" });
    setOpenModal(null);
    await loadAll();
  };

  const createTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest("/v1/organization/teams", {
      method: "POST",
      body: JSON.stringify({ ...teamForm, department_id: Number(teamForm.department_id) }),
    });
    setTeamForm({ code: "", name: "", department_id: "" });
    setOpenModal(null);
    await loadAll();
  };

  const deleteOrgItem = async (resource: "departments" | "teams" | "locations" | "cost-centers", id: number) => {
    await apiRequest(`/v1/organization/${resource}/${id}`, { method: "DELETE" });
    await loadAll();
  };

  const tabs = [
    { key: "chart" as const, label: t.org.orgChart, icon: RiOrganizationChart },
    { key: "departments" as const, label: t.org.departments, icon: FiBriefcase, badge: departments.length },
    { key: "teams" as const, label: t.org.teams, icon: FiUsers, badge: teams.length },
    { key: "locations" as const, label: t.org.locations, icon: FiMapPin, badge: locations.length },
    { key: "cost_centers" as const, label: t.org.costCenters, icon: FiDollarSign, badge: costCenters.length },
  ];

  return (
    <SubSidebarLayout
      title={t.org.title}
      subtitle={t.org.subtitle}
      items={tabs}
      activeKey={tab}
      onChange={setTab}
    >

      {tab === "chart" && (
        <div className="rounded-2xl bg-slate-100/70 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-6 overflow-x-auto space-y-4">
          {tree.length === 0 ? (
            <p className="text-sm text-slate-500">{t.app.noData}</p>
          ) : (
            tree.map((node) => <OrgTreeNode key={node.id} node={node} />)
          )}
        </div>
      )}

      {tab === "departments" && (
        <div className="space-y-4">
          {canManage && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setOpenModal("department")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
              >
                <FiPlus className="w-4 h-4" /> {t.org.addDepartment}
              </button>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {departments.map((d) => (
              <div key={d.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold">{d.name}</span>
                  <span className="text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono">{d.code}</span>
                </div>
                <p className="text-xs text-slate-500">{d.description || "—"}</p>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-4">
                    <span className="flex items-center gap-1"><FiUsers className="w-3.5 h-3.5" /> {d.employees_count} {t.org.members}</span>
                    <span className="flex items-center gap-1"><FiMapPin className="w-3.5 h-3.5" /> {d.location?.name ?? "—"}</span>
                  </div>
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => void deleteOrgItem("departments", d.id)}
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

      {tab === "teams" && (
        <div className="space-y-4">
          {canManage && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setOpenModal("team")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
              >
                <FiPlus className="w-4 h-4" /> {t.org.addTeam}
              </button>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {teams.map((tm) => (
              <div key={tm.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="flex justify-between items-center mb-1">
                  <span className="font-bold">{tm.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-slate-500">{tm.code}</span>
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => void deleteOrgItem("teams", tm.id)}
                        aria-label={t.app.delete}
                        className="p-1 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                      >
                        <FiTrash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-xs text-slate-500">{tm.department?.name} · {tm.employees_count} {t.org.members}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "locations" && (
        <div className="space-y-4">
          {canManage && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setOpenModal("location")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
              >
                <FiPlus className="w-4 h-4" /> {t.org.addLocation}
              </button>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {locations.map((l) => (
              <div key={l.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="flex justify-between items-center mb-1">
                  <span className="font-bold">{l.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-slate-500">{l.code}</span>
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => void deleteOrgItem("locations", l.id)}
                        aria-label={t.app.delete}
                        className="p-1 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                      >
                        <FiTrash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-xs text-slate-500">{l.city}, {l.country} · {l.timezone} ({l.currency})</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "cost_centers" && (
        <div className="space-y-4">
          {canManage && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setOpenModal("cost_center")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
              >
                <FiPlus className="w-4 h-4" /> {t.org.addCostCenter}
              </button>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {costCenters.map((cc) => (
              <div key={cc.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="flex justify-between items-center mb-1">
                  <span className="font-bold">{cc.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-slate-500">{cc.code}</span>
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => void deleteOrgItem("cost-centers", cc.id)}
                        aria-label={t.app.delete}
                        className="p-1 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                      >
                        <FiTrash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-lg font-bold text-blue-600 dark:text-blue-400">
                  ${Number(cc.annual_budget).toLocaleString()} {cc.currency}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal open={openModal === "department"} onClose={() => setOpenModal(null)} title={t.org.addDepartment} maxWidth="md">
        <form onSubmit={createDepartment} className="space-y-3">
          <input required placeholder={t.org.code} value={deptForm.code} onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input required placeholder={t.org.name} value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <select value={deptForm.location_id} onChange={(e) => setDeptForm({ ...deptForm, location_id: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
            <option value="">{t.org.locations}</option>
            {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
          <input placeholder={t.rbac.description} value={deptForm.description} onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setOpenModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm">{t.app.cancel}</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">{t.app.save}</button>
          </div>
        </form>
      </Modal>

      <Modal open={openModal === "team"} onClose={() => setOpenModal(null)} title={t.org.addTeam} maxWidth="md">
        <form onSubmit={createTeam} className="space-y-3">
          <input required placeholder={t.org.code} value={teamForm.code} onChange={(e) => setTeamForm({ ...teamForm, code: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input required placeholder={t.org.name} value={teamForm.name} onChange={(e) => setTeamForm({ ...teamForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <select required value={teamForm.department_id} onChange={(e) => setTeamForm({ ...teamForm, department_id: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
            <option value="">{t.org.departments}</option>
            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setOpenModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm">{t.app.cancel}</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">{t.app.save}</button>
          </div>
        </form>
      </Modal>

      <Modal open={openModal === "location"} onClose={() => setOpenModal(null)} title={t.org.addLocation} maxWidth="md">
        <form onSubmit={createLocation} className="space-y-3">
          <input required placeholder={t.org.code} value={locForm.code} onChange={(e) => setLocForm({ ...locForm, code: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input required placeholder={t.org.name} value={locForm.name} onChange={(e) => setLocForm({ ...locForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input placeholder={t.org.city} value={locForm.city} onChange={(e) => setLocForm({ ...locForm, city: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input placeholder={t.org.country} value={locForm.country} onChange={(e) => setLocForm({ ...locForm, country: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setOpenModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm">{t.app.cancel}</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">{t.app.save}</button>
          </div>
        </form>
      </Modal>

      <Modal open={openModal === "cost_center"} onClose={() => setOpenModal(null)} title={t.org.addCostCenter} maxWidth="md">
        <form onSubmit={createCostCenter} className="space-y-3">
          <input required placeholder={t.org.code} value={ccForm.code} onChange={(e) => setCcForm({ ...ccForm, code: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input required placeholder={t.org.name} value={ccForm.name} onChange={(e) => setCcForm({ ...ccForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <input required type="number" placeholder={t.org.budget} value={ccForm.annual_budget} onChange={(e) => setCcForm({ ...ccForm, annual_budget: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm" />
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={() => setOpenModal(null)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm">{t.app.cancel}</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">{t.app.save}</button>
          </div>
        </form>
      </Modal>
    </SubSidebarLayout>
  );
}
