"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { pt } from "@/lib/i18n/pt";
import { requireAdmin } from "@/lib/permissions/checks";

export async function saveBlackoutAction(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();

  const propertyId = String(formData.get("propertyId") ?? "");
  const startDate = String(formData.get("startDate") ?? "");
  const endDate = String(formData.get("endDate") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();

  const { error } = await supabase.from("blackout_dates").insert({
    property_id: propertyId,
    start_date: startDate,
    end_date: endDate,
    reason: reason || null,
  });

  if (error) redirect(`/admin?error=${encodeURIComponent(error.message)}`);
  revalidatePath("/admin");
  revalidatePath("/calendar");
  redirect(`/admin?success=${encodeURIComponent(pt.flash.blackoutSaved)}`);
}

export async function updateBookingRulesAction(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();

  const propertyId = String(formData.get("propertyId") ?? "");
  const minNights = Number(formData.get("minNights") ?? 1);
  const maxRaw = String(formData.get("maxNights") ?? "").trim();
  const turnoverDays = Number(formData.get("turnoverDays") ?? 0);

  const { error } = await supabase
    .from("booking_rules")
    .update({
      min_nights: minNights,
      max_nights: maxRaw ? Number(maxRaw) : null,
      turnover_days: turnoverDays,
      updated_at: new Date().toISOString(),
    })
    .eq("property_id", propertyId);

  if (error) redirect(`/admin?error=${encodeURIComponent(error.message)}`);
  revalidatePath("/admin");
  redirect(`/admin?success=${encodeURIComponent(pt.flash.bookingRulesUpdated)}`);
}

export async function updateHouseRulesAction(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const propertyId = String(formData.get("propertyId") ?? "");
  const content = String(formData.get("content") ?? "").trim();

  const { error } = await supabase
    .from("house_rules")
    .update({ content, updated_at: new Date().toISOString() })
    .eq("property_id", propertyId);

  if (error) redirect(`/admin?error=${encodeURIComponent(error.message)}`);
  revalidatePath("/admin");
  revalidatePath("/rules");
  redirect(`/admin?success=${encodeURIComponent(pt.flash.houseRulesUpdated)}`);
}

export async function updateMemberRoleAction(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const userId = String(formData.get("userId") ?? "");
  const role = String(formData.get("role") ?? "member");

  const { error } = await supabase.from("profiles").update({ role }).eq("id", userId);

  if (error) redirect(`/admin?error=${encodeURIComponent(error.message)}`);
  revalidatePath("/admin");
  redirect(`/admin?success=${encodeURIComponent(pt.flash.memberRoleUpdated)}`);
}
