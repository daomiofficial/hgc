/**
 * -------------------------------------------------------------------------
 * 04 — Challenge Types (Quantity Target, Best, Check-in)
 *
 * Beschreibung:
 * Erweitert das Challenge-Modell um Metrik, Aggregation, Regel und Modus.
 *
 * Enthaltene Typen:
 * - quantity: Mengen-Ziel (Summe), Co-op oder Versus
 * - best:     Bestleistung (Count oder Duration, max/min), Co-op oder Versus
 * - checkin:  Check-in pro Tag (distinct days), Co-op oder Versus
 *
 * Co-op ist der Default im Frontend. Versus bleibt eine Option.
 *
 * Wichtig:
 * - Bestehende Quantity-Challenges werden auf versus/best/quantity/sum
 *   gesetzt, weil sie bisher als direkter Vergleich liefen.
 * - Die Einheit ist weiterhin nach dem Anlegen fix.
 * - Einträge bleiben append-only; Check-ins bekommen period_key (Datum)
 *   und sind pro Tag/Teilnehmer eindeutig.
 * - Das Frontend berechnet die Anzeige aus den Einträgen; der Server
 *   validiert Typ, Modus, Ziel und die Eintragsform.
 *
 * Voraussetzung:
 * 00_profiles.sql, 01_friends.sql, 02_challenges_phase2.sql
 * (03_challenges_realtime.sql ist für Realtime, nicht zwingend für die Typen).
 *
 * Ausführen:
 * Supabase Dashboard -> SQL Editor -> dieses Skript ausführen.
 * Es ist idempotent gehalten.
 * -------------------------------------------------------------------------
 */

-- -------------------------------------------------------------------------
-- SECTION: Neue Spalten
-- -------------------------------------------------------------------------

alter table public.challenges
  add column if not exists mode text not null default 'versus'
    check (mode in ('coop', 'versus')),
  add column if not exists rule text not null default 'best'
    check (rule in ('team_target', 'each_target', 'first_target', 'best', 'manual')),
  add column if not exists metric text not null default 'quantity'
    check (metric in ('quantity', 'count', 'duration', 'checkin')),
  add column if not exists aggregation text not null default 'sum'
    check (aggregation in ('sum', 'max', 'min', 'distinct_days')),
  add column if not exists target_value numeric(14, 3),
  add column if not exists time_window_seconds integer
    check (time_window_seconds is null or time_window_seconds > 0),
  add column if not exists config jsonb not null default '{}'::jsonb;

-- Bestehende Quantity-Duelle bekommen durch die Spalten-Defaults
-- automatisch versus/best/quantity/sum. Ein pauschales UPDATE würde
-- spätere Co-op-Challenges bei erneutem Ausführen zurücksetzen.

alter table public.challenges
  drop constraint if exists challenges_type_check;

-- Robustheit: falls die alte Check-Constraint anders benannt ist.
do $$
declare
  constraint_row record;
begin
  for constraint_row in
    select conname
    from pg_constraint
    where conrelid = 'public.challenges'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%type%quantity%'
  loop
    execute format(
      'alter table public.challenges drop constraint %I',
      constraint_row.conname
    );
  end loop;
end;
$$;

alter table public.challenges
  add constraint challenges_type_check
  check (type in (
    'quantity', 'best', 'checkin', 'workout', 'skill', 'completion'
  ));

alter table public.challenge_entries
  add column if not exists period_key date;

create unique index if not exists challenge_entries_period_uniq
  on public.challenge_entries (challenge_id, user_id, period_key)
  where period_key is not null
    and deleted_at is null;

-- -------------------------------------------------------------------------
-- SECTION: Challenge anlegen (neue Signatur)
-- -------------------------------------------------------------------------

drop function if exists public.challenge_create(uuid, text, text, text);

create or replace function public.challenge_create(
  p_friend_id uuid,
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
  v_type text := lower(btrim(coalesce(p_type, 'quantity')));
  v_mode text := lower(btrim(coalesce(p_mode, 'coop')));
  v_rule text := lower(btrim(coalesce(p_rule, 'team_target')));
  v_metric text := lower(btrim(coalesce(p_metric, 'quantity')));
  v_aggregation text := lower(btrim(coalesce(p_aggregation, 'sum')));
  v_title text := btrim(coalesce(p_title, ''));
  v_description text := btrim(coalesce(p_description, ''));
  v_unit text := btrim(coalesce(p_unit, ''));
  v_challenge public.challenges;
begin
  if v_me is null then
    raise exception 'not authenticated';
  end if;

  if p_friend_id is null or p_friend_id = v_me then
    raise exception 'cannot_challenge_self';
  end if;

  if not public.are_friends(v_me, p_friend_id) then
    raise exception 'not_friends';
  end if;

  if char_length(v_title) < 1 or char_length(v_title) > 80 then
    raise exception 'title_invalid';
  end if;

  if char_length(v_description) > 500 then
    raise exception 'description_invalid';
  end if;

  if char_length(v_unit) > 20 then
    raise exception 'unit_invalid';
  end if;

  if v_mode not in ('coop', 'versus') then
    raise exception 'mode_invalid';
  end if;

  if p_target_value is not null and p_target_value <= 0 then
    raise exception 'target_invalid';
  end if;

  if p_time_window_seconds is not null and p_time_window_seconds <= 0 then
    raise exception 'time_window_invalid';
  end if;

  if p_ends_at is not null and p_ends_at <= now() then
    raise exception 'ends_at_invalid';
  end if;

  -- Typ-spezifische Regeln -------------------------------------------------
  if v_type = 'quantity' then
    if v_metric <> 'quantity' or v_aggregation <> 'sum' then
      raise exception 'config_invalid';
    end if;

    if v_mode = 'coop' then
      if v_rule not in ('team_target', 'each_target') then
        raise exception 'rule_invalid';
      end if;

      if p_target_value is null then
        raise exception 'target_required';
      end if;
    else
      if v_rule not in ('best', 'first_target') then
        raise exception 'rule_invalid';
      end if;

      if v_rule = 'first_target' and p_target_value is null then
        raise exception 'target_required';
      end if;
    end if;

    if v_unit = '' then
      v_unit := 'Einheiten';
    end if;
  elsif v_type = 'best' then
    if v_metric not in ('count', 'duration') then
      raise exception 'config_invalid';
    end if;

    if v_metric = 'count' then
      if v_aggregation <> 'max' then
        raise exception 'aggregation_invalid';
      end if;

      if p_time_window_seconds is null then
        raise exception 'time_window_required';
      end if;

      if v_unit = '' then
        v_unit := 'Wdh.';
      end if;
    else
      if v_aggregation not in ('max', 'min') then
        raise exception 'aggregation_invalid';
      end if;

      if p_time_window_seconds is not null then
        raise exception 'config_invalid';
      end if;

      v_unit := 'Sek.';
    end if;

    if v_mode = 'coop' then
      if v_rule <> 'each_target' then
        raise exception 'rule_invalid';
      end if;

      if p_target_value is null then
        raise exception 'target_required';
      end if;
    else
      if v_rule <> 'best' then
        raise exception 'rule_invalid';
      end if;
    end if;
  elsif v_type = 'checkin' then
    if v_metric <> 'checkin' or v_aggregation <> 'distinct_days' then
      raise exception 'config_invalid';
    end if;

    if p_time_window_seconds is not null then
      raise exception 'config_invalid';
    end if;

    v_unit := 'Tage';

    if v_mode = 'coop' then
      if v_rule not in ('team_target', 'each_target') then
        raise exception 'rule_invalid';
      end if;

      if p_target_value is null then
        raise exception 'target_required';
      end if;
    else
      if v_rule <> 'best' then
        raise exception 'rule_invalid';
      end if;

      if p_ends_at is null then
        raise exception 'ends_at_required';
      end if;
    end if;
  else
    raise exception 'type_not_supported';
  end if;

  insert into public.challenges (
    type,
    mode,
    rule,
    metric,
    aggregation,
    title,
    description,
    unit,
    target_value,
    time_window_seconds,
    ends_at,
    status,
    owner_id,
    config
  )
  values (
    v_type,
    v_mode,
    v_rule,
    v_metric,
    v_aggregation,
    v_title,
    v_description,
    v_unit,
    p_target_value,
    p_time_window_seconds,
    p_ends_at,
    'pending',
    v_me,
    coalesce(p_config, '{}'::jsonb)
  )
  returning * into v_challenge;

  insert into public.challenge_participants (
    challenge_id, user_id, role, accepted_at
  )
  values
    (v_challenge.id, v_me, 'owner', now()),
    (v_challenge.id, p_friend_id, 'opponent', null);

  return jsonb_build_object(
    'id', v_challenge.id,
    'status', v_challenge.status
  );
end;
$$;

-- -------------------------------------------------------------------------
-- SECTION: Eintrag (neue Signatur mit period_key)
-- -------------------------------------------------------------------------

drop function if exists public.challenge_add_entry(uuid, numeric, text, uuid);

create or replace function public.challenge_add_entry(
  p_challenge_id uuid,
  p_amount numeric,
  p_note text,
  p_client_id uuid,
  p_period_key date default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_challenge public.challenges;
  v_entry public.challenge_entries;
  v_amount numeric := p_amount;
  v_period_key date := p_period_key;
begin
  if v_me is null then
    raise exception 'not authenticated';
  end if;

  if not public.is_challenge_member(p_challenge_id) then
    raise exception 'not_a_member';
  end if;

  if p_client_id is null then
    raise exception 'client_id_missing';
  end if;

  select * into v_challenge
  from public.challenges
  where id = p_challenge_id
  for update;

  if not found then
    raise exception 'challenge_not_found';
  end if;

  if v_challenge.status <> 'active' then
    raise exception 'challenge_not_active';
  end if;

  if v_challenge.ends_at is not null and now() > v_challenge.ends_at then
    raise exception 'challenge_ended';
  end if;

  if v_challenge.metric = 'checkin' then
    if v_period_key is null then
      raise exception 'period_key_missing';
    end if;

    v_amount := 1;
  else
    v_period_key := null;

    if v_amount is null or v_amount <= 0 or v_amount > 1000000000 then
      raise exception 'amount_invalid';
    end if;
  end if;

  insert into public.challenge_entries (
    challenge_id, user_id, amount, note, client_id, period_key
  )
  values (
    p_challenge_id,
    v_me,
    v_amount,
    btrim(coalesce(p_note, '')),
    p_client_id,
    v_period_key
  )
  on conflict (challenge_id, client_id) do nothing
  returning * into v_entry;

  if v_entry.id is null then
    select * into v_entry
    from public.challenge_entries
    where challenge_id = p_challenge_id
      and client_id = p_client_id;
  end if;

  update public.challenges
  set updated_at = now()
  where id = p_challenge_id;

  return jsonb_build_object(
    'id', v_entry.id,
    'userId', v_entry.user_id,
    'amount', v_entry.amount,
    'note', v_entry.note,
    'periodKey', v_entry.period_key,
    'createdAt', v_entry.created_at
  );
exception
  when unique_violation then
    raise exception 'checkin_exists';
end;
$$;

-- -------------------------------------------------------------------------
-- SECTION: Übersicht mit Typ-Feldern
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
        ),
        'participants', (
          select coalesce(
            jsonb_agg(
              jsonb_build_object(
                'userId', cp.user_id,
                'displayName', coalesce(p.display_name, 'Unbekannt'),
                'role', cp.role,
                'acceptedAt', cp.accepted_at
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
    )
  ) sub;
$$;

-- -------------------------------------------------------------------------
-- SECTION: Execute-Rechte
-- -------------------------------------------------------------------------

revoke all on function public.challenge_create(
  uuid, text, text, text, text, text, text, text, text,
  numeric, integer, timestamptz, jsonb
) from public, anon, authenticated;
grant execute on function public.challenge_create(
  uuid, text, text, text, text, text, text, text, text,
  numeric, integer, timestamptz, jsonb
) to authenticated;

revoke all on function public.challenge_add_entry(
  uuid, numeric, text, uuid, date
) from public, anon, authenticated;
grant execute on function public.challenge_add_entry(
  uuid, numeric, text, uuid, date
) to authenticated;

grant execute on function public.challenge_overview() to authenticated;

notify pgrst, 'reload schema';
