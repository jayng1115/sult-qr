import crypto from "crypto";
import { UAParser } from "ua-parser-js";
import { getSupabaseServerClient } from "./supabase-server";

function hashIp(ip: string | null): string | null {
  if (!ip) return null;
  const salt = process.env.IP_HASH_SALT ?? "";
  return crypto.createHash("sha256").update(salt + ip).digest("hex");
}

function firstForwardedIp(header: string | null): string | null {
  if (!header) return null;
  return header.split(",")[0]?.trim() || null;
}

// Vercel's x-vercel-ip-city header value is URI-encoded (e.g. "San%20Francisco").
function decodeGeoHeader(value: string | null): string | null {
  if (!value) return null;
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export async function logScan(req: Request, qrCodeId: string): Promise<void> {
  const headers = req.headers;
  const userAgent = headers.get("user-agent") ?? "";
  const { browser, os, device } = new UAParser(userAgent).getResult();

  const supabase = getSupabaseServerClient();
  const { error } = await supabase.from("scans").insert({
    qr_code_id: qrCodeId,
    ip_hash: hashIp(firstForwardedIp(headers.get("x-forwarded-for"))),
    country: headers.get("x-vercel-ip-country"),
    city: decodeGeoHeader(headers.get("x-vercel-ip-city")),
    device_type: device.type ?? "desktop",
    os: os.name ?? null,
    browser: browser.name ?? null,
    referrer: headers.get("referer"),
    user_agent_raw: userAgent,
  });

  if (error) {
    console.error("Failed to log scan", error);
  }
}
