"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/permissions/checks";
import { siteUrlBase } from "@/lib/auth/site-url";
import { env } from "@/lib/supabase/env";
import { pt } from "@/lib/i18n/pt";

const idSchema = z.string().uuid(pt.errors.invalidRequest);
const accessDebug = process.env.ACCESS_DEBUG === "true";

function inviteRedirectTo() {
  return `${siteUrlBase()}/auth/set-password`;
}

function friendlyInviteError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("already been registered") || m.includes("already registered") || m.includes("user already")) {
    return pt.errors.duplicateEmail;
  }
  return message;
}

export async function approveAccessRequestAction(formData: FormData) {
  const admin = await requireAdmin();
  const parsedId = idSchema.safeParse(String(formData.get("requestId") ?? ""));
  if (!parsedId.success) {
    redirect(`/admin/access?error=${encodeURIComponent(parsedId.error.issues[0]?.message ?? pt.errors.invalidRequest)}`);
  }

  const supabase = await createClient();

  const { data: row, error: fetchError } = await supabase
    .from("signup_requests")
    .select("id,email,full_name,status")
    .eq("id", parsedId.data)
    .single();

  if (fetchError || !row) {
    redirect(`/admin/access?error=${encodeURIComponent(fetchError?.message ?? pt.errors.requestNotFound)}`);
  }

  if (row.status !== "pending") {
    redirect(`/admin/access?error=${encodeURIComponent(pt.errors.alreadyHandled)}`);
  }

  if (!env.SUPABASE_SERVICE_ROLE_KEY) {
    redirect(
      `/admin/access?error=${encodeURIComponent(pt.errors.invitesNeedServiceRole)}`,
    );
  }

  const adminClient = createAdminClient();
  const { error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(row.email, {
    data: { full_name: row.full_name ?? "" },
    redirectTo: inviteRedirectTo(),
  });

  if (accessDebug) {
    let origin = "";
    try {
      origin = new URL(env.NEXT_PUBLIC_SUPABASE_URL).origin;
    } catch {
      origin = "(bad URL)";
    }
    console.info("[access] invite client: service-role only (lib/supabase/admin)");
    console.info("[access] inviteUserByEmail result", {
      supabaseOrigin: origin,
      redirectTo: inviteRedirectTo(),
      ...(inviteError ? { error: inviteError.message } : { ok: true, email: row.email }),
    });
  }

  if (inviteError) {
    redirect(`/admin/access?error=${encodeURIComponent(friendlyInviteError(inviteError.message))}`);
  }

  const { error: updateError } = await supabase
    .from("signup_requests")
    .update({
      status: "approved",
      reviewed_by: admin.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", row.id)
    .eq("status", "pending");

  if (updateError) {
    redirect(`/admin/access?error=${encodeURIComponent(updateError.message)}`);
  }

  revalidatePath("/admin/access");
  revalidatePath("/admin");
  redirect(`/admin/access?success=${encodeURIComponent(pt.flash.inviteApproved)}`);
}

export async function rejectAccessRequestAction(formData: FormData) {
  const admin = await requireAdmin();
  const parsedId = idSchema.safeParse(String(formData.get("requestId") ?? ""));
  if (!parsedId.success) {
    redirect(`/admin/access?error=${encodeURIComponent(parsedId.error.issues[0]?.message ?? pt.errors.invalidRequest)}`);
  }

  const supabase = await createClient();

  const { data: row } = await supabase
    .from("signup_requests")
    .select("id,status")
    .eq("id", parsedId.data)
    .single();

  if (!row) {
    redirect(`/admin/access?error=${encodeURIComponent(pt.errors.requestNotFound)}`);
  }

  if (row.status !== "pending") {
    redirect(`/admin/access?error=${encodeURIComponent(pt.errors.alreadyHandled)}`);
  }

  const { error } = await supabase
    .from("signup_requests")
    .update({
      status: "rejected",
      reviewed_by: admin.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", parsedId.data)
    .eq("status", "pending");

  if (error) {
    redirect(`/admin/access?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/admin/access");
  revalidatePath("/admin");
  redirect(`/admin/access?success=${encodeURIComponent(pt.flash.requestRejected)}`);
}
