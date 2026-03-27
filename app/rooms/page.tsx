import { PageContainer } from "@/components/layout/page-container";
import { RoomCard } from "@/components/rooms/room-card";
import { requireUser } from "@/lib/permissions/checks";
import { createClient } from "@/lib/supabase/server";

export default async function RoomsPage() {
  await requireUser();
  const supabase = await createClient();

  const { data: property } = await supabase.from("properties").select("id,name").limit(1).single();

  if (!property) {
    return (
      <PageContainer>
        <p className="text-muted-foreground">No property configured. Run Supabase migrations and seed.</p>
      </PageContainer>
    );
  }

  const { data: rooms } = await supabase
    .from("rooms")
    .select("id,name,slug,sleeps,description,photo_url")
    .eq("property_id", property.id)
    .eq("is_active", true)
    .order("name", { ascending: true });

  return (
    <PageContainer>
      <h1 className="text-2xl font-semibold">Rooms</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
        Browse guest rooms at {property.name}. Pick a room to start a booking.
      </p>

      {!rooms || rooms.length === 0 ? (
        <p className="mt-8 text-sm text-muted-foreground">
          No active rooms are available yet. Ask an admin to add rooms.
        </p>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {rooms.map((r) => (
            <RoomCard
              key={r.id}
              room={{
                id: r.id,
                name: r.name,
                sleeps: r.sleeps,
                description: r.description,
                photo_url: r.photo_url,
              }}
            />
          ))}
        </div>
      )}
    </PageContainer>
  );
}
