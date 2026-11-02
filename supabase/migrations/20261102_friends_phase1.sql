/**
 * -------------------------------------------------------------------------
 * HGC Friends — Phase 1
 *
 * Beschreibung:
 * Freundschaften zwischen zwei Supabase-Accounts. Eine Person schickt
 * eine Anfrage über den Freundescode, die andere nimmt an oder lehnt ab.
 * Danach ist die Freundschaft symmetrisch.
 *
 * Voraussetzung:
 * 00_profiles.sql wurde ausgeführt.
 *
 * Ausführen:
 * Supabase Dashboard -> SQL Editor -> dieses Skript ausführen.
 * Es ist idempotent gehalten.
 * -------------------------------------------------------------------------
 */

-- -------------------------------------------------------------------------
-- SECTION: Profile ergänzen / schützen
-- -------------------------------------------------------------------------

alter table public.profiles enable row level security;

alter table public.profiles
  add column if not exists updated_at timestamptz not null default now();

drop policy if exists "read own profile" on public.profiles;
create policy "read own profile"
  on public.profiles
  for select
  to authenticated
  using (id = auth.uid());

-- Schreiben nur über die RPCs unten.
revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;

-- -------------------------------------------------------------------------
-- SECTION: Freundschaften
-- -------------------------------------------------------------------------

create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users(id) on delete cascade,
  addressee_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  check (requester_id <> addressee_id)
);

-- Ein Paar darf nur einmal existieren, unabhängig von der Richtung.
create unique index if not exists friendships_pair_uniq
  on public.friendships (
    least(requester_id, addressee_id),
    greatest(requester_id, addressee_id)
  );

create index if not exists friendships_requester_idx
  on public.friendships (requester_id);

create index if not exists friendships_addressee_idx
  on public.friendships (addressee_id);

alter table public.friendships enable row level security;

drop policy if exists "participants read friendships" on public.friendships;
create policy "participants read friendships"
  on public.friendships
  for select
  to authenticated
  using (
    requester_id = auth.uid()
    or addressee_id = auth.uid()
  );

revoke all on table public.friendships from anon, authenticated;
grant select on table public.friendships to authenticated;

-- -------------------------------------------------------------------------
-- SECTION: Helper
-- -------------------------------------------------------------------------

/**
 * Sind zwei User befreundet?
 */
create or replace function public.are_friends(
  p_user_a uuid,
  p_user_b uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.friendships
    where status = 'accepted'
      and (
        (requester_id = p_user_a and addressee_id = p_user_b)
        or (requester_id = p_user_b and addressee_id = p_user_a)
      )
  );
$$;

-- -------------------------------------------------------------------------
-- SECTION: Profil-RPCs
-- -------------------------------------------------------------------------

/**
 * Eigenes Profil (oder null, wenn noch keins existiert).
 */
create or replace function public.my_profile()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select to_jsonb(p)
  from public.profiles p
  where p.id = auth.uid();
$$;

/**
 * Anzeigename setzen. Legt das Profil notfalls an.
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

  insert into public.profiles (id, display_name, friend_code)
  values (
    auth.uid(),
    v_name,
    substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)
  )
  on conflict (id) do update
    set display_name = excluded.display_name,
        friend_code = coalesce(
          nullif(profiles.friend_code, ''),
          excluded.friend_code
        ),
        updated_at = now()
  returning * into v_profile;

  return to_jsonb(v_profile);
end;
$$;

/**
 * Neuen Freundescode erzeugen. Der alte wird sofort ungültig.
 */
create or replace function public.regenerate_friend_code()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  loop
    v_code := substr(replace(gen_random_uuid()::text, '-', ''), 1, 10);

    begin
      update public.profiles
      set friend_code = v_code,
          updated_at = now()
      where id = auth.uid();

      if not found then
        raise exception 'profile_missing';
      end if;

      return v_code;
    exception
      when unique_violation then
        -- Kollision: nächsten Code versuchen.
    end;
  end loop;
end;
$$;

-- -------------------------------------------------------------------------
-- SECTION: Freundschafts-RPCs
-- -------------------------------------------------------------------------

/**
 * Anfrage über einen Freundescode senden.
 *
 * Rückgabe (jsonb.status):
 * - pending, not_found, self, already_friends, already_requested,
 *   incoming_exists, declined_by_them
 */
create or replace function public.send_friend_request(
  p_code text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_code text := lower(regexp_replace(
    coalesce(p_code, ''),
    '[^a-zA-Z0-9]',
    '',
    'g'
  ));
  v_target public.profiles;
  v_row public.friendships;
begin
  if v_me is null then
    raise exception 'not authenticated';
  end if;

  select * into v_target
  from public.profiles
  where friend_code = v_code;

  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;

  if v_target.id = v_me then
    return jsonb_build_object('status', 'self');
  end if;

  select * into v_row
  from public.friendships
  where (requester_id = v_me and addressee_id = v_target.id)
     or (requester_id = v_target.id and addressee_id = v_me)
  for update;

  if found then
    if v_row.status = 'accepted' then
      return jsonb_build_object('status', 'already_friends');
    end if;

    if v_row.status = 'pending' then
      if v_row.requester_id = v_me then
        return jsonb_build_object('status', 'already_requested');
      end if;

      return jsonb_build_object('status', 'incoming_exists');
    end if;

    -- Declined: Wer abgelehnt hat, darf später selbst anfragen;
    -- wer abgelehnt wurde, darf nicht sofort erneut senden.
    if v_row.requester_id = v_me then
      return jsonb_build_object('status', 'declined_by_them');
    end if;

    update public.friendships
    set requester_id = v_me,
        addressee_id = v_target.id,
        status = 'pending',
        created_at = now(),
        responded_at = null
    where id = v_row.id
    returning * into v_row;

    return jsonb_build_object(
      'status', 'pending',
      'friendshipId', v_row.id
    );
  end if;

  insert into public.friendships (requester_id, addressee_id, status)
  values (v_me, v_target.id, 'pending')
  returning * into v_row;

  return jsonb_build_object(
    'status', 'pending',
    'friendshipId', v_row.id
  );
exception
  when unique_violation then
    return jsonb_build_object('status', 'already_requested');
end;
$$;

/**
 * Eingehende Anfrage annehmen oder ablehnen.
 */
create or replace function public.respond_friend_request(
  p_friendship_id uuid,
  p_accept boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.friendships;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  select * into v_row
  from public.friendships
  where id = p_friendship_id
  for update;

  if not found then
    raise exception 'friendship_not_found';
  end if;

  if v_row.addressee_id <> auth.uid()
     or v_row.status <> 'pending' then
    raise exception 'friendship_not_actionable';
  end if;

  update public.friendships
  set status = case
        when coalesce(p_accept, false) then 'accepted'
        else 'declined'
      end,
      responded_at = now()
  where id = v_row.id
  returning * into v_row;

  return jsonb_build_object(
    'status', v_row.status,
    'friendshipId', v_row.id
  );
end;
$$;

/**
 * Freund entfernen oder eigene offene Anfrage zurückziehen.
 */
create or replace function public.remove_friend(
  p_friendship_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.friendships;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  delete from public.friendships
  where id = p_friendship_id
    and (
      requester_id = auth.uid()
      or addressee_id = auth.uid()
    )
  returning * into v_row;

  return found;
end;
$$;

/**
 * Alles, was die Freundesliste braucht:
 * friends, incoming, outgoing.
 */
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
-- SECTION: Execute-Rechte
-- -------------------------------------------------------------------------

revoke all on function public.are_friends(uuid, uuid) from public, anon, authenticated;
revoke all on function public.my_profile() from public, anon, authenticated;
revoke all on function public.update_my_profile(text) from public, anon, authenticated;
revoke all on function public.regenerate_friend_code() from public, anon, authenticated;
revoke all on function public.send_friend_request(text) from public, anon, authenticated;
revoke all on function public.respond_friend_request(uuid, boolean) from public, anon, authenticated;
revoke all on function public.remove_friend(uuid) from public, anon, authenticated;
revoke all on function public.friend_overview() from public, anon, authenticated;

grant execute on function public.are_friends(uuid, uuid) to authenticated;
grant execute on function public.my_profile() to authenticated;
grant execute on function public.update_my_profile(text) to authenticated;
grant execute on function public.regenerate_friend_code() to authenticated;
grant execute on function public.send_friend_request(text) to authenticated;
grant execute on function public.respond_friend_request(uuid, boolean) to authenticated;
grant execute on function public.remove_friend(uuid) to authenticated;
grant execute on function public.friend_overview() to authenticated;

notify pgrst, 'reload schema';
