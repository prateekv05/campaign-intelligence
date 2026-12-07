"use client";
import { useState } from "react";
import type { Experiment } from "@/lib/why";
import { AiNotice, useAi } from "./useAi";

const FIELDS: [Exclude<keyof Experiment, "notes" | "campaign_id" | "hypothesis">, string][] = [
  ["change", "Change (one variable)"], ["owner", "Owner"], ["duration", "Duration"],
  ["success_measure", "Success measure"], ["guardrail", "Guardrail"], ["stop_rule", "Stop rule"], ["comparison", "Comparison"],
];

// Only the hypothesis wording can come from the model. The campaign, change, guardrail and stop rule come from rules,
// because AI suggests and deterministic rules decide (CLAUDE.md). Approval reverts to draft on any edit.
export function ExperimentCard({ experiment, month }: { experiment: Experiment; month: string }) {
  const ai = useAi(month, "experiment");
  const [hypothesis, setHypothesis] = useState(experiment.hypothesis);
  const [approved, setApproved] = useState(false);

  async function refine() {
    const r = await ai.run();
    if (r) { setHypothesis(r.answer); setApproved(false); }
  }

  return (
    <div className="space-y-2">
      <p className="text-sm">Status: <strong className={approved ? "text-green-800" : "text-slate-700"}>{approved ? "Approved" : "Draft, not approved"}</strong></p>
      <dl className="space-y-2 rounded border border-slate-200 p-3 text-sm">
        <div>
          <dt className="font-medium"><label htmlFor="hypothesis">Hypothesis</label></dt>
          <dd><textarea id="hypothesis" rows={3} value={hypothesis} onChange={(e) => { setHypothesis(e.target.value); setApproved(false); }} className="w-full rounded border border-slate-300 p-2" /></dd>
        </div>
        {FIELDS.map(([k, label]) => <div key={k}><dt className="font-medium">{label}</dt><dd>{experiment[k]}</dd></div>)}
      </dl>
      <div className="flex flex-wrap gap-2 text-sm">
        <button type="button" onClick={() => setApproved(true)} disabled={approved} className="rounded bg-slate-900 px-3 py-1 text-white disabled:opacity-50">Approve experiment</button>
        {experiment.campaign_id !== null && (
          <button type="button" onClick={refine} disabled={ai.state.kind === "loading"} className="rounded border border-slate-300 px-3 py-1 disabled:opacity-50">Refine hypothesis with AI</button>
        )}
        <button type="button" onClick={() => { setHypothesis(experiment.hypothesis); setApproved(false); }} className="rounded border border-slate-300 px-3 py-1">Reset to template</button>
      </div>
      <AiNotice state={ai.state} />
      <ul className="list-disc pl-5 text-sm text-slate-600">{experiment.notes.map((n) => <li key={n}>{n}</li>)}</ul>
    </div>
  );
}
