"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  Check,
  Copy,
  ExternalLink,
  KeyRound,
  LockKeyhole,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Smartphone,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { isApiNetworkError, usersApi } from "@/lib/api";
import {
  beginTotpSetup,
  changeAccountPassword,
  confirmTotpSetup,
  disableTotpForUser,
} from "@/lib/db";
import { TotpHelper } from "@/components/auth/TotpHelper";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Input";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import { OtpInput } from "@/components/ui/OtpInput";
import { PageHeader } from "@/components/ui/PageHeader";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Skeleton } from "@/components/ui/States";

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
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
  })
  .refine((values) => values.newPassword !== values.currentPassword, {
    path: ["newPassword"],
    message: "Choose a new password that's different from your current one.",
  });

type PasswordValues = z.infer<typeof passwordSchema>;

function ChangePasswordCard({ userId, readOnly }: { userId: string; readOnly: boolean }) {
  const [submitting, setSubmitting] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
    mode: "onSubmit",
  });

  const onSubmit = handleSubmit(async (values) => {
    setSubmitting(true);
    try {
      try {
        await usersApi.changePassword(values.currentPassword, values.newPassword);
      } catch (apiError) {
        if (!isApiNetworkError(apiError)) throw apiError;
        changeAccountPassword(userId, values.currentPassword, values.newPassword);
      }
      reset();
      toast.success("Password updated.", { description: "Use your new password the next time you sign in." });
    } catch (err) {
      const message = err instanceof Error ? err.message : "We couldn't update your password. Try again.";
      if (/current password/i.test(message)) setError("currentPassword", { message });
      else setError("root", { message });
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <form onSubmit={onSubmit} className="surface-card p-5 sm:p-6" noValidate>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-brand-soft text-brand">
            <LockKeyhole className="size-4.5" aria-hidden />
          </span>
          <div>
            <h2 className="text-base font-bold text-ink">Password</h2>
            <p className="text-xs text-muted">Last changed by you — never shared with providers.</p>
          </div>
        </div>
      </div>

      {readOnly ? (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-warning/25 bg-warning-soft px-3.5 py-3 text-xs leading-relaxed text-warning">
          <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>
            <strong className="font-bold">Read-only demo admin.</strong> Password changes are disabled in this session.
          </p>
        </div>
      ) : null}

      {errors.root?.message ? (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-3 text-sm font-medium text-danger"
        >
          {errors.root.message}
        </div>
      ) : null}

      <fieldset disabled={readOnly || submitting} className="mt-5 space-y-4">
        <Field label="Current password" htmlFor="security-current" error={errors.currentPassword?.message}>
          <PasswordInput
            id="security-current"
            autoComplete="current-password"
            placeholder="Enter current password"
            aria-invalid={Boolean(errors.currentPassword)}
            {...register("currentPassword")}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="New password"
            htmlFor="security-new"
            error={errors.newPassword?.message}
            hint="8+ characters with a letter and a number."
          >
            <PasswordInput
              id="security-new"
              autoComplete="new-password"
              placeholder="New password"
              aria-invalid={Boolean(errors.newPassword)}
              {...register("newPassword")}
            />
          </Field>
          <Field label="Confirm new password" htmlFor="security-confirm" error={errors.confirmPassword?.message}>
            <PasswordInput
              id="security-confirm"
              autoComplete="new-password"
              placeholder="Repeat new password"
              aria-invalid={Boolean(errors.confirmPassword)}
              {...register("confirmPassword")}
            />
          </Field>
        </div>
        <div className="flex justify-end border-t border-line pt-4">
          <Button type="submit" loading={submitting} disabled={readOnly}>
            <KeyRound className="size-4" aria-hidden />
            {submitting ? "Updating…" : "Update password"}
          </Button>
        </div>
      </fieldset>
    </form>
  );
}

function TwoFactorCard({
  userId,
  userEmail,
  enabled,
  currentSecret,
  readOnly,
}: {
  userId: string;
  userEmail: string;
  enabled: boolean;
  currentSecret: string;
  readOnly: boolean;
}) {
  const { adoptRemoteUser } = useAuth();
  const [setupOpen, setSetupOpen] = useState(false);
  const [setupStarting, setSetupStarting] = useState(false);
  const [setupSecret, setSetupSecret] = useState("");
  const [setupUri, setSetupUri] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [setupCode, setSetupCode] = useState("");
  const [setupError, setSetupError] = useState("");
  const [setupBusy, setSetupBusy] = useState(false);
  const [disableOpen, setDisableOpen] = useState(false);
  const [disableCode, setDisableCode] = useState("");
  const [disableError, setDisableError] = useState("");
  const [disableBusy, setDisableBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const otpUri =
    setupUri ||
    (setupSecret
      ? `otpauth://totp/AvailCore:${encodeURIComponent(userEmail)}?secret=${setupSecret}&issuer=AvailCore`
      : "");

  useEffect(() => {
    if (!otpUri) {
      setQrDataUrl("");
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(otpUri, { width: 200, margin: 2 })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl("");
      });
    return () => {
      cancelled = true;
    };
  }, [otpUri]);

  const openSetup = async () => {
    if (setupStarting) return;
    setSetupStarting(true);
    try {
      let secret = "";
      let otpauthUrl = "";
      try {
        const remote = await usersApi.beginTotpSetup();
        secret = remote.secret;
        otpauthUrl = remote.otpauthUrl;
      } catch (apiError) {
        if (!isApiNetworkError(apiError)) throw apiError;
        ({ secret } = beginTotpSetup(userId));
      }
      setSetupSecret(secret);
      setSetupUri(otpauthUrl);
      setSetupCode("");
      setSetupError("");
      setSetupOpen(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "We couldn't start two-factor setup.");
    } finally {
      setSetupStarting(false);
    }
  };

  const closeSetup = () => {
    if (setupBusy) return;
    setSetupOpen(false);
    setSetupSecret("");
    setSetupUri("");
    setQrDataUrl("");
    setSetupCode("");
    setSetupError("");
  };

  const confirmSetup = async () => {
    if (setupCode.length !== 6) {
      setSetupError("Enter the 6-digit code from your authenticator app.");
      return;
    }
    setSetupBusy(true);
    setSetupError("");
    try {
      try {
        const { user } = await usersApi.confirmTotpSetup(setupCode);
        adoptRemoteUser(user);
      } catch (apiError) {
        if (!isApiNetworkError(apiError)) throw apiError;
        await confirmTotpSetup(userId, setupCode);
      }
      toast.success("Two-factor authentication is on.", {
        description: "From now on, signing in asks for a code from your authenticator app.",
      });
      setSetupBusy(false);
      setSetupOpen(false);
      setSetupSecret("");
      setSetupUri("");
      setQrDataUrl("");
      setSetupCode("");
    } catch (err) {
      setSetupError(err instanceof Error ? err.message : "That code didn't match. Try again.");
      setSetupBusy(false);
    }
  };

  const openDisable = () => {
    setDisableCode("");
    setDisableError("");
    setDisableOpen(true);
  };

  const confirmDisable = async () => {
    if (disableCode.length !== 6) {
      setDisableError("Enter the current 6-digit code from your authenticator app.");
      return;
    }
    setDisableBusy(true);
    setDisableError("");
    try {
      try {
        const { user } = await usersApi.disableTotp(disableCode);
        adoptRemoteUser(user);
      } catch (apiError) {
        if (!isApiNetworkError(apiError)) throw apiError;
        await disableTotpForUser(userId, disableCode);
      }
      toast.success("Two-factor authentication is off.", {
        description: "Signing in now only needs your email and password.",
      });
      setDisableBusy(false);
      setDisableOpen(false);
      setDisableCode("");
    } catch (err) {
      setDisableError(err instanceof Error ? err.message : "That code didn't work. Try again.");
      setDisableBusy(false);
    }
  };

  const copySecret = async () => {
    try {
      await navigator.clipboard.writeText(setupSecret);
      setCopied(true);
      toast.success("Setup key copied.");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.info("Select the setup key and copy it manually.");
    }
  };

  return (
    <section className="surface-card p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-brand-soft text-brand">
            <Smartphone className="size-4.5" aria-hidden />
          </span>
          <div>
            <h2 className="text-base font-bold text-ink">Two-factor authentication</h2>
            <p className="text-xs text-muted">A second step at sign-in using an authenticator app.</p>
          </div>
        </div>
        <Badge tone={enabled ? "success" : "neutral"} dot>
          {enabled ? "On" : "Off"}
        </Badge>
      </div>

      <div className="mt-5 rounded-2xl border border-line bg-surface-2/50 p-4">
        <div className="flex items-start gap-3">
          <span
            className={`grid size-9 shrink-0 place-items-center rounded-xl ${
              enabled ? "bg-success-soft text-success" : "bg-surface text-subtle shadow-sm"
            }`}
          >
            {enabled ? <ShieldCheck className="size-4.5" aria-hidden /> : <ShieldOff className="size-4.5" aria-hidden />}
          </span>
          <div>
            <h3 className="text-sm font-bold text-ink">
              {enabled ? "Your account is protected by 2FA" : "Add a second lock to your account"}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              {enabled
                ? "When you sign in with your password, AvailCore asks for a 6-digit code from your authenticator app before opening a session. Turning it off takes effect immediately."
                : "With 2FA on, your password alone isn't enough to sign in. You'll enter a 6-digit code from Google Authenticator, Microsoft Authenticator or Authy after your password."}
            </p>
          </div>
        </div>

        <ul className="mt-4 grid gap-2 text-xs text-muted sm:grid-cols-2">
          {["Codes refresh every 30 seconds", "Works offline on your phone", "Confirmation code required to turn off", "Takes about a minute to set up"].map(
            (item) => (
              <li key={item} className="flex items-center gap-2">
                <span className="size-1.5 shrink-0 rounded-full bg-brand" aria-hidden />
                {item}
              </li>
            ),
          )}
        </ul>
      </div>

      {readOnly ? (
        <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-warning">
          <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          Demo admin is read-only, so two-factor settings can&apos;t be changed in this session.
        </p>
      ) : null}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
        <p className="text-xs leading-relaxed text-muted">
          {enabled
            ? "Lost your authenticator? Contact support to recover your account."
            : "Recommended for providers and admins."}
        </p>
        {enabled ? (
          <Button variant="danger-soft" onClick={openDisable} disabled={readOnly}>
            <ShieldOff className="size-4" aria-hidden />
            Turn off 2FA
          </Button>
        ) : (
          <Button onClick={() => void openSetup()} loading={setupStarting} disabled={readOnly}>
            <ShieldCheck className="size-4" aria-hidden />
            {setupStarting ? "Preparing…" : "Set up 2FA"}
          </Button>
        )}
      </div>

      {/* Enable modal */}
      <Modal
        open={setupOpen}
        onClose={closeSetup}
        title="Set up two-factor authentication"
        description="Add AvailCore to your authenticator app, then confirm with the 6-digit code it shows."
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={closeSetup} disabled={setupBusy}>
              Cancel
            </Button>
            <Button onClick={() => void confirmSetup()} loading={setupBusy}>
              {setupBusy ? "Verifying…" : "Verify & enable 2FA"}
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          <div>
            <p className="text-sm font-bold text-ink">
              <span className="mr-1.5 inline-grid size-5 place-items-center rounded-full bg-brand text-[0.6875rem] font-bold text-on-brand">
                1
              </span>
              Scan QR code with your authenticator app
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">
              Open <strong className="font-semibold text-ink">Google Authenticator</strong> or{" "}
              <strong className="font-semibold text-ink">Microsoft Authenticator</strong>, tap{" "}
              <strong className="font-semibold text-ink">+ / Scan QR code</strong>, or enter the setup key below manually.
            </p>
            {qrDataUrl ? (
              <div className="mt-3 flex justify-center rounded-2xl border border-line bg-white p-4">
                <img
                  src={qrDataUrl}
                  alt="QR code for AvailCore two-factor authentication"
                  width={200}
                  height={200}
                  className="size-44 rounded-lg sm:size-48"
                />
              </div>
            ) : null}
            <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-2/60 px-3.5 py-3">
              <code className="break-all font-mono text-sm font-semibold tracking-[0.12em] text-ink">
                {setupSecret}
              </code>
              <button
                type="button"
                onClick={() => void copySecret()}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-muted transition hover:border-brand/40 hover:text-brand"
              >
                {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            {otpUri ? (
              <a
                href={otpUri}
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
              >
                <ExternalLink className="size-3.5" aria-hidden />
                Open directly in a mobile authenticator app
              </a>
            ) : null}
          </div>

          <div>
            <p className="text-sm font-bold text-ink">
              <span className="mr-1.5 inline-grid size-5 place-items-center rounded-full bg-brand text-[0.6875rem] font-bold text-on-brand">
                2
              </span>
              Get the current code
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">
              Use the code from your authenticator app. For this local demo, the current code is also shown here:
            </p>
            <div className="mt-3">
              {setupSecret ? <TotpHelper secret={setupSecret} label="Demo authenticator · new secret" /> : null}
            </div>
          </div>

          <div>
            <p className="text-sm font-bold text-ink">
              <span className="mr-1.5 inline-grid size-5 place-items-center rounded-full bg-brand text-[0.6875rem] font-bold text-on-brand">
                3
              </span>
              Enter the 6-digit code
            </p>
            <div className="mt-3">
              <Field htmlFor="setup-otp-0" error={setupError}>
                <OtpInput
                  value={setupCode}
                  onChange={(value) => {
                    setSetupCode(value);
                    if (setupError) setSetupError("");
                  }}
                  invalid={Boolean(setupError)}
                  disabled={setupBusy}
                  label="New authenticator code"
                />
              </Field>
            </div>
            <p className="mt-2 text-[0.6875rem] leading-relaxed text-subtle">
              Nothing changes until you confirm. Closing this dialog discards the setup key.
            </p>
          </div>
        </div>
      </Modal>

      {/* Disable modal */}
      <Modal
        open={disableOpen}
        onClose={() => {
          if (!disableBusy) setDisableOpen(false);
        }}
        title="Turn off two-factor authentication?"
        description="Enter the current code from your authenticator app. Once 2FA is off, your password alone can open your account."
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setDisableOpen(false)} disabled={disableBusy}>
              Keep 2FA on
            </Button>
            <Button variant="danger" onClick={() => void confirmDisable()} loading={disableBusy}>
              {disableBusy ? "Turning off…" : "Turn off 2FA"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {currentSecret ? <TotpHelper secret={currentSecret} label="Demo authenticator · current code" /> : null}
          <Field label="Authenticator code" htmlFor="disable-otp-0" error={disableError}>
            <OtpInput
              value={disableCode}
              onChange={(value) => {
                setDisableCode(value);
                if (disableError) setDisableError("");
              }}
              invalid={Boolean(disableError)}
              disabled={disableBusy}
              autoFocus
              label="Current authenticator code"
            />
          </Field>
        </div>
      </Modal>
    </section>
  );
}

function SessionCard({ readOnly }: { readOnly: boolean }) {
  const router = useRouter();
  const { logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const confirm = () => {
    setBusy(true);
    logout();
    toast.success("Signed out. See you soon.");
    router.replace("/login");
  };

  return (
    <section className="surface-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-surface-2 text-muted">
          <LogOut className="size-4.5" aria-hidden />
        </span>
        <div>
          <h2 className="text-base font-bold text-ink">Session on this device</h2>
          <p className="mt-0.5 max-w-xl text-xs leading-relaxed text-muted">
            {readOnly
              ? "You're using the read-only demo admin session. Sign out to try the full-access admin or another role."
              : "This browser holds one active AvailCore session. Signing out clears it everywhere in this browser and asks for your password next time."}
          </p>
        </div>
      </div>
      <Button variant="outline" onClick={() => setOpen(true)} className="shrink-0">
        <LogOut className="size-4" aria-hidden />
        Sign out
      </Button>

      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={confirm}
        title="Sign out of AvailCore?"
        description="You'll need to sign in again to open your dashboard."
        confirmLabel="Sign out"
        cancelLabel="Stay signed in"
        tone="primary"
        loading={busy}
      />
    </section>
  );
}

export function SecurityCenter() {
  const { user, ready } = useAuth();
  const { db } = useData();

  if (!ready || !user) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-44" />
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-96 w-full rounded-2xl" />
          <Skeleton className="h-80 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  const rawSecret = db?.users.find((item) => item.id === user.id)?.totpSecret ?? "";
  const readOnly = Boolean(user.readOnly);

  return (
    <div className="space-y-6 sm:space-y-7">
      <PageHeader
        eyebrow="Account"
        title="Security"
        description="Manage your password, two-factor authentication and the session on this device."
        actions={
          <Badge tone={user.twoFactorEnabled ? "success" : "neutral"} dot>
            {user.twoFactorEnabled ? "2FA protected" : "2FA off"}
          </Badge>
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <ChangePasswordCard userId={user.id} readOnly={readOnly} />
        <TwoFactorCard
          userId={user.id}
          userEmail={user.email}
          enabled={user.twoFactorEnabled}
          currentSecret={rawSecret}
          readOnly={readOnly}
        />
      </div>

      <SessionCard readOnly={readOnly} />
    </div>
  );
}
