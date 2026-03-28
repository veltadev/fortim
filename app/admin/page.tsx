import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  saveBlackoutAction,
  updateBookingRulesAction,
  updateHouseRulesAction,
  updateMemberRoleAction,
} from "@/lib/admin/actions";
import { roomNameFromJoin } from "@/lib/booking/room-label";
import { requireAdmin } from "@/lib/permissions/checks";
import { createClient } from "@/lib/supabase/server";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; error?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const supabase = await createClient();

  const [{ data: property }, { data: rules }, { data: houseRule }, { data: profiles }, { data: bookings }] =
    await Promise.all([
      supabase.from("properties").select("id,name").limit(1).single(),
      supabase.from("booking_rules").select("*").limit(1).single(),
      supabase.from("house_rules").select("*").limit(1).single(),
      supabase.from("profiles").select("id,email,full_name,role").order("created_at", { ascending: true }),
      supabase
        .from("bookings")
        .select("id,start_date,end_date,rooms!bookings_room_id_fkey(name),profiles!bookings_user_id_fkey(full_name,email)")
        .order("start_date", { ascending: false }),
    ]);

  if (!property) {
    return <PageContainer><p>No property found. Seed the database first.</p></PageContainer>;
  }

  return (
    <PageContainer>
      <h1 className="text-2xl font-semibold">Admin</h1>
      {params.success ? <p className="mt-2 text-sm text-emerald-600">{params.success}</p> : null}
      {params.error ? <p className="mt-2 text-sm text-rose-600">{params.error}</p> : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-lg border bg-white p-4">
          <h2 className="font-medium">Create blackout date</h2>
          <form action={saveBlackoutAction} className="mt-3 space-y-3">
            <input type="hidden" name="propertyId" value={property.id} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Input type="date" name="startDate" required />
              <Input type="date" name="endDate" required />
            </div>
            <Input name="reason" placeholder="Reason (optional)" />
            <Button type="submit">Save blackout</Button>
          </form>
        </section>

        <section className="rounded-lg border bg-white p-4">
          <h2 className="font-medium">Booking rules</h2>
          <form action={updateBookingRulesAction} className="mt-3 space-y-3">
            <input type="hidden" name="propertyId" value={property.id} />
            <div>
              <Label>Min nights</Label>
              <Input type="number" name="minNights" min={1} defaultValue={rules?.min_nights ?? 1} />
            </div>
            <div>
              <Label>Max nights (optional)</Label>
              <Input type="number" name="maxNights" min={1} defaultValue={rules?.max_nights ?? ""} />
            </div>
            <div>
              <Label>Turnover days</Label>
              <Input type="number" name="turnoverDays" min={0} defaultValue={rules?.turnover_days ?? 0} />
            </div>
            <Button type="submit">Update rules</Button>
          </form>
        </section>

        <section className="rounded-lg border bg-white p-4">
          <h2 className="font-medium">Access requests</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Review signup requests, send invite emails, or reject.
          </p>
          <div className="mt-3">
            <Link
              href="/admin/access"
              className="text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              Open access queue →
            </Link>
          </div>
        </section>

        <section className="rounded-lg border bg-white p-4">
          <h2 className="font-medium">Rooms</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Create rooms, upload photos, and set availability.
          </p>
          <div className="mt-3">
            <Link
              href="/admin/rooms"
              className="text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              Manage rooms →
            </Link>
          </div>
        </section>

        <section className="rounded-lg border bg-white p-4 lg:col-span-2">
          <h2 className="font-medium">House rules content</h2>
          <form action={updateHouseRulesAction} className="mt-3 space-y-3">
            <input type="hidden" name="propertyId" value={property.id} />
            <Textarea name="content" rows={8} defaultValue={houseRule?.content ?? ""} />
            <Button type="submit">Save house rules</Button>
          </form>
        </section>

        <section className="rounded-lg border bg-white p-4">
          <h2 className="font-medium">Members and roles</h2>
          <div className="mt-3 space-y-3">
            {(profiles ?? []).map((profile) => (
              <form key={profile.id} action={updateMemberRoleAction} className="flex items-center justify-between gap-2 border rounded p-2">
                <div className="text-sm">
                  <p className="font-medium">{profile.full_name || profile.email}</p>
                  <p className="text-muted-foreground">{profile.email}</p>
                </div>
                <input type="hidden" name="userId" value={profile.id} />
                <select name="role" defaultValue={profile.role} className="rounded border px-2 py-1 text-sm">
                  <option value="member">member</option>
                  <option value="admin">admin</option>
                </select>
                <Button size="sm" type="submit">Save</Button>
              </form>
            ))}
          </div>
        </section>

        <section className="rounded-lg border bg-white p-4">
          <h2 className="font-medium">All bookings</h2>
          <div className="mt-3 space-y-2 text-sm">
            {(bookings ?? []).map((booking) => (
              <div key={booking.id} className="rounded border p-2">
                <p className="font-medium">{booking.start_date} - {booking.end_date}</p>
                <p className="text-muted-foreground">Room: {roomNameFromJoin(booking.rooms) ?? "Unknown room"}</p>
                <p className="text-muted-foreground">
                  {booking.profiles?.[0]?.full_name || booking.profiles?.[0]?.email || "Unknown member"}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </PageContainer>
  );
}
