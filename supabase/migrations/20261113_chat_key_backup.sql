/**
 * -------------------------------------------------------------------------
 * HGC Chat — Passphrase-Backup (Multi-Device, Variante A)
 *
 * Beschreibung:
 * Der private Chat-Schlüssel wird auf dem Gerät mit einer Nutzer-
 * Passphrase verschlüsselt (PBKDF2-SHA-256 + AES-GCM) und als Backup
 * am eigenen `chat_keys`-Datensatz gespeichert. Ein neues Gerät lädt
 * das Backup und entsperrt es einmalig.
 *
 * Der Server sieht nur Ciphertext, Salt, IV und Iterationen – nie die
 * Passphrase und nie den privaten Schlüssel im Klartext.
 *
 * Voraussetzung:
 * 20261113_chat.sql
 *
 * Ausführen:
 * Supabase Dashboard -> SQL Editor -> dieses Skript ausführen.
 * Es ist idempotent gehalten.
 * -------------------------------------------------------------------------
 */

-- -------------------------------------------------------------------------
-- SECTION: Spalten
-- -------------------------------------------------------------------------

alter table public.chat_keys
  add column if not exists wrapped_private_key text,
  add column if not exists wrap_salt text,
  add column if not exists wrap_iv text,
  add column if not exists wrap_iterations integer,
  add column if not exists wrap_alg text,
  add column if not exists backup_public_key text;

-- -------------------------------------------------------------------------
-- SECTION: RPCs
-- -------------------------------------------------------------------------

/**
 * Verschlüsseltes Backup des eigenen privaten Schlüssels speichern.
 * Setzt voraus, dass der öffentliche Schlüssel bereits veröffentlicht
 * wurde (publish_chat_key).
 */
create or replace function public.publish_chat_key_backup(
  p_wrapped_private_key text,
  p_wrap_salt text,
  p_wrap_iv text,
  p_wrap_iterations integer,
  p_public_key text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_wrapped text := btrim(coalesce(p_wrapped_private_key, ''));
  v_salt text := btrim(coalesce(p_wrap_salt, ''));
  v_iv text := btrim(coalesce(p_wrap_iv, ''));
  v_public text := btrim(coalesce(p_public_key, ''));
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  if char_length(v_wrapped) < 40 or char_length(v_wrapped) > 12000 then
    raise exception 'backup_invalid';
  end if;

  if char_length(v_salt) < 8 or char_length(v_salt) > 200 then
    raise exception 'backup_invalid';
  end if;

  if char_length(v_iv) < 8 or char_length(v_iv) > 200 then
    raise exception 'backup_invalid';
  end if;

  if p_wrap_iterations < 100000 or p_wrap_iterations > 1000000 then
    raise exception 'backup_invalid';
  end if;

  if char_length(v_public) < 20 or char_length(v_public) > 5000 then
    raise exception 'backup_invalid';
  end if;

  update public.chat_keys
  set wrapped_private_key = v_wrapped,
      wrap_salt = v_salt,
      wrap_iv = v_iv,
      wrap_iterations = p_wrap_iterations,
      wrap_alg = 'PBKDF2-SHA256-AES-GCM',
      backup_public_key = v_public,
      updated_at = now()
  where user_id = auth.uid();

  if not found then
    raise exception 'chat_key_missing';
  end if;
end;
$$;

/**
 * Eigenes Backup lesen. null, wenn noch keines existiert.
 */
create or replace function public.get_my_chat_key_backup()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'publicKey', public_key,
    'backupPublicKey', backup_public_key,
    'wrappedPrivateKey', wrapped_private_key,
    'wrapSalt', wrap_salt,
    'wrapIv', wrap_iv,
    'wrapIterations', wrap_iterations,
    'wrapAlg', wrap_alg
  )
  from public.chat_keys
  where user_id = auth.uid()
    and wrapped_private_key is not null;
$$;

-- -------------------------------------------------------------------------
-- SECTION: Rechte
-- -------------------------------------------------------------------------

revoke all on function public.publish_chat_key_backup(
  text, text, text, integer, text
) from public, anon, authenticated;

grant execute on function public.publish_chat_key_backup(
  text, text, text, integer, text
) to authenticated;

revoke all on function public.get_my_chat_key_backup()
  from public, anon, authenticated;

grant execute on function public.get_my_chat_key_backup()
  to authenticated;

notify pgrst, 'reload schema';
