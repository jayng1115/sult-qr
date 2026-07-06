import type { VCardDestination } from "./types";

function escapeVCardValue(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

export function buildVCard(dest: VCardDestination): string {
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${escapeVCardValue(dest.lastName ?? "")};${escapeVCardValue(dest.firstName)}`,
    `FN:${escapeVCardValue(`${dest.firstName} ${dest.lastName ?? ""}`.trim())}`,
  ];
  if (dest.org) lines.push(`ORG:${escapeVCardValue(dest.org)}`);
  if (dest.phone) lines.push(`TEL;TYPE=CELL:${escapeVCardValue(dest.phone)}`);
  if (dest.email) lines.push(`EMAIL:${escapeVCardValue(dest.email)}`);
  if (dest.url) lines.push(`URL:${escapeVCardValue(dest.url)}`);
  lines.push("END:VCARD");
  return lines.join("\r\n");
}
