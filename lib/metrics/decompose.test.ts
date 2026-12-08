import { describe, expect, it } from "vitest";
import { decompose } from "./decompose";
import { safeDiv, type Metrics } from "./metrics";

function m(c: { spend: number; leads: number; qualified: number; appointments: number; shown: number; sales: number }): Metrics {
  return {
    ...c,
    unknown_status: 0,
    cost_per_lead: safeDiv(c.spend, c.leads),
    cost_per_qualified_lead: safeDiv(c.spend, c.qualified),
    cost_per_sale: safeDiv(c.spend, c.sales),
    qualification_rate: safeDiv(c.qualified, c.leads),
    appointment_rate: safeDiv(c.appointments, c.qualified),
    show_rate: safeDiv(c.shown, c.appointments),
    close_rate: safeDiv(c.sales, c.shown),
    attributed_gross_profit: 0,
    gross_profit_per_sale: null,
    gross_profit_per_ad_dollar: null,
  };
}

// Cost per sale 100 -> 200. Factors old: 10, 2, 2, 1.25, 2. New: 12, 2.5, 1.6, 1.6667, 2.5.
const OLD = m({ spend: 1000, leads: 100, qualified: 50, appointments: 25, shown: 20, sales: 10 });
const NEW = m({ spend: 1200, leads: 100, qualified: 40, appointments: 25, shown: 15, sales: 6 });

describe("decompose", () => {
  const d = decompose(OLD, NEW);

  it("reports the cost per sale change", () => {
    expect(d.cost_per_sale_old).toBe(100);
    expect(d.cost_per_sale_new).toBe(200);
    expect(d.cost_per_sale_change_pct).toBeCloseTo(1);
  });
  it("factors multiply back to cost per sale", () => {
    const product = (pick: "old" | "new") => d.factors.reduce((p, f) => p * (f[pick] as number), 1);
    expect(product("old")).toBeCloseTo(100);
    expect(product("new")).toBeCloseTo(200);
  });
  it("shares sum to 1", () => {
    expect(d.shares_available).toBe(true);
    expect(d.factors.reduce((s, f) => s + (f.share as number), 0)).toBeCloseTo(1, 10);
  });
  it("matches a hand calculation: spend per lead 10 -> 12 is ln(1.2)/ln(2)", () => {
    expect(d.factors[0]?.share).toBeCloseTo(Math.log(1.2) / Math.log(2), 10);
  });
  it("gives a negative share to a factor that moved the other way", () => {
    // qualified per appointment fell 2 -> 1.6, which lowers cost per sale
    expect(d.factors[2]?.share).toBeLessThan(0);
  });
  it("shares still sum to 1 when cost per sale falls", () => {
    const down = decompose(NEW, OLD);
    expect(down.factors.reduce((s, f) => s + (f.share as number), 0)).toBeCloseTo(1, 10);
  });
});

describe("decompose: withheld shares", () => {
  it("under a 2% change, shows factor values without shares", () => {
    const nearly = m({ spend: 1010, leads: 100, qualified: 50, appointments: 25, shown: 20, sales: 10 }); // +1%
    const d = decompose(OLD, nearly);
    expect(d.shares_available).toBe(false);
    expect(d.reason).toBe("small_change");
    expect(d.factors.every((f) => f.share === null && f.new !== null)).toBe(true);
  });
  it("exactly 2% still gets shares", () => {
    const edge = m({ spend: 1020, leads: 100, qualified: 50, appointments: 25, shown: 20, sales: 10 });
    expect(decompose(OLD, edge).shares_available).toBe(true);
  });
  it("a zero term (no sales) shows what exists and withholds shares", () => {
    const noSales = m({ spend: 1200, leads: 100, qualified: 40, appointments: 25, shown: 15, sales: 0 });
    const d = decompose(OLD, noSales);
    expect(d.shares_available).toBe(false);
    expect(d.reason).toBe("zero_term");
    expect(d.cost_per_sale_new).toBeNull();
    expect(d.factors[4]?.new).toBeNull();
    expect(d.factors[0]?.new).toBe(12);
  });
  it("zero spend is a zero term, not a crash", () => {
    const free = m({ spend: 0, leads: 100, qualified: 40, appointments: 25, shown: 15, sales: 6 });
    expect(decompose(OLD, free).reason).toBe("zero_term");
  });
  it("an empty period is a zero term", () => {
    const empty = m({ spend: 0, leads: 0, qualified: 0, appointments: 0, shown: 0, sales: 0 });
    expect(decompose(empty, NEW).shares_available).toBe(false);
  });
});
