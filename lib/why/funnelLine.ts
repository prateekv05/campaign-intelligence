import type { FunnelMove } from "@/lib/metrics";
import { pct, signedPct } from "@/lib/format";
import { MIN_EVENTS } from "./sample";

// The one plain-language line on the Why screen. Says "may be": a grouping is not a cause.
export function funnelLine(move: FunnelMove): string {
  const skipped = move.skipped.length > 0 ? ` Skipped for fewer than ${MIN_EVENTS} events: ${move.skipped.join(", ")}.` : "";
  if (move.status === "not_enough_data") return `Not enough data to say which funnel step fell.${skipped}`;
  if (move.status === "no_fall") return `No funnel step with enough data fell.${skipped}`;

  const named = move.steps
    .map((s) => `${s.label}, ${pct(s.old)} to ${pct(s.new)} (${signedPct(s.change)}${s.small_sample ? ", small sample" : ""}), grouped as ${s.group}`)
    .join("; and ");
  const groups = [...new Set(move.steps.map((s) => s.group))].join(" and ");
  return `Largest relative fall: ${named}. The issue may be in ${groups}. We have no data on response time or staffing, so this cannot say why.${skipped}`;
}
