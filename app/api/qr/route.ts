import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase-server";
import { generateUniqueShortCode } from "@/lib/short-code";
import { isQrType, validateDestination } from "@/lib/validate";
import { listQrCodesWithScanCounts } from "@/lib/qr-list";
import type { QrCode } from "@/lib/types";

export async function GET() {
  const qrCodes = await listQrCodesWithScanCounts();
  return NextResponse.json({ qrCodes });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body.label !== "string" || !body.label.trim()) {
    return NextResponse.json({ error: "Label is required" }, { status: 400 });
  }
  if (!isQrType(body.qr_type)) {
    return NextResponse.json({ error: "Invalid qr_type" }, { status: 400 });
  }

  const validationError = validateDestination(body.qr_type, body.destination);
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const supabase = getSupabaseServerClient();
  const shortCode = await generateUniqueShortCode();

  const { data, error } = await supabase
    .from("qr_codes")
    .insert({
      short_code: shortCode,
      label: body.label.trim(),
      campaign_tag: body.campaign_tag?.trim() || null,
      qr_type: body.qr_type,
      destination: body.destination,
    })
    .select("*")
    .single<QrCode>();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ qrCode: data }, { status: 201 });
}
