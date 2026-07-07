import Link from "next/link";
import { notFound } from "next/navigation";
import { getSupabaseServerClient } from "@/lib/supabase-server";
import { getRedirectUrl } from "@/lib/config";
import type { QrCode } from "@/lib/types";
import EditForm from "./edit-form";

export const dynamic = "force-dynamic";

export default async function QrDetailPage({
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

  const redirectUrl = getRedirectUrl(qrCode.short_code);

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <div>
        <h1 className="mb-1 text-xl font-semibold text-neutral-100">
          {qrCode.label}
        </h1>
        <p className="mb-4 text-sm text-neutral-400">{redirectUrl}</p>
        <EditForm qrCode={qrCode} />
      </div>

      <div>
        <div className="rounded-lg border border-neutral-800 bg-white p-6 text-center">
          <img
            src={`/api/qr/${qrCode.id}/download?format=png&size=400`}
            alt={`QR code for ${qrCode.label}`}
            className="mx-auto mb-4 h-64 w-64"
          />
          <div className="flex justify-center gap-3 text-sm text-neutral-900">
            <a
              href={`/api/qr/${qrCode.id}/download?format=png&size=2000`}
              className="rounded-md border border-neutral-300 px-3 py-1.5 hover:bg-neutral-50"
            >
              Download PNG (print)
            </a>
            <a
              href={`/api/qr/${qrCode.id}/download?format=svg`}
              className="rounded-md border border-neutral-300 px-3 py-1.5 hover:bg-neutral-50"
            >
              Download SVG
            </a>
          </div>
        </div>
        <Link
          href={`/qr/${qrCode.id}/analytics`}
          className="mt-4 block rounded-md bg-neutral-100 px-4 py-2 text-center text-sm font-medium text-neutral-900 hover:bg-white"
        >
          View analytics
        </Link>
      </div>
    </div>
  );
}
