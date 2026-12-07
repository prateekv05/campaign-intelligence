"use client";
import { useState } from "react";
import { addDecision, browserStore, newDecision, type Decision, type DecisionInput } from "@/lib/decisions/log";

// Approve or reject, always with a reason (docs/UX.md). Recording a decision changes nothing in any ad account.
export function DecisionForm({ id, subject, onRecorded, disabled = false }: {
  id: string;
  subject: Omit<DecisionInput, "verdict" | "reason">;
  onRecorded?: (d: Decision) => void;
  disabled?: boolean;
}) {
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  function record(verdict: Decision["verdict"]) {
    const d = newDecision({ ...subject, verdict, reason });
    if (!d) return setMessage("Write a reason first.");
    const { saved } = addDecision(browserStore(), d);
    setReason("");
    setMessage(saved ? `Recorded as ${verdict} in the decision log.` : `Marked ${verdict}, but this browser would not save it. It will be gone after a reload.`);
    onRecorded?.(d);
  }

  return (
    <div className="space-y-2 text-sm">
      <label htmlFor={id} className="block font-medium">Reason (required)</label>
      <textarea id={id} rows={2} value={reason} onChange={(e) => { setReason(e.target.value); setMessage(null); }} className="w-full rounded border border-slate-300 p-2" />
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => record("approved")} disabled={disabled || reason.trim() === ""} className="rounded bg-slate-900 px-3 py-1 text-white disabled:opacity-50">Approve</button>
        <button type="button" onClick={() => record("rejected")} disabled={disabled || reason.trim() === ""} className="rounded border border-slate-300 px-3 py-1 disabled:opacity-50">Reject</button>
        {message && <span role="status" className="self-center text-slate-600">{message}</span>}
      </div>
    </div>
  );
}
