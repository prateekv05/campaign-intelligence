import type { EvidenceBundle, Fact } from "./bundle";
import { buildPrompt, type Task } from "./prompts";
import { ProviderError, type LlmProvider } from "./provider";
import { parseResponse, type AiResponse } from "./schema";
import { verify } from "./verifier";

// verified: safe to show. unavailable: no provider or it errored. failed: the model answered but twice failed validation.
// In the last two cases the caller shows the deterministic result (CLAUDE.md rule 3).
export type AiResult =
  | { status: "verified"; response: AiResponse; attempts: number; cited: Record<string, Fact> }
  | { status: "unavailable"; reason: string }
  | { status: "failed"; problems: string[] };

export async function generate(
  task: Task, bundle: EvidenceBundle, provider: LlmProvider | null, extra?: Record<string, unknown>,
): Promise<AiResult> {
  if (!provider) return { status: "unavailable", reason: "No model is configured (set LLM_MODEL and LLM_API_KEY in .env.local)." };

  const base = buildPrompt(task, bundle, extra);
  let problems: string[] = [];
  for (let attempt = 1; attempt <= 2; attempt++) {
    // On the retry, tell the model exactly what was wrong. One retry only, then fall back.
    const user = attempt === 1 ? base.user : `${base.user}\n\nYour previous reply was rejected:\n- ${problems.join("\n- ")}\nFix these and reply again with the JSON object only.`;
    let raw: string;
    try {
      raw = await provider.complete({ system: base.system, user });
    } catch (e) {
      return { status: "unavailable", reason: e instanceof ProviderError ? e.message : "model request failed" };
    }
    const parsed = parseResponse(raw);
    if (!parsed.ok) { problems = [parsed.error]; continue; }
    const check = verify(parsed.value, bundle);
    if (check.ok) return { status: "verified", response: parsed.value, attempts: attempt, cited: citedFacts(parsed.value, bundle) };
    problems = check.problems;
  }
  return { status: "failed", problems };
}

// The facts behind each cited id, so a screen can show the source value next to a claim without rebuilding the bundle.
function citedFacts(r: AiResponse, bundle: EvidenceBundle): Record<string, Fact> {
  const out: Record<string, Fact> = {};
  for (const id of r.claims.flatMap((c) => c.evidence_ids)) {
    const f = bundle.facts[id];
    if (f) out[id] = f; // the verifier has already rejected unknown ids
  }
  return out;
}
