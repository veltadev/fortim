import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";
import { SurfaceCard } from "@/components/layout/surface-card";
import { EmptyState } from "@/components/layout/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createRoomAction, updateRoomAction } from "@/lib/admin/room-actions";
import { pt } from "@/lib/i18n/pt";
import { requireAdmin } from "@/lib/permissions/checks";
import { createClient } from "@/lib/supabase/server";

export default async function AdminRoomsPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; error?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const supabase = await createClient();

  const { data: property } = await supabase.from("properties").select("id,name").limit(1).single();
  if (!property) {
    return (
      <PageContainer>
        <EmptyState title={pt.adminRoomsPage.noProperty} />
      </PageContainer>
    );
  }

  const { data: rooms } = await supabase
    .from("rooms")
    .select("id,name,slug,sleeps,description,photo_url,is_active,created_at")
    .eq("property_id", property.id)
    .order("name", { ascending: true });

  return (
    <PageContainer>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">{pt.adminRoomsPage.title}</h1>
        <Link href="/admin" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
          {pt.adminRoomsPage.back}
        </Link>
      </div>
      {params.success ? <p className="text-sm text-emerald-700">{params.success}</p> : null}
      {params.error ? <p className="text-xs text-destructive">{params.error}</p> : null}

      <SurfaceCard>
        <h2 className="text-lg font-medium">{pt.adminRoomsPage.addTitle}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{pt.adminRoomsPage.addHint}</p>
        <form action={createRoomAction} className="mt-4 space-y-4">
          <input type="hidden" name="propertyId" value={property.id} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="create-name">{pt.adminRoomsPage.name}</Label>
              <Input id="create-name" name="name" required placeholder={pt.adminRoomsPage.placeholderName} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="create-slug">{pt.adminRoomsPage.slug}</Label>
              <Input id="create-slug" name="slug" required placeholder={pt.adminRoomsPage.placeholderSlug} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="create-sleeps">{pt.adminRoomsPage.sleeps}</Label>
              <Input
                id="create-sleeps"
                name="sleeps"
                type="number"
                min={1}
                max={50}
                placeholder={pt.adminRoomsPage.placeholderSleeps}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="create-active">{pt.adminRoomsPage.status}</Label>
              <select
                id="create-active"
                name="isActive"
                className="flex h-8 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                defaultValue="true"
              >
                <option value="true">{pt.adminRoomsPage.active}</option>
                <option value="false">{pt.adminRoomsPage.inactive}</option>
              </select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="create-description">{pt.adminRoomsPage.description}</Label>
            <Textarea id="create-description" name="description" rows={3} placeholder={pt.adminRoomsPage.descPlaceholder} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="create-photo">{pt.adminRoomsPage.photoOptional}</Label>
            <Input id="create-photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp,image/gif" />
          </div>
          <Button type="submit">{pt.adminRoomsPage.create}</Button>
        </form>
      </SurfaceCard>

      <div>
        <h2 className="text-lg font-medium">{pt.adminRoomsPage.existing}</h2>
        {!rooms || rooms.length === 0 ? (
          <EmptyState title={pt.adminRoomsPage.noneYet} className="mt-4" />
        ) : (
          <div className="mt-4 space-y-4">
            {rooms.map((room) => (
              <SurfaceCard key={room.id}>
                <div className="flex flex-col gap-6 sm:flex-row">
                  <div className="sm:w-48">
                    <div className="aspect-[4/3] overflow-hidden rounded-xl bg-muted/40">
                      {room.photo_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={room.photo_url}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center px-2 text-center text-xs text-muted-foreground">
                          {pt.adminRoomsPage.noPhoto}
                        </div>
                      )}
                    </div>
                  </div>
                  <form action={updateRoomAction} className="min-w-0 flex-1 space-y-4">
                    <input type="hidden" name="roomId" value={room.id} />
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor={`name-${room.id}`}>{pt.adminRoomsPage.name}</Label>
                        <Input id={`name-${room.id}`} name="name" required defaultValue={room.name} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor={`slug-${room.id}`}>{pt.adminRoomsPage.slug}</Label>
                        <Input id={`slug-${room.id}`} name="slug" required defaultValue={room.slug} />
                      </div>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor={`sleeps-${room.id}`}>{pt.adminRoomsPage.sleeps}</Label>
                        <Input
                          id={`sleeps-${room.id}`}
                          name="sleeps"
                          type="number"
                          min={1}
                          max={50}
                          defaultValue={room.sleeps ?? ""}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor={`active-${room.id}`}>{pt.adminRoomsPage.status}</Label>
                        <select
                          id={`active-${room.id}`}
                          name="isActive"
                          className="flex h-8 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                          defaultValue={room.is_active ? "true" : "false"}
                        >
                          <option value="true">{pt.adminRoomsPage.active}</option>
                          <option value="false">{pt.adminRoomsPage.inactive}</option>
                        </select>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`desc-${room.id}`}>{pt.adminRoomsPage.description}</Label>
                      <Textarea
                        id={`desc-${room.id}`}
                        name="description"
                        rows={3}
                        defaultValue={room.description ?? ""}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`photo-${room.id}`}>{pt.adminRoomsPage.newPhotoOptional}</Label>
                      <Input
                        id={`photo-${room.id}`}
                        name="photo"
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <label className="flex items-center gap-2 text-sm text-muted-foreground">
                        <input type="checkbox" name="clearPhoto" value="true" />
                        {pt.adminRoomsPage.removePhoto}
                      </label>
                      <Button type="submit">{pt.adminRoomsPage.saveChanges}</Button>
                    </div>
                  </form>
                </div>
              </SurfaceCard>
            ))}
          </div>
        )}
      </div>
    </PageContainer>
  );
}
