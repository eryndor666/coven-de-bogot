create table if not exists public.community_events (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references auth.users(id) on delete restrict,
  title text not null check (char_length(btrim(title)) between 3 and 140),
  description text not null check (char_length(btrim(description)) between 10 and 5000),
  starts_at timestamptz not null,
  ends_at timestamptz,
  location text not null default '' check (char_length(location) <= 240),
  visibility text not null default 'public' check (visibility in ('public','private')),
  status text not null default 'published' check (status in ('draft','published','cancelled')),
  capacity integer check (capacity is null or capacity between 1 and 10000),
  registration_deadline timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint community_events_end_after_start check (ends_at is null or ends_at > starts_at)
);
create index if not exists community_events_public_schedule_idx on public.community_events (starts_at) where visibility = 'public' and status = 'published';
create index if not exists community_events_visibility_schedule_idx on public.community_events (visibility, status, starts_at);
create table if not exists public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.community_events(id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 2 and 100),
  email text not null check (char_length(btrim(email)) between 5 and 255),
  phone text not null default '' check (char_length(phone) <= 40),
  note text not null default '' check (char_length(note) <= 1000),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  unique (event_id, email)
);
create index if not exists event_registrations_event_status_idx on public.event_registrations (event_id, status, created_at desc);
alter table public.community_events enable row level security;
alter table public.event_registrations enable row level security;
revoke all on table public.community_events from anon, authenticated;
revoke all on table public.event_registrations from anon, authenticated;
grant all on table public.community_events to service_role;
grant all on table public.event_registrations to service_role;
