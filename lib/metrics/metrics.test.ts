import { describe, expect, it } from "vitest";
import { computeMetrics, createContext, unattributedInMonth } from "./index";
import { fixture } from "./fixture";

const ctx = createContext(fixture);
const NOV = "2026-11";

describe("computeMetrics: one campaign", () => {
  const m = computeMetrics(ctx, { kind: "campaign", campaignId: "C1" }, NOV);

  it("counts by each record's own date, within the campaign", () => {
    expect(m).toMatchObject({ spend: 150, leads: 3, qualified: 1, appointments: 2, shown: 2, sales: 2 });
  });
  it("derives costs and rates", () => {
    expect(m.cost_per_lead).toBeCloseTo(50);
    expect(m.cost_per_qualified_lead).toBe(150);
    expect(m.cost_per_sale).toBe(75);
    expect(m.qualification_rate).toBeCloseTo(1 / 3);
    expect(m.appointment_rate).toBe(2); // appointments / qualified can exceed 1: appointments are counted by their own date
    expect(m.show_rate).toBe(1);
    expect(m.close_rate).toBe(1);
  });
  it("does not count a blank status as qualified or unqualified", () => {
    // L3 has blank status: 3 leads but only L1 qualified, and L2 is the only recorded unqualified
    expect(m.leads).toBe(3);
    expect(m.qualified).toBe(1);
    expect(m.unknown_status).toBe(1);
  });
});

describe("computeMetrics: channel and all", () => {
  it("channel sums its campaigns", () => {
    const m = computeMetrics(ctx, { kind: "channel", channel: "Meta" }, NOV);
    expect(m).toMatchObject({ spend: 200, leads: 1, qualified: 1, appointments: 1, shown: 0, sales: 0 });
  });
  it("all excludes unattributed leads, their appointments and sales, and unlinked sales", () => {
    const m = computeMetrics(ctx, { kind: "all" }, NOV);
    expect(m).toMatchObject({ spend: 350, leads: 4, qualified: 2, appointments: 3, shown: 2, sales: 2 });
  });
  it("all equals the sum of channels", () => {
    const all = computeMetrics(ctx, { kind: "all" }, NOV);
    const parts = ["Google", "Meta"].map((channel) => computeMetrics(ctx, { kind: "channel", channel }, NOV));
    for (const k of ["spend", "leads", "qualified", "appointments", "shown", "sales"] as const) {
      expect(parts.reduce((s, p) => s + p[k], 0)).toBeCloseTo(all[k]);
    }
  });
});

describe("zero denominators are not available, never 0", () => {
  it("no sales: cost_per_sale and close_rate are null, show_rate is a real 0", () => {
    const m = computeMetrics(ctx, { kind: "channel", channel: "Meta" }, NOV);
    expect(m.cost_per_sale).toBeNull();
    expect(m.close_rate).toBeNull(); // 0 sales / 0 shown
    expect(m.show_rate).toBe(0); // 0 shown / 1 appointment is a true zero
  });
  it("a campaign with no records at all is all counts 0 and all ratios null", () => {
    const m = computeMetrics(ctx, { kind: "campaign", campaignId: "C3" }, NOV);
    expect(m).toMatchObject({ spend: 0, leads: 0, qualified: 0, appointments: 0, shown: 0, sales: 0 });
    for (const k of ["cost_per_lead", "cost_per_qualified_lead", "cost_per_sale", "qualification_rate", "appointment_rate", "show_rate", "close_rate"] as const) {
      expect(m[k]).toBeNull();
    }
  });
  it("a month with no data is all null ratios", () => {
    expect(computeMetrics(ctx, { kind: "all" }, "2026-01").cost_per_lead).toBeNull();
  });
});

describe("unattributedInMonth", () => {
  it("counts leads with no campaign, blank statuses among attributed leads, and unmatched sales", () => {
    expect(unattributedInMonth(ctx, NOV)).toEqual({ leads: 1, leads_status_blank: 1, sales: 2, gross_profit: 1700 });
  });
});

describe("gross profit", () => {
  it("sums attributed sales by sale_date and leaves out walk-ins and unattributed leads", () => {
    const m = computeMetrics(ctx, { kind: "all" }, NOV); // S1 + S2; not S3 (walk-in), S4 (no campaign), S5 (December)
    expect(m.attributed_gross_profit).toBe(2000);
    expect(m.gross_profit_per_sale).toBe(1000);
    expect(m.gross_profit_per_ad_dollar).toBeCloseTo(2000 / 350);
  });
  it("zero spend: gross profit is shown but per ad dollar is not available", () => {
    const m = computeMetrics(ctx, { kind: "campaign", campaignId: "C2" }, "2026-12"); // S5, no December spend
    expect(m).toMatchObject({ spend: 0, attributed_gross_profit: 1000, gross_profit_per_sale: 1000, gross_profit_per_ad_dollar: null });
  });
  it("spend but no sales: a true 0 total and per ad dollar, per sale not available", () => {
    const m = computeMetrics(ctx, { kind: "channel", channel: "Meta" }, NOV);
    expect(m).toMatchObject({ attributed_gross_profit: 0, gross_profit_per_sale: null, gross_profit_per_ad_dollar: 0 });
  });
});
