import type { Destination, QrType } from "./types";

export function validateDestination(
  qrType: QrType,
  destination: unknown
): string | null {
  if (typeof destination !== "object" || destination === null) {
    return "Destination must be an object";
  }
  const dest = destination as Record<string, unknown>;

  switch (qrType) {
    case "link":
    case "file":
      if (typeof dest.url !== "string" || !dest.url.trim()) {
        return "A URL is required";
      }
      if (!/^https?:\/\//i.test(dest.url)) {
        return "URL must start with http:// or https://";
      }
      return null;
    case "social":
      if (typeof dest.platform !== "string" || !dest.platform.trim()) {
        return "Platform is required";
      }
      if (typeof dest.handleOrUrl !== "string" || !dest.handleOrUrl.trim()) {
        return "Handle or URL is required";
      }
      return null;
    case "vcard":
      if (typeof dest.firstName !== "string" || !dest.firstName.trim()) {
        return "First name is required";
      }
      return null;
    default:
      return "Unknown QR type";
  }
}

export function isQrType(value: unknown): value is QrType {
  return (
    typeof value === "string" &&
    ["link", "vcard", "social", "file"].includes(value)
  );
}

export type { Destination };
