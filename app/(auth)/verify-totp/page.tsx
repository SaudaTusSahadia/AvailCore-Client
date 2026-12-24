import type { Metadata } from "next";
import { Suspense } from "react";
import { VerifyTotpForm } from "@/components/auth/VerifyTotpForm";

export const metadata: Metadata = {
  title: "Two-factor verification",
  description: "Confirm your sign-in with the 6-digit code from your authenticator app.",
};

export default function VerifyTotpPage() {
  return (
    <Suspense
      fallback={
        <div className="surface-card w-full max-w-[27rem] space-y-4 p-7">
          <div className="shimmer h-3 w-24 rounded" />
          <div className="shimmer h-8 w-60 rounded" />
          <div className="shimmer mt-6 h-24 w-full rounded-2xl" />
          <div className="shimmer h-12 w-full rounded-xl" />
        </div>
      }
    >
      <VerifyTotpForm />
    </Suspense>
  );
}
