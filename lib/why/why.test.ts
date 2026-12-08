import { describe, expect, it } from "vitest";
import { createContext } from "@/lib/metrics";
import type { Dataset, Lead } from "@/lib/data/types";
import { buildWhy, comparableMonths, previousMonth } from "./build";
import { buildDraft } from "./draft";
import { funnelLine } from "./funnelLine";
import { buildExperiment, pickCampaign } from "./experiment";

interface Spec { spend: number; leads: number; qualified: number; blank?: number; appts: number; shown: number; sales: number }

// Builds records for one campaign-month from counts, so every expected number below is easy to check by hand.
function addMonth(d: Dataset, month: string, campaign: string, s: Spec): void {
  d.adSpend.push({ date: `${month}-05`, campaign_id: campaign, spend: s.spend });
  const ids: string[] = [];
  for (let i = 0; i < s.leads; i++) {
    const status: Lead["status"] = i < s.qualified ? "qualified" : i < s.qualified + (s.blank ?? 0) ? null : "unqualified";
    const id = `${month}-${campaign}-L${i}`;
    ids.push(id);
    d.leads.push({ lead_id: id, created_date: `${month}-10`, campaign_id: campaign, model_interest: "SUV", status });
  }
  for (let i = 0; i < s.appts; i++) {
    d.appointments.push({ appointment_id: `${month}-${campaign}-A${i}`, lead_id: ids[i] ?? "x", scheduled_date: `${month}-12`, showed: i < s.shown });
  }
  for (let i = 0; i < s.sales; i++) {
    d.sales.push({ sale_id: `${month}-${campaign}-S${i}`, sale_date: `${month}-20`, lead_id: ids[i] ?? "x", model: "SUV", gross_profit: 1000 });
  }
}

function dataset(): Dataset {
  const d: Dataset = {
    campaigns: [
      { campaign_id: "C1", campaign_name: "Brand", channel: "Google Ads" },
      { campaign_id: "C2", campaign_name: "Broad", channel: "Google Ads" },
      { campaign_id: "C3", campaign_name: "Forms", channel: "Meta Ads" },
    ],
    adSpend: [], sessions: [], leads: [], appointments: [], sales: [], inventory: [],
  };
  // C1 steady, C2 cost per qualified lead rises $50 -> $100, C3 too but on only 5 qualified leads (small sample).
  addMonth(d, "2026-10", "C1", { spend: 1000, leads: 40, qualified: 20, appts: 12, shown: 8, sales: 4 });
  addMonth(d, "2026-10", "C2", { spend: 1000, leads: 40, qualified: 20, appts: 10, shown: 6, sales: 3 });
  addMonth(d, "2026-10", "C3", { spend: 500, leads: 20, qualified: 5, appts: 3, shown: 2, sales: 1 });
  addMonth(d, "2026-11", "C1", { spend: 1000, leads: 40, qualified: 20, appts: 12, shown: 8, sales: 4 });
  addMonth(d, "2026-11", "C2", { spend: 2000, leads: 50, qualified: 20, blank: 6, appts: 8, shown: 4, sales: 2 });
  addMonth(d, "2026-11", "C3", { spend: 1500, leads: 30, qualified: 5, appts: 3, shown: 1, sales: 1 });
  d.leads.push({ lead_id: "U1", created_date: "2026-11-02", campaign_id: null, model_interest: "SUV", status: "qualified" });
  d.sales.push({ sale_id: "W1", sale_date: "2026-11-03", lead_id: null, model: "SUV", gross_profit: 500 });
  return d;
}

const report = buildWhy(createContext(dataset()), "2026-11");

describe("months", () => {
  it("wraps the year", () => expect(previousMonth("2026-01")).toBe("2025-12"));
  it("lists only months that have a previous month with spend", () => {
    expect(comparableMonths(createContext(dataset()))).toEqual(["2026-11"]);
  });
});

describe("buildWhy", () => {
  it("compares against the previous month", () => expect(report.compare_month).toBe("2026-10"));

  it("lists the opportunity rules that fired, ranked by spend at stake", () => {
    // C2 $50 -> $100 and C3 $100 -> $300 per qualified lead; C3 qualifies 5 of 30 leads against 45 of 120 for the account.
    expect(report.opportunities.map((o) => [o.rule, o.subject_id, o.spend_at_stake, o.small_sample])).toEqual([
      ["cpql_rise", "C2", 2000, false],
      ["cpql_rise", "C3", 1500, true],
      ["low_qualification", "C3", 1500, false],
    ]);
  });

  it("computes cost per sale for both months", () => {
    expect(report.old.total.cost_per_sale).toBe(2500 / 8); // 312.5
    expect(report.new.total.cost_per_sale).toBe(4500 / 7);
  });

  it("factor shares sum to 1 and are sorted by size", () => {
    expect(report.decomposition.shares_available).toBe(true);
    const shares = report.factors.map((f) => f.share as number);
    expect(shares.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
    const abs = shares.map(Math.abs);
    expect(abs).toEqual([...abs].sort((a, b) => b - a));
  });

  it("flags small samples on the metrics built on few events", () => {
    const byKey = Object.fromEntries(report.changes.map((c) => [c.key, c]));
    expect(byKey.sales?.small_sample).toBe(true); // 8 and 7 sales, both under 10
    expect(byKey.leads?.small_sample).toBe(false);
    expect(byKey.cost_per_sale?.records_new).toBe(7);
  });

  it("flags the factor built on sales as a small sample", () => {
    expect(report.factors.find((f) => f.key === "shown_per_sale")?.small_sample).toBe(true);
    expect(report.factors.find((f) => f.key === "spend_per_lead")?.small_sample).toBe(false);
  });

  it("campaign spend shares add up to 1", () => {
    const sum = report.campaigns.reduce((a, c) => a + (c.spend_change_share ?? 0), 0);
    expect(sum).toBeCloseTo(1, 10);
    expect(report.campaigns[0]?.campaign_id).toBe("C2"); // +1000 is the largest increase
  });

  it("reports blank statuses with bounds, and unattributed records", () => {
    const text = (id: string) => report.unknowns.find((u) => u.id === id)?.text ?? "";
    // November: 45 qualified of 120 attributed leads. 45/120 = 37.5%; if the 6 blanks qualified, 51/120 = 42.5%.
    expect(text("status_blank")).toContain("37.5%");
    expect(text("status_blank")).toContain("42.5%");
    expect(text("unattributed_leads")).toContain("1 lead in November 2026");
    expect(text("unattributed_sales")).toContain("1 sale in November 2026");
  });

  it("omits the blank-status unknown when nothing is blank", () => {
    const d = dataset();
    d.leads.forEach((l) => { if (l.status === null) l.status = "unqualified"; });
    const r = buildWhy(createContext(d), "2026-11");
    expect(r.unknowns.some((u) => u.id === "status_blank")).toBe(false);
  });

  it("always lists the fixed data caveats", () => {
    const ids = report.unknowns.map((u) => u.id);
    expect(ids).toEqual(expect.arrayContaining(["fees", "attribution", "not_cohort", "missing_data"]));
  });
});

describe("buildDraft", () => {
  const draft = buildDraft(report);
  it("uses computed values", () => {
    expect(draft).toContain("$643"); // 4500/7 = 642.86
    expect(draft).toContain("$313"); // 312.5 rounds to 313
    expect(draft).toContain("+105.7%");
  });
  it("never states causation", () => {
    expect(draft).not.toMatch(/\b(caused|because|due to|result of|led to)\b/i);
    expect(draft).toContain("contributed most");
  });
  it("says so when cost per sale is unavailable", () => {
    const d = dataset();
    d.sales = [];
    const text = buildDraft(buildWhy(createContext(d), "2026-11"));
    expect(text).toContain("not available");
    expect(text).not.toContain("NaN");
  });
});

describe("buildExperiment", () => {
  it("picks the campaign whose cost per qualified lead rose most on a usable sample", () => {
    // C2: $50 -> $100 on 20 qualified leads. C3 rose more but on 5 qualified leads, so it is skipped.
    expect(pickCampaign(report)?.campaign_id).toBe("C2");
  });
  const e = buildExperiment(report);
  it("fills every required field", () => {
    for (const k of ["hypothesis", "change", "owner", "duration", "success_measure", "guardrail", "stop_rule"] as const) {
      expect(e[k].length).toBeGreaterThan(0);
    }
  });
  it("adds the CRM status prerequisite when statuses are blank", () => {
    expect(e.notes.join(" ")).toContain("blank CRM statuses");
  });
  it("says no campaign qualifies when every sample is small", () => {
    const d = dataset();
    d.leads.forEach((l) => { if (l.campaign_id === "C2") l.status = "unqualified"; });
    const none = buildExperiment(buildWhy(createContext(d), "2026-11"));
    expect(none.campaign_id).toBeNull();
    expect(none.hypothesis).toContain("does not point to one campaign");
  });
});

describe("gross profit", () => {
  // 7 attributed sales in November (8 in October), $1,000 each; one $500 walk-in in November.
  const row = (key: string) => report.changes.find((c) => c.key === key);

  it("appears in What changed, flagged because there are under 10 sales", () => {
    expect(row("attributed_gross_profit")).toMatchObject({ old: 8000, new: 7000, diff: -1000, basis: "sales", small_sample: true });
    expect(row("gross_profit_per_sale")).toMatchObject({ old: 1000, new: 1000, small_sample: true });
    expect(row("gross_profit_per_ad_dollar")).toMatchObject({ old: 3.2, small_sample: true });
  });
  it("reports unattributed gross profit as an unknown", () => {
    expect(report.unknowns.find((u) => u.id === "unattributed_sales")?.text).toContain("$500");
  });
});

describe("funnel move", () => {
  it("is computed for the account, each channel and each campaign", () => {
    expect(report.funnel.total.status).toBe("fell");
    expect(Object.keys(report.funnel.by_channel)).toEqual(["Google Ads", "Meta Ads"]);
    expect(Object.keys(report.funnel.by_campaign)).toEqual(["C1", "C2", "C3"]);
  });
  it("writes one careful line: grouping, may be, and what we lack", () => {
    const line = funnelLine(report.funnel.total);
    expect(line).toContain("may be");
    expect(line).toContain("response time or staffing");
    expect(line).not.toMatch(/caused|because|due to/);
    expect(funnelLine({ status: "not_enough_data", steps: [], skipped: [] })).toContain("Not enough data");
  });
});
