import type { Metadata } from "next";
import { Suspense } from "react";
import { ServiceForm } from "@/components/dashboard/provider/ServiceForm";
import { Skeleton } from "@/components/ui/States";

export const metadata: Metadata = {
  title: "Edit service",
};

async function EditServiceRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ServiceForm mode="edit" serviceId={id} />;
}

function EditFallback() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-9 w-64" />
      <div className="grid gap-6 lg:grid-cols-[1.2fr_.8fr]">
        <Skeleton className="h-[38rem] w-full rounded-2xl" />
        <Skeleton className="h-[26rem] w-full rounded-2xl" />
      </div>
    </div>
  );
}

export default function EditServicePage({ params }: PageProps<"/dashboard/provider/services/[id]">) {
  return (
    <Suspense fallback={<EditFallback />}>
      <EditServiceRoute params={params} />
    </Suspense>
  );
}
