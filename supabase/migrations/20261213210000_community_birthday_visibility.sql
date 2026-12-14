-- Each member controls whether their own birthday appears on the community wheel.
alter table public.community_profiles
  add column if not exists birthday_public boolean not null default false;

-- Existing birthday entries remain private until their owner explicitly opts in.
update public.community_profiles
set birthday_public = false
where birthday_public is null;

alter table public.community_profiles
  alter column birthday_public set default false,
  alter column birthday_public set not null;
