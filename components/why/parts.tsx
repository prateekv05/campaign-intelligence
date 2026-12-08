import type { ReactNode } from "react";

export function Section({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`why-${n}`} className="card space-y-3">
      <h2 id={`why-${n}`} className="text-lg font-semibold">
        <span className="mr-2 inline-block rounded-full bg-brand px-2 text-sm text-white">{n}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

// Marks a rate or comparison that rests on fewer than 10 events (docs/PRD.md). SmallSampleNote explains the mark once per screen.
export function SmallSample() {
  return (
    <span data-small-sample className="ml-0.5 font-bold text-coral" title="Small sample: built on fewer than 10 events">
      <span aria-hidden>*</span>
      <span className="sr-only"> (small sample)</span>
    </span>
  );
}

// Hidden by globals.css unless the screen has at least one mark.
export function SmallSampleNote() {
  return (
    <p className="small-sample-note mb-3 w-fit rounded-xl bg-white px-3 py-1.5 text-xs text-slate-600 shadow-sm">
      <span className="font-bold text-coral">*</span> Small sample: built on fewer than 10 events.
    </p>
  );
}
