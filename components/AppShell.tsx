"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import {
  FiBarChart2,
  FiBookOpen,
  FiBriefcase,
  FiCalendar,
  FiCheckSquare,
  FiClipboard,
  FiClock,
  FiCpu,
  FiDollarSign,
  FiFileText,
  FiGlobe,
  FiHeart,
  FiHelpCircle,
  FiHome,
  FiLock,
  FiLogOut,
  FiMenu,
  FiMoon,
  FiShield,
  FiSun,
  FiTarget,
  FiUserCheck,
  FiUserPlus,
  FiUsers,
  FiX,
} from "react-icons/fi";
import { RiOrganizationChart } from "react-icons/ri";
import { AiAssistantWidget } from "@/components/AiAssistantWidget";
import { useAuth } from "@/components/AuthProvider";
import { useLocale } from "@/components/LocaleProvider";
import { useTheme } from "@/components/ThemeProvider";

export function AppShell({ children }: { children: ReactNode }) {
  const { user, loading, logout, hasPermission } = useAuth();
  const { locale, setLocale, t } = useLocale();
  const { theme, toggleTheme } = useTheme();
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t.app.loading}
          </p>
        </div>
      </div>
    );
  }

  const navItems = [
    { href: "/dashboard", label: t.nav.dashboard, icon: FiHome, show: true },
    {
      href: "/organization",
      label: t.nav.organization,
      icon: RiOrganizationChart,
      show: true,
    },
    {
      href: "/employees",
      label: t.nav.employees,
      icon: FiUsers,
      show: hasPermission("employees.view"),
    },
    { href: "/leave", label: t.nav.leave, icon: FiCalendar, show: true },
    { href: "/attendance", label: t.nav.attendance, icon: FiClock, show: true },
    { href: "/lifecycle", label: t.nav.lifecycle, icon: FiUserCheck, show: true },
    { href: "/documents", label: t.nav.documents, icon: FiFileText, show: true },
    { href: "/manager", label: t.nav.manager, icon: FiBriefcase, show: hasPermission("leave.approve") },
    { href: "/payroll", label: t.nav.payroll, icon: FiDollarSign, show: true },
    { href: "/recruitment", label: t.nav.recruitment, icon: FiUserPlus, show: hasPermission("employees.manage") },
    { href: "/performance", label: t.nav.performance, icon: FiTarget, show: true },
    { href: "/learning", label: t.nav.learning, icon: FiBookOpen, show: true },
    { href: "/engagement", label: t.nav.engagement, icon: FiHeart, show: true },
    { href: "/analytics", label: t.nav.analytics, icon: FiBarChart2, show: hasPermission("audit.view") },
    { href: "/compliance", label: t.nav.compliance, icon: FiCheckSquare, show: true },
    { href: "/integrations", label: t.nav.integrations, icon: FiCpu, show: hasPermission("rbac.view") },
    {
      href: "/helpdesk",
      label: t.nav.helpdesk,
      icon: FiHelpCircle,
      show: true,
    },
    {
      href: "/audit-logs",
      label: t.nav.auditLogs,
      icon: FiClipboard,
      show: hasPermission("audit.view"),
    },
    {
      href: "/roles",
      label: t.nav.roles,
      icon: FiShield,
      show: hasPermission("rbac.view"),
    },
    { href: "/security", label: t.nav.security, icon: FiLock, show: true },
  ].filter((item) => item.show);

  const handleLogout = async () => {
    await logout();
    router.replace("/login");
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 transform bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col transition-transform duration-200 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <Image
              src="/logo/HR.svg"
              alt={t.app.name}
              width={36}
              height={36}
              className="h-9 w-9 rounded-xl object-contain shrink-0"
              priority
            />
            <div>
              <p className="font-bold text-sm leading-tight">{t.app.name}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {t.app.subtitle}
              </p>
            </div>
          </Link>
          <button
            className="lg:hidden p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <FiX className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800">
          <div className="px-3 py-2 mb-2 rounded-xl bg-slate-50 dark:bg-slate-800/60">
            <p className="text-xs font-semibold truncate">{user.name}</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {user.email}
            </p>
            <div className="mt-1 flex flex-wrap gap-1">
              {user.roles.map((r) => (
                <span
                  key={r.id}
                  className="text-[10px] px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 font-medium"
                >
                  {r.name}
                </span>
              ))}
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
          >
            <FiLogOut className="w-4 h-4" />
            <span>{t.nav.logout}</span>
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-4 lg:px-6 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 sticky top-0 z-30">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Open menu"
          >
            <FiMenu className="w-5 h-5" />
          </button>

          <div className="hidden lg:block text-sm text-slate-500 dark:text-slate-400">
            {user.employee
              ? `${user.employee.employee_code} · ${user.employee.job_title}`
              : user.email}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {/* Bilingual EN / KM Switcher */}
            <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-100 dark:bg-slate-800">
              <FiGlobe className="w-3.5 h-3.5 mx-2 text-slate-500" />
              <button
                type="button"
                onClick={() => setLocale("en", true)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  locale === "en"
                    ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLocale("km", true)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  locale === "km"
                    ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                }`}
              >
                ខ្មែរ
              </button>
            </div>

            {/* Theme toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title={theme === "dark" ? t.app.lightMode : t.app.darkMode}
            >
              {theme === "dark" ? (
                <FiSun className="w-4 h-4 text-amber-400" />
              ) : (
                <FiMoon className="w-4 h-4 text-slate-600" />
              )}
            </button>
          </div>
        </header>

        <main id="main-content" className="flex-1 p-4 lg:p-6 max-w-7xl w-full mx-auto">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
            {children}
          </motion.div>
        </main>
        <AiAssistantWidget />
      </div>
    </div>
  );
}
