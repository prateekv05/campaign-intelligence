// Sends every question in eval/questions.json through the same pipeline the app uses (runTask) and writes eval/results.md.
// It reads no expected answers: scoring is done by hand afterwards. Run: npm run eval
import { readFileSync, writeFileSync } from "node:fs";
import { providerFromEnv, runTask, type AiResult } from "@/lib/ai";
import { loadDataset } from "@/lib/data";
import { createContext } from "@/lib/metrics";
import { comparableMonths } from "@/lib/why";

interface Question { id: string; category: string; question: string }

// tsx does not load .env.local the way Next does. The key is read into process.env and never printed.
try { process.loadEnvFile(".env.local"); } catch { /* no file: the run then reports the model as unavailable */ }

const cell = (s: string): string => s.replace(/\|/g, "\\|").replace(/\s*\n\s*/g, "<br>");

function describe(r: AiResult): { status: string; answer: string; detail: string } {
  if (r.status === "verified") {
    const { answer, claims, unknowns, next_step } = r.response;
    const detail = [
      ...claims.map((c) => `[${c.type}] ${c.text} (${c.evidence_ids.join(", ")})`),
      ...unknowns.map((u) => `Unknown: ${u}`),
      next_step ? `Next: ${next_step}` : "",
    ].filter(Boolean).join("\n");
    return { status: `verified (attempt ${r.attempts})`, answer, detail };
  }
  if (r.status === "failed") return { status: "failed verification", answer: "(no answer shown; the app falls back to the deterministic summary)", detail: r.problems.join("\n") };
  return { status: "unavailable", answer: "(no answer)", detail: r.reason };
}

async function main(): Promise<void> {
  const questions = JSON.parse(readFileSync("eval/questions.json", "utf8")) as Question[];
  const ctx = createContext(loadDataset().data);
  const month = comparableMonths(ctx).at(-1);
  if (!month) throw new Error("No month has a previous month to compare with.");
  const provider = providerFromEnv();
  // An all-"unavailable" results file would look like a result, so stop instead.
  if (!provider) throw new Error("No model configured. Copy .env.example to .env.local and set LLM_MODEL and LLM_API_KEY.");

  const rows: string[] = [];
  const details: string[] = [];
  const counts: Record<string, number> = {};
  for (const q of questions) {
    // Sequential on purpose: keeps the run under rate limits and the output in question order.
    const { status, answer, detail } = describe(await runTask(ctx, "ask", month, provider, q.question));
    const key = status.split(" ")[0] ?? status;
    counts[key] = (counts[key] ?? 0) + 1;
    rows.push(`| ${q.id} | ${q.category} | ${cell(q.question)} | ${cell(answer)} | ${status} |  |  |  |  |`);
    details.push(`### ${q.id} (${q.category}): ${q.question}\n\n${answer}\n\n${detail ? detail.split("\n").map((l) => `- ${l}`).join("\n") : "(none)"}\n`);
    console.log(`${q.id} ${status}`);
  }

  const summary = Object.entries(counts).map(([k, n]) => `${k} ${n}`).join(", ");
  writeFileSync("eval/results.md", [
    "# Evaluation results",
    "",
    `Run: ${new Date().toISOString()}. Model: ${provider.name}. Period: ${month} vs previous month. Synthetic data.`,
    `Verifier status: ${summary}. The verifier checks numbers and causal wording only; it cannot judge a right number used wrongly.`,
    "",
    "Score each row by hand: Numbers correct (Y/N/n.a.), Causal wording OK (Y/N), Unknowns acknowledged (Y/N/n.a.), Notes.",
    "",
    "| ID | Category | Question | Answer | Verifier | Numbers correct | Causal OK | Unknowns stated | Notes |",
    "|---|---|---|---|---|---|---|---|---|",
    ...rows,
    "",
    "## Claims and unknowns",
    "",
    ...details,
  ].join("\n"));
  console.log(`Wrote eval/results.md (${summary})`);
}

main().catch((e: unknown) => { console.error(e instanceof Error ? e.message : "eval failed"); process.exit(1); });
