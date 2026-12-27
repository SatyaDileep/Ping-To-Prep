import { isToday, isTomorrow, parseISO, startOfDay } from "date-fns";

export {
  cn,
  firstName,
  formatDateShort,
  formatDay,
  formatDeliveryLabel,
  formatINR,
  formatLongDate,
  formatMonthShort,
  formatRelative,
  formatTime,
  shortOrderId,
} from "./format";

/** True when an ISO delivery timestamp falls on today's local date. */
export function isTodayDelivery(iso: string) {
  const date = new Date(iso);
  return !Number.isNaN(date.getTime()) && isToday(date);
}

export type DeliveryPriority = "overdue" | "today" | "tomorrow" | "later";

export const DELIVERY_PRIORITY_META: Record<
  DeliveryPriority,
  { label: string; className: string; dotClassName: string; barClassName: string }
> = {
  overdue: {
    label: "Overdue",
    className: "bg-[#fbe4e1] text-[#8f3427]",
    dotClassName: "bg-[#a33a2c]",
    barClassName: "bg-[#a33a2c]",
  },
  today: {
    label: "Today",
    className: "bg-[#fbe4e1] text-[#a33a2c]",
    dotClassName: "bg-[#c44a38]",
    barClassName: "bg-[#c44a38]",
  },
  tomorrow: {
    label: "Tomorrow",
    className: "bg-amber-soft text-amber",
    dotClassName: "bg-[#d6962f]",
    barClassName: "bg-[#d6962f]",
  },
  later: {
    label: "Upcoming",
    className: "bg-cream text-muted",
    dotClassName: "bg-line-strong",
    barClassName: "bg-line-strong",
  },
};

/** Urgency of a delivery, compared with the real today. */
export function deliveryPriority(iso: string): DeliveryPriority {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "later";
  if (isToday(date)) return "today";
  if (isTomorrow(date)) return "tomorrow";
  if (startOfDay(date).getTime() < startOfDay(new Date()).getTime()) return "overdue";
  return "later";
}

/** Local yyyy-MM-dd key for grouping orders by delivery day. */
export function deliveryDayKey(iso: string) {
  const date = parseISO(iso);
  while (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;
}

/** "Today · 5:00 pm", "Tomorrow · 11:00 am", "30 Dec · 5:00 pm" */
export function formatDayLabel(dayKey: string) {
  const [year, month, day] = dayKey.split("-").map(Number);
  const date = new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1, 12, 0, 0, 0);
  if (isToday(date)) return "Today";
  if (isTomorrow(date)) return "Tomorrow";
  return date.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}
