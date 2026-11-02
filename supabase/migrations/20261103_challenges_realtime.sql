/**
 * -------------------------------------------------------------------------
 * 03 — Challenges Realtime
 *
 * Beschreibung:
 * Schaltet die Challenge-Tabellen für Supabase Realtime frei. Der Client
 * abonniert postgres_changes und lädt bei einem Signal die Übersicht neu.
 *
 * Wichtig:
 * - `replica identity full` ist nötig, damit bei UPDATE/DELETE die alten
 *   Zeilendaten für die RLS-Prüfung verfügbar sind.
 * - Realtime respektiert die bestehenden RLS-Policies. Es werden nur
 *   Änderungen an Challenges gemeldet, die der jeweilige User sehen darf.
 * - Die Migration ist idempotent.
 *
 * Ausführen:
 * Supabase Dashboard -> SQL Editor -> dieses Skript ausführen.
 * -------------------------------------------------------------------------
 */

alter table public.challenges replica identity full;
alter table public.challenge_participants replica identity full;
alter table public.challenge_entries replica identity full;

-- Publication notfalls anlegen (auf Supabase normalerweise vorhanden).
do $$
begin
  if not exists (
    select 1
    from pg_publication
    where pubname = 'supabase_realtime'
  ) then
    create publication supabase_realtime;
  end if;
end;
$$;

-- Tabellen idempotent zur Publication hinzufügen.
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'challenges'
  ) then
    alter publication supabase_realtime add table public.challenges;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'challenge_participants'
  ) then
    alter publication supabase_realtime add table public.challenge_participants;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'challenge_entries'
  ) then
    alter publication supabase_realtime add table public.challenge_entries;
  end if;
end;
$$;

notify pgrst, 'reload schema';
