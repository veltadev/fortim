import { PageContainer } from "@/components/layout/page-container";
import { requireUser } from "@/lib/permissions/checks";
import { createClient } from "@/lib/supabase/server";
import { MonthCalendar } from "@/components/calendar/month-calendar";

export default async function CalendarPage() {
  await requireUser();
  const supabase = await createClient();

  const { data: property } = await supabase.from("properties").select("id,name").limit(1).single();

  if (!property?.id) {
    return <PageContainer><p>No property configured.</p></PageContainer>;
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
      <h1 className="text-2xl font-semibold">Shared calendar</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Availability is shown per room. Red days are unavailable, green days are available.
      </p>

      <div className="mt-6 space-y-6">
        {(rooms ?? []).map((room) => {
          const roomBlocks = [
            ...((bookings ?? [])
              .filter((b) => b.room_id === room.id)
              .map((b) => ({
                start_date: b.start_date,
                end_date: b.end_date,
                type: "booking" as const,
                label: b.profiles?.[0]?.full_name || b.profiles?.[0]?.email || "Family booking",
              }))),
            ...((blackouts ?? []).map((b) => ({
              start_date: b.start_date,
              end_date: b.end_date,
              type: "blackout" as const,
              label: b.reason || "Unavailable",
            }))),
          ];

          return <MonthCalendar key={room.id} blocks={roomBlocks} roomId={room.id} roomName={room.name} />;
        })}
      </div>
    </PageContainer>
  );
}
