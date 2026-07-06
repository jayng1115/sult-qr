import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase-server";

export async function GET(req: Request) {
  const authHeader = req.headers.get("authorization");
  const expected = process.env.CRON_SECRET;

  if (!expected || authHeader !== `Bearer ${expected}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();
  const { error } = await supabase.from("health_pings").insert({});

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Keep the table tiny: only the 30 most recent pings are needed.
  const { data: old } = await supabase
    .from("health_pings")
    .select("id")
    .order("pinged_at", { ascending: false })
    .range(30, 1000);

  if (old && old.length > 0) {
    await supabase
      .from("health_pings")
      .delete()
      .in("id", old.map((row) => row.id));
  }

  return NextResponse.json({ ok: true });
}
