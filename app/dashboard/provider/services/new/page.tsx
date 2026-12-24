import type { Metadata } from "next";
import { ServiceForm } from "@/components/dashboard/provider/ServiceForm";

export const metadata: Metadata = {
  title: "List a new service",
};

export default function NewServicePage() {
  return <ServiceForm mode="create" />;
}
