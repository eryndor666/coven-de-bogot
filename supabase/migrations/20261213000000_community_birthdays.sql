-- Birthday dates are visible only through authenticated server functions to approved members.
alter table public.community_profiles
  add column if not exists birthday_month integer,
  add column if not exists birthday_day integer;

alter table public.community_profiles
  drop constraint if exists community_profiles_birthday_month_check,
  drop constraint if exists community_profiles_birthday_day_check,
  drop constraint if exists community_profiles_birthday_pair_check;

alter table public.community_profiles
  add constraint community_profiles_birthday_month_check
    check (birthday_month is null or birthday_month between 1 and 12),
  add constraint community_profiles_birthday_day_check
    check (birthday_day is null or birthday_day between 1 and 31),
  add constraint community_profiles_birthday_pair_check
    check ((birthday_month is null) = (birthday_day is null));

create index if not exists community_profiles_birthday_idx
  on public.community_profiles (birthday_month, birthday_day)
  where status = 'approved' and birthday_month is not null and birthday_day is not null;
