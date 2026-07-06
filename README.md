# SULT QR — QR Code Generator & Analytics Dashboard

Dynamic, never-expiring QR codes for marketing use. Every printed code encodes a link to `/r/{shortCode}` on this app, which logs the scan and redirects to whatever destination you've configured — so you can change the destination anytime without reprinting, and you get analytics per code.

## Stack

Next.js (App Router) + Supabase (Postgres) + Vercel, all on free tiers.

## One-time setup

1. **Create a Supabase project** at [supabase.com](https://supabase.com) (free tier).
   - In the SQL editor, run [`supabase/schema.sql`](supabase/schema.sql) to create the tables.
   - Under Project Settings → API, copy the **Project URL** and the **`service_role` key** (not the `anon` key).

2. **Copy `.env.example` to `.env.local`** and fill in the values:
   - `NEXT_PUBLIC_SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` — from Supabase step above.
   - `APP_PASSWORD_HASH` — generate with:
     ```
     node -e "console.log(require('bcryptjs').hashSync('yourpassword', 10))"
     ```
   - `SESSION_SECRET` — generate with:
     ```
     node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
     ```
   - `CRON_SECRET` — any random string, e.g. generated the same way as `SESSION_SECRET`.
   - `IP_HASH_SALT` — any random string (used to hash visitor IPs before storage).
   - Leave `NEXT_PUBLIC_APP_URL` blank locally.

3. **Run locally**:
   ```
   npm install
   npm run dev
   ```
   This runs on `http://localhost:3001` (not 3000) so it doesn't clash with `sult-invoicing`, which already uses 3000. Log in with the password you hashed above.

   Note: geo lookup (city/country) only works on a real Vercel deployment — Vercel's `x-vercel-ip-*` headers aren't present in local dev, so location will show "Unknown" until deployed.

4. **Deploy to Vercel**:
   - Push this repo to GitHub, then import it in Vercel.
   - Add all the env vars from `.env.local` to the Vercel project (Project Settings → Environment Variables). Set `NEXT_PUBLIC_APP_URL` to your deployed URL once you know it (e.g. `https://sult-qr.vercel.app`), then redeploy.
   - The `vercel.json` cron (`/api/cron/keepalive`, daily) is picked up automatically on deploy — this keeps the Supabase free project from pausing after 7 days of inactivity.

5. **(Optional) GitHub Actions backup keepalive** — a second, independent ping every 3 days in case Vercel Cron has an outage:
   - In the GitHub repo settings, add secrets `APP_URL` (your deployed URL) and `CRON_SECRET` (same value as in Vercel).
   - The workflow is already at `.github/workflows/keepalive.yml`.

## Using it

- **Dashboard** (`/dashboard`) — list all QR codes, scan totals, active/paused status.
- **New QR** (`/qr/new`) — create a link, vCard, social, or file QR code.
- **QR detail** (`/qr/[id]`) — edit the destination/label/tag, download the QR as PNG (print resolution) or SVG.
- **Analytics** (`/qr/[id]/analytics`) — scans over time, device/OS/browser breakdown, location.
- **Compare** (`/compare`) — filter by campaign tag and compare scan counts across QR codes.

Editing a QR's destination never changes the printed image — the QR always encodes the same `/r/{shortCode}` redirect URL, only what it points to changes.

## Free-tier notes

Vercel Hobby and Supabase Free are both used well within their limits for normal marketing QR volume (see the SQL schema comments and the code for details). The main thing to not skip is the keepalive cron — without it, Supabase pauses the database after 7 days of no activity, which would break every printed QR code until manually resumed.
