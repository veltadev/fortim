export type DateRange = {
  startDate: string;
  endDate: string;
};

export function hasDateOverlap(candidate: DateRange, existing: DateRange) {
  return (
    candidate.startDate < existing.endDate &&
    candidate.endDate > existing.startDate
  );
}

export function nightsBetween(startDate: string, endDate: string) {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const ms = end.getTime() - start.getTime();
  return Math.floor(ms / (1000 * 60 * 60 * 24));
}
