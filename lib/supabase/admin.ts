import { createClient } from "@supabase/supabase-js";
import { env } from "@/lib/supabase/env";

/**
 * Service-role client for Auth Admin API only (e.g. inviteUserByEmail).
 * Server-only — never import from Client Components, middleware, or shared browser code.
 */
export function createAdminClient() {
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set.");
  }

  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
