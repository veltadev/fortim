"use client";

import { useEffect, useState, type SVGProps } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/lib/auth/actions";
import { HeaderNavLink } from "@/components/layout/header-nav-link";
import { Button } from "@/components/ui/button";
import { pt } from "@/lib/i18n/pt";
import { isNavActivePath } from "@/lib/navigation-active";
import { cn } from "@/lib/utils";

/** Set `NEXT_PUBLIC_BURGER_NAV_DEBUG=true` for on-device checks (console + optional alert + high-vis control). */
const burgerNavDebug = process.env.NEXT_PUBLIC_BURGER_NAV_DEBUG === "true";

function MenuIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...props}>
      <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" />
    </svg>
  );
}

function CloseIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...props}>
      <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
    </svg>
  );
}

function MobileSheetLink({
  href,
  children,
  onNavigate,
}: {
  href: string;
  children: React.ReactNode;
  onNavigate: () => void;
}) {
  const pathname = usePathname();
  const active = isNavActivePath(pathname, href);

  return (
    <Link
      href={href}
      onClick={onNavigate}
      className={cn(
        "block rounded-lg px-3 py-2.5 text-sm transition-colors",
        active
          ? "bg-muted font-medium text-foreground"
          : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
      )}
    >
      {children}
    </Link>
  );
}

export function HeaderAuthenticatedNav({
  userEmail,
  isAdmin,
  pendingAccessCount,
}: {
  userEmail: string | null;
  isAdmin: boolean;
  pendingAccessCount: number;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (open) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [open]);

  useEffect(() => {
    if (!burgerNavDebug) return;
    console.info("[nav-mobile] open state:", open);
  }, [open]);

  useEffect(() => {
    if (!burgerNavDebug || !open) return;
    console.info("[nav-mobile] mounted portal menu (expect #mobile-nav in document)");
  }, [open]);

  const close = () => setOpen(false);

  const onBurgerActivate = () => {
    if (burgerNavDebug) {
      console.info("[nav-mobile] burger activate; current open:", open);
      alert("burger clicked");
    }
    setOpen((value) => !value);
  };

  const mobileMenu = open ? (
      <>
        <button
          type="button"
          className="fixed inset-0 z-[110] bg-background/60 backdrop-blur-sm md:hidden"
          aria-label="Fechar menu"
          onClick={close}
        />
        <div
          id="mobile-nav"
          role="dialog"
          aria-modal="true"
          aria-label="Navegação"
          className="fixed inset-y-0 right-0 z-[111] flex w-[min(100vw,17.5rem)] flex-col border-l border-border/80 bg-card shadow-xl md:hidden"
        >
          <div className="flex items-center justify-between border-b border-border/80 px-4 py-3">
            <span className="text-sm font-semibold tracking-tight">{pt.nav.brand}</span>
            <Button type="button" variant="ghost" size="icon" aria-label="Fechar" onClick={close}>
              <CloseIcon className="size-5" />
            </Button>
          </div>
          <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto p-3">
            <MobileSheetLink href="/dashboard" onNavigate={close}>
              {pt.nav.dashboard}
            </MobileSheetLink>
            <MobileSheetLink href="/calendar" onNavigate={close}>
              {pt.nav.calendar}
            </MobileSheetLink>
            <MobileSheetLink href="/rooms" onNavigate={close}>
              {pt.nav.rooms}
            </MobileSheetLink>
            <MobileSheetLink href="/bookings" onNavigate={close}>
              {pt.nav.myBookings}
            </MobileSheetLink>
            <MobileSheetLink href="/rules" onNavigate={close}>
              {pt.nav.rules}
            </MobileSheetLink>
            {isAdmin ? (
              <>
                <MobileSheetLink href="/admin" onNavigate={close}>
                  {pt.nav.admin}
                </MobileSheetLink>
                <MobileSheetLink href="/admin/access" onNavigate={close}>
                  <span className="inline-flex items-center gap-2">
                    {pt.nav.access}
                    {pendingAccessCount > 0 ? (
                      <span className="rounded-full bg-destructive/90 px-1.5 py-px text-[10px] font-medium text-destructive-foreground">
                        {pendingAccessCount > 99 ? "99+" : pendingAccessCount}
                      </span>
                    ) : null}
                  </span>
                </MobileSheetLink>
                <MobileSheetLink href="/admin/rooms" onNavigate={close}>
                  {pt.nav.roomsAdmin}
                </MobileSheetLink>
              </>
            ) : null}
          </nav>
          <div className="border-t border-border/80 p-4">
            {userEmail ? (
              <p className="mb-3 truncate text-xs text-muted-foreground" title={userEmail}>
                {userEmail}
              </p>
            ) : null}
            <form action={signOut}>
              <Button type="submit" variant="outline" size="sm" className="w-full">
                {pt.nav.signOut}
              </Button>
            </form>
          </div>
        </div>
      </>
    ) : null;

  const portalTarget = typeof document !== "undefined" ? document.body : null;

  return (
    <div className="relative z-20 flex min-w-0 flex-1 items-center justify-end gap-2 md:gap-4">
      {/*
        Single flex row so the mobile trigger is not a separate root flex item next to a
        hidden desktop block (avoids odd stacking / hit-testing on small screens).
      */}
      <div className="relative z-10 hidden min-w-0 flex-1 items-center justify-end gap-2 md:flex md:gap-4">
        <nav className="flex flex-wrap items-center justify-end gap-x-5 gap-y-2 lg:gap-x-6">
          <HeaderNavLink href="/dashboard">{pt.nav.dashboard}</HeaderNavLink>
          <HeaderNavLink href="/calendar">{pt.nav.calendar}</HeaderNavLink>
          <HeaderNavLink href="/rooms">{pt.nav.rooms}</HeaderNavLink>
          <HeaderNavLink href="/bookings">{pt.nav.myBookings}</HeaderNavLink>
          <HeaderNavLink href="/rules">{pt.nav.rules}</HeaderNavLink>
          {isAdmin ? (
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

        <div className="flex items-center gap-2 border-l border-border/80 pl-4">
          {userEmail ? (
            <span
              className="hidden max-w-[200px] truncate text-xs text-muted-foreground lg:inline"
              title={userEmail}
            >
              {userEmail}
            </span>
          ) : null}
          <form action={signOut}>
            <Button type="submit" variant="ghost" size="sm" className="text-muted-foreground">
              {pt.nav.signOut}
            </Button>
          </form>
        </div>
      </div>

      <div
        className={cn(
          "flex shrink-0 md:hidden",
          burgerNavDebug
            ? "fixed right-[max(0.5rem,env(safe-area-inset-right))] top-[max(0.5rem,env(safe-area-inset-top))] z-[2147483647]"
            : "relative z-50",
        )}
      >
        {/*
          Native control (not shared Button): ghost buttons use `active:translate-y-px`, which
          can interfere with touch hit-testing on some mobile WebKit builds when combined with
          sticky/backdrop parents.
        */}
        <button
          type="button"
          className={cn(
            "inline-flex size-11 shrink-0 items-center justify-center rounded-lg border border-transparent bg-transparent text-foreground outline-none transition-colors",
            "pointer-events-auto touch-manipulation [-webkit-tap-highlight-color:transparent]",
            "hover:bg-muted/80 active:bg-muted",
            "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
            burgerNavDebug && "border-2 border-red-600 bg-yellow-300 text-black",
          )}
          aria-expanded={open}
          aria-controls={open ? "mobile-nav" : undefined}
          aria-label="Menu"
          onPointerDown={() => burgerNavDebug && console.info("[nav-mobile] pointerdown on burger")}
          onClick={onBurgerActivate}
        >
          <MenuIcon className="pointer-events-none size-5 shrink-0" />
        </button>
        {mobileMenu && portalTarget ? createPortal(mobileMenu, portalTarget) : null}
      </div>
    </div>
  );
}
