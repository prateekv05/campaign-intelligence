"use client";
import { useState, type FormEvent } from "react";
import type { AiResponse, Fact } from "@/lib/ai";
import { byUnit, monthLabel } from "@/lib/format";

const MAX_CHARS = 500; // same limit as the API route

type State =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "verified"; response: AiResponse; cited: Record<string, Fact> }
  | { kind: "unavailable"; reason: string }
  | { kind: "failed" };

// Free-form question -> /api/ai with task "ask", the same pipeline the evaluation runs. The server rebuilds the evidence.
export function AskBox({ month, fallback }: { month: string; fallback: string[] }) {
  const [question, setQuestion] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });

  async function submit(e: FormEvent): Promise<void> {
    e.preventDefault();
    const q = question.trim();
    if (!q) return;
    setState({ kind: "loading" });
    try {
      const res = await fetch("/api/ai", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ month, task: "ask", question: q }) });
      const json = (await res.json()) as { status: string; response?: AiResponse; cited?: Record<string, Fact>; reason?: string };
      if (json.status === "verified" && json.response) setState({ kind: "verified", response: json.response, cited: json.cited ?? {} });
      else if (json.status === "failed") setState({ kind: "failed" });
      else setState({ kind: "unavailable", reason: json.reason ?? "AI is unavailable." });
    } catch {
      setState({ kind: "unavailable", reason: "Could not reach the AI service." });
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={submit} className="space-y-2">
        <label htmlFor="question" className="block text-sm font-medium">Question about {monthLabel(month)}</label>
        <textarea id="question" value={question} maxLength={MAX_CHARS} rows={3} onChange={(e) => setQuestion(e.target.value)}
          className="w-full rounded border border-slate-300 p-2 text-sm" placeholder="For example: Which channel had the most qualified leads?" />
        <div className="flex items-center gap-3">
          <button type="submit" disabled={state.kind === "loading" || question.trim() === ""} className="rounded bg-slate-900 px-3 py-1 text-sm text-white disabled:opacity-50">Ask</button>
          <span className="text-xs text-slate-500">{question.length}/{MAX_CHARS}</span>
        </div>
      </form>

      {state.kind === "loading" && <p role="status" className="text-sm text-slate-600">Asking the model, then checking every number…</p>}
      {(state.kind === "unavailable" || state.kind === "failed") && (
        <div role="status" className="space-y-2 rounded border border-amber-200 bg-amber-50 p-3 text-sm">
          <p className="text-amber-900">
            {state.kind === "failed"
              ? "Verification failed: the model's numbers did not match the data after one retry, so its answer is not shown."
              : `AI unavailable: ${state.reason}`}
          </p>
          <p>What the calculated data shows for {monthLabel(month)}:</p>
          <ul className="list-disc pl-5">{fallback.map((f) => <li key={f}>{f}</li>)}</ul>
          <p>The Why and Performance screens have the full calculated breakdown.</p>
        </div>
      )}
      {state.kind === "verified" && <Answer r={state.response} cited={state.cited} />}
    </div>
  );
}

function Answer({ r, cited }: { r: AiResponse; cited: Record<string, Fact> }) {
  return (
    <div className="space-y-3 text-sm">
      <p className="rounded bg-slate-50 p-2 text-xs text-slate-600">AI-written. Every number was checked against the calculated evidence. A check cannot catch a correct number used wrongly, so read it critically.</p>
      <p className="text-base">{r.answer}</p>
      {r.claims.length > 0 && (
        <div>
          <h2 className="font-semibold">Claims and evidence</h2>
          <ul className="mt-1 space-y-1">
            {r.claims.map((c, i) => (
              <li key={i} className="rounded border border-slate-100 p-2">
                <span className={`mr-2 rounded px-1.5 py-0.5 text-xs font-medium ${c.type === "fact" ? "bg-slate-200" : "bg-amber-100 text-amber-900"}`}>
                  {c.type === "fact" ? "fact" : "possible explanation"}
                </span>
                {c.text}
                <ul className="mt-1 text-xs text-slate-500">
                  {c.evidence_ids.map((id) => {
                    const f = cited[id];
                    return <li key={id}>{f ? `${f.label}${f.period ? `, ${monthLabel(f.period)}` : ""}: ${byUnit(f.value, f.unit)}` : id}</li>;
                  })}
                </ul>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div>
        <h2 className="font-semibold">What this data can&apos;t tell you</h2>
        {r.unknowns.length > 0 ? <ul className="list-disc pl-5">{r.unknowns.map((u, i) => <li key={i}>{u}</li>)}</ul> : <p className="text-slate-600">The model listed no unknowns for this question.</p>}
      </div>
      {r.next_step && <p><strong>Next step:</strong> {r.next_step}</p>}
    </div>
  );
}
