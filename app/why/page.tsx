import { loadDataset } from "@/lib/data";
import { createContext } from "@/lib/metrics";
import { monthLabel } from "@/lib/format";
import { buildDraft, buildExperiment, buildWhy, comparableMonths, pickMonth, previousMonth } from "@/lib/why";
import { NoData } from "@/components/NoData";
import { AiExplanation } from "@/components/why/AiExplanation";
import { ClientDraft } from "@/components/why/ClientDraft";
import { Contributors } from "@/components/why/Contributors";
import { ExperimentCard } from "@/components/why/ExperimentCard";
import { MonthPicker } from "@/components/why/MonthPicker";
import { Section } from "@/components/why/parts";
import { Unknowns } from "@/components/why/Unknowns";
import { Waterfall } from "@/components/why/Waterfall";
import { WhatChanged } from "@/components/why/WhatChanged";

// Why screen (docs/UX.md). Everything shown on load is computed in TypeScript; the AI buttons are opt-in and the page works without a key.
export default async function WhyPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const { data, issues } = loadDataset();
  const ctx = createContext(data);
  const months = comparableMonths(ctx);
  const { month: requested } = await searchParams;
  const month = pickMonth(months, requested);
  if (!month) return <NoData title="Why did cost per sale change?" issues={issues.length} />;

  const report = buildWhy(ctx, month);
  const experiment = buildExperiment(report);
  return (
    <div className="space-y-4">
      <header className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight">Why did cost per sale change?</h1>
        <MonthPicker months={months} selected={month} compare={previousMonth(month)} />
        <p className="text-sm text-slate-600">
          {monthLabel(month)} against {monthLabel(previousMonth(month))}. All numbers are calculated from the CSV files. AI is optional: it only words the explanation, and every number it uses is checked against the calculated evidence.
          {issues.length > 0 && ` ${issues.length} data validation issue(s) were reported on load.`}
        </p>
      </header>
      <Section n={1} title="What changed"><WhatChanged report={report} /></Section>
      <Section n={2} title="Likely contributors">
        <Waterfall report={report} />
        <Contributors report={report} />
        <AiExplanation key={month} month={month} />
      </Section>
      <Section n={3} title="What this data can't tell you"><Unknowns report={report} /></Section>
      <Section n={4} title="Client draft">
        {/* key resets the editor (and approval) when the month changes */}
        <ClientDraft key={month} month={month} initial={buildDraft(report)} />
      </Section>
      <Section n={5} title="Proposed experiment"><ExperimentCard key={month} month={month} experiment={experiment} /></Section>
    </div>
  );
}
