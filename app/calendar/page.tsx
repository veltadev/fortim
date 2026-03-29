import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/layout/empty-state";
import { MonthCalendar } from "@/components/calendar/month-calendar";
import { pt } from "@/lib/i18n/pt";
import { requireUser } from "@/lib/permissions/checks";
import { createClient } from "@/lib/supabase/server";

export default async function CalendarPage() {
  await requireUser();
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
      .select("room_id,start_date,end_date,profiles!bookings_user_id_fkey(full_name,email)")
      .eq("property_id", property.id)
      .order("start_date", { ascending: true }),
    supabase
      .from("blackout_dates")
      .select("start_date,end_date,reason")
      .eq("property_id", property.id)
      .order("start_date", { ascending: true }),
  ]);

  return (
    <PageContainer>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{pt.calendarPage.title}</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{pt.calendarPage.subtitle}</p>
      </div>

      <div className="space-y-6">
        {(rooms ?? []).map((room) => {
          const roomBlocks = [
            ...((bookings ?? [])
              .filter((b) => b.room_id === room.id)
              .map((b) => ({
                start_date: b.start_date,
                end_date: b.end_date,
                type: "booking" as const,
                label: b.profiles?.[0]?.full_name || b.profiles?.[0]?.email || pt.calendarPage.familyBooking,
              }))),
            ...((blackouts ?? []).map((b) => ({
              start_date: b.start_date,
              end_date: b.end_date,
              type: "blackout" as const,
              label: b.reason || pt.calendarPage.unavailable,
            }))),
          ];

          return <MonthCalendar key={room.id} blocks={roomBlocks} roomId={room.id} roomName={room.name} />;
        })}
      </div>
    </PageContainer>
  );
}
