import { Info } from "@/components/Info";
import { count, money, monthLabel, pct, signedPct } from "@/lib/format";
import { funnelLine, type ChangeRow, type WhyReport } from "@/lib/why";
import { SmallSample } from "./parts";

function show(kind: ChangeRow["kind"], v: number | null, key: string): string {
  if (kind === "count") return count(v);
  if (kind === "rate") return pct(v);
  return money(v, key === "spend" || key === "attributed_gross_profit" ? 0 : 2);
}

function diffText(r: ChangeRow): string {
  if (r.diff === null) return "not available";
  if (r.kind === "rate") return `${r.diff >= 0 ? "+" : "-"}${Math.abs(r.diff * 100).toFixed(1)} pts`;
  return `${r.diff >= 0 ? "+" : "-"}${show(r.kind, Math.abs(r.diff), r.key)}`;
}

export function WhatChanged({ report }: { report: WhyReport }) {
  const d = report.decomposition;
  const o = monthLabel(report.compare_month);
  const n = monthLabel(report.month);
  return (
    <div className="space-y-3">
      <p>
        Cost per sale was <strong>{money(d.cost_per_sale_new)}</strong> in {n}, against <strong>{money(d.cost_per_sale_old)}</strong> in {o}
        {" "}({signedPct(d.cost_per_sale_change_pct)}). Spend {money(report.new.total.spend)} over {count(report.new.total.sales)} attributed sales, versus{" "}
        {money(report.old.total.spend)} over {count(report.old.total.sales)}.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-slate-600">
              <th className="py-1 pr-3">Metric</th><th className="pr-3 text-right">{o}</th><th className="pr-3 text-right">{n}</th>
              <th className="pr-3 text-right">Change</th><th className="pr-3 text-right">%</th><th>Based on</th>
            </tr>
          </thead>
          <tbody>
            {report.changes.map((r) => (
              <tr key={r.key} className="border-b border-slate-100">
                <td className="py-1 pr-3">{r.label}<Info term={r.key} label={r.label} />{r.small_sample && <SmallSample />}</td>
                <td className="pr-3 text-right tabular-nums">{show(r.kind, r.old, r.key)}</td>
                <td className="pr-3 text-right tabular-nums">{show(r.kind, r.new, r.key)}</td>
                <td className="pr-3 text-right tabular-nums">{diffText(r)}</td>
                <td className="pr-3 text-right tabular-nums">{r.kind === "rate" ? "" : signedPct(r.pct_change)}</td>
                <td className="text-slate-600">{r.records_new === null ? r.basis : `${count(r.records_old)} → ${count(r.records_new)} ${r.basis}`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm">
        <strong>Where the funnel moved</strong><Info term="funnel_move" label="Where the funnel moved" />: {funnelLine(report.funnel.total)}
        {report.funnel.total.steps.some((s) => s.key === "qualification_rate") && report.new.unattributed.leads_status_blank > 0 &&
          " Some leads have no CRM status, so part of this fall may be missing data."}
      </p>
      <p className="text-sm text-slate-600">
        These are activity ratios within each month, not a cohort followed over time: a sale this month may come from a lead created earlier.
        Only attributed sales are counted; {report.new.unattributed.sales} unattributed sales in {n} are not, nor is their {money(report.new.unattributed.gross_profit)} of gross profit.
        Gross profit excludes other costs. SEO and marketplace spend are program fees, not auction spend.
      </p>
    </div>
  );
}
