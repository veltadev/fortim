import Link from "next/link";
import { signOut } from "@/lib/auth/actions";
import { getMyProfile } from "@/lib/permissions/checks";
import { Button } from "@/components/ui/button";

export async function SiteHeader() {
  const profile = await getMyProfile().catch(() => null);

  return (
    <header className="border-b bg-white">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3">
        <Link href={profile ? "/dashboard" : "/"} className="text-lg font-semibold">
          Fortim
        </Link>

        {profile ? (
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
            {profile.role === "admin" ? (
              <>
                <Link className="text-sm text-muted-foreground hover:text-foreground" href="/admin">
                  Admin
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
          <Link className="text-sm text-muted-foreground hover:text-foreground" href="/login">
            Sign in
          </Link>
        )}
      </div>
    </header>
  );
}
