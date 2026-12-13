create table if not exists public.event_attendance_responses (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.community_events(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  attendance text not null check (attendance in ('yes', 'no', 'maybe')),
  bring_item text not null default '' check (char_length(bring_item) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (event_id, user_id)
);

create index if not exists event_attendance_event_idx
  on public.event_attendance_responses (event_id, attendance, updated_at desc);

alter table public.event_attendance_responses enable row level security;
revoke all on table public.event_attendance_responses from anon, authenticated;
grant all on table public.event_attendance_responses to service_role;
