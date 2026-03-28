import { z } from "zod";

const envSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
});

/** Decode JWT payload `role` without verifying signature (env sanity check only). */
function jwtPayloadRole(jwt: string): string | null {
  try {
    const part = jwt.split(".")[1];
    if (!part) {
      return null;
    }
    const b64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const pad = b64.length % 4;
    const padded = pad ? b64 + "=".repeat(4 - pad) : b64;
    const json =
      typeof Buffer !== "undefined"
        ? Buffer.from(padded, "base64").toString("utf8")
        : atob(padded);
    const o = JSON.parse(json) as { role?: string };
    return o.role ?? null;
  } catch {
    return null;
  }
}

/**
 * Using the service_role JWT as the publishable key breaks password login for everyone
 * (GoTrue rejects password grant for that key). Fail fast on server/middleware.
 */
function assertPublishableKeyIsNotServiceRole(key: string) {
  if (typeof window !== "undefined") {
    return;
  }
  const role = jwtPayloadRole(key);
  if (role === "service_role") {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY (or ANON) must be the anon/publishable JWT — not the service_role key. Password sign-in will fail for all users if the service key is used here.",
    );
  }
}

const publishableKey =
  (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ?? "").trim() ||
  (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim();

assertPublishableKeyIsNotServiceRole(publishableKey);

export const env = envSchema.parse({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY: publishableKey,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
});
