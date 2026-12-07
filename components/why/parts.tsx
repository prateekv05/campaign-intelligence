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

// Shown wherever a rate or comparison rests on fewer than 10 events (docs/PRD.md).
export function SmallSample() {
  return (
    <span className="ml-1 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-900" title="Built on fewer than 10 events">
      small sample
    </span>
  );
}
