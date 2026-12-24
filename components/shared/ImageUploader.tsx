"use client";

import { useRef, useState } from "react";
import { ImageUp, LoaderCircle, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { ApiError, isApiNetworkError, uploadsApi } from "@/lib/api";

const ACCEPTED = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif", "image/avif"];
const MAX_BYTES = 5 * 1024 * 1024;

/**
 * Uploads an image file to ImgBB through the AvailCore API and returns the hosted URL.
 * Used by provider service photos and profile avatars.
 */
export function ImageUploader({
  onUploaded,
  onBusyChange,
  disabled = false,
  label = "Upload image",
  hint = "JPG, PNG, WebP, GIF or AVIF up to 5 MB. Hosted on ImgBB.",
}: {
  onUploaded: (url: string) => void;
  onBusyChange?: (busy: boolean) => void;
  disabled?: boolean;
  label?: string;
  hint?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  const setUploading = (value: boolean) => {
    setBusy(value);
    onBusyChange?.(value);
  };

  const upload = async (file: File | undefined) => {
    if (!file || busy || disabled) return;
    setError("");
    if (!ACCEPTED.includes(file.type.toLowerCase())) {
      const message = "Choose a JPG, PNG, WebP, GIF or AVIF image.";
      setError(message);
      toast.error(message);
      return;
    }
    if (file.size > MAX_BYTES) {
      const message = "Image must be 5 MB or smaller.";
      setError(message);
      toast.error(message);
      return;
    }
    setUploading(true);
    try {
      const result = await uploadsApi.uploadImage(file);
      onUploaded(result.displayUrl || result.url);
      toast.success("Image uploaded.", { description: "The hosted ImgBB link has been added to the form." });
    } catch (err) {
      const message = isApiNetworkError(err)
        ? "Could not reach the AvailCore server. Start the backend and try again."
        : err instanceof ApiError
          ? err.message
          : "We couldn't upload that image. Try again.";
      setError(message);
      toast.error(message);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div>
      <div
        onDragOver={(event) => {
          if (disabled || busy) return;
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          void upload(event.dataTransfer.files?.[0]);
        }}
        className={`flex flex-col items-start gap-3 rounded-xl border border-dashed px-3.5 py-3 transition sm:flex-row sm:items-center sm:justify-between ${
          dragging ? "border-brand bg-brand-soft/60" : "border-line-strong bg-surface-2/50"
        }`}
      >
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-surface text-brand shadow-sm">
            {busy ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
            ) : (
              <UploadCloud className="size-4" aria-hidden />
            )}
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-ink">{busy ? "Uploading to ImgBB…" : "Drag a photo here or choose a file"}</p>
            <p className="mt-0.5 text-[0.6875rem] leading-relaxed text-muted">{hint}</p>
          </div>
        </div>
        <input
          ref={inputRef}
          id="image-upload-input"
          type="file"
          accept={ACCEPTED.join(",")}
          className="sr-only"
          disabled={disabled || busy}
          onChange={(event) => void upload(event.target.files?.[0])}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={disabled || busy}
          className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-bold text-ink transition hover:border-brand/40 hover:text-brand disabled:pointer-events-none disabled:opacity-60"
        >
          {busy ? <LoaderCircle className="size-3.5 animate-spin" aria-hidden /> : <ImageUp className="size-3.5" aria-hidden />}
          {busy ? "Uploading…" : label}
        </button>
      </div>
      {error ? (
        <p role="alert" className="mt-1.5 text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
