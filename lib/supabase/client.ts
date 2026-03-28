import { createBrowserClient } from "@supabase/ssr";
import { env } from "@/lib/supabase/env";

/** Publishable key only — never the service role. `isSingleton: false` helps PKCE invite redirects in-tab. */
export function createClient() {
  return createBrowserClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY,
    { isSingleton: false },
  );
}
