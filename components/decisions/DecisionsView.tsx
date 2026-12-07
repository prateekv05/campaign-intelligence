"use client";
import { useEffect, useState } from "react";
import type { BeforeAfter } from "@/lib/metrics/beforeAfter";
import { browserStore, readLog, type Decision } from "@/lib/decisions/log";
import { BudgetSimulator, type SimulatorCampaign } from "./BudgetSimulator";
import { DecisionLog } from "./DecisionLog";

// Holds the log so a new decision appears at once. It is read after mount because storage exists only in the browser.
export function DecisionsView({ month, campaigns, history }: { month: string; campaigns: SimulatorCampaign[]; history: Record<string, BeforeAfter> }) {
  const [log, setLog] = useState<Decision[] | null>(null);
  useEffect(() => setLog(readLog(browserStore())), []);

  return (
    <>
      <section aria-labelledby="sim" className="card space-y-3 overflow-x-auto">
        <h2 id="sim" className="text-lg font-semibold">Budget simulator</h2>
        {/* key resets the inputs when the baseline month changes */}
        <BudgetSimulator key={month} month={month} campaigns={campaigns} onRecorded={(d) => setLog((prev) => [d, ...(prev ?? [])])} />
      </section>
      <section aria-labelledby="log" className="card space-y-3 overflow-x-auto">
        <h2 id="log" className="text-lg font-semibold">Decision log</h2>
        <p className="text-sm text-slate-600">Kept in this browser only. Experiment decisions are made on the Why screen. Nothing here changes an ad account.</p>
        {log === null
          ? <p className="text-sm text-slate-600">Loading…</p>
          : <DecisionLog log={log} history={history} names={Object.fromEntries(campaigns.map((c) => [c.id, c.name]))} />}
      </section>
    </>
  );
}
