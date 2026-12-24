import type { Metadata } from "next";
import { ProviderEarnings } from "@/components/dashboard/provider/ProviderEarnings";

export const metadata: Metadata = {
  title: "Earnings",
};

export default function ProviderEarningsPage() {
  return <ProviderEarnings />;
}
