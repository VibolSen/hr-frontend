"use client";

import { useEffect, useState } from "react";
import { FiPlus, FiSave, FiShield } from "react-icons/fi";
import { apiRequest } from "@/lib/api";
import { useLocale } from "@/components/LocaleProvider";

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
  roles: { id: number; name: string; slug: string }[];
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
  const { t } = useLocale();
  const [tab, setTab] = useState<"roles" | "users" | "sso">("roles");
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [ssoProviders, setSsoProviders] = useState<SsoProviderRow[]>([]);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [selectedPermIds, setSelectedPermIds] = useState<number[]>([]);
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleDesc, setNewRoleDesc] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const loadAll = async () => {
    const [r, p, u, s] = await Promise.all([
      apiRequest<{ data: Role[] }>("/v1/rbac/roles"),
      apiRequest<{ data: Permission[] }>("/v1/rbac/permissions"),
      apiRequest<{ data: UserRow[] }>("/v1/rbac/users"),
      apiRequest<{ data: SsoProviderRow[] }>("/v1/rbac/sso-providers"),
    ]);
    setRoles(r.data);
    setPermissions(p.data);
    setUsers(u.data);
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
    const res = await apiRequest<{ message: string }>("/v1/rbac/roles", {
      method: "POST",
      body: JSON.stringify({ name: newRoleName, description: newRoleDesc }),
    });
    setNotice(res.message);
    setNewRoleName("");
    setNewRoleDesc("");
    await loadAll();
  };

  const assignRole = async (userId: number, roleId: number) => {
    const res = await apiRequest<{ message: string }>(`/v1/rbac/users/${userId}/roles`, {
      method: "PUT",
      body: JSON.stringify({ assignments: [{ role_id: roleId }] }),
    });
    setNotice(res.message);
    await loadAll();
  };

  const groupedPerms = permissions.reduce<Record<string, Permission[]>>((acc, p) => {
    acc[p.module] = acc[p.module] ?? [];
    acc[p.module].push(p);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <FiShield className="w-6 h-6 text-blue-600" />
          {t.rbac.title}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">{t.rbac.subtitle}</p>
      </div>

      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-sm text-emerald-700 dark:text-emerald-300">
          {notice}
        </div>
      )}

      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        {(["roles", "users", "sso"] as const).map((key) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold ${
              tab === key
                ? "bg-blue-600 text-white"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            {key === "roles" ? t.rbac.rolesTab : key === "users" ? t.rbac.usersTab : t.rbac.ssoTab}
          </button>
        ))}
      </div>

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

            <form
              onSubmit={createRole}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3"
            >
              <h3 className="font-semibold text-sm">{t.rbac.createRole}</h3>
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
              <button
                type="submit"
                className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold"
              >
                <FiPlus className="w-4 h-4" />
                {t.app.create}
              </button>
            </form>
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
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-left text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">{t.org.name}</th>
                <th className="px-4 py-3">{t.auth.email}</th>
                <th className="px-4 py-3">{t.app.language}</th>
                <th className="px-4 py-3">{t.rbac.roleName}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-medium">{u.name}</td>
                  <td className="px-4 py-3 text-slate-500">{u.email}</td>
                  <td className="px-4 py-3 uppercase text-xs font-semibold">{u.locale}</td>
                  <td className="px-4 py-3">
                    <select
                      value={u.roles[0]?.id ?? ""}
                      onChange={(e) => assignRole(u.id, Number(e.target.value))}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                    >
                      {roles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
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
    </div>
  );
}
