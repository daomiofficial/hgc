/**
 * -------------------------------------------------------------------------
 * HGC Chat — Ungelesen-Markierung
 *
 * Beschreibung:
 * Pro Nutzer und Konversation wird ein Lesestand gespeichert. Die
 * Freundesübersicht liefert zusätzlich `unreadCount`, damit das
 * Chat-Icon im Freunde-Panel einen Badge zeigen kann.
 *
 * Bestehende Konversationen werden beim Einspielen als gelesen markiert;
 * danach zählen nur neue Nachrichten als ungelesen.
 *
 * Voraussetzung:
 * 20261113_chat.sql
 * 20261113_profiles_avatar.sql
 *
 * Ausführen:
 * Supabase Dashboard -> SQL Editor -> dieses Skript ausführen.
 * Es ist idempotent gehalten.
 * -------------------------------------------------------------------------
 */

-- -------------------------------------------------------------------------
-- SECTION: Lesestand
-- -------------------------------------------------------------------------

alter table public.chat_conversations
  add column if not exists user_a_last_read_at timestamptz,
  add column if not exists user_b_last_read_at timestamptz;

-- Bestehender Verlauf gilt als gelesen; nur neue Nachrichten zählen.
update public.chat_conversations
set user_a_last_read_at = coalesce(user_a_last_read_at, now()),
    user_b_last_read_at = coalesce(user_b_last_read_at, now());

/**
 * Lesestand der eigenen Seite setzen. Der Marker läuft nur vorwärts und
 * nie in die Zukunft.
 */
create or replace function public.mark_chat_read(
  p_conversation_id uuid,
  p_read_at timestamptz default now()
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_read_at timestamptz := least(coalesce(p_read_at, now()), now());
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  update public.chat_conversations c
  set user_a_last_read_at = case
        when c.user_a = auth.uid()
        then greatest(
          coalesce(c.user_a_last_read_at, '-infinity'::timestamptz),
          v_read_at
        )
        else c.user_a_last_read_at
      end,
      user_b_last_read_at = case
        when c.user_b = auth.uid()
        then greatest(
          coalesce(c.user_b_last_read_at, '-infinity'::timestamptz),
          v_read_at
        )
        else c.user_b_last_read_at
      end
  where c.id = p_conversation_id
    and (
      c.user_a = auth.uid()
      or c.user_b = auth.uid()
    );

  if not found then
    raise exception 'not_participant';
  end if;
end;
$$;

-- -------------------------------------------------------------------------
-- SECTION: Freundesübersicht mit Avatar + Ungelesen-Zähler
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

revoke all on function public.mark_chat_read(uuid, timestamptz)
  from public, anon, authenticated;

grant execute on function public.mark_chat_read(uuid, timestamptz)
  to authenticated;

grant execute on function public.friend_overview() to authenticated;

notify pgrst, 'reload schema';
