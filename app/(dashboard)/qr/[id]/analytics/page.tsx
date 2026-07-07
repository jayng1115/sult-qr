import { notFound } from "next/navigation";
import { getSupabaseServerClient } from "@/lib/supabase-server";
import {
  groupByDay,
  groupByDeviceType,
  groupByOs,
  groupByBrowser,
  groupByLocation,
} from "@/lib/analytics";
import type { QrCode, Scan } from "@/lib/types";
import { ScansOverTimeChart, BreakdownBarChart } from "./charts";

export const dynamic = "force-dynamic";

export default async function QrAnalyticsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = getSupabaseServerClient();

  const { data: qrCode } = await supabase
    .from("qr_codes")
    .select("*")
    .eq("id", id)
    .maybeSingle<QrCode>();

  if (!qrCode) notFound();

  const { data: scans } = await supabase
    .from("scans")
    .select("*")
    .eq("qr_code_id", id)
    .order("scanned_at", { ascending: true })
    .returns<Scan[]>();

  const allScans = scans ?? [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-semibold text-neutral-100">
          {qrCode.label} — Analytics
        </h1>
        <p className="text-sm text-neutral-400">{allScans.length} total scans</p>
      </div>

      <section className="rounded-lg border border-neutral-800 bg-neutral-900 p-4">
        <h2 className="mb-3 text-sm font-semibold text-neutral-300">Scans over time</h2>
        <ScansOverTimeChart data={groupByDay(allScans)} />
      </section>

      <div className="grid gap-6 md:grid-cols-3">
        <section className="rounded-lg border border-neutral-800 bg-neutral-900 p-4">
          <h2 className="mb-3 text-sm font-semibold text-neutral-300">Device type</h2>
          <BreakdownBarChart data={groupByDeviceType(allScans)} />
        </section>
        <section className="rounded-lg border border-neutral-800 bg-neutral-900 p-4">
          <h2 className="mb-3 text-sm font-semibold text-neutral-300">OS</h2>
          <BreakdownBarChart data={groupByOs(allScans)} />
        </section>
        <section className="rounded-lg border border-neutral-800 bg-neutral-900 p-4">
          <h2 className="mb-3 text-sm font-semibold text-neutral-300">Browser</h2>
          <BreakdownBarChart data={groupByBrowser(allScans)} />
        </section>
      </div>

      <section className="rounded-lg border border-neutral-800 bg-neutral-900 p-4">
        <h2 className="mb-3 text-sm font-semibold text-neutral-300">Location</h2>
        <BreakdownBarChart data={groupByLocation(allScans)} />
      </section>
    </div>
  );
}
