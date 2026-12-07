import { describe, expect, it } from "vitest";
import { createContext } from "./scope";
import { fixture } from "./fixture";
import { computeMetrics } from "./metrics";
import { beforeAfter, nextMonth } from "./beforeAfter";

describe("nextMonth", () => {
  it("rolls over the year", () => {
    expect(nextMonth("2026-12")).toBe("2027-01");
    expect(nextMonth("2026-09")).toBe("2026-10");
  });
});

describe("beforeAfter", () => {
  const ctx = createContext(fixture);

  it("is awaiting results when the following month is not in the data", () => {
    const r = beforeAfter(ctx, "2026-11", null);
    expect(r.after).toBeNull();
    expect(r.after_month).toBe("2026-12");
  });

  it("compares the decision month with the following month for the chosen scope", () => {
    const r = beforeAfter(ctx, "2026-10", "C1");
    expect(r.before).toEqual(computeMetrics(ctx, { kind: "campaign", campaignId: "C1" }, "2026-10"));
    expect(r.after).toEqual(computeMetrics(ctx, { kind: "campaign", campaignId: "C1" }, "2026-11"));
  });
});
