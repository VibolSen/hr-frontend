"use client";

import type { ReactNode } from "react";
import type { IconType } from "react-icons";

export interface SubSidebarItem<T extends string = string> {
  key: T;
  label: string;
  icon?: IconType;
  badge?: string | number;
  hidden?: boolean;
}

interface SubSidebarLayoutProps<T extends string> {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  items: SubSidebarItem<T>[];
  activeKey: T;
  onChange: (key: T) => void;
  children: ReactNode;
}

export function SubSidebarLayout<T extends string>({
  title,
  subtitle,
  actions,
  items,
  activeKey,
  onChange,
  children,
}: SubSidebarLayoutProps<T>) {
  const visibleItems = items.filter((item) => !item.hidden);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {subtitle}
            </p>
          )}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>

      {/* Sub-Sidebar + Content */}
      <div className="flex flex-col md:flex-row gap-6 items-start">
        <aside
          aria-label={title}
          className="w-full md:w-56 lg:w-60 shrink-0 md:sticky md:top-20"
        >
          <nav className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-2 shadow-xs flex md:flex-col gap-1 overflow-x-auto md:overflow-x-visible">
            {visibleItems.map((item) => {
              const Icon = item.icon;
              const active = item.key === activeKey;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onChange(item.key)}
                  aria-current={active ? "page" : undefined}
                  className={`group relative flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap md:whitespace-normal text-left shrink-0 md:shrink md:w-full ${
                    active
                      ? "bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold shadow-2xs ring-1 ring-blue-600/15 dark:ring-blue-400/20"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <span
                    className={`hidden md:block absolute left-0 top-2 bottom-2 w-1 rounded-r-full transition-opacity ${
                      active ? "bg-blue-600 dark:bg-blue-400 opacity-100" : "opacity-0"
                    }`}
                  />
                  <span className="flex items-center gap-2.5 min-w-0">
                    {Icon && (
                      <Icon
                        className={`w-4 h-4 shrink-0 transition-colors ${
                          active
                            ? "text-blue-600 dark:text-blue-400"
                            : "text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-300"
                        }`}
                      />
                    )}
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${
                        active
                          ? "bg-blue-600 text-white dark:bg-blue-500"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="flex-1 min-w-0 w-full space-y-6">{children}</div>
      </div>
    </div>
  );
}
