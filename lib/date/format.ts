import { format, parseISO } from "date-fns";

export function formatDate(date: string | Date, dateFormat = "MMM d, yyyy") {
  const value = typeof date === "string" ? parseISO(date) : date;
  return format(value, dateFormat);
}
