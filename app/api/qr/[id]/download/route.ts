import QRCode from "qrcode";
import { getSupabaseServerClient } from "@/lib/supabase-server";
import { getRedirectUrl } from "@/lib/config";
import type { QrCode } from "@/lib/types";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const url = new URL(req.url);
  const format = url.searchParams.get("format") === "svg" ? "svg" : "png";
  const size = Math.min(
    Math.max(Number(url.searchParams.get("size")) || 512, 128),
    2000
  );

  const supabase = getSupabaseServerClient();
  const { data: qrCode, error } = await supabase
    .from("qr_codes")
    .select("*")
    .eq("id", id)
    .maybeSingle<QrCode>();

  if (error || !qrCode) {
    return new Response("Not found", { status: 404 });
  }

  const target = getRedirectUrl(qrCode.short_code);
  const filenameBase = qrCode.label.replace(/[^a-z0-9-_]+/gi, "-").toLowerCase();

  if (format === "svg") {
    const svg = await QRCode.toString(target, {
      type: "svg",
      errorCorrectionLevel: "H",
      margin: 1,
    });
    return new Response(svg, {
      headers: {
        "Content-Type": "image/svg+xml",
        "Content-Disposition": `attachment; filename="${filenameBase}-qr.svg"`,
      },
    });
  }

  const png = await QRCode.toBuffer(target, {
    type: "png",
    errorCorrectionLevel: "H",
    margin: 1,
    width: size,
  });

  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition": `attachment; filename="${filenameBase}-qr.png"`,
    },
  });
}
