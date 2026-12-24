import type { Metadata } from "next";
import { ProviderServices } from "@/components/dashboard/provider/ProviderServices";

export const metadata: Metadata = {
  title: "My services",
};

export default function ProviderServicesPage() {
  return <ProviderServices />;
}
