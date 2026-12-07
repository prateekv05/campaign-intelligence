import type { Decomposition } from "./decompose";

export interface WaterfallStep {
  key: string; // "old", a factor key, or "new"
  from: number;
  to: number;
  change: number | null; // dollars this step adds or removes; null for the two totals
}

// Each factor gets its share of the dollar change in cost per sale (docs/METRICS.md). Empty when shares are withheld.
export function waterfall(d: Decomposition): WaterfallStep[] {
  const oldCps = d.cost_per_sale_old;
  const newCps = d.cost_per_sale_new;
  if (!d.shares_available || oldCps === null || newCps === null) return [];

  let running = oldCps;
  const steps = d.factors.map((f) => {
    const change = (f.share ?? 0) * (newCps - oldCps);
    const from = running;
    running += change;
    return { key: f.key, from, to: running, change };
  });
  return [{ key: "old", from: 0, to: oldCps, change: null }, ...steps, { key: "new", from: 0, to: newCps, change: null }];
}
