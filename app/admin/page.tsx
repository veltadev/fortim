import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";
import { SurfaceCard } from "@/components/layout/surface-card";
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
import { EmptyState } from "@/components/layout/empty-state";
import { pt } from "@/lib/i18n/pt";
import { requireAdmin } from "@/lib/permissions/checks";
import { createClient } from "@/lib/supabase/server";

type BookingProfileJoin = { full_name: string | null; email: string | null };

function profileFromBookingJoin(
  profile: BookingProfileJoin | BookingProfileJoin[] | null | undefined,
): BookingProfileJoin | null {
  if (!profile) return null;
  if (Array.isArray(profile)) return profile[0] ?? null;
  return profile;
}

type AdminBookingListRow = {
  id: string;
  start_date: string;
  end_date: string;
  rooms: Parameters<typeof roomNameFromJoin>[0];
  profile: BookingProfileJoin | BookingProfileJoin[] | null;
};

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
        .select(
          "id,start_date,end_date,rooms!bookings_room_id_fkey(name),profile:profiles!bookings_user_id_fkey(full_name,email)",
        )
        .order("start_date", { ascending: false }),
    ]);

  if (!property) {
    return (
      <PageContainer>
        <EmptyState title={pt.adminPage.noProperty} />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <h1 className="text-2xl font-semibold tracking-tight">{pt.adminPage.title}</h1>

      {params.success ? <p className="text-sm text-emerald-700">{params.success}</p> : null}
      {params.error ? <p className="text-xs text-destructive">{params.error}</p> : null}

      <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
        <SurfaceCard>
          <h2 className="text-lg font-medium">{pt.adminPage.blackoutTitle}</h2>
          <form action={saveBlackoutAction} className="mt-4 space-y-4">
            <input type="hidden" name="propertyId" value={property.id} />
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>{pt.adminPage.blackoutStartDate}</Label>
                <Input type="date" name="startDate" required />
              </div>
              <div className="space-y-2">
                <Label>{pt.adminPage.blackoutEndDate}</Label>
                <Input type="date" name="endDate" required />
              </div>
            </div>
            <div className="space-y-2">
              <Input name="reason" placeholder={pt.adminPage.reasonPlaceholder} />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit">{pt.adminPage.blackoutSave}</Button>
            </div>
          </form>
        </SurfaceCard>

        <SurfaceCard>
          <h2 className="text-lg font-medium">{pt.adminPage.bookingRulesTitle}</h2>
          <form action={updateBookingRulesAction} className="mt-4 space-y-4">
            <input type="hidden" name="propertyId" value={property.id} />
            <div className="space-y-2">
              <Label>{pt.adminPage.minNights}</Label>
              <Input type="number" name="minNights" min={1} defaultValue={rules?.min_nights ?? 1} />
            </div>
            <div className="space-y-2">
              <Label>{pt.adminPage.maxNights}</Label>
              <Input type="number" name="maxNights" min={1} defaultValue={rules?.max_nights ?? ""} />
            </div>
            <div className="space-y-2">
              <Label>{pt.adminPage.turnoverDays}</Label>
              <Input type="number" name="turnoverDays" min={0} defaultValue={rules?.turnover_days ?? 0} />
            </div>
            <Button type="submit">{pt.adminPage.updateRules}</Button>
          </form>
        </SurfaceCard>

        <SurfaceCard>
          <h2 className="text-lg font-medium">{pt.adminPage.accessRequestsTitle}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{pt.adminPage.accessRequestsHint}</p>
          <div className="mt-4">
            <Link
              href="/admin/access"
              className="text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              {pt.adminPage.openAccessQueue}
            </Link>
          </div>
        </SurfaceCard>

        <SurfaceCard>
          <h2 className="text-lg font-medium">{pt.adminPage.roomsTitle}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{pt.adminPage.roomsHint}</p>
          <div className="mt-4">
            <Link
              href="/admin/rooms"
              className="text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              {pt.adminPage.manageRooms}
            </Link>
          </div>
        </SurfaceCard>

        <SurfaceCard className="lg:col-span-2">
          <h2 className="text-lg font-medium">{pt.adminPage.houseRulesContent}</h2>
          <form action={updateHouseRulesAction} className="mt-4 space-y-4">
            <input type="hidden" name="propertyId" value={property.id} />
            <Textarea name="content" rows={8} defaultValue={houseRule?.content ?? ""} className="min-h-[200px]" />
            <Button type="submit">{pt.adminPage.saveHouseRules}</Button>
          </form>
        </SurfaceCard>

        <SurfaceCard>
          <h2 className="text-lg font-medium">{pt.adminPage.membersTitle}</h2>
          <div className="mt-4 space-y-3">
            {(profiles ?? []).map((profile) => (
              <form
                key={profile.id}
                action={updateMemberRoleAction}
                className="flex flex-col gap-3 rounded-xl border border-border/60 bg-muted/10 p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 text-sm">
                  <p className="font-medium text-foreground">{profile.full_name || profile.email}</p>
                  <p className="text-muted-foreground">{profile.email}</p>
                </div>
                <input type="hidden" name="userId" value={profile.id} />
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    name="role"
                    defaultValue={profile.role}
                    className="h-8 rounded-md border border-input bg-transparent px-2 text-sm"
                  >
                    <option value="member">{pt.adminPage.roleMember}</option>
                    <option value="admin">{pt.adminPage.roleAdmin}</option>
                  </select>
                  <Button size="sm" type="submit">
                    {pt.adminPage.save}
                  </Button>
                </div>
              </form>
            ))}
          </div>
        </SurfaceCard>

        <SurfaceCard className="lg:col-span-2">
          <h2 className="text-lg font-medium">{pt.adminPage.allBookings}</h2>
          <div className="mt-4 space-y-2 text-sm">
            {((bookings ?? []) as AdminBookingListRow[]).map((booking) => {
              const profile = profileFromBookingJoin(booking.profile);
              return (
                <div
                  key={booking.id}
                  className="rounded-xl border border-border/60 bg-muted/10 px-3 py-3"
                >
                  <p className="font-medium text-foreground">
                    {booking.start_date} — {booking.end_date}
                  </p>
                  <p className="mt-1 text-muted-foreground">
                    {pt.dashboard.room}: {roomNameFromJoin(booking.rooms) ?? pt.bookingsPage.unknownRoom}
                  </p>
                  <p className="text-muted-foreground">
                    {profile?.full_name?.trim() ||
                      profile?.email?.trim() ||
                      pt.adminPage.unknownMember}
                  </p>
                </div>
              );
            })}
          </div>
        </SurfaceCard>
      </div>
    </PageContainer>
  );
}
