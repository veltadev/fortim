import Link from "next/link";
import { signOut } from "@/lib/auth/actions";
import { getHeaderAuthState } from "@/lib/permissions/checks";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { HeaderNavLink } from "@/components/layout/header-nav-link";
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
    <header className="sticky top-0 z-40 border-b border-border/80 bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 md:px-6">
        <Link
          href={authed ? "/dashboard" : "/"}
          className="text-base font-semibold tracking-tight text-foreground"
        >
          {pt.nav.brand}
        </Link>

        {authed ? (
          <div className="flex flex-1 flex-wrap items-center justify-end gap-4 md:gap-6">
            <nav className="flex flex-wrap items-center gap-x-4 gap-y-2 md:gap-x-6">
              <HeaderNavLink href="/dashboard">{pt.nav.dashboard}</HeaderNavLink>
              <HeaderNavLink href="/calendar">{pt.nav.calendar}</HeaderNavLink>
              <HeaderNavLink href="/rooms">{pt.nav.rooms}</HeaderNavLink>
              <HeaderNavLink href="/bookings">{pt.nav.myBookings}</HeaderNavLink>
              <HeaderNavLink href="/rules">{pt.nav.rules}</HeaderNavLink>
              {profile?.role === "admin" ? (
                <>
                  <HeaderNavLink href="/admin">{pt.nav.admin}</HeaderNavLink>
                  <HeaderNavLink href="/admin/access" className="inline-flex items-center gap-1">
                    {pt.nav.access}
                    {pendingAccessCount > 0 ? (
                      <span className="rounded-full bg-destructive/90 px-1.5 py-px text-[10px] font-medium text-destructive-foreground">
                        {pendingAccessCount > 99 ? "99+" : pendingAccessCount}
                      </span>
                    ) : null}
                  </HeaderNavLink>
                  <HeaderNavLink href="/admin/rooms">{pt.nav.roomsAdmin}</HeaderNavLink>
                </>
              ) : null}
            </nav>
            <div className="flex items-center gap-2 border-border/80 md:border-l md:pl-4">
              {user?.email ? (
                <span
                  className="hidden max-w-[200px] truncate text-xs text-muted-foreground lg:inline"
                  title={user.email}
                >
                  {user.email}
                </span>
              ) : null}
              <form action={signOut}>
                <Button type="submit" variant="ghost" size="sm" className="text-muted-foreground">
                  {pt.nav.signOut}
                </Button>
              </form>
            </div>
          </div>
        ) : (
          <nav className="flex items-center gap-4 md:gap-6">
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
