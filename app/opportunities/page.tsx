import { loadDataset } from "@/lib/data";
import { createContext, RULE_TEXT, topOpportunities, type Opportunity } from "@/lib/metrics";
import { byUnit, money, monthLabel, plural } from "@/lib/format";
import { buildWhy, comparableMonths, pickMonth, previousMonth } from "@/lib/why";
import { NoData } from "@/components/NoData";
import { MonthPicker } from "@/components/why/MonthPicker";
import { SmallSample } from "@/components/why/parts";

function Card({ op, rank }: { op: Opportunity; rank: number }) {
  return (
    <li className="space-y-2 rounded border border-slate-200 p-4">
      <h2 className="text-lg font-semibold">
        <span className="mr-2 inline-block rounded-full bg-slate-900 px-2 text-sm text-white">{rank}</span>
        {op.subject}
        <span className="ml-2 text-sm font-normal text-slate-600">{op.subject_kind}</span>
        {op.small_sample && <SmallSample />}
      </h2>
      <p className="text-sm"><strong>Rule that fired:</strong> {RULE_TEXT[op.rule]}</p>
      <table className="text-sm">
        <caption className="sr-only">Source numbers for {op.subject}</caption>
        <tbody>
          {op.numbers.map((num, i) => (
            <tr key={i}>
              <td className="py-0.5 pr-4 text-slate-600">{num.label}{num.period ? `, ${monthLabel(num.period)}` : ""}</td>
              <td className="text-right tabular-nums">{byUnit(num.value, num.unit)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-sm text-slate-600">Spend at stake (used for ranking): {money(op.spend_at_stake)}, {op.spend_basis}.</p>
    </li>
  );
}

// Opportunities screen (docs/PRD.md): fixed rules, ranked by spend at stake, top three shown. A rule says where to look, not why.
export default async function Opportunities({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const { data, issues } = loadDataset();
  const ctx = createContext(data);
  const months = comparableMonths(ctx);
  const month = pickMonth(months, (await searchParams).month);
  if (!month) return <NoData title="Opportunities" issues={issues.length} />;

  const r = buildWhy(ctx, month);
  const shown = topOpportunities(r.opportunities);
  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <h1 className="text-2xl font-semibold">Opportunities</h1>
        <MonthPicker months={months} selected={month} compare={previousMonth(month)} />
        <p className="text-sm text-slate-600">
          Three fixed rules check every campaign and vehicle model. {plural(r.opportunities.length, "finding")} fired for {monthLabel(month)};
          the {shown.length === 1 ? "one" : `top ${shown.length}`} by spend at stake {shown.length === 1 ? "is" : "are"} shown. A finding marks a place to look; it does not say why the number moved.
        </p>
      </header>
      {shown.length === 0 ? (
        <p>No rule fired for {monthLabel(month)}.</p>
      ) : (
        <ol className="space-y-4">{shown.map((op, i) => <Card key={`${op.rule}-${op.subject_id}`} op={op} rank={i + 1} />)}</ol>
      )}
      <details className="text-sm">
        <summary className="cursor-pointer">The rules</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {Object.values(RULE_TEXT).map((t) => <li key={t}>{t}</li>)}
          <li>Qualification rates count blank CRM statuses as not qualified, so a campaign with many blanks can fire the second rule for missing data rather than weak leads.</li>
          <li>Campaigns do not target a model in this data, so spend at stake for a model is an estimate.</li>
        </ul>
      </details>
    </div>
  );
}
