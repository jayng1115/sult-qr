import { getSupabaseServerClient } from "./supabase-server";
import type { QrCode, Scan } from "./types";

export type QrCodeWithCount = QrCode & { scan_count: number };

export async function listQrCodesWithScanCounts(): Promise<QrCodeWithCount[]> {
  const supabase = getSupabaseServerClient();

  const { data: qrCodes } = await supabase
    .from("qr_codes")
    .select("*")
    .order("created_at", { ascending: false })
    .returns<QrCode[]>();

  const { data: scans } = await supabase
    .from("scans")
    .select("qr_code_id")
    .returns<Pick<Scan, "qr_code_id">[]>();

  const scanCounts = new Map<string, number>();
  for (const scan of scans ?? []) {
    scanCounts.set(scan.qr_code_id, (scanCounts.get(scan.qr_code_id) ?? 0) + 1);
  }

  return (qrCodes ?? []).map((qr) => ({
    ...qr,
    scan_count: scanCounts.get(qr.id) ?? 0,
  }));
}
