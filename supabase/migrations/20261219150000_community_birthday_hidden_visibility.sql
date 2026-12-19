-- Allow a member to opt out of the birthday wheel and birthday list entirely.
alter table public.community_profiles
  add column if not exists birthday_visibility text not null default 'admins';

alter table public.community_profiles
  drop constraint if exists community_profiles_birthday_visibility_check;

alter table public.community_profiles
  add constraint community_profiles_birthday_visibility_check
  check (birthday_visibility in ('members', 'admins', 'hidden'));
