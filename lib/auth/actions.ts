"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { siteUrlBase } from "@/lib/auth/site-url";
import { createClient } from "@/lib/supabase/server";
import { env } from "@/lib/supabase/env";
import { pt } from "@/lib/i18n/pt";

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

const forgotEmailSchema = z.string().trim().email(pt.validations.email);

export async function requestPasswordResetAction(formData: FormData) {
  const raw = String(formData.get("email") ?? "").trim();
  const parsed = forgotEmailSchema.safeParse(raw);
  if (!parsed.success) {
    redirect(
      `/auth/forgot-password?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? pt.validations.email)}`,
    );
  }

  const supabase = await createClient();
  const redirectTo = `${siteUrlBase()}/auth/reset-password`;
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, { redirectTo });

  if (error) {
    redirect(`/auth/forgot-password?error=${encodeURIComponent(error.message)}`);
  }

  redirect("/auth/forgot-password?sent=1");
}
