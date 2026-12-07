import { monthLabel } from "@/lib/format";

// A plain GET form: the chosen month lives in the URL, so it works without client JavaScript and can be shared.
export function MonthPicker({ months, selected, compare, submitLabel = "Compare" }: { months: string[]; selected: string; compare?: string; submitLabel?: string }) {
  return (
    <form method="get" className="flex flex-wrap items-center gap-2 text-sm">
      <label htmlFor="month">Month</label>
      <select id="month" name="month" defaultValue={selected} className="field px-2 py-1">
        {months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
      </select>
      <button type="submit" className="btn-primary">{submitLabel}</button>
      {compare && <span className="text-slate-600">vs {monthLabel(compare)}</span>}
    </form>
  );
}
