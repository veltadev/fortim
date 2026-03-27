import { describe, expect, it } from "vitest";
import { hasDateOverlap } from "@/lib/booking/overlap";

describe("hasDateOverlap", () => {
  it("returns true for overlapping ranges", () => {
    expect(
      hasDateOverlap(
        { startDate: "2026-06-10", endDate: "2026-06-15" },
        { startDate: "2026-06-14", endDate: "2026-06-20" },
      ),
    ).toBe(true);
  });

  it("returns false for back-to-back ranges", () => {
    expect(
      hasDateOverlap(
        { startDate: "2026-06-10", endDate: "2026-06-15" },
        { startDate: "2026-06-15", endDate: "2026-06-20" },
      ),
    ).toBe(false);
  });
});
