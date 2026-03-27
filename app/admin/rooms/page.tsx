import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createRoomAction, updateRoomAction } from "@/lib/admin/room-actions";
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
        <p>No property found. Run seed first.</p>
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
        <h1 className="text-2xl font-semibold">Manage rooms</h1>
        <Link href="/admin" className="text-sm text-muted-foreground hover:text-foreground">
          Back to admin
        </Link>
      </div>
      {params.success ? <p className="mt-2 text-sm text-emerald-600">{params.success}</p> : null}
      {params.error ? <p className="mt-2 text-sm text-rose-600">{params.error}</p> : null}

      <section className="mt-8 rounded-xl border bg-white p-4 shadow-sm">
        <h2 className="font-medium">Add a room</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Slug is used in URLs and must be unique (lowercase, hyphens). Photos: JPEG, PNG, WebP, or GIF, max 2MB.
        </p>
        <form action={createRoomAction} className="mt-4 space-y-3">
          <input type="hidden" name="propertyId" value={property.id} />
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="create-name">Name</Label>
              <Input id="create-name" name="name" required placeholder="Blue Room" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="create-slug">Slug</Label>
              <Input id="create-slug" name="slug" required placeholder="blue-room" />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="create-sleeps">Sleeps</Label>
              <Input id="create-sleeps" name="sleeps" type="number" min={1} max={50} placeholder="Optional" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="create-active">Status</Label>
              <select
                id="create-active"
                name="isActive"
                className="flex h-8 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                defaultValue="true"
              >
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="create-description">Description</Label>
            <Textarea id="create-description" name="description" rows={3} placeholder="Short description for guests" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="create-photo">Photo (optional)</Label>
            <Input id="create-photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp,image/gif" />
          </div>
          <Button type="submit">Create room</Button>
        </form>
      </section>

      <section className="mt-10">
        <h2 className="font-medium">Existing rooms</h2>
        {!rooms || rooms.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">No rooms yet. Create one above.</p>
        ) : (
          <div className="mt-4 space-y-6">
            {rooms.map((room) => (
              <div key={room.id} className="rounded-xl border bg-white p-4 shadow-sm">
                <div className="flex flex-col gap-4 sm:flex-row">
                  <div className="sm:w-48">
                    <div className="aspect-[4/3] overflow-hidden rounded-lg bg-slate-100">
                      {room.photo_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={room.photo_url}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                          No photo
                        </div>
                      )}
                    </div>
                  </div>
                  <form action={updateRoomAction} className="min-w-0 flex-1 space-y-3">
                    <input type="hidden" name="roomId" value={room.id} />
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor={`name-${room.id}`}>Name</Label>
                        <Input id={`name-${room.id}`} name="name" required defaultValue={room.name} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor={`slug-${room.id}`}>Slug</Label>
                        <Input id={`slug-${room.id}`} name="slug" required defaultValue={room.slug} />
                      </div>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor={`sleeps-${room.id}`}>Sleeps</Label>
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
                        <Label htmlFor={`active-${room.id}`}>Status</Label>
                        <select
                          id={`active-${room.id}`}
                          name="isActive"
                          className="flex h-8 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                          defaultValue={room.is_active ? "true" : "false"}
                        >
                          <option value="true">Active</option>
                          <option value="false">Inactive</option>
                        </select>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`desc-${room.id}`}>Description</Label>
                      <Textarea
                        id={`desc-${room.id}`}
                        name="description"
                        rows={3}
                        defaultValue={room.description ?? ""}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`photo-${room.id}`}>New photo (optional)</Label>
                      <Input
                        id={`photo-${room.id}`}
                        name="photo"
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="flex items-center gap-2 text-sm text-muted-foreground">
                        <input type="checkbox" name="clearPhoto" value="true" />
                        Remove current photo
                      </label>
                      <Button type="submit">Save changes</Button>
                    </div>
                  </form>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </PageContainer>
  );
}
