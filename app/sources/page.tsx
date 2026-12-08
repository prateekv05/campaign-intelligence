import { loadDataset } from "@/lib/data";
import { count, plural } from "@/lib/format";
import { buildSources, type Source, type SourceFile } from "@/lib/sources";

const range = (f: SourceFile) => (f.first === null ? "no dates" : `${f.first} to ${f.last}`);

function SourceCard({ source }: { source: Source }) {
  const whyId = `why-${source.id}`;
  return (
    <li className="card flex flex-col gap-3">
      <h2 className="text-lg font-semibold">{source.name}</h2>
      <p className="self-start rounded-full bg-amber-100 px-3 py-1 text-xs text-amber-900">Simulated: no live connection</p>
      <ul className="space-y-2 text-sm">
        {source.files.map((f) => (
          <li key={f.file}>
            <span className="font-medium">{f.file}</span>{f.part && <span className="text-slate-600"> ({f.part})</span>}
            <span className="block tabular-nums text-slate-600">{plural(f.rows, "row")}, {range(f)}</span>
          </li>
        ))}
      </ul>
      {source.issues.length === 0 ? (
        <p className="text-sm text-slate-600">No validation issues.</p>
      ) : (
        <details className="text-sm">
          <summary className="cursor-pointer">{plural(source.issues.length, "validation issue")}</summary>
          <ul className="mt-2 space-y-1">
            {source.issues.map((i, n) => (
              <li key={n}>{i.file}{i.line === null ? "" : ` line ${i.line}`}: {i.message} ({i.action})</li>
            ))}
          </ul>
        </details>
      )}
      <div className="mt-auto space-y-1">
        <button type="button" disabled aria-describedby={whyId} className="btn">Connect</button>
        <p id={whyId} className="text-xs text-slate-600">Disabled: this prototype has no live integrations. It reads sample CSV files.</p>
      </div>
    </li>
  );
}

// Data sources screen (docs/UX.md): a simulation of where each file would come from. Nothing is connected.
export default function Sources() {
  const { sources, joins } = buildSources(loadDataset());
  const unknownTotal = joins.unknownIds.reduce((sum, u) => sum + u.count, 0);
  const gaps = [
    {
      title: "Leads with no campaign",
      value: `${count(joins.leadsNoCampaign)} of ${count(joins.leadsTotal)} leads`,
      need: "A real integration would need tracking tags on every ad and landing page, and call tracking for phone leads.",
    },
    {
      title: "Blank CRM status",
      value: `${count(joins.leadsStatusBlank)} of ${count(joins.leadsTotal)} leads`,
      need: "It would need an agreed status for every lead in the CRM. Blank means not recorded, not unqualified.",
    },
    {
      title: "Sales not linked to a campaign",
      value: `${count(joins.salesNotLinked)} of ${count(joins.salesTotal)} sales`,
      need: "It would need CRM records matched to DMS sales. Today we cannot tell a walk-in from a failed match.",
    },
    {
      title: "Unknown IDs",
      value: unknownTotal === 0 ? "None found" : joins.unknownIds.map((u) => `${count(u.count)} in ${u.file}`).join(", "),
      need: "It would need the same campaign and lead IDs in every system, checked on each import.",
    },
  ];

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Data sources</h1>
        <p className="text-sm text-slate-600">
          Where each dataset would come from at a real dealership. Nothing here is connected. Counts and dates come from the synthetic CSV files, counting rows that passed validation.
        </p>
      </header>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {sources.map((s) => <SourceCard key={s.id} source={s} />)}
      </ul>
      <section aria-labelledby="joins" className="card space-y-3">
        <h2 id="joins" className="text-lg font-semibold">Where records fail to join</h2>
        <p className="text-sm text-slate-600">All months in the data.</p>
        <dl className="space-y-3 text-sm">
          {gaps.map((g) => (
            <div key={g.title}>
              <dt className="font-medium">{g.title}: <span className="tabular-nums">{g.value}</span></dt>
              <dd className="text-slate-600">{g.need}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
