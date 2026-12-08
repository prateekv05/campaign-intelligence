import type { Context, Metrics, Ratio } from "@/lib/metrics";
import { RULE_TEXT, type FunnelMove } from "@/lib/metrics";
import { isSmallSample, MIN_EVENTS, pctChange, type WhyReport } from "@/lib/why";

export type Unit = "usd" | "count" | "rate" | "ratio" | "pct_change" | "share";

// One computed number the model may quote. `value` is full precision; the verifier handles display rounding.
export interface Fact { label: string; value: Ratio; unit: Unit; period?: string }

export interface EvidenceBundle {
  period: string;
  comparison_period: string;
  note: string;
  facts: Record<string, Fact>; // id -> fact; the only numbers the model is allowed to use
  small_sample: string[]; // fact ids built on fewer than 10 events
  campaigns: Record<string, { name: string; channel: string }>; // id -> label, so ids can be read
  channels: Record<string, string>; // id slug -> channel name
  opportunities: { rule: string; subject: string; evidence_ids: string[] }[]; // rules that fired (docs/PRD.md); numbers are in facts
  // Largest relative fall in a step rate per scope (docs/METRICS.md). Groups say where to look, not why.
  funnel_moves: { scope: string; result: FunnelMove["status"]; steps: { step: string; group: string }[]; evidence_ids: string[] }[];
  unknowns: string[]; // plain-language gaps, computed from the data
  shares_available: boolean;
}

const METRIC_LABELS: [keyof Metrics, string, Unit][] = [
  ["spend", "Spend", "usd"], ["leads", "Leads", "count"], ["qualified", "Qualified leads", "count"],
  ["appointments", "Appointments", "count"], ["shown", "Shown", "count"], ["sales", "Attributed sales", "count"],
  ["cost_per_lead", "Cost per lead", "usd"], ["cost_per_qualified_lead", "Cost per qualified lead", "usd"],
  ["cost_per_sale", "Cost per sale", "usd"], ["qualification_rate", "Qualification rate", "rate"],
  ["appointment_rate", "Appointment rate", "rate"], ["show_rate", "Show rate", "rate"], ["close_rate", "Close rate", "rate"],
  ["attributed_gross_profit", "Attributed gross profit", "usd"], ["gross_profit_per_sale", "Gross profit per sale", "usd"],
  ["gross_profit_per_ad_dollar", "Gross profit per ad dollar", "usd"],
];

const GROSS_PROFIT_KEYS = ["attributed_gross_profit", "gross_profit_per_sale", "gross_profit_per_ad_dollar"];

const slug = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

// Every difference and percent change is precomputed here so the model never has to calculate (CLAUDE.md rule 1).
export function buildBundle(report: WhyReport, ctx: Context): EvidenceBundle {
  const facts: Record<string, Fact> = {};
  const add = (id: string, label: string, value: Ratio, unit: Unit, period?: string): void => {
    facts[id] = period === undefined ? { label, value, unit } : { label, value, unit, period };
  };
  const { month, compare_month: cm } = report;

  for (const r of report.changes) {
    const [, label, unit] = METRIC_LABELS.find(([k]) => k === r.key) ?? [r.key, r.label, "usd" as Unit];
    add(`total.${month}.${r.key}`, label, r.new, unit, month);
    add(`total.${cm}.${r.key}`, label, r.old, unit, cm);
    add(`change.${r.key}.diff`, `${label}, change (${month} minus ${cm})`, r.diff, unit);
    add(`change.${r.key}.pct`, `${label}, percent change`, r.pct_change, "pct_change");
  }

  for (const f of report.factors) {
    add(`factor.${f.key}.${month}`, f.label, f.new, "ratio", month);
    add(`factor.${f.key}.${cm}`, f.label, f.old, "ratio", cm);
    add(`factor.${f.key}.share`, `${f.label}, share of the change in cost per sale`, f.share, "share");
  }

  const campaigns: EvidenceBundle["campaigns"] = {};
  for (const c of report.campaigns) {
    campaigns[c.campaign_id] = { name: c.campaign_name, channel: c.channel };
    for (const [k, label, unit] of METRIC_LABELS) {
      if (k === "cost_per_sale") continue; // too few sales per campaign; the UI does not show it either
      add(`campaign.${c.campaign_id}.${month}.${k}`, `${c.campaign_name}: ${label}`, c.new[k], unit, month);
      add(`campaign.${c.campaign_id}.${cm}.${k}`, `${c.campaign_name}: ${label}`, c.old[k], unit, cm);
    }
    add(`campaign.${c.campaign_id}.spend_change`, `${c.campaign_name}: spend change`, c.spend_change, "usd");
    add(`campaign.${c.campaign_id}.spend_change_share`, `${c.campaign_name}: share of total spend change`, c.spend_change_share, "share");
    add(`campaign.${c.campaign_id}.cpql_change_pct`, `${c.campaign_name}: cost per qualified lead, percent change`, c.cpql_change_pct, "pct_change");
  }

  const channels: EvidenceBundle["channels"] = {};
  const smallChannel: string[] = [];
  const smallGross = (prefix: string): string[] => GROSS_PROFIT_KEYS.flatMap((k) => [`${prefix}.${month}.${k}`, `${prefix}.${cm}.${k}`]);
  for (const [name, n] of Object.entries(report.new.by_channel)) {
    const o = report.old.by_channel[name];
    if (!o) continue;
    const id = slug(name);
    channels[id] = name;
    for (const [k, label, unit] of METRIC_LABELS) {
      add(`channel.${id}.${month}.${k}`, `${name}: ${label}`, n[k], unit, month);
      add(`channel.${id}.${cm}.${k}`, `${name}: ${label}`, o[k], unit, cm);
    }
    add(`channel.${id}.spend_change`, `${name}: spend change`, n.spend - o.spend, "usd");
    add(`channel.${id}.spend_change_pct`, `${name}: spend, percent change`, pctChange(o.spend, n.spend), "pct_change");
    if (isSmallSample([o.sales, n.sales])) smallChannel.push(`channel.${id}.${month}.cost_per_sale`, `channel.${id}.${month}.close_rate`, ...smallGross(`channel.${id}`));
  }

  for (const [m, p] of [[month, report.new], [cm, report.old]] as const) {
    add(`unattributed.${m}.leads`, "Leads with no campaign", p.unattributed.leads, "count", m);
    add(`unattributed.${m}.leads_status_blank`, "Attributed leads with no CRM status", p.unattributed.leads_status_blank, "count", m);
    add(`unattributed.${m}.sales`, "Sales not linked to a campaign", p.unattributed.sales, "count", m);
    add(`unattributed.${m}.gross_profit`, "Gross profit on sales not linked to a campaign", p.unattributed.gross_profit, "usd", m);
  }
  // Bounds on the qualification rate if blank statuses were all unqualified / all qualified.
  const n = report.new.total;
  const blank = report.new.unattributed.leads_status_blank;
  add(`status_blank.${month}.rate_low`, "Lowest possible qualification rate", n.leads === 0 ? null : n.qualified / n.leads, "rate", month);
  add(`status_blank.${month}.rate_high`, "Highest possible qualification rate", n.leads === 0 ? null : (n.qualified + blank) / n.leads, "rate", month);

  for (const row of ctx.data.inventory) {
    if (row.month !== month && row.month !== cm) continue;
    add(`inventory.${row.month}.${slug(row.model)}`, `Units available, ${row.model}`, row.units_available, "count", row.month);
  }

  // Vehicles sold counts every sale, attributed or not; "Attributed sales" above counts only those tied to a campaign.
  for (const [m, models] of [[month, report.models_new], [cm, report.models_old]] as const) {
    add(`vehicles_sold.${m}`, "All vehicles sold (attributed or not)", models.reduce((sum, x) => sum + x.units_sold, 0), "count", m);
    for (const x of models) {
      add(`model.${slug(x.model)}.${m}.units_sold`, `${x.model}: vehicles sold (attributed or not)`, x.units_sold, "count", m);
      add(`model.${slug(x.model)}.${m}.leads_interest`, `${x.model}: attributed leads asking about it`, x.leads_interest, "count", m);
    }
  }
  for (const x of report.models_new) {
    const o = report.models_old.find((y) => y.model === x.model);
    add(`inventory.${slug(x.model)}.pct_change`, `Units available, ${x.model}, percent change`, pctChange(o?.units_available ?? null, x.units_available), "pct_change");
  }

  // Each opportunity's source numbers get their own ids, so the model can cite the rule without computing anything.
  const opportunities = report.opportunities.slice(0, 3).map((op, i) => {
    const ids = op.numbers.map((num) => {
      const id = `opportunity.${i + 1}.${slug(num.label)}${num.period ? `.${num.period}` : ""}`;
      add(id, `${op.subject}: ${num.label}`, num.value, num.unit, num.period);
      return id;
    });
    return { rule: RULE_TEXT[op.rule], subject: op.subject, evidence_ids: ids };
  });

  add("funnel.min_events", "Events needed in a step's denominator before it is compared", MIN_EVENTS, "count");
  const smallFunnel: string[] = [];
  // `prefix` is where this scope's monthly rates already live ("total", "channel.x", "campaign.C01").
  const funnelEntry = (prefix: string, name: string, move: FunnelMove): EvidenceBundle["funnel_moves"][number] => {
    const evidence_ids = move.steps.flatMap((s) => {
      const id = `funnel.${prefix}.${s.key}.pct`;
      add(id, `${name}: ${s.label}, percent change`, s.change, "pct_change");
      const ids = [id, `${prefix}.${month}.${s.key}`, `${prefix}.${cm}.${s.key}`];
      if (s.small_sample) smallFunnel.push(...ids);
      return ids;
    });
    return { scope: prefix, result: move.status, steps: move.steps.map((s) => ({ step: s.label, group: s.group })), evidence_ids };
  };
  const funnel_moves = [
    funnelEntry("total", "All attributed", report.funnel.total),
    ...Object.entries(report.funnel.by_channel).map(([name, move]) => funnelEntry(`channel.${slug(name)}`, name, move)),
    ...report.campaigns.flatMap((c) => {
      const move = report.funnel.by_campaign[c.campaign_id];
      return move ? [funnelEntry(`campaign.${c.campaign_id}`, c.campaign_name, move)] : [];
    }),
  ];

  const small_sample = [
    ...report.changes.filter((c) => c.small_sample).flatMap((c) => [`total.${month}.${c.key}`, `total.${cm}.${c.key}`, `change.${c.key}.pct`]),
    ...report.factors.filter((f) => f.small_sample).map((f) => `factor.${f.key}.share`),
    ...report.campaigns.flatMap((c) => [
      ...(c.small_sample_cpql ? [`campaign.${c.campaign_id}.cpql_change_pct`] : []),
      ...(c.small_sample_sales ? [`campaign.${c.campaign_id}.${month}.sales`, ...smallGross(`campaign.${c.campaign_id}`)] : []),
    ]),
    ...smallChannel,
    ...smallFunnel,
  ].filter((id) => id in facts);

  return {
    period: month, comparison_period: cm,
    note: "Synthetic data for a fictional dealership. Rates are activity ratios within each month, not cohorts. Attribution is single-source.",
    facts, small_sample, campaigns, channels, opportunities, funnel_moves,
    unknowns: report.unknowns.map((u) => u.text),
    shares_available: report.decomposition.shares_available,
  };
}
