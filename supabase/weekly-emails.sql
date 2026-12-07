-- Weekly summary email sign-ups. Run this once in the Supabase SQL editor.
-- Holds an email address and the top-three counts from the person's latest upload. No review text, no names.
-- Nobody can read or change rows through the public API: only the server (with the secret key) touches this table,
-- from /api/weekly/*. If you ever re-run schema.sql, run this file again afterwards.

create table if not exists public.weekly_subscribers (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  email text not null unique check (email = lower(email) and char_length(email) between 5 and 254),
  -- Asked for, but not yet confirmed by following the emailed link.
  pending_snapshot jsonb check (pending_snapshot is null or (jsonb_typeof(pending_snapshot) = 'object' and pg_column_size(pending_snapshot) < 1000)),
  confirmation_sent_at timestamptz,
  -- {"reviewCount": 150, "priorities": [{"key": "speed", "concerned": 44}, ...], "savedOn": "2026-12-07"}
  snapshot jsonb check (snapshot is null or (jsonb_typeof(snapshot) = 'object' and pg_column_size(snapshot) < 1000)),
  confirmed_at timestamptz,
  unsubscribed_at timestamptz,
  last_sent_at timestamptz
);

alter table public.weekly_subscribers enable row level security;
-- No policies on purpose: the anonymous and signed-in roles can do nothing. The server's secret key bypasses these rules.
revoke all on public.weekly_subscribers from anon, authenticated;

create index if not exists weekly_subscribers_due_idx on public.weekly_subscribers (last_sent_at) where confirmed_at is not null and unsubscribed_at is null;
