import type { Scan } from "./types";

export type DailyCount = { date: string; count: number };
export type BreakdownItem = { name: string; count: number };

export function groupByDay(scans: Scan[]): DailyCount[] {
  const counts = new Map<string, number>();
  for (const scan of scans) {
    const day = scan.scanned_at.slice(0, 10);
    counts.set(day, (counts.get(day) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

function groupBy(scans: Scan[], key: keyof Scan): BreakdownItem[] {
  const counts = new Map<string, number>();
  for (const scan of scans) {
    const value = (scan[key] as string | null) ?? "Unknown";
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

export function groupByDeviceType(scans: Scan[]): BreakdownItem[] {
  return groupBy(scans, "device_type");
}

export function groupByOs(scans: Scan[]): BreakdownItem[] {
  return groupBy(scans, "os");
}

export function groupByBrowser(scans: Scan[]): BreakdownItem[] {
  return groupBy(scans, "browser");
}

export function groupByLocation(scans: Scan[]): BreakdownItem[] {
  const counts = new Map<string, number>();
  for (const scan of scans) {
    const label = [scan.city, scan.country].filter(Boolean).join(", ") || "Unknown";
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}
