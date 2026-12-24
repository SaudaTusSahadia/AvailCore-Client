"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowRight, KeyRound, Smartphone } from "lucide-react";
import { clearPendingTwoFactor, getPendingTwoFactor, useAuth, type TwoFactorPending } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { firstName, safeNext } from "@/lib/format";
import { AuthCard } from "@/components/auth/AuthCard";
import { TotpHelper } from "@/components/auth/TotpHelper";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Field } from "@/components/ui/Input";
import { OtpInput } from "@/components/ui/OtpInput";

const schema = z.object({
  code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code from your authenticator app."),
});

type Values = z.infer<typeof schema>;

export function VerifyTotpForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { verifyPendingTotp } = useAuth();
  const { db } = useData();
  const nextDest = safeNext(searchParams.get("next"), "/dashboard");
  const [pending, setPending] = useState<TwoFactorPending | null | undefined>(undefined);

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { code: "" },
    mode: "onSubmit",
  });

  useEffect(() => {
    setPending(getPendingTwoFactor());
  }, []);

  const pendingUser = pending && db ? db.users.find((user) => user.id === pending.userId) : undefined;

  const onSubmit = handleSubmit(async (values) => {
    try {
      const account = await verifyPendingTotp(values.code);
      toast.success(`Welcome back, ${firstName(account.name)}.`, {
        description: "Two-factor authentication verified.",
      });
      router.replace(nextDest.startsWith("/dashboard") ? nextDest : "/dashboard");
    } catch (err) {
      setError("code", {
        message: err instanceof Error ? err.message : "That code didn't work. Try again.",
      });
    }
  });

  if (pending === undefined) {
    return (
      <AuthCard eyebrow="Two-factor" title="Checking your sign-in…">
        <div className="space-y-3">
          <div className="shimmer h-24 w-full rounded-2xl" />
          <div className="shimmer h-12 w-full rounded-xl" />
          <div className="shimmer h-12 w-full rounded-xl" />
        </div>
      </AuthCard>
    );
  }

  if (!pending) {
    return (
      <AuthCard
        eyebrow="Two-factor authentication"
        title="Your sign-in attempt expired"
        description="For your security, two-factor challenges last 5 minutes. Sign in again to get a fresh one."
      >
        <div className="rounded-2xl border border-line bg-surface-2/60 p-5 text-center">
          <span className="mx-auto grid size-11 place-items-center rounded-2xl bg-brand-soft text-brand">
            <KeyRound className="size-5" aria-hidden />
          </span>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            No active two-factor challenge was found on this device.
          </p>
          <Link href="/login" className={buttonStyles({ className: "mt-4 w-full" })}>
            Back to sign in
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      eyebrow="Two-factor authentication"
      title="Confirm it's really you"
      description={
        <>
          Enter the 6-digit code from your authenticator app for{" "}
          <strong className="font-semibold text-ink">{pendingUser?.email ?? "your account"}</strong>.
        </>
      }
      footer={
        <>
          Using a different device?{" "}
          <Link href="/login" className="font-bold text-brand hover:text-brand-strong">
            Start over
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <div className="flex items-start gap-3 rounded-xl border border-line bg-surface-2/60 px-3.5 py-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface text-brand shadow-sm">
            <Smartphone className="size-4" aria-hidden />
          </span>
          <p className="text-xs leading-relaxed text-muted">
            Open Google Authenticator, Authy or 1Password and type the current 6-digit code. Codes refresh every 30
            seconds.
          </p>
        </div>

        {pendingUser?.totpSecret ? <TotpHelper secret={pendingUser.totpSecret} /> : null}

        <Field label="Authenticator code" htmlFor="totp-0" error={errors.code?.message}>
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
                label="Authenticator code"
              />
            )}
          />
        </Field>

        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
          {isSubmitting ? "Verifying…" : "Verify & sign in"}
          {!isSubmitting ? <ArrowRight className="size-4" aria-hidden /> : null}
        </Button>

        <button
          type="button"
          onClick={() => {
            clearPendingTwoFactor();
            router.replace("/login");
          }}
          className="w-full text-center text-xs font-semibold text-muted transition hover:text-brand"
        >
          Cancel and use another account
        </button>
      </form>
    </AuthCard>
  );
}
