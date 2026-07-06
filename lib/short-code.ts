import { customAlphabet } from "nanoid";
import { getSupabaseServerClient } from "./supabase-server";

// Avoids visually ambiguous characters (0/O, 1/I/l).
const nanoid = customAlphabet(
  "23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz",
  7
);

export async function generateUniqueShortCode(): Promise<string> {
  const supabase = getSupabaseServerClient();

  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = nanoid();
    const { data } = await supabase
      .from("qr_codes")
      .select("id")
      .eq("short_code", candidate)
      .maybeSingle();
    if (!data) return candidate;
  }

  throw new Error("Could not generate a unique short code");
}
