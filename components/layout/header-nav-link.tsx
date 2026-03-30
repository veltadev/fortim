"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isNavActivePath } from "@/lib/navigation-active";
import { cn } from "@/lib/utils";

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
  const active = isNavActivePath(pathname, href);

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
