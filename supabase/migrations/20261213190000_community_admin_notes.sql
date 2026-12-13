create table if not exists public.community_admin_notes (
  id uuid primary key default gen_random_uuid(),
  member_user_id uuid not null references auth.users(id) on delete cascade,
  author_email text not null,
  note text not null check (char_length(note) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists community_admin_notes_member_created_idx
  on public.community_admin_notes (member_user_id, created_at desc);
alter table public.community_admin_notes enable row level security;
revoke all on public.community_admin_notes from anon, authenticated;
grant all on public.community_admin_notes to service_role;
