/**
 * -------------------------------------------------------------------------
 * HGC Profiles — Öffentlicher Anzeigename
 *
 * Beschreibung:
 * Markiert, ob `profiles.display_name` bewusst vom Nutzer gesetzt wurde
 * oder noch der automatische E-Mail-Platzhalter ist. Der Client kann
 * damit beim ersten Abgleich entscheiden, ob der lokale Profilname
 * hochgeschrieben oder der Cloud-Name lokal übernommen wird.
 *
 * Voraussetzung:
 * 20261102_profiles.sql
 * 20261102_friends_phase1.sql
 *
 * Ausführen:
 * Supabase Dashboard -> SQL Editor -> dieses Skript ausführen.
 * Es ist idempotent gehalten.
 * -------------------------------------------------------------------------
 */

alter table public.profiles
  add column if not exists display_name_set_by_user boolean
  not null default false;

-- Backfill: Ein Name, der nicht dem E-Mail-Präfix entspricht, wurde
-- bewusst gesetzt. Platzhalter bleiben false.
update public.profiles p
set display_name_set_by_user = true
from auth.users u
where u.id = p.id
  and p.display_name is not null
  and p.display_name <> left(
    coalesce(nullif(split_part(u.email, '@', 1), ''), 'User'),
    40
  );

/**
 * Anzeigename setzen. Markiert den Namen als bewusst gesetzt.
 */
create or replace function public.update_my_profile(
  p_display_name text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text := btrim(coalesce(p_display_name, ''));
  v_profile public.profiles;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  if char_length(v_name) < 1 or char_length(v_name) > 40 then
    raise exception 'display_name_invalid';
  end if;

  insert into public.profiles (
    id,
    display_name,
    friend_code,
    display_name_set_by_user
  )
  values (
    auth.uid(),
    v_name,
    substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
    true
  )
  on conflict (id) do update
    set display_name = excluded.display_name,
        display_name_set_by_user = true,
        friend_code = coalesce(
          nullif(profiles.friend_code, ''),
          excluded.friend_code
        ),
        updated_at = now()
  returning * into v_profile;

  return to_jsonb(v_profile);
end;
$$;

grant execute on function public.update_my_profile(text) to authenticated;

notify pgrst, 'reload schema';
