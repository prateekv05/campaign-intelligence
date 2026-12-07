import { computeMetrics, type Metrics } from "./metrics";
import { monthOf, type Context, type Scope } from "./scope";

export function nextMonth(month: string): string {
  const y = Number(month.slice(0, 4));
  const m = Number(month.slice(5, 7));
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
}

export interface BeforeAfter {
  month: string; // the month the decision was based on
  after_month: string;
  before: Metrics;
  after: Metrics | null; // null: that month is not in the data yet ("awaiting results", docs/UX.md)
}

export function beforeAfter(ctx: Context, month: string, campaignId: string | null): BeforeAfter {
  const scope: Scope = campaignId === null ? { kind: "all" } : { kind: "campaign", campaignId };
  const after_month = nextMonth(month);
  const exists = ctx.data.adSpend.some((r) => monthOf(r.date) === after_month);
  return {
    month, after_month,
    before: computeMetrics(ctx, scope, month),
    after: exists ? computeMetrics(ctx, scope, after_month) : null,
  };
}
