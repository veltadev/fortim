"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/permissions/checks";
import { adminCreateRoomSchema, adminUpdateRoomSchema } from "@/lib/validations/room";
import { pt } from "@/lib/i18n/pt";
import { uploadRoomPhoto, validateRoomImageFile } from "@/lib/storage/room-images";

function roomErrorRedirect(message: string): never {
  redirect(`/admin/rooms?error=${encodeURIComponent(message)}`);
}

export async function createRoomAction(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();

  const sleepsRaw = String(formData.get("sleeps") ?? "").trim();
  const parsed = adminCreateRoomSchema.safeParse({
    propertyId: formData.get("propertyId"),
    name: formData.get("name"),
    slug: formData.get("slug"),
    sleeps: sleepsRaw === "" ? null : sleepsRaw,
    description: formData.get("description") ?? "",
    isActive: String(formData.get("isActive") ?? "true") === "false" ? "false" : "true",
  });

  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? pt.errors.invalidRoomData;
    roomErrorRedirect(msg);
  }

  const input = parsed.data;
  const photo = formData.get("photo");

  const { data: inserted, error: insertError } = await supabase
    .from("rooms")
    .insert({
      property_id: input.propertyId,
      name: input.name,
      slug: input.slug,
      sleeps: input.sleeps,
      description: input.description || null,
      is_active: input.isActive === "true",
    })
    .select("id")
    .single();

  if (insertError || !inserted) {
    if (insertError?.code === "23505") {
      roomErrorRedirect(pt.errors.slugExists);
    }
    roomErrorRedirect(insertError?.message ?? pt.errors.couldNotCreateRoom);
  }

  if (photo instanceof File && photo.size > 0) {
    const v = validateRoomImageFile(photo);
    if (v) {
      await supabase.from("rooms").delete().eq("id", inserted.id);
      roomErrorRedirect(v);
    }
    const up = await uploadRoomPhoto(supabase, input.propertyId, inserted.id, photo);
    if (!up.ok) {
      await supabase.from("rooms").delete().eq("id", inserted.id);
      roomErrorRedirect(up.message);
    }
    await supabase.from("rooms").update({ photo_url: up.publicUrl }).eq("id", inserted.id);
  }

  revalidatePath("/admin/rooms");
  revalidatePath("/admin");
  revalidatePath("/rooms");
  revalidatePath("/calendar");
  revalidatePath("/bookings/new");
  redirect(`/admin/rooms?success=${encodeURIComponent(pt.flash.roomCreated)}`);
}

export async function updateRoomAction(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();

  const sleepsRaw = String(formData.get("sleeps") ?? "").trim();
  const parsed = adminUpdateRoomSchema.safeParse({
    roomId: formData.get("roomId"),
    name: formData.get("name"),
    slug: formData.get("slug"),
    sleeps: sleepsRaw === "" ? null : sleepsRaw,
    description: formData.get("description") ?? "",
    isActive: String(formData.get("isActive") ?? "true") === "false" ? "false" : "true",
  });

  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? pt.errors.invalidRoomData;
    roomErrorRedirect(msg);
  }

  const input = parsed.data;
  const photo = formData.get("photo");
  const clearPhoto = formData.get("clearPhoto") === "true";

  const { data: roomRow, error: roomErr } = await supabase
    .from("rooms")
    .select("id,property_id")
    .eq("id", input.roomId)
    .single();

  if (roomErr || !roomRow) roomErrorRedirect(pt.errors.roomNotFound);

  const { error: updateError } = await supabase
    .from("rooms")
    .update({
      name: input.name,
      slug: input.slug,
      sleeps: input.sleeps,
      description: input.description || null,
      is_active: input.isActive === "true",
      ...(clearPhoto ? { photo_url: null } : {}),
    })
    .eq("id", input.roomId);

  if (updateError) {
    if (updateError.code === "23505") {
      roomErrorRedirect(pt.errors.slugExistsShort);
    }
    roomErrorRedirect(updateError.message);
  }

  if (photo instanceof File && photo.size > 0) {
    const v = validateRoomImageFile(photo);
    if (v) roomErrorRedirect(v);
    const up = await uploadRoomPhoto(supabase, roomRow.property_id, input.roomId, photo);
    if (!up.ok) roomErrorRedirect(up.message);
    await supabase.from("rooms").update({ photo_url: up.publicUrl }).eq("id", input.roomId);
  }

  revalidatePath("/admin/rooms");
  revalidatePath("/admin");
  revalidatePath("/rooms");
  revalidatePath("/calendar");
  revalidatePath("/bookings/new");
  redirect(`/admin/rooms?success=${encodeURIComponent(pt.flash.roomUpdated)}`);
}
