/** Same rules as header nav: active state for App Router paths. */
export function isNavActivePath(pathname: string, href: string): boolean {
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
