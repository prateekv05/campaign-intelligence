"use client";
import { useState } from "react";
import { DEFAULT_ELASTICITY, RANGE_ELASTICITY, simulate, simulateRange, type Baseline, type Outcome } from "@/lib/metrics/simulator";
import { isSmallSample } from "@/lib/why/sample";
import { count, money, monthLabel } from "@/lib/format";
import type { Decision } from "@/lib/decisions/log";
import { SmallSample } from "@/components/why/parts";
import { DecisionForm } from "./DecisionForm";

export interface SimulatorCampaign { id: string; name: string; base: Baseline }

// Projected counts are expected values, so they are shown with one decimal.
const expected = (v: number): string => v.toLocaleString("en-US", { maximumFractionDigits: 1 });

const ROWS: { key: keyof Outcome; label: string; format: (v: number | null) => string }[] = [
  { key: "spend", label: "Spend", format: (v) => money(v) },
  { key: "leads", label: "Leads", format: (v) => (v === null ? count(v) : expected(v)) },
  { key: "qualified", label: "Qualified leads", format: (v) => (v === null ? count(v) : expected(v)) },
  { key: "appointments", label: "Appointments", format: (v) => (v === null ? count(v) : expected(v)) },
  { key: "sales", label: "Attributed sales", format: (v) => (v === null ? count(v) : expected(v)) },
  { key: "cost_per_lead", label: "Cost per lead", format: (v) => money(v, 2) },
  { key: "cost_per_qualified_lead", label: "Cost per qualified lead", format: (v) => money(v, 2) },
  { key: "cost_per_sale", label: "Cost per sale", format: (v) => money(v, 2) },
];

export function BudgetSimulator({ month, campaigns, onRecorded }: { month: string; campaigns: SimulatorCampaign[]; onRecorded: (d: Decision) => void }) {
  const [spend, setSpend] = useState<Record<string, string>>({});
  const [e, setE] = useState(DEFAULT_ELASTICITY);

  // An untouched or invalid box means "same as the baseline month".
  const parsed = (c: SimulatorCampaign): number | null => {
    const text = spend[c.id];
    if (text === undefined) return c.base.spend;
    const n = text.trim() === "" ? NaN : Number(text);
    return Number.isFinite(n) && n >= 0 ? n : null;
  };
  const invalid = campaigns.some((c) => parsed(c) === null);
  const scenarios = campaigns.map((c) => ({ id: c.id, base: c.base, newSpend: parsed(c) ?? c.base.spend }));
  const changed = campaigns.filter((c) => spend[c.id] !== undefined && parsed(c) !== null && parsed(c) !== c.base.spend);
  const { total, rows } = simulate(scenarios, e);
  const range = simulateRange(scenarios);

  const detail = [
    ...changed.map((c) => `${c.name}: spend ${money(c.base.spend)} to ${money(parsed(c))}`),
    `Assumed elasticity ${e}. Projected account cost per sale ${money(total.projected?.cost_per_sale ?? null, 2)}, from ${money(total.baseline.cost_per_sale, 2)} in ${monthLabel(month)} (projection, not a forecast).`,
  ];

  return (
    <div className="space-y-4 text-sm">
      <p className="rounded bg-amber-50 p-3 text-amber-900">
        Projection based on assumptions, not a forecast. Leads are assumed to move as (new spend / old spend) ^ e. The value of e is an assumption, not estimated from this data. All rates after the lead are held at their {monthLabel(month)} level.
      </p>
      <table className="w-full">
        <caption className="sr-only">Monthly spend by campaign, baseline and proposed</caption>
        <thead>
          <tr className="text-left">
            <th scope="col" className="py-1">Campaign</th>
            <th scope="col" className="text-right">{monthLabel(month)} spend</th>
            <th scope="col" className="text-right">Proposed spend ($)</th>
            <th scope="col" className="text-right">Projected leads</th>
          </tr>
        </thead>
        <tbody>
          {campaigns.map((c, i) => (
            <tr key={c.id} className="border-t border-slate-200">
              <th scope="row" className="py-1 text-left font-normal">
                {c.name}
                {isSmallSample([c.base.leads, c.base.sales]) && <SmallSample />}
              </th>
              <td className="text-right tabular-nums">{money(c.base.spend)}</td>
              <td className="text-right">
                <input
                  type="number" min={0} step={100} aria-label={`Proposed spend for ${c.name}`} aria-invalid={parsed(c) === null}
                  value={spend[c.id] ?? String(Math.round(c.base.spend * 100) / 100)}
                  onChange={(ev) => setSpend({ ...spend, [c.id]: ev.target.value })}
                  className="w-28 rounded border border-slate-300 px-2 py-0.5 text-right aria-invalid:border-red-600"
                />
              </td>
              <td className="text-right tabular-nums">{rows[i]?.projected ? expected(rows[i].projected.leads) : "not available"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {invalid && <p role="alert" className="text-red-800">Enter spend as a number of 0 or more. Invalid boxes are treated as unchanged.</p>}
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="elasticity">Elasticity e: <strong>{e.toFixed(1)}</strong></label>
        <input id="elasticity" type="range" min={0.1} max={1.2} step={0.1} value={e} onChange={(ev) => setE(Number(ev.target.value))} />
        <button type="button" onClick={() => { setSpend({}); setE(DEFAULT_ELASTICITY); }} className="rounded border border-slate-300 px-3 py-1">Reset</button>
      </div>
      <table className="w-full">
        <caption className="pb-1 text-left font-medium">Account totals, attributed records only</caption>
        <thead>
          <tr className="text-left">
            <th scope="col" className="py-1">Measure</th>
            <th scope="col" className="text-right">{monthLabel(month)}</th>
            <th scope="col" className="text-right">Projected (e = {e.toFixed(1)})</th>
            <th scope="col" className="text-right">Range (e = {RANGE_ELASTICITY[0].toFixed(1)} to {RANGE_ELASTICITY[1].toFixed(1)})</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map((r) => {
            const band = range[r.key];
            return (
              <tr key={r.key} className="border-t border-slate-200">
                <th scope="row" className="py-1 text-left font-normal">{r.label}</th>
                <td className="text-right tabular-nums">{r.format(total.baseline[r.key])}</td>
                <td className="text-right tabular-nums">{r.format(total.projected?.[r.key] ?? null)}</td>
                <td className="text-right tabular-nums">{!band ? "not available" : r.format(band[0]) === r.format(band[1]) ? r.format(band[0]) : `${r.format(band[0])} to ${r.format(band[1])}`}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {isSmallSample([total.baseline.sales]) && <p><SmallSample /> The account has few attributed sales, so cost per sale can swing widely by chance.</p>}
      <h3 className="font-semibold">Decide on this scenario</h3>
      {changed.length === 0 && <p className="text-slate-600">Change at least one budget to record a decision.</p>}
      <DecisionForm
        id="budget-reason" disabled={changed.length === 0 || invalid} onRecorded={onRecorded}
        subject={{
          kind: "budget", month, detail,
          campaign_id: changed.length === 1 ? changed[0]!.id : null,
          title: changed.length === 1 ? `Budget change: ${changed[0]!.name}` : `Budget change: ${changed.length} campaigns`,
        }}
      />
    </div>
  );
}
