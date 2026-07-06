import { waitUntil } from "@vercel/functions";
import { getSupabaseServerClient } from "@/lib/supabase-server";
import { logScan } from "@/lib/scan";
import { resolveRedirectTarget } from "@/lib/destination";
import { buildVCard } from "@/lib/vcard";
import type { QrCode, VCardDestination } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;
  const supabase = getSupabaseServerClient();

  const { data: qr, error } = await supabase
    .from("qr_codes")
    .select("*")
    .eq("short_code", code)
    .maybeSingle<QrCode>();

  if (error || !qr || !qr.is_active) {
    return new Response("Not found", { status: 404 });
  }

  waitUntil(logScan(req, qr.id));

  if (qr.qr_type === "vcard") {
    const vcard = buildVCard(qr.destination as VCardDestination);
    return new Response(vcard, {
      status: 200,
      headers: {
        "Content-Type": "text/vcard; charset=utf-8",
        "Content-Disposition": `attachment; filename="${qr.short_code}.vcf"`,
      },
    });
  }

  const target = resolveRedirectTarget(qr);
  if (!target) {
    return new Response("Not found", { status: 404 });
  }

  return Response.redirect(target, 302);
}
