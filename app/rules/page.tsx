import { PageContainer } from "@/components/layout/page-container";
import { SurfaceCard } from "@/components/layout/surface-card";
import { pt } from "@/lib/i18n/pt";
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
      <h1 className="text-2xl font-semibold tracking-tight">{pt.rulesPage.title}</h1>

      <SurfaceCard>
        <h2 className="text-lg font-medium">{pt.rulesPage.bookingConstraints}</h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-muted-foreground">
          <li>
            {pt.rulesPage.minNights}: {bookingRule?.min_nights ?? 1}
          </li>
          <li>
            {pt.rulesPage.maxNights}: {bookingRule?.max_nights ?? pt.rulesPage.maxNightsNone}
          </li>
          <li>
            {pt.rulesPage.turnoverDays}: {bookingRule?.turnover_days ?? 0}
          </li>
        </ul>
      </SurfaceCard>

      <SurfaceCard>
        <h2 className="text-lg font-medium">{pt.rulesPage.houseRules}</h2>
        <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
          {houseRule?.content || pt.rulesPage.noHouseRules}
        </p>
      </SurfaceCard>
    </PageContainer>
  );
}
