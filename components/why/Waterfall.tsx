import { Info } from "@/components/Info";
import { money, monthLabel } from "@/lib/format";
import { waterfall } from "@/lib/metrics";
import type { WhyReport } from "@/lib/why";
import { WaterfallChart, type WaterfallBar } from "./WaterfallChart";

// Shorter than the factor labels so the axis does not overlap; the list below the chart uses the full names.
const SHORT: Record<string, string> = {
  spend_per_lead: "Spend / lead",
  leads_per_qualified: "Leads / qual.",
  qualified_per_appointment: "Qual. / appt",
  appointments_per_show: "Appts / show",
  shown_per_sale: "Shows / sale",
};

export function Waterfall({ report }: { report: WhyReport }) {
  const d = report.decomposition;
  const labels: Record<string, string> = {
    old: monthLabel(report.compare_month),
    new: monthLabel(report.month),
    ...SHORT,
  };
  const bars: WaterfallBar[] = waterfall(d).map((s) => ({
    name: labels[s.key] ?? s.key,
    range: [Math.min(s.from, s.to), Math.max(s.from, s.to)],
    text: s.change === null ? money(s.to) : `${s.change >= 0 ? "+" : "-"}${money(Math.abs(s.change))}`,
    kind: s.change === null ? "total" : s.change >= 0 ? "up" : "down",
  }));
  const fullName = Object.fromEntries(d.factors.map((f) => [SHORT[f.key], f.label]));
  if (bars.length === 0) return null; // Contributors explains why shares are withheld

  return (
    <figure className="space-y-2">
      <figcaption className="text-sm text-slate-600">
        Cost per sale, month to month. Coral steps contributed to a higher cost, green steps to a lower one.
        Dollar steps split the change by each factor&apos;s share: arithmetic accounting, not proof of cause.<Info term="chart_waterfall" label="this chart" />
      </figcaption>
      <div className="overflow-x-auto"><WaterfallChart bars={bars} /></div>
      <ul className="sr-only">{bars.map((b) => <li key={b.name}>{fullName[b.name] ?? b.name}: {b.text}</li>)}</ul>
    </figure>
  );
}
