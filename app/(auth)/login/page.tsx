import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";
import { Skeleton } from "@/components/ui/States";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your AvailCore account to manage bookings, services and payments.",
};

function LoginSkeleton() {
  return (
    <div className="surface-card w-full max-w-[27rem] space-y-4 p-7">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="mt-6 h-11 w-full" />
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-28 w-full rounded-2xl" />
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginSkeleton />}>
      <LoginForm />
    </Suspense>
  );
}
