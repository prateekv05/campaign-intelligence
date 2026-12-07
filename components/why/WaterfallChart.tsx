"use client";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, XAxis, YAxis } from "recharts";

export interface WaterfallBar { name: string; range: [number, number]; text: string; kind: "total" | "up" | "down" }

const FILL: Record<WaterfallBar["kind"], string> = { total: "var(--color-brand)", up: "var(--color-coral)", down: "var(--color-brand-light)" };

// Chart only: values and wording are prepared on the server. A hidden list carries the same text for screen readers.
export function WaterfallChart({ bars }: { bars: WaterfallBar[] }) {
  return (
    <div className="h-72 min-w-[40rem]" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={bars} margin={{ top: 24, right: 8, bottom: 8, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="name" interval={0} tick={{ fontSize: 11 }} height={48} />
          <YAxis tick={{ fontSize: 12 }} tickFormatter={(v: number) => `$${v.toLocaleString("en-US")}`} />
          <Bar dataKey="range" isAnimationActive={false}>
            {bars.map((b) => <Cell key={b.name} fill={FILL[b.kind]} />)}
            <LabelList dataKey="text" position="top" style={{ fontSize: 12, fill: "#0f172a" }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
