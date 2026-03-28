"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { env } from "@/lib/supabase/env";

const accessDebug = process.env.ACCESS_DEBUG === "true";

export async function signInWithEmailPassword(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "").trim();

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (accessDebug) {
    let origin = "";
    try {
      origin = new URL(env.NEXT_PUBLIC_SUPABASE_URL).origin;
    } catch {
      origin = "(bad URL)";
    }
    const errObj = error as { message?: string; code?: string; status?: number } | null;
    console.info("[access] login client: server session (lib/supabase/server, publishable key only)");
    console.info("[access] signInWithPassword", {
      supabaseOrigin: origin,
      email: email || "(empty)",
      passwordLen: password.length,
      ok: !error,
      errorMessage: errObj?.message,
      errorCode: errObj?.code,
      errorStatus: errObj?.status,
      sessionUserId: data?.session?.user?.id,
    });
  }

  if (error) {
    redirect(`/login?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
