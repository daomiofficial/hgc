/**
 * -------------------------------------------------------------------------
 * HGC Challenges — Multiplayer (15.11.2026)
 *
 * Beschreibung:
 * Erlaubt mehr als zwei Teilnehmer pro Challenge (max. 8 inkl. Owner).
 * Voraussetzung: Migrationen 00-04 wurden ausgeführt.
 *
 * Regeln:
 * - 1-7 Freunde werden beim Anlegen eingeladen; nur Freunde.
 * - Owner ist sofort "accepted", alle anderen starten als offene Einladung.
 * - Status bleibt `pending`, bis ALLE Eingeladenen geantwortet haben.
 *   Danach `active` (mind. 2 Accepted) oder `declined`.
 * - Bei mehr als 2 Teilnehmern dürfen nur Owner beenden/reopen.
 *
 * Ausführen:
 * Supabase Dashboard -> SQL Editor -> dieses Skript nach 04 ausführen.
 * Es ist idempotent gehalten.
 * -------------------------------------------------------------------------
 */

-- -------------------------------------------------------------------------
-- SECTION: Teilnehmerrollen entkoppeln
--
-- Phase 2 erzwang genau zwei Teilnehmer über UNIQUE (challenge_id, role).
-- Ab jetzt dürfen mehrere `opponent`-Zeilen existieren; der Owner bleibt
-- eindeutig.
-- -------------------------------------------------------------------------

do $$
declare
  v_constraint text;
begin
  select conname
  into v_constraint
  from pg_constraint
  where conrelid = 'public.challenge_participants'::regclass
    and contype = 'u'
    and conkey = array[
      (
        select attnum
        from pg_attribute
        where attrelid = 'public.challenge_participants'::regclass
          and attname = 'challenge_id'
      ),
      (
        select attnum
        from pg_attribute
        where attrelid = 'public.challenge_participants'::regclass
          and attname = 'role'
      )
    ]::smallint[];

  if v_constraint is not null then
    execute format(
      'alter table public.challenge_participants drop constraint %I',
      v_constraint
    );
  end if;
end $$;

-- Fallback für den konventionellen Constraint-Namen (falls das DO-Block-
-- Matching auf einer älteren Instanz nicht greift).
alter table public.challenge_participants
  drop constraint if exists challenge_participants_challenge_id_role_key;

-- Owner weiterhin eindeutig pro Challenge.
create unique index if not exists challenge_participants_owner_uniq
  on public.challenge_participants (challenge_id)
  where role = 'owner';

-- -------------------------------------------------------------------------
-- SECTION: Status nach Antworten neu bestimmen
-- -------------------------------------------------------------------------

create or replace function public.challenge_sync_status(
  p_challenge_id uuid
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
  v_pending integer;
  v_accepted integer;
begin
  select status
  into v_status
  from public.challenges
  where id = p_challenge_id
  for update;

  if not found then
    raise exception 'challenge_not_found';
  end if;

  if v_status <> 'pending' then
    return v_status;
  end if;

  select
    count(*) filter (where role = 'opponent' and accepted_at is null),
    count(*) filter (where role = 'owner' or accepted_at is not null)
  into v_pending, v_accepted
  from public.challenge_participants
  where challenge_id = p_challenge_id;

  if v_pending > 0 then
    return 'pending';
  end if;

  if v_accepted >= 2 then
    update public.challenges
    set status = 'active',
        accepted_at = now(),
        updated_at = now()
    where id = p_challenge_id;

    return 'active';
  end if;

  update public.challenges
  set status = 'declined',
      updated_at = now()
  where id = p_challenge_id;

  return 'declined';
end;
$$;

revoke all on function public.challenge_sync_status(uuid)
  from public, anon, authenticated;

-- -------------------------------------------------------------------------
-- SECTION: Challenge mit mehreren Freunden anlegen
--
-- Wrapper um challenge_create: nutzt die bestehende Typ-/Regelvalidierung
-- aus Migration 04 und ergänzt danach die weiteren Teilnehmer.
-- -------------------------------------------------------------------------

create or replace function public.challenge_create_multi(
  p_friend_ids uuid[],
  p_type text,
  p_mode text,
  p_rule text,
  p_metric text,
  p_aggregation text,
  p_title text,
  p_description text,
  p_unit text,
  p_target_value numeric,
  p_time_window_seconds integer,
  p_ends_at timestamptz,
  p_config jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_total integer := coalesce(array_length(p_friend_ids, 1), 0);
  v_distinct integer;
  v_first uuid;
  v_extra uuid;
  v_result jsonb;
  v_challenge_id uuid;
begin
  if v_me is null then
    raise exception 'not authenticated';
  end if;

  if v_total < 1 then
    raise exception 'players_required';
  end if;

  if v_total > 7 then
    raise exception 'too_many_players';
  end if;

  if exists (
    select 1
    from unnest(p_friend_ids) as friend(id)
    where friend.id is null
      or friend.id = v_me
  ) then
    raise exception 'cannot_challenge_self';
  end if;

  select count(distinct friend.id)
  into v_distinct
  from unnest(p_friend_ids) as friend(id);

  if v_distinct <> v_total then
    raise exception 'duplicate_player';
  end if;

  if exists (
    select 1
    from unnest(p_friend_ids) as friend(id)
    where not public.are_friends(v_me, friend.id)
  ) then
    raise exception 'not_friends';
  end if;

  v_first := p_friend_ids[1];

  v_result := public.challenge_create(
    v_first,
    p_type,
    p_mode,
    p_rule,
    p_metric,
    p_aggregation,
    p_title,
    p_description,
    p_unit,
    p_target_value,
    p_time_window_seconds,
    p_ends_at,
    p_config
  );

  v_challenge_id := (v_result->>'id')::uuid;

  if v_total > 1 then
    foreach v_extra in array p_friend_ids[2:v_total] loop
      insert into public.challenge_participants (
        challenge_id,
        user_id,
        role,
        accepted_at
      )
      values (
        v_challenge_id,
        v_extra,
        'opponent',
        null
      );
    end loop;
  end if;

  return v_result;
end;
$$;

revoke all on function public.challenge_create_multi(
  uuid[], text, text, text, text, text, text, text, text,
  numeric, integer, timestamptz, jsonb
) from public, anon, authenticated;

grant execute on function public.challenge_create_multi(
  uuid[], text, text, text, text, text, text, text, text,
  numeric, integer, timestamptz, jsonb
) to authenticated;

-- -------------------------------------------------------------------------
-- SECTION: Antworten (mehrere Einladungen)
-- -------------------------------------------------------------------------

create or replace function public.challenge_respond(
  p_challenge_id uuid,
  p_accept boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_challenge public.challenges;
  v_participant public.challenge_participants;
  v_status text;
begin
  if v_me is null then
    raise exception 'not authenticated';
  end if;

  select *
  into v_challenge
  from public.challenges
  where id = p_challenge_id
  for update;

  if not found then
    raise exception 'challenge_not_found';
  end if;

  select *
  into v_participant
  from public.challenge_participants
  where challenge_id = p_challenge_id
    and user_id = v_me;

  if not found
     or v_participant.role <> 'opponent'
     or v_participant.accepted_at is not null then
    raise exception 'challenge_not_actionable';
  end if;

  if v_challenge.status <> 'pending' then
    raise exception 'challenge_not_pending';
  end if;

  if coalesce(p_accept, false) then
    update public.challenge_participants
    set accepted_at = now()
    where challenge_id = p_challenge_id
      and user_id = v_me;
  else
    delete from public.challenge_participants
    where challenge_id = p_challenge_id
      and user_id = v_me;
  end if;

  v_status := public.challenge_sync_status(p_challenge_id);

  return jsonb_build_object(
    'id', p_challenge_id,
    'status', v_status
  );
end;
$$;

-- -------------------------------------------------------------------------
-- SECTION: Beenden / Wieder öffnen (Owner bei >2 Teilnehmern)
-- -------------------------------------------------------------------------

create or replace function public.challenge_finish(
  p_challenge_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_challenge public.challenges;
  v_count integer;
begin
  if v_me is null then
    raise exception 'not authenticated';
  end if;

  if not public.is_challenge_member(p_challenge_id) then
    raise exception 'not_a_member';
  end if;

  select *
  into v_challenge
  from public.challenges
  where id = p_challenge_id
  for update;

  if not found then
    raise exception 'challenge_not_found';
  end if;

  select count(*)
  into v_count
  from public.challenge_participants
  where challenge_id = p_challenge_id;

  if v_count > 2 and v_challenge.owner_id <> v_me then
    raise exception 'owner_only';
  end if;

  if v_challenge.status = 'finished' then
    return jsonb_build_object(
      'id', v_challenge.id,
      'status', v_challenge.status
    );
  end if;

  if v_challenge.status <> 'active' then
    raise exception 'challenge_not_active';
  end if;

  update public.challenges
  set status = 'finished',
      finished_at = now(),
      updated_at = now()
  where id = p_challenge_id
  returning * into v_challenge;

  return jsonb_build_object(
    'id', v_challenge.id,
    'status', v_challenge.status
  );
end;
$$;

create or replace function public.challenge_reopen(
  p_challenge_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_challenge public.challenges;
  v_count integer;
begin
  if v_me is null then
    raise exception 'not authenticated';
  end if;

  if not public.is_challenge_member(p_challenge_id) then
    raise exception 'not_a_member';
  end if;

  select *
  into v_challenge
  from public.challenges
  where id = p_challenge_id
  for update;

  if not found then
    raise exception 'challenge_not_found';
  end if;

  select count(*)
  into v_count
  from public.challenge_participants
  where challenge_id = p_challenge_id;

  if v_count > 2 and v_challenge.owner_id <> v_me then
    raise exception 'owner_only';
  end if;

  if v_challenge.status = 'active' then
    return jsonb_build_object(
      'id', v_challenge.id,
      'status', v_challenge.status
    );
  end if;

  if v_challenge.status <> 'finished' then
    raise exception 'challenge_not_finished';
  end if;

  update public.challenges
  set status = 'active',
      finished_at = null,
      updated_at = now()
  where id = p_challenge_id
  returning * into v_challenge;

  return jsonb_build_object(
    'id', v_challenge.id,
    'status', v_challenge.status
  );
end;
$$;

notify pgrst, 'reload schema';
