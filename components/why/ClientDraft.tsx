"use client";
import { useState } from "react";
import { AiNotice, useAi } from "./useAi";

// Nothing is sent from here: there is no send button. Approval is an explicit click and reverts when the text is edited (docs/UX.md).
export function ClientDraft({ initial, month }: { initial: string; month: string }) {
  const ai = useAi(month, "draft");
  const [text, setText] = useState(initial);
  const [approved, setApproved] = useState(false);
  const [copied, setCopied] = useState<"yes" | "failed" | null>(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied("yes");
    } catch {
      setCopied("failed");
    }
  }

  // A generated draft replaces the text but is never approved: a human still has to read it and click Approve.
  async function generate() {
    const r = await ai.run();
    if (r) { setText(r.answer); setApproved(false); setCopied(null); }
  }

  return (
    <div className="space-y-2">
      <p className="text-sm">
        Status:{" "}
        <strong className={approved ? "text-green-800" : "text-slate-700"}>{approved ? "Approved" : "Draft, not approved"}</strong>
      </p>
      <label htmlFor="draft" className="sr-only">Client draft</label>
      <textarea
        id="draft" rows={14} value={text}
        onChange={(e) => { setText(e.target.value); setApproved(false); setCopied(null); }}
        className="w-full rounded border border-slate-300 p-2 font-mono text-sm"
      />
      <div className="flex flex-wrap gap-2 text-sm">
        <button type="button" onClick={() => setApproved(true)} disabled={approved} className="rounded bg-slate-900 px-3 py-1 text-white disabled:opacity-50">
          Approve draft
        </button>
        <button type="button" onClick={generate} disabled={ai.state.kind === "loading"} className="rounded border border-slate-300 px-3 py-1 disabled:opacity-50">
          Write with AI
        </button>
        <button type="button" onClick={copy} className="rounded border border-slate-300 px-3 py-1">Copy</button>
        <button type="button" onClick={() => { setText(initial); setApproved(false); setCopied(null); }} className="rounded border border-slate-300 px-3 py-1">
          Reset to template
        </button>
        {copied === "yes" && <span role="status" className="self-center text-slate-600">Copied.</span>}
        {copied === "failed" && <span role="status" className="self-center text-amber-900">Copy failed. Select the text and copy it by hand.</span>}
      </div>
      <AiNotice state={ai.state} />
      {ai.state.kind === "verified" && <p className="text-xs text-slate-600">Text written by AI; its numbers were checked against the calculated evidence. Read it before approving.</p>}
      <p className="text-xs text-slate-600">Editing the text after approval returns it to draft. This app never sends anything.</p>
    </div>
  );
}
