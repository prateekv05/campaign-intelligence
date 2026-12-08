import { Info } from "@/components/Info";
import { loadDataset } from "@/lib/data";
import { createContext, monthlyTrend, type Metrics, type Ratio } from "@/lib/metrics";
import { count, money, monthLabel, pct } from "@/lib/format";
import { buildWhy, comparableMonths, isSmallSample, MIN_EVENTS, pickMonth, previousMonth } from "@/lib/why";
import { NoData } from "@/components/NoData";
import { ChannelSpend } from "@/components/perf/ChannelSpend";
import { ChartCard } from "@/components/perf/Charts";
import { FunnelChart } from "@/components/perf/Funnel";
import { KpiTiles } from "@/components/perf/KpiTiles";
import { MetricsTable } from "@/components/perf/MetricsTable";
import { MonthPicker } from "@/components/why/MonthPicker";
import { SmallSample } from "@/components/why/parts";

// Each funnel step and the rate that leads into it (docs/METRICS.md).
const STAGES: { key: keyof Metrics; label: string; rate?: keyof Metrics; rateLabel?: string; den?: keyof Metrics }[] = [
  { key: "leads", label: "Leads" },
  { key: "qualified", label: "Qualified", rate: "qualification_rate", rateLabel: "qualification rate", den: "leads" },
  { key: "appointments", label: "Appointments", rate: "appointment_rate", rateLabel: "appointment rate", den: "qualified" },
  { key: "shown", label: "Shown", rate: "show_rate", rateLabel: "show rate", den: "appointments" },
  { key: "sales", label: "Attributed sales", rate: "close_rate", rateLabel: "close rate", den: "shown" },
];

// Performance screen (docs/UX.md): spend, leads, appointments and sales by channel and campaign, and the funnel. All computed.
export default async function Performance({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const { data, issues } = loadDataset();
  const ctx = createContext(data);
  const months = comparableMonths(ctx);
  const month = pickMonth(months, (await searchParams).month);
  if (!month) return <NoData title="Performance" issues={issues.length} />;

  const r = buildWhy(ctx, month);
  const o = monthLabel(r.compare_month);
  const n = monthLabel(month);
  const stages = STAGES.map((s) => ({ stage: s.label, old: r.old.total[s.key] as number, new: r.new.total[s.key] as number }));
  const channels = Object.entries(r.new.by_channel).map(([name, m]) => ({ id: name, name, m, funnel: r.funnel.by_channel[name]! }));
  const campaigns = Object.entries(r.new.by_campaign)
    .map(([id, m]) => ({ id, name: m.campaign_name, note: m.channel, m, funnel: r.funnel.by_campaign[id]! }))
    .sort((a, b) => b.m.spend - a.m.spend);
  const u = r.new.unattributed;
  const trend = monthlyTrend(ctx, month).map((p) => ({ label: `${monthLabel(p.month).slice(0, 3)} ${p.month.slice(0, 4)}`, ...p.metrics }));
  const fewSales = trend.filter((p) => p.sales < MIN_EVENTS).map((p) => p.label);
  const spendByChannel = channels.map((c) => ({ label: c.name, old: r.old.by_channel[c.name]?.spend ?? null, new: c.m.spend }));

  return (
    <div className="space-y-3">
      <header className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight">Performance</h1>
        <MonthPicker months={months} selected={month} compare={previousMonth(month)} />
        <p className="text-sm text-slate-600">
          {n}, with {o} for comparison. Rates are activity ratios within each month, not a cohort followed over time. Attribution is single-source: the campaign on the lead.
        </p>
      </header>

      <KpiTiles changes={r.changes} month={month} compareLabel={o} blankStatus={u.leads_status_blank} />

      <div className="grid gap-3 lg:grid-cols-[1.6fr_1fr]">
        <ChartCard
          title="Cost per sale by month" term="chart_cost_per_sale" type="area" money data={trend}
          series={[{ key: "cost_per_sale", name: "Cost per sale", color: "var(--color-brand-light)" }]}
          note={fewSales.length > 0 ? `Small sample (under ${MIN_EVENTS} attributed sales): ${fewSales.join(", ")}.` : undefined}
        />
        <ChannelSpend rows={spendByChannel} compareLabel={o} />
      </div>
      <ChartCard
        title="Leads and qualified leads by month" term="chart_leads" type="line" data={trend}
        series={[{ key: "leads", name: "Leads", color: "var(--color-muted)" }, { key: "qualified", name: "Qualified", color: "var(--color-brand)" }]}
        note="Leads with a blank CRM status are counted as not qualified."
      />

      <section aria-labelledby="funnel" className="card space-y-3 overflow-x-auto">
        <h2 id="funnel" className="text-lg font-semibold">Funnel<Info term="chart_funnel" label="Funnel" /></h2>
        <FunnelChart stages={stages} oldLabel={o} newLabel={n} />
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-slate-600">
              <th className="py-1 pr-3">Stage</th><th className="pr-3 text-right">{o}</th><th className="pr-3 text-right">{n}</th>
              <th className="pr-3">Step rate</th><th className="pr-3 text-right">{o}</th><th className="text-right">{n}</th>
            </tr>
          </thead>
          <tbody>
            {STAGES.map((s) => {
              const small = s.den ? isSmallSample([r.old.total[s.den] as number, r.new.total[s.den] as number, r.old.total[s.key] as number, r.new.total[s.key] as number]) : false;
              return (
                <tr key={s.key} className="border-b border-slate-100">
                  <td className="py-1 pr-3">{s.label}</td>
                  <td className="pr-3 text-right tabular-nums">{count(r.old.total[s.key] as number)}</td>
                  <td className="pr-3 text-right tabular-nums">{count(r.new.total[s.key] as number)}</td>
                  <td className="pr-3 text-slate-600">{s.rateLabel ?? ""}{s.rate && <Info term={s.rate} label={s.rateLabel ?? s.label} />}{small && <SmallSample />}</td>
                  <td className="pr-3 text-right tabular-nums">{s.rate ? pct(r.old.total[s.rate] as Ratio) : ""}</td>
                  <td className="text-right tabular-nums">{s.rate ? pct(r.new.total[s.rate] as Ratio) : ""}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="text-sm text-slate-600">
          Spend {money(r.new.total.spend)} in {n} against {money(r.old.total.spend)} in {o}. Not in these numbers: {count(u.leads)} leads with no campaign,{" "}
          {count(u.sales)} sales not linked to a campaign (walk-in or unmatched; {money(u.gross_profit)} of gross profit), and {count(u.leads_status_blank)} attributed leads with a blank CRM status
          (counted as not qualified in the rates).
        </p>
      </section>

      <section aria-labelledby="by-channel" className="card space-y-3 overflow-x-auto">
        <h2 id="by-channel" className="text-lg font-semibold">By channel, {n}</h2>
        <MetricsTable rows={channels} total={r.new.total} totalFunnel={r.funnel.total} caption={`Metrics by channel, ${n}`} />
        <p className="text-sm text-slate-600">SEO and marketplace spend are program fees, not auction spend, so their costs and gross profit per ad dollar are not comparable with paid search or Meta. Gross profit excludes other costs. Step groups say where to look, not why; we have no data on response time or staffing.</p>
      </section>

      <section aria-labelledby="by-campaign" className="card space-y-3 overflow-x-auto">
        <h2 id="by-campaign" className="text-lg font-semibold">By campaign, {n}</h2>
        <MetricsTable rows={campaigns} total={r.new.total} totalFunnel={r.funnel.total} caption={`Metrics by campaign, ${n}`} />
        <p className="text-sm text-slate-600">SEO and marketplace spend are program fees, so do not compare their gross profit per ad dollar with other campaigns. Gross profit excludes other costs.</p>
      </section>

      <section aria-labelledby="by-model" className="card space-y-3 overflow-x-auto">
        <h2 id="by-model" className="text-lg font-semibold">By vehicle model</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-slate-600">
              <th className="py-1 pr-3">Model</th>
              <th className="pr-3 text-right">Units available, {o}<Info term="units_available" label="Units available" /></th><th className="pr-3 text-right">Units available, {n}<Info term="units_available" label="Units available" /></th>
              <th className="pr-3 text-right">Leads asking, {n}<Info term="leads_asking" label="Leads asking" /></th><th className="text-right">Vehicles sold, {n}<Info term="units_sold" label="Vehicles sold" /></th>
            </tr>
          </thead>
          <tbody>
            {r.models_new.map((m) => (
              <tr key={m.model} className="border-b border-slate-100">
                <td className="py-1 pr-3">{m.model}</td>
                <td className="pr-3 text-right tabular-nums">{count(r.models_old.find((x) => x.model === m.model)?.units_available ?? null)}</td>
                <td className="pr-3 text-right tabular-nums">{count(m.units_available)}</td>
                <td className="pr-3 text-right tabular-nums">{count(m.leads_interest)}</td>
                <td className="text-right tabular-nums">{count(m.units_sold)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-sm text-slate-600">Leads asking counts attributed leads only. Vehicles sold counts every sale, attributed or not.</p>
      </section>
    </div>
  );
}
