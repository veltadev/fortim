import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/date/format";
import { approveAccessRequestAction, rejectAccessRequestAction } from "@/lib/admin/access-request-actions";
import { requireAdmin } from "@/lib/permissions/checks";
import { createClient } from "@/lib/supabase/server";
import type { SignupRequestRow } from "@/types/database";

function RequestCard({ row }: { row: SignupRequestRow }) {
  const isPending = row.status === "pending";

  return (
    <li className="rounded-lg border bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1 text-sm">
          <p className="font-medium">{row.full_name || "—"}</p>
          <p className="text-muted-foreground">{row.email}</p>
          {row.message ? <p className="pt-1 text-foreground">{row.message}</p> : null}
          <p className="text-xs text-muted-foreground">
            Requested {formatDate(row.created_at, "MMM d, yyyy")}
            {row.reviewed_at ? ` · ${row.status} ${formatDate(row.reviewed_at, "MMM d, yyyy")}` : null}
          </p>
        </div>
        {isPending ? (
          <div className="flex shrink-0 flex-wrap gap-2">
            <form action={approveAccessRequestAction}>
              <input type="hidden" name="requestId" value={row.id} />
              <Button type="submit" size="sm">
                Approve &amp; invite
              </Button>
            </form>
            <form action={rejectAccessRequestAction}>
              <input type="hidden" name="requestId" value={row.id} />
              <Button type="submit" variant="outline" size="sm">
                Reject
              </Button>
            </form>
          </div>
        ) : null}
      </div>
    </li>
  );
}

function Section({ title, rows }: { title: string; rows: SignupRequestRow[] }) {
  if (rows.length === 0) {
    return null;
  }
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-medium">
        {title} ({rows.length})
      </h2>
      <ul className="space-y-3">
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
      <h1 className="text-2xl font-semibold">Access requests</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Approve to send a Supabase invite email (requires service role key on the server). Reject closes the request
        without inviting.
      </p>

      {params.success ? <p className="mt-3 text-sm text-emerald-600">{params.success}</p> : null}
      {params.error ? <p className="mt-3 text-sm text-rose-600">{params.error}</p> : null}

      <div className="mt-8 space-y-10">
        <Section title="Pending" rows={pending} />
        <Section title="Approved" rows={approved} />
        <Section title="Rejected" rows={rejected} />
        {list.length === 0 ? <p className="text-sm text-muted-foreground">No requests yet.</p> : null}
      </div>
    </PageContainer>
  );
}
