import { Info } from "@/components/Info";
import { count, money, pct } from "@/lib/format";
import type { Metrics } from "@/lib/metrics";
import { MIN_EVENTS } from "@/lib/why";
import { SmallSample } from "@/components/why/parts";

export interface MetricsRow { id: string; name: string; note?: string; m: Metrics }

// Spend and funnel counts for one month, one row per channel or campaign. Ratios built on fewer than 10 events are flagged.
export function MetricsTable({ rows, total, caption }: { rows: MetricsRow[]; total: Metrics; caption: string }) {
  const all: MetricsRow[] = [...rows, { id: "_total", name: "All attributed", m: total }];
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b text-left text-slate-600">
            <th className="py-1 pr-3">Name</th>
            <th className="pr-3 text-right">Spend<Info term="spend" label="Spend" /></th><th className="pr-3 text-right">Leads<Info term="leads" label="Leads" /></th><th className="pr-3 text-right">Qualified<Info term="qualified" label="Qualified" /></th>
            <th className="pr-3 text-right">Appts<Info term="appointments" label="Appts" /></th><th className="pr-3 text-right">Shown<Info term="shown" label="Shown" /></th><th className="pr-3 text-right">Sales<Info term="sales" label="Sales" /></th>
            <th className="pr-3 text-right">Cost / qualified lead<Info term="cost_per_qualified_lead" label="Cost / qualified lead" /></th><th className="pr-3 text-right">Cost / sale<Info term="cost_per_sale" label="Cost / sale" /></th><th className="text-right">Qual. rate<Info term="qualification_rate" label="Qual. rate" /></th>
          </tr>
        </thead>
        <tbody>
          {all.map(({ id, name, note, m }) => (
            <tr key={id} className={`border-b border-slate-100 ${id === "_total" ? "font-semibold" : ""}`}>
              <td className="py-1 pr-3">{name}{note && <span className="block text-xs font-normal text-slate-500">{note}</span>}</td>
              <td className="pr-3 text-right tabular-nums">{money(m.spend)}</td>
              <td className="pr-3 text-right tabular-nums">{count(m.leads)}</td>
              <td className="pr-3 text-right tabular-nums">{count(m.qualified)}</td>
              <td className="pr-3 text-right tabular-nums">{count(m.appointments)}</td>
              <td className="pr-3 text-right tabular-nums">{count(m.shown)}</td>
              <td className="pr-3 text-right tabular-nums">{count(m.sales)}</td>
              <td className="pr-3 text-right tabular-nums">{money(m.cost_per_qualified_lead, 2)}{m.qualified < MIN_EVENTS && <SmallSample />}</td>
              <td className="pr-3 text-right tabular-nums">{money(m.cost_per_sale, 2)}{m.sales < MIN_EVENTS && <SmallSample />}</td>
              <td className="text-right tabular-nums">{pct(m.qualification_rate)}{m.leads < MIN_EVENTS && <SmallSample />}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
