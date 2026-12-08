import { MIN_EVENTS } from "@/lib/why/sample";
import type { Metrics, Ratio } from "./metrics";

// "Where the funnel moved" (docs/METRICS.md). The groups say where to look; they are not causes.
export const FUNNEL_STEPS = [
  { key: "qualification_rate", label: "qualification rate", num: "qualified", den: "leads", group: "lead quality" },
  { key: "appointment_rate", label: "appointment rate", num: "appointments", den: "qualified", group: "follow-up and showroom" },
  { key: "show_rate", label: "show rate", num: "shown", den: "appointments", group: "follow-up and showroom" },
  { key: "close_rate", label: "close rate", num: "sales", den: "shown", group: "follow-up and showroom" },
] as const;

export type FunnelStepDef = (typeof FUNNEL_STEPS)[number];

export interface FunnelStep {
  key: FunnelStepDef["key"];
  label: FunnelStepDef["label"];
  group: FunnelStepDef["group"];
  old: Ratio;
  new: Ratio;
  change: number; // relative: new / old - 1, always negative here
  small_sample: boolean; // the numerator is under 10 in a month (denominators already passed)
}

export interface FunnelMove {
  status: "fell" | "no_fall" | "not_enough_data";
  steps: FunnelStep[]; // the largest relative fall; more than one only on a tie
  skipped: string[]; // steps left out because a denominator was under 10
}

const TIE = 1e-9; // equal falls can differ in the last floating-point digits

export function funnelMove(oldM: Metrics, newM: Metrics): FunnelMove {
  const enough = (s: FunnelStepDef): boolean => oldM[s.den] >= MIN_EVENTS && newM[s.den] >= MIN_EVENTS;
  const skipped = FUNNEL_STEPS.filter((s) => !enough(s)).map((s) => s.label);
  if (skipped.length === FUNNEL_STEPS.length) return { status: "not_enough_data", steps: [], skipped };

  const falls: FunnelStep[] = FUNNEL_STEPS.filter(enough).flatMap((s) => {
    const o = oldM[s.key];
    const n = newM[s.key];
    if (o === null || n === null || o === 0 || n >= o) return []; // a rate of 0 cannot fall further
    const small_sample = oldM[s.num] < MIN_EVENTS || newM[s.num] < MIN_EVENTS;
    return [{ key: s.key, label: s.label, group: s.group, old: o, new: n, change: n / o - 1, small_sample }];
  });
  if (falls.length === 0) return { status: "no_fall", steps: [], skipped };

  const worst = Math.min(...falls.map((f) => f.change));
  return { status: "fell", steps: falls.filter((f) => f.change - worst < TIE), skipped };
}
