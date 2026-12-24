"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, LoaderCircle, SendHorizontal, Sparkles, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ApiError, chatApi, isApiNetworkError } from "@/lib/api";
import {
  CHAT_GUEST_LIMIT,
  localChatReply,
  readLocalGuestUsed,
  writeLocalGuestUsed,
  type ChatAction,
  type ChatIntent,
  type GuestUsage,
} from "@/lib/chat";
import { buttonStyles } from "@/components/ui/Button";

const WELCOME_ID = "welcome";
const WELCOME_TEXT =
  "Hi! I'm the AvailCore assistant. Ask me to find a home service by category, area or budget, or ask about login and registration.";
const SUGGESTIONS = [
  "AC service in Dhanmondi",
  "Deep cleaning under ৳2000",
  "How do I reset my password?",
  "Create an account",
];

type UiMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  action?: ChatAction;
  intent?: ChatIntent;
};

const WELCOME_MESSAGE: UiMessage = {
  id: WELCOME_ID,
  role: "assistant",
  content: WELCOME_TEXT,
};

export default function ChatWidget() {
  const router = useRouter();
  const { user, ready: authReady } = useAuth();

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<UiMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guestRemaining, setGuestRemaining] = useState<number | null>(null);
  const [guestChecked, setGuestChecked] = useState(false);

  const idRef = useRef(0);
  const sendingRef = useRef(false);
  const redirectTimerRef = useRef<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const nextId = () => {
    idRef.current += 1;
    return `m-${Date.now()}-${idRef.current}`;
  };

  const clearRedirectTimer = useCallback(() => {
    if (redirectTimerRef.current !== null) {
      window.clearTimeout(redirectTimerRef.current);
      redirectTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearRedirectTimer, [clearRedirectTimer]);

  // Keep the guest quota in sync with the server (or local fallback when offline).
  useEffect(() => {
    if (!authReady) return;

    if (user) {
      setGuestRemaining(null);
      setGuestChecked(true);
      return;
    }

    let cancelled = false;
    setGuestChecked(false);

    chatApi
      .status()
      .then((status) => {
        if (cancelled) return;
        if (status.authenticated) {
          setGuestRemaining(null);
        } else {
          const used = status.guest?.used ?? readLocalGuestUsed();
          writeLocalGuestUsed(used);
          setGuestRemaining(Math.max(0, CHAT_GUEST_LIMIT - used));
        }
        setGuestChecked(true);
      })
      .catch(() => {
        if (cancelled) return;
        setGuestRemaining(Math.max(0, CHAT_GUEST_LIMIT - readLocalGuestUsed()));
        setGuestChecked(true);
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 80);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, sending, guestRemaining, error, open]);

  const limitReached = !user && guestRemaining !== null && guestRemaining <= 0;
  const isUnlimited = Boolean(user) || (guestChecked && guestRemaining === null);

  const scheduleServiceRedirect = useCallback(
    (href: string) => {
      clearRedirectTimer();
      redirectTimerRef.current = window.setTimeout(() => {
        redirectTimerRef.current = null;
        router.push(href);
        setOpen(false);
      }, 900);
    },
    [clearRedirectTimer, router],
  );

  const applyGuestUsage = (guest: GuestUsage | null) => {
    if (guest) {
      writeLocalGuestUsed(guest.used);
      setGuestRemaining(guest.remaining);
      setGuestChecked(true);
      return;
    }
    if (user) {
      setGuestRemaining(null);
      setGuestChecked(true);
    }
  };

  const submitMessage = async (raw: string) => {
    const text = raw.trim();
    if (!text || sendingRef.current || limitReached) return;

    clearRedirectTimer();
    setError(null);
    sendingRef.current = true;
    setSending(true);

    const userMessage: UiMessage = { id: nextId(), role: "user", content: text };
    const history = [...messages, userMessage]
      .filter((message) => message.id !== WELCOME_ID)
      .slice(-4)
      .map((message) => ({ role: message.role, content: message.content }));

    setMessages((current) => [...current, userMessage]);
    setInput("");

    const appendReply = (reply: {
      content: string;
      action?: ChatAction;
      intent?: ChatIntent;
    }) => {
      setMessages((current) => [
        ...current,
        { id: nextId(), role: "assistant", content: reply.content, action: reply.action, intent: reply.intent },
      ]);
    };

    try {
      const result = await chatApi.message(text, history);
      applyGuestUsage(result.guest);
      appendReply({ content: result.reply, action: result.action, intent: result.intent });
      if (result.intent === "SERVICE" && result.action?.href.startsWith("/services")) {
        scheduleServiceRedirect(result.action.href);
      }
    } catch (err) {
      if (isApiNetworkError(err)) {
        const fallback = localChatReply(text);
        if (!user) {
          const used = Math.min(CHAT_GUEST_LIMIT, readLocalGuestUsed() + 1);
          writeLocalGuestUsed(used);
          setGuestRemaining(Math.max(0, CHAT_GUEST_LIMIT - used));
          setGuestChecked(true);
        }
        appendReply({ content: fallback.reply, action: fallback.action, intent: fallback.intent });
        if (fallback.intent === "SERVICE" && fallback.action?.href.startsWith("/services")) {
          scheduleServiceRedirect(fallback.action.href);
        }
      } else if (err instanceof ApiError && err.status === 429) {
        setGuestRemaining(0);
        setGuestChecked(true);
        appendReply({
          content:
            "You've used all 3 free guest messages. Log in or create a free account to keep chatting with unlimited messages.",
          action: { label: "Go to login", href: "/login" },
          intent: "AUTH",
        });
      } else {
        const message = err instanceof Error ? err.message : "The assistant could not reply. Please try again.";
        setError(message);
      }
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitMessage(input);
  };

  const closePanel = () => {
    clearRedirectTimer();
    setOpen(false);
  };

  const handleActionClick = () => {
    clearRedirectTimer();
    setOpen(false);
  };

  const panelSubtitle = !authReady || !guestChecked
    ? "Checking chat availability..."
    : isUnlimited
      ? "Signed in - unlimited messages"
      : guestRemaining === 0
        ? "Free guest limit reached"
        : `${guestRemaining ?? CHAT_GUEST_LIMIT} of ${CHAT_GUEST_LIMIT} free messages left`;

  const launcherHint = !authReady || !guestChecked
    ? "Checking chat..."
    : isUnlimited
      ? "Unlimited chat"
      : guestRemaining === 0
        ? "Sign in to continue"
        : `${guestRemaining} free message${guestRemaining === 1 ? "" : "s"}`;

  const showSuggestions = messages.length === 1 && !sending && !limitReached;
  const visibleMessages = useMemo(() => messages, [messages]);

  return (
    <>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open AvailCore AI assistant"
          aria-expanded={false}
          aria-controls="availcore-chat-panel"
          className="group fixed bottom-4 right-4 z-[70] inline-flex h-14 items-center gap-2.5 rounded-full border border-white/15 bg-navy pl-2 pr-4 text-white shadow-pop transition hover:-translate-y-0.5 hover:bg-navy-2 sm:bottom-6 sm:right-6"
        >
          <span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-brand text-on-brand shadow-[0_8px_18px_-8px_var(--brand)]">
            <Sparkles className="size-5" aria-hidden />
            <span
              aria-hidden
              className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full border-2 border-navy bg-emerald-400"
            />
          </span>
          <span className="flex flex-col items-start text-left leading-tight">
            <span className="text-[0.8125rem] font-bold tracking-[-0.01em]">Ask AvailCore AI</span>
            <span className="mt-0.5 text-[0.625rem] font-medium text-blue-100/75">{launcherHint}</span>
          </span>
        </button>
      ) : null}

      {open ? (
        <section
          id="availcore-chat-panel"
          role="dialog"
          aria-modal="false"
          aria-label="AvailCore AI assistant"
          className="animate-fade fixed bottom-3 right-3 z-[75] flex h-[min(34rem,calc(100dvh-1.5rem))] w-[calc(100vw-1.5rem)] max-w-[24rem] flex-col overflow-hidden rounded-3xl border border-line bg-surface text-ink shadow-pop sm:bottom-6 sm:right-6 sm:h-[min(34rem,calc(100dvh-3rem))]"
        >
          <header className="relative flex shrink-0 items-center justify-between gap-3 overflow-hidden bg-navy px-4 py-3.5 text-white">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-10 -top-14 size-36 rounded-full bg-blue-500/25 blur-2xl"
            />
            <div className="relative flex min-w-0 items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-white/10 text-blue-100 ring-1 ring-white/15">
                <Sparkles className="size-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold tracking-[-0.01em]">AvailCore Assistant</p>
                <p className="mt-0.5 flex items-center gap-1.5 text-[0.6875rem] text-blue-100/75">
                  <span className="size-1.5 shrink-0 rounded-full bg-emerald-400" aria-hidden />
                  <span className="truncate">{panelSubtitle}</span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={closePanel}
              aria-label="Close chat"
              className="relative grid size-9 shrink-0 place-items-center rounded-full text-blue-100 transition hover:bg-white/10 hover:text-white"
            >
              <X className="size-4.5" aria-hidden />
            </button>
          </header>

          <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto bg-canvas px-3.5 py-4">
            <div className="space-y-3.5" role="log" aria-live="polite" aria-label="Chat messages">
              {visibleMessages.map((message) => {
                const isUser = message.role === "user";
                return (
                  <div key={message.id} className={isUser ? "flex justify-end" : "flex items-start gap-2.5"}>
                    {!isUser ? (
                      <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                        <Sparkles className="size-3.5" aria-hidden />
                      </span>
                    ) : null}
                    <div className={isUser ? "max-w-[85%]" : "min-w-0 max-w-[85%]"}>
                      <div
                        className={
                          isUser
                            ? "whitespace-pre-wrap break-words rounded-2xl rounded-tr-md bg-brand px-3.5 py-2.5 text-[0.8125rem] leading-relaxed text-on-brand shadow-[0_10px_22px_-16px_var(--brand)]"
                            : "whitespace-pre-wrap break-words rounded-2xl rounded-tl-md border border-line bg-surface px-3.5 py-2.5 text-[0.8125rem] leading-relaxed text-ink shadow-sm"
                        }
                      >
                        {message.content}
                      </div>
                      {!isUser && message.action ? (
                        <Link
                          href={message.action.href}
                          onClick={handleActionClick}
                          className={buttonStyles({
                            size: "sm",
                            className: "mt-2 h-9 max-w-full px-3.5 text-xs",
                          })}
                        >
                          <span className="truncate">{message.action.label}</span>
                          <ArrowRight className="size-3.5" aria-hidden />
                        </Link>
                      ) : null}
                    </div>
                  </div>
                );
              })}

              {sending ? (
                <div className="flex items-start gap-2.5" role="status" aria-label="Assistant is typing">
                  <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                    <Sparkles className="size-3.5" aria-hidden />
                  </span>
                  <div className="flex items-center gap-1 rounded-2xl rounded-tl-md border border-line bg-surface px-3.5 py-3 shadow-sm">
                    {[0, 150, 300].map((delay) => (
                      <span
                        key={delay}
                        className="size-1.5 animate-bounce rounded-full bg-subtle"
                        style={{ animationDelay: `${delay}ms` }}
                      />
                    ))}
                  </div>
                </div>
              ) : null}

              {showSuggestions ? (
                <div className="flex flex-wrap gap-2 pt-1">
                  {SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => void submitMessage(suggestion)}
                      className="rounded-full border border-line bg-surface px-3 py-1.5 text-[0.6875rem] font-semibold text-muted transition hover:border-brand/40 hover:bg-brand-soft hover:text-brand-strong"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              ) : null}

              {limitReached ? (
                <div className="rounded-2xl border border-brand/20 bg-brand-soft p-3.5">
                  <p className="text-xs font-bold text-brand-strong">Free guest messages used</p>
                  <p className="mt-1 text-[0.6875rem] leading-relaxed text-muted">
                    Sign in for unlimited chat, bookings, payments and receipts.
                  </p>
                  <div className="mt-3 flex gap-2">
                    <Link
                      href="/login"
                      onClick={handleActionClick}
                      className={buttonStyles({ size: "sm", className: "h-9 flex-1 px-3 text-xs" })}
                    >
                      Log in
                    </Link>
                    <Link
                      href="/register"
                      onClick={handleActionClick}
                      className={buttonStyles({
                        variant: "outline",
                        size: "sm",
                        className: "h-9 flex-1 px-3 text-xs",
                      })}
                    >
                      Register
                    </Link>
                  </div>
                </div>
              ) : null}
            </div>
          </div>

          <form onSubmit={onSubmit} className="shrink-0 border-t border-line bg-surface p-3">
            {error ? (
              <p role="alert" className="mb-2 rounded-lg bg-danger-soft px-2.5 py-1.5 text-[0.6875rem] font-medium text-danger">
                {error}
              </p>
            ) : null}
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                maxLength={500}
                disabled={sending || limitReached}
                aria-label="Message the AvailCore assistant"
                placeholder={limitReached ? "Sign in to keep chatting..." : "Ask about a service or your account..."}
                className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-canvas px-3.5 text-[0.8125rem] text-ink placeholder:text-subtle transition focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15 disabled:cursor-not-allowed disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={sending || limitReached || !input.trim()}
                aria-label="Send message"
                className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand text-on-brand shadow-[0_10px_20px_-12px_var(--brand)] transition hover:bg-brand-strong disabled:pointer-events-none disabled:opacity-40"
              >
                {sending ? (
                  <LoaderCircle className="size-4.5 animate-spin" aria-hidden />
                ) : (
                  <SendHorizontal className="size-4.5" aria-hidden />
                )}
              </button>
            </div>
            <p className="mt-2 text-center text-[0.625rem] text-subtle">
              AI may make mistakes. Check service details before booking.
            </p>
          </form>
        </section>
      ) : null}
    </>
  );
}
