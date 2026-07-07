"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type {
  QrCode,
  LinkDestination,
  VCardDestination,
  SocialDestination,
  FileDestination,
} from "@/lib/types";

export default function EditForm({ qrCode }: { qrCode: QrCode }) {
  const router = useRouter();
  const [label, setLabel] = useState(qrCode.label);
  const [campaignTag, setCampaignTag] = useState(qrCode.campaign_tag ?? "");
  const [isActive, setIsActive] = useState(qrCode.is_active);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const dest = qrCode.destination as
    & Partial<LinkDestination>
    & Partial<VCardDestination>
    & Partial<SocialDestination>
    & Partial<FileDestination>;

  const [url, setUrl] = useState(dest.url ?? "");
  const [firstName, setFirstName] = useState(dest.firstName ?? "");
  const [lastName, setLastName] = useState(dest.lastName ?? "");
  const [org, setOrg] = useState(dest.org ?? "");
  const [phone, setPhone] = useState(dest.phone ?? "");
  const [email, setEmail] = useState(dest.email ?? "");
  const [platform, setPlatform] = useState(dest.platform ?? "instagram");
  const [handleOrUrl, setHandleOrUrl] = useState(dest.handleOrUrl ?? "");

  function buildDestination() {
    switch (qrCode.qr_type) {
      case "link":
      case "file":
        return { url };
      case "vcard":
        return {
          firstName,
          lastName: lastName || undefined,
          org: org || undefined,
          phone: phone || undefined,
          email: email || undefined,
          url: url || undefined,
        };
      case "social":
        return { platform, handleOrUrl };
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const res = await fetch(`/api/qr/${qrCode.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label,
          campaign_tag: campaignTag,
          is_active: isActive,
          destination: buildDestination(),
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body.error ?? "Failed to save");
        return;
      }
      setSaved(true);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!confirm(`Delete "${qrCode.label}"? The printed QR code will stop working.`)) {
      return;
    }
    const res = await fetch(`/api/qr/${qrCode.id}`, { method: "DELETE" });
    if (res.ok) router.push("/dashboard");
  }

  return (
    <form onSubmit={handleSave} className="space-y-4">
      <div>
        <label className="mb-1 block text-sm font-medium text-neutral-300">
          Label
        </label>
        <input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          className="w-full rounded-md border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-neutral-300">
          Campaign tag
        </label>
        <input
          value={campaignTag}
          onChange={(e) => setCampaignTag(e.target.value)}
          className="w-full rounded-md border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500"
        />
      </div>

      {(qrCode.qr_type === "link" || qrCode.qr_type === "file") && (
        <div>
          <label className="mb-1 block text-sm font-medium text-neutral-300">
            {qrCode.qr_type === "link" ? "Destination URL" : "File URL"}
          </label>
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="w-full rounded-md border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500"
          />
        </div>
      )}

      {qrCode.qr_type === "vcard" && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="First name"
              className="rounded-md border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500"
            />
            <input
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Last name"
              className="rounded-md border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500"
            />
          </div>
          <input
            value={org}
            onChange={(e) => setOrg(e.target.value)}
            placeholder="Organization"
            className="w-full rounded-md border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500"
          />
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone"
            className="w-full rounded-md border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500"
          />
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            className="w-full rounded-md border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500"
          />
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Website (optional)"
            className="w-full rounded-md border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500"
          />
        </div>
      )}

      {qrCode.qr_type === "social" && (
        <div className="space-y-3">
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            className="w-full rounded-md border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500"
          >
            {["instagram", "whatsapp", "tiktok", "facebook", "x", "linkedin", "other"].map(
              (p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              )
            )}
          </select>
          <input
            value={handleOrUrl}
            onChange={(e) => setHandleOrUrl(e.target.value)}
            placeholder="@handle or full URL"
            className="w-full rounded-md border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500"
          />
        </div>
      )}

      <label className="flex items-center gap-2 text-sm text-neutral-300">
        <input
          type="checkbox"
          checked={isActive}
          onChange={(e) => setIsActive(e.target.checked)}
        />
        Active (uncheck to pause redirects without deleting)
      </label>

      {error && <p className="text-sm text-red-400">{error}</p>}
      {saved && <p className="text-sm text-green-400">Saved.</p>}

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-md bg-neutral-100 px-4 py-2 text-sm font-medium text-neutral-900 hover:bg-white disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save changes"}
        </button>
        <button
          type="button"
          onClick={handleDelete}
          className="text-sm text-red-400 hover:underline"
        >
          Delete
        </button>
      </div>
    </form>
  );
}
