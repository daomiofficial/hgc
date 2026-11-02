/**
 * -------------------------------------------------------------------------
 * HGC Challenges — Phase 2
 *
 * Beschreibung:
 * Geteilte Herausforderungen zwischen zwei befreundeten Accounts.
 *
 * Lebenszyklus:
 *   pending  -> Einladung offen, noch keine Einträge
 *   active   -> angenommen, beide tragen eigene Werte ein
 *   declined -> abgelehnt, keine Einträge
 *   finished -> beendet, keine weiteren Einträge
 *
 * Regeln:
 * - Nur Freunde können sich herausfordern (are_friends aus 01_friends).
 * - Genau zwei Teilnehmer (owner + opponent), erzwungen über role-UNIQUE.
 * - Einträge sind append-only; Löschen ist ein Soft-Delete.
 * - Jeder darf nur seine eigenen Einträge anlegen und löschen.
 * - Beide Teilnehmer dürfen beenden und wieder öffnen.
 * - Die Einheit ist nach der Annahme gesperrt (kein Update-RPC).
 * - Alle Schreibpfade sind Security-Definer-RPCs mit auth.uid().
 *
 * Voraussetzung:
 * 00_profiles.sql und 01_friends.sql wurden ausgeführt.
 *
 * Ausführen:
 * Supabase Dashboard -> SQL Editor -> dieses Skript ausführen.
 * Es ist idempotent gehalten.
 * -------------------------------------------------------------------------
 */

-- -------------------------------------------------------------------------
-- SECTION: Tabellen
-- -------------------------------------------------------------------------

create table if not exists public.challenges (
  id uuid primary key default gen_random_uuid(),
  type text not null default 'quantity'
    check (type in ('quantity')),
  title text not null
    check (char_length(title) between 1 and 80),
  description text not null default ''
    check (char_length(description) <= 500),
  unit text not null default ''
    check (char_length(unit) <= 20),
  status text not null default 'pending'
    check (status in ('pending', 'active', 'declined', 'finished')),
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  accepted_at timestamptz,
  finished_at timestamptz,
  ends_at timestamptz
);

create index if not exists challenges_status_idx
  on public.challenges (status);

create index if not exists challenges_updated_idx
  on public.challenges (updated_at desc);

create table if not exists public.challenge_participants (
  challenge_id uuid not null
    references public.challenges(id) on delete cascade,
  user_id uuid not null
    references auth.users(id) on delete cascade,
  role text not null
    check (role in ('owner', 'opponent')),
  joined_at timestamptz not null default now(),
  accepted_at timestamptz,
  hidden_at timestamptz,
  primary key (challenge_id, user_id),
  unique (challenge_id, role)
);

create index if not exists challenge_participants_user_idx
  on public.challenge_participants (user_id);

create table if not exists public.challenge_entries (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null,
  user_id uuid not null,
  amount numeric(14, 3) not null
    check (amount > 0 and amount <= 1000000000),
  note text not null default ''
    check (char_length(note) <= 500),
  client_id uuid not null,
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (challenge_id, client_id),
  foreign key (challenge_id, user_id)
    references public.challenge_participants (challenge_id, user_id)
    on delete cascade
);

create index if not exists challenge_entries_challenge_idx
  on public.challenge_entries (challenge_id, created_at desc);

create index if not exists challenge_entries_user_idx
  on public.challenge_entries (challenge_id, user_id);

-- -------------------------------------------------------------------------
-- SECTION: Helper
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
  );
$$;

-- -------------------------------------------------------------------------
-- SECTION: RLS
-- -------------------------------------------------------------------------

alter table public.challenges enable row level security;
alter table public.challenge_participants enable row level security;
alter table public.challenge_entries enable row level security;

drop policy if exists "members read challenges" on public.challenges;
create policy "members read challenges"
  on public.challenges
  for select
  to authenticated
  using (public.is_challenge_member(id));

drop policy if exists "members read challenge participants" on public.challenge_participants;
create policy "members read challenge participants"
  on public.challenge_participants
  for select
  to authenticated
  using (public.is_challenge_member(challenge_id));

drop policy if exists "members read challenge entries" on public.challenge_entries;
create policy "members read challenge entries"
  on public.challenge_entries
  for select
  to authenticated
  using (public.is_challenge_member(challenge_id));

-- Schreiben ausschließlich über die RPCs unten.
revoke all on table public.challenges from anon, authenticated;
revoke all on table public.challenge_participants from anon, authenticated;
revoke all on table public.challenge_entries from anon, authenticated;

grant select on table public.challenges to authenticated;
grant select on table public.challenge_participants to authenticated;
grant select on table public.challenge_entries to authenticated;

-- -------------------------------------------------------------------------
-- SECTION: Challenge-RPCs
-- -------------------------------------------------------------------------

/**
 * Neue Herausforderung an einen Freund senden.
 */
create or replace function public.challenge_create(
  p_friend_id uuid,
  p_title text,
  p_description text,
  p_unit text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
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

  insert into public.challenges (
    type, title, description, unit, status, owner_id
  )
  values (
    'quantity', v_title, v_description, v_unit, 'pending', v_me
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

/**
 * Einladung als Gegner annehmen oder ablehnen.
 */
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
begin
  if v_me is null then
    raise exception 'not authenticated';
  end if;

  select * into v_challenge
  from public.challenges
  where id = p_challenge_id
  for update;

  if not found then
    raise exception 'challenge_not_found';
  end if;

  select * into v_participant
  from public.challenge_participants
  where challenge_id = p_challenge_id
    and user_id = v_me;

  if not found or v_participant.role <> 'opponent' then
    raise exception 'challenge_not_actionable';
  end if;

  if v_challenge.status <> 'pending' then
    raise exception 'challenge_not_pending';
  end if;

  if coalesce(p_accept, false) then
    update public.challenges
    set status = 'active',
        accepted_at = now(),
        updated_at = now()
    where id = p_challenge_id
    returning * into v_challenge;

    update public.challenge_participants
    set accepted_at = now()
    where challenge_id = p_challenge_id
      and user_id = v_me;
  else
    update public.challenges
    set status = 'declined',
        updated_at = now()
    where id = p_challenge_id
    returning * into v_challenge;
  end if;

  return jsonb_build_object(
    'id', v_challenge.id,
    'status', v_challenge.status
  );
end;
$$;

/**
 * Eigenen Wert eintragen. Idempotent über (challenge_id, client_id).
 */
create or replace function public.challenge_add_entry(
  p_challenge_id uuid,
  p_amount numeric,
  p_note text,
  p_client_id uuid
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
begin
  if v_me is null then
    raise exception 'not authenticated';
  end if;

  if not public.is_challenge_member(p_challenge_id) then
    raise exception 'not_a_member';
  end if;

  if p_amount is null or p_amount <= 0 or p_amount > 1000000000 then
    raise exception 'amount_invalid';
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

  insert into public.challenge_entries (
    challenge_id, user_id, amount, note, client_id
  )
  values (
    p_challenge_id,
    v_me,
    p_amount,
    btrim(coalesce(p_note, '')),
    p_client_id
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
    'createdAt', v_entry.created_at
  );
end;
$$;

/**
 * Eigenen Eintrag löschen (Soft-Delete). Nur solange die Challenge aktiv ist.
 */
create or replace function public.challenge_delete_entry(
  p_entry_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_entry public.challenge_entries;
  v_challenge public.challenges;
begin
  if v_me is null then
    raise exception 'not authenticated';
  end if;

  select * into v_entry
  from public.challenge_entries
  where id = p_entry_id
  for update;

  if not found then
    return false;
  end if;

  if v_entry.user_id <> v_me then
    raise exception 'not_your_entry';
  end if;

  if v_entry.deleted_at is not null then
    return false;
  end if;

  select * into v_challenge
  from public.challenges
  where id = v_entry.challenge_id
  for update;

  if not found or v_challenge.status <> 'active' then
    raise exception 'challenge_not_active';
  end if;

  update public.challenge_entries
  set deleted_at = now()
  where id = p_entry_id;

  update public.challenges
  set updated_at = now()
  where id = v_entry.challenge_id;

  return true;
end;
$$;

/**
 * Challenge beenden. Beide Teilnehmer dürfen das.
 */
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
begin
  if v_me is null then
    raise exception 'not authenticated';
  end if;

  if not public.is_challenge_member(p_challenge_id) then
    raise exception 'not_a_member';
  end if;

  select * into v_challenge
  from public.challenges
  where id = p_challenge_id
  for update;

  if not found then
    raise exception 'challenge_not_found';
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

/**
 * Beendete Challenge wieder öffnen. Beide Teilnehmer dürfen das.
 */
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
begin
  if v_me is null then
    raise exception 'not authenticated';
  end if;

  if not public.is_challenge_member(p_challenge_id) then
    raise exception 'not_a_member';
  end if;

  select * into v_challenge
  from public.challenges
  where id = p_challenge_id
  for update;

  if not found then
    raise exception 'challenge_not_found';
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

/**
 * Challenge löschen. Nur der Owner, nicht solange sie aktiv ist.
 * Pending = Einladung zurückziehen; declined/finished = aufräumen.
 */
create or replace function public.challenge_delete(
  p_challenge_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_challenge public.challenges;
begin
  if v_me is null then
    raise exception 'not authenticated';
  end if;

  select * into v_challenge
  from public.challenges
  where id = p_challenge_id
  for update;

  if not found then
    return false;
  end if;

  if v_challenge.owner_id <> v_me then
    raise exception 'not_owner';
  end if;

  if v_challenge.status = 'active' then
    raise exception 'challenge_active';
  end if;

  delete from public.challenges where id = p_challenge_id;

  return true;
end;
$$;

-- -------------------------------------------------------------------------
-- SECTION: Übersicht
-- -------------------------------------------------------------------------

/**
 * Alle Herausforderungen, an denen der aktuelle User beteiligt ist.
 * Enthält Teilnehmer und nicht gelöschte Einträge; Summen rechnet die UI.
 */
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
        'title', c.title,
        'description', c.description,
        'unit', c.unit,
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

revoke all on function public.is_challenge_member(uuid) from public, anon, authenticated;
revoke all on function public.challenge_create(uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.challenge_respond(uuid, boolean) from public, anon, authenticated;
revoke all on function public.challenge_add_entry(uuid, numeric, text, uuid) from public, anon, authenticated;
revoke all on function public.challenge_delete_entry(uuid) from public, anon, authenticated;
revoke all on function public.challenge_finish(uuid) from public, anon, authenticated;
revoke all on function public.challenge_reopen(uuid) from public, anon, authenticated;
revoke all on function public.challenge_delete(uuid) from public, anon, authenticated;
revoke all on function public.challenge_overview() from public, anon, authenticated;

grant execute on function public.is_challenge_member(uuid) to authenticated;
grant execute on function public.challenge_create(uuid, text, text, text) to authenticated;
grant execute on function public.challenge_respond(uuid, boolean) to authenticated;
grant execute on function public.challenge_add_entry(uuid, numeric, text, uuid) to authenticated;
grant execute on function public.challenge_delete_entry(uuid) to authenticated;
grant execute on function public.challenge_finish(uuid) to authenticated;
grant execute on function public.challenge_reopen(uuid) to authenticated;
grant execute on function public.challenge_delete(uuid) to authenticated;
grant execute on function public.challenge_overview() to authenticated;

notify pgrst, 'reload schema';
