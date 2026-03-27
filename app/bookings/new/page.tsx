import { BookingForm } from "@/components/bookings/booking-form";
import { PageContainer } from "@/components/layout/page-container";
import { requireUser } from "@/lib/permissions/checks";
import { createClient } from "@/lib/supabase/server";

export default async function NewBookingPage({
  searchParams,
}: {
  searchParams: Promise<{
    propertyId?: string;
    roomId?: string;
    startDate?: string;
    endDate?: string;
    error?: string;
  }>;
}) {
  await requireUser();
  const params = await searchParams;
  const supabase = await createClient();
  const { data: property } = await supabase.from("properties").select("id,name").limit(1).single();

  if (!property?.id) {
    return <PageContainer><p>No property configured. Run the seed SQL first.</p></PageContainer>;
  }

  const { data: rooms } = await supabase
    .from("rooms")
    .select("id,name,sleeps")
    .eq("property_id", property.id)
    .eq("is_active", true)
    .order("name", { ascending: true });

  if (!rooms || rooms.length === 0) {
    return <PageContainer><p>No active rooms found. Ask an admin to configure rooms.</p></PageContainer>;
  }

  return (
    <PageContainer>
      <h1 className="text-2xl font-semibold">Book a stay</h1>
      <p className="mt-1 text-sm text-muted-foreground">Select a room, then choose check-in and checkout dates.</p>
      {params.error ? <p className="mt-3 text-sm text-rose-600">{params.error}</p> : null}
      <div className="mt-6 max-w-xl">
        <BookingForm
          rooms={rooms}
          defaultRoomId={params.roomId}
          defaultStart={params.startDate}
          defaultEnd={params.endDate}
        />
      </div>
    </PageContainer>
  );
}
