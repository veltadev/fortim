import { PageContainer } from "@/components/layout/page-container";
import { CancelBookingButton } from "@/components/bookings/cancel-booking-button";
import { formatDate, toIsoDateOnly } from "@/lib/date/format";
import { roomNameFromJoin } from "@/lib/booking/room-label";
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
      <h1 className="text-2xl font-semibold">My bookings</h1>
      {params.success ? <p className="mt-2 text-sm text-emerald-600">{params.success}</p> : null}
      {params.error ? <p className="mt-2 text-sm text-rose-600">{params.error}</p> : null}

      <div className="mt-6 space-y-3">
        {bookings && bookings.length > 0 ? (
          bookings.map((booking) => (
            <article key={booking.id} className="rounded-lg border bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-medium">
                    {formatDate(booking.start_date)} - {formatDate(booking.end_date)}
                  </p>
                  <p className="text-sm font-medium text-foreground">
                    Room · {roomNameFromJoin(booking.rooms) ?? "Unknown room"}
                  </p>
                  <p className="text-sm text-muted-foreground">Guests: {booking.guest_count ?? "N/A"}</p>
                  <p className="text-sm text-muted-foreground">{booking.notes || "No notes"}</p>
                </div>
                {toIsoDateOnly(booking.start_date) > today ? (
                  <CancelBookingButton bookingId={booking.id} />
                ) : null}
              </div>
            </article>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">No bookings yet.</p>
        )}
      </div>
    </PageContainer>
  );
}
