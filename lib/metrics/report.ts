import { computeMetrics, unattributedInMonth, type Metrics, type Unattributed } from "./metrics";
import type { Context } from "./scope";

export interface PeriodReport {
  total: Metrics;
  by_channel: Record<string, Metrics>;
  by_campaign: Record<string, Metrics & { campaign_name: string; channel: string }>;
  unattributed: Unattributed;
}

export function periodReport(ctx: Context, month: string): PeriodReport {
  const channels = [...new Set(ctx.data.campaigns.map((c) => c.channel))].sort();
  return {
    total: computeMetrics(ctx, { kind: "all" }, month),
    by_channel: Object.fromEntries(channels.map((channel) => [channel, computeMetrics(ctx, { kind: "channel", channel }, month)])),
    by_campaign: Object.fromEntries(
      ctx.data.campaigns.map((c) => [
        c.campaign_id,
        { campaign_name: c.campaign_name, channel: c.channel, ...computeMetrics(ctx, { kind: "campaign", campaignId: c.campaign_id }, month) },
      ]),
    ),
    unattributed: unattributedInMonth(ctx, month),
  };
}
