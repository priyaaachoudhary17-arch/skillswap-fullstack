import { describe, expect, it } from "vitest";
import { calculateRefund, canComplete, intervalsOverlap } from "../../src/server/domain/rules";

describe("SkillSwap deterministic business rules", () => {
  const now = new Date("2026-12-14T12:00:00.000Z");

  it("refunds in full at and above the exact two-hour boundary", () => {
    for (const credits of [1, 2, 3, 4, 5]) {
      expect(calculateRefund(credits, new Date("2026-12-14T14:00:00.000Z"), now)).toBe(credits);
      expect(calculateRefund(credits, new Date("2026-12-14T15:00:00.000Z"), now)).toBe(credits);
    }
  });

  it("refunds half rounded down below two hours for every allowed cost", () => {
    const expected = new Map([[1, 0], [2, 1], [3, 1], [4, 2], [5, 2]]);
    for (const [credits, refund] of expected) {
      expect(calculateRefund(credits, new Date("2026-12-14T13:59:59.000Z"), now)).toBe(refund);
    }
  });

  it("rejects impossible credit costs", () => {
    expect(() => calculateRefund(0, new Date("2026-12-14T13:00:00.000Z"), now)).toThrow("INVALID_CREDIT_COST");
    expect(() => calculateRefund(6, new Date("2026-12-14T13:00:00.000Z"), now)).toThrow("INVALID_CREDIT_COST");
  });

  it("allows adjacent sessions but blocks intersecting intervals", () => {
    expect(intervalsOverlap(new Date("2026-12-14T10:00:00Z"), new Date("2026-12-14T11:00:00Z"), new Date("2026-12-14T11:00:00Z"), new Date("2026-12-14T12:00:00Z"))).toBe(false);
    expect(intervalsOverlap(new Date("2026-12-14T10:00:00Z"), new Date("2026-12-14T11:30:00Z"), new Date("2026-12-14T11:00:00Z"), new Date("2026-12-14T12:00:00Z"))).toBe(true);
    expect(intervalsOverlap(new Date("2026-12-14T11:00:00Z"), new Date("2026-12-14T12:00:00Z"), new Date("2026-12-14T10:00:00Z"), new Date("2026-12-14T11:30:00Z"))).toBe(true);
  });

  it("completes only Booked sessions at or after their start time", () => {
    expect(canComplete("BOOKED", new Date("2026-12-14T12:00:00Z"), now)).toBe(true);
    expect(canComplete("BOOKED", new Date("2026-12-14T12:01:00Z"), now)).toBe(false);
    expect(canComplete("CANCELLED", new Date("2026-12-14T11:00:00Z"), now)).toBe(false);
    expect(canComplete("COMPLETED", new Date("2026-12-14T11:00:00Z"), now)).toBe(false);
  });
});
