-- Run this in the Supabase SQL editor for your project.

create extension if not exists pgcrypto;

create table qr_codes (
  id            uuid primary key default gen_random_uuid(),
  short_code    text unique not null,
  label         text not null,
  campaign_tag  text,
  qr_type       text not null check (qr_type in ('link', 'vcard', 'social', 'file')),
  destination   jsonb not null,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table scans (
  id             bigint generated always as identity primary key,
  qr_code_id     uuid not null references qr_codes(id) on delete cascade,
  scanned_at     timestamptz not null default now(),
  ip_hash        text,
  country        text,
  city           text,
  device_type    text,
  os             text,
  browser        text,
  referrer       text,
  user_agent_raw text
);

create index idx_scans_qr_code_id on scans(qr_code_id);
create index idx_scans_scanned_at on scans(scanned_at);
create index idx_qr_codes_short_code on qr_codes(short_code);

create table health_pings (
  id        bigint generated always as identity primary key,
  pinged_at timestamptz not null default now()
);

-- No Supabase Auth is used (single shared app password checked in the app layer),
-- so RLS is enabled with no policies: the anon/authenticated keys can never read
-- or write these tables. All access goes through the server using the service
-- role key, which bypasses RLS by design.
alter table qr_codes enable row level security;
alter table scans enable row level security;
alter table health_pings enable row level security;
