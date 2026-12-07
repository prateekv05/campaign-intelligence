import { safeDiv, type Ratio } from "./metrics";

// docs/ARCHITECTURE.md "Simulator": new_leads = old_leads x (new_spend / old_spend) ^ e.
// e is an assumption, not an estimate from data. Rates after the lead are held constant.
export const DEFAULT_ELASTICITY = 0.7;
export const RANGE_ELASTICITY = [0.4, 1.0] as const;

export interface Baseline { spend: number; leads: number; qualified: number; appointments: number; shown: number; sales: number }
export interface Outcome extends Baseline { cost_per_lead: Ratio; cost_per_qualified_lead: Ratio; cost_per_sale: Ratio }
export interface Scenario { id: string; base: Baseline; newSpend: number }

export interface Simulation {
  rows: { id: string; baseline: Outcome; projected: Outcome | null }[]; // null: cannot be projected
  total: { baseline: Outcome; projected: Outcome | null };
}

const withCosts = (b: Baseline): Outcome => ({
  spend: b.spend, leads: b.leads, qualified: b.qualified, appointments: b.appointments, shown: b.shown, sales: b.sales,
  cost_per_lead: safeDiv(b.spend, b.leads),
  cost_per_qualified_lead: safeDiv(b.spend, b.qualified),
  cost_per_sale: safeDiv(b.spend, b.sales),
});

// Because downstream rates are constant, every count after spend scales by the same factor as leads.
function project(b: Baseline, newSpend: number, e: number): Outcome | null {
  if (b.spend === 0 && newSpend > 0) return null; // no old spend to scale from
  const k = newSpend === b.spend ? 1 : (newSpend / b.spend) ** e;
  return withCosts({
    spend: newSpend, leads: b.leads * k, qualified: b.qualified * k,
    appointments: b.appointments * k, shown: b.shown * k, sales: b.sales * k,
  });
}

function sum(rows: Baseline[]): Outcome {
  const total: Baseline = { spend: 0, leads: 0, qualified: 0, appointments: 0, shown: 0, sales: 0 };
  for (const r of rows) {
    for (const key of Object.keys(total) as (keyof Baseline)[]) total[key] += r[key];
  }
  return withCosts(total);
}

export function simulate(scenarios: Scenario[], e: number): Simulation {
  const rows = scenarios.map((s) => ({ id: s.id, baseline: withCosts(s.base), projected: project(s.base, s.newSpend, e) }));
  const projected = rows.flatMap((r) => (r.projected ? [r.projected] : []));
  return {
    rows,
    // A total that silently left a campaign out would mislead, so one unknown makes the total unknown.
    total: { baseline: sum(rows.map((r) => r.baseline)), projected: projected.length === rows.length ? sum(projected) : null },
  };
}

export type SimulationRange = Record<keyof Outcome, [number, number] | null>;

// Account totals at both ends of the assumption, ordered low to high.
export function simulateRange(scenarios: Scenario[]): SimulationRange {
  const [a, b] = RANGE_ELASTICITY.map((e) => simulate(scenarios, e).total.projected);
  const keys = Object.keys(sum([])) as (keyof Outcome)[];
  return Object.fromEntries(keys.map((key) => {
    const x = a?.[key] ?? null;
    const y = b?.[key] ?? null;
    return [key, x === null || y === null ? null : [Math.min(x, y), Math.max(x, y)]];
  })) as SimulationRange;
}
