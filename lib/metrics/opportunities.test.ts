import { describe, expect, it } from "vitest";
import type { Dataset, Lead } from "@/lib/data/types";
import { createContext } from "./scope";
import { periodReport } from "./report";
import { modelMonths } from "./models";
import { detectOpportunities, topOpportunities } from "./opportunities";

interface Spec { spend: number; leads: number; qualified: number; blank?: number; model?: string }

// Records for one campaign-month built from counts, so every expected number is easy to check by hand.
function add(d: Dataset, month: string, campaign: string, s: Spec): void {
  d.adSpend.push({ date: `${month}-05`, campaign_id: campaign, spend: s.spend });
  for (let i = 0; i < s.leads; i++) {
    const status: Lead["status"] = i < s.qualified ? "qualified" : i < s.qualified + (s.blank ?? 0) ? null : "unqualified";
    d.leads.push({ lead_id: `${month}-${campaign}-${i}`, created_date: `${month}-10`, campaign_id: campaign, model_interest: s.model ?? "Sedan", status });
  }
}

function empty(): Dataset {
  return {
    campaigns: [
      { campaign_id: "C1", campaign_name: "Steady", channel: "Search" },
      { campaign_id: "C2", campaign_name: "Weak", channel: "Social" },
      { campaign_id: "C3", campaign_name: "Tiny", channel: "Social" },
    ],
    adSpend: [], sessions: [], leads: [], appointments: [], sales: [], inventory: [],
  };
}

function run(d: Dataset) {
  const ctx = createContext(d);
  return detectOpportunities(
    periodReport(ctx, "2026-10"), periodReport(ctx, "2026-11"),
    modelMonths(ctx, "2026-10"), modelMonths(ctx, "2026-11"), "2026-11", "2026-10",
  );
}

describe("modelMonths", () => {
  it("splits each campaign's spend by the share of its leads per model, and counts every sale", () => {
    const d = empty();
    add(d, "2026-11", "C1", { spend: 1000, leads: 4, qualified: 2, model: "SUV" });
    add(d, "2026-11", "C1", { spend: 0, leads: 1, qualified: 0, model: "Sedan" }); // C1: 4 SUV + 1 Sedan leads, $1,000
    d.leads.push({ lead_id: "U", created_date: "2026-11-01", campaign_id: null, model_interest: "SUV", status: null }); // unattributed: not counted
    d.sales.push({ sale_id: "S1", sale_date: "2026-11-20", lead_id: null, model: "SUV", gross_profit: 1 });
    d.inventory.push({ month: "2026-11", model: "SUV", units_available: 7 });
    const rows = modelMonths(createContext(d), "2026-11");
    const suv = rows.find((r) => r.model === "SUV");
    const sedan = rows.find((r) => r.model === "Sedan");
    expect(suv).toEqual({ model: "SUV", units_available: 7, leads_interest: 4, units_sold: 1, spend_estimate: 800 });
    expect(sedan).toEqual({ model: "Sedan", units_available: null, leads_interest: 1, units_sold: 0, spend_estimate: 200 });
  });
});

describe("detectOpportunities", () => {
  it("rule 1 fires when cost per qualified lead rises more than 25%, not at exactly 25%", () => {
    const d = empty();
    add(d, "2026-10", "C1", { spend: 1000, leads: 40, qualified: 20 }); // $50
    add(d, "2026-11", "C1", { spend: 1500, leads: 40, qualified: 20 }); // $75: +50%
    add(d, "2026-10", "C2", { spend: 1000, leads: 40, qualified: 20 }); // $50
    add(d, "2026-11", "C2", { spend: 1250, leads: 40, qualified: 20 }); // $62.50: exactly +25%
    const rule1 = run(d).filter((o) => o.rule === "cpql_rise");
    expect(rule1.map((o) => o.subject_id)).toEqual(["C1"]);
    expect(rule1[0]?.numbers.find((n) => n.label === "Change")?.value).toBeCloseTo(0.5);
    expect(rule1[0]?.small_sample).toBe(false);
  });

  it("rule 1 does not fire when there were no qualified leads last month (not available, not infinite)", () => {
    const d = empty();
    add(d, "2026-10", "C1", { spend: 1000, leads: 10, qualified: 0 });
    add(d, "2026-11", "C1", { spend: 1000, leads: 10, qualified: 5 });
    expect(run(d).filter((o) => o.rule === "cpql_rise")).toEqual([]);
  });

  it("rule 2 needs both a 10% lead share and a qualification rate under 70% of the account rate", () => {
    const d = empty();
    add(d, "2026-11", "C1", { spend: 1000, leads: 60, qualified: 40 });
    add(d, "2026-11", "C2", { spend: 800, leads: 30, qualified: 6, blank: 4 }); // 20% vs account 50%: fires
    add(d, "2026-11", "C3", { spend: 100, leads: 10, qualified: 0 }); // 0%, but exactly 10% share: fires
    // account: 100 leads, 46 qualified = 46%; threshold 32.2%
    const rule2 = run(d).filter((o) => o.rule === "low_qualification");
    expect(rule2.map((o) => o.subject_id)).toEqual(["C2", "C3"]);
    expect(rule2[0]?.numbers.find((n) => n.label === "Leads with blank CRM status")?.value).toBe(4);
  });

  it("rule 2 skips a campaign under 10% of leads", () => {
    const d = empty();
    add(d, "2026-11", "C1", { spend: 1000, leads: 92, qualified: 50 });
    add(d, "2026-11", "C3", { spend: 100, leads: 8, qualified: 0 }); // 8% share
    expect(run(d).filter((o) => o.rule === "low_qualification")).toEqual([]);
  });

  it("rule 3 fires on a drop over 40% only for a model with spend or lead interest", () => {
    const d = empty();
    add(d, "2026-11", "C1", { spend: 900, leads: 12, qualified: 6, model: "SUV" });
    d.inventory.push(
      { month: "2026-10", model: "SUV", units_available: 100 }, { month: "2026-11", model: "SUV", units_available: 50 }, // -50%, has leads
      { month: "2026-10", model: "Van", units_available: 100 }, { month: "2026-11", model: "Van", units_available: 10 }, // -90%, no interest
      { month: "2026-10", model: "Sedan", units_available: 100 }, { month: "2026-11", model: "Sedan", units_available: 61 }, // -39%
    );
    const rule3 = run(d).filter((o) => o.rule === "low_inventory");
    expect(rule3.map((o) => o.subject_id)).toEqual(["SUV"]);
    expect(rule3[0]?.spend_at_stake).toBe(900);
  });

  it("ranks by spend at stake and keeps the top three", () => {
    const d = empty();
    // C1 and C2 both fire rule 1 and rule 2 in November; C2 has more spend.
    add(d, "2026-10", "C1", { spend: 100, leads: 50, qualified: 40 });
    add(d, "2026-11", "C1", { spend: 1000, leads: 50, qualified: 10 });
    add(d, "2026-10", "C2", { spend: 100, leads: 50, qualified: 40 });
    add(d, "2026-11", "C2", { spend: 2000, leads: 50, qualified: 10 });
    add(d, "2026-11", "C3", { spend: 10, leads: 100, qualified: 100 });
    const all = run(d);
    expect(all.map((o) => o.spend_at_stake)).toEqual([2000, 2000, 1000, 1000]);
    expect(topOpportunities(all)).toHaveLength(3);
  });

  it("returns nothing when no rule fires", () => {
    const d = empty();
    add(d, "2026-10", "C1", { spend: 1000, leads: 40, qualified: 20 });
    add(d, "2026-11", "C1", { spend: 1000, leads: 40, qualified: 20 });
    expect(run(d)).toEqual([]);
  });
});
