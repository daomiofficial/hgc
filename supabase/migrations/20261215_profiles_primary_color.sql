/**
 * -------------------------------------------------------------------------
 * HGC Profiles — Öffentliche Primärfarbe (15.12.2026)
 *
 * Beschreibung:
 * Jeder Nutzer kann seine App-Primärfarbe als öffentliche Profilfarbe
 * veröffentlichen. Freunde und Challenge-Teilnehmer sehen sie in den
 * User-Bars (`primaryColor` in `friend_overview` und `challenge_overview`);
 * fehlt sie, vergibt der Client eine unterscheidbare Fallback-Farbe.
 *
 * Regeln:
 * - `primary_color` ist nullable (NULL = keine Farbe definiert).
 * - Nur 6-stellige Hex-Farben (`#rrggbb`), serverseitig validiert.
 * - Schreiben ausschließlich über die RPC (auth.uid()), lesbar nur über
 *   die bestehenden Security-Definer-RPCs für Freunde/Challenge-Mitglieder.
 *
 * Voraussetzung: Migrationen 00–06 sowie 20261123_challenges_open_start.sql
 * und 20261116_chat_unread.sql (letzte `friend_overview`-Definition).
 * Idempotent.
 * -------------------------------------------------------------------------
 */

-- -------------------------------------------------------------------------
-- SECTION: Spalte
-- -------------------------------------------------------------------------

alter table public.profiles
  add column if not exists primary_color text;

do $$
begin
  alter table public.profiles
    add constraint profiles_primary_color_format
    check (
      primary_color is null
      or primary_color ~* '^#[0-9a-f]{6}$'
    );
exception
  when duplicate_object then null;
end;
$$;

-- -------------------------------------------------------------------------
-- SECTION: RPC — eigene Primärfarbe veröffentlichen
-- -------------------------------------------------------------------------

create or replace function public.publish_profile_primary_color(
  p_color text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_color text := nullif(btrim(lower(coalesce(p_color, ''))), '');
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  if v_color is not null and v_color !~ '^#[0-9a-f]{6}$' then
    raise exception 'primary_color_invalid';
  end if;

  update public.profiles
  set primary_color = v_color,
      updated_at = now()
  where id = auth.uid();
end;
$$;

-- -------------------------------------------------------------------------
-- SECTION: Freundesübersicht mit Avatar, Ungelesen-Zähler + Farbe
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
          'primaryColor', p.primary_color,
          'since', f.responded_at,
          'unreadCount', coalesce((
            select count(*)
            from public.chat_conversations c
            join public.chat_messages m
              on m.conversation_id = c.id
            where c.user_a = least(auth.uid(), p.id)
              and c.user_b = greatest(auth.uid(), p.id)
              and m.sender_id <> auth.uid()
              and m.created_at >= now() - interval '30 days'
              and m.created_at > coalesce(
                case
                  when c.user_a = auth.uid()
                  then c.user_a_last_read_at
                  else c.user_b_last_read_at
                end,
                '-infinity'::timestamptz
              )
          ), 0)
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
          'primaryColor', p.primary_color,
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
          'primaryColor', p.primary_color,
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
-- SECTION: Challenge-Übersicht — Teilnehmer mit öffentlicher Farbe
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
                'primaryColor', p.primary_color,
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

-- -------------------------------------------------------------------------
-- SECTION: Rechte
-- -------------------------------------------------------------------------

revoke all on function public.publish_profile_primary_color(text)
  from public, anon, authenticated;

grant execute on function public.publish_profile_primary_color(text)
  to authenticated;

grant execute on function public.friend_overview() to authenticated;
grant execute on function public.challenge_overview() to authenticated;

notify pgrst, 'reload schema';
