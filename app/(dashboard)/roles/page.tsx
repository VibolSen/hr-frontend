"use client";

import { useEffect, useState } from "react";
import { FiCopy, FiEdit2, FiKey, FiLogOut, FiPlus, FiRefreshCw, FiSave, FiSearch, FiShield, FiShieldOff, FiTrash2, FiUserPlus, FiUsers, FiX } from "react-icons/fi";
import { ApiError, apiRequest } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { useLocale } from "@/components/LocaleProvider";
import { SubSidebarLayout } from "@/components/SubSidebarLayout";
import { Modal } from "@/components/Modal";

interface Permission {
  id: number;
  module: string;
  action: string;
  slug: string;
  description: string;
}

interface Role {
  id: number;
  name: string;
  slug: string;
  description?: string;
  is_system: boolean;
  users_count: number;
  permissions: Permission[];
}

interface UserRow {
  id: number;
  name: string;
  email: string;
  locale: string;
  status: string;
  mfa_enabled?: boolean;
  must_change_password?: boolean;
  last_login_at?: string | null;
  tokens_count?: number;
  employee?: { id: number; employee_code: string; first_name?: string; last_name?: string; job_title: string } | null;
  roles: { id: number; name: string; slug: string }[];
}

interface UnlinkedEmployee {
  id: number;
  employee_code: string;
  first_name: string;
  last_name: string;
  job_title: string;
}

interface SsoProviderRow {
  id: number;
  name: string;
  driver: string;
  discovery_url?: string;
  redirect_uri?: string;
  enabled: boolean;
}

export default function RolesPage() {
  const { user: currentUser, hasPermission } = useAuth();
  const canManage = hasPermission("rbac.manage");
  const { t } = useLocale();
  const [tab, setTab] = useState<"roles" | "users" | "sso">("roles");
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [unlinkedEmployees, setUnlinkedEmployees] = useState<UnlinkedEmployee[]>([]);
  const [userSearch, setUserSearch] = useState("");
  const [userStatusFilter, setUserStatusFilter] = useState("");
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserRow | null>(null);
  const [userForm, setUserForm] = useState({
    name: "",
    email: "",
    password: "",
    locale: "en",
    status: "active",
    role_id: "",
    employee_id: "",
  });
  const [resetTarget, setResetTarget] = useState<UserRow | null>(null);
  const [resetForm, setResetForm] = useState({
    password: "",
    revoke_sessions: true,
    must_change_password: true,
  });
  const [copiedPwd, setCopiedPwd] = useState(false);
  const [ssoProviders, setSsoProviders] = useState<SsoProviderRow[]>([]);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [selectedPermIds, setSelectedPermIds] = useState<number[]>([]);
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleDesc, setNewRoleDesc] = useState("");
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = async () => {
    const [r, p, u, s] = await Promise.all([
      apiRequest<{ data: Role[] }>("/v1/rbac/roles"),
      apiRequest<{ data: Permission[] }>("/v1/rbac/permissions"),
      apiRequest<{ data: UserRow[]; unlinked_employees?: UnlinkedEmployee[] }>("/v1/rbac/users"),
      apiRequest<{ data: SsoProviderRow[] }>("/v1/rbac/sso-providers"),
    ]);
    setRoles(r.data);
    setPermissions(p.data);
    setUsers(u.data);
    setUnlinkedEmployees(u.unlinked_employees ?? []);
    setSsoProviders(s.data);
    if (r.data.length > 0 && !selectedRole) {
      setSelectedRole(r.data[0]);
      setSelectedPermIds(r.data[0].permissions.map((perm) => perm.id));
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadAll().catch(() => {});
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectRole = (role: Role) => {
    setSelectedRole(role);
    setSelectedPermIds(role.permissions.map((p) => p.id));
  };

  const togglePerm = (id: number) => {
    setSelectedPermIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const savePermissions = async () => {
    if (!selectedRole) return;
    const res = await apiRequest<{ message: string }>(`/v1/rbac/roles/${selectedRole.id}`, {
      method: "PUT",
      body: JSON.stringify({ permission_ids: selectedPermIds }),
    });
    setNotice(res.message);
    await loadAll();
  };

  const createRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await apiRequest<{ message: string }>("/v1/rbac/roles", {
        method: "POST",
        body: JSON.stringify({ name: newRoleName, description: newRoleDesc }),
      });
      setNotice(res.message);
      setNewRoleName("");
      setNewRoleDesc("");
      setRoleModalOpen(false);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    }
  };

  const assignRole = async (userId: number, roleId: number) => {
    setError(null);
    try {
      const res = await apiRequest<{ message: string }>(`/v1/rbac/users/${userId}/roles`, {
        method: "PUT",
        body: JSON.stringify({ assignments: [{ role_id: roleId }] }),
      });
      setNotice(res.message);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    }
  };

  const openCreateUser = () => {
    setError(null);
    setEditingUser(null);
    setUserForm({
      name: "",
      email: "",
      password: "",
      locale: "en",
      status: "active",
      role_id: roles[0] ? String(roles[0].id) : "",
      employee_id: "",
    });
    setUserModalOpen(true);
  };

  const openEditUser = (u: UserRow) => {
    setError(null);
    setEditingUser(u);
    setUserForm({
      name: u.name,
      email: u.email,
      password: "",
      locale: u.locale || "en",
      status: u.status || "active",
      role_id: u.roles[0] ? String(u.roles[0].id) : "",
      employee_id: u.employee ? String(u.employee.id) : "",
    });
    setUserModalOpen(true);
  };

  const generateStrongPassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%";
    let out = "";
    for (let i = 0; i < 14; i++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
  };

  const openResetPasswordModal = (u: UserRow) => {
    setError(null);
    setCopiedPwd(false);
    setResetTarget(u);
    setResetForm({
      password: generateStrongPassword(),
      revoke_sessions: true,
      must_change_password: true,
    });
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setError(null);
    try {
      const res = await apiRequest<{ message: string }>(`/v1/rbac/users/${resetTarget.id}/reset-password`, {
        method: "POST",
        body: JSON.stringify(resetForm),
      });
      setNotice(res.message);
      setResetTarget(null);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    }
  };

  const handleResetMfa = async (u: UserRow) => {
    setError(null);
    try {
      const res = await apiRequest<{ message: string }>(`/v1/rbac/users/${u.id}/reset-mfa`, {
        method: "POST",
      });
      setNotice(res.message);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    }
  };

  const handleRevokeUserSessions = async (u: UserRow) => {
    setError(null);
    try {
      const res = await apiRequest<{ message: string }>(`/v1/rbac/users/${u.id}/revoke-sessions`, {
        method: "POST",
      });
      setNotice(res.message);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    }
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const payload: Record<string, unknown> = {
        name: userForm.name,
        email: userForm.email,
        locale: userForm.locale,
        status: userForm.status,
        role_id: userForm.role_id ? Number(userForm.role_id) : null,
        employee_id: userForm.employee_id ? Number(userForm.employee_id) : null,
      };
      if (userForm.password) payload.password = userForm.password;

      const res = editingUser
        ? await apiRequest<{ message: string }>(`/v1/rbac/users/${editingUser.id}`, {
            method: "PUT",
            body: JSON.stringify(payload),
          })
        : await apiRequest<{ message: string }>("/v1/rbac/users", {
            method: "POST",
            body: JSON.stringify(payload),
          });
      setNotice(res.message);
      setUserModalOpen(false);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    }
  };

  const toggleUserStatus = async (u: UserRow) => {
    setError(null);
    try {
      const nextStatus = u.status === "active" ? "inactive" : "active";
      const res = await apiRequest<{ message: string }>(`/v1/rbac/users/${u.id}`, {
        method: "PUT",
        body: JSON.stringify({ status: nextStatus }),
      });
      setNotice(res.message);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    }
  };

  const deleteUser = async (u: UserRow) => {
    setError(null);
    try {
      const res = await apiRequest<{ message: string }>(`/v1/rbac/users/${u.id}`, {
        method: "DELETE",
      });
      setNotice(res.message);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.app.errorGeneric);
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    const matchesQ = !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    const matchesStatus = !userStatusFilter || u.status === userStatusFilter;
    return matchesQ && matchesStatus;
  });

  const groupedPerms = permissions.reduce<Record<string, Permission[]>>((acc, p) => {
    acc[p.module] = acc[p.module] ?? [];
    acc[p.module].push(p);
    return acc;
  }, {});

  return (
    <SubSidebarLayout
      title={t.rbac.title}
      subtitle={t.rbac.subtitle}
      items={[
        { key: "roles", label: t.rbac.rolesTab, icon: FiShield, badge: roles.length },
        { key: "users", label: t.rbac.usersTab, icon: FiUsers, badge: users.length },
        { key: "sso", label: t.rbac.ssoTab, icon: FiKey, badge: ssoProviders.length },
      ]}
      activeKey={tab}
      onChange={setTab}
    >
      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-sm text-emerald-700 dark:text-emerald-300">
          {notice}
        </div>
      )}
      {error && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {tab === "roles" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-4">
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-2">
              {roles.map((r) => (
                <button
                  key={r.id}
                  onClick={() => handleSelectRole(r)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-colors ${
                    selectedRole?.id === r.id
                      ? "bg-blue-600 text-white"
                      : "hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">{r.name}</span>
                    <span className="text-xs opacity-75">{r.users_count} users</span>
                  </div>
                  <p className="text-xs opacity-75 truncate">{r.description}</p>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setRoleModalOpen(true)}
              className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
            >
              <FiPlus className="w-4 h-4" />
              {t.rbac.createRole}
            </button>

            <Modal
              open={roleModalOpen}
              onClose={() => setRoleModalOpen(false)}
              title={t.rbac.createRole}
              maxWidth="md"
            >
              <form onSubmit={createRole} className="space-y-3">
                <input
                  required
                  placeholder={t.rbac.roleName}
                  value={newRoleName}
                  onChange={(e) => setNewRoleName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
                <input
                  placeholder={t.rbac.description}
                  value={newRoleDesc}
                  onChange={(e) => setNewRoleDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
                <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setRoleModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm"
                  >
                    {t.app.cancel}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
                  >
                    {t.app.create}
                  </button>
                </div>
              </form>
            </Modal>
          </div>

          <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-bold text-lg">{selectedRole?.name}</h2>
                <p className="text-xs text-slate-500">{selectedRole?.description}</p>
              </div>
              <button
                onClick={savePermissions}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
              >
                <FiSave className="w-4 h-4" />
                {t.rbac.savePermissions}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(groupedPerms).map(([module, perms]) => (
                <div
                  key={module}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-2"
                >
                  <p className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                    {module}
                  </p>
                  {perms.map((p) => (
                    <label key={p.id} className="flex items-start gap-2.5 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedPermIds.includes(p.id)}
                        onChange={() => togglePerm(p.id)}
                        className="mt-1 rounded border-slate-300"
                      />
                      <span>
                        <span className="font-medium block">{p.slug}</span>
                        <span className="text-xs text-slate-500">{p.description}</span>
                      </span>
                    </label>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "users" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
              <div className="relative flex-1 max-w-sm">
                <FiSearch className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder={t.app.search}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>
              <select
                value={userStatusFilter}
                onChange={(e) => setUserStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              >
                <option value="">{t.pagination.allStatuses}</option>
                <option value="active">{t.enums.active}</option>
                <option value="inactive">{t.userMgmt.inactive}</option>
              </select>
            </div>
            {canManage && (
              <button
                type="button"
                onClick={openCreateUser}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
              >
                <FiUserPlus className="w-4 h-4" /> {t.userMgmt.addUser}
              </button>
            )}
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-left text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">{t.org.name}</th>
                  <th className="px-4 py-3">{t.auth.email}</th>
                  <th className="px-4 py-3">{t.app.status}</th>
                  <th className="px-4 py-3">{t.userMgmt.lastLogin}</th>
                  <th className="px-4 py-3">{t.rbac.roleName}</th>
                  {canManage && <th className="px-4 py-3 text-right">{t.app.actions}</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredUsers.map((u) => {
                  const isSelf = currentUser?.id === u.id;
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{u.name}</span>
                          {isSelf && (
                            <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 text-[10px] font-semibold">
                              {t.userMgmt.you}
                            </span>
                          )}
                          {u.mfa_enabled && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 text-[10px] font-semibold">
                              {t.userMgmt.mfaOn}
                            </span>
                          )}
                        </div>
                        {u.employee && (
                          <p className="text-xs font-mono text-slate-400">{u.employee.employee_code} · {u.employee.job_title}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-500">{u.email}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                            u.status === "active"
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                              : "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
                          }`}
                        >
                          {u.status === "active" ? t.enums.active : t.userMgmt.inactive}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        <p className="font-mono">
                          {u.last_login_at ? u.last_login_at.slice(0, 16).replace("T", " ") : t.userMgmt.never}
                        </p>
                        <p className="text-[11px] uppercase text-slate-400">
                          {u.locale} · {u.tokens_count ?? 0} {t.settings.sessionsTab}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          disabled={!canManage}
                          value={u.roles[0]?.id ?? ""}
                          onChange={(e) => void assignRole(u.id, Number(e.target.value))}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                        >
                          {roles.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      {canManage && (
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openResetPasswordModal(u)}
                              title={t.userMgmt.resetPassword}
                              aria-label={t.userMgmt.resetPassword}
                              className="p-1.5 rounded-lg text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40"
                            >
                              <FiKey className="w-3.5 h-3.5" />
                            </button>
                            {u.mfa_enabled && (
                              <button
                                type="button"
                                onClick={() => void handleResetMfa(u)}
                                title={t.userMgmt.resetMfa}
                                aria-label={t.userMgmt.resetMfa}
                                className="p-1.5 rounded-lg text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                              >
                                <FiShieldOff className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {!isSelf && (u.tokens_count ?? 0) > 0 && (
                              <button
                                type="button"
                                onClick={() => void handleRevokeUserSessions(u)}
                                title={t.userMgmt.forceLogout}
                                aria-label={t.userMgmt.forceLogout}
                                className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                <FiLogOut className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openEditUser(u)}
                              title={t.app.edit}
                              aria-label={t.app.edit}
                              className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              <FiEdit2 className="w-3.5 h-3.5" />
                            </button>
                            {!isSelf && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => void toggleUserStatus(u)}
                                  className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                                >
                                  {u.status === "active" ? t.userMgmt.suspend : t.userMgmt.activate}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void deleteUser(u)}
                                  aria-label={t.app.delete}
                                  className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                                >
                                  <FiTrash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {userModalOpen && (
            <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
              <form
                onSubmit={handleSaveUser}
                className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-base">
                    {editingUser ? t.userMgmt.editUser : t.userMgmt.addUser}
                  </h3>
                  <button type="button" onClick={() => setUserModalOpen(false)} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                    <FiX className="w-4 h-4" />
                  </button>
                </div>
                <input
                  required
                  placeholder={t.auth.fullName}
                  value={userForm.name}
                  onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
                <input
                  required
                  type="email"
                  placeholder={t.auth.email}
                  value={userForm.email}
                  onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
                <input
                  type="password"
                  required={!editingUser}
                  minLength={8}
                  placeholder={editingUser ? t.userMgmt.passwordOptional : t.auth.password}
                  value={userForm.password}
                  onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                />
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={userForm.role_id}
                    onChange={(e) => setUserForm({ ...userForm, role_id: e.target.value })}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  >
                    {roles.map((r) => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                  </select>
                  <select
                    value={userForm.locale}
                    onChange={(e) => setUserForm({ ...userForm, locale: e.target.value })}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  >
                    <option value="en">EN</option>
                    <option value="km">ខ្មែរ</option>
                  </select>
                  <select
                    value={userForm.status}
                    onChange={(e) => setUserForm({ ...userForm, status: e.target.value })}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  >
                    <option value="active">{t.enums.active}</option>
                    <option value="inactive">{t.userMgmt.inactive}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1 text-slate-500">
                    {t.userMgmt.linkEmployee}
                  </label>
                  <select
                    value={userForm.employee_id}
                    onChange={(e) => setUserForm({ ...userForm, employee_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  >
                    <option value="">{t.userMgmt.noEmployeeLink}</option>
                    {editingUser?.employee && (
                      <option value={editingUser.employee.id}>
                        {editingUser.employee.employee_code} — {editingUser.employee.job_title}
                      </option>
                    )}
                    {unlinkedEmployees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.employee_code} — {emp.first_name} {emp.last_name} ({emp.job_title})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setUserModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold">
                    {t.app.cancel}
                  </button>
                  <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">
                    {t.app.save}
                  </button>
                </div>
              </form>
            </div>
          )}

          {resetTarget && (
            <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
              <form
                onSubmit={handleResetPassword}
                className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-base flex items-center gap-2">
                      <FiKey className="w-4 h-4 text-amber-600" /> {t.userMgmt.resetPassword}
                    </h3>
                    <p className="text-xs text-slate-500">{resetTarget.name} ({resetTarget.email})</p>
                  </div>
                  <button type="button" onClick={() => setResetTarget(null)} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                    <FiX className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex gap-2">
                  <input
                    required
                    minLength={8}
                    value={resetForm.password}
                    onChange={(e) => {
                      setCopiedPwd(false);
                      setResetForm({ ...resetForm, password: e.target.value });
                    }}
                    className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setCopiedPwd(false);
                      setResetForm({ ...resetForm, password: generateStrongPassword() });
                    }}
                    title={t.userMgmt.generatePassword}
                    className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <FiRefreshCw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard.writeText(resetForm.password);
                      setCopiedPwd(true);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <FiCopy className="w-3.5 h-3.5" /> {copiedPwd ? t.userMgmt.copied : t.userMgmt.copyPassword}
                  </button>
                </div>

                <div className="space-y-2 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={resetForm.revoke_sessions}
                      onChange={(e) => setResetForm({ ...resetForm, revoke_sessions: e.target.checked })}
                      className="accent-blue-600"
                    />
                    <span>{t.userMgmt.revokeSessions}</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={resetForm.must_change_password}
                      onChange={(e) => setResetForm({ ...resetForm, must_change_password: e.target.checked })}
                      className="accent-blue-600"
                    />
                    <span>{t.userMgmt.mustChangePassword}</span>
                  </label>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setResetTarget(null)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold">
                    {t.app.cancel}
                  </button>
                  <button type="submit" className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold">
                    {t.userMgmt.resetPassword}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {tab === "sso" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ssoProviders.map((p) => (
            <div
              key={p.id}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-2"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-bold">{p.name}</h3>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  {p.enabled ? "Enabled" : "Disabled"}
                </span>
              </div>
              <p className="text-xs text-slate-500">Driver: {p.driver.toUpperCase()}</p>
              <p className="text-xs text-slate-500 break-all">Redirect: {p.redirect_uri}</p>
            </div>
          ))}
        </div>
      )}
    </SubSidebarLayout>
  );
}
