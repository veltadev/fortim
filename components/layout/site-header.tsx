import Link from "next/link";
import { signOut } from "@/lib/auth/actions";
import { getHeaderAuthState } from "@/lib/permissions/checks";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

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
    <header className="border-b bg-white">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3">
        <Link href={authed ? "/dashboard" : "/"} className="text-lg font-semibold">
          Fortim
        </Link>

        {authed ? (
          <nav className="flex items-center gap-2">
            <Link className="text-sm text-muted-foreground hover:text-foreground" href="/dashboard">
              Dashboard
            </Link>
            <Link className="text-sm text-muted-foreground hover:text-foreground" href="/calendar">
              Calendar
            </Link>
            <Link className="text-sm text-muted-foreground hover:text-foreground" href="/rooms">
              Rooms
            </Link>
            <Link className="text-sm text-muted-foreground hover:text-foreground" href="/bookings">
              My bookings
            </Link>
            <Link className="text-sm text-muted-foreground hover:text-foreground" href="/rules">
              Rules
            </Link>
            {profile?.role === "admin" ? (
              <>
                <Link className="text-sm text-muted-foreground hover:text-foreground" href="/admin">
                  Admin
                </Link>
                <Link
                  className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
                  href="/admin/access"
                >
                  Access
                  {pendingAccessCount > 0 ? (
                    <span className="rounded-full bg-rose-600 px-1.5 py-px text-[10px] font-semibold text-white">
                      {pendingAccessCount > 99 ? "99+" : pendingAccessCount}
                    </span>
                  ) : null}
                </Link>
                <Link className="text-sm text-muted-foreground hover:text-foreground" href="/admin/rooms">
                  Rooms (admin)
                </Link>
              </>
            ) : null}
            <form action={signOut}>
              <Button type="submit" variant="outline" size="sm">
                Sign out
              </Button>
            </form>
          </nav>
        ) : (
          <nav className="flex items-center gap-3">
            <Link className="text-sm text-muted-foreground hover:text-foreground" href="/request-access">
              Request access
            </Link>
            <Link className="text-sm text-muted-foreground hover:text-foreground" href="/login">
              Sign in
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}
