"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

function isNavActive(pathname: string, href: string): boolean {
  if (pathname === href) {
    return true;
  }
  if (href === "/bookings" && pathname.startsWith("/bookings")) {
    return true;
  }
  if (href === "/admin/access" && pathname.startsWith("/admin/access")) {
    return true;
  }
  if (href === "/admin/rooms" && pathname.startsWith("/admin/rooms")) {
    return true;
  }
  return false;
}

export function HeaderNavLink({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  const pathname = usePathname();
  const active = isNavActive(pathname, href);

  return (
    <Link
      href={href}
      className={cn(
        "text-sm transition-colors",
        active
          ? "font-medium text-foreground underline decoration-foreground/80 underline-offset-4"
          : "text-muted-foreground hover:text-foreground",
        className,
      )}
    >
      {children}
    </Link>
  );
}
