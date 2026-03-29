import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";
import { SurfaceCard } from "@/components/layout/surface-card";
import { buttonVariants } from "@/lib/ui/button-variants";
import { roomNameFromJoin } from "@/lib/booking/room-label";
import { formatDate } from "@/lib/date/format";
import { pt } from "@/lib/i18n/pt";
import { requireUser } from "@/lib/permissions/checks";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export default async function DashboardPage() {
  const user = await requireUser();
  const supabase = await createClient();

  const { data: upcoming } = await supabase
    .from("bookings")
    .select("id,start_date,end_date,notes,rooms!bookings_room_id_fkey(name)")
    .eq("user_id", user.id)
    .gte("end_date", new Date().toISOString().slice(0, 10))
    .order("start_date", { ascending: true })
    .limit(5);

  return (
    <PageContainer>
      <h1 className="text-2xl font-semibold tracking-tight">{pt.dashboard.title}</h1>

      <div className="grid gap-4 md:grid-cols-2">
        <SurfaceCard className="flex flex-col gap-4">
          <h2 className="text-lg font-medium">{pt.dashboard.quickActions}</h2>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Link href="/calendar" className={cn(buttonVariants({ variant: "outline" }), "w-full sm:w-auto")}>
              {pt.dashboard.viewCalendar}
            </Link>
            <Link href="/rooms" className={cn(buttonVariants({ variant: "outline" }), "w-full sm:w-auto")}>
              {pt.dashboard.browseRooms}
            </Link>
            <Link href="/bookings/new" className={cn(buttonVariants({ variant: "default" }), "w-full sm:w-auto")}>
              {pt.dashboard.bookStay}
            </Link>
            <Link href="/bookings" className={cn(buttonVariants({ variant: "outline" }), "w-full sm:w-auto")}>
              {pt.dashboard.myBookings}
            </Link>
          </div>
        </SurfaceCard>

        <SurfaceCard>
          <h2 className="text-lg font-medium">{pt.dashboard.upcomingTitle}</h2>
          <div className="mt-4">
            {upcoming && upcoming.length > 0 ? (
              <ul className="space-y-3">
                {upcoming.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-xl border border-border/60 bg-muted/20 px-3 py-3 text-sm"
                  >
                    <div className="font-medium text-foreground">
                      {formatDate(item.start_date)} — {formatDate(item.end_date)}
                    </div>
                    <div className="mt-1 text-muted-foreground">
                      {pt.dashboard.room} · {roomNameFromJoin(item.rooms) ?? pt.dashboard.unknownRoom}
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">{item.notes || pt.dashboard.noNotes}</div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="py-10 text-center text-sm text-muted-foreground">{pt.dashboard.noUpcoming}</div>
            )}
          </div>
        </SurfaceCard>
      </div>
    </PageContainer>
  );
}
