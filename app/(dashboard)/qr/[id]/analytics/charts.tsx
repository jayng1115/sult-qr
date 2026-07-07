"use client";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from "recharts";
import type { DailyCount, BreakdownItem } from "@/lib/analytics";

const AXIS_TICK = { fontSize: 12, fill: "#a3a3a3" };
const GRID_STROKE = "#404040";
const TOOLTIP_STYLE = {
  contentStyle: { background: "#171717", border: "1px solid #404040", borderRadius: 6 },
  labelStyle: { color: "#e5e5e5" },
  itemStyle: { color: "#e5e5e5" },
};

export function ScansOverTimeChart({ data }: { data: DailyCount[] }) {
  if (data.length === 0) {
    return <p className="text-sm text-neutral-400">No scans yet.</p>;
  }
  return (
    <ResponsiveContainer width="100%" height={250}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
        <XAxis dataKey="date" tick={AXIS_TICK} />
        <YAxis allowDecimals={false} tick={AXIS_TICK} />
        <Tooltip {...TOOLTIP_STYLE} />
        <Line type="monotone" dataKey="count" stroke="#e5e5e5" strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function BreakdownBarChart({ data }: { data: BreakdownItem[] }) {
  if (data.length === 0) {
    return <p className="text-sm text-neutral-400">No data yet.</p>;
  }
  return (
    <ResponsiveContainer width="100%" height={Math.max(120, data.length * 36)}>
      <BarChart data={data} layout="vertical" margin={{ left: 24 }}>
        <XAxis type="number" allowDecimals={false} tick={AXIS_TICK} />
        <YAxis type="category" dataKey="name" width={120} tick={AXIS_TICK} />
        <Tooltip {...TOOLTIP_STYLE} />
        <Bar dataKey="count" fill="#e5e5e5" radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
