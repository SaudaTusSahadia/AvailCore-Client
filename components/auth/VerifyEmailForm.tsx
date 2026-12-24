"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowRight, MailQuestion, RotateCcw, ShieldCheck } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { createEmailOtp, syncRemoteUser, verifyEmailOtp } from "@/lib/db";
import { authApi, isApiNetworkError } from "@/lib/api";
import { clearDemoEmailCode, readDemoEmailCode, saveDemoEmailCode } from "@/lib/demoMail";
import { firstName, safeNext } from "@/lib/format";
import { AuthCard } from "@/components/auth/AuthCard";
import { DemoInbox } from "@/components/auth/DemoInbox";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Field } from "@/components/ui/Input";
import { OtpInput } from "@/components/ui/OtpInput";

const schema = z.object({
  code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code we sent to your inbox."),
});

type Values = z.infer<typeof schema>;

function formatCountdown(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function VerifyEmailForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { signInAfterVerification } = useAuth();
  const email = (searchParams.get("email") ?? "").trim().toLowerCase();
  const nextDest = safeNext(searchParams.get("next"), "/dashboard");

  const [demoCode, setDemoCode] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [resending, setResending] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const {
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { code: "" },
    mode: "onSubmit",
  });

  useEffect(() => {
    if (!email) {
      setHydrated(true);
      return;
    }
    const existing = readDemoEmailCode(email);
    setDemoCode(existing);
    // A code was just issued if we have it in the demo inbox; mirror the 60s resend window.
    if (existing) setCooldown(60);
    setHydrated(true);
  }, [email]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((value) => (value <= 1 ? 0 : value - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const onResend = useCallback(async () => {
    if (!email || cooldown > 0 || resending) return;
    setResending(true);
    try {
      let code = "";
      let delivered = false;
      try {
        const result = await authApi.resendOtp(email);
        code = result.code;
        delivered = result.delivered;
      } catch (apiError) {
        if (!isApiNetworkError(apiError)) throw apiError;
        const local = createEmailOtp(email);
        if (!local.code) throw new Error("We couldn't find an account for that email address.");
        code = local.code;
      }
      if (code) saveDemoEmailCode(email, code);
      setDemoCode(code);
      setCooldown(60);
      reset({ code: "" });
      toast.success("A fresh code has been sent.", {
        description: delivered
          ? `Check ${email} for the new 6-digit code.`
          : code
            ? `Development fallback code: ${code}`
            : "Check your inbox for the new 6-digit code.",
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "We couldn't resend the code. Try again.");
    } finally {
      setResending(false);
    }
  }, [cooldown, email, reset, resending]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      let verified: { id: string; name: string };
      try {
        const result = await authApi.verifyEmail(email, values.code);
        verified = syncRemoteUser(result.user);
      } catch (apiError) {
        if (!isApiNetworkError(apiError)) throw apiError;
        verified = verifyEmailOtp(email, values.code);
      }
      clearDemoEmailCode(email);
      signInAfterVerification(verified.id);
      toast.success(`You're verified, ${firstName(verified.name)}.`, {
        description: "Welcome to AvailCore - your account is ready.",
      });
      router.replace(nextDest.startsWith("/dashboard") ? nextDest : "/dashboard");
    } catch (err) {
      const message = err instanceof Error ? err.message : "That code didn't work. Try again.";
      setError("code", { message });
    }
  });

  if (!hydrated) {
    return (
      <AuthCard eyebrow="Verify email" title="Checking your inbox…">
        <div className="space-y-3">
          <div className="shimmer h-13 w-full rounded-xl" />
          <div className="shimmer h-11 w-full rounded-xl" />
          <div className="shimmer h-12 w-full rounded-xl" />
        </div>
      </AuthCard>
    );
  }

  if (!email) {
    return (
      <AuthCard
        eyebrow="Verify email"
        title="Which email should we verify?"
        description="Open the verification link from your inbox, or start again from sign in."
      >
        <div className="rounded-2xl border border-line bg-surface-2/60 p-5 text-center">
          <span className="mx-auto grid size-11 place-items-center rounded-2xl bg-brand-soft text-brand">
            <MailQuestion className="size-5" aria-hidden />
          </span>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            The verification page needs an email address. Sign in and we&apos;ll send a fresh code automatically if
            your address isn&apos;t verified yet.
          </p>
          <Link href="/login" className={buttonStyles({ className: "mt-4 w-full" })}>
            Go to sign in
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      eyebrow="One last step"
      title="Verify your email address"
      description={
        <>
          We sent a 6-digit code to <strong className="font-semibold text-ink">{email}</strong>. Enter it below to
          finish signing in. Did you mistype it?{" "}
          <Link href="/register" className="font-semibold text-brand hover:underline">
            Start again
          </Link>
          .
        </>
      }
      footer={
        <>
          Wrong account?{" "}
          <Link href="/login" className="font-bold text-brand hover:text-brand-strong">
            Back to sign in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <DemoInbox code={demoCode} email={email} sent />

        <Field label="6-digit code" htmlFor="otp-0" error={errors.code?.message}>
          <Controller
            control={control}
            name="code"
            render={({ field }) => (
              <OtpInput
                value={field.value}
                onChange={(value) => {
                  field.onChange(value);
                  if (errors.code) setError("code", { message: "" });
                }}
                invalid={Boolean(errors.code)}
                disabled={isSubmitting}
                autoFocus
              />
            )}
          />
        </Field>

        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
          {isSubmitting ? "Verifying…" : "Verify email & continue"}
          {!isSubmitting ? <ArrowRight className="size-4" aria-hidden /> : null}
        </Button>

        <div className="flex items-center justify-between gap-3">
          <p className="inline-flex items-center gap-1.5 text-xs text-muted">
            <ShieldCheck className="size-3.5 text-success" aria-hidden />
            Codes expire after 10 minutes.
          </p>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void onResend()}
            disabled={cooldown > 0 || resending}
            loading={resending}
            className="h-8 px-2.5 text-xs"
          >
            <RotateCcw className="size-3.5" aria-hidden />
            {cooldown > 0 ? `Resend in ${formatCountdown(cooldown)}` : "Resend code"}
          </Button>
        </div>
      </form>
    </AuthCard>
  );
}
