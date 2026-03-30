import Link from "next/link";
import { format, startOfMonth, endOfMonth, addMonths, addDays } from "date-fns";
import { ptBR } from "date-fns/locale";

import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/layout/empty-state";
import { SurfaceCard } from "@/components/layout/surface-card";
import { buttonVariants } from "@/lib/ui/button-variants";
import { pt } from "@/lib/i18n/pt";
import { requireUser } from "@/lib/permissions/checks";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { buildMonthDays, getDateBlockMatch, type CalendarBlock } from "@/lib/booking/calendar";
import { hasDateOverlap } from "@/lib/booking/overlap";
import { toIsoDateOnly } from "@/lib/date/format";

type CalendarSearchParams = Promise<{ month?: string }>;
type BookingProfile = { full_name: string | null; email: string | null };
type BookingRow = {
  room_id: string;
  start_date: string;
  end_date: string;
  profile: BookingProfile | null;
};

function parseMonthParam(monthParam: string | undefined) {
  if (!monthParam) return new Date();
  const match = /^(\d{4})-(\d{2})$/.exec(monthParam);
  if (!match) return new Date();

  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const value = new Date(year, monthIndex, 1);
  return Number.isFinite(value.getTime()) ? value : new Date();
}

function monthParamValue(month: Date) {
  return format(month, "yyyy-MM");
}

function toBookingGuestLabel(profile: BookingProfile | null | undefined) {
  const fullName = profile?.full_name?.trim();
  if (fullName) {
    const [firstName] = fullName.split(/\s+/);
    if (firstName) return firstName;
  }

  const emailPrefix = profile?.email?.split("@")[0]?.trim();
  if (emailPrefix) return emailPrefix.slice(0, 12);

  return "Booked";
}

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: CalendarSearchParams;
}) {
  await requireUser();
  const params = await searchParams;
  const selectedMonth = parseMonthParam(params.month);

  const monthDays = buildMonthDays(selectedMonth);
  const monthStart = startOfMonth(selectedMonth);
  const monthEnd = endOfMonth(selectedMonth);
  const monthEndPlus1 = addDays(monthEnd, 1);

  const monthStartIso = toIsoDateOnly(monthStart);
  const monthEndPlus1Iso = toIsoDateOnly(monthEndPlus1);

  const supabase = await createClient();
  const { data: property } = await supabase.from("properties").select("id,name").limit(1).single();

  if (!property?.id) {
    return (
      <PageContainer>
        <EmptyState title={pt.calendarPage.noProperty} />
      </PageContainer>
    );
  }

  const [{ data: rooms }, { data: bookings }, { data: blackouts }] = await Promise.all([
    supabase
      .from("rooms")
      .select("id,name,is_active")
      .eq("property_id", property.id)
      .eq("is_active", true)
      .order("name", { ascending: true }),
    supabase
      .from("bookings")
      .select("room_id,start_date,end_date,profile:profiles!bookings_user_id_fkey(full_name,email)")
      .eq("property_id", property.id)
      // overlap with [monthStart, monthEndPlus1)
      .lt("start_date", monthEndPlus1Iso)
      .gt("end_date", monthStartIso)
      .order("start_date", { ascending: true }),
    supabase
      .from("blackout_dates")
      .select("start_date,end_date,reason")
      .eq("property_id", property.id)
      // overlap with [monthStart, monthEndPlus1)
      .lt("start_date", monthEndPlus1Iso)
      .gt("end_date", monthStartIso)
      .order("start_date", { ascending: true }),
  ]);

  if (!rooms || rooms.length === 0) {
    return (
      <PageContainer>
        <EmptyState title={pt.roomsPage.noRooms} />
      </PageContainer>
    );
  }

  const blackoutBlocks: CalendarBlock[] = (blackouts ?? [])
    .map((b) => ({
      start_date: b.start_date,
      end_date: b.end_date,
      type: "blackout" as const,
      label: b.reason || pt.calendarPage.unavailable,
    }))
    // extra guard: if the query ever changes, only keep blocks overlapping the month
    .filter((block) => hasDateOverlap({ startDate: monthStartIso, endDate: monthEndPlus1Iso }, { startDate: block.start_date, endDate: block.end_date }));

  const bookingsByRoomId = new Map<string, CalendarBlock[]>();
  for (const booking of (bookings as BookingRow[] | null) ?? []) {
    const roomBookings: CalendarBlock[] = bookingsByRoomId.get(booking.room_id) ?? [];

    roomBookings.push({
      start_date: booking.start_date,
      end_date: booking.end_date,
      type: "booking",
      label: toBookingGuestLabel(booking.profile),
    });

    bookingsByRoomId.set(booking.room_id, roomBookings);
  }

  const gridTemplateColumns = `minmax(6.5rem, 8rem) repeat(${rooms.length}, minmax(6.5rem, 8.5rem))`;
  const monthLabel = format(selectedMonth, "MMMM yyyy", { locale: ptBR });

  const prevMonth = addMonths(selectedMonth, -1);
  const nextMonth = addMonths(selectedMonth, 1);

  return (
    <PageContainer>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{pt.calendarPage.title}</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{pt.calendarPage.subtitle}</p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
          <div className="flex items-center gap-2 rounded-xl border border-border/80 bg-card p-2">
            <Link
              href={`/calendar?month=${encodeURIComponent(monthParamValue(prevMonth))}`}
              className={cn(buttonVariants({ variant: "outline" }), "h-9")}
            >
              {pt.calendarUi.previous}
            </Link>
            <span className="px-2 text-sm font-medium text-muted-foreground">{monthLabel}</span>
            <Link
              href={`/calendar?month=${encodeURIComponent(monthParamValue(nextMonth))}`}
              className={cn(buttonVariants({ variant: "outline" }), "h-9")}
            >
              {pt.calendarUi.next}
            </Link>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SurfaceCard className="w-full sm:max-w-xl">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-4 w-4 items-center justify-center rounded border border-emerald-200 bg-emerald-50" />
              <span className="text-sm text-muted-foreground">{pt.calendarUi.available}</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="inline-flex h-4 w-4 items-center justify-center rounded border border-rose-200 bg-rose-50" />
              <span className="text-sm text-muted-foreground">{pt.calendarPage.unavailable}</span>
            </div>
          </div>
        </SurfaceCard>
      </div>

      <div className="mt-6 overflow-x-auto">
        <div
          className="grid gap-px rounded-xl bg-border/80 p-1"
          style={{ gridTemplateColumns }}
          role="grid"
          aria-label="Matriz de disponibilidade"
        >
          <div className="sticky left-0 top-0 z-40 bg-card px-2 py-2" role="columnheader" aria-label="Dias do mês" />
          {rooms.map((room) => (
            <div
              key={`header-${room.id}`}
              role="columnheader"
              className="sticky top-0 z-30 bg-card px-2 py-2 text-center text-xs font-medium text-foreground"
              title={room.name}
            >
              <span className="block truncate">{room.name}</span>
            </div>
          ))}

          {monthDays.map((day) => {
            const iso = format(day, "yyyy-MM-dd");
            const dayLabel = format(day, "dd/MM");

            return (
              <div key={`row-${iso}`} role="row" className="contents">
                <div
                  role="rowheader"
                  className="sticky left-0 z-20 bg-card px-2 py-2 text-xs font-medium text-muted-foreground"
                  title={format(day, "EEEE, d 'de' MMMM", { locale: ptBR })}
                >
                  {dayLabel}
                </div>
                {rooms.map((room) => {
                  const blocksForRoom: CalendarBlock[] = [
                    ...(bookingsByRoomId.get(room.id) ?? []),
                    ...blackoutBlocks,
                  ];
                  const block = getDateBlockMatch(iso, blocksForRoom);
                  const available = !block;
                  const reason = !block
                    ? null
                    : block.type === "blackout"
                      ? pt.calendarBlockReason.blackout(block.label)
                      : pt.calendarBlockReason.booked(block.label);
                  const cellText = block?.type === "booking" ? block.label : "";

                  return (
                    <div
                      key={`${iso}-${room.id}`}
                      role="gridcell"
                      aria-label={`${dayLabel} - ${room.name}: ${reason ?? pt.calendarUi.available}`}
                      title={reason ?? pt.calendarUi.available}
                      className={cn(
                        "flex h-8 items-center justify-center rounded border px-0.5 text-[10px] font-medium",
                        available
                          ? "border-emerald-200 bg-emerald-50"
                          : "border-rose-200 bg-rose-50",
                      )}
                    >
                      {cellText ? <span className="w-full truncate text-center leading-none">{cellText}</span> : null}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </PageContainer>
  );
}
