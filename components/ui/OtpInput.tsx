"use client";

import { useEffect, useRef, type ClipboardEvent, type KeyboardEvent } from "react";
import clsx from "clsx";

export function OtpInput({
  value,
  onChange,
  length = 6,
  disabled = false,
  invalid = false,
  autoFocus = false,
  label = "Verification code",
}: {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  disabled?: boolean;
  invalid?: boolean;
  autoFocus?: boolean;
  label?: string;
}) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length }, (_, index) => value[index] ?? "");

  useEffect(() => {
    if (autoFocus) refs.current[0]?.focus();
  }, [autoFocus]);

  const setAt = (index: number, raw: string) => {
    const incoming = raw.replace(/\D/g, "");
    if (!incoming) {
      const next = digits.slice();
      next[index] = "";
      onChange(next.join("").slice(0, length));
      return;
    }
    const next = digits.slice();
    let cursor = index;
    for (const char of incoming) {
      if (cursor >= length) break;
      next[cursor] = char;
      cursor += 1;
    }
    onChange(next.join("").replace(/\s/g, "").slice(0, length));
    if (cursor < length) {
      refs.current[cursor]?.focus();
      refs.current[cursor]?.select();
    } else {
      refs.current[length - 1]?.focus();
    }
  };

  const onKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace") {
      event.preventDefault();
      const next = digits.slice();
      if (next[index]) {
        next[index] = "";
        onChange(next.join(""));
      } else if (index > 0) {
        next[index - 1] = "";
        onChange(next.join(""));
        refs.current[index - 1]?.focus();
      }
      return;
    }
    if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      refs.current[index - 1]?.focus();
    }
    if (event.key === "ArrowRight" && index < length - 1) {
      event.preventDefault();
      refs.current[index + 1]?.focus();
    }
  };

  const onPaste = (index: number, event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "");
    if (!pasted) return;
    event.preventDefault();
    const next = Array.from({ length }, (_, i) => (i < index ? digits[i] ?? "" : ""));
    let cursor = index;
    for (const char of pasted) {
      if (cursor >= length) break;
      next[cursor] = char;
      cursor += 1;
    }
    onChange(next.join(""));
    const focusIndex = Math.min(cursor, length - 1);
    refs.current[focusIndex]?.focus();
  };

  return (
    <div role="group" aria-label={label} className="flex items-center justify-between gap-2">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(element) => {
            refs.current[index] = element;
          }}
          value={digit}
          onChange={(event) => setAt(index, event.target.value)}
          onKeyDown={(event) => onKeyDown(index, event)}
          onPaste={(event) => onPaste(index, event)}
          onFocus={(event) => event.target.select()}
          disabled={disabled}
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          maxLength={length}
          aria-label={`Digit ${index + 1} of ${length}`}
          aria-invalid={invalid || undefined}
          className={clsx(
            "nums h-12 w-full min-w-0 max-w-[3.25rem] rounded-xl border bg-surface text-center font-display text-xl font-bold text-ink transition focus:outline-none focus:ring-4 disabled:cursor-not-allowed disabled:opacity-55 sm:h-13 sm:text-2xl",
            invalid
              ? "border-danger focus:border-danger focus:ring-danger/15"
              : "border-line hover:border-line-strong focus:border-brand focus:ring-brand/15",
            digit ? "border-brand/45" : "",
          )}
        />
      ))}
    </div>
  );
}
