import { money, monthLabel } from "@/lib/format";
import type { CampaignEvidence, WhyReport } from "./build";

export interface Experiment {
  campaign_id: string | null;
  hypothesis: string;
  change: string;
  owner: string;
  duration: string;
  success_measure: string;
  guardrail: string;
  stop_rule: string;
  comparison: string;
  notes: string[];
}

// One variable per channel family. These are starting points for the account manager to confirm, not findings.
const CHANGE_BY_CHANNEL: Record<string, string> = {
  "Google Ads": "Add a reviewed negative-keyword list and change nothing else (bids, budget, ads and match types stay as they are).",
  "Meta Ads": "Add one qualifying question to the lead form and change nothing else (audience, budget and creative stay as they are).",
};

// Rule, not judgment: among campaigns whose cost per qualified lead is not a small sample,
// pick the one whose cost per qualified lead rose the most in dollars.
export function pickCampaign(report: WhyReport): CampaignEvidence | null {
  const rise = (c: CampaignEvidence): number | null =>
    c.old.cost_per_qualified_lead === null || c.new.cost_per_qualified_lead === null ? null : c.new.cost_per_qualified_lead - c.old.cost_per_qualified_lead;
  const eligible = report.campaigns.filter((c) => !c.small_sample_cpql && (rise(c) ?? 0) > 0);
  eligible.sort((a, b) => (rise(b) ?? 0) - (rise(a) ?? 0));
  return eligible[0] ?? null;
}

export function buildExperiment(report: WhyReport): Experiment {
  const c = pickCampaign(report);
  const notes = ["Duration and volume are proposals to agree with the client before starting, not recommendations derived from the data."];
  if (report.new.unattributed.leads_status_blank > 0) {
    notes.push("Fix blank CRM statuses first: cost per qualified lead cannot be read reliably while statuses are missing.");
  }
  if (c === null) {
    return {
      campaign_id: null,
      hypothesis: "No campaign has a cost per qualified lead that rose on a large enough sample, so this data does not point to one campaign to test.",
      change: "Choose one campaign and one variable once more data or a clearer signal is available.",
      owner: "Account manager (assign a name)",
      duration: "To be set before starting",
      success_measure: "Cost per qualified lead on the chosen campaign",
      guardrail: "Total qualified leads and appointments do not fall by more than an agreed amount.",
      stop_rule: "To be set before starting",
      comparison: "Split test where the ad platform allows it; otherwise before/after, labelled weak.",
      notes,
    };
  }
  const base = c.new.cost_per_qualified_lead;
  return {
    campaign_id: c.campaign_id,
    hypothesis: `If we change one variable on ${c.campaign_name}, its cost per qualified lead (${money(base, 2)} in ${monthLabel(report.month)}, up from ${money(c.old.cost_per_qualified_lead, 2)}) may come down. This test checks that; it does not assume the cause.`,
    change: CHANGE_BY_CHANNEL[c.channel] ?? "Change one targeting or creative variable on this campaign only, chosen by the account manager.",
    owner: "Account manager (assign a name)",
    duration: "Four weeks, and not before at least 30 qualified leads have been recorded on the campaign (proposed)",
    success_measure: `Cost per qualified lead on ${c.campaign_name} below ${money(c.old.cost_per_qualified_lead, 2)} (the ${monthLabel(report.compare_month)} level). Sales are too few to read quickly.`,
    guardrail: "Account-wide qualified leads and appointments do not fall by more than an agreed amount.",
    stop_rule: "Roll back if, at the halfway point, cost per qualified lead is higher than before the change, or qualified leads fall below the agreed floor.",
    comparison: "Split test where the platform allows it; otherwise before/after, labelled weak (season, inventory and incentives also moved).",
    notes,
  };
}
