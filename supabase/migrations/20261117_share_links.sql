/**
 * -------------------------------------------------------------------------
 * HGC Share — Phase 1
 *
 * Beschreibung:
 * Zentrale Share-Links für Skilltrees und Workouts.
 *
 * - `share_payloads` dedupliziert identische Snapshots über einen Hash.
 * - `share_links` hält Slug, Owner/Gast, Metadaten und Widerruf.
 * - Eingeloggte Links sind dauerhaft; Gast-Links laufen nach 30 Tagen ab
 *   und können über einen lokal gespeicherten Manage-Token widerrufen
 *   werden.
 * - `app_logs` ist der erste kleine Baustein des serviceübergreifenden
 *   Logging-Services; der Share-Service ist der erste Nutzer.
 *
 * Konzept:
 * frontend/src/services/share/README - Share.md
 *
 * Ausführen:
 * Supabase Dashboard -> SQL Editor -> dieses Skript ausführen.
 * Es ist idempotent gehalten.
 * -------------------------------------------------------------------------
 */

-- Hinweis: `gen_random_uuid()` und `sha256()` sind in Supabase/Postgres
-- vorhanden; es wird bewusst kein pgcrypto-Schema vorausgesetzt.

-- -------------------------------------------------------------------------
-- SECTION: Payload-Dedupe
-- -------------------------------------------------------------------------

create table if not exists public.share_payloads (
  id uuid primary key default gen_random_uuid(),
  hash text not null unique,
  payload jsonb not null,
  byte_size int not null,
  created_at timestamptz not null default now(),
  constraint share_payloads_size_check
    check (octet_length(payload::text) <= 262144)
);

-- -------------------------------------------------------------------------
-- SECTION: Share-Links
-- -------------------------------------------------------------------------

create table if not exists public.share_links (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  owner_id uuid references auth.users(id) on delete cascade,
  guest boolean not null default false,
  manage_token_hash text,
  guest_ip_hash text,
  payload_id uuid not null references public.share_payloads(id)
    on delete restrict,
  kind text not null,
  payload_version int not null default 1,
  title text not null,
  description text,
  visibility text not null default 'unlisted'
    check (visibility in ('public', 'unlisted', 'private')),
  indexable boolean not null default false,
  expires_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  import_count int not null default 0,
  last_accessed_at timestamptz,
  constraint share_links_guest_owner_check check (
    (guest and owner_id is null and manage_token_hash is not null
      and expires_at is not null and indexable = false)
    or
    (not guest and owner_id is not null)
  )
);

create index if not exists share_links_owner_idx
  on public.share_links (owner_id, created_at desc);

create index if not exists share_links_active_idx
  on public.share_links (revoked_at, expires_at)
  where revoked_at is null;

create index if not exists share_links_payload_idx
  on public.share_links (payload_id);

create index if not exists share_links_guest_ip_idx
  on public.share_links (guest_ip_hash, created_at desc)
  where guest = true;

-- -------------------------------------------------------------------------
-- SECTION: App-Logs (kleiner, serviceübergreifender Logger)
-- -------------------------------------------------------------------------

create table if not exists public.app_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  source text not null,
  level text not null check (level in ('error', 'warn', 'info')),
  event text not null,
  context jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists app_logs_created_idx
  on public.app_logs (created_at desc);

create index if not exists app_logs_source_idx
  on public.app_logs (source, created_at desc);

-- -------------------------------------------------------------------------
-- SECTION: Helpers
-- -------------------------------------------------------------------------

/**
 * Zufälliger, nicht erratbarer Slug. 14 Zeichen Base62 ergeben rund
 * 83 Bit Entropie – deutlich mehr als nötig, aber kurz genug für Links.
 */
create or replace function public.generate_share_slug(p_length int default 14)
returns text
language plpgsql
as $$
declare
  v_alphabet constant text :=
    '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  v_result text := '';
  v_length int := greatest(12, least(24, coalesce(p_length, 14)));
  i int;
begin
  for i in 1..v_length loop
    v_result := v_result || substr(
      v_alphabet,
      1 + floor(random() * length(v_alphabet))::int,
      1
    );
  end loop;

  return v_result;
end;
$$;

/**
 * Interner Dedupe-Helfer: legt den Payload an oder liefert die
 * bestehende ID. Der Hash ist bewusst nur ein Dedupe-Schlüssel,
 * keine Sicherheitsgrenze.
 */
create or replace function public.store_share_payload(p_payload jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hash text := encode(
    sha256(convert_to(p_payload::text, 'UTF8')),
    'hex'
  );
  v_id uuid;
begin
  insert into public.share_payloads (hash, payload, byte_size)
  values (v_hash, p_payload, octet_length(p_payload::text))
  on conflict (hash) do nothing;

  select id into v_id
  from public.share_payloads
  where hash = v_hash;

  return v_id;
end;
$$;

-- -------------------------------------------------------------------------
-- SECTION: RPC — Erstellen
-- -------------------------------------------------------------------------

create or replace function public.create_share_link(
  p_kind text,
  p_payload jsonb,
  p_title text,
  p_description text default null,
  p_payload_version int default 1
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_payload_id uuid;
  v_slug text;
  v_id uuid;
  v_title text := left(trim(coalesce(p_title, '')), 120);
  v_description text := nullif(left(trim(coalesce(p_description, '')), 500), '');
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;

  if p_kind not in ('skilltree', 'workout') then
    raise exception 'share_kind_invalid';
  end if;

  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    raise exception 'share_payload_invalid';
  end if;

  if v_title = '' then
    raise exception 'share_title_invalid';
  end if;

  if octet_length(p_payload::text) > 262144 then
    raise exception 'share_payload_too_large';
  end if;

  v_payload_id := public.store_share_payload(p_payload);

  for attempt in 1..8 loop
    v_slug := public.generate_share_slug(14);

    begin
      insert into public.share_links (
        owner_id,
        guest,
        payload_id,
        kind,
        payload_version,
        title,
        description,
        visibility,
        expires_at,
        slug
      )
      values (
        v_uid,
        false,
        v_payload_id,
        p_kind,
        greatest(1, coalesce(p_payload_version, 1)),
        v_title,
        v_description,
        'unlisted',
        null,
        v_slug
      )
      returning id into v_id;

      exit;
    exception
      when unique_violation then
        v_id := null;
    end;
  end loop;

  if v_id is null then
    raise exception 'share_slug_failed';
  end if;

  return jsonb_build_object(
    'id', v_id,
    'slug', v_slug,
    'kind', p_kind,
    'title', v_title,
    'guest', false,
    'expiresAt', null,
    'createdAt', now()
  );
end;
$$;

create or replace function public.create_guest_share_link(
  p_kind text,
  p_payload jsonb,
  p_title text,
  p_description text default null,
  p_payload_version int default 1
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_payload_id uuid;
  v_slug text;
  v_id uuid;
  v_token text;
  v_ip_hash text;
  v_recent int;
  v_expires_at timestamptz := now() + interval '30 days';
  v_title text := left(trim(coalesce(p_title, '')), 120);
  v_description text := nullif(left(trim(coalesce(p_description, '')), 500), '');
begin
  if p_kind not in ('skilltree', 'workout') then
    raise exception 'share_kind_invalid';
  end if;

  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    raise exception 'share_payload_invalid';
  end if;

  if v_title = '' then
    raise exception 'share_title_invalid';
  end if;

  if octet_length(p_payload::text) > 262144 then
    raise exception 'share_payload_too_large';
  end if;

  -- Einfaches Missbrauchs-Limit. Der Header kann fehlen (z. B. lokal);
  -- dann greift ein gemeinsamer Fallback-Bucket.
  v_ip_hash := encode(sha256(convert_to(coalesce(
    nullif(current_setting('request.headers', true), '')::jsonb->>'x-forwarded-for',
    'unknown'
  ), 'UTF8')), 'hex');

  select count(*) into v_recent
  from public.share_links
  where guest = true
    and guest_ip_hash = v_ip_hash
    and created_at > now() - interval '1 hour';

  if v_recent >= 20 then
    raise exception 'share_guest_rate_limited';
  end if;

  v_payload_id := public.store_share_payload(p_payload);
  -- Zwei UUIDv4 ergeben 64 Hex-Zeichen. Bewusst ohne pgcrypto-Funktionen,
  -- damit die RPC unabhängig vom Extension-Schema funktioniert.
  v_token := replace(gen_random_uuid()::text, '-', '')
    || replace(gen_random_uuid()::text, '-', '');

  for attempt in 1..8 loop
    v_slug := public.generate_share_slug(14);

    begin
      insert into public.share_links (
        owner_id,
        guest,
        manage_token_hash,
        guest_ip_hash,
        payload_id,
        kind,
        payload_version,
        title,
        description,
        visibility,
        expires_at,
        slug
      )
      values (
        null,
        true,
        encode(sha256(convert_to(v_token, 'UTF8')), 'hex'),
        v_ip_hash,
        v_payload_id,
        p_kind,
        greatest(1, coalesce(p_payload_version, 1)),
        v_title,
        v_description,
        'unlisted',
        v_expires_at,
        v_slug
      )
      returning id into v_id;

      exit;
    exception
      when unique_violation then
        v_id := null;
    end;
  end loop;

  if v_id is null then
    raise exception 'share_slug_failed';
  end if;

  return jsonb_build_object(
    'id', v_id,
    'slug', v_slug,
    'kind', p_kind,
    'title', v_title,
    'guest', true,
    'manageToken', v_token,
    'expiresAt', v_expires_at,
    'createdAt', now()
  );
end;
$$;

-- -------------------------------------------------------------------------
-- SECTION: RPC — Lesen & Import
-- -------------------------------------------------------------------------

create or replace function public.get_shared_link(p_slug text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_link public.share_links%rowtype;
  v_payload jsonb;
  v_owner_name text;
begin
  if p_slug is null or p_slug !~ '^[A-Za-z0-9]{6,32}$' then
    raise exception 'share_not_found';
  end if;

  select * into v_link
  from public.share_links
  where slug = p_slug;

  if not found then
    raise exception 'share_not_found';
  end if;

  if v_link.revoked_at is not null then
    raise exception 'share_revoked';
  end if;

  if v_link.expires_at is not null and v_link.expires_at <= now() then
    raise exception 'share_expired';
  end if;

  if v_link.visibility not in ('unlisted', 'public') then
    raise exception 'share_not_found';
  end if;

  select payload into v_payload
  from public.share_payloads
  where id = v_link.payload_id;

  if v_payload is null then
    raise exception 'share_not_found';
  end if;

  if v_link.owner_id is not null then
    select display_name into v_owner_name
    from public.profiles
    where id = v_link.owner_id;
  end if;

  update public.share_links
  set last_accessed_at = now()
  where id = v_link.id;

  return jsonb_build_object(
    'slug', v_link.slug,
    'kind', v_link.kind,
    'payloadVersion', v_link.payload_version,
    'payload', v_payload,
    'title', v_link.title,
    'description', v_link.description,
    'guest', v_link.guest,
    'ownerName', v_owner_name,
    'importCount', v_link.import_count,
    'createdAt', v_link.created_at,
    'expiresAt', v_link.expires_at
  );
end;
$$;

create or replace function public.track_share_import(p_slug text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_link public.share_links%rowtype;
begin
  select * into v_link
  from public.share_links
  where slug = p_slug;

  if not found
    or v_link.revoked_at is not null
    or (v_link.expires_at is not null and v_link.expires_at <= now())
  then
    return jsonb_build_object('tracked', false);
  end if;

  update public.share_links
  set import_count = import_count + 1,
      last_accessed_at = now()
  where id = v_link.id;

  return jsonb_build_object(
    'tracked', true,
    'importCount', v_link.import_count + 1
  );
end;
$$;

-- -------------------------------------------------------------------------
-- SECTION: RPC — Verwalten
-- -------------------------------------------------------------------------

create or replace function public.revoke_share_link(
  p_slug text,
  p_manage_token text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_link public.share_links%rowtype;
  v_uid uuid := auth.uid();
begin
  select * into v_link
  from public.share_links
  where slug = p_slug
  for update;

  if not found then
    raise exception 'share_not_found';
  end if;

  if v_link.owner_id is not null and v_link.owner_id = v_uid then
    null;
  elsif v_link.guest
    and v_link.manage_token_hash is not null
    and p_manage_token is not null
    and encode(sha256(convert_to(p_manage_token, 'UTF8')), 'hex')
      = v_link.manage_token_hash
  then
    null;
  else
    raise exception 'share_forbidden';
  end if;

  if v_link.revoked_at is null then
    update public.share_links
    set revoked_at = now(),
        updated_at = now()
    where id = v_link.id;
  end if;

  return jsonb_build_object(
    'slug', v_link.slug,
    'revoked', true,
    'revokedAt', coalesce(v_link.revoked_at, now())
  );
end;
$$;

create or replace function public.delete_share_link(p_slug text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_link public.share_links%rowtype;
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;

  select * into v_link
  from public.share_links
  where slug = p_slug
  for update;

  if not found then
    raise exception 'share_not_found';
  end if;

  if v_link.owner_id is null or v_link.owner_id <> v_uid then
    raise exception 'share_forbidden';
  end if;

  delete from public.share_links where id = v_link.id;

  delete from public.share_payloads sp
  where not exists (
    select 1 from public.share_links l where l.payload_id = sp.id
  );

  return jsonb_build_object('slug', p_slug, 'deleted', true);
end;
$$;

create or replace function public.list_my_share_links()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'slug', l.slug,
      'kind', l.kind,
      'title', l.title,
      'description', l.description,
      'guest', l.guest,
      'status', case
        when l.revoked_at is not null then 'revoked'
        when l.expires_at is not null and l.expires_at <= now() then 'expired'
        else 'active'
      end,
      'importCount', l.import_count,
      'createdAt', l.created_at,
      'expiresAt', l.expires_at,
      'revokedAt', l.revoked_at,
      'lastAccessedAt', l.last_accessed_at
    )
    order by l.created_at desc
  ), '[]'::jsonb)
  from public.share_links l
  where l.owner_id = auth.uid();
$$;

/**
 * Täglicher Cleanup: abgelaufene Gast-Links und alte widerrufene
 * Gast-Links löschen, danach verwaiste Payloads entfernen.
 * Für eingeloggte Links bleibt der Widerruf sichtbar (Archiv).
 */
create or replace function public.cleanup_expired_share_links()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_links int := 0;
  v_payloads int := 0;
begin
  delete from public.share_links
  where guest = true
    and (
      (expires_at is not null and expires_at <= now())
      or (revoked_at is not null and revoked_at <= now() - interval '30 days')
    );

  get diagnostics v_links = row_count;

  delete from public.share_payloads sp
  where not exists (
    select 1 from public.share_links l where l.payload_id = sp.id
  );

  get diagnostics v_payloads = row_count;

  return jsonb_build_object(
    'linksDeleted', v_links,
    'payloadsDeleted', v_payloads
  );
end;
$$;

-- -------------------------------------------------------------------------
-- SECTION: RPC — Logging
-- -------------------------------------------------------------------------

create or replace function public.log_app_event(
  p_source text,
  p_level text,
  p_event text,
  p_context jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_source text := left(trim(coalesce(p_source, '')), 40);
  v_event text := left(trim(coalesce(p_event, '')), 80);
  v_level text := lower(trim(coalesce(p_level, 'error')));
begin
  if v_source = '' or v_event = '' then
    return;
  end if;

  if v_level not in ('error', 'warn', 'info') then
    v_level := 'error';
  end if;

  if p_context is not null and octet_length(p_context::text) > 8192 then
    p_context := jsonb_build_object('truncated', true);
  end if;

  insert into public.app_logs (user_id, source, level, event, context)
  values (auth.uid(), v_source, v_level, v_event, coalesce(p_context, '{}'::jsonb));
end;
$$;

-- -------------------------------------------------------------------------
-- SECTION: Row Level Security
-- -------------------------------------------------------------------------

alter table public.share_payloads enable row level security;
alter table public.share_links enable row level security;
alter table public.app_logs enable row level security;

drop policy if exists share_links_owner_select on public.share_links;
create policy share_links_owner_select
  on public.share_links
  for select
  to authenticated
  using (owner_id = auth.uid());

drop policy if exists app_logs_self_select on public.app_logs;
create policy app_logs_self_select
  on public.app_logs
  for select
  to authenticated
  using (user_id = auth.uid());

-- share_payloads: kein direkter Zugriff. Lesen/Schreiben läuft
-- ausschließlich über die SECURITY DEFINER-RPCs.
-- Schreibzugriffe auf share_links/app_logs laufen ebenfalls über RPCs,
-- damit Owner-, Größen- und Rate-Limit-Prüfungen nicht umgangen werden.

-- -------------------------------------------------------------------------
-- SECTION: Rechte
-- -------------------------------------------------------------------------

revoke all on function public.generate_share_slug(int)
  from public, anon, authenticated;
revoke all on function public.store_share_payload(jsonb)
  from public, anon, authenticated;

revoke all on function public.create_share_link(text, jsonb, text, text, int)
  from public, anon, authenticated;
grant execute on function public.create_share_link(text, jsonb, text, text, int)
  to authenticated;

revoke all on function public.create_guest_share_link(text, jsonb, text, text, int)
  from public, anon, authenticated;
grant execute on function public.create_guest_share_link(text, jsonb, text, text, int)
  to anon, authenticated;

revoke all on function public.get_shared_link(text)
  from public, anon, authenticated;
grant execute on function public.get_shared_link(text)
  to anon, authenticated;

revoke all on function public.track_share_import(text)
  from public, anon, authenticated;
grant execute on function public.track_share_import(text)
  to anon, authenticated;

revoke all on function public.revoke_share_link(text, text)
  from public, anon, authenticated;
grant execute on function public.revoke_share_link(text, text)
  to anon, authenticated;

revoke all on function public.delete_share_link(text)
  from public, anon, authenticated;
grant execute on function public.delete_share_link(text)
  to authenticated;

revoke all on function public.list_my_share_links()
  from public, anon, authenticated;
grant execute on function public.list_my_share_links()
  to authenticated;

revoke all on function public.cleanup_expired_share_links()
  from public, anon, authenticated;
grant execute on function public.cleanup_expired_share_links()
  to service_role;

revoke all on function public.log_app_event(text, text, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.log_app_event(text, text, text, jsonb)
  to anon, authenticated;

notify pgrst, 'reload schema';
