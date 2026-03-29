"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { pt } from "@/lib/i18n/pt";
import { accessRequestSchema } from "@/lib/validations/access-request";

export async function submitAccessRequestAction(formData: FormData) {
  const parsed = accessRequestSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    message: formData.get("message") || undefined,
  });

  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? pt.errors.invalidRequest;
    redirect(`/request-access?error=${encodeURIComponent(msg)}`);
  }

  const { fullName, email, message } = parsed.data;
  const supabase = await createClient();
  const emailNorm = email.toLowerCase();

  const { error } = await supabase.from("signup_requests").insert({
    email: emailNorm,
    full_name: fullName || null,
    message: message || null,
  });

  if (error) {
    if (error.code === "23505") {
      redirect("/request-access?duplicate=1");
    }
    redirect(`/request-access?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/admin/access");
  redirect("/request-access?success=1");
}
