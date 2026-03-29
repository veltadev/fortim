import { describe, expect, it } from "vitest";
import {
  bookingSchema,
  validateRuleConstraints,
  violatesTurnoverDays,
} from "@/lib/validations/booking";

describe("bookingSchema", () => {
  it("rejects checkout before checkin", () => {
    const result = bookingSchema.safeParse({
      propertyId: "11111111-1111-1111-1111-111111111111",
      roomId: "22222222-2222-2222-2222-222222222221",
      startDate: "2026-07-10",
      endDate: "2026-07-09",
      guestCount: 2,
      notes: "",
    });

    expect(result.success).toBe(false);
  });
});

describe("validateRuleConstraints", () => {
  it("enforces min and max nights", () => {
    const minError = validateRuleConstraints({
      startDate: "2026-07-10",
      endDate: "2026-07-11",
      minNights: 2,
      maxNights: 10,
    });
    expect(minError).toContain("pelo menos 2");

    const maxError = validateRuleConstraints({
      startDate: "2026-07-10",
      endDate: "2026-07-25",
      minNights: 1,
      maxNights: 7,
    });
    expect(maxError).toContain("no máximo 7");
  });
});

describe("violatesTurnoverDays", () => {
  it("blocks bookings too close to existing stays", () => {
    const violated = violatesTurnoverDays({
      startDate: "2026-07-11",
      endDate: "2026-07-13",
      turnoverDays: 1,
      existingBookings: [{ start_date: "2026-07-08", end_date: "2026-07-11" }],
    });

    expect(violated).toBe(true);
  });
});
