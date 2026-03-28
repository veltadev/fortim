import type { User } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Profile fields used by header and permission checks. */
export type HeaderProfile = {
  id: string;
  email: string;
  full_name: string | null;
  role: string;
};

async function syncProfileRow(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { error } = await supabase.rpc("sync_my_profile_row");
  if (error && process.env.NODE_ENV === "development") {
    console.warn("[auth] sync_my_profile_row:", error.message);
  }
}

export async function requireUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    redirect("/login");
  }

  await syncProfileRow(supabase);

  return data.user;
}

/**
 * Session + profile for layout/header (no redirect). Ensures a profiles row when a session exists.
 */
export async function getHeaderAuthState(): Promise<{
  user: User | null;
  profile: HeaderProfile | null;
}> {
  const supabase = await createClient();
  const { data: auth, error } = await supabase.auth.getUser();
  if (error || !auth.user) {
    return { user: null, profile: null };
  }

  await syncProfileRow(supabase);

  const { data: profile } = await supabase
    .from("profiles")
    .select("id,email,full_name,role")
    .eq("id", auth.user.id)
    .maybeSingle();

  return { user: auth.user, profile: profile ?? null };
}

export async function getMyProfile() {
  const user = await requireUser();
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("id,email,full_name,role")
    .eq("id", user.id)
    .maybeSingle();

  return data ?? null;
}

export async function requireAdmin() {
  const profile = await getMyProfile();
  if (!profile || profile.role !== "admin") {
    redirect("/dashboard");
  }

  return profile;
}
