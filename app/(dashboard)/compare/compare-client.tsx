"use client";

import { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import type { QrCodeWithCount } from "@/lib/qr-list";

export default function CompareClient({ qrCodes }: { qrCodes: QrCodeWithCount[] }) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const tags = useMemo(() => {
    const set = new Set<string>();
    for (const qr of qrCodes) if (qr.campaign_tag) set.add(qr.campaign_tag);
    return Array.from(set);
  }, [qrCodes]);

  const [tagFilter, setTagFilter] = useState<string>("all");

  const visibleQrCodes = useMemo(
    () => (tagFilter === "all" ? qrCodes : qrCodes.filter((q) => q.campaign_tag === tagFilter)),
    [qrCodes, tagFilter]
  );

  function toggle(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const chartData = qrCodes
    .filter((qr) => selectedIds.has(qr.id))
    .map((qr) => ({ name: qr.label, count: qr.scan_count }));

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <label className="text-sm text-neutral-400">Filter by tag:</label>
        <select
          value={tagFilter}
          onChange={(e) => setTagFilter(e.target.value)}
          className="rounded-md border border-neutral-700 bg-neutral-800 px-2 py-1 text-sm text-neutral-100"
        >
          <option value="all">All</option>
          {tags.map((tag) => (
            <option key={tag} value={tag}>
              {tag}
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-lg border border-neutral-800 bg-neutral-900">
        <table className="w-full text-sm">
          <thead className="border-b border-neutral-800 bg-neutral-900 text-left text-neutral-400">
            <tr>
              <th className="w-10 px-4 py-2" />
              <th className="px-4 py-2 font-medium">Label</th>
              <th className="px-4 py-2 font-medium">Tag</th>
              <th className="px-4 py-2 font-medium">Scans</th>
            </tr>
          </thead>
          <tbody>
            {visibleQrCodes.map((qr) => (
              <tr key={qr.id} className="border-b border-neutral-800 last:border-0">
                <td className="px-4 py-2">
                  <input
                    type="checkbox"
                    checked={selectedIds.has(qr.id)}
                    onChange={() => toggle(qr.id)}
                  />
                </td>
                <td className="px-4 py-2 font-medium text-neutral-100">{qr.label}</td>
                <td className="px-4 py-2 text-neutral-400">{qr.campaign_tag ?? "—"}</td>
                <td className="px-4 py-2 text-neutral-100">{qr.scan_count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {chartData.length > 0 && (
        <div className="rounded-lg border border-neutral-800 bg-neutral-900 p-4">
          <h2 className="mb-3 text-sm font-semibold text-neutral-300">
            Scan comparison
          </h2>
          <ResponsiveContainer width="100%" height={Math.max(150, chartData.length * 40)}>
            <BarChart data={chartData} layout="vertical" margin={{ left: 24 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#404040" />
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: "#a3a3a3" }} />
              <YAxis type="category" dataKey="name" width={140} tick={{ fontSize: 12, fill: "#a3a3a3" }} />
              <Tooltip
                contentStyle={{ background: "#171717", border: "1px solid #404040", borderRadius: 6 }}
                labelStyle={{ color: "#e5e5e5" }}
                itemStyle={{ color: "#e5e5e5" }}
              />
              <Bar dataKey="count" fill="#e5e5e5" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
