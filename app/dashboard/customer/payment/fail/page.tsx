import type { Metadata } from "next";
import { PaymentResult } from "@/components/dashboard/customer/PaymentResult";

export const metadata: Metadata = {
  title: "Payment failed",
};

export default function PaymentFailPage() {
  return <PaymentResult kind="fail" />;
}
