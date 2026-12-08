import {
  decompose, detectOpportunities, funnelMove, modelMonths, monthOf, periodReport,
  type Context, type Decomposition, type FunnelMove, type Metrics, type ModelMonth, type Opportunity, type PeriodReport, type Ratio,
} from "@/lib/metrics";
import { money, monthLabel, pct, plural } from "@/lib/format";
import { changeRows, pctChange, type ChangeRow } from "./changes";
import { isSmallSample } from "./sample";

export interface FactorEvidence {
  key: string;
  label: string;
  old: Ratio;
  new: Ratio;
  share: Ratio; // null when shares are withheld
  basis: string; // the count the factor is built on
  records_old: number;
  records_new: number;
  small_sample: boolean;
}

export interface CampaignEvidence {
  campaign_id: string;
  campaign_name: string;
  channel: string;
  old: Metrics;
  new: Metrics;
  spend_change: number;
  spend_change_share: Ratio; // share of the account's total spend change; null when that change is 0
  cpql_change_pct: Ratio;
  small_sample_cpql: boolean;
  small_sample_sales: boolean;
}

export interface Unknown { id: string; text: string }

export interface WhyReport {
  month: string;
  compare_month: string;
  old: PeriodReport;
  new: PeriodReport;
  changes: ChangeRow[];
  decomposition: Decomposition;
  funnel: { total: FunnelMove; by_channel: Record<string, FunnelMove>; by_campaign: Record<string, FunnelMove> };
  factors: FactorEvidence[]; // sorted by absolute share, largest first (input order when shares are withheld)
  campaigns: CampaignEvidence[]; // sorted by spend change, largest increase first
  unknowns: Unknown[];
  small_sample_labels: string[];
  models_old: ModelMonth[];
  models_new: ModelMonth[];
  opportunities: Opportunity[]; // every rule that fired, ranked by spend at stake; screens show the top three
}

// Which count each decomposition factor is built on (its denominator).
const FACTOR_BASIS: Record<string, keyof Metrics> = {
  spend_per_lead: "leads",
  leads_per_qualified: "qualified",
  qualified_per_appointment: "appointments",
  appointments_per_show: "shown",
  shown_per_sale: "sales",
};

export function previousMonth(month: string): string {
  const y = Number(month.slice(0, 4));
  const m = Number(month.slice(5, 7));
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
}

// Months that have ad spend and also have a previous month with ad spend, so a comparison exists.
export function comparableMonths(ctx: Context): string[] {
  const months = new Set(ctx.data.adSpend.map((r) => monthOf(r.date)));
  return [...months].filter((m) => months.has(previousMonth(m))).sort();
}

// The month a screen shows: the requested one if it can be compared, else the default, else the latest. null = no data.
export function pickMonth(months: string[], requested: string | undefined, fallback = "2026-11"): string | null {
  if (requested && months.includes(requested)) return requested;
  if (months.includes(fallback)) return fallback;
  return months.at(-1) ?? null;
}

export function buildWhy(ctx: Context, month: string, compareMonth = previousMonth(month)): WhyReport {
  const oldR = periodReport(ctx, compareMonth);
  const newR = periodReport(ctx, month);
  const decomposition = decompose(oldR.total, newR.total);

  const factors: FactorEvidence[] = decomposition.factors.map((f) => {
    const basis = FACTOR_BASIS[f.key] ?? "leads";
    const records_old = oldR.total[basis] as number;
    const records_new = newR.total[basis] as number;
    return { ...f, basis, records_old, records_new, small_sample: isSmallSample([records_old, records_new]) };
  });
  if (decomposition.shares_available) factors.sort((a, b) => Math.abs(b.share ?? 0) - Math.abs(a.share ?? 0));

  const totalSpendChange = newR.total.spend - oldR.total.spend;
  const campaigns: CampaignEvidence[] = Object.entries(newR.by_campaign).flatMap(([id, n]) => {
    const o = oldR.by_campaign[id];
    if (!o) return []; // both periods list every campaign, so this only guards the index type
    const spend_change = n.spend - o.spend;
    return [{
      campaign_id: id, campaign_name: n.campaign_name, channel: n.channel, old: o, new: n,
      spend_change,
      spend_change_share: totalSpendChange === 0 ? null : spend_change / totalSpendChange,
      cpql_change_pct: pctChange(o.cost_per_qualified_lead, n.cost_per_qualified_lead),
      small_sample_cpql: isSmallSample([o.qualified, n.qualified]),
      small_sample_sales: isSmallSample([o.sales, n.sales]),
    }];
  }).sort((a, b) => b.spend_change - a.spend_change);

  // Both periods list every channel and campaign, so the old side always exists; the filter only guards the index type.
  const moves = (before: Record<string, Metrics>, after: Record<string, Metrics>): Record<string, FunnelMove> =>
    Object.fromEntries(Object.entries(after).flatMap(([id, n]) => (before[id] ? [[id, funnelMove(before[id], n)]] : [])));
  const funnel = {
    total: funnelMove(oldR.total, newR.total),
    by_channel: moves(oldR.by_channel, newR.by_channel),
    by_campaign: moves(oldR.by_campaign, newR.by_campaign),
  };

  const changes = changeRows(oldR.total, newR.total);
  const models_old = modelMonths(ctx, compareMonth);
  const models_new = modelMonths(ctx, month);
  return {
    month, compare_month: compareMonth, old: oldR, new: newR, changes, decomposition, funnel, factors, campaigns,
    unknowns: buildUnknowns(oldR, newR, month, compareMonth),
    small_sample_labels: changes.filter((c) => c.small_sample).map((c) => c.label),
    models_old, models_new,
    opportunities: detectOpportunities(oldR, newR, models_old, models_new, month, compareMonth),
  };
}

// Things the data cannot tell us. Counts come from the engine; the fixed caveats come from docs/DATA_SPEC.md.
function buildUnknowns(oldR: PeriodReport, newR: PeriodReport, month: string, compare: string): Unknown[] {
  const out: Unknown[] = [];
  const m = monthLabel(month);
  const c = monthLabel(compare);

  const blank = newR.unattributed.leads_status_blank + oldR.unattributed.leads_status_blank;
  if (blank > 0) {
    const n = newR.total;
    const low = n.leads === 0 ? null : n.qualified / n.leads;
    const high = n.leads === 0 ? null : (n.qualified + newR.unattributed.leads_status_blank) / n.leads;
    out.push({
      id: "status_blank",
      text: `${plural(newR.unattributed.leads_status_blank, "attributed lead")} in ${m} (${oldR.unattributed.leads_status_blank} in ${c}) have no CRM status. Blank means not recorded, not unqualified. ` +
        `${m} qualification rate is between ${pct(low)} (none would have qualified) and ${pct(high)} (all would have), so part of the drop in qualification may be missing data.`,
    });
  }
  out.push({
    id: "unattributed_leads",
    text: `${plural(newR.unattributed.leads, "lead")} in ${m} (${oldR.unattributed.leads} in ${c}) ${newR.unattributed.leads === 1 ? "has" : "have"} no campaign. They are excluded from every campaign number and from cost per lead, so we cannot say which spend produced them.`,
  });
  out.push({
    id: "unattributed_sales",
    text: `${plural(newR.unattributed.sales, "sale")} in ${m} (${oldR.unattributed.sales} in ${c}) ${newR.unattributed.sales === 1 ? "is" : "are"} not linked to a campaign (walk-in or unmatched; the data cannot tell which). Cost per sale uses only attributed sales. Their gross profit, ${money(newR.unattributed.gross_profit)} in ${m} (${money(oldR.unattributed.gross_profit)} in ${c}), is not in any campaign or account figure.`,
  });
  out.push({ id: "fees", text: "SEO and marketplace spend are program fees, not auction spend, so their cost per lead and gross profit per ad dollar are not comparable with paid search or Meta." });
  out.push({ id: "attribution", text: "Attribution is single-source: each lead belongs to one campaign. Other touchpoints are not visible." });
  out.push({ id: "not_cohort", text: "Rates are activity ratios within each month, not a cohort followed over time. An appointment this month may come from a lead created last month." });
  out.push({ id: "missing_data", text: "The data has nothing on competitors, pricing, incentives, staffing or lead response time. Any of them may be behind a change; this data cannot confirm or rule them out." });
  return out;
}
