import type { Metadata } from "next";
import { CustomerPayments } from "@/components/dashboard/customer/CustomerPayments";

export const metadata: Metadata = {
  title: "Payments",
};

export default function CustomerPaymentsPage() {
  return <CustomerPayments />;
}
