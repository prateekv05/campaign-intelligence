import type { EvidenceBundle, Unit } from "./bundle";
import type { AiResponse } from "./schema";

export interface VerifyResult { ok: boolean; problems: string[] }

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const PERCENT_UNITS: Unit[] = ["rate", "pct_change", "share"];

// Numbers that are not claims about the data: ids, period labels, campaign names. Removed before extraction.
function stripNonClaims(text: string, bundle: EvidenceBundle): string {
  let t = text;
  for (const c of Object.values(bundle.campaigns)) t = t.split(c.name).join(" ");
  t = t.replace(/\b[a-z_]+(?:\.[A-Za-z0-9_-]+)+\b/g, " "); // evidence ids such as total.2026-11.cost_per_sale
  t = t.replace(new RegExp(`\\b(?:${MONTHS.join("|")})\\s+\\d{4}\\b`, "g"), " "); // "November 2026"
  t = t.replace(/\b\d{4}-\d{2}\b/g, " "); // "2026-11"
  return t;
}

// A number, optional $, optional % or "percentage points". Not preceded by a letter/digit, so "C3" and "Q4" are ignored.
const NUMBER = /(?<![A-Za-z0-9_.])(\$)?(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?(\s?%|\s?(?:percentage points?|pp)\b)?/g;

interface Token { raw: string; value: number; decimals: number; percent: boolean }

export function extractNumbers(text: string, bundle: EvidenceBundle): Token[] {
  const out: Token[] = [];
  for (const m of stripNonClaims(text, bundle).matchAll(NUMBER)) {
    const frac = m[3] ?? "";
    out.push({ raw: m[0].trim(), value: Number(`${(m[2] ?? "").replace(/,/g, "")}${frac}`), decimals: Math.max(0, frac.length - 1), percent: m[4] !== undefined });
  }
  return out;
}

// Allows display rounding only: the bundle value rounded to the digits shown must equal the number shown.
function matches(t: Token, bundle: EvidenceBundle): boolean {
  const scale = 10 ** t.decimals;
  return Object.values(bundle.facts).some((f) => {
    if (f.value === null) return false;
    if (PERCENT_UNITS.includes(f.unit) !== t.percent) return false;
    const v = Math.abs(f.value) * (t.percent ? 100 : 1);
    return Math.abs(Math.round(v * scale) / scale - t.value) < 1e-9;
  });
}

// Words that assert cause. A cheap guard for rule 4; it cannot judge a subtle causal claim, so manual scoring is still needed.
const CAUSAL = /\b(caused|causes|because of|due to|proves?|proved|resulted from|results from|is the reason|was the reason|led to|driven by)\b/i;

export function verify(r: AiResponse, bundle: EvidenceBundle): VerifyResult {
  const problems: string[] = [];
  const fields: [string, string][] = [
    ["answer", r.answer], ["next_step", r.next_step],
    ...r.claims.map((c, i): [string, string] => [`claims[${i}]`, c.text]),
    ...r.unknowns.map((u, i): [string, string] => [`unknowns[${i}]`, u]),
  ];
  for (const [where, text] of fields) {
    for (const t of extractNumbers(text, bundle)) {
      if (!matches(t, bundle)) problems.push(`${where}: the number "${t.raw}" does not match any value in the evidence bundle`);
    }
    const causal = CAUSAL.exec(text);
    if (causal) problems.push(`${where}: causal wording "${causal[0]}"; use "contributed to" or "may be"`);
  }
  r.claims.forEach((c, i) => {
    for (const id of c.evidence_ids) if (!(id in bundle.facts)) problems.push(`claims[${i}]: evidence id "${id}" does not exist`);
    if (c.type === "fact" && c.evidence_ids.length === 0) problems.push(`claims[${i}]: a fact needs at least one evidence id`);
  });
  return { ok: problems.length === 0, problems };
}
