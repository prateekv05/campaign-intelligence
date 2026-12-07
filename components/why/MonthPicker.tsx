import { monthLabel } from "@/lib/format";

// A plain GET form: the chosen month lives in the URL, so it works without client JavaScript and can be shared.
export function MonthPicker({ months, selected, compare, submitLabel = "Compare" }: { months: string[]; selected: string; compare?: string; submitLabel?: string }) {
  return (
    <form method="get" className="flex flex-wrap items-center gap-2 text-sm">
      <label htmlFor="month">Month</label>
      <select id="month" name="month" defaultValue={selected} className="rounded border border-slate-300 px-2 py-1">
        {months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
      </select>
      <button type="submit" className="rounded bg-slate-900 px-3 py-1 text-white">{submitLabel}</button>
      {compare && <span className="text-slate-600">vs {monthLabel(compare)}</span>}
    </form>
  );
}
