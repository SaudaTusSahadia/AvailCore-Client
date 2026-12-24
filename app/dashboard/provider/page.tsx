import type { Metadata } from "next";
import { ProviderOverview } from "@/components/dashboard/provider/ProviderOverview";

export const metadata: Metadata = {
  title: "Provider overview",
};

export default function ProviderDashboardPage() {
  return <ProviderOverview />;
}
