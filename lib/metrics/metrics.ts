import { inScope, monthOf, type Context, type Scope } from "./scope";

// null means "not available" (zero denominator). Never 0.
export type Ratio = number | null;

export interface Metrics {
  spend: number;
  leads: number;
  qualified: number;
  unknown_status: number; // leads whose CRM status is blank (not recorded); shown so users see the gap
  appointments: number;
  shown: number;
  sales: number;
  cost_per_lead: Ratio;
  cost_per_qualified_lead: Ratio;
  cost_per_sale: Ratio;
  qualification_rate: Ratio;
  appointment_rate: Ratio;
  show_rate: Ratio;
  close_rate: Ratio;
  attributed_gross_profit: number; // gross profit excludes other costs, so it is not ROI or profit
  gross_profit_per_sale: Ratio;
  gross_profit_per_ad_dollar: Ratio;
}

export const safeDiv = (num: number, den: number): Ratio => (den === 0 ? null : num / den);

export function computeMetrics(ctx: Context, scope: Scope, month: string): Metrics {
  const { data, leadCampaign } = ctx;

  let spend = 0;
  for (const r of data.adSpend) {
    if (monthOf(r.date) === month && inScope(ctx, scope, r.campaign_id)) spend += r.spend;
  }

  let leads = 0;
  let qualified = 0;
  let unknown_status = 0;
  for (const l of data.leads) {
    if (monthOf(l.created_date) !== month || !inScope(ctx, scope, l.campaign_id)) continue;
    leads++;
    if (l.status === "qualified") qualified++;
    else if (l.status === null) unknown_status++; // not recorded: neither qualified nor unqualified
  }

  // Appointments and sales are counted in the month they happen, not the month their lead was created.
  let appointments = 0;
  let shown = 0;
  for (const a of data.appointments) {
    if (monthOf(a.scheduled_date) !== month) continue;
    if (!inScope(ctx, scope, leadCampaign.get(a.lead_id) ?? null)) continue;
    appointments++;
    if (a.showed) shown++;
  }

  let sales = 0;
  let attributed_gross_profit = 0;
  for (const s of data.sales) {
    if (monthOf(s.sale_date) !== month || s.lead_id === null) continue;
    if (!inScope(ctx, scope, leadCampaign.get(s.lead_id) ?? null)) continue;
    sales++;
    attributed_gross_profit += s.gross_profit;
  }

  return {
    spend, leads, qualified, unknown_status, appointments, shown, sales,
    cost_per_lead: safeDiv(spend, leads),
    cost_per_qualified_lead: safeDiv(spend, qualified),
    cost_per_sale: safeDiv(spend, sales),
    qualification_rate: safeDiv(qualified, leads),
    appointment_rate: safeDiv(appointments, qualified),
    show_rate: safeDiv(shown, appointments),
    close_rate: safeDiv(sales, shown),
    attributed_gross_profit,
    gross_profit_per_sale: safeDiv(attributed_gross_profit, sales),
    gross_profit_per_ad_dollar: safeDiv(attributed_gross_profit, spend),
  };
}

// Records in the month that cannot be tied to a campaign. Shown to the user as a known unknown.
export interface Unattributed {
  leads: number;
  leads_status_blank: number; // among attributed leads: status not recorded
  sales: number; // walk-in/unmatched (no lead_id) or lead has no campaign
  gross_profit: number; // gross profit on those sales
}

// Sales that reach no campaign through lead_id: no lead, a lead we do not have, or a lead with no campaign.
export const unlinkedSales = (ctx: Context) =>
  ctx.data.sales.filter((s) => s.lead_id === null || (ctx.leadCampaign.get(s.lead_id) ?? null) === null);

export function unattributedInMonth(ctx: Context, month: string): Unattributed {
  const { data } = ctx;
  const leads = data.leads.filter((l) => monthOf(l.created_date) === month && l.campaign_id === null).length;
  const leads_status_blank = data.leads.filter(
    (l) => monthOf(l.created_date) === month && l.campaign_id !== null && l.status === null,
  ).length;
  const unmatched = unlinkedSales(ctx).filter((s) => monthOf(s.sale_date) === month);
  const gross_profit = unmatched.reduce((sum, s) => sum + s.gross_profit, 0);
  return { leads, leads_status_blank, sales: unmatched.length, gross_profit };
}
