"use client";
import type { BeforeAfter } from "@/lib/metrics/beforeAfter";
import type { Metrics } from "@/lib/metrics/metrics";
import { isSmallSample } from "@/lib/why/sample";
import { count, money, monthLabel } from "@/lib/format";
import type { Decision } from "@/lib/decisions/log";
import { historyKey } from "@/lib/decisions/historyKey";
import { SmallSample } from "@/components/why/parts";

const ROWS: { key: keyof Metrics; label: string; format: (v: number | null) => string }[] = [
  { key: "spend", label: "Spend", format: (v) => money(v) },
  { key: "qualified", label: "Qualified leads", format: count },
  { key: "cost_per_qualified_lead", label: "Cost per qualified lead", format: (v) => money(v, 2) },
  { key: "appointments", label: "Appointments", format: count },
  { key: "sales", label: "Attributed sales", format: count },
  { key: "cost_per_sale", label: "Cost per sale", format: (v) => money(v, 2) },
];

function BeforeAfterView({ data, scope }: { data: BeforeAfter | undefined; scope: string }) {
  if (!data) return <p>Before/after not available: this month or campaign is not in the current data.</p>;
  const { before, after } = data;
  if (!after) return <p>Awaiting results: {monthLabel(data.after_month)} is not in the data yet.</p>;
  return (
    <div className="space-y-1">
      <table>
        <caption className="text-left font-medium">Before and after, {scope}</caption>
        <thead>
          <tr>
            <th scope="col" className="pr-4 text-left">Measure</th>
            <th scope="col" className="pr-4 text-right">{monthLabel(data.month)}</th>
            <th scope="col" className="text-right">{monthLabel(data.after_month)}</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map((r) => (
            <tr key={r.key}>
              <th scope="row" className="pr-4 text-left font-normal">{r.label}</th>
              <td className="pr-4 text-right tabular-nums">{r.format(before[r.key])}</td>
              <td className="text-right tabular-nums">{r.format(after[r.key])}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {isSmallSample([before.qualified, before.sales, after.qualified, after.sales]) && <p><SmallSample /> Fewer than 10 events behind at least one number.</p>}
      <p className="text-slate-600">
        Weak comparison: the data does not record whether this change was made, and season, inventory, incentives and the market also move. A difference here does not show the decision produced it.
      </p>
    </div>
  );
}

export function DecisionLog({ log, history, names }: { log: Decision[]; history: Record<string, BeforeAfter>; names: Record<string, string> }) {
  function exportJson() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(log, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "decisions.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  if (log.length === 0) return <p className="text-sm text-slate-600">No decisions recorded in this browser yet.</p>;
  return (
    <div className="space-y-3 text-sm">
      <button type="button" onClick={exportJson} className="rounded border border-slate-300 px-3 py-1">Export JSON</button>
      <ol className="space-y-3">
        {log.map((d) => (
          <li key={d.id} className="space-y-2 rounded border border-slate-200 p-3">
            <h3 className="font-semibold">
              <span className={d.verdict === "approved" ? "text-green-800" : "text-red-800"}>{d.verdict === "approved" ? "Approved" : "Rejected"}</span>: {d.title}
            </h3>
            <p className="text-slate-600">Recorded {new Date(d.created_at).toLocaleString()}, based on {monthLabel(d.month)}.</p>
            <p><strong>Reason:</strong> {d.reason}</p>
            <ul className="list-disc pl-5">{d.detail.map((line, i) => <li key={i}>{line}</li>)}</ul>
            {d.verdict === "approved" && (
              <BeforeAfterView data={history[historyKey(d.month, d.campaign_id)]} scope={d.campaign_id === null ? "whole account" : names[d.campaign_id] ?? d.campaign_id} />
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
