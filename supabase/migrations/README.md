# HGC — Supabase Migrations

> Security-Strategie, RLS-Prüfpunkte und offene Risiken: [`../SECURITY.md`](../SECURITY.md).

Diese Dateien sind die **versionierte Schema-Historie** für Supabase/Postgres.
Sie enthalten keine Secrets und werden im Supabase SQL-Editor in Reihenfolge
ausgeführt. Sie sind idempotent geschrieben (`if not exists`,
`create or replace`, `drop policy if exists`), damit ein erneutes Ausführen
nicht schadet.

> Hinweis: Die beiden ursprünglichen Migrationsdateien wurden wiederhergestellt.
> `20261102_profiles.sql` ist die Baseline aus dem initialen manuellen SQL.
> Die Dateien spiegeln den angewendeten Stand; beim automatisch erzeugten
> Anzeigenamen ist die 40-Zeichen-Grenze enthalten.

## Reihenfolge

Die Reihenfolge steht hier – **nicht** nach alphabetischer Sortierung gehen
(`challenges` sortiert vor `friends`).

| # | Datei | Inhalt | Status |
|---|---|---|---|
| 00 | `20261102_profiles.sql` | `profiles`, Backfill, Signup-Trigger | ✅ 02.11.2026 |
| 01 | `20261102_friends_phase1.sql` | `friendships`, RLS, Freundes-RPCs | ✅ 02.11.2026 |
| 02 | `20261102_challenges_phase2.sql` | `challenges`, Teilnehmer, Einträge, RLS, Challenge-RPCs | ✅ 02.11.2026 |
| 03 | `20261103_challenges_realtime.sql` | Realtime-Publication + `replica identity full` | ⏳ ausführen |
| 04 | `20261104_challenge_types.sql` | Typen: quantity/best/checkin, Modus/Regel/Metrik, Check-in period_key | ⏳ ausführen |
| 05 | `20261115_challenges_multiplayer.sql` | Multiplayer (1–7 Freunde, max. 8 Teilnehmer), Alle-Antworten-Start, Owner-only Finish bei >2 | ⏳ nach 04 ausführen |
| 06 | `20261117_share_links.sql` | Share-Links + Payload-Dedupe, Gast-Links (30 Tage), RPCs/RLS, `app_logs` | ⏳ ausführen |

## Regeln

- **Nie eine bereits angewendete Migration editieren.** Änderungen kommen als
  neue Datei mit neuerem Datum/Nummer (`20261103_...sql`) dazu.
- Neue Migrationen zuerst lokal/auf einer Testdatenbank prüfen, dann im
  Supabase-Editor ausführen.
- Jede Migration endet mit `notify pgrst, 'reload schema';`, damit PostgREST
  neue Tabellen/Funktionen sofort sieht.
- `auth.uid()` und `auth.users` sind Supabase-spezifisch. Bei einem späteren
  eigenen Backend werden sie durch den eigenen Auth-Kontext ersetzt; die
  Tabellen und die meiste SQL-Logik bleiben portables Postgres.
- Vor größeren Umbauten einen Schema-Snapshot ziehen:
  `pg_dump --schema-only` (oder Supabase CLI `supabase db dump`).

## Frische Datenbank

In dieser Reihenfolge ausführen:

1. `20261102_profiles.sql`
2. `20261102_friends_phase1.sql`
3. `20261102_challenges_phase2.sql`
4. `20261103_challenges_realtime.sql`
5. `20261104_challenge_types.sql`
6. `20261115_challenges_multiplayer.sql`
7. `20261117_share_links.sql`

Danach sind Auth-Trigger, Profile, Freundschaften, Challenges, Realtime und
Share-Links vollständig.
