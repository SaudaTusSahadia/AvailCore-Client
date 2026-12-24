"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Timer } from "lucide-react";
import { toast } from "sonner";
import { generateTotp } from "@/lib/totp";

/**
 * Local-demo authenticator. A real deployment never exposes the secret or code
 * to the browser; the user reads it from their authenticator app instead.
 */
export function TotpHelper({ secret, label = "Demo authenticator" }: { secret: string; label?: string }) {
  const [code, setCode] = useState("");
  const [remaining, setRemaining] = useState(30);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!secret) {
      setCode("");
      return;
    }
    const refresh = async () => {
      try {
        const next = await generateTotp(secret);
        if (cancelled) return;
        setCode(next);
        setRemaining(30 - (Math.floor(Date.now() / 1000) % 30));
      } catch {
        if (!cancelled) setCode("");
      }
    };
    void refresh();
    const timer = window.setInterval(() => void refresh(), 1000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [secret]);

  const copy = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success("Authenticator code copied.");
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.info("Copy the code manually.");
    }
  };

  return (
    <div className="rounded-2xl border border-dashed border-brand/35 bg-brand-soft/50 p-3.5">
      <div className="flex items-center gap-2 text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-brand-strong">
        <Timer className="size-3.5" aria-hidden />
        {label}
        <span className="ml-auto rounded-full bg-surface px-2 py-0.5 font-mono text-[0.5625rem] font-medium normal-case tracking-normal text-subtle">
          local demo only
        </span>
      </div>
      <div className="mt-2.5 flex items-center justify-between gap-3">
        <span className="nums font-mono text-[1.6rem] font-semibold leading-none tracking-[0.2em] text-ink">
          {code ? `${code.slice(0, 3)} ${code.slice(3)}` : "…… ……"}
        </span>
        <button
          type="button"
          onClick={() => void copy()}
          disabled={!code}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-muted transition hover:border-brand/40 hover:text-brand disabled:opacity-50"
        >
          {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <div className="mt-3 flex items-center gap-2.5">
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-surface">
          <div
            className="h-full rounded-full bg-brand transition-[width] duration-1000 ease-linear"
            style={{ width: `${Math.max(4, (remaining / 30) * 100)}%` }}
          />
        </div>
        <span className="nums text-[0.6875rem] font-medium text-muted">new code in {remaining}s</span>
      </div>
    </div>
  );
}
