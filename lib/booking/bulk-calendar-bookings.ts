import { validateRuleConstraints, violatesTurnoverDays } from "@/lib/validations/booking";
import { hasDateOverlap } from "@/lib/booking/overlap";
import { createClient } from "@/lib/supabase/server";
import { pt } from "@/lib/i18n/pt";
import type { CalendarReservationEntry } from "@/lib/booking/calendar-selection-utils";

export type BulkBookingRow = {
  property_id: string;
  room_id: string;
  user_id: string;
  start_date: string;
  end_date: string;
  notes: string | null;
  guest_count: number | null;
};

function rangeOverlapsBlackout(
  startDate: string,
  endDate: string,
  blackouts: { start_date: string; end_date: string }[],
) {
  return blackouts.some((b) =>
    hasDateOverlap({ startDate, endDate }, { startDate: b.start_date, endDate: b.end_date }),
  );
}

export async function validateAndBuildBulkBookingRows(
  userId: string,
  entries: CalendarReservationEntry[],
): Promise<{ rows: BulkBookingRow[] } | { error: string }> {
  if (entries.length === 0) {
    return { error: pt.calendarReserve.noSelection };
  }

  const supabase = await createClient();
  const roomIds = [...new Set(entries.map((e) => e.roomId))];

  const { data: rooms, error: roomsError } = await supabase
    .from("rooms")
    .select("id,property_id,is_active")
    .in("id", roomIds);

  if (roomsError || !rooms?.length) {
    return { error: pt.booking.selectActiveRoom };
  }

  const roomMap = new Map(rooms.map((r) => [r.id, r]));
  for (const id of roomIds) {
    const r = roomMap.get(id);
    if (!r || !r.is_active) {
      return { error: pt.booking.selectActiveRoom };
    }
  }

  const propertyIds = [...new Set(rooms.map((r) => r.property_id))];
  if (propertyIds.length !== 1) {
    return { error: pt.errors.invalidBookingDetails };
  }
  const propertyId = propertyIds[0];

  const { data: rule } = await supabase
    .from("booking_rules")
    .select("min_nights,max_nights,turnover_days")
    .eq("property_id", propertyId)
    .maybeSingle();

  const spanStarts = entries.map((e) => e.startDate);
  const spanEnds = entries.map((e) => e.endDate);
  const minStart = spanStarts.reduce((a, b) => (a < b ? a : b));
  const maxEnd = spanEnds.reduce((a, b) => (a > b ? a : b));

  const { data: blackoutRows } = await supabase
    .from("blackout_dates")
    .select("start_date,end_date")
    .eq("property_id", propertyId)
    .lt("start_date", maxEnd)
    .gt("end_date", minStart);

  const blackouts = blackoutRows ?? [];

  const { data: existingAll } = await supabase
    .from("bookings")
    .select("room_id,start_date,end_date")
    .in("room_id", roomIds);

  const existingByRoom = new Map<string, { start_date: string; end_date: string }[]>();
  for (const row of existingAll ?? []) {
    const list = existingByRoom.get(row.room_id) ?? [];
    list.push({ start_date: row.start_date, end_date: row.end_date });
    existingByRoom.set(row.room_id, list);
  }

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
    const existing = existingByRoom.get(roomId) ?? [];
    const pending: { start_date: string; end_date: string }[] = [];

    for (const ent of list) {
      if (rule) {
        const err = validateRuleConstraints({
          startDate: ent.startDate,
          endDate: ent.endDate,
          minNights: rule.min_nights,
          maxNights: rule.max_nights,
        });
        if (err) return { error: err };
      }

      if (rangeOverlapsBlackout(ent.startDate, ent.endDate, blackouts)) {
        return { error: pt.booking.blackoutOverlap };
      }

      if (rule && rule.turnover_days > 0) {
        if (
          violatesTurnoverDays({
            startDate: ent.startDate,
            endDate: ent.endDate,
            turnoverDays: rule.turnover_days,
            existingBookings: [...existing, ...pending],
          })
        ) {
          return { error: pt.booking.turnoverViolation(rule.turnover_days) };
        }
      }

      pending.push({ start_date: ent.startDate, end_date: ent.endDate });
    }
  }

  const rows: BulkBookingRow[] = entries.map((e) => ({
    property_id: propertyId,
    room_id: e.roomId,
    user_id: userId,
    start_date: e.startDate,
    end_date: e.endDate,
    notes: null,
    guest_count: null,
  }));

  return { rows };
}
