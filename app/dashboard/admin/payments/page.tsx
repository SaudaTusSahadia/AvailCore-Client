import type { Metadata } from "next";
import { AdminPayments } from "@/components/dashboard/admin/AdminPayments";

export const metadata: Metadata = {
  title: "Payments & refunds",
};

export default function AdminPaymentsPage() {
  return <AdminPayments />;
}
