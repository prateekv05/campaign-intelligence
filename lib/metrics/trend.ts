import { computeMetrics, type Metrics } from "./metrics";
import { monthOf, type Context } from "./scope";

export interface TrendPoint { month: string; metrics: Metrics }

// All-attributed metrics for every month that has ad spend, oldest first, ending at the selected month.
export function monthlyTrend(ctx: Context, through: string): TrendPoint[] {
  const months = [...new Set(ctx.data.adSpend.map((r) => monthOf(r.date)))].filter((m) => m <= through).sort();
  return months.map((month) => ({ month, metrics: computeMetrics(ctx, { kind: "all" }, month) }));
}
