/**
 * -------------------------------------------------------------------------
 * HGC Profiles — Baseline
 *
 * Beschreibung:
 * Die App-Daten zu Supabase-Auth-Usern. `auth.users` bleibt die
 * Login-Tabelle; `profiles` ergänzt Anzeigename und Freundescode.
 *
 * Diese Migration entspricht dem initialen manuellen SQL (02.11.2026).
 * Sie ist idempotent und kann auch auf einer frischen Datenbank laufen.
 *
 * Ausführen:
 * Supabase Dashboard -> SQL Editor -> dieses Skript ausführen.
 * -------------------------------------------------------------------------
 */

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null
    check (char_length(display_name) between 1 and 40),
  friend_code text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "read own profile" on public.profiles;
create policy "read own profile"
  on public.profiles
  for select
  to authenticated
  using (id = auth.uid());

-- Bestehende Auth-User nachziehen. Der E-Mail-Präfix ist nur ein
-- Platzhalter; der echte Name kommt über den Profil-Dialog.
insert into public.profiles (id, display_name, friend_code)
select
  u.id,
  left(
    coalesce(nullif(split_part(u.email, '@', 1), ''), 'User'),
    40
  ),
  substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)
from auth.users u
where not exists (
  select 1
  from public.profiles p
  where p.id = u.id
);

-- Neue Auth-User (inkl. späterer anonymer Gäste) bekommen automatisch
-- ein Profil. Der Name kann danach über update_my_profile geändert werden.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, friend_code)
  values (
    new.id,
    left(
      coalesce(
        nullif(new.raw_user_meta_data->>'display_name', ''),
        split_part(new.email, '@', 1),
        'User'
      ),
      40
    ),
    substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)
  );

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

notify pgrst, 'reload schema';
