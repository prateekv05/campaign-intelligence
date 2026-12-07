"use client";
import { AiNotice, useAi } from "./useAi";

// Optional model-written explanation of the contributors. Page works without it; every number in it passed the verifier.
export function AiExplanation({ month }: { month: string }) {
  const { state, run } = useAi(month, "contributors");
  const r = state.kind === "verified" ? state.response : null;
  return (
    <div className="space-y-2 rounded border border-slate-200 p-3">
      <button type="button" onClick={run} disabled={state.kind === "loading"} className="rounded border border-slate-300 px-3 py-1 text-sm disabled:opacity-50">
        {r ? "Explain again with AI" : "Explain with AI"}
      </button>
      <AiNotice state={state} />
      {r && (
        <div className="space-y-2 text-sm">
          <p className="rounded bg-slate-50 p-2 text-xs text-slate-600">AI-written. Every number was checked against the calculated evidence. A check cannot catch a correct number used wrongly, so read it critically.</p>
          <p>{r.answer}</p>
          <ul className="space-y-1">
            {r.claims.map((c, i) => (
              <li key={i} className="rounded border border-slate-100 p-2">
                <span className={`mr-2 rounded px-1.5 py-0.5 text-xs font-medium ${c.type === "fact" ? "bg-slate-200" : "bg-amber-100 text-amber-900"}`}>
                  {c.type === "fact" ? "fact" : "possible explanation"}
                </span>
                {c.text}
                <div className="mt-1 break-all text-xs text-slate-500">Evidence: {c.evidence_ids.join(", ") || "none"}</div>
              </li>
            ))}
          </ul>
          {r.unknowns.length > 0 && <div><strong>Unknown:</strong><ul className="list-disc pl-5">{r.unknowns.map((u, i) => <li key={i}>{u}</li>)}</ul></div>}
          {r.next_step && <p><strong>Next step:</strong> {r.next_step}</p>}
        </div>
      )}
    </div>
  );
}
