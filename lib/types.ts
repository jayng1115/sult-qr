export type QrType = "link" | "vcard" | "social" | "file";

export type LinkDestination = { url: string };

export type VCardDestination = {
  firstName: string;
  lastName?: string;
  org?: string;
  phone?: string;
  email?: string;
  url?: string;
};

export type SocialDestination = { platform: string; handleOrUrl: string };

export type FileDestination = { url: string };

export type Destination =
  | LinkDestination
  | VCardDestination
  | SocialDestination
  | FileDestination;

export type QrCode = {
  id: string;
  short_code: string;
  label: string;
  campaign_tag: string | null;
  qr_type: QrType;
  destination: Destination;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type Scan = {
  id: number;
  qr_code_id: string;
  scanned_at: string;
  ip_hash: string | null;
  country: string | null;
  city: string | null;
  device_type: string | null;
  os: string | null;
  browser: string | null;
  referrer: string | null;
  user_agent_raw: string | null;
};
