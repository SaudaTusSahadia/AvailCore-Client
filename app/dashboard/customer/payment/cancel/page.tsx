import type { Metadata } from "next";
import { PaymentResult } from "@/components/dashboard/customer/PaymentResult";

export const metadata: Metadata = {
  title: "Checkout cancelled",
};

export default function PaymentCancelPage() {
  return <PaymentResult kind="cancel" />;
}
