import type { Metadata } from "next";
import { Suspense } from "react";
import { ServiceDetail } from "@/components/services/ServiceDetail";
import { ServiceDetailSkeleton } from "@/components/services/ServiceSkeletons";

export const metadata: Metadata = {
  title: "Service details",
  description: "Review what's included, meet the provider and request a time that suits you.",
};

async function ServiceRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ServiceDetail serviceId={id} />;
}

export default function ServiceDetailPage({ params }: PageProps<"/services/[id]">) {
  return (
    <Suspense fallback={<ServiceDetailSkeleton />}>
      <ServiceRoute params={params} />
    </Suspense>
  );
}
