import { describe, expect, it } from "vitest";
import { funnelMove } from "./funnel";
import { safeDiv, type Metrics } from "./metrics";

interface Counts { leads: number; qualified: number; appointments: number; shown: number; sales: number }

function m(c: Counts): Metrics {
  return {
    ...c, spend: 0, unknown_status: 0, attributed_gross_profit: 0,
    cost_per_lead: null, cost_per_qualified_lead: null, cost_per_sale: null,
    gross_profit_per_sale: null, gross_profit_per_ad_dollar: null,
    qualification_rate: safeDiv(c.qualified, c.leads),
    appointment_rate: safeDiv(c.appointments, c.qualified),
    show_rate: safeDiv(c.shown, c.appointments),
    close_rate: safeDiv(c.sales, c.shown),
  };
}

const BASE = { leads: 100, qualified: 50, appointments: 40, shown: 20, sales: 10 }; // 50%, 80%, 50%, 50%
const keys = (r: ReturnType<typeof funnelMove>) => r.steps.map((s) => s.key);

describe("funnelMove", () => {
  it("names the largest relative fall, not the largest fall in points", () => {
    // qualification 50% -> 40% is -10 points (-20%); close 50% -> 31.25% is -37.5%
    const r = funnelMove(m(BASE), m({ leads: 100, qualified: 40, appointments: 32, shown: 16, sales: 5 }));
    expect(r.status).toBe("fell");
    expect(keys(r)).toEqual(["close_rate"]);
    expect(r.steps[0]).toMatchObject({ old: 0.5, new: 5 / 16, group: "follow-up and showroom", small_sample: true }); // 5 sales
    expect(r.steps[0]?.change).toBeCloseTo(-0.375);
  });
  it("labels qualification as lead quality", () => {
    const r = funnelMove(m(BASE), m({ leads: 100, qualified: 30, appointments: 24, shown: 12, sales: 6 }));
    expect(r.steps).toMatchObject([{ key: "qualification_rate", group: "lead quality", small_sample: false }]);
  });
  it("tie: names every step with the same fall, in funnel order", () => {
    // qualification 50% -> 40% and show 50% -> 40% are both -20%; the other steps hold
    const r = funnelMove(m(BASE), m({ leads: 125, qualified: 50, appointments: 40, shown: 16, sales: 8 }));
    expect(keys(r)).toEqual(["qualification_rate", "show_rate"]);
  });
  it("skips a step with under 10 in the denominator of either month", () => {
    // close rate collapses, but only 9 shown this month
    const r = funnelMove(m(BASE), m({ leads: 100, qualified: 45, appointments: 36, shown: 9, sales: 0 }));
    expect(keys(r)).toEqual(["show_rate"]);
    expect(r.skipped).toEqual(["close rate"]);
  });
  it("all steps too small: not enough data", () => {
    const tiny = m({ leads: 9, qualified: 8, appointments: 7, shown: 6, sales: 1 });
    const r = funnelMove(tiny, tiny);
    expect(r).toMatchObject({ status: "not_enough_data", steps: [] });
    expect(r.skipped).toHaveLength(4);
  });
  it("every rate rose: no step fell", () => {
    const r = funnelMove(m(BASE), m({ leads: 100, qualified: 60, appointments: 54, shown: 30, sales: 18 }));
    expect(r).toMatchObject({ status: "no_fall", steps: [], skipped: [] });
  });
  it("handles a rate above 100% (activity ratios, not a cohort)", () => {
    const r = funnelMove(m({ ...BASE, appointments: 75 }), m({ ...BASE, appointments: 60 }));
    expect(r.steps[0]).toMatchObject({ key: "appointment_rate", old: 1.5, new: 1.2 });
  });
});
