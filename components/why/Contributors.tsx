import { Info } from "@/components/Info";
import { count, decimal, money, monthLabel, pct, signedPct } from "@/lib/format";
import type { FactorEvidence, WhyReport } from "@/lib/why";
import { SmallSample } from "./parts";

// Possible explanations to check, worded as "may be". Fixed text: the data cannot confirm any of them.
const MAY_BE: Record<string, string> = {
  spend_per_lead: "may be higher auction costs, a shift in spend toward costlier campaigns, or a change in program fees",
  leads_per_qualified: "may be lower lead quality, a change in how leads are qualified, or CRM statuses not being recorded",
  qualified_per_appointment: "may be slower follow-up or fewer qualified leads being booked",
  appointments_per_show: "may be more or fewer booked visits turning up",
  shown_per_sale: "may be a change in inventory, pricing, incentives or sales-floor conversion, none of which is in this data",
};

const FORMULA: Record<string, string> = {
  spend_per_lead: "spend / leads",
  leads_per_qualified: "leads / qualified leads",
  qualified_per_appointment: "qualified leads / appointments",
  appointments_per_show: "appointments / shown",
  shown_per_sale: "shown / attributed sales",
};

function Factor({ f, r }: { f: FactorEvidence; r: WhyReport }) {
  const withShare = r.decomposition.shares_available && f.share !== null;
  const o = monthLabel(r.compare_month);
  const n = monthLabel(r.month);
  const negative = withShare && (f.share as number) < 0;
  const val = (v: number | null) => (f.key === "spend_per_lead" ? money(v, 2) : decimal(v));
  return (
    <li className="rounded-2xl border border-slate-100 bg-white p-3 shadow-sm">
      <details>
        <summary className="cursor-pointer">
          <strong>{f.label}</strong>{" "}
          {!withShare ? <>moved from {val(f.old)} to {val(f.new)}</> : negative
            ? <>pushed the other way ({pct(f.share, 0)} of the change in cost per sale)</>
            : <>contributed to {pct(f.share, 0)} of the change in cost per sale</>}
          {f.small_sample && <SmallSample />}
        </summary>
        <dl className="mt-2 space-y-1 text-sm text-slate-700">
          <div><dt className="inline font-medium">Source: </dt><dd className="inline">{f.label} = {FORMULA[f.key] ?? f.key}</dd></div>
          <div><dt className="inline font-medium">{o}: </dt><dd className="inline">{val(f.old)} (on {count(f.records_old)} {f.basis})</dd></div>
          <div><dt className="inline font-medium">{n}: </dt><dd className="inline">{val(f.new)} (on {count(f.records_new)} {f.basis})</dd></div>
          <div className="text-slate-600">This {MAY_BE[f.key] ?? "may have several causes"}. Arithmetic accounting, not proof of cause.</div>
          {f.key === "leads_per_qualified" && r.new.unattributed.leads_status_blank > 0 && (
            <div className="text-amber-900">{r.new.unattributed.leads_status_blank} leads in {n} have no recorded status, which inflates this factor.</div>
          )}
        </dl>
      </details>
    </li>
  );
}

export function Contributors({ report }: { report: WhyReport }) {
  const d = report.decomposition;
  return (
    <div className="space-y-4">
      {d.shares_available ? (
        <p className="text-sm text-slate-600">
          Cost per sale splits exactly into five funnel steps. Shares add up to 100%; a negative share pushed the other way.
        </p>
      ) : (
        <p className="rounded bg-slate-100 p-2 text-sm">
          Shares are not shown: {d.reason === "small_change" ? "cost per sale moved by less than 2%, so splitting it would amplify noise" : "a funnel step is zero or unavailable in one of the months"}. Factor values are listed below.
        </p>
      )}
      <ul className="space-y-2">{report.factors.map((f) => <Factor key={f.key} f={f} r={report} />)}</ul>

      <div>
        <h3 className="mb-1 font-medium">Evidence by campaign</h3>
        <p className="mb-2 text-sm text-slate-600">
          Sorted by change in spend. Spend share is each campaign&apos;s part of the account&apos;s total spend change.
          Attributed sales are few per campaign, so cost per sale is not shown at campaign level.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-slate-600">
                <th className="py-1 pr-3">Campaign</th><th className="pr-3 text-right">Spend</th><th className="pr-3 text-right">Spend change</th>
                <th className="pr-3 text-right">Share<Info term="spend_share" label="Share" /></th><th className="pr-3 text-right">Leads</th><th className="pr-3 text-right">Qualified<Info term="qualified" label="Qualified" /></th>
                <th className="pr-3 text-right">Cost / qualified<Info term="cost_per_qualified_lead" label="Cost / qualified" /></th><th className="pr-3 text-right">Sales<Info term="sales" label="Sales" /></th><th className="text-right">No status<Info term="blank_status" label="No status" /></th>
              </tr>
            </thead>
            <tbody>
              {report.campaigns.map((c) => (
                <tr key={c.campaign_id} className="border-b border-slate-100">
                  <td className="py-1 pr-3">{c.campaign_name}<span className="text-slate-500"> ({c.channel})</span></td>
                  <td className="pr-3 text-right tabular-nums">{money(c.new.spend)}</td>
                  <td className="pr-3 text-right tabular-nums">{c.spend_change >= 0 ? "+" : "-"}{money(Math.abs(c.spend_change))}</td>
                  <td className="pr-3 text-right tabular-nums">{pct(c.spend_change_share, 0)}</td>
                  <td className="pr-3 text-right tabular-nums">{count(c.old.leads)} → {count(c.new.leads)}</td>
                  <td className="pr-3 text-right tabular-nums">{count(c.old.qualified)} → {count(c.new.qualified)}</td>
                  <td className="pr-3 text-right tabular-nums">
                    {money(c.old.cost_per_qualified_lead)} → {money(c.new.cost_per_qualified_lead)} ({signedPct(c.cpql_change_pct, 0)})
                    {c.small_sample_cpql && <SmallSample />}
                  </td>
                  <td className="pr-3 text-right tabular-nums">{count(c.old.sales)} → {count(c.new.sales)}{c.small_sample_sales && <SmallSample />}</td>
                  <td className="text-right tabular-nums">{count(c.new.unknown_status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
