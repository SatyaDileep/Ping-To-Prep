import { format, formatDistanceToNowStrict, isToday, isTomorrow, isYesterday, parseISO } from "date-fns";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatINR(value: number, opts: { decimals?: boolean } = {}) {
  const fractionDigits = opts.decimals ? 2 : 0;
  return `₹${new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: fractionDigits,
  }).format(Number.isFinite(value) ? value : 0)}`;
}

export function compactINR(value: number) {
  if (Math.abs(value) >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
  if (Math.abs(value) >= 10000) return `₹${(value / 1000).toFixed(0)}k`;
  return formatINR(value);
}

function asDate(value: string | Date) {
  return value instanceof Date ? value : parseISO(value);
}

export function formatDay(iso: string) {
  return format(asDate(iso), "d");
}

export function formatMonthShort(iso: string) {
  return format(asDate(iso), "MMM").toUpperCase();
}

export function formatDate(iso: string) {
  return format(asDate(iso), "d MMM yyyy");
}

export function formatDateShort(iso: string) {
  return format(asDate(iso), "d MMM");
}

export function formatTime(iso: string) {
  return format(asDate(iso), "h:mm a");
}

export function formatDateTime(iso: string) {
  return `${formatDateShort(iso)}, ${formatTime(iso)}`;
}

export function formatWeekday(iso: string) {
  return format(asDate(iso), "EEE");
}

export function formatDeliveryLabel(iso: string) {
  const date = asDate(iso);
  if (isToday(date)) return `Today, ${formatTime(iso)}`;
  if (isTomorrow(date)) return `Tomorrow, ${formatTime(iso)}`;
  if (isYesterday(date)) return `Yesterday, ${formatTime(iso)}`;
  return `${format(date, "EEE, d MMM")}, ${formatTime(iso)}`;
}

export function formatRelative(iso: string) {
  try {
    return formatDistanceToNowStrict(asDate(iso), { addSuffix: true })
      .replace("about ", "")
      .replace(" minutes", " min")
      .replace(" minute", " min");
  } catch {
    return "";
  }
}

export function formatLongDate(date: Date) {
  return format(date, "EEEE, d MMMM");
}

export function toDateInput(value: string | Date) {
  const date = asDate(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;
}

export function toTimeInput(value: string | Date) {
  const date = asDate(value);
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

/** Converts a local date + time pair into an ISO timestamp without timezone surprises. */
export function combineLocalDateTime(dateValue: string, timeValue: string) {
  const [year, month, day] = dateValue.split("-").map(Number);
  const [hour, minute] = timeValue.split(":").map(Number);
  const date = new Date(year, (month || 1) - 1, day || 1, hour || 0, minute || 0, 0, 0);
  return date.toISOString();
}

export function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function shortOrderId(id: string) {
  const clean = id.replace(/[^a-zA-Z0-9]/g, "");
  return clean.slice(-4).toUpperCase().padStart(4, "0");
}

export function pluralize(count: number, singular: string, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] ?? name;
}

export function downloadTextFile(filename: string, content: string, mime = "text/csv;charset=utf-8") {
  const blob = new Blob(["\uFEFF" + content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
