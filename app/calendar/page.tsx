import Link from "next/link";
import { format, startOfMonth, endOfMonth, addMonths, addDays } from "date-fns";
import { ptBR } from "date-fns/locale";

import { PageContainer } from "@/components/layout/page-container";
import { CalendarReserveMatrix } from "@/components/calendar/calendar-reserve-matrix";
import { EmptyState } from "@/components/layout/empty-state";
import { SurfaceCard } from "@/components/layout/surface-card";
import { buttonVariants } from "@/lib/ui/button-variants";
import { pt } from "@/lib/i18n/pt";
import { requireUser } from "@/lib/permissions/checks";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { buildMonthDays, type CalendarBlock } from "@/lib/booking/calendar";
import { hasDateOverlap } from "@/lib/booking/overlap";
import { toIsoDateOnly } from "@/lib/date/format";

type CalendarSearchParams = Promise<{ month?: string; error?: string; success?: string }>;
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

  const [
    { data: rooms },
    { data: bookings },
    { data: blackouts },
    { data: bookingRuleRow },
    { data: allRoomBookings },
  ] = await Promise.all([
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
    supabase
      .from("booking_rules")
      .select("min_nights,max_nights,turnover_days")
      .eq("property_id", property.id)
      .maybeSingle(),
    supabase
      .from("bookings")
      .select("room_id,start_date,end_date")
      .eq("property_id", property.id),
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

  const monthLabelRaw = format(selectedMonth, "MMMM yyyy", { locale: ptBR });
  const monthLabel =
    monthLabelRaw.length > 0
      ? monthLabelRaw.charAt(0).toLocaleUpperCase("pt-BR") + monthLabelRaw.slice(1)
      : monthLabelRaw;
  const monthParam = monthParamValue(selectedMonth);
  const dayRows = monthDays.map((day) => ({
    iso: format(day, "yyyy-MM-dd"),
    shortLabel: format(day, "dd/MM"),
    fullLabel: format(day, "EEEE, d 'de' MMMM", { locale: ptBR }),
  }));
  const blocksByRoomId = Object.fromEntries(
    rooms.map((room) => [
      room.id,
      [
        ...(bookingsByRoomId.get(room.id) ?? []),
        ...blackoutBlocks,
      ],
    ]),
  );

  const existingBookingsByRoomId: Record<string, { start_date: string; end_date: string }[]> = {};
  for (const room of rooms) {
    existingBookingsByRoomId[room.id] = [];
  }
  for (const row of allRoomBookings ?? []) {
    const list = existingBookingsByRoomId[row.room_id] ?? [];
    list.push({ start_date: row.start_date, end_date: row.end_date });
    existingBookingsByRoomId[row.room_id] = list;
  }

  const bookingRule =
    bookingRuleRow &&
    typeof bookingRuleRow.min_nights === "number" &&
    typeof bookingRuleRow.turnover_days === "number"
      ? {
          min_nights: bookingRuleRow.min_nights,
          max_nights: bookingRuleRow.max_nights,
          turnover_days: bookingRuleRow.turnover_days,
        }
      : null;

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

      <CalendarReserveMatrix
        rooms={rooms.map((room) => ({ id: room.id, name: room.name }))}
        dayRows={dayRows}
        blocksByRoomId={blocksByRoomId}
        monthParam={monthParam}
        initialError={params.error}
        initialSuccess={params.success}
        bookingRule={bookingRule}
        existingBookingsByRoomId={existingBookingsByRoomId}
      />
    </PageContainer>
  );
}
