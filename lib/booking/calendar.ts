import { eachDayOfInterval, endOfMonth, format, startOfMonth } from "date-fns";
import { hasDateOverlap } from "@/lib/booking/overlap";

export type CalendarBlock = {
  start_date: string;
  end_date: string;
  label: string;
  type: "booking" | "blackout";
};

export function buildMonthDays(month: Date) {
  return eachDayOfInterval({ start: startOfMonth(month), end: endOfMonth(month) });
}

export function getDateBlockReason(date: string, blocks: CalendarBlock[]) {
  const probe = { startDate: date, endDate: format(new Date(new Date(date).getTime() + 86400000), "yyyy-MM-dd") };
  const hit = blocks.find((block) =>
    hasDateOverlap(probe, { startDate: block.start_date, endDate: block.end_date }),
  );

  if (!hit) return null;
  return hit.type === "blackout" ? `Blackout: ${hit.label}` : `Booked: ${hit.label}`;
}
