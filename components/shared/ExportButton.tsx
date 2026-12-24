"use client";

import { Download } from "lucide-react";
import { toast } from "sonner";
import { Button, type ButtonSize, type ButtonVariant } from "@/components/ui/Button";
import { datedCsvFilename, exportCsv, type CsvColumn } from "@/lib/export";

type ExportButtonProps<T> = {
  filename: string;
  rows: T[];
  columns: CsvColumn<T>[];
  label?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  disabled?: boolean;
};

export function ExportButton<T>({
  filename,
  rows,
  columns,
  label = "Export CSV",
  variant = "outline",
  size = "sm",
  className,
  disabled = false,
}: ExportButtonProps<T>) {
  const count = rows.length;

  const handleExport = () => {
    const saved = exportCsv({ filename: datedCsvFilename(filename), rows, columns });
    if (saved) {
      toast.success("Export ready.", {
        description: `${count} row${count === 1 ? "" : "s"} saved to your downloads.`,
      });
      return;
    }
    toast.error("Nothing to export.", { description: "No rows match the current view." });
  };

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      className={className}
      disabled={disabled || count === 0}
      onClick={handleExport}
    >
      <Download className="size-4" aria-hidden />
      {label}
    </Button>
  );
}
