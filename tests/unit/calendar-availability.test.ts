import { describe, expect, it } from "vitest";
import { getDateBlockReason, type CalendarBlock } from "@/lib/booking/calendar";
import { pt } from "@/lib/i18n/pt";

describe("getDateBlockReason (availability)", () => {
  it("returns booked reason when a day overlaps a booking", () => {
    const blocks: CalendarBlock[] = [
      {
        start_date: "2026-06-10",
        end_date: "2026-06-15",
        type: "booking",
        label: "João",
      },
    ];

    expect(getDateBlockReason("2026-06-12", blocks)).toBe(pt.calendarBlockReason.booked("João"));
  });

  it("returns null on back-to-back boundary (end_date is exclusive)", () => {
    const blocks: CalendarBlock[] = [
      {
        start_date: "2026-06-10",
        end_date: "2026-06-15",
        type: "booking",
        label: "João",
      },
    ];

    // end_date == day => no overlap for that specific day
    expect(getDateBlockReason("2026-06-15", blocks)).toBeNull();
  });

  it("returns blackout reason when a day overlaps a blackout", () => {
    const blocks: CalendarBlock[] = [
      {
        start_date: "2026-06-01",
        end_date: "2026-06-03",
        type: "blackout",
        label: "Manutenção",
      },
    ];

    expect(getDateBlockReason("2026-06-02", blocks)).toBe(pt.calendarBlockReason.blackout("Manutenção"));
  });
});

