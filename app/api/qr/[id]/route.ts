import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase-server";
import { validateDestination } from "@/lib/validate";
import type { QrCode } from "@/lib/types";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = getSupabaseServerClient();

  const { data: qrCode, error } = await supabase
    .from("qr_codes")
    .select("*")
    .eq("id", id)
    .maybeSingle<QrCode>();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!qrCode) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ qrCode });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const supabase = getSupabaseServerClient();
  const { data: existing, error: fetchError } = await supabase
    .from("qr_codes")
    .select("*")
    .eq("id", id)
    .maybeSingle<QrCode>();

  if (fetchError || !existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };

  if (typeof body.label === "string" && body.label.trim()) {
    update.label = body.label.trim();
  }
  if (body.campaign_tag !== undefined) {
    update.campaign_tag = body.campaign_tag?.trim() || null;
  }
  if (typeof body.is_active === "boolean") {
    update.is_active = body.is_active;
  }
  if (body.destination !== undefined) {
    const validationError = validateDestination(existing.qr_type, body.destination);
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }
    update.destination = body.destination;
  }

  const { data, error } = await supabase
    .from("qr_codes")
    .update(update)
    .eq("id", id)
    .select("*")
    .single<QrCode>();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ qrCode: data });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = getSupabaseServerClient();

  const { error } = await supabase.from("qr_codes").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
