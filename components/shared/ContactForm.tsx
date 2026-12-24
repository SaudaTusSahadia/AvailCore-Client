"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { CheckCircle2, Send } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Input";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your full name.").max(60, "Keep your name under 60 characters."),
  email: z.string().trim().min(1, "Enter your email address.").email("That doesn't look like a valid email address."),
  topic: z.string().min(1, "Choose what your message is about."),
  message: z
    .string()
    .trim()
    .min(20, "Tell us a little more — at least 20 characters.")
    .max(1500, "Keep your message under 1,500 characters."),
});

type Values = z.infer<typeof schema>;

const topics = [
  "Booking help",
  "Payment or refund",
  "Become a provider",
  "Account or email verification",
  "Report a problem",
  "Something else",
];

export function ContactForm() {
  const [prepared, setPrepared] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", topic: "", message: "" },
    mode: "onSubmit",
  });

  const onSubmit = handleSubmit((values) => {
    const subject = `[AvailCore] ${values.topic} — ${values.name}`;
    const body = `Name: ${values.name}\nEmail: ${values.email}\nTopic: ${values.topic}\n\n${values.message}`;
    const mailto = `mailto:support@availcore.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    try {
      window.location.href = mailto;
    } catch {
      // Some browsers block mailto navigation; the details below remain visible either way.
    }
    setPrepared(true);
    toast.success("Email draft prepared.", {
      description: "Your mail app should open with the message ready to send to support@availcore.com.",
    });
    reset();
  });

  return (
    <form onSubmit={onSubmit} className="surface-card p-5 sm:p-6" noValidate>
      <h2 className="text-lg font-bold text-ink">Send us a message</h2>
      <p className="mt-1 text-sm leading-relaxed text-muted">
        Fill in the form and your default mail app will open with a pre-written email to our support team.
      </p>

      {prepared ? (
        <div
          role="status"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-success/25 bg-success-soft px-3.5 py-3 text-xs leading-relaxed text-success"
        >
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>
            <strong className="font-bold">Draft prepared.</strong> If your mail app did not open, email{" "}
            <a href="mailto:support@availcore.com" className="font-semibold underline underline-offset-2">
              support@availcore.com
            </a>{" "}
            directly.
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

      <div className="mt-5 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="contact-name" error={errors.name?.message}>
            <Input
              id="contact-name"
              autoComplete="name"
              placeholder="Your name"
              aria-invalid={Boolean(errors.name)}
              {...register("name")}
            />
          </Field>
          <Field label="Email address" htmlFor="contact-email" error={errors.email?.message}>
            <Input
              id="contact-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              aria-invalid={Boolean(errors.email)}
              {...register("email")}
            />
          </Field>
        </div>

        <Field label="Topic" htmlFor="contact-topic" error={errors.topic?.message}>
          <Select id="contact-topic" aria-invalid={Boolean(errors.topic)} {...register("topic")}>
            <option value="">Choose a topic…</option>
            {topics.map((topic) => (
              <option key={topic} value={topic}>
                {topic}
              </option>
            ))}
          </Select>
        </Field>

        <Field
          label="Message"
          htmlFor="contact-message"
          error={errors.message?.message}
          hint="Include your booking reference if your question is about a specific visit."
        >
          <Textarea
            id="contact-message"
            rows={6}
            placeholder="Tell us what happened and how we can help."
            aria-invalid={Boolean(errors.message)}
            {...register("message")}
          />
        </Field>

        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
          {isSubmitting ? "Preparing email…" : "Prepare message"}
          {!isSubmitting ? <Send className="size-4" aria-hidden /> : null}
        </Button>

        <p className="text-center text-[0.6875rem] leading-relaxed text-subtle">
          Never include your password, card number or one-time codes in a support message.
        </p>
      </div>
    </form>
  );
}
