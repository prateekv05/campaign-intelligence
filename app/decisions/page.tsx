import { loadDataset } from "@/lib/data";
import { beforeAfter, createContext, monthOf, periodReport, type BeforeAfter } from "@/lib/metrics";
import { comparableMonths, pickMonth } from "@/lib/why";
import { NoData } from "@/components/NoData";
import { historyKey } from "@/lib/decisions/historyKey";
import { DecisionsView } from "@/components/decisions/DecisionsView";
import { MonthPicker } from "@/components/why/MonthPicker";

// Decisions screen (docs/UX.md). The log lives in the browser, so before/after numbers are computed here for every
// month and campaign a stored decision could point to.
export default async function Decisions({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const { data, issues } = loadDataset();
  const ctx = createContext(data);
  const months = comparableMonths(ctx);
  const month = pickMonth(months, (await searchParams).month);
  if (!month) return <NoData title="Decisions" issues={issues.length} />;

  const campaigns = Object.entries(periodReport(ctx, month).by_campaign).map(([id, m]) => ({
    id, name: m.campaign_name,
    base: { spend: m.spend, leads: m.leads, qualified: m.qualified, appointments: m.appointments, shown: m.shown, sales: m.sales },
  }));
  const history: Record<string, BeforeAfter> = {};
  for (const m of new Set(data.adSpend.map((r) => monthOf(r.date)))) {
    for (const id of [null, ...data.campaigns.map((c) => c.campaign_id)]) history[historyKey(m, id)] = beforeAfter(ctx, m, id);
  }

  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight">Decisions</h1>
        <MonthPicker months={months} selected={month} submitLabel="Set baseline" />
      </header>
      <DecisionsView month={month} campaigns={campaigns} history={history} />
    </div>
  );
}
