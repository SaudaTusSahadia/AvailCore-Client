import type { Metadata } from "next";
import { Suspense } from "react";
import { Checkout } from "@/components/dashboard/customer/Checkout";
import { Skeleton } from "@/components/ui/States";

export const metadata: Metadata = {
  title: "Secure checkout",
};

async function CheckoutRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Checkout bookingId={id} />;
}

function CheckoutFallback() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-4 w-36" />
      <Skeleton className="h-9 w-64" />
      <div className="grid gap-6 lg:grid-cols-[1.05fr_.95fr]">
        <Skeleton className="h-[30rem] w-full rounded-2xl" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    </div>
  );
}

export default function CheckoutPage({ params }: PageProps<"/dashboard/customer/payment/checkout/[id]">) {
  return (
    <Suspense fallback={<CheckoutFallback />}>
      <CheckoutRoute params={params} />
    </Suspense>
  );
}
