import { describe, expect, it } from "vitest";
import type { Decomposition } from "./decompose";
import { waterfall } from "./waterfall";

const base: Decomposition = {
  cost_per_sale_old: 400,
  cost_per_sale_new: 500,
  cost_per_sale_change_pct: 0.25,
  factors: [
    { key: "a", label: "A", old: 1, new: 2, share: 1.2 },
    { key: "b", label: "B", old: 2, new: 1, share: -0.2 },
  ],
  shares_available: true,
  reason: null,
};

describe("waterfall", () => {
  it("walks from old to new cost per sale, one step per factor", () => {
    expect(waterfall(base)).toEqual([
      { key: "old", from: 0, to: 400, change: null },
      { key: "a", from: 400, to: 520, change: 120 },
      { key: "b", from: 520, to: 500, change: -20 },
      { key: "new", from: 0, to: 500, change: null },
    ]);
  });

  it("returns nothing when shares are withheld", () => {
    expect(waterfall({ ...base, shares_available: false, reason: "small_change" })).toEqual([]);
  });
});
