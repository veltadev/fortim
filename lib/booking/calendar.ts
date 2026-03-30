import { eachDayOfInterval, endOfMonth, format, startOfMonth } from "date-fns";
import { hasDateOverlap } from "@/lib/booking/overlap";
import { pt } from "@/lib/i18n/pt";

export type CalendarBlock = {
  start_date: string;
  end_date: string;
  label: string;
  type: "booking" | "blackout";
};

export function buildMonthDays(month: Date) {
  return eachDayOfInterval({ start: startOfMonth(month), end: endOfMonth(month) });
}

export function getDateBlockMatch(date: string, blocks: CalendarBlock[]) {
  const probe = { startDate: date, endDate: format(new Date(new Date(date).getTime() + 86400000), "yyyy-MM-dd") };
  return blocks.find((block) =>
    hasDateOverlap(probe, { startDate: block.start_date, endDate: block.end_date }),
  );
}

export function getDateBlockReason(date: string, blocks: CalendarBlock[]) {
  const hit = getDateBlockMatch(date, blocks);
  if (!hit) return null;
  return hit.type === "blackout"
    ? pt.calendarBlockReason.blackout(hit.label)
    : pt.calendarBlockReason.booked(hit.label);
}
