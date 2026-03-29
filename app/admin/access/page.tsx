import { PageContainer } from "@/components/layout/page-container";
import { SurfaceCard } from "@/components/layout/surface-card";
import { EmptyState } from "@/components/layout/empty-state";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/date/format";
import { pt } from "@/lib/i18n/pt";
import { approveAccessRequestAction, rejectAccessRequestAction } from "@/lib/admin/access-request-actions";
import { requireAdmin } from "@/lib/permissions/checks";
import { createClient } from "@/lib/supabase/server";
import type { SignupRequestRow } from "@/types/database";

function RequestCard({ row }: { row: SignupRequestRow }) {
  const isPending = row.status === "pending";

  return (
    <li>
      <SurfaceCard className="!p-4 md:!p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-1 text-sm">
            <p className="font-medium text-foreground">{row.full_name || pt.adminAccessPage.emptyName}</p>
            <p className="text-muted-foreground">{row.email}</p>
            {row.message ? <p className="pt-1 text-foreground/90">{row.message}</p> : null}
            <p className="text-xs text-muted-foreground">
              {pt.adminAccessPage.requestedPrefix} {formatDate(row.created_at)}
              {row.reviewed_at
                ? ` · ${pt.signupStatusLabel[row.status]} · ${formatDate(row.reviewed_at)}`
                : null}
            </p>
          </div>
          {isPending ? (
            <div className="flex shrink-0 flex-wrap gap-2">
              <form action={approveAccessRequestAction}>
                <input type="hidden" name="requestId" value={row.id} />
                <Button type="submit" size="sm">
                  {pt.adminAccessPage.approveInvite}
                </Button>
              </form>
              <form action={rejectAccessRequestAction}>
                <input type="hidden" name="requestId" value={row.id} />
                <Button type="submit" variant="outline" size="sm">
                  {pt.adminAccessPage.reject}
                </Button>
              </form>
            </div>
          ) : null}
        </div>
      </SurfaceCard>
    </li>
  );
}

function Section({ title, rows }: { title: string; rows: SignupRequestRow[] }) {
  if (rows.length === 0) {
    return null;
  }
  return (
    <section className="space-y-4">
      <h2 className="text-lg font-medium">
        {title} ({rows.length})
      </h2>
      <ul className="space-y-4">
        {rows.map((row) => (
          <RequestCard key={row.id} row={row} />
        ))}
      </ul>
    </section>
  );
}

export default async function AdminAccessPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; error?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const supabase = await createClient();

  const { data: rows } = await supabase
    .from("signup_requests")
    .select("id,email,full_name,message,status,reviewed_by,reviewed_at,created_at")
    .order("created_at", { ascending: false });

  const list = (rows ?? []) as SignupRequestRow[];
  const pending = list.filter((r) => r.status === "pending");
  const approved = list.filter((r) => r.status === "approved");
  const rejected = list.filter((r) => r.status === "rejected");

  return (
    <PageContainer>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{pt.adminAccessPage.title}</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{pt.adminAccessPage.subtitle}</p>
      </div>

      {params.success ? <p className="text-sm text-emerald-700">{params.success}</p> : null}
      {params.error ? <p className="text-xs text-destructive">{params.error}</p> : null}

      <div className="space-y-10">
        <Section title={pt.adminAccessPage.sectionPending} rows={pending} />
        <Section title={pt.adminAccessPage.sectionApproved} rows={approved} />
        <Section title={pt.adminAccessPage.sectionRejected} rows={rejected} />
        {list.length === 0 ? <EmptyState title={pt.adminAccessPage.noRequests} /> : null}
      </div>
    </PageContainer>
  );
}
