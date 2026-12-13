create table if not exists public.community_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null,
  application_message text not null default '',
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  birthday_month integer check (birthday_month between 1 and 12),
  birthday_day integer check (birthday_day between 1 and 31),
  created_at timestamptz not null default now(),
  constraint community_profiles_birthday_pair_check
    check ((birthday_month is null) = (birthday_day is null))
);

create table if not exists public.page_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Grant administrator access by inserting the corresponding auth.users.id.
create table if not exists public.contact_requests (
  id uuid primary key default gen_random_uuid(),
  reason text not null check (reason in ('unirse', 'ritual', 'servicio', 'otra')),
  name text not null check (char_length(name) between 2 and 100),
  email text not null check (char_length(email) <= 255),
  message text not null check (char_length(message) between 10 and 2000),
  created_at timestamptz not null default now()
);

create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.community_profiles (user_id) on delete cascade,
  title text not null check (char_length(title) between 3 and 120),
  body text not null check (char_length(body) between 10 and 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.community_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts (id) on delete cascade,
  author_id uuid not null references public.community_profiles (user_id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index if not exists community_posts_created_at_idx
  on public.community_posts (created_at desc);
create index if not exists contact_requests_created_at_idx
  on public.contact_requests (created_at desc);
create index if not exists community_comments_post_id_created_at_idx
  on public.community_comments (post_id, created_at);
create index if not exists community_profiles_status_created_at_idx
  on public.community_profiles (status, created_at);

create or replace function public.is_approved_community_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.community_profiles
    where user_id = (select auth.uid())
      and status = 'approved'
  );
$$;

create or replace function public.sync_community_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.community_profiles (
    user_id,
    email,
    full_name,
    application_message
  )
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), 'Miembro'),
    coalesce(new.raw_user_meta_data ->> 'application_message', '')
  )
  on conflict (user_id) do update
  set email = excluded.email,
      full_name = excluded.full_name;
  return new;
end;
$$;

revoke all on function public.sync_community_profile() from PUBLIC, anon, authenticated;

drop trigger if exists sync_community_profile_after_auth_change on auth.users;
create trigger sync_community_profile_after_auth_change
  after insert or update on auth.users
  for each row execute function public.sync_community_profile();

insert into public.community_profiles (user_id, email, full_name)
select
  id,
  coalesce(email, ''),
  coalesce(nullif(raw_user_meta_data ->> 'full_name', ''), 'Miembro')
from auth.users
on conflict (user_id) do nothing;

alter table public.community_profiles enable row level security;
alter table public.page_admins enable row level security;
alter table public.contact_requests enable row level security;
alter table public.community_posts enable row level security;
alter table public.community_comments enable row level security;

revoke all on public.community_profiles from anon, authenticated;
revoke all on public.page_admins from anon, authenticated;
revoke all on public.contact_requests from anon, authenticated;
revoke all on public.community_posts from anon, authenticated;
revoke all on public.community_comments from anon, authenticated;
grant all on public.community_profiles to service_role;
grant all on public.page_admins to service_role;
grant select on public.page_admins to authenticated;
grant all on public.contact_requests to service_role;
grant all on public.community_posts to service_role;
grant all on public.community_comments to service_role;
grant select on public.community_profiles to authenticated;
grant select, insert, delete on public.community_posts to authenticated;
grant update (title, body) on public.community_posts to authenticated;
grant select, insert, delete on public.community_comments to authenticated;

drop policy if exists "Admins can read their own membership" on public.page_admins;
create policy "Admins can read their own membership"
  on public.page_admins for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Members can read their own profile" on public.community_profiles;
create policy "Members can read their own profile"
  on public.community_profiles for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Approved members can read posts" on public.community_posts;
create policy "Approved members can read posts"
  on public.community_posts for select to authenticated
  using ((select public.is_approved_community_member()));

drop policy if exists "Approved members can publish posts" on public.community_posts;
create policy "Approved members can publish posts"
  on public.community_posts for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and (select public.is_approved_community_member())
  );

drop policy if exists "Authors can edit their own posts" on public.community_posts;
create policy "Authors can edit their own posts"
  on public.community_posts for update to authenticated
  using (
    author_id = (select auth.uid())
    and (select public.is_approved_community_member())
  )
  with check (
    author_id = (select auth.uid())
    and (select public.is_approved_community_member())
  );

drop policy if exists "Authors can delete their own posts" on public.community_posts;
create policy "Authors can delete their own posts"
  on public.community_posts for delete to authenticated
  using (
    author_id = (select auth.uid())
    and (select public.is_approved_community_member())
  );

drop policy if exists "Approved members can read comments" on public.community_comments;
create policy "Approved members can read comments"
  on public.community_comments for select to authenticated
  using ((select public.is_approved_community_member()));

drop policy if exists "Approved members can comment" on public.community_comments;
create policy "Approved members can comment"
  on public.community_comments for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and (select public.is_approved_community_member())
    and exists (
      select 1
      from public.community_posts
      where id = community_comments.post_id
    )
  );

drop policy if exists "Authors can delete their own comments" on public.community_comments;
create policy "Authors can delete their own comments"
  on public.community_comments for delete to authenticated
  using (
    author_id = (select auth.uid())
    and (select public.is_approved_community_member())
  );

revoke all on function public.is_approved_community_member() from public, anon;
grant execute on function public.is_approved_community_member() to authenticated;
