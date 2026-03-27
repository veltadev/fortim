import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";
import { buttonVariants } from "@/lib/ui/button-variants";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { roomNameFromJoin } from "@/lib/booking/room-label";
import { formatDate } from "@/lib/date/format";
import { requireUser } from "@/lib/permissions/checks";
import { createClient } from "@/lib/supabase/server";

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
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/calendar" className={buttonVariants({ variant: "outline" })}>
          View calendar
        </Link>
        <Link href="/rooms" className={buttonVariants({ variant: "outline" })}>
          Browse rooms
        </Link>
        <Link href="/bookings/new" className={buttonVariants({ variant: "outline" })}>
          Book a stay
        </Link>
        <Link href="/bookings" className={buttonVariants({ variant: "outline" })}>
          My bookings
        </Link>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Upcoming bookings</CardTitle>
        </CardHeader>
        <CardContent>
          {upcoming && upcoming.length > 0 ? (
            <ul className="space-y-3">
              {upcoming.map((item) => (
                <li key={item.id} className="rounded-lg border p-3 text-sm">
                  <div className="font-medium">
                    {formatDate(item.start_date)} - {formatDate(item.end_date)}
                  </div>
                  <div className="font-medium text-foreground">
                    Room · {roomNameFromJoin(item.rooms) ?? "Unknown room"}
                  </div>
                  <div className="text-muted-foreground">{item.notes || "No notes"}</div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No upcoming bookings yet.</p>
          )}
        </CardContent>
      </Card>
    </PageContainer>
  );
}
