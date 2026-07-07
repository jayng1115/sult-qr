"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { QrType } from "@/lib/types";

const TYPE_LABELS: Record<QrType, string> = {
  link: "Website / landing page link",
  vcard: "Contact card (vCard)",
  social: "Social / profile link",
  file: "File download (PDF, brochure, etc.)",
};

export default function NewQrPage() {
  const router = useRouter();
  const [qrType, setQrType] = useState<QrType>("link");
  const [label, setLabel] = useState("");
  const [campaignTag, setCampaignTag] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [url, setUrl] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [org, setOrg] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [vcardUrl, setVcardUrl] = useState("");
  const [platform, setPlatform] = useState("instagram");
  const [handleOrUrl, setHandleOrUrl] = useState("");

  function buildDestination() {
    switch (qrType) {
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
          url: vcardUrl || undefined,
        };
      case "social":
        return { platform, handleOrUrl };
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/qr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label,
          campaign_tag: campaignTag,
          qr_type: qrType,
          destination: buildDestination(),
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body.error ?? "Failed to create QR code");
        return;
      }
      router.push(`/qr/${body.qrCode.id}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-lg">
      <h1 className="mb-4 text-xl font-semibold text-neutral-100">
        Create a new QR code
      </h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-neutral-300">
            Type
          </label>
          <select
            value={qrType}
            onChange={(e) => setQrType(e.target.value as QrType)}
            className="w-full rounded-md border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500"
          >
            {Object.entries(TYPE_LABELS).map(([value, text]) => (
              <option key={value} value={value}>
                {text}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-neutral-300">
            Label
          </label>
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. Flyer A"
            className="w-full rounded-md border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-neutral-300">
            Campaign tag (optional)
          </label>
          <input
            value={campaignTag}
            onChange={(e) => setCampaignTag(e.target.value)}
            placeholder="e.g. Booth 3"
            className="w-full rounded-md border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500"
          />
        </div>

        {(qrType === "link" || qrType === "file") && (
          <div>
            <label className="mb-1 block text-sm font-medium text-neutral-300">
              {qrType === "link" ? "Destination URL" : "File URL"}
            </label>
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-md border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500"
            />
          </div>
        )}

        {qrType === "vcard" && (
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
              value={vcardUrl}
              onChange={(e) => setVcardUrl(e.target.value)}
              placeholder="Website (optional)"
              className="w-full rounded-md border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500"
            />
          </div>
        )}

        {qrType === "social" && (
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

        {error && <p className="text-sm text-red-400">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="rounded-md bg-neutral-100 px-4 py-2 text-sm font-medium text-neutral-900 hover:bg-white disabled:opacity-50"
        >
          {loading ? "Creating..." : "Create QR code"}
        </button>
      </form>
    </div>
  );
}
