import { z } from "zod";
import { nightsBetween } from "@/lib/booking/overlap";

export const bookingSchema = z
  .object({
    roomId: z.string().uuid("Room ID must be a valid UUID."),
    startDate: z.iso.date(),
    endDate: z.iso.date(),
    notes: z.string().trim().max(1000).optional(),
    guestCount: z
      .union([z.coerce.number().int().positive().max(20), z.literal(""), z.undefined()])
      .transform((value) => (value === "" || value === undefined ? null : value)),
  })
  .refine((value) => value.endDate > value.startDate, {
    path: ["endDate"],
    message: "Checkout date must be after check-in date.",
  });

export type BookingInput = z.infer<typeof bookingSchema>;

export function validateRuleConstraints(input: {
  startDate: string;
  endDate: string;
  minNights: number;
  maxNights: number | null;
}) {
  const nights = nightsBetween(input.startDate, input.endDate);

  if (nights < input.minNights) {
    return `This room requires at least ${input.minNights} night(s).`;
  }

  if (input.maxNights !== null && nights > input.maxNights) {
    return `This room allows a maximum of ${input.maxNights} night(s).`;
  }

  return null;
}

export function violatesTurnoverDays(input: {
  startDate: string;
  endDate: string;
  turnoverDays: number;
  existingBookings: Array<{ start_date: string; end_date: string }>;
}) {
  if (input.turnoverDays <= 0) {
    return false;
  }

  const start = new Date(input.startDate);
  const end = new Date(input.endDate);
  const gapMs = input.turnoverDays * 24 * 60 * 60 * 1000;

  return input.existingBookings.some((booking) => {
    const existingStart = new Date(booking.start_date);
    const existingEnd = new Date(booking.end_date);

    const enoughGapBefore = end.getTime() <= existingStart.getTime() - gapMs;
    const enoughGapAfter = start.getTime() >= existingEnd.getTime() + gapMs;
    return !enoughGapBefore && !enoughGapAfter;
  });
}
