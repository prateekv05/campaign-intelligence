import { describe, expect, it } from "vitest";
import { loadFromTexts } from "@/lib/data/load";
import { buildSources } from "./index";

// Hand-made files; every expected number is counted from these rows.
const texts = {
  campaigns: "campaign_id,campaign_name,channel\nC1,Brand,Google Ads\nC2,Organic,SEO\nC3,Listings,Third-Party Listings",
  ad_spend: [
    "date,campaign_id,spend",
    "2026-10-05,C1,10", // line 2: ad platform
    "2026-11-01,C2,20", // SEO fee
    "2026-09-01,C3,30", // marketplace fee
    "2026-11-09,C9,40", // unknown campaign: no channel, stays with ad platforms
    "2026-11-10,C2,-1", // excluded SEO row
    "2026-11-11,C1,x", // excluded ad row
  ].join("\n"),
  website_sessions: "date,campaign_id,sessions\n2026-11-02,C1,5",
  leads: [
    "lead_id,created_date,campaign_id,model_interest,status",
    "L1,2026-11-01,C1,SUV,qualified",
    "L2,2026-11-02,,SUV,",
    "L3,2026-11-03,C9,SUV,qualified",
  ].join("\n"),
  appointments: "appointment_id,lead_id,scheduled_date,showed\nA1,L1,2026-11-04,1\nA2,L9,2026-11-05,0",
  vehicle_sales: [
    "sale_id,sale_date,lead_id,model,gross_profit",
    "S1,2026-11-06,L1,SUV,100",
    "S2,2026-11-07,,SUV,100",
    "S3,2026-11-08,L2,SUV,100",
    "S4,2026-11-09,L9,SUV,100",
  ].join("\n"),
  inventory: "month,model,units_available\n2026-10,SUV,3\n2026-11,SUV,2",
};

const report = buildSources(loadFromTexts(texts));
const source = (id: string) => report.sources.find((s) => s.id === id)!;

describe("buildSources", () => {
  it("splits ad_spend by channel without counting a row twice", () => {
    const ads = source("ads").files.find((f) => f.file === "ad_spend.csv")!;
    const fees = source("fees").files[0]!;
    expect(ads).toMatchObject({ rows: 2, first: "2026-10-05", last: "2026-11-09" });
    expect(fees).toMatchObject({ rows: 2, first: "2026-09-01", last: "2026-11-01" });
  });

  it("sends each ad_spend issue to the source that owns its campaign", () => {
    expect(source("ads").issues.map((i) => i.line)).toEqual([5, 7]);
    expect(source("fees").issues.map((i) => i.line)).toEqual([6]);
  });

  it("gives no dates for a file without them, and months for inventory", () => {
    expect(source("ads").files[0]).toMatchObject({ file: "campaigns.csv", rows: 3, first: null, last: null });
    expect(source("inventory").files[0]).toMatchObject({ rows: 2, first: "2026-10", last: "2026-11" });
  });

  it("shows a file-level problem on both halves of a split file", () => {
    const r = buildSources(loadFromTexts({ ...texts, ad_spend: undefined }));
    for (const id of ["ads", "fees"]) {
      expect(r.sources.find((s) => s.id === id)!.issues.map((i) => i.kind)).toContain("missing_file");
    }
  });

  it("counts the places where records fail to join", () => {
    expect(report.joins).toMatchObject({
      leadsNoCampaign: 1,
      leadsStatusBlank: 1,
      salesNotLinked: 3, // blank lead_id, lead without campaign, unknown lead
      unknownIds: [
        { file: "ad_spend.csv", count: 1 },
        { file: "leads.csv", count: 1 },
        { file: "appointments.csv", count: 1 },
        { file: "vehicle_sales.csv", count: 1 },
      ],
    });
  });
});
