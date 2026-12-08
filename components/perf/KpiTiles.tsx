import Link from "next/link";
import { count, money, pct, signedPct } from "@/lib/format";
import type { ChangeRow } from "@/lib/why";
import { SmallSample } from "@/components/why/parts";

const KEYS = ["spend", "leads", "qualified", "sales", "cost_per_lead", "qualification_rate", "show_rate", "attributed_gross_profit", "gross_profit_per_ad_dollar"];

const value = (c: ChangeRow, v: number | null) => (c.kind === "money" ? money(v, c.key === "gross_profit_per_ad_dollar" ? 2 : 0) : c.kind === "rate" ? pct(v) : count(v));

interface Props { changes: ChangeRow[]; month: string; compareLabel: string; blankStatus: number }

// Headline numbers for the selected month. No good/bad colouring: whether a rise is good depends on the metric and context.
export function KpiTiles({ changes, month, compareLabel, blankStatus }: Props) {
  const hero = changes.find((c) => c.key === "cost_per_sale");
  const rows = KEYS.flatMap((k) => changes.filter((c) => c.key === k));
  return (
    <div className="grid gap-3 lg:grid-cols-[16rem_1fr]">
      {hero && (
        <div className="flex flex-col items-center justify-center gap-2 rounded-2xl bg-linear-to-br from-brand to-brand-light p-4 text-center text-white">
          <p>{hero.label}</p>
          <p className="text-5xl font-bold tracking-tight tabular-nums">{money(hero.new)}</p>
          <p className="text-sm">{signedPct(hero.pct_change)} vs {compareLabel}</p>
          <p className="text-sm">was {money(hero.old)}, on {count(hero.records_new)} attributed sales{hero.small_sample && <SmallSample />}</p>
          <Link href={`/why?month=${month}`} className="w-full rounded-full bg-white/15 py-2 text-sm font-semibold hover:bg-white/25">See why →</Link>
        </div>
      )}
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4 2xl:grid-cols-5">
        {rows.map((c) => (
          <div key={c.key} className="card">
            <dt className="text-sm text-slate-600">{c.label}</dt>
            <dd className="text-2xl font-bold tabular-nums">{value(c, c.new)}</dd>
            <dd className="text-xs text-slate-600">
              {c.kind === "rate" ? `was ${value(c, c.old)}` : signedPct(c.pct_change)}
              {c.small_sample && <SmallSample />}
            </dd>
          </div>
        ))}
        <div className="card">
          <dt className="text-sm text-slate-600">No CRM status</dt>
          <dd className="text-2xl font-bold tabular-nums">{count(blankStatus)}</dd>
          <dd className="text-xs text-amber-900">attributed leads, not recorded</dd>
        </div>
      </dl>
    </div>
  );
}
