import { addDays, format, parseISO } from "date-fns";
import { validateRuleConstraints, violatesTurnoverDays } from "@/lib/validations/booking";
import { hasDateOverlap } from "@/lib/booking/overlap";
import type { CalendarBlock } from "@/lib/booking/calendar";
import { pt } from "@/lib/i18n/pt";

export type CalendarReservationEntry = {
  roomId: string;
  startDate: string;
  endDate: string;
};

export type BookingRuleSnapshot = {
  min_nights: number;
  max_nights: number | null;
  turnover_days: number;
};

/** Inclusive night dates → booking rows with end_date exclusive (checkout day). */
export function splitDatesIntoBookingEntries(
  roomId: string,
  sortedUniqueDates: string[],
): CalendarReservationEntry[] {
  if (sortedUniqueDates.length === 0) return [];

  const sorted = [...sortedUniqueDates].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const ranges: CalendarReservationEntry[] = [];
  let start = sorted[0];
  let prev = sorted[0];

  for (let i = 1; i < sorted.length; i++) {
    const next = sorted[i];
    const prevPlus1 = format(addDays(parseISO(prev), 1), "yyyy-MM-dd");
    if (next !== prevPlus1) {
      ranges.push({
        roomId,
        startDate: start,
        endDate: format(addDays(parseISO(prev), 1), "yyyy-MM-dd"),
      });
      start = next;
    }
    prev = next;
  }
  ranges.push({
    roomId,
    startDate: start,
    endDate: format(addDays(parseISO(prev), 1), "yyyy-MM-dd"),
  });

  return ranges;
}

export function cartToReservationEntries(
  cart: Record<string, string[]>,
): CalendarReservationEntry[] {
  const entries: CalendarReservationEntry[] = [];
  for (const [roomId, dates] of Object.entries(cart)) {
    entries.push(...splitDatesIntoBookingEntries(roomId, dates));
  }
  return entries.sort((a, b) => {
    const room = a.roomId.localeCompare(b.roomId);
    if (room !== 0) return room;
    return a.startDate.localeCompare(b.startDate);
  });
}

function rangeOverlapsBlackout(startDate: string, endDate: string, blackouts: CalendarBlock[]) {
  for (const b of blackouts) {
    if (
      b.type === "blackout" &&
      hasDateOverlap(
        { startDate, endDate },
        { startDate: b.start_date, endDate: b.end_date },
      )
    ) {
      return true;
    }
  }
  return false;
}

/** Client-side preview: same ordering as server bulk validation (per room, by start date). */
export function validateReservationEntriesClient(
  entries: CalendarReservationEntry[],
  options: {
    roomNamesById: Map<string, string>;
    existingByRoomId: Record<string, { start_date: string; end_date: string }[]>;
    rule: BookingRuleSnapshot | null;
    /** Per-room calendar blocks (bookings + blackouts) — blackouts used for overlap check. */
    blocksByRoomId: Record<string, CalendarBlock[]>;
  },
): string | null {
  if (entries.length === 0) return null;

  const byRoom = new Map<string, CalendarReservationEntry[]>();
  for (const e of entries) {
    const list = byRoom.get(e.roomId) ?? [];
    list.push(e);
    byRoom.set(e.roomId, list);
  }

  for (const [, list] of byRoom) {
    list.sort((a, b) => a.startDate.localeCompare(b.startDate));
  }

  for (const [roomId, list] of byRoom) {
    const roomName = options.roomNamesById.get(roomId) ?? roomId;
    const blackouts = options.blocksByRoomId[roomId] ?? [];
    const existing = options.existingByRoomId[roomId] ?? [];
    const pending: { start_date: string; end_date: string }[] = [];

    for (const ent of list) {
      if (options.rule) {
        const err = validateRuleConstraints({
          startDate: ent.startDate,
          endDate: ent.endDate,
          minNights: options.rule.min_nights,
          maxNights: options.rule.max_nights,
        });
        if (err) return `${roomName}: ${err}`;
      }

      if (rangeOverlapsBlackout(ent.startDate, ent.endDate, blackouts)) {
        return `${roomName}: ${pt.booking.blackoutOverlap}`;
      }

      if (options.rule && options.rule.turnover_days > 0) {
        if (
          violatesTurnoverDays({
            startDate: ent.startDate,
            endDate: ent.endDate,
            turnoverDays: options.rule.turnover_days,
            existingBookings: [...existing, ...pending],
          })
        ) {
          return `${roomName}: ${pt.booking.turnoverViolation(options.rule.turnover_days)}`;
        }
      }

      pending.push({ start_date: ent.startDate, end_date: ent.endDate });
    }
  }

  return null;
}
