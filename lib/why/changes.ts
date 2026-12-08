import type { Metrics, Ratio } from "@/lib/metrics";
import { isSmallSample } from "./sample";

export type RowKind = "money" | "count" | "rate";

export interface ChangeRow {
  key: keyof Metrics;
  label: string;
  kind: RowKind;
  old: Ratio;
  new: Ratio;
  diff: Ratio; // new - old (for rates: percentage points as a fraction)
  pct_change: Ratio; // fraction; null when the old value is 0 or unavailable
  basis: string; // what the record count counts, e.g. "sales"
  records_old: number | null;
  records_new: number | null;
  small_sample: boolean;
}

// den = the event count the metric is built on; num = the other count, when there is one.
interface Def { key: keyof Metrics; label: string; kind: RowKind; den?: keyof Metrics; num?: keyof Metrics }

const DEFS: Def[] = [
  { key: "spend", label: "Spend", kind: "money" },
  { key: "leads", label: "Leads", kind: "count", den: "leads" },
  { key: "qualified", label: "Qualified leads", kind: "count", den: "qualified" },
  { key: "appointments", label: "Appointments", kind: "count", den: "appointments" },
  { key: "shown", label: "Shown", kind: "count", den: "shown" },
  { key: "sales", label: "Attributed sales", kind: "count", den: "sales" },
  { key: "cost_per_lead", label: "Cost per lead", kind: "money", den: "leads" },
  { key: "cost_per_qualified_lead", label: "Cost per qualified lead", kind: "money", den: "qualified" },
  { key: "cost_per_sale", label: "Cost per sale", kind: "money", den: "sales" },
  { key: "qualification_rate", label: "Qualification rate", kind: "rate", num: "qualified", den: "leads" },
  { key: "appointment_rate", label: "Appointment rate", kind: "rate", num: "appointments", den: "qualified" },
  { key: "show_rate", label: "Show rate", kind: "rate", num: "shown", den: "appointments" },
  { key: "close_rate", label: "Close rate", kind: "rate", num: "sales", den: "shown" },
  { key: "attributed_gross_profit", label: "Attributed gross profit", kind: "money", den: "sales" },
  { key: "gross_profit_per_sale", label: "Gross profit per sale", kind: "money", den: "sales" },
  { key: "gross_profit_per_ad_dollar", label: "Gross profit per ad dollar", kind: "money", den: "sales" },
];

export function pctChange(oldV: Ratio, newV: Ratio): Ratio {
  return oldV === null || newV === null || oldV === 0 ? null : newV / oldV - 1;
}

export function changeRows(oldM: Metrics, newM: Metrics): ChangeRow[] {
  return DEFS.map((d) => {
    const o = oldM[d.key] as Ratio;
    const n = newM[d.key] as Ratio;
    const counts = [d.den, d.num].filter((k): k is keyof Metrics => k !== undefined).flatMap((k) => [oldM[k] as number, newM[k] as number]);
    return {
      key: d.key, label: d.label, kind: d.kind,
      old: o, new: n,
      diff: o === null || n === null ? null : n - o,
      pct_change: pctChange(o, n),
      basis: d.den ?? "ad spend rows",
      records_old: d.den ? (oldM[d.den] as number) : null,
      records_new: d.den ? (newM[d.den] as number) : null,
      small_sample: isSmallSample(counts),
    };
  });
}
