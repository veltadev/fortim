import type { SupabaseClient } from "@supabase/supabase-js";
import { pt } from "@/lib/i18n/pt";

export const ROOM_IMAGES_BUCKET = "room-images";
export const ROOM_IMAGE_MAX_BYTES = 2 * 1024 * 1024;

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export function validateRoomImageFile(file: File): string | null {
  if (!file || file.size === 0) return null;
  if (file.size > ROOM_IMAGE_MAX_BYTES) {
    return pt.photos.tooLarge;
  }
  if (!ALLOWED_MIME.has(file.type)) {
    return pt.photos.invalidType;
  }
  return null;
}

function extensionForMime(mime: string) {
  if (mime === "image/jpeg") return "jpg";
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  return "gif";
}

export async function uploadRoomPhoto(
  supabase: SupabaseClient,
  propertyId: string,
  roomId: string,
  file: File,
): Promise<{ ok: true; publicUrl: string } | { ok: false; message: string }> {
  const validationError = validateRoomImageFile(file);
  if (validationError) return { ok: false, message: validationError };

  const ext = extensionForMime(file.type);
  const path = `${propertyId}/${roomId}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error } = await supabase.storage.from(ROOM_IMAGES_BUCKET).upload(path, buffer, {
    contentType: file.type,
    upsert: true,
  });

  if (error) return { ok: false, message: error.message };

  const { data } = supabase.storage.from(ROOM_IMAGES_BUCKET).getPublicUrl(path);
  return { ok: true, publicUrl: data.publicUrl };
}
