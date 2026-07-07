import { listQrCodesWithScanCounts } from "@/lib/qr-list";
import CompareClient from "./compare-client";

export const dynamic = "force-dynamic";

export default async function ComparePage() {
  const qrCodes = await listQrCodesWithScanCounts();

  return (
    <div>
      <h1 className="mb-4 text-xl font-semibold text-neutral-100">
        Compare campaigns
      </h1>
      <CompareClient qrCodes={qrCodes} />
    </div>
  );
}
