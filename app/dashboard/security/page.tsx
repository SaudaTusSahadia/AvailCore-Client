import type { Metadata } from "next";
import { SecurityCenter } from "@/components/dashboard/SecurityCenter";

export const metadata: Metadata = {
  title: "Security",
};

export default function SecurityPage() {
  return <SecurityCenter />;
}
