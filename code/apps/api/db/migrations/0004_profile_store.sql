-- D1 Profile Store (mid-semester report, DFD Level 1 and Level 2).
-- Every confirmed profile that is sent for matching is stored here first, and the match log
-- (D3) points at it. Only the profile fields used for matching are kept (NFR-05): no name,
-- phone number, audio or transcript.
create table if not exists profiles (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  input_mode  text not null check (input_mode in ('form', 'voice', 'text')),
  profile     jsonb not null
);
create index if not exists profiles_created_idx on profiles (created_at desc);

alter table match_logs add column if not exists profile_id uuid references profiles (id) on delete set null;
create index if not exists match_logs_profile_idx on match_logs (profile_id);
