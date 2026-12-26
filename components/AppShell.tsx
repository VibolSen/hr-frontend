"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import {
  FiBarChart2,
  FiBell,
  FiBookOpen,
  FiBox,
  FiBriefcase,
  FiCalendar,
  FiCheckSquare,
  FiChevronDown,
  FiChevronsLeft,
  FiChevronsRight,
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
  FiSearch,
  FiSettings,
  FiShield,
  FiSun,
  FiTarget,
  FiUser,
  FiUserCheck,
  FiUserPlus,
  FiUsers,
  FiX,
} from "react-icons/fi";
import { RiOrganizationChart } from "react-icons/ri";
import { AiAssistantWidget } from "@/components/AiAssistantWidget";
import { CommandPalette } from "@/components/CommandPalette";
import { useAuth } from "@/components/AuthProvider";
import { useLocale } from "@/components/LocaleProvider";
import { useTheme } from "@/components/ThemeProvider";
import { apiRequest } from "@/lib/api";

interface NotificationItem {
  id: number;
  title_en: string;
  title_km?: string;
  body_en: string;
  body_km?: string;
  read_at?: string | null;
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user, loading, logout, hasPermission } = useAuth();
  const { locale, setLocale, t, pickText } = useLocale();
  const { theme, toggleTheme } = useTheme();
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("hrm_sidebar_collapsed") === "1";
  });
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
  const [unreadCount, setUnreadCount] = useState(0);

  const toggleSidebarCollapsed = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        localStorage.setItem("hrm_sidebar_collapsed", next ? "1" : "0");
      }
      return next;
    });
  };

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    const timer = setTimeout(() => {
      apiRequest<{ unread_count: number; data: NotificationItem[] }>("/v1/notifications")
        .then((res) => {
          setNotifications(res.data);
          setUnreadCount(res.unread_count);
        })
        .catch(() => {});
    }, 0);
    return () => clearTimeout(timer);
  }, [user]);

  const markRead = async (id: number) => {
    await apiRequest(`/v1/notifications/${id}/read`, { method: "POST" }).catch(() => {});
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read_at: new Date().toISOString() } : n))
    );
    setUnreadCount((c) => Math.max(0, c - 1));
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-3">
          <Image src="/logo/HR.svg" alt="HRM System" width={48} height={48} className="animate-pulse" priority />
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
            {t.app.loading}
          </p>
        </div>
      </div>
    );
  }

  const navGroups = [
    {
      label: t.nav.groupWorkspace,
      items: [
        { href: "/dashboard", label: t.nav.dashboard, icon: FiHome, show: true },
        { href: "/manager", label: t.nav.manager, icon: FiBriefcase, show: hasPermission("leave.approve") },
        { href: "/helpdesk", label: t.nav.helpdesk, icon: FiHelpCircle, show: true },
      ],
    },
    {
      label: t.nav.groupPeople,
      items: [
        { href: "/organization", label: t.nav.organization, icon: RiOrganizationChart, show: true },
        { href: "/employees", label: t.nav.employees, icon: FiUsers, show: hasPermission("employees.view") },
        { href: "/lifecycle", label: t.nav.lifecycle, icon: FiUserCheck, show: true },
        { href: "/assets", label: t.nav.assets, icon: FiBox, show: true },
        { href: "/documents", label: t.nav.documents, icon: FiFileText, show: true },
      ],
    },
    {
      label: t.nav.groupTimePay,
      items: [
        { href: "/leave", label: t.nav.leave, icon: FiCalendar, show: true },
        { href: "/attendance", label: t.nav.attendance, icon: FiClock, show: true },
        { href: "/payroll", label: t.nav.payroll, icon: FiDollarSign, show: true },
      ],
    },
    {
      label: t.nav.groupTalent,
      items: [
        { href: "/recruitment", label: t.nav.recruitment, icon: FiUserPlus, show: hasPermission("employees.manage") },
        { href: "/performance", label: t.nav.performance, icon: FiTarget, show: true },
        { href: "/learning", label: t.nav.learning, icon: FiBookOpen, show: true },
        { href: "/engagement", label: t.nav.engagement, icon: FiHeart, show: true },
      ],
    },
    {
      label: t.nav.groupAdmin,
      items: [
        { href: "/analytics", label: t.nav.analytics, icon: FiBarChart2, show: hasPermission("audit.view") },
        { href: "/compliance", label: t.nav.compliance, icon: FiCheckSquare, show: true },
        { href: "/integrations", label: t.nav.integrations, icon: FiCpu, show: hasPermission("rbac.view") },
        { href: "/audit-logs", label: t.nav.auditLogs, icon: FiClipboard, show: hasPermission("audit.view") },
        { href: "/roles", label: t.nav.roles, icon: FiShield, show: hasPermission("rbac.view") },
        { href: "/settings", label: t.nav.settings, icon: FiSettings, show: true },
      ],
    },
  ]
    .map((group) => ({
      ...group,
      items: group.items.filter((i) => i.show),
    }))
    .filter((group) => group.items.length > 0);

  const allItems = navGroups.flatMap((g) => g.items);
  const currentNav = allItems.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
  );

  const initials = user.name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = async () => {
    await logout();
    router.replace("/login");
  };

  return (
    <div className="min-h-screen flex bg-slate-100/80 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-blue-600 focus:text-white focus:text-sm"
      >
        Skip to content
      </a>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky lg:top-0 lg:h-screen inset-y-0 left-0 z-50 w-68 ${
          sidebarCollapsed ? "lg:w-20" : "lg:w-68"
        } transform bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800/80 flex flex-col transition-all duration-200 shadow-xl lg:shadow-none ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Brand Header */}
        <div
          className={`h-16 px-5 ${
            sidebarCollapsed ? "lg:px-0 lg:justify-center" : ""
          } flex items-center justify-between border-b border-slate-200/70 dark:border-slate-800/80 shrink-0`}
        >
          <Link
            href="/dashboard"
            title={t.app.name}
            className="flex items-center gap-3 group"
          >
            <div className="h-9 w-9 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-100 dark:border-blue-900/50 flex items-center justify-center p-1 transition-transform group-hover:scale-105 shrink-0">
              <Image
                src="/logo/HR.svg"
                alt={t.app.name}
                width={32}
                height={32}
                className="h-7 w-7 object-contain"
                priority
              />
            </div>
            <div className={sidebarCollapsed ? "lg:hidden" : ""}>
              <p className="font-bold text-sm leading-tight tracking-tight">{t.app.name}</p>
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

        {/* Grouped Navigation */}
        <nav className={`flex-1 ${sidebarCollapsed ? "px-3 lg:px-2.5" : "px-3"} py-4 space-y-5 overflow-y-auto`}>
          {navGroups.map((group, idx) => (
            <div key={group.label} className="space-y-1">
              {sidebarCollapsed && idx > 0 && (
                <div className="hidden lg:block h-px bg-slate-200/70 dark:bg-slate-800/80 mx-2 mb-2.5" />
              )}
              <p
                className={`px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5 ${
                  sidebarCollapsed ? "lg:hidden" : ""
                }`}
              >
                {group.label}
              </p>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    title={sidebarCollapsed ? item.label : undefined}
                    aria-label={item.label}
                    className={`flex items-center gap-3 px-3 py-2 ${
                      sidebarCollapsed ? "lg:justify-center lg:px-0 lg:py-2.5" : ""
                    } rounded-xl text-[13px] font-medium transition-all ${
                      active
                        ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm shadow-blue-600/20"
                        : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    <Icon
                      className={`shrink-0 ${
                        sidebarCollapsed ? "w-4 h-4 lg:w-[18px] lg:h-[18px]" : "w-4 h-4"
                      } ${active ? "text-white" : "text-slate-400 dark:text-slate-500"}`}
                    />
                    <span className={`truncate ${sidebarCollapsed ? "lg:hidden" : ""}`}>
                      {item.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-4 lg:px-8 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Open menu"
            >
              <FiMenu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={toggleSidebarCollapsed}
              className="hidden lg:inline-flex items-center justify-center p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {sidebarCollapsed ? (
                <FiChevronsRight className="w-4 h-4" />
              ) : (
                <FiChevronsLeft className="w-4 h-4" />
              )}
            </button>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {currentNav?.label ?? t.app.name}
              </h2>
              {user.employee && (
                <p className="hidden sm:block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {user.employee.employee_code} · {user.employee.job_title}
                  {user.employee.department ? ` · ${user.employee.department.name}` : ""}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 ml-auto">
            {/* Global Quick Search (Ctrl+K) */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs text-slate-500 dark:text-slate-400 transition-colors"
              title="Ctrl+K"
            >
              <FiSearch className="w-3.5 h-3.5" />
              <span>{t.phase8.quickSearchShortcut}</span>
              <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-[10px]">
                Ctrl+K
              </kbd>
            </button>

            {/* Notification Bell Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label={t.nav.notifications}
                className="relative p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <FiBell className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 min-w-4 px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-3 space-y-2 z-50">
                  <div className="flex items-center justify-between px-1 pb-1.5 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-xs font-bold">{t.nav.notifications}</span>
                    <button onClick={() => setNotifOpen(false)} className="text-xs text-slate-400 hover:text-slate-600">
                      {t.app.close}
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto space-y-1.5">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-slate-400 py-4 text-center">{t.nav.noNotifications}</p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          onClick={() => void markRead(n.id)}
                          className={`w-full text-left p-2.5 rounded-xl text-xs transition-colors ${
                            n.read_at
                              ? "bg-slate-50/50 dark:bg-slate-800/30 text-slate-500"
                              : "bg-blue-50/70 dark:bg-blue-950/40 text-slate-800 dark:text-slate-100 border border-blue-100 dark:border-blue-900/50"
                          }`}
                        >
                          <p className="font-semibold">{pickText(n.title_en, n.title_km)}</p>
                          <p className="text-[11px] opacity-80 mt-0.5">{pickText(n.body_en, n.body_km)}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Bilingual EN / KM Switcher */}
            <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-100 dark:bg-slate-800">
              <FiGlobe className="w-3.5 h-3.5 mx-2 text-slate-500" />
              <button
                type="button"
                onClick={() => setLocale("en", true)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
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
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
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
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              title={theme === "dark" ? t.app.lightMode : t.app.darkMode}
            >
              {theme === "dark" ? (
                <FiSun className="w-4 h-4 text-amber-400" />
              ) : (
                <FiMoon className="w-4 h-4 text-slate-600" />
              )}
            </button>

            {/* Header Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setNotifOpen(false);
                }}
                aria-label={t.nav.myProfile}
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <div className="h-7 w-7 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0 overflow-hidden">
                  {user.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={user.avatar_url} alt={user.name} className="h-full w-full object-cover" />
                  ) : (
                    initials
                  )}
                </div>
                <div className="hidden md:block text-left leading-tight">
                  <p className="text-xs font-semibold max-w-[120px] truncate">{user.name}</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 max-w-[120px] truncate">
                    {user.roles[0]?.name ?? user.email}
                  </p>
                </div>
                <FiChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-2 z-50">
                  <div className="px-3 py-2.5 border-b border-slate-100 dark:border-slate-800 mb-1">
                    <p className="text-xs font-bold truncate">{user.name}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
                    {user.employee && (
                      <p className="text-[10px] font-mono text-blue-600 dark:text-blue-400 mt-0.5">
                        {user.employee.employee_code} · {user.employee.job_title}
                      </p>
                    )}
                  </div>
                  <Link
                    href="/settings?tab=profile"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <FiUser className="w-4 h-4 text-slate-400" />
                    <span>{t.nav.myProfile}</span>
                  </Link>
                  <Link
                    href="/settings?tab=preferences"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <FiSettings className="w-4 h-4 text-slate-400" />
                    <span>{t.nav.settings}</span>
                  </Link>
                  <Link
                    href="/settings?tab=security"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <FiLock className="w-4 h-4 text-slate-400" />
                    <span>{t.nav.security}</span>
                  </Link>
                  <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      void handleLogout();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                  >
                    <FiLogOut className="w-4 h-4" />
                    <span>{t.nav.logout}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main id="main-content" className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">
          {(user.must_change_password || user.password_expired) && (
            <div className="mb-4 p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs sm:text-sm text-amber-800 dark:text-amber-200 flex flex-wrap items-center justify-between gap-3">
              <span>
                {user.password_expired
                  ? t.securityPolicy.passwordExpiredBanner
                  : t.userMgmt.tempPasswordBanner}
              </span>
              <Link
                href="/settings?tab=security"
                className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shrink-0"
              >
                {t.settings.changePassword} →
              </Link>
            </div>
          )}
          {user.mfa_setup_required && (
            <div className="mb-4 p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900 text-xs sm:text-sm text-indigo-800 dark:text-indigo-200 flex flex-wrap items-center justify-between gap-3">
              <span>{t.securityPolicy.mfaRequiredBanner}</span>
              <Link
                href="/settings?tab=security"
                className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shrink-0"
              >
                {t.auth.setupMfa} →
              </Link>
            </div>
          )}
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22 }}
          >
            {children}
          </motion.div>
        </main>
        <AiAssistantWidget />
        <CommandPalette
          open={searchOpen}
          onClose={() => setSearchOpen(false)}
          navItems={allItems.map((i) => ({ href: i.href, label: i.label }))}
        />
      </div>
    </div>
  );
}
