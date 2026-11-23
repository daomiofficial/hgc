/**
 * -------------------------------------------------------------------------
 * HGC Challenges — Start ab zwei Zusagen (23.11.2026)
 *
 * Beschreibung:
 * Gruppen-Challenges starten, sobald zwei Personen zugesagt haben. Offene
 * Einladungen blockieren den Start nicht mehr; die übrigen Eingeladenen
 * können weiterhin zu- oder absagen, während die Challenge schon läuft.
 *
 * Regeln:
 * - `challenge_sync_status`: mindestens 2 Zusagen → `active`. Nur wenn
 *   weniger als 2 zugesagt haben und noch offene Einladungen existieren,
 *   bleibt der Status `pending`. Keine offenen Einladungen und < 2
 *   Zusagen → `declined`.
 * - Ablehnen löscht die Teilnehmerzeile nicht mehr hart, sondern setzt
 *   `hidden_at` (und leert `accepted_at`). Die Person verschwindet damit
 *   für sich selbst aus der Übersicht und zählt nicht mehr als Teilnehmer;
 *   für die anderen bleibt sie als ausgegrauter Eintrag sichtbar.
 * - `is_challenge_member` ignoriert versteckte Zeilen, damit abgelehnte
 *   Personen keine Einträge schreiben oder Daten lesen können (RLS + RPCs).
 * - Beenden/Wiederöffnen zählt nur sichtbare Teilnehmer.
 *
 * Voraussetzung: Migrationen 00–15 wurden ausgeführt.
 * Ausführen: Supabase Dashboard → SQL Editor → dieses Skript nach 15.
 * Idempotent.
 * -------------------------------------------------------------------------
 */

-- -------------------------------------------------------------------------
-- SECTION: Mitgliedschaft (RLS + RPC-Gate) ohne versteckte Teilnehmer
-- -------------------------------------------------------------------------

create or replace function public.is_challenge_member(
  p_challenge_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.challenge_participants
    where challenge_id = p_challenge_id
      and user_id = auth.uid()
      and hidden_at is null
  );
$$;

-- -------------------------------------------------------------------------
-- SECTION: Status — zwei Zusagen reichen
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
    count(*) filter (
      where role = 'opponent'
        and accepted_at is null
        and hidden_at is null
    ),
    count(*) filter (
      where hidden_at is null
        and (role = 'owner' or accepted_at is not null)
    )
  into v_pending, v_accepted
  from public.challenge_participants
  where challenge_id = p_challenge_id;

  -- Genug Zusagen: Start, auch wenn weitere Einladungen offen sind.
  if v_accepted >= 2 then
    update public.challenges
    set status = 'active',
        accepted_at = now(),
        updated_at = now()
    where id = p_challenge_id;

    return 'active';
  end if;

  if v_pending > 0 then
    return 'pending';
  end if;

  update public.challenges
  set status = 'declined',
      updated_at = now()
  where id = p_challenge_id;

  return 'declined';
end;
$$;

-- -------------------------------------------------------------------------
-- SECTION: Antworten auch während die Challenge schon läuft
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
     or v_participant.accepted_at is not null
     or v_participant.hidden_at is not null then
    raise exception 'challenge_not_actionable';
  end if;

  -- Offene Einladungen dürfen auch nach dem Start noch beantwortet werden
  -- (die Challenge läuft dann bereits mit zwei Personen).
  if v_challenge.status not in ('pending', 'active') then
    raise exception 'challenge_not_actionable';
  end if;

  if coalesce(p_accept, false) then
    update public.challenge_participants
    set accepted_at = now(),
        hidden_at = null
    where challenge_id = p_challenge_id
      and user_id = v_me;
  else
    -- Ablehnen entfernt die Person aus der Challenge, ohne die Zeile zu
    -- löschen: für sie verschwindet die Challenge, für die anderen bleibt
    -- sie ausgegraut sichtbar (kein „abgelehnt“-Label).
    update public.challenge_participants
    set accepted_at = null,
        hidden_at = now()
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
-- SECTION: Beenden / Wieder öffnen zählt nur sichtbare Teilnehmer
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
  where challenge_id = p_challenge_id
    and hidden_at is null;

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
  where challenge_id = p_challenge_id
    and hidden_at is null;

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

-- -------------------------------------------------------------------------
-- SECTION: Übersicht — eigene versteckte Zeilen ausblenden, hiddenAt liefern
-- -------------------------------------------------------------------------

create or replace function public.challenge_overview()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    jsonb_agg(
      challenge_json
      order by sort_status, updated_at desc
    ),
    '[]'::jsonb
  )
  from (
    select
      c.updated_at,
      case c.status
        when 'pending' then 0
        when 'active' then 1
        when 'declined' then 2
        when 'finished' then 3
        else 4
      end as sort_status,
      jsonb_build_object(
        'id', c.id,
        'type', c.type,
        'mode', c.mode,
        'rule', c.rule,
        'metric', c.metric,
        'aggregation', c.aggregation,
        'title', c.title,
        'description', c.description,
        'unit', c.unit,
        'targetValue', c.target_value,
        'timeWindowSeconds', c.time_window_seconds,
        'endsAt', c.ends_at,
        'config', c.config,
        'status', c.status,
        'ownerId', c.owner_id,
        'createdAt', c.created_at,
        'acceptedAt', c.accepted_at,
        'finishedAt', c.finished_at,
        'updatedAt', c.updated_at,
        'myRole', (
          select cp.role
          from public.challenge_participants cp
          where cp.challenge_id = c.id
            and cp.user_id = auth.uid()
            and cp.hidden_at is null
        ),
        'participants', (
          select coalesce(
            jsonb_agg(
              jsonb_build_object(
                'userId', cp.user_id,
                'displayName', coalesce(p.display_name, 'Unbekannt'),
                'role', cp.role,
                'acceptedAt', cp.accepted_at,
                'hiddenAt', cp.hidden_at
              )
              order by case cp.role when 'owner' then 0 else 1 end
            ),
            '[]'::jsonb
          )
          from public.challenge_participants cp
          left join public.profiles p on p.id = cp.user_id
          where cp.challenge_id = c.id
        ),
        'entries', (
          select coalesce(
            jsonb_agg(
              jsonb_build_object(
                'id', e.id,
                'userId', e.user_id,
                'amount', e.amount,
                'note', e.note,
                'periodKey', e.period_key,
                'createdAt', e.created_at
              )
              order by e.created_at desc
            ),
            '[]'::jsonb
          )
          from public.challenge_entries e
          where e.challenge_id = c.id
            and e.deleted_at is null
        )
      ) as challenge_json
    from public.challenges c
    where exists (
      select 1
      from public.challenge_participants cp
      where cp.challenge_id = c.id
        and cp.user_id = auth.uid()
        and cp.hidden_at is null
    )
  ) sub;
$$;

notify pgrst, 'reload schema';
