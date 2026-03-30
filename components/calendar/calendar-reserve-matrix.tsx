"use client";

import { addDays, format, parseISO } from "date-fns";
import { useCallback, useMemo, useRef, useState } from "react";
import { createCalendarBookingsBulkAction } from "@/lib/booking/actions";
import { getDateBlockMatch, type CalendarBlock } from "@/lib/booking/calendar";
import {
  cartToReservationEntries,
  validateReservationEntriesClient,
  type BookingRuleSnapshot,
} from "@/lib/booking/calendar-selection-utils";
import { nightsBetween } from "@/lib/booking/overlap";
import { pt } from "@/lib/i18n/pt";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type DayRow = {
  iso: string;
  shortLabel: string;
  fullLabel: string;
};

type RoomColumn = {
  id: string;
  name: string;
};

function sortIsoDates(values: string[]) {
  return [...values].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

function isoDateRange(startIso: string, endIso: string) {
  const start = startIso <= endIso ? startIso : endIso;
  const end = startIso <= endIso ? endIso : startIso;
  const dates: string[] = [];
  let cursor = parseISO(start);
  const last = parseISO(end);

  while (cursor <= last) {
    dates.push(format(cursor, "yyyy-MM-dd"));
    cursor = addDays(cursor, 1);
  }

  return dates;
}

type DragSession = {
  pointerId: number;
  roomId: string;
  anchorIso: string;
  lastIso: string;
};

export function CalendarReserveMatrix({
  rooms,
  dayRows,
  blocksByRoomId,
  monthParam,
  initialError,
  initialSuccess,
  bookingRule,
  existingBookingsByRoomId,
}: {
  rooms: RoomColumn[];
  dayRows: DayRow[];
  blocksByRoomId: Record<string, CalendarBlock[]>;
  monthParam: string;
  initialError?: string;
  initialSuccess?: string;
  bookingRule: BookingRuleSnapshot | null;
  existingBookingsByRoomId: Record<string, { start_date: string; end_date: string }[]>;
}) {
  const [reserveMode, setReserveMode] = useState(false);
  /** Committed night selections per room (inclusive dates). */
  const [cart, setCart] = useState<Record<string, string[]>>({});
  /** In-flight range before merge (two-click or drag). */
  const [draft, setDraft] = useState<{ roomId: string; anchor: string; end: string } | null>(null);
  const [localMessage, setLocalMessage] = useState<string | null>(null);
  const [switchPrompt, setSwitchPrompt] = useState<{ roomId: string; iso: string } | null>(null);

  const dragRef = useRef<DragSession | null>(null);

  const roomById = useMemo(
    () => new Map(rooms.map((room) => [room.id, room.name])),
    [rooms],
  );

  const isAvailable = useCallback(
    (roomId: string, iso: string) => !getDateBlockMatch(iso, blocksByRoomId[roomId] ?? []),
    [blocksByRoomId],
  );

  const mergeRangeIntoCart = useCallback(
    (roomId: string, a: string, b: string) => {
      const dates = isoDateRange(a, b);
      const bad = dates.find((d) => !isAvailable(roomId, d));
      if (bad) {
        setLocalMessage(pt.calendarReserve.contiguousRequired);
        return false;
      }
      setCart((prev) => {
        const next = { ...prev };
        const merged = new Set(next[roomId] ?? []);
        for (const d of dates) merged.add(d);
        next[roomId] = sortIsoDates([...merged]);
        return next;
      });
      setLocalMessage(null);
      return true;
    },
    [isAvailable],
  );

  const reservationEntries = useMemo(() => cartToReservationEntries(cart), [cart]);

  const previewValidationError = useMemo(
    () =>
      validateReservationEntriesClient(reservationEntries, {
        roomNamesById: roomById,
        existingByRoomId: existingBookingsByRoomId,
        rule: bookingRule,
        blocksByRoomId,
      }),
    [reservationEntries, roomById, existingBookingsByRoomId, bookingRule, blocksByRoomId],
  );

  const effectiveError = previewValidationError ?? null;

  const draftDates = useMemo(() => {
    if (!draft) return [];
    return isoDateRange(draft.anchor, draft.end);
  }, [draft]);

  const isCellInDraftOrCart = useCallback(
    (roomId: string, iso: string) => {
      if (cart[roomId]?.includes(iso)) return true;
      if (draft && draft.roomId === roomId && draftDates.includes(iso)) return true;
      return false;
    },
    [cart, draft, draftDates],
  );

  const clearAll = useCallback(() => {
    setCart({});
    setDraft(null);
    dragRef.current = null;
    setLocalMessage(null);
    setSwitchPrompt(null);
  }, []);

  const clearRoomFromCart = useCallback((roomId: string) => {
    setCart((prev) => {
      const next = { ...prev };
      delete next[roomId];
      return next;
    });
    if (draft?.roomId === roomId) setDraft(null);
  }, [draft?.roomId]);

  const tryBeginInteraction = useCallback(
    (roomId: string, iso: string) => {
      if (!isAvailable(roomId, iso)) {
        setLocalMessage(pt.calendarReserve.unavailableDay);
        return false;
      }
      if (draft && draft.roomId !== roomId) {
        setSwitchPrompt({ roomId, iso });
        return false;
      }
      return true;
    },
    [draft, isAvailable],
  );

  const onPointerDownCell = useCallback(
    (e: React.PointerEvent, roomId: string, iso: string) => {
      if (!reserveMode || e.button !== 0) return;
      if (!tryBeginInteraction(roomId, iso)) return;

      const anchorIso =
        draft && draft.roomId === roomId ? draft.anchor : iso;

      dragRef.current = {
        pointerId: e.pointerId,
        roomId,
        anchorIso,
        lastIso: iso,
      };
      (e.currentTarget as HTMLButtonElement).setPointerCapture(e.pointerId);
    },
    [reserveMode, tryBeginInteraction, draft],
  );

  const onPointerEnterCell = useCallback((roomId: string, iso: string) => {
    const drag = dragRef.current;
    if (!drag || drag.roomId !== roomId || !isAvailable(roomId, iso)) return;
    drag.lastIso = iso;
  }, [isAvailable]);

  const finalizeDrag = useCallback(
    (e: React.PointerEvent, roomId: string) => {
      const drag = dragRef.current;
      if (!drag || drag.roomId !== roomId || drag.pointerId !== e.pointerId) {
        try {
          (e.currentTarget as HTMLButtonElement).releasePointerCapture(e.pointerId);
        } catch {
          /* not captured */
        }
        return;
      }

      try {
        (e.currentTarget as HTMLButtonElement).releasePointerCapture(e.pointerId);
      } catch {
        /* */
      }

      const { anchorIso, lastIso } = drag;
      dragRef.current = null;

      if (anchorIso !== lastIso) {
        mergeRangeIntoCart(roomId, anchorIso, lastIso);
        setDraft(null);
        return;
      }

      setDraft((prev) => {
        if (!prev || prev.roomId !== roomId) {
          return { roomId, anchor: anchorIso, end: anchorIso };
        }
        mergeRangeIntoCart(roomId, prev.anchor, anchorIso);
        return null;
      });
    },
    [mergeRangeIntoCart],
  );

  const confirmSwitchRoom = useCallback(() => {
    if (!switchPrompt) return;
    const { roomId, iso } = switchPrompt;
    setCart((c) => {
      const next: Record<string, string[]> = {};
      if (c[roomId]) next[roomId] = c[roomId];
      return next;
    });
    setDraft(null);
    setSwitchPrompt(null);
    if (!isAvailable(roomId, iso)) {
      setLocalMessage(pt.calendarReserve.unavailableDay);
      return;
    }
    setDraft({ roomId, anchor: iso, end: iso });
    setLocalMessage(null);
  }, [switchPrompt, isAvailable]);

  /** First column sizes to date labels; room columns keep fixed min widths for cells + horizontal scroll. */
  const gridTemplateColumns = `max-content repeat(${rooms.length}, minmax(6.5rem, 8.5rem))`;

  const entriesJson = useMemo(
    () => JSON.stringify(reservationEntries),
    [reservationEntries],
  );

  const canSubmit =
    reserveMode && reservationEntries.length > 0 && !previewValidationError;

  return (
    <div className="mt-6 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant={reserveMode ? "default" : "outline"}
          onClick={() => {
            if (reserveMode) clearAll();
            setReserveMode((value) => !value);
            setLocalMessage(null);
          }}
        >
          {reserveMode ? pt.calendarReserve.exitMode : pt.calendarReserve.enterMode}
        </Button>
        {reserveMode ? (
          <>
            <Button type="button" variant="outline" onClick={() => clearAll()}>
              {pt.calendarReserve.clearAll}
            </Button>
            <p className="w-full text-xs text-muted-foreground sm:w-auto">{pt.calendarReserve.dragHint}</p>
          </>
        ) : null}
      </div>

      {initialError ? (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {initialError}
        </div>
      ) : null}
      {initialSuccess ? (
        <div className="rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          {initialSuccess}
        </div>
      ) : null}
      {localMessage ? (
        <div className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {localMessage}
        </div>
      ) : null}
      {effectiveError && reserveMode && reservationEntries.length > 0 ? (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {effectiveError}
        </div>
      ) : null}

      {switchPrompt ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="switch-room-title"
          className="rounded-xl border border-border bg-card p-4 shadow-sm"
        >
          <p id="switch-room-title" className="font-medium text-foreground">
            {pt.calendarReserve.switchRoomTitle}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">{pt.calendarReserve.switchRoomBody}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button type="button" onClick={confirmSwitchRoom}>
              {pt.calendarReserve.switchRoomConfirm}
            </Button>
            <Button type="button" variant="outline" onClick={() => setSwitchPrompt(null)}>
              {pt.calendarReserve.switchRoomCancel}
            </Button>
          </div>
        </div>
      ) : null}

      {/* Mobile: grid before summary so the cart growing does not push the matrix (layout shift / tap drift). Desktop: summary first unchanged. */}
      <div className="flex flex-col gap-3">
        <div
          className={cn(
            "min-w-0 overflow-x-auto",
            reserveMode && "order-1 select-none md:order-2",
            !reserveMode && "order-none",
          )}
          onPointerLeave={() => {
            /* drag may continue */
          }}
        >
          <div
            className="grid gap-px rounded-xl bg-border/80 p-1"
            style={{ gridTemplateColumns }}
            role="grid"
            aria-label="Matriz de disponibilidade"
          >
            <div
              className="sticky left-0 top-0 z-40 bg-card px-2 py-2 whitespace-nowrap"
              role="columnheader"
              aria-label="Dias do mês"
            />
            {rooms.map((room) => (
              <div
                key={`header-${room.id}`}
                role="columnheader"
                className="sticky top-0 z-30 min-w-0 bg-card px-2 py-2 text-center text-xs font-medium leading-snug text-foreground"
                title={room.name}
              >
                <span className="block min-w-0 whitespace-normal break-words">{room.name}</span>
              </div>
            ))}

            {dayRows.map((day) => (
              <div key={`row-${day.iso}`} role="row" className="contents">
                <div
                  role="rowheader"
                  className="sticky left-0 z-20 bg-card px-2 py-2 text-xs font-medium whitespace-nowrap text-muted-foreground"
                  title={day.fullLabel}
                >
                  {day.shortLabel}
                </div>
                {rooms.map((room) => {
                  const block = getDateBlockMatch(day.iso, blocksByRoomId[room.id] ?? []);
                  const available = !block;
                  const reason = !block
                    ? null
                    : block.type === "blackout"
                      ? pt.calendarBlockReason.blackout(block.label)
                      : pt.calendarBlockReason.booked(block.label);
                  const selected = isCellInDraftOrCart(room.id, day.iso);
                  const bookingLabel = block?.type === "booking" ? block.label : "";

                  return (
                    <button
                      key={`${day.iso}-${room.id}`}
                      type="button"
                      role="gridcell"
                      onPointerDown={(e) => onPointerDownCell(e, room.id, day.iso)}
                      onPointerEnter={() => onPointerEnterCell(room.id, day.iso)}
                      onPointerUp={(e) => finalizeDrag(e, room.id)}
                      onPointerCancel={(e) => finalizeDrag(e, room.id)}
                      aria-label={`${day.shortLabel} - ${room.name}: ${reason ?? pt.calendarUi.available}`}
                      title={reason ?? pt.calendarUi.available}
                      disabled={!reserveMode || !available}
                      className={cn(
                        "flex h-8 items-center justify-center rounded border px-0.5 text-[10px] font-medium touch-manipulation",
                        available ? "border-emerald-200 bg-emerald-50" : "border-rose-200 bg-rose-50",
                        reserveMode && available ? "cursor-pointer hover:ring-1 hover:ring-emerald-500" : "cursor-default",
                        selected ? "ring-2 ring-primary ring-offset-1" : "",
                      )}
                    >
                      {selected ? <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" /> : null}
                      {!selected && bookingLabel ? (
                        <span className="w-full truncate text-center leading-none">{bookingLabel}</span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {reserveMode ? (
          <div className="order-2 md:order-1">
            <div className="rounded-xl border border-border/80 bg-card p-3 text-sm">
              <p className="text-muted-foreground">{pt.calendarReserve.summaryHint}</p>
              {reservationEntries.length === 0 ? null : (
                <ul className="mt-3 space-y-2 border-t border-border/60 pt-3">
                  {rooms.map((room) => {
                    const roomEntries = reservationEntries.filter((e) => e.roomId === room.id);
                    if (roomEntries.length === 0) return null;
                    return (
                      <li key={room.id} className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <span className="font-medium text-foreground">{room.name}</span>
                          <ul className="mt-1 list-inside list-disc text-muted-foreground">
                            {roomEntries.map((ent) => (
                              <li key={`${ent.roomId}-${ent.startDate}`}>
                                {pt.calendarReserve.summaryRange(ent.startDate, ent.endDate)} ·{" "}
                                {pt.calendarReserve.summaryNights(nightsBetween(ent.startDate, ent.endDate))}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="shrink-0 self-start"
                          onClick={() => clearRoomFromCart(room.id)}
                        >
                          {pt.calendarReserve.clearRoom}
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              )}
              <form action={createCalendarBookingsBulkAction} className="mt-3">
                <input type="hidden" name="month" value={monthParam} />
                <input type="hidden" name="entriesJson" value={entriesJson} readOnly />
                <Button type="submit" disabled={!canSubmit}>
                  {pt.calendarReserve.confirmBooking}
                </Button>
                {reserveMode && reservationEntries.length > 0 && previewValidationError ? (
                  <p className="mt-2 text-xs text-muted-foreground">{pt.calendarReserve.validationPending}</p>
                ) : null}
              </form>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
