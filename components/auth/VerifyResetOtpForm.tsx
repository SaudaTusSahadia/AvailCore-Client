"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowRight, RotateCcw } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { requestPasswordReset, verifyResetOtpOnly } from "@/lib/db";
import { authApi, isApiNetworkError } from "@/lib/api";
import { AuthCard } from "@/components/auth/AuthCard";
import { DemoInbox } from "@/components/auth/DemoInbox";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Input";
import { OtpInput } from "@/components/ui/OtpInput";

const schema = z.object({
  code: z.string().regex(/^\d{6}$/, "Enter the 6-digit reset code from your inbox."),
});

type Values = z.infer<typeof schema>;

function formatCountdown(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function VerifyResetOtpForm() {
  const router = useRouter();
  const { reset, setResetOtp, startReset } = useAuth();
  const hasEmail = Boolean(reset.email);
  const [cooldown, setCooldown] = useState(reset.email ? 60 : 0);
  const [resending, setResending] = useState(false);

  const {
    control,
    handleSubmit,
    setError,
    reset: resetForm,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { code: "" },
    mode: "onSubmit",
  });

  // The reset context lives only in memory; a reload starts from the beginning.
  useEffect(() => {
    if (!hasEmail) router.replace("/forgot-password");
  }, [hasEmail, router]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((value) => (value <= 1 ? 0 : value - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const onResend = useCallback(async () => {
    if (!reset.email || cooldown > 0 || resending) return;
    setResending(true);
    try {
      let code = "";
      let delivered = false;
      try {
        const result = await authApi.forgotPassword(reset.email);
        code = result.code ?? "";
        delivered = result.delivered;
      } catch (apiError) {
        if (!isApiNetworkError(apiError)) throw apiError;
        const local = requestPasswordReset(reset.email);
        if (!local.code) throw new Error("We couldn't find an AvailCore account with that email.");
        code = local.code;
      }
      startReset(reset.email, code);
      setCooldown(60);
      resetForm({ code: "" });
      toast.success("A fresh reset code has been sent.", {
        description: delivered
          ? `Check ${reset.email} for the new 6-digit code.`
          : code
            ? `Development fallback code: ${code}`
            : "Check your inbox for the new 6-digit code.",
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "We couldn't resend the code. Try again.");
    } finally {
      setResending(false);
    }
  }, [cooldown, resending, reset.email, resetForm, startReset]);

  if (!hasEmail) {
    return (
      <AuthCard eyebrow="Reset password" title="Redirecting to start…">
        <div className="space-y-3">
          <div className="shimmer h-24 w-full rounded-2xl" />
          <div className="shimmer h-12 w-full rounded-xl" />
        </div>
      </AuthCard>
    );
  }

  const onSubmit = handleSubmit(async (values) => {
    try {
      try {
        await authApi.verifyResetOtp(reset.email, values.code);
      } catch (apiError) {
        if (!isApiNetworkError(apiError)) throw apiError;
        verifyResetOtpOnly(reset.email, values.code);
      }
      // Verified without consuming: the code is only spent when the password is actually reset.
      setResetOtp(values.code.trim());
      toast.success("Code confirmed. Choose a new password.");
      router.push("/reset-password");
    } catch (err) {
      setError("code", {
        message: err instanceof Error ? err.message : "That reset code didn't work. Try again.",
      });
    }
  });

  return (
    <AuthCard
      eyebrow="Reset password"
      title="Enter your reset code"
      description={
        <>
          We sent a 6-digit code to <strong className="font-semibold text-ink">{reset.email}</strong>. Enter it to
          choose a new password.
        </>
      }
      footer={
        <>
          Wrong email?{" "}
          <button
            type="button"
            onClick={() => {
              startReset("");
              router.replace("/forgot-password");
            }}
            className="font-bold text-brand hover:text-brand-strong"
          >
            Use a different address
          </button>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <DemoInbox code={reset.demoCode} email={reset.email} label="Reset code delivery" sent />

        <Field label="6-digit reset code" htmlFor="reset-otp-0" error={errors.code?.message}>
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
                label="Reset code"
              />
            )}
          />
        </Field>

        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
          {isSubmitting ? "Checking…" : "Confirm code & continue"}
          {!isSubmitting ? <ArrowRight className="size-4" aria-hidden /> : null}
        </Button>

        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-muted">Code expires in 10 minutes.</p>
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
