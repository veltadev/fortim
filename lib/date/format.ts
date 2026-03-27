import { format, parseISO } from "date-fns";

export function formatDate(date: string | Date, dateFormat = "MMM d, yyyy") {
  const value = typeof date === "string" ? parseISO(date) : date;
  return format(value, dateFormat);
}

/** `YYYY-MM-DD` for comparisons (e.g. booking rows from Supabase). */
export function toIsoDateOnly(value: string | Date): string {
  if (typeof value === "string") {
    return value.slice(0, 10);
  }
  return format(value, "yyyy-MM-dd");
}
