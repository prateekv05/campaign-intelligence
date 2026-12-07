"use client";
import { Info } from "@/components/Info";
import { Area, AreaChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

// Charts only: every number is computed on the server and passed in.
export interface Series { key: string; name: string; color: string }
export type Row = Record<string, string | number | null>;

interface Props { title: string; term: string; note?: string; type: "line" | "area"; data: Row[]; series: Series[]; money?: boolean }

export function ChartCard({ title, term, note, type, data, series, money = false }: Props) {
  const fmt = (v: unknown) =>
    typeof v === "number" ? `${money ? "$" : ""}${v.toLocaleString("en-US", { maximumFractionDigits: 0 })}` : "not available";
  const axes = [
    <CartesianGrid key="grid" strokeDasharray="3 3" vertical={false} />,
    <XAxis key="x" dataKey="label" interval={0} tick={{ fontSize: 11 }} />,
    <YAxis key="y" tick={{ fontSize: 12 }} tickFormatter={fmt} />,
    <Tooltip key="tip" formatter={fmt} />,
    <Legend key="legend" itemSorter={null} />,
  ];
  return (
    <figure className="card min-w-0">
      <figcaption className="mb-2 font-medium">{title}<Info term={term} label={title} /></figcaption>
      <div className="h-56 w-full" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          {type === "line" ? (
            <LineChart data={data} margin={{ top: 8, right: 28, bottom: 0, left: 0 }}>
              {axes}
              {series.map((s) => <Line key={s.key} dataKey={s.key} name={s.name} stroke={s.color} strokeWidth={2} isAnimationActive={false} />)}
            </LineChart>
          ) : (
            <AreaChart data={data} margin={{ top: 8, right: 28, bottom: 0, left: 0 }}>
              {axes}
              {series.map((x) => <Area key={x.key} dataKey={x.key} name={x.name} stroke={x.color} fill={x.color} fillOpacity={0.18} strokeWidth={2} isAnimationActive={false} />)}
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>{title}</caption>
        <thead><tr><th>Item</th>{series.map((s) => <th key={s.key}>{s.name}</th>)}</tr></thead>
        <tbody>
          {data.map((r) => <tr key={String(r.label)}><td>{r.label}</td>{series.map((s) => <td key={s.key}>{fmt(r[s.key])}</td>)}</tr>)}
        </tbody>
      </table>
      {note && <p className="mt-2 text-sm text-slate-600">{note}</p>}
    </figure>
  );
}
