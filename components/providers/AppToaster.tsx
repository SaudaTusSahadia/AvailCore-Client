"use client";

import { Toaster } from "sonner";
import { useTheme } from "@/components/providers/ThemeProvider";

export function AppToaster() {
  const { theme } = useTheme();
  return (
    <Toaster
      theme={theme}
      position="top-right"
      closeButton
      toastOptions={{
        classNames: {
          toast:
            "!rounded-2xl !border !border-line !bg-surface !text-ink !shadow-pop !font-sans !text-sm",
          description: "!text-muted",
          actionButton: "!bg-brand !text-on-brand !rounded-lg",
          cancelButton: "!bg-surface-2 !text-muted !rounded-lg",
          closeButton: "!bg-surface-2 !text-muted !border-line",
        },
      }}
    />
  );
}
