import type { Metadata } from "next";
import { AdminServices } from "@/components/dashboard/admin/AdminServices";

export const metadata: Metadata = {
  title: "Services",
};

export default function AdminServicesPage() {
  return <AdminServices />;
}
