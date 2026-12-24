"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowRight, KeyRound } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { resetPasswordWithOtp } from "@/lib/db";
import { authApi, isApiNetworkError } from "@/lib/api";
import { AuthCard } from "@/components/auth/AuthCard";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Field } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";

const schema = z
  .object({
    newPassword: z
      .string()
      .min(8, "Use at least 8 characters.")
      .max(72, "Keep your password under 72 characters.")
      .regex(/[A-Za-z]/, "Include at least one letter.")
      .regex(/\d/, "Include at least one number."),
    confirmPassword: z.string().min(1, "Re-enter your new password."),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords don't match yet.",
  });

type Values = z.infer<typeof schema>;

export function ResetPasswordForm() {
  const router = useRouter();
  const { reset, clearReset } = useAuth();
  const ready = Boolean(reset.email && reset.otp);
  // Once the password is updated we clear the in-memory reset context and leave for
  // /login ourselves, so the guard below must not race it with /forgot-password.
  const [completed, setCompleted] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { newPassword: "", confirmPassword: "" },
    mode: "onSubmit",
  });

  // Without the in-memory email + verified code there is nothing to reset.
  useEffect(() => {
    if (!ready && !completed) router.replace("/forgot-password");
  }, [completed, ready, router]);

  if (!ready) {
    return (
      <AuthCard eyebrow="New password" title="Redirecting to start…">
        <div className="space-y-3">
          <div className="shimmer h-11 w-full rounded-xl" />
          <div className="shimmer h-11 w-full rounded-xl" />
          <div className="shimmer h-12 w-full rounded-xl" />
        </div>
      </AuthCard>
    );
  }

  const onSubmit = handleSubmit(async (values) => {
    try {
      try {
        await authApi.resetPassword(reset.email, reset.otp, values.newPassword);
      } catch (apiError) {
        if (!isApiNetworkError(apiError)) throw apiError;
        resetPasswordWithOtp({ email: reset.email, otp: reset.otp, newPassword: values.newPassword });
      }
      setCompleted(true);
      clearReset();
      toast.success("Password updated.", { description: "Sign in with your new password." });
      router.replace("/login?reset=1");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "We couldn't update your password. Please request a new code.";
      setError("root", { message });
    }
  });

  return (
    <AuthCard
      eyebrow="New password"
      title="Choose a new password"
      description={
        <>
          Resetting the password for <strong className="font-semibold text-ink">{reset.email}</strong>. Make it
          something memorable and hard to guess.
        </>
      }
      back={{ href: "/login", label: "Back to sign in" }}
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {errors.root?.message ? (
          <div
            role="alert"
            className="rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-3 text-sm font-medium text-danger"
          >
            <p>{errors.root.message}</p>
            <Link
              href="/forgot-password"
              onClick={() => clearReset()}
              className="mt-2 inline-flex items-center gap-1.5 font-bold underline underline-offset-2"
            >
              Request a new code
            </Link>
          </div>
        ) : null}

        <Field
          label="New password"
          htmlFor="reset-password"
          error={errors.newPassword?.message}
          hint="At least 8 characters with a letter and a number."
        >
          <PasswordInput
            id="reset-password"
            autoComplete="new-password"
            autoFocus
            placeholder="New password"
            aria-invalid={Boolean(errors.newPassword)}
            {...register("newPassword")}
          />
        </Field>

        <Field label="Confirm new password" htmlFor="reset-confirm" error={errors.confirmPassword?.message}>
          <PasswordInput
            id="reset-confirm"
            autoComplete="new-password"
            placeholder="Repeat new password"
            aria-invalid={Boolean(errors.confirmPassword)}
            {...register("confirmPassword")}
          />
        </Field>

        <div className="flex items-start gap-3 rounded-xl border border-line bg-surface-2/60 px-3.5 py-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface text-brand shadow-sm">
            <KeyRound className="size-4" aria-hidden />
          </span>
          <p className="text-xs leading-relaxed text-muted">
            Your reset code is used up once the password changes. Two-factor settings stay exactly as they are.
          </p>
        </div>

        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
          {isSubmitting ? "Updating password…" : "Update password"}
          {!isSubmitting ? <ArrowRight className="size-4" aria-hidden /> : null}
        </Button>

        <div className="text-center">
          <Link href="/login" className={buttonStyles({ variant: "ghost", size: "sm", className: "text-xs" })}>
            Cancel and return to sign in
          </Link>
        </div>
      </form>
    </AuthCard>
  );
}
