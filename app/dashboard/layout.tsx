import { Suspense, type ReactNode } from "react";
import { DashboardShell, DashboardSplash } from "@/components/dashboard/DashboardShell";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<DashboardSplash />}>
      <DashboardShell>{children}</DashboardShell>
    </Suspense>
  );
}
