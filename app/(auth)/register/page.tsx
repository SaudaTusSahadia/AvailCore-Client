import type { Metadata } from "next";
import { Suspense } from "react";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { Skeleton } from "@/components/ui/States";

export const metadata: Metadata = {
  title: "Create an account",
  description: "Create your free AvailCore account to book vetted home services in Dhaka.",
};

function RegisterSkeleton() {
  return (
    <div className="surface-card w-full max-w-[27rem] space-y-4 p-7">
      <Skeleton className="h-3 w-28" />
      <Skeleton className="h-8 w-60" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="mt-6 h-11 w-full" />
      <Skeleton className="h-11 w-full" />
      <div className="grid grid-cols-2 gap-4">
        <Skeleton className="h-11" />
        <Skeleton className="h-11" />
      </div>
      <Skeleton className="h-12 w-full" />
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<RegisterSkeleton />}>
      <RegisterForm />
    </Suspense>
  );
}
