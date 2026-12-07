import { safeDiv, type Ratio } from "./metrics";
import type { ModelMonth } from "./models";
import type { PeriodReport } from "./report";

// docs/PRD.md "Opportunity detection": fixed rules, not model judgment. Thresholds live here so they are easy to explain.
export const CPQL_RISE = 0.25; // rule 1: cost per qualified lead up more than 25%
export const MIN_LEAD_SHARE = 0.1; // rule 2: at least 10% of the account's leads...
export const QUAL_RATE_FACTOR = 0.7; // ...and a qualification rate below 70% of the account rate
export const INVENTORY_DROP = 0.4; // rule 3: units available down more than 40%
export const MAX_OPPORTUNITIES = 3;
const MIN_EVENTS = 10; // same threshold as the "small sample" flag elsewhere (docs/PRD.md)

export type RuleId = "cpql_rise" | "low_qualification" | "low_inventory";

export const RULE_TEXT: Record<RuleId, string> = {
  cpql_rise: "Cost per qualified lead rose more than 25% month over month.",
  low_qualification: "At least 10% of the account's leads, with a qualification rate below 70% of the account rate.",
  low_inventory: "Units available fell more than 40% while the model still has campaign spend or lead interest.",
};

export type SourceUnit = "usd" | "count" | "rate" | "pct_change";
export interface SourceNumber { label: string; value: Ratio; unit: SourceUnit; period?: string }

export interface Opportunity {
  rule: RuleId;
  subject_kind: "campaign" | "model";
  subject_id: string; // campaign id or model name
  subject: string; // display name
  spend_at_stake: number; // the month's spend tied to the subject; used only for ranking
  spend_basis: string; // how spend_at_stake was measured
  numbers: SourceNumber[]; // the source numbers behind the rule, so the card can be checked
  small_sample: boolean;
}

const rise = (o: Ratio, n: Ratio): Ratio => (o === null || n === null || o === 0 ? null : n / o - 1);

// Every rule that fires, ranked by spend at stake (largest first).
export function detectOpportunities(
  oldR: PeriodReport, newR: PeriodReport, oldModels: ModelMonth[], newModels: ModelMonth[], month: string, compare: string,
): Opportunity[] {
  const out: Opportunity[] = [];
  const campaignBasis = "the campaign's spend this month";

  for (const [id, n] of Object.entries(newR.by_campaign)) {
    const o = oldR.by_campaign[id];
    if (!o) continue;

    // Rule 1
    const change = rise(o.cost_per_qualified_lead, n.cost_per_qualified_lead);
    if (change !== null && change > CPQL_RISE) {
      out.push({
        rule: "cpql_rise", subject_kind: "campaign", subject_id: id, subject: n.campaign_name,
        spend_at_stake: n.spend, spend_basis: campaignBasis,
        numbers: [
          { label: "Cost per qualified lead", value: o.cost_per_qualified_lead, unit: "usd", period: compare },
          { label: "Cost per qualified lead", value: n.cost_per_qualified_lead, unit: "usd", period: month },
          { label: "Change", value: change, unit: "pct_change" },
          { label: "Qualified leads", value: o.qualified, unit: "count", period: compare },
          { label: "Qualified leads", value: n.qualified, unit: "count", period: month },
        ],
        small_sample: o.qualified < MIN_EVENTS || n.qualified < MIN_EVENTS,
      });
    }

    // Rule 2 (this month only). Blank CRM statuses count as not qualified here, as in every qualification rate.
    const share = safeDiv(n.leads, newR.total.leads);
    const accountRate = newR.total.qualification_rate;
    if (share !== null && share >= MIN_LEAD_SHARE && n.qualification_rate !== null && accountRate !== null
      && n.qualification_rate < QUAL_RATE_FACTOR * accountRate) {
      out.push({
        rule: "low_qualification", subject_kind: "campaign", subject_id: id, subject: n.campaign_name,
        spend_at_stake: n.spend, spend_basis: campaignBasis,
        numbers: [
          { label: "Share of account leads", value: share, unit: "rate", period: month },
          { label: "Qualification rate", value: n.qualification_rate, unit: "rate", period: month },
          { label: "Account qualification rate", value: accountRate, unit: "rate", period: month },
          { label: "Leads", value: n.leads, unit: "count", period: month },
          { label: "Leads with blank CRM status", value: n.unknown_status, unit: "count", period: month },
        ],
        small_sample: n.leads < MIN_EVENTS,
      });
    }
  }

  // Rule 3
  for (const n of newModels) {
    const o = oldModels.find((m) => m.model === n.model);
    const change = rise(o?.units_available ?? null, n.units_available);
    if (change === null || change >= -INVENTORY_DROP) continue;
    if (n.spend_estimate <= 0 && n.leads_interest <= 0) continue;
    out.push({
      rule: "low_inventory", subject_kind: "model", subject_id: n.model, subject: n.model,
      spend_at_stake: n.spend_estimate,
      spend_basis: `estimate: each campaign's spend this month split by the share of its leads that asked about this model`,
      numbers: [
        { label: "Units available", value: o?.units_available ?? null, unit: "count", period: compare },
        { label: "Units available", value: n.units_available, unit: "count", period: month },
        { label: "Change", value: change, unit: "pct_change" },
        { label: "Attributed leads asking about it", value: n.leads_interest, unit: "count", period: month },
        { label: "Estimated campaign spend", value: n.spend_estimate, unit: "usd", period: month },
      ],
      small_sample: n.leads_interest < MIN_EVENTS,
    });
  }

  return out.sort((a, b) => b.spend_at_stake - a.spend_at_stake);
}

// The top three that fire; fewer if fewer fire (docs/PRD.md).
export const topOpportunities = (all: Opportunity[]): Opportunity[] => all.slice(0, MAX_OPPORTUNITIES);
