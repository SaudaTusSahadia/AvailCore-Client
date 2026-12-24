"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, CircleAlert, RotateCcw } from "lucide-react";
import { UtilityShell } from "@/components/layout/UtilityShell";
import { buttonStyles } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/States";

const errorCopy: Record<string, { title: string; body: string }> = {
  access_denied: {
    title: "Google sign-in was cancelled",
    body: "The Google consent screen was closed before access was granted. Nothing was shared and no account was changed.",
  },
  google_cancelled: {
    title: "Google sign-in was cancelled",
    body: "The Google consent screen was closed before access was granted. Nothing was shared and no account was changed.",
  },
  google_failed: {
    title: "We couldn't complete Google sign-in",
    body: "Google didn't return a usable profile, or the callback could not be verified. Your existing session is untouched — try again or use your email and password.",
  },
  oauth_failed: {
    title: "We couldn't complete Google sign-in",
    body: "Something interrupted the OAuth handshake. Try again, or sign in with the email and password you registered with.",
  },
};

const fallbackCopy = {
  title: "Something interrupted your sign-in",
  body: "The sign-in attempt didn't finish. No changes were made to your account. Try again, or use your email and password.",
};

function AuthErrorContent() {
  const searchParams = useSearchParams();
  const code = searchParams.get("error") ?? "";
  const copy = errorCopy[code] ?? fallbackCopy;
  const nextParam = searchParams.get("next");

  return (
    <div className="animate-rise surface-card relative w-full max-w-xl overflow-hidden p-6 sm:p-9">
      <span className="grid size-13 place-items-center rounded-2xl bg-danger-soft text-danger">
        <CircleAlert className="size-6" aria-hidden />
      </span>
      <p className="eyebrow mt-5 text-danger">Sign-in error</p>
      <h1 className="mt-2 text-[1.75rem] font-bold leading-[1.12] tracking-[-0.035em] text-ink sm:text-[2rem]">
        {copy.title}
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted sm:text-[0.9375rem]">{copy.body}</p>

      {code ? (
        <p className="mt-4 inline-flex items-center gap-2 rounded-lg border border-line bg-surface-2 px-2.5 py-1.5 font-mono text-[0.6875rem] text-muted">
          <span className="text-subtle">error code</span>
          <span className="font-semibold text-ink">{code}</span>
        </p>
      ) : null}

      <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
        <a
          href={`/api/v1/auth/login/google${nextParam ? `?next=${encodeURIComponent(nextParam)}` : ""}`}
          className={buttonStyles({ size: "lg" })}
        >
          <RotateCcw className="size-4" aria-hidden />
          Try Google sign-in again
        </a>
        <Link href="/login" className={buttonStyles({ variant: "outline", size: "lg" })}>
          <ArrowLeft className="size-4" aria-hidden />
          Back to sign in
        </Link>
      </div>

      <p className="mt-5 border-t border-dashed border-line pt-4 text-xs leading-relaxed text-muted">
        Need a hand? Write to{" "}
        <a href="mailto:support@availcore.com" className="font-semibold text-brand hover:underline">
          support@availcore.com
        </a>{" "}
        and mention the error code above.
      </p>
    </div>
  );
}

export default function AuthErrorPage() {
  return (
    <UtilityShell>
      <Suspense
        fallback={
          <div className="surface-card w-full max-w-xl space-y-4 p-9">
            <Skeleton className="size-13 rounded-2xl" />
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        }
      >
        <AuthErrorContent />
      </Suspense>
    </UtilityShell>
  );
}
