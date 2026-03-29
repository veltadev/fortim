import { BookingForm } from "@/components/bookings/booking-form";
import { PageContainer } from "@/components/layout/page-container";
import { SurfaceCard } from "@/components/layout/surface-card";
import { EmptyState } from "@/components/layout/empty-state";
import { pt } from "@/lib/i18n/pt";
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
    return (
      <PageContainer>
        <EmptyState title={pt.bookingsNewPage.noProperty} />
      </PageContainer>
    );
  }

  const { data: rooms } = await supabase
    .from("rooms")
    .select("id,name,sleeps")
    .eq("property_id", property.id)
    .eq("is_active", true)
    .order("name", { ascending: true });

  if (!rooms || rooms.length === 0) {
    return (
      <PageContainer>
        <EmptyState title={pt.bookingsNewPage.noRooms} />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{pt.bookingsNewPage.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{pt.bookingsNewPage.subtitle}</p>
      </div>
      {params.error ? <p className="text-xs text-destructive">{params.error}</p> : null}
      <div className="max-w-xl">
        <SurfaceCard>
          <BookingForm
            rooms={rooms}
            defaultRoomId={params.roomId}
            defaultStart={params.startDate}
            defaultEnd={params.endDate}
          />
        </SurfaceCard>
      </div>
    </PageContainer>
  );
}
