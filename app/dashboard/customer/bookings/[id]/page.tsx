import type { Metadata } from "next";
import { Suspense } from "react";
import { CustomerBookingDetail } from "@/components/dashboard/customer/CustomerBookingDetail";
import { Skeleton } from "@/components/ui/States";

export const metadata: Metadata = {
  title: "Booking details",
};

async function BookingRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CustomerBookingDetail bookingId={id} />;
}

function DetailFallback() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-9 w-2/3" />
      <div className="grid gap-6 lg:grid-cols-[1.15fr_.85fr]">
        <Skeleton className="h-96 w-full rounded-2xl" />
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
    </div>
  );
}

export default function CustomerBookingDetailPage({ params }: PageProps<"/dashboard/customer/bookings/[id]">) {
  return (
    <Suspense fallback={<DetailFallback />}>
      <BookingRoute params={params} />
    </Suspense>
  );
}
