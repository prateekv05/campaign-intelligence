import { count, money, signedPct } from "@/lib/format";
import type { ChangeRow } from "@/lib/why";
import { SmallSample } from "@/components/why/parts";

const KEYS = ["spend", "leads", "sales", "cost_per_sale"];

// Headline numbers for the selected month. No good/bad colouring: whether a rise is good depends on the metric and context.
export function KpiTiles({ changes, compareLabel }: { changes: ChangeRow[]; compareLabel: string }) {
  const rows = KEYS.flatMap((k) => changes.filter((c) => c.key === k));
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {rows.map((c) => (
        <div key={c.key} className="rounded border border-slate-200 p-3">
          <dt className="text-sm text-slate-600">{c.label}</dt>
          <dd className="text-2xl font-semibold tabular-nums">{c.kind === "money" ? money(c.new) : count(c.new)}</dd>
          <dd className="text-sm text-slate-600">
            {signedPct(c.pct_change)} vs {compareLabel}
            {c.small_sample && <SmallSample />}
          </dd>
        </div>
      ))}
    </dl>
  );
}
