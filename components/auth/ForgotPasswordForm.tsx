"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowRight, LockKeyhole } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { requestPasswordReset } from "@/lib/db";
import { authApi, isApiNetworkError } from "@/lib/api";
import { AuthCard } from "@/components/auth/AuthCard";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Input";

const schema = z.object({
  email: z.string().trim().min(1, "Enter your email address.").email("That doesn't look like a valid email address."),
});

type Values = z.infer<typeof schema>;

export function ForgotPasswordForm() {
  const router = useRouter();
  const { startReset } = useAuth();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
    mode: "onSubmit",
  });

  const onSubmit = handleSubmit(async (values) => {
    setSubmitting(true);
    try {
      const normalized = values.email.trim().toLowerCase();
      let code: string | undefined;
      let delivered = false;
      try {
        const result = await authApi.forgotPassword(normalized);
        code = result.code;
        delivered = result.delivered;
      } catch (apiError) {
        if (!isApiNetworkError(apiError)) throw apiError;
        const local = requestPasswordReset(normalized);
        if (!local.code) {
          setError("email", { message: "We couldn't find an AvailCore account with that email." });
          setSubmitting(false);
          return;
        }
        code = local.code;
      }
      // Held only in memory: a reload sends the visitor back to this step.
      startReset(normalized, code ?? "");
      toast.success("Reset request received.", {
        description: delivered
          ? `If an account exists for ${normalized}, a 6-digit reset code is on its way.`
          : code
            ? `Development fallback code: ${code}`
            : `If an account exists for ${normalized}, a reset code has been sent.`,
      });
      setSubmitting(false);
      router.push("/verify-reset-otp");
    } catch (err) {
      setError("root", {
        message: err instanceof Error ? err.message : "We couldn't start the reset. Please try again.",
      });
      setSubmitting(false);
    }
  });

  return (
    <AuthCard
      eyebrow="Forgot password"
      title="Let's get you back in"
      description="Enter the email linked to your AvailCore account. If it exists, we'll send a 6-digit reset code."
      back={{ href: "/login", label: "Back to sign in" }}
      footer={
        <>
          Remembered it?{" "}
          <Link href="/login" className="font-bold text-brand hover:text-brand-strong">
            Sign in instead
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {errors.root?.message ? (
          <div
            role="alert"
            className="rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-3 text-sm font-medium text-danger"
          >
            {errors.root.message}
          </div>
        ) : null}

        <Field label="Email address" htmlFor="forgot-email" error={errors.email?.message}>
          <Input
            id="forgot-email"
            type="email"
            autoComplete="email"
            autoFocus
            placeholder="you@example.com"
            aria-invalid={Boolean(errors.email)}
            {...register("email")}
          />
        </Field>

        <div className="flex items-start gap-3 rounded-xl border border-line bg-surface-2/60 px-3.5 py-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface text-brand shadow-sm">
            <LockKeyhole className="size-4" aria-hidden />
          </span>
          <p className="text-xs leading-relaxed text-muted">
            The code expires in 10 minutes and can only be used once. For your security, we never reveal whether
            an email is registered.
          </p>
        </div>

        <Button type="submit" size="lg" className="w-full" loading={submitting}>
          {submitting ? "Sending code…" : "Send reset code"}
          {!submitting ? <ArrowRight className="size-4" aria-hidden /> : null}
        </Button>

        <p className="text-center text-[0.6875rem] leading-relaxed text-subtle">
          Use the email linked to your AvailCore account. Check spam if the message does not arrive within a minute.
        </p>
      </form>
    </AuthCard>
  );
}
