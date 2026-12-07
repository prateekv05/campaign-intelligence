// Prints totals, by channel and by campaign for 2026-10 and 2026-11 as JSON. Run: npm run metrics
import { loadDataset } from "@/lib/data";
import { createContext, decompose, periodReport } from "@/lib/metrics";

const MONEY = new Set(["spend", "cost_per_lead", "cost_per_qualified_lead", "cost_per_sale"]);

// Rounding happens only here, at the output edge; the engine keeps full precision.
function round(key: string, value: unknown): unknown {
  if (typeof value !== "number") return value;
  const places = MONEY.has(key) ? 2 : Number.isInteger(value) ? 0 : 4;
  return Number(value.toFixed(places));
}

const out = JSON.stringify(
  (() => {
    const { data, issues } = loadDataset();
    const ctx = createContext(data);
    const reports = { "2026-10": periodReport(ctx, "2026-10"), "2026-11": periodReport(ctx, "2026-11") };
    return { validation_issues: issues.length, periods: reports, decomposition_2026_10_to_2026_11: decompose(reports["2026-10"].total, reports["2026-11"].total) };
  })(),
  (key, value) => round(key, value),
  2,
);
console.log(out);
