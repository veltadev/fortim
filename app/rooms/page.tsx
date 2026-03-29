import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/layout/empty-state";
import { RoomCard } from "@/components/rooms/room-card";
import { pt } from "@/lib/i18n/pt";
import { requireUser } from "@/lib/permissions/checks";
import { createClient } from "@/lib/supabase/server";

export default async function RoomsPage() {
  await requireUser();
  const supabase = await createClient();

  const { data: property } = await supabase.from("properties").select("id,name").limit(1).single();

  if (!property) {
    return (
      <PageContainer>
        <EmptyState title={pt.roomsPage.noProperty} />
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
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{pt.roomsPage.title}</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{pt.roomsPage.browseSubtitle(property.name)}</p>
      </div>

      {!rooms || rooms.length === 0 ? (
        <EmptyState title={pt.roomsPage.noRooms} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
