import type {
  Destination,
  LinkDestination,
  QrCode,
  SocialDestination,
  FileDestination,
} from "./types";

const SOCIAL_PREFIXES: Record<string, (handle: string) => string> = {
  instagram: (h) => `https://instagram.com/${h.replace(/^@/, "")}`,
  whatsapp: (h) => `https://wa.me/${h.replace(/[^\d+]/g, "")}`,
  tiktok: (h) => `https://tiktok.com/@${h.replace(/^@/, "")}`,
  facebook: (h) => `https://facebook.com/${h.replace(/^@/, "")}`,
  x: (h) => `https://x.com/${h.replace(/^@/, "")}`,
  linkedin: (h) => `https://linkedin.com/in/${h.replace(/^@/, "")}`,
};

// Returns null for the 'vcard' type, since that's served as a .vcf response
// directly by the redirect route rather than resolved to a URL.
export function resolveRedirectTarget(qr: QrCode): string | null {
  switch (qr.qr_type) {
    case "link":
      return (qr.destination as LinkDestination).url;
    case "file":
      return (qr.destination as FileDestination).url;
    case "social": {
      const dest = qr.destination as SocialDestination;
      if (/^https?:\/\//i.test(dest.handleOrUrl)) return dest.handleOrUrl;
      const builder = SOCIAL_PREFIXES[dest.platform.toLowerCase()];
      return builder ? builder(dest.handleOrUrl) : dest.handleOrUrl;
    }
    case "vcard":
      return null;
    default:
      return null;
  }
}

export function destinationSummary(qr: QrCode): string {
  const dest = qr.destination as Destination;
  switch (qr.qr_type) {
    case "link":
      return (dest as LinkDestination).url;
    case "file":
      return (dest as FileDestination).url;
    case "social": {
      const social = dest as SocialDestination;
      return `${social.platform}: ${social.handleOrUrl}`;
    }
    case "vcard": {
      const v = dest as import("./types").VCardDestination;
      return `${v.firstName} ${v.lastName ?? ""}`.trim();
    }
    default:
      return "";
  }
}
