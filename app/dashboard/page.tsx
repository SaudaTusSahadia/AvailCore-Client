import type { Metadata } from "next";
import { RedirectToRole } from "@/components/dashboard/RedirectToRole";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function DashboardIndexPage() {
  return <RedirectToRole />;
}
