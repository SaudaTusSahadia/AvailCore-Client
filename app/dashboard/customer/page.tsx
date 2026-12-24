import type { Metadata } from "next";
import { CustomerOverview } from "@/components/dashboard/customer/CustomerOverview";

export const metadata: Metadata = {
  title: "Customer overview",
};

export default function CustomerDashboardPage() {
  return <CustomerOverview />;
}
