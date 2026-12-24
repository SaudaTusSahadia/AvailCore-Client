"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import type { Role } from "@/types";

const home: Record<Role, string> = {
  CUSTOMER: "/dashboard/customer",
  PROVIDER: "/dashboard/provider",
  ADMIN: "/dashboard/admin",
};

/** /dashboard has no content of its own: it forwards each role to its own overview. */
export function RedirectToRole() {
  const router = useRouter();
  const { user } = useAuth();

  useEffect(() => {
    if (user) router.replace(home[user.role]);
  }, [router, user]);

  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-center">
      <span className="size-5 animate-spin rounded-full border-2 border-brand/25 border-t-brand" aria-hidden />
      <p className="text-sm font-medium text-muted">Opening your dashboard…</p>
    </div>
  );
}
