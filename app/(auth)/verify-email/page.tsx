import type { Metadata } from "next";
import { Suspense } from "react";
import { VerifyEmailForm } from "@/components/auth/VerifyEmailForm";
import { Skeleton } from "@/components/ui/States";

export const metadata: Metadata = {
  title: "Verify your email",
  description: "Enter the 6-digit code sent to your inbox to finish setting up your AvailCore account.",
};

function VerifySkeleton() {
  return (
    <div className="surface-card w-full max-w-[27rem] space-y-4 p-7">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="mt-6 h-24 w-full rounded-2xl" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-12 w-full" />
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<VerifySkeleton />}>
      <VerifyEmailForm />
    </Suspense>
  );
}
