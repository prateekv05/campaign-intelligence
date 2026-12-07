import { describe, expect, it } from "vitest";
import { loadFromTexts } from "./load";
import { loadDataset } from "./index";

const base = {
  campaigns: "campaign_id,campaign_name,channel\nC01,Brand,Google\nC02,SUV,Google",
  ad_spend: "date,campaign_id,spend\n2026-11-01,C01,100",
  website_sessions: "date,campaign_id,sessions\n2026-11-01,C01,50",
  leads: "lead_id,created_date,campaign_id,model_interest,status\nL1,2026-11-02,C01,SUV,qualified",
  appointments: "appointment_id,lead_id,scheduled_date,showed\nA1,L1,2026-11-03,1",
  vehicle_sales: "sale_id,sale_date,lead_id,model,gross_profit\nS1,2026-11-04,L1,SUV,1000",
  inventory: "month,model,units_available\n2026-11,SUV,10",
};

const kinds = (r: ReturnType<typeof loadFromTexts>) => r.issues.map((i) => i.kind);

describe("loadFromTexts", () => {
  it("loads clean data with no issues", () => {
    const r = loadFromTexts(base);
    expect(r.issues).toEqual([]);
    expect(r.data.leads).toHaveLength(1);
    expect(r.data.appointments[0]?.showed).toBe(true);
  });

  it("treats blank campaign, status and sale lead_id as valid, and counts them", () => {
    const r = loadFromTexts({
      ...base,
      leads: base.leads + "\nL2,2026-11-02,,SUV,\nL3,2026-11-02,C01,SUV,unqualified",
      vehicle_sales: base.vehicle_sales + "\nS2,2026-11-05,,SUV,500",
    });
    expect(r.issues).toEqual([]);
    expect(r.quality).toMatchObject({ leadsTotal: 3, leadsUnattributed: 1, leadsStatusBlank: 1, salesTotal: 2, salesUnattributed: 1 });
    expect(r.data.leads.find((l) => l.lead_id === "L2")).toMatchObject({ campaign_id: null, status: null });
  });

  it("reports unknown campaign and lead ids but keeps the rows", () => {
    const r = loadFromTexts({
      ...base,
      ad_spend: base.ad_spend + "\n2026-11-02,C99,10",
      appointments: base.appointments + "\nA2,L99,2026-11-03,0",
    });
    expect(kinds(r).filter((k) => k === "unknown_id")).toHaveLength(2);
    expect(r.issues.every((i) => i.action === "kept")).toBe(true);
    expect(r.data.adSpend).toHaveLength(2);
  });

  it("excludes and reports duplicate keys", () => {
    const r = loadFromTexts({ ...base, leads: base.leads + "\nL1,2026-11-09,C02,SUV,qualified" });
    expect(kinds(r)).toEqual(["duplicate_key"]);
    expect(r.data.leads).toHaveLength(1);
    expect(r.data.leads[0]?.created_date).toBe("2026-11-02"); // first kept
    expect(r.issues[0]?.line).toBe(3);
  });

  it("excludes and reports bad dates, including impossible ones", () => {
    const r = loadFromTexts({ ...base, ad_spend: base.ad_spend + "\n2026-02-31,C01,5\n11/02/2026,C01,5" });
    expect(kinds(r)).toEqual(["bad_date", "bad_date"]);
    expect(r.data.adSpend).toHaveLength(1);
  });

  it("excludes and reports negative and non-numeric spend", () => {
    const r = loadFromTexts({ ...base, ad_spend: base.ad_spend + "\n2026-11-02,C01,-5\n2026-11-03,C01,abc" });
    expect(kinds(r)).toEqual(["negative_value", "bad_number"]);
    expect(r.data.adSpend).toHaveLength(1);
  });

  it("rejects showed values other than 0/1 and invalid months", () => {
    const r = loadFromTexts({
      ...base,
      appointments: base.appointments + "\nA2,L1,2026-11-03,2",
      inventory: base.inventory + "\n2026-13,SUV,5",
    });
    expect(kinds(r)).toEqual(["bad_value", "bad_date"]);
  });

  it("treats an unexpected status as not recorded, kept and reported", () => {
    const r = loadFromTexts({ ...base, leads: base.leads + "\nL2,2026-11-02,C01,SUV,maybe" });
    expect(r.data.leads.find((l) => l.lead_id === "L2")?.status).toBeNull();
    expect(kinds(r)).toEqual(["bad_value"]);
  });

  it("reports a missing file and missing columns instead of throwing", () => {
    const { campaigns: _drop, ...rest } = base;
    const r = loadFromTexts({ ...rest, inventory: "month,model\n2026-11,SUV" });
    expect(kinds(r)).toContain("missing_file");
    expect(kinds(r)).toContain("missing_column");
  });
});

describe("bundled synthetic data", () => {
  it("loads with every row accounted for (counts only; no metric values asserted)", () => {
    const r = loadDataset();
    expect(r.data.campaigns.length).toBeGreaterThan(0);
    expect(r.data.leads.length).toBeGreaterThan(0);
    expect(r.issues.filter((i) => i.action === "excluded")).toEqual([]);
  });
});
