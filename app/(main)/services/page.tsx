import type { Metadata } from "next";
import { Suspense } from "react";
import { ServicesBrowser } from "@/components/services/ServicesBrowser";
import { ServicesBrowserSkeleton } from "@/components/services/ServiceSkeletons";

export const metadata: Metadata = {
  title: "Browse home services",
  description:
    "Search vetted home cleaning, plumbing, electrical, AC, appliance repair, painting, carpentry and pest control services in Dhaka. Filter by area and price.",
};

export default function ServicesPage() {
  return (
    <Suspense fallback={<ServicesBrowserSkeleton />}>
      <ServicesBrowser />
    </Suspense>
  );
}
