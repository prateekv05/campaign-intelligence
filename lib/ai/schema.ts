// Response format from docs/ARCHITECTURE.md, validated by hand so there is no new dependency.
export interface Claim { text: string; evidence_ids: string[]; type: "fact" | "possible_explanation" }
export interface AiResponse { answer: string; claims: Claim[]; unknowns: string[]; next_step: string }

export type Parsed = { ok: true; value: AiResponse } | { ok: false; error: string };

const isStringArray = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");

// Models sometimes wrap JSON in a code fence; strip it, but accept nothing else around it.
function stripFence(raw: string): string {
  const m = /^\s*```(?:json)?\s*([\s\S]*?)\s*```\s*$/.exec(raw);
  return (m?.[1] ?? raw).trim();
}

export function parseResponse(raw: string): Parsed {
  let data: unknown;
  try {
    data = JSON.parse(stripFence(raw));
  } catch {
    return { ok: false, error: "response is not valid JSON" };
  }
  if (typeof data !== "object" || data === null || Array.isArray(data)) return { ok: false, error: "response is not a JSON object" };
  const o = data as Record<string, unknown>;
  if (typeof o.answer !== "string" || o.answer.trim() === "") return { ok: false, error: "answer must be a non-empty string" };
  if (typeof o.next_step !== "string") return { ok: false, error: "next_step must be a string" };
  if (!isStringArray(o.unknowns)) return { ok: false, error: "unknowns must be an array of strings" };
  if (!Array.isArray(o.claims)) return { ok: false, error: "claims must be an array" };

  const claims: Claim[] = [];
  for (const [i, c] of o.claims.entries()) {
    const x = c as Record<string, unknown> | null;
    if (typeof x !== "object" || x === null) return { ok: false, error: `claims[${i}] is not an object` };
    if (typeof x.text !== "string" || x.text.trim() === "") return { ok: false, error: `claims[${i}].text must be a non-empty string` };
    if (!isStringArray(x.evidence_ids)) return { ok: false, error: `claims[${i}].evidence_ids must be an array of strings` };
    if (x.type !== "fact" && x.type !== "possible_explanation") return { ok: false, error: `claims[${i}].type must be "fact" or "possible_explanation"` };
    claims.push({ text: x.text, evidence_ids: x.evidence_ids, type: x.type });
  }
  return { ok: true, value: { answer: o.answer, claims, unknowns: o.unknowns, next_step: o.next_step } };
}
