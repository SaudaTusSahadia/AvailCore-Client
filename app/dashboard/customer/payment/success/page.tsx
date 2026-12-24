import type { Metadata } from "next";
import { PaymentResult } from "@/components/dashboard/customer/PaymentResult";

export const metadata: Metadata = {
  title: "Payment successful",
};

export default function PaymentSuccessPage() {
  return <PaymentResult kind="success" />;
}
