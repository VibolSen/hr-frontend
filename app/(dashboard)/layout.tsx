import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/AppShell";

export const instant = false;

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      }
    >
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
