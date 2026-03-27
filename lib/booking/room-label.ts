/** PostgREST may return a many-to-one FK as an object or a single-element array depending on client/version. */
export function roomNameFromJoin(
  rooms: { name?: string | null } | { name?: string | null }[] | null | undefined,
): string | null {
  if (!rooms) return null;
  if (Array.isArray(rooms)) return rooms[0]?.name ?? null;
  return rooms.name ?? null;
}
