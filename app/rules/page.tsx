import { PageContainer } from "@/components/layout/page-container";
import { requireUser } from "@/lib/permissions/checks";
import { createClient } from "@/lib/supabase/server";

export default async function RulesPage() {
  await requireUser();
  const supabase = await createClient();

  const [{ data: bookingRule }, { data: houseRule }] = await Promise.all([
    supabase.from("booking_rules").select("min_nights,max_nights,turnover_days").limit(1).single(),
    supabase.from("house_rules").select("content,updated_at").limit(1).single(),
  ]);

  return (
    <PageContainer>
      <h1 className="text-2xl font-semibold">House and booking rules</h1>
      <section className="mt-6 rounded-lg border bg-white p-4">
        <h2 className="font-medium">Booking constraints</h2>
        <ul className="mt-2 list-disc pl-5 text-sm text-muted-foreground space-y-1">
          <li>Minimum nights: {bookingRule?.min_nights ?? 1}</li>
          <li>Maximum nights: {bookingRule?.max_nights ?? "No maximum"}</li>
          <li>Turnover days: {bookingRule?.turnover_days ?? 0}</li>
        </ul>
      </section>
      <section className="mt-4 rounded-lg border bg-white p-4">
        <h2 className="font-medium">House rules</h2>
        <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">
          {houseRule?.content || "No house rules yet."}
        </p>
      </section>
    </PageContainer>
  );
}
