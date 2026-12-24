"use client";

import { Check, Copy, MailCheck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function DemoInbox({
  code,
  email,
  label = "Development fallback code",
  sent = false,
}: {
  code: string;
  email?: string;
  label?: string;
  sent?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success("Code copied.");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.info("Select the code and copy it manually.");
    }
  };

  return (
    <div className="rounded-2xl border border-dashed border-brand/35 bg-brand-soft/50 p-3.5">
      <div className="flex items-center gap-2 text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-brand-strong">
        <MailCheck className="size-3.5" aria-hidden />
        {label}
        <span className="ml-auto rounded-full bg-surface px-2 py-0.5 font-mono text-[0.5625rem] font-medium normal-case tracking-normal text-subtle">
          dev only
        </span>
      </div>
      {code ? (
        <>
          <div className="mt-2.5 flex items-center justify-between gap-3">
            <span className="nums font-mono text-[1.6rem] font-semibold leading-none tracking-[0.2em] text-ink">
              {code}
            </span>
            <button
              type="button"
              onClick={() => void copy()}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-muted transition hover:border-brand/40 hover:text-brand"
            >
              {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <p className="mt-2 text-[0.6875rem] leading-relaxed text-muted">
            Email delivery is not configured on this server, so the code is shown here instead of being
            emailed{email ? ` to ${email}` : ""}. Add SMTP credentials in the server environment to deliver real email.
          </p>
        </>
      ) : sent ? (
        <p className="mt-2 text-xs leading-relaxed text-muted">
          We emailed a 6-digit code{email ? ` to ${email}` : ""}. It expires in 10 minutes. Check your inbox and spam
          folder.
        </p>
      ) : (
        <p className="mt-2 text-xs leading-relaxed text-muted">
          A 6-digit code is sent to your email inbox. Use <strong className="font-semibold text-ink">Resend code</strong>{" "}
          if you need a fresh one.
        </p>
      )}
    </div>
  );
}
