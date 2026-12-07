import { inScope, monthOf, type Context } from "./scope";

// One vehicle model in one month. Campaigns do not target a model in the data, so spend per model is an estimate.
export interface ModelMonth {
  model: string;
  units_available: number | null; // null: no inventory row for this month
  leads_interest: number; // attributed leads created this month that asked about this model
  units_sold: number; // every sale of the model this month, attributed or not
  spend_estimate: number; // each campaign's spend split by the share of its leads that asked about this model
}

export function modelMonths(ctx: Context, month: string): ModelMonth[] {
  const { data } = ctx;
  const all = { kind: "all" } as const;

  const spendByCampaign = new Map<string, number>();
  for (const r of data.adSpend) {
    if (monthOf(r.date) === month && inScope(ctx, all, r.campaign_id)) {
      spendByCampaign.set(r.campaign_id, (spendByCampaign.get(r.campaign_id) ?? 0) + r.spend);
    }
  }

  // leads per campaign, and per campaign and model
  const leadsByCampaign = new Map<string, number>();
  const leadsByCampaignModel = new Map<string, Map<string, number>>();
  for (const l of data.leads) {
    if (monthOf(l.created_date) !== month || l.campaign_id === null || !inScope(ctx, all, l.campaign_id)) continue;
    leadsByCampaign.set(l.campaign_id, (leadsByCampaign.get(l.campaign_id) ?? 0) + 1);
    const m = leadsByCampaignModel.get(l.model_interest) ?? new Map<string, number>();
    m.set(l.campaign_id, (m.get(l.campaign_id) ?? 0) + 1);
    leadsByCampaignModel.set(l.model_interest, m);
  }

  const models = new Set<string>([
    ...data.inventory.filter((r) => r.month === month).map((r) => r.model),
    ...leadsByCampaignModel.keys(),
    ...data.sales.filter((s) => monthOf(s.sale_date) === month).map((s) => s.model),
  ]);

  return [...models].sort().map((model) => {
    const byCampaign = leadsByCampaignModel.get(model) ?? new Map<string, number>();
    let leads_interest = 0;
    let spend_estimate = 0;
    for (const [campaign, n] of byCampaign) {
      leads_interest += n;
      const total = leadsByCampaign.get(campaign) ?? 0; // at least n, so never 0 here
      spend_estimate += (spendByCampaign.get(campaign) ?? 0) * (n / total);
    }
    return {
      model,
      units_available: data.inventory.find((r) => r.month === month && r.model === model)?.units_available ?? null,
      leads_interest,
      units_sold: data.sales.filter((s) => monthOf(s.sale_date) === month && s.model === model).length,
      spend_estimate,
    };
  });
}
