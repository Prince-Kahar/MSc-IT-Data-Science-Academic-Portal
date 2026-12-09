import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const PORTAL_TIMEZONE = "Asia/Kolkata";

export function formatIST(
  isoString: string | Date | null | undefined,
  options: Intl.DateTimeFormatOptions = {
    dateStyle: "medium",
    timeStyle: "short",
  }
): string {
  if (!isoString) return "—";
  const date = typeof isoString === "string" ? new Date(isoString) : isoString;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: PORTAL_TIMEZONE,
    ...options,
  }).format(date);
}

export function formatISTDate(isoString: string | Date | null | undefined): string {
  return formatIST(isoString, { dateStyle: "medium" });
}

export function toISTDatetimeLocalInput(isoString: string | null | undefined): string {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: PORTAL_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

export function parseISTLocalToUTCISO(localValue: string): string {
  if (!localValue) throw new Error("Date/time value is required");
  // Treat YYYY-MM-DDTHH:mm entered by Indian academic staff as Asia/Kolkata (+05:30)
  const hasOffset = /([Zz]|[+-]\d{2}:\d{2})$/.test(localValue);
  const normalized = hasOffset ? localValue : `${localValue}:00+05:30`;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error("Invalid date/time format");
  }
  return parsed.toISOString();
}

export function formatFileSize(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let idx = 0;
  let value = bytes;
  while (value >= 1024 && idx < units.length - 1) {
    value /= 1024;
    idx += 1;
  }
  return `${value.toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

export function isDeadlinePassed(dueAt: string | null | undefined): boolean {
  if (!dueAt) return false;
  return Date.now() > new Date(dueAt).getTime();
}

export function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? "");
  // Prevent CSV formula injection in spreadsheet tools
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}
