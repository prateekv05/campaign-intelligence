import { describe, expect, it } from "vitest";
import { simulate, simulateRange, type Baseline } from "./simulator";

const base = (o: Partial<Baseline> = {}): Baseline => ({ spend: 1000, leads: 100, qualified: 40, appointments: 20, shown: 10, sales: 5, ...o });

describe("simulate", () => {
  it("scales leads by (new/old spend) ^ e and holds downstream rates constant", () => {
    const p = simulate([{ id: "a", base: base(), newSpend: 2000 }], 0.5);
    const k = Math.SQRT2;
    expect(p.rows[0]!.projected!.leads).toBeCloseTo(100 * k);
    expect(p.rows[0]!.projected!.sales).toBeCloseTo(5 * k);
    expect(p.total.projected!.cost_per_sale).toBeCloseTo(2000 / (5 * k));
    expect(p.total.baseline.cost_per_sale).toBe(200);
  });

  it("returns the baseline when spend is unchanged", () => {
    const p = simulate([{ id: "a", base: base(), newSpend: 1000 }], 0.7);
    expect(p.total.projected).toEqual(p.total.baseline);
  });

  it("projects nothing at zero spend, with cost per sale not available", () => {
    const p = simulate([{ id: "a", base: base(), newSpend: 0 }], 0.7);
    expect(p.total.projected!.leads).toBe(0);
    expect(p.total.projected!.cost_per_sale).toBeNull();
  });

  it("is not available when spend is added where there was none, including in the total", () => {
    const p = simulate([
      { id: "a", base: base(), newSpend: 1000 },
      { id: "b", base: base({ spend: 0, leads: 0, qualified: 0, appointments: 0, shown: 0, sales: 0 }), newSpend: 500 },
    ], 0.7);
    expect(p.rows[1]!.projected).toBeNull();
    expect(p.total.projected).toBeNull();
  });

  it("keeps a campaign with no spend before or after unchanged", () => {
    const p = simulate([{ id: "a", base: base({ spend: 0 }), newSpend: 0 }], 0.7);
    expect(p.rows[0]!.projected!.leads).toBe(100);
  });
});

describe("simulateRange", () => {
  it("orders e = 0.4 and e = 1.0 results into low and high, for increases and cuts", () => {
    for (const newSpend of [2000, 500]) {
      const r = simulateRange([{ id: "a", base: base(), newSpend }]);
      const at = (e: number) => simulate([{ id: "a", base: base(), newSpend }], e).total.projected!.sales;
      expect(r.sales).toEqual([Math.min(at(0.4), at(1)), Math.max(at(0.4), at(1))]);
    }
  });
});
