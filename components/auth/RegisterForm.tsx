"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowRight, BriefcaseBusiness, Info } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { registerAccount, syncRemoteUser } from "@/lib/db";
import { authApi, isApiNetworkError } from "@/lib/api";
import { saveDemoEmailCode } from "@/lib/demoMail";
import { safeNext } from "@/lib/format";
import { AuthCard } from "@/components/auth/AuthCard";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";

const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Enter your full name.")
      .max(60, "Keep your name under 60 characters.")
      .regex(/^[a-zA-Z\u0980-\u09FF\s.'-]+$/, "Use letters, spaces, apostrophes or hyphens only."),
    email: z.string().trim().min(1, "Enter your email address.").email("That doesn't look like a valid email address."),
    password: z
      .string()
      .min(8, "Use at least 8 characters.")
      .max(72, "Keep your password under 72 characters.")
      .regex(/[A-Za-z]/, "Include at least one letter.")
      .regex(/\d/, "Include at least one number."),
    confirmPassword: z.string().min(1, "Re-enter your password."),
    terms: z.literal(true, { message: "Please accept the booking and privacy terms to continue." }),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords don't match yet.",
  });

type RegisterValues = z.infer<typeof registerSchema>;

export function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, ready } = useAuth();
  const nextDest = safeNext(searchParams.get("next"), "/dashboard");
  const [submitting, setSubmitting] = useState(false);
  const nextSuffix = nextDest !== "/dashboard" ? `&next=${encodeURIComponent(nextDest)}` : "";

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "", confirmPassword: "", terms: undefined },
    mode: "onSubmit",
  });

  const onSubmit = handleSubmit(async (values) => {
    setSubmitting(true);
    try {
      let created: { id: string; name: string; email: string };
      let code = "";
      let delivered = false;
      try {
        const result = await authApi.register({
          name: values.name,
          email: values.email,
          password: values.password,
        });
        created = syncRemoteUser(result.user);
        code = result.code;
        delivered = result.delivered;
      } catch (apiError) {
        if (!isApiNetworkError(apiError)) throw apiError;
        const local = registerAccount({
          name: values.name,
          email: values.email,
          password: values.password,
        });
        created = local.user;
        code = local.code;
      }
      if (code) saveDemoEmailCode(created.email, code);
      toast.success("Account created — one last step.", {
        description: delivered
          ? `We emailed a 6-digit verification code to ${created.email}. It expires in 10 minutes.`
          : code
            ? `Verification code: ${code}. It expires in 10 minutes.`
            : "Enter the 6-digit code we sent to your email.",
      });
      setSubmitting(false);
      router.push(`/verify-email?email=${encodeURIComponent(created.email)}${nextSuffix}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "We couldn't create your account. Please try again.";
      setError("root", { message });
      setSubmitting(false);
    }
  });

  return (
    <AuthCard
      eyebrow="Create your account"
      title="Join AvailCore in a minute"
      description="Request trusted home services, follow every booking and pay securely once your pro accepts."
      footer={
        <>
          Already have an account?{" "}
          <Link
            href={nextDest !== "/dashboard" ? `/login?next=${encodeURIComponent(nextDest)}` : "/login"}
            className="font-bold text-brand hover:text-brand-strong"
          >
            Sign in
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

        <Field label="Full name" htmlFor="register-name" error={errors.name?.message}>
          <Input
            id="register-name"
            autoComplete="name"
            placeholder="e.g. Nusrat Jahan"
            aria-invalid={Boolean(errors.name)}
            {...register("name")}
          />
        </Field>

        <Field label="Email address" htmlFor="register-email" error={errors.email?.message}>
          <Input
            id="register-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={Boolean(errors.email)}
            {...register("email")}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Password"
            htmlFor="register-password"
            error={errors.password?.message}
            hint="8+ characters with a letter and a number."
          >
            <PasswordInput
              id="register-password"
              autoComplete="new-password"
              placeholder="Create a password"
              aria-invalid={Boolean(errors.password)}
              {...register("password")}
            />
          </Field>
          <Field label="Confirm password" htmlFor="register-confirm" error={errors.confirmPassword?.message}>
            <PasswordInput
              id="register-confirm"
              autoComplete="new-password"
              placeholder="Repeat password"
              aria-invalid={Boolean(errors.confirmPassword)}
              {...register("confirmPassword")}
            />
          </Field>
        </div>

        <div>
          <label htmlFor="register-terms" className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-muted">
            <input
              id="register-terms"
              type="checkbox"
              aria-invalid={Boolean(errors.terms)}
              className="mt-0.5 size-4 shrink-0 rounded border-line-strong accent-[var(--brand)]"
              {...register("terms")}
            />
            <span>
              I agree to AvailCore&apos;s booking terms, 24-hour cancellation policy and privacy practices.
            </span>
          </label>
          {errors.terms?.message ? (
            <p role="alert" className="mt-1.5 text-xs font-medium text-danger">
              {errors.terms.message}
            </p>
          ) : null}
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-line bg-surface-2/60 px-3.5 py-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface text-brand shadow-sm">
            <BriefcaseBusiness className="size-4" aria-hidden />
          </span>
          <p className="text-xs leading-relaxed text-muted">
            <strong className="font-bold text-ink">Every new account starts as a Customer.</strong> Want to offer
            services? Create your account first, then{" "}
            <Link href="/about" className="font-semibold text-brand underline underline-offset-2">
              contact our team
            </Link>{" "}
            to be reviewed and upgraded to Provider.
          </p>
        </div>

        <Button type="submit" size="lg" className="w-full" loading={submitting}>
          {submitting ? "Creating account…" : "Create account"}
          {!submitting ? <ArrowRight className="size-4" aria-hidden /> : null}
        </Button>

        {ready && user ? (
          <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted">
            <Info className="size-3.5" aria-hidden />
            You&apos;re signed in as {user.email}. Signing up would replace that session.
          </p>
        ) : (
          <p className="text-center text-[0.6875rem] leading-relaxed text-subtle">
            Next step: confirm your email with a 6-digit code sent to your inbox. The code expires in 10 minutes.
          </p>
        )}
      </form>
    </AuthCard>
  );
}
