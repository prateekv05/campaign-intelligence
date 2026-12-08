import { loadDataset } from "@/lib/data";
import { createContext } from "@/lib/metrics";
import { count, money, monthLabel, signedPct } from "@/lib/format";
import { buildWhy, comparableMonths, pickMonth, previousMonth } from "@/lib/why";
import { NoData } from "@/components/NoData";
import { AskBox } from "@/components/ask/AskBox";
import { MonthPicker } from "@/components/why/MonthPicker";

// Ask screen (docs/UX.md). The answer comes from the same runTask pipeline as the evaluation (eval/run.ts).
export default async function Ask({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const { data, issues } = loadDataset();
  const ctx = createContext(data);
  const months = comparableMonths(ctx);
  const month = pickMonth(months, (await searchParams).month);
  if (!month) return <NoData title="Ask" issues={issues.length} />;

  // Deterministic summary shown when the model is unavailable or fails verification.
  const r = buildWhy(ctx, month);
  const o = monthLabel(r.compare_month);
  const d = r.decomposition;
  const fallback = [
    `Cost per sale ${money(d.cost_per_sale_new)} against ${money(d.cost_per_sale_old)} in ${o} (${signedPct(d.cost_per_sale_change_pct)}).`,
    `Spend ${money(r.new.total.spend)} against ${money(r.old.total.spend)}; attributed sales ${count(r.new.total.sales)} against ${count(r.old.total.sales)}.`,
    `${count(r.new.unattributed.sales)} sales and ${count(r.new.unattributed.leads)} leads have no campaign; ${count(r.new.unattributed.leads_status_blank)} attributed leads have no CRM status.`,
  ];

  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight">Ask</h1>
        <MonthPicker months={months} selected={month} compare={previousMonth(month)} />
        <p className="text-sm text-slate-600">
          Answers use only the calculated evidence for this month and the one before. The model may not calculate; every number it writes is checked.
          It will decline to prove a cause, forecast, or make a decision for you, and will say what data is missing.
        </p>
      </header>
      <div className="card"><AskBox key={month} month={month} fallback={fallback} /></div>
    </div>
  );
}
