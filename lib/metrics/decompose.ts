import { safeDiv, type Metrics, type Ratio } from "./metrics";

// cost_per_sale = (spend/leads) x (leads/qualified) x (qualified/appointments) x (appointments/shown) x (shown/sales)
// The five factors multiply back to cost per sale exactly, so their log changes add up to the total log change.
export const FACTORS = [
  { key: "spend_per_lead", label: "Spend per lead", f: (m: Metrics) => safeDiv(m.spend, m.leads) },
  { key: "leads_per_qualified", label: "Leads per qualified lead", f: (m: Metrics) => safeDiv(m.leads, m.qualified) },
  { key: "qualified_per_appointment", label: "Qualified leads per appointment", f: (m: Metrics) => safeDiv(m.qualified, m.appointments) },
  { key: "appointments_per_show", label: "Appointments per show", f: (m: Metrics) => safeDiv(m.appointments, m.shown) },
  { key: "shown_per_sale", label: "Shows per sale", f: (m: Metrics) => safeDiv(m.shown, m.sales) },
] as const;

export interface FactorChange {
  key: string;
  label: string;
  old: Ratio;
  new: Ratio;
  share: number | null; // share of the cost per sale change this factor accounts for; negative = pushed the other way
}

export type NoSharesReason = "zero_term" | "small_change";

export interface Decomposition {
  cost_per_sale_old: Ratio;
  cost_per_sale_new: Ratio;
  cost_per_sale_change_pct: Ratio; // fraction, 0.1 = +10%
  factors: FactorChange[];
  shares_available: boolean;
  reason: NoSharesReason | null; // why shares are withheld; factor values are still shown
}

const SMALL_CHANGE = 0.02; // below this, dividing by ln(CPS ratio) amplifies noise

// Arithmetic accounting of the change, not proof of cause.
export function decompose(oldM: Metrics, newM: Metrics): Decomposition {
  const factors: FactorChange[] = FACTORS.map((x) => ({
    key: x.key, label: x.label, old: x.f(oldM), new: x.f(newM), share: null,
  }));
  const cpsOld = oldM.cost_per_sale;
  const cpsNew = newM.cost_per_sale;
  const change = cpsOld !== null && cpsNew !== null && cpsOld !== 0 ? cpsNew / cpsOld - 1 : null;
  const base = { cost_per_sale_old: cpsOld, cost_per_sale_new: cpsNew, cost_per_sale_change_pct: change, factors };

  // Logs need every factor present and positive in both periods.
  const usable = factors.every((f) => f.old !== null && f.new !== null && f.old > 0 && f.new > 0);
  if (!usable || cpsOld === null || cpsNew === null || cpsOld <= 0 || cpsNew <= 0) {
    return { ...base, shares_available: false, reason: "zero_term" };
  }
  if (Math.abs(cpsNew / cpsOld - 1) < SMALL_CHANGE) {
    return { ...base, shares_available: false, reason: "small_change" };
  }

  const totalLog = Math.log(cpsNew / cpsOld);
  for (const f of factors) f.share = Math.log((f.new as number) / (f.old as number)) / totalLog;
  return { ...base, shares_available: true, reason: null };
}
