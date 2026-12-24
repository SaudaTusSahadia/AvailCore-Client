"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowRight, BriefcaseBusiness, CircleCheck, ShieldCheck, UserRound } from "lucide-react";
import { setPendingTwoFactor, useAuth } from "@/context/AuthContext";
import { authApi, isApiNetworkError } from "@/lib/api";
import { saveDemoEmailCode } from "@/lib/demoMail";
import { firstName, safeNext } from "@/lib/format";
import type { Role } from "@/types";
import { AuthCard } from "@/components/auth/AuthCard";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";

const loginSchema = z.object({
  email: z.string().trim().min(1, "Enter your email address.").email("That doesn't look like a valid email address."),
  password: z.string().min(1, "Enter your password.").min(8, "Password must be at least 8 characters."),
});

type LoginValues = z.infer<typeof loginSchema>;

const demoRoles: Array<{ role: Role; label: string; sub: string; icon: typeof UserRound }> = [
  { role: "CUSTOMER", label: "Customer", sub: "AvailCore demo", icon: UserRound },
  { role: "PROVIDER", label: "Provider", sub: "AvailCore Home", icon: BriefcaseBusiness },
  { role: "ADMIN", label: "Admin", sub: "Full access", icon: ShieldCheck },
];

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-4.5" aria-hidden>
      <path
        fill="#4285F4"
        d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.57-5.15 3.57-8.81Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.88-3.01c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.27A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.55.37-2.27v-3.1H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.37l3.99-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.35.61 4.6 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.63l4 3.1C6.22 6.88 8.87 4.77 12 4.77Z"
      />
    </svg>
  );
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, loginDemo, adoptRemoteUser } = useAuth();
  const nextParam = searchParams.get("next");
  const nextDest = safeNext(nextParam, "/dashboard");
  const justReset = searchParams.get("reset") === "1";
  const [submitting, setSubmitting] = useState(false);
  const [demoBusy, setDemoBusy] = useState<Role | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
    mode: "onSubmit",
  });

  const onSubmit = handleSubmit(async (values) => {
    setSubmitting(true);
    try {
      let result: Awaited<ReturnType<typeof authApi.login>> | ReturnType<typeof login>;
      try {
        result = await authApi.login(values.email, values.password);
      } catch (apiError) {
        if (!isApiNetworkError(apiError)) throw apiError;
        result = login(values.email, values.password);
      }
      if (result.status === "ok") {
        adoptRemoteUser(result.user);
        toast.success(`Welcome back, ${firstName(result.user.name)}.`);
        setSubmitting(false);
        router.replace(nextDest);
        return;
      }
      if (result.status === "two-factor") {
        setPendingTwoFactor(result.user.id, "pendingToken" in result ? result.pendingToken : undefined);
        toast.info("Two-factor authentication is on for this account.");
        setSubmitting(false);
        router.push(`/verify-totp?next=${encodeURIComponent(nextDest)}`);
        return;
      }
      if (result.code) saveDemoEmailCode(result.user.email, result.code);
      const delivered = "delivered" in result ? result.delivered : false;
      toast.info("Verify your email to finish signing in.", {
        description: delivered
          ? `We sent a fresh 6-digit code to ${result.user.email}.`
          : "We sent a fresh 6-digit code to your inbox.",
      });
      setSubmitting(false);
      router.push(
        `/verify-email?email=${encodeURIComponent(result.user.email)}&next=${encodeURIComponent(nextDest)}`,
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : "We couldn't sign you in. Please try again.";
      setError("root", { message });
      setSubmitting(false);
    }
  });

  const handleDemo = async (role: Role) => {
    setDemoBusy(role);
    try {
      let account: Awaited<ReturnType<typeof authApi.demoLogin>>["user"];
      try {
        const result = await authApi.demoLogin(role);
        account = adoptRemoteUser(result.user);
      } catch (apiError) {
        if (!isApiNetworkError(apiError)) throw apiError;
        account = loginDemo(role);
      }
      toast.success(`Signed in as ${account.name}.`, {
        description: account.readOnly
          ? "Demo admin is read-only — every change is disabled."
          : `Exploring the ${role.toLowerCase()} workspace.`,
      });
      setDemoBusy(null);
      router.replace(nextDest.startsWith("/dashboard") ? nextDest : "/dashboard");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Demo account is unavailable.");
      setDemoBusy(null);
    }
  };

  const registerHref = nextParam ? `/register?next=${encodeURIComponent(nextDest)}` : "/register";

  return (
    <AuthCard
      eyebrow="Welcome back"
      title="Sign in to AvailCore"
      description="Track bookings, pay for accepted jobs and manage your services — all in one place."
      footer={
        <>
          New to AvailCore?{" "}
          <Link href={registerHref} className="font-bold text-brand hover:text-brand-strong">
            Create an account
          </Link>
        </>
      }
    >
      {justReset ? (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-success/25 bg-success-soft px-3.5 py-3 text-sm text-success">
          <CircleCheck className="mt-0.5 size-4.5 shrink-0" aria-hidden />
          <p>
            <strong className="font-bold">Password updated.</strong> Sign in with your new password.
          </p>
        </div>
      ) : null}

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {errors.root?.message ? (
          <div
            role="alert"
            className="rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-3 text-sm font-medium text-danger"
          >
            {errors.root.message}
          </div>
        ) : null}

        <Field label="Email address" htmlFor="login-email" error={errors.email?.message}>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={Boolean(errors.email)}
            {...register("email")}
          />
        </Field>

        <Field label="Password" htmlFor="login-password" error={errors.password?.message}>
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            placeholder="Your password"
            aria-invalid={Boolean(errors.password)}
            {...register("password")}
          />
        </Field>

        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-subtle">Demo accounts use password shown below.</p>
          <Link href="/forgot-password" className="text-xs font-bold text-brand hover:text-brand-strong">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" size="lg" className="w-full" loading={submitting}>
          {submitting ? "Signing in…" : "Sign in"}
          {!submitting ? <ArrowRight className="size-4" aria-hidden /> : null}
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-subtle">
        <span className="h-px flex-1 bg-line" aria-hidden />
        or
        <span className="h-px flex-1 bg-line" aria-hidden />
      </div>

      <a
        href={`/api/v1/auth/login/google?next=${encodeURIComponent(nextDest)}`}
        className={buttonStyles({ variant: "outline", size: "lg", className: "w-full" })}
      >
        <GoogleMark />
        Continue with Google
      </a>
      <p className="mt-2 text-center text-[0.6875rem] leading-relaxed text-subtle">
        Opens in this tab and returns to AvailCore through the Google callback.
      </p>

      <div className="mt-6 rounded-2xl border border-dashed border-line-strong bg-surface-2/50 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <p className="eyebrow text-muted">Explore instantly · demo access</p>
          <span className="rounded-full bg-surface px-2 py-0.5 font-mono text-[0.625rem] text-subtle">1-click</span>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {demoRoles.map((item) => (
            <button
              key={item.role}
              type="button"
              onClick={() => handleDemo(item.role)}
              disabled={demoBusy !== null || submitting}
              className="group flex flex-col items-center gap-1.5 rounded-xl border border-line bg-surface px-2 py-3 text-center transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-card disabled:pointer-events-none disabled:opacity-60"
            >
              <span className="grid size-8 place-items-center rounded-lg bg-brand-soft text-brand transition group-hover:bg-brand group-hover:text-on-brand">
                <item.icon className="size-4" aria-hidden />
              </span>
              <span className="text-[0.8125rem] font-bold leading-none text-ink">{item.label}</span>
              <span className="text-[0.625rem] leading-tight text-subtle">{item.sub}</span>
            </button>
          ))}
        </div>
        <div className="mt-3 space-y-1 border-t border-dashed border-line pt-3 font-mono text-[0.625rem] leading-relaxed text-muted">
          <p>
            <span className="text-subtle">customer@availcore.com</span> · Demo@1234
          </p>
          <p>
            <span className="text-subtle">provider@availcore.com</span> · Demo@1234
          </p>
          <p>
            <span className="text-subtle">admin@availcore.com</span> · Admin@1234{" "}
            <span className="font-sans font-semibold text-warning">(full access)</span>
          </p>
          <p>
            <span className="text-subtle">twofactor@availcore.com</span> · Demo@1234{" "}
            <span className="font-sans font-semibold text-brand">(2FA)</span>
          </p>
          <p className="border-t border-dashed border-line pt-2 text-[0.625rem] text-subtle">
            Demo login buttons use backend env credentials. Password for all seeded accounts:{" "}
            <span className="font-semibold text-muted">As1234567890</span>
          </p>
          <p>
            <span className="text-subtle">availcore.admin@gmail.com</span>{" "}
            <span className="font-sans font-semibold text-muted">(Admin)</span>
          </p>
          <p>
            <span className="text-subtle">availcore.provider@gmail.com</span>{" "}
            <span className="font-sans font-semibold text-muted">(Provider)</span>
          </p>
          <p>
            <span className="text-subtle">availcore.customer@gmail.com</span>{" "}
            <span className="font-sans font-semibold text-muted">(Customer)</span>
          </p>
        </div>
      </div>
    </AuthCard>
  );
}
