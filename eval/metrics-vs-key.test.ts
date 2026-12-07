// The one allowed comparison against the independent answer key (PROMPTS.md "Check").
// If this fails, explain the difference. Do not change formulas to make it pass.
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadDataset } from "@/lib/data";
import { createContext, decompose, computeMetrics, type Metrics, type Scope } from "@/lib/metrics";

type KeyRow = Record<string, number | null>;
const key = JSON.parse(readFileSync(path.join(import.meta.dirname, "answer_key.json"), "utf8"));
const ctx = createContext(loadDataset().data);
const MONTHS = ["2026-10", "2026-11"];

const COUNTS = ["leads", "qualified", "unknown_status", "appointments", "shown", "sales"] as const;
const MONEY = ["spend", "cost_per_lead", "cost_per_qualified_lead", "cost_per_sale"] as const;
const RATES = ["qualification_rate", "appointment_rate", "show_rate", "close_rate"] as const;

// Counts exact; money within $0.01 (PRD); rates within the key's 4-decimal rounding.
function compare(label: string, actual: Metrics, expected: KeyRow) {
  for (const k of COUNTS) expect(actual[k], `${label} ${k}`).toBe(expected[k]);
  for (const k of MONEY) {
    const e = expected[k];
    if (e === null || e === undefined) expect(actual[k], `${label} ${k}`).toBeNull();
    else expect(Math.abs((actual[k] as number) - e), `${label} ${k}`).toBeLessThanOrEqual(0.01);
  }
  for (const k of RATES) {
    const e = expected[k];
    if (e === null || e === undefined) expect(actual[k], `${label} ${k}`).toBeNull();
    else expect(Math.abs((actual[k] as number) - e), `${label} ${k}`).toBeLessThanOrEqual(0.00005 + 1e-9);
  }
}

describe("metrics match eval/answer_key.json", () => {
  it("total, by channel and by campaign, both months", () => {
    for (const month of MONTHS) {
      compare(`total ${month}`, computeMetrics(ctx, { kind: "all" }, month), key.total[month]);
      for (const [channel, row] of Object.entries(key.by_channel[month])) {
        compare(`${channel} ${month}`, computeMetrics(ctx, { kind: "channel", channel } as Scope, month), row as KeyRow);
      }
      for (const [campaignId, row] of Object.entries(key.by_campaign[month])) {
        compare(`${campaignId} ${month}`, computeMetrics(ctx, { kind: "campaign", campaignId } as Scope, month), row as KeyRow);
      }
    }
  });

  it("decomposition shares, and unattributed counts", () => {
    const [oldM, newM] = MONTHS.map((m) => computeMetrics(ctx, { kind: "all" }, m)) as [Metrics, Metrics];
    const shares = Object.fromEntries(decompose(oldM, newM).factors.map((f) => [f.key, f.share as number]));
    const expected = key.decomposition_share_of_log_change;
    const pairs: [string, string][] = [
      ["spend_per_lead", "cost_per_lead"], ["leads_per_qualified", "leads_per_qualified"],
      ["qualified_per_appointment", "qualified_per_appointment"], ["appointments_per_show", "appointments_per_show"],
      ["shown_per_sale", "shows_per_sale"],
    ];
    for (const [ours, theirs] of pairs) expect(Math.abs(shares[ours]! - expected[theirs]), ours).toBeLessThanOrEqual(0.0005 + 1e-9);

    for (const month of MONTHS) {
      const { sales } = computeMetrics(ctx, { kind: "all" }, month);
      const unattributedSales = key.unattributed_sales[month];
      expect(sales + unattributedSales, `all sales ${month}`).toBe(key.all_sales[month]);
    }
  });
});
