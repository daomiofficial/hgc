/**
 * -------------------------------------------------------------------------
 * HGC Chat — Live-Demo (E2EE, Text only)
 *
 * Beschreibung:
 * 1:1-Chat zwischen Freunden. Nachrichten werden clientseitig
 * Ende-zu-Ende verschlüsselt; die Datenbank sieht nur Ciphertext + IV.
 *
 * Voraussetzungen:
 * - 20261102_profiles.sql
 * - 20261102_friends_phase1.sql (are_friends, friendships)
 *
 * Demo-Grenzen:
 * - ein Schlüsselpaar pro Browser/Gerät und Nutzer
 * - kein Signal-Protokoll, keine Forward Secrecy
 * - Retention: 30 Tage (zusätzlich in get_chat_messages gefiltert)
 *
 * Ausführen:
 * Supabase Dashboard -> SQL Editor -> dieses Skript ausführen.
 * -------------------------------------------------------------------------
 */

-- -------------------------------------------------------------------------
-- SECTION: Tabellen
-- -------------------------------------------------------------------------

create table if not exists public.chat_keys (
  user_id uuid primary key references auth.users(id) on delete cascade,
  public_key text not null,
  updated_at timestamptz not null default now(),
  check (char_length(public_key) between 20 and 5000)
);

create table if not exists public.chat_conversations (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references auth.users(id) on delete cascade,
  user_b uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  last_message_at timestamptz,
  check (user_a <> user_b)
);

create unique index if not exists chat_conversations_pair_uniq
  on public.chat_conversations (user_a, user_b);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.chat_conversations(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  client_id uuid not null,
  ciphertext text not null,
  iv text not null,
  alg text not null default 'ECDH-P256-AES-GCM',
  created_at timestamptz not null default now(),
  unique (sender_id, client_id)
);

create index if not exists chat_messages_conversation_created_idx
  on public.chat_messages (conversation_id, created_at desc);

create index if not exists chat_messages_created_idx
  on public.chat_messages (created_at);

create index if not exists chat_messages_sender_created_idx
  on public.chat_messages (sender_id, created_at desc);

alter table public.chat_keys enable row level security;
alter table public.chat_conversations enable row level security;
alter table public.chat_messages enable row level security;

-- Tabellenzugriff läuft über RPCs; nur chat_messages braucht SELECT
-- zusätzlich für Supabase Realtime.
revoke all on table public.chat_keys from anon, authenticated;
revoke all on table public.chat_conversations from anon, authenticated;
revoke all on table public.chat_messages from anon, authenticated;
grant select on table public.chat_messages to authenticated;

-- -------------------------------------------------------------------------
-- SECTION: Helfer
-- -------------------------------------------------------------------------

create or replace function public.is_chat_participant(
  p_conversation_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.chat_conversations c
    where c.id = p_conversation_id
      and (c.user_a = auth.uid() or c.user_b = auth.uid())
  );
$$;

drop policy if exists "participants read chat messages" on public.chat_messages;
create policy "participants read chat messages"
  on public.chat_messages
  for select
  to authenticated
  using (public.is_chat_participant(conversation_id));

-- -------------------------------------------------------------------------
-- SECTION: Schlüssel
-- -------------------------------------------------------------------------

/**
 * Eigenen öffentlichen Chat-Schlüssel veröffentlichen/aktualisieren.
 */
create or replace function public.publish_chat_key(
  p_public_key text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_key text := btrim(coalesce(p_public_key, ''));
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  if char_length(v_key) < 20 or char_length(v_key) > 5000 then
    raise exception 'public_key_invalid';
  end if;

  insert into public.chat_keys (user_id, public_key, updated_at)
  values (auth.uid(), v_key, now())
  on conflict (user_id) do update
    set public_key = excluded.public_key,
        updated_at = now();
end;
$$;

/**
 * Öffentlichen Schlüssel eines Freundes lesen.
 */
create or replace function public.get_friend_chat_key(
  p_friend_id uuid
)
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  if not public.are_friends(auth.uid(), p_friend_id) then
    raise exception 'not_friends';
  end if;

  return (
    select public_key
    from public.chat_keys
    where user_id = p_friend_id
  );
end;
$$;

-- -------------------------------------------------------------------------
-- SECTION: Konversation
-- -------------------------------------------------------------------------

/**
 * Liefert die 1:1-Konversation mit einem Freund und legt sie bei Bedarf an.
 */
create or replace function public.get_or_create_chat_conversation(
  p_friend_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_a uuid;
  v_b uuid;
  v_conversation public.chat_conversations;
begin
  if v_me is null then
    raise exception 'not authenticated';
  end if;

  if p_friend_id is null or p_friend_id = v_me then
    raise exception 'invalid_friend';
  end if;

  if not public.are_friends(v_me, p_friend_id) then
    raise exception 'not_friends';
  end if;

  v_a := least(v_me, p_friend_id);
  v_b := greatest(v_me, p_friend_id);

  select *
  into v_conversation
  from public.chat_conversations
  where user_a = v_a and user_b = v_b;

  if v_conversation.id is null then
    insert into public.chat_conversations (user_a, user_b)
    values (v_a, v_b)
    on conflict (user_a, user_b) do nothing
    returning * into v_conversation;

    if v_conversation.id is null then
      select *
      into v_conversation
      from public.chat_conversations
      where user_a = v_a and user_b = v_b;
    end if;
  end if;

  return to_jsonb(v_conversation);
end;
$$;

-- -------------------------------------------------------------------------
-- SECTION: Nachrichten
-- -------------------------------------------------------------------------

/**
 * Nachrichten einer Konversation, neueste zuerst.
 * p_before = Cursor für ältere Nachrichten.
 */
create or replace function public.get_chat_messages(
  p_conversation_id uuid,
  p_before timestamptz default null,
  p_limit int default 20
)
returns setof public.chat_messages
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  if not public.is_chat_participant(p_conversation_id) then
    raise exception 'not_participant';
  end if;

  return query
    select *
    from public.chat_messages m
    where m.conversation_id = p_conversation_id
      and m.created_at >= now() - interval '30 days'
      and (p_before is null or m.created_at < p_before)
    order by m.created_at desc
    limit least(greatest(coalesce(p_limit, 20), 1), 50);
end;
$$;

/**
 * Verschlüsselte Nachricht senden. Validierung + Rate Limit serverseitig.
 */
create or replace function public.send_chat_message(
  p_conversation_id uuid,
  p_client_id uuid,
  p_ciphertext text,
  p_iv text,
  p_alg text default 'ECDH-P256-AES-GCM'
)
returns public.chat_messages
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_message public.chat_messages;
  v_recent_count int;
begin
  if v_me is null then
    raise exception 'not authenticated';
  end if;

  if not public.is_chat_participant(p_conversation_id) then
    raise exception 'not_participant';
  end if;

  if p_client_id is null then
    raise exception 'client_id_missing';
  end if;

  if char_length(coalesce(p_ciphertext, '')) < 1
     or char_length(p_ciphertext) > 12000 then
    raise exception 'ciphertext_invalid';
  end if;

  if char_length(coalesce(p_iv, '')) < 1
     or char_length(p_iv) > 200 then
    raise exception 'iv_invalid';
  end if;

  if p_alg <> 'ECDH-P256-AES-GCM' then
    raise exception 'algorithm_invalid';
  end if;

  select count(*)
  into v_recent_count
  from public.chat_messages
  where sender_id = v_me
    and created_at > now() - interval '1 minute';

  if v_recent_count >= 30 then
    raise exception 'rate_limit';
  end if;

  insert into public.chat_messages (
    conversation_id,
    sender_id,
    client_id,
    ciphertext,
    iv,
    alg
  )
  values (
    p_conversation_id,
    v_me,
    p_client_id,
    p_ciphertext,
    p_iv,
    p_alg
  )
  on conflict (sender_id, client_id) do nothing
  returning * into v_message;

  if v_message.id is null then
    select *
    into v_message
    from public.chat_messages
    where sender_id = v_me and client_id = p_client_id
    limit 1;
  end if;

  if v_message.id is null then
    raise exception 'message_not_saved';
  end if;

  update public.chat_conversations
  set last_message_at = greatest(
    coalesce(last_message_at, to_timestamp(0)),
    v_message.created_at
  )
  where id = p_conversation_id;

  return v_message;
end;
$$;

/**
 * 30-Tage-Retention. Für automatisches Löschen per pg_cron planen:
 *
 *   select cron.schedule(
 *     'hgc-chat-retention',
 *     '15 3 * * *',
 *     'select public.cleanup_chat_messages();'
 *   );
 */
create or replace function public.cleanup_chat_messages()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_deleted integer;
begin
  delete from public.chat_messages
  where created_at < now() - interval '30 days';

  get diagnostics v_deleted = row_count;

  return v_deleted;
end;
$$;

-- -------------------------------------------------------------------------
-- SECTION: Rechte
-- -------------------------------------------------------------------------

grant execute on function public.is_chat_participant(uuid) to authenticated;
grant execute on function public.publish_chat_key(text) to authenticated;
grant execute on function public.get_friend_chat_key(uuid) to authenticated;
grant execute on function public.get_or_create_chat_conversation(uuid) to authenticated;
grant execute on function public.get_chat_messages(uuid, timestamptz, int) to authenticated;
grant execute on function public.send_chat_message(uuid, uuid, text, text, text) to authenticated;

-- Automatische Retention, falls pg_cron verfügbar ist. Andernfalls kann
-- der Job später manuell im Supabase-Dashboard angelegt werden.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    begin
      perform cron.unschedule('hgc-chat-retention');
    exception
      when others then null;
    end;

    perform cron.schedule(
      'hgc-chat-retention',
      '15 3 * * *',
      'select public.cleanup_chat_messages();'
    );
  end if;
end;
$$;

-- -------------------------------------------------------------------------
-- SECTION: Realtime
-- -------------------------------------------------------------------------

do $$
begin
  if exists (
    select 1
    from pg_publication p
    where p.pubname = 'supabase_realtime'
  ) and not exists (
    select 1
    from pg_publication_tables t
    where t.pubname = 'supabase_realtime'
      and t.schemaname = 'public'
      and t.tablename = 'chat_messages'
  ) then
    execute 'alter publication supabase_realtime add table public.chat_messages';
  end if;
end;
$$;

notify pgrst, 'reload schema';
