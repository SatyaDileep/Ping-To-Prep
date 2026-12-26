import { isToday } from "date-fns";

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
