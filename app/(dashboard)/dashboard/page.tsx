import Link from "next/link";
import { listQrCodesWithScanCounts } from "@/lib/qr-list";
import { destinationSummary } from "@/lib/destination";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const qrCodes = await listQrCodesWithScanCounts();

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-neutral-100">QR Codes</h1>
        <Link
          href="/qr/new"
          className="rounded-md bg-neutral-100 px-3 py-1.5 text-sm font-medium text-neutral-900 hover:bg-white"
        >
          + New QR
        </Link>
      </div>

      {qrCodes.length === 0 ? (
        <p className="text-sm text-neutral-400">
          No QR codes yet. Create your first one to get started.
        </p>
      ) : (
        <div className="overflow-hidden rounded-lg border border-neutral-800 bg-neutral-900">
          <table className="w-full text-sm">
            <thead className="border-b border-neutral-800 bg-neutral-900 text-left text-neutral-400">
              <tr>
                <th className="px-4 py-2 font-medium">Label</th>
                <th className="px-4 py-2 font-medium">Type</th>
                <th className="px-4 py-2 font-medium">Campaign</th>
                <th className="px-4 py-2 font-medium">Destination</th>
                <th className="px-4 py-2 font-medium">Scans</th>
                <th className="px-4 py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {qrCodes.map((qr) => (
                <tr key={qr.id} className="border-b border-neutral-800 last:border-0">
                  <td className="px-4 py-2">
                    <Link href={`/qr/${qr.id}`} className="font-medium text-neutral-100 hover:underline">
                      {qr.label}
                    </Link>
                  </td>
                  <td className="px-4 py-2 text-neutral-400">{qr.qr_type}</td>
                  <td className="px-4 py-2 text-neutral-400">{qr.campaign_tag ?? "—"}</td>
                  <td className="max-w-xs truncate px-4 py-2 text-neutral-400">
                    {destinationSummary(qr)}
                  </td>
                  <td className="px-4 py-2 text-neutral-100">{qr.scan_count}</td>
                  <td className="px-4 py-2">
                    <span
                      className={
                        qr.is_active
                          ? "rounded-full bg-green-900/40 px-2 py-0.5 text-xs text-green-300"
                          : "rounded-full bg-neutral-800 px-2 py-0.5 text-xs text-neutral-400"
                      }
                    >
                      {qr.is_active ? "Active" : "Paused"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
