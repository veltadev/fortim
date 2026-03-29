import { PageContainer } from "@/components/layout/page-container";
import { SurfaceCard } from "@/components/layout/surface-card";
import { EmptyState } from "@/components/layout/empty-state";
import { CancelBookingButton } from "@/components/bookings/cancel-booking-button";
import { formatDate, toIsoDateOnly } from "@/lib/date/format";
import { roomNameFromJoin } from "@/lib/booking/room-label";
import { pt } from "@/lib/i18n/pt";
import { requireUser } from "@/lib/permissions/checks";
import { createClient } from "@/lib/supabase/server";

export default async function MyBookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; error?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const supabase = await createClient();

  const { data: bookings } = await supabase
    .from("bookings")
    .select("id,start_date,end_date,notes,guest_count,rooms!bookings_room_id_fkey(name)")
    .eq("user_id", user.id)
    .order("start_date", { ascending: false });

  const today = new Date().toISOString().slice(0, 10);

  return (
    <PageContainer>
      <h1 className="text-2xl font-semibold tracking-tight">{pt.bookingsPage.title}</h1>

      {params.success ? (
        <p className="text-sm text-emerald-700">{params.success}</p>
      ) : null}
      {params.error ? <p className="text-xs text-destructive">{params.error}</p> : null}

      <div className="space-y-4">
        {bookings && bookings.length > 0 ? (
          bookings.map((booking) => {
            const isFuture = toIsoDateOnly(booking.start_date) > today;
            return (
              <SurfaceCard key={booking.id} className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-foreground">
                      {formatDate(booking.start_date)} — {formatDate(booking.end_date)}
                    </p>
                    <span
                      className={
                        isFuture
                          ? "rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary"
                          : "rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground"
                      }
                    >
                      {isFuture ? pt.bookingsPage.statusUpcoming : pt.bookingsPage.statusPast}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {pt.dashboard.room} · {roomNameFromJoin(booking.rooms) ?? pt.bookingsPage.unknownRoom}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {booking.guest_count != null ? pt.bookingsPage.guests(booking.guest_count) : pt.bookingsPage.guestsNA}
                  </p>
                  <p className="border-t border-border/60 pt-2 text-sm text-muted-foreground">
                    {booking.notes || pt.bookingsPage.noNotes}
                  </p>
                </div>
                {isFuture ? (
                  <div className="shrink-0">
                    <CancelBookingButton bookingId={booking.id} />
                  </div>
                ) : null}
              </SurfaceCard>
            );
          })
        ) : (
          <EmptyState title={pt.bookingsPage.noBookings} />
        )}
      </div>
    </PageContainer>
  );
}
