// Display formatting only. Values stay full precision in the engine; rounding happens here.
const NA = "not available";

export const money = (v: number | null, places = 0): string =>
  v === null ? NA : `$${v.toLocaleString("en-US", { minimumFractionDigits: places, maximumFractionDigits: places })}`;

export const count = (v: number | null): string => (v === null ? NA : v.toLocaleString("en-US"));

// A fraction (0.4 = 40%) shown as a percent.
export const pct = (v: number | null, places = 1): string => (v === null ? NA : `${(v * 100).toFixed(places)}%`);

export const signedPct = (v: number | null, places = 1): string =>
  v === null ? NA : `${v >= 0 ? "+" : "-"}${Math.abs(v * 100).toFixed(places)}%`;

export const decimal = (v: number | null, places = 2): string => (v === null ? NA : v.toFixed(places));

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// "2026-11" -> "November 2026"
export function monthLabel(month: string): string {
  const [y, m] = month.split("-");
  return `${MONTHS[Number(m) - 1] ?? month} ${y}`;
}

export const plural = (n: number, word: string): string => `${n.toLocaleString("en-US")} ${word}${n === 1 ? "" : "s"}`;

export type ValueUnit = "usd" | "count" | "rate" | "ratio" | "pct_change" | "share";

// One formatter for any computed value with a unit (evidence facts, opportunity source numbers).
export function byUnit(v: number | null, unit: ValueUnit): string {
  if (unit === "usd") return money(v, 2);
  if (unit === "count") return count(v);
  if (unit === "pct_change") return signedPct(v);
  if (unit === "ratio") return decimal(v);
  return pct(v); // rate, share
}
