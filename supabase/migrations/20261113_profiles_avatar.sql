/**
 * -------------------------------------------------------------------------
 * HGC Profiles — Avatar
 *
 * Beschreibung:
 * Der lokale Charakterprofil-Avatar (`hgc-character-profile`) wird
 * zusätzlich am Supabase-Profil veröffentlicht, damit Freunde ihn im
 * Chatfenster sehen können. Gespeichert wird die bereits verkleinerte
 * WebP-Data-URL (max. ~400 KB).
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

-- -------------------------------------------------------------------------
-- SECTION: Spalte
-- -------------------------------------------------------------------------

alter table public.profiles
  add column if not exists avatar text;

do $$
begin
  alter table public.profiles
    add constraint profiles_avatar_length
    check (avatar is null or char_length(avatar) <= 400000);
exception
  when duplicate_object then null;
end;
$$;

-- -------------------------------------------------------------------------
-- SECTION: RPC
-- -------------------------------------------------------------------------

/**
 * Eigenes Profilbild veröffentlichen oder mit NULL/'' entfernen.
 * Erlaubt nur Data-URLs (die App speichert verkleinertes WebP).
 */
create or replace function public.publish_profile_avatar(
  p_avatar text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_avatar text := nullif(btrim(coalesce(p_avatar, '')), '');
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  if v_avatar is not null then
    if char_length(v_avatar) > 400000 then
      raise exception 'avatar_too_large';
    end if;

    if v_avatar !~* '^data:image/(png|jpeg|jpg|webp|gif);base64,' then
      raise exception 'avatar_invalid';
    end if;
  end if;

  update public.profiles
  set avatar = v_avatar,
      updated_at = now()
  where id = auth.uid();
end;
$$;

-- -------------------------------------------------------------------------
-- SECTION: Freundesübersicht mit Avatar
-- -------------------------------------------------------------------------

create or replace function public.friend_overview()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'friends', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'friendshipId', f.id,
          'userId', p.id,
          'displayName', p.display_name,
          'avatar', p.avatar,
          'since', f.responded_at
        )
        order by p.display_name
      )
      from public.friendships f
      join public.profiles p
        on p.id = case
          when f.requester_id = auth.uid() then f.addressee_id
          else f.requester_id
        end
      where f.status = 'accepted'
        and (
          f.requester_id = auth.uid()
          or f.addressee_id = auth.uid()
        )
    ), '[]'::jsonb),

    'incoming', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'friendshipId', f.id,
          'userId', p.id,
          'displayName', p.display_name,
          'avatar', p.avatar,
          'createdAt', f.created_at
        )
        order by f.created_at desc
      )
      from public.friendships f
      join public.profiles p on p.id = f.requester_id
      where f.status = 'pending'
        and f.addressee_id = auth.uid()
    ), '[]'::jsonb),

    'outgoing', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'friendshipId', f.id,
          'userId', p.id,
          'displayName', p.display_name,
          'avatar', p.avatar,
          'createdAt', f.created_at
        )
        order by f.created_at desc
      )
      from public.friendships f
      join public.profiles p on p.id = f.addressee_id
      where f.status = 'pending'
        and f.requester_id = auth.uid()
    ), '[]'::jsonb)
  );
$$;

-- -------------------------------------------------------------------------
-- SECTION: Rechte
-- -------------------------------------------------------------------------

revoke all on function public.publish_profile_avatar(text)
  from public, anon, authenticated;

grant execute on function public.publish_profile_avatar(text)
  to authenticated;

grant execute on function public.friend_overview() to authenticated;

notify pgrst, 'reload schema';
