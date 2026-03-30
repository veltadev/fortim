import Link from "next/link";
import { getHeaderAuthState } from "@/lib/permissions/checks";
import { createClient } from "@/lib/supabase/server";
import { HeaderAuthenticatedNav } from "@/components/layout/header-authenticated-nav";
import { pt } from "@/lib/i18n/pt";

const headerDebug = process.env.HEADER_DEBUG === "true";

export async function SiteHeader() {
  const { user, profile } = await getHeaderAuthState();
  const authed = !!user;

  if (headerDebug) {
    console.info("[header] getUser (server)", { userId: user?.id ?? null });
    console.info("[header] profile / nav", {
      profileId: profile?.id ?? null,
      role: profile?.role ?? null,
      sessionPresent: authed,
      showAuthenticatedNav: authed,
      showAdminNav: profile?.role === "admin",
    });
  }

  let pendingAccessCount = 0;
  if (profile?.role === "admin") {
    try {
      const supabase = await createClient();
      const { count, error } = await supabase
        .from("signup_requests")
        .select("*", { count: "exact", head: true })
        .eq("status", "pending");
      if (!error) {
        pendingAccessCount = count ?? 0;
      }
    } catch {
      pendingAccessCount = 0;
    }
  }

  return (
    <header className="sticky top-0 isolate z-[100] border-b border-border/80 bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
      <div className="relative mx-auto flex w-full max-w-6xl items-center justify-between gap-4 py-3.5 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] md:px-6">
        <Link
          href={authed ? "/dashboard" : "/"}
          className="relative z-0 shrink-0 text-base font-semibold tracking-tight text-foreground"
        >
          {pt.nav.brand}
        </Link>

        {authed ? (
          <div className="flex min-w-0 flex-1 justify-end">
            <HeaderAuthenticatedNav
              userEmail={user?.email ?? null}
              isAdmin={profile?.role === "admin"}
              pendingAccessCount={pendingAccessCount}
            />
          </div>
        ) : (
          <nav className="flex shrink-0 items-center gap-4 md:gap-6">
            <Link
              href="/request-access"
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              {pt.nav.requestAccess}
            </Link>
            <Link
              href="/login"
              className="text-sm font-medium text-foreground transition-colors hover:text-foreground/80"
            >
              {pt.nav.signIn}
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}
