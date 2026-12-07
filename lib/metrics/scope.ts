import type { Dataset } from "@/lib/data/types";

// A scope picks which campaigns' records count (docs/METRICS.md). Attribution is single-source:
// the campaign on the lead. Appointments and sales inherit it through lead_id.
export type Scope =
  | { kind: "all" }
  | { kind: "channel"; channel: string }
  | { kind: "campaign"; campaignId: string };

export interface Context {
  data: Dataset;
  campaignChannel: Map<string, string>;
  leadCampaign: Map<string, string | null>;
}

// Built once so each metric call is a linear scan instead of repeated lookups.
export function createContext(data: Dataset): Context {
  return {
    data,
    campaignChannel: new Map(data.campaigns.map((c) => [c.campaign_id, c.channel])),
    leadCampaign: new Map(data.leads.map((l) => [l.lead_id, l.campaign_id])),
  };
}

// "all" means any campaign we know about; records with no campaign are never in scope.
export function inScope(ctx: Context, scope: Scope, campaignId: string | null): boolean {
  if (campaignId === null) return false;
  const channel = ctx.campaignChannel.get(campaignId);
  if (channel === undefined) return false;
  if (scope.kind === "all") return true;
  if (scope.kind === "channel") return channel === scope.channel;
  return campaignId === scope.campaignId;
}

export const monthOf = (isoDate: string): string => isoDate.slice(0, 7);
