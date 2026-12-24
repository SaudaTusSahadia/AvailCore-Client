"use client";

import { Suspense, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { LoaderCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { safeNext } from "@/lib/format";
import { UtilityShell } from "@/components/layout/UtilityShell";

function GoogleCallbackRunner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { loginGoogle, ready } = useAuth();
  const started = useRef(false);

  useEffect(() => {
    if (!ready || started.current) return;
    started.current = true;

    const oauthError = searchParams.get("error");
    if (oauthError) {
      router.replace(`/auth/error?error=${encodeURIComponent(oauthError)}`);
      return;
    }

    const nextDest = safeNext(searchParams.get("next"), "/dashboard");
    try {
      const account = loginGoogle();
      toast.success(`Signed in with Google as ${account.name}.`);
      router.replace(nextDest.startsWith("/dashboard") ? nextDest : "/dashboard");
    } catch {
      router.replace("/auth/error?error=google_failed");
    }
  }, [loginGoogle, ready, router, searchParams]);

  return (
    <div className="animate-rise surface-card flex w-full max-w-md flex-col items-center px-6 py-10 text-center">
      <span className="relative grid size-14 place-items-center">
        <span className="absolute inset-0 rounded-full border-2 border-brand/15" aria-hidden />
        <LoaderCircle className="size-7 animate-spin text-brand" aria-hidden />
      </span>
      <p className="eyebrow mt-5 text-brand">Google sign-in</p>
      <h1 className="mt-2 text-2xl font-bold text-ink">Finishing your sign-in…</h1>
      <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">
        Verifying the Google callback and opening your AvailCore session. You&apos;ll be redirected in a moment.
      </p>
    </div>
  );
}

export default function GoogleCallbackPage() {
  return (
    <UtilityShell>
      <Suspense
        fallback={
          <div className="surface-card flex w-full max-w-md flex-col items-center px-6 py-10 text-center">
            <LoaderCircle className="size-7 animate-spin text-brand" aria-hidden />
            <p className="mt-4 text-sm text-muted">Loading the Google callback…</p>
          </div>
        }
      >
        <GoogleCallbackRunner />
      </Suspense>
    </UtilityShell>
  );
}
