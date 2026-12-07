import { describe, expect, it } from "vitest";
import type { Dataset } from "@/lib/data/types";
import { createContext } from "./scope";
import { monthlyTrend } from "./trend";

const data: Dataset = {
  campaigns: [{ campaign_id: "C1", campaign_name: "Brand", channel: "Google Ads" }],
  adSpend: [
    { date: "2026-11-01", campaign_id: "C1", spend: 300 },
    { date: "2026-09-01", campaign_id: "C1", spend: 100 },
    { date: "2026-10-01", campaign_id: "C1", spend: 200 },
  ],
  sessions: [], leads: [], appointments: [], sales: [], inventory: [],
};

describe("monthlyTrend", () => {
  it("lists months with spend in order, up to the selected month", () => {
    const t = monthlyTrend(createContext(data), "2026-10");
    expect(t.map((p) => [p.month, p.metrics.spend])).toEqual([["2026-09", 100], ["2026-10", 200]]);
  });

  it("keeps cost per sale unavailable, not zero, when there are no sales", () => {
    expect(monthlyTrend(createContext(data), "2026-09")[0]?.metrics.cost_per_sale).toBeNull();
  });
});
