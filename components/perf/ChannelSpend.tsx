import { Info } from "@/components/Info";
import { money } from "@/lib/format";

export interface ChannelRow { label: string; old: number | null; new: number }

// Bar length is relative to the biggest channel. It is layout only; the figures are the ones shown.
export function ChannelSpend({ rows, compareLabel }: { rows: ChannelRow[]; compareLabel: string }) {
  const sorted = [...rows].sort((a, b) => b.new - a.new);
  const max = sorted[0]?.new || 1;
  return (
    <div className="card">
      <h2 className="font-medium">Spend by channel<Info term="chart_channel" label="Spend by channel" /></h2>
      <p className="text-xs text-slate-600">SEO and marketplace spend are program fees, not auction spend.</p>
      <ul className="divide-y divide-slate-100">
        {sorted.map((r) => (
          <li key={r.label} className="py-2 text-sm">
            <div className="flex justify-between gap-2"><span>{r.label}</span><strong className="tabular-nums">{money(r.new)}</strong></div>
            <div className="my-1 h-1.5 rounded-full bg-canvas"><div className="h-full rounded-full bg-coral" style={{ width: `${(r.new / max) * 100}%` }} /></div>
            <p className="text-xs text-slate-500">{money(r.old)} in {compareLabel}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
