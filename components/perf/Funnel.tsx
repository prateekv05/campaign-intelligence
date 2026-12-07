"use client";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export interface FunnelStage { stage: string; old: number; new: number }

// Chart only: the numbers are computed on the server and passed in. The table next to it carries the same values.
export function FunnelChart({ stages, oldLabel, newLabel }: { stages: FunnelStage[]; oldLabel: string; newLabel: string }) {
  return (
    <div className="h-64 w-full" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={stages} margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="stage" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip formatter={(v) => (typeof v === "number" ? v.toLocaleString("en-US") : String(v))} />
          <Legend />
          <Bar dataKey="old" name={oldLabel} fill="var(--color-muted)" />
          <Bar dataKey="new" name={newLabel} fill="var(--color-brand)" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
