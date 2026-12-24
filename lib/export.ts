export type CsvCell = string | number | boolean | null | undefined;

export type CsvColumn<T> = {
  header: string;
  value: (row: T) => CsvCell;
};

function escapeCell(value: CsvCell): string {
  if (value === null || value === undefined) return "";
  const raw = String(value);
  // Neutralize spreadsheet formula injection when CSV cells are opened in Excel/Sheets.
  const text = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function buildCsv<T>(columns: CsvColumn<T>[], rows: T[]): string {
  const header = columns.map((column) => escapeCell(column.header)).join(",");
  const lines = rows.map((row) => columns.map((column) => escapeCell(column.value(row))).join(","));
  return [header, ...lines].join("\r\n");
}

export function formatCsvDate(value: string | Date | null | undefined): string {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString();
}

export function datedCsvFilename(base: string, date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const safe = base.replace(/\.csv$/i, "").replace(/[^a-zA-Z0-9-_]+/g, "-");
  return `${safe}-${year}-${month}-${day}.csv`;
}

export function downloadCsv(filename: string, content: string) {
  // Prepend a UTF-8 BOM so spreadsheet apps render the BDT symbol and names correctly.
  const blob = new Blob(["\uFEFF", content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function exportCsv<T>({
  filename,
  rows,
  columns,
}: {
  filename: string;
  rows: T[];
  columns: CsvColumn<T>[];
}): boolean {
  if (rows.length === 0) return false;
  const name = /\.csv$/i.test(filename) ? filename : `${filename}.csv`;
  downloadCsv(name, buildCsv(columns, rows));
  return true;
}
