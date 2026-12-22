# HGC — Security Strategy & Review

> **Zweck:** Zentrale, regelmäßig geprüfte Quelle für Security-Strategie,
> Auth, Accounts, RLS, Sync, Chat-Verschlüsselung, Share-Links, Backups und
> lokale Dateiberechtigungen.
>
> **Verhältnis zu anderen Docs:** `AI-README.md` §16 ist die Kurzfassung und
> verlinkt hierher; **Sicherheits-Design-Choices** (per Prompt, mit Datum) werden hier
> gepflegt. Bei Widersprüchen gilt der **Code**; danach diese Datei und die Kurzfassung
> korrigieren. Das Share-Konzept steht ausführlich in
> `frontend/src/services/share/README - Share.md`, die SQL-Reihenfolge in `supabase/migrations/README.md`.

**Stand:** 17.11.2026  
**Nächste Vollprüfung:** vor dem nächsten öffentlichen Release / spätestens 17.12.2026  
**Prüfrhythmus:** nach jeder Änderung an Auth, RLS, Sync, Chat, Share, Backup
oder Offline-Dateien; zusätzlich monatlich als Gegencheck.

---

## 0. Security & Privacy als Produktfeature

Security und Privatsphäre sind bei HGC nicht nur Pflicht, sondern ein
**belegbares Feature und Marketingargument** für die dezentrale App.

- Jede umgesetzte Maßnahme kann als Vertrauenssignal kommuniziert werden:
  lokal-first, offline-fähig, keine versteckten Analytics, keine Werbe-Cookies,
  RLS, E2EE-Chat, Account-Guard, verschlüsselte Chat-Keys, Offline-Hub.
- **Nur verifizierte Aussagen** verwenden. Keine „100 % sicher“-Versprechen,
  keine Claims vor Umsetzung und Test.
- Formulierungen für Landingpage, Feature-Liste und Datenschutzseite hier
  gegenprüfen; Marketing darf die technische Realität nicht überholen.
- Neue Security-Features direkt hier und im Review-Log dokumentieren, damit
  Produktkommunikation und Code zusammenbleiben.

---

## 1. Pflege-Regeln

- Keine Secrets, Tokens, Passphrasen, E-Mails, Chat-Inhalte oder personenbezogenen
  Daten in diese Datei schreiben.
- Jede Aussage bekommt einen Status: **implementiert**, **teilweise**,
  **offen**, **nur Konzept**, **nicht angewendet**.
- Bei Security-Änderungen: Code, Migrationen und diese Datei gemeinsam
  aktualisieren.
- Regelmäßig gegenprüfen:
  1. Supabase Dashboard (Auth, RLS, Policies, Functions, Realtime).
  2. `supabase/migrations/README.md` (angewendet vs. offen).
  3. Client-Code (`services/`, `stores/`).
  4. Diese Datei (Risiken, Entscheidungen, offene Punkte).
- **Größenbudget:** Ziel **450 Zeilen**, harte Grenze **500**. Bei Überschreitung
  zuerst erledigte Risiken, Redundanz und Details in verlinkte Dokumente
  verdichten; Review-Log und offene Risiken bleiben.

---

## 2. Scope & Threat Model

### Assets

- Lokale Nutzerdaten (Skilltrees, Workouts, Ernährung, Musik, Quellen, Profil …).
- Vollbackups (Klartext-JSON).
- Cloud-Sync-Payloads in `hgc_sync_docs`.
- Account-Identität, Session, Profil, Freundescode.
- Sozialdaten: Freundschaften, Challenges, Einträge.
- Chat: Ciphertext, Chat-Keys, Key-Backup.
- Share-Links: Snapshots, Gast-Manage-Tokens, Zugriffszähler.
- Lokale Dateiberechtigungen (File System Access Handles).

### Trust Boundaries

- Browser/Gerät → Supabase (JWT, RLS).
- Öffentliches Internet → Share-RPC/OG-Endpoint.
- Browser → YouTube/Thumbnails (Drittanbieter).
- Cloudflare Pages → statische App.
- Server-RPCs (`security definer`) → Tabellen.

### Angreifer / Risiken

- Andere Nutzer (fremde Daten, Challenge-/Chat-Zugriff).
- Anonyme Internetnutzer und Bots (Share-/Gast-Endpunkte).
- XSS im Frontend (kann Session, Chat-Key, lokale Daten lesen).
- Gestohlenes Gerät/Browserprofil (kein Encryption-at-rest).
- Kompromittierte Dependencies oder Drittanbieter-Skripte.

### Bewusst nicht abgedeckt

- Schutz bei vollständig kompromittiertem Gerät/Browser.
- Verschlüsselung der lokalen Daten at rest.
- Signal-Grade-Chat (keine Forward Secrecy, kein Double Ratchet).

---

## 3. Datenklassifikation & Speicherorte

| Daten | Ort | Schutz | Status |
|---|---|---|---|
| Nutzerdaten | `localStorage` (Envelope); große Stores (ab 250k Zeichen/Quota) in IndexedDB `hgc-local-storage` | Klartext, Gerätezugriff = Datenzugriff | implementiert, akzeptiert |
| Offline-Handles | IndexedDB `hgc` / `fileSystem` | Browser-Permission pro Ordner | implementiert |
| Vollbackup | Datei (Download) | Klartext-JSON, Nutzer muss sie schützen | implementiert |
| Sync-Payload | `public.hgc_sync_docs.payload` | RLS pro User; Journal, Storyline & Fokus-Tripel E2EE via `dataVault` (Rest Klartext) | umgesetzt (3 Stores), übrige erwartet |
| Chat-Nachricht | `public.chat_messages.ciphertext` | E2EE, Server sieht Ciphertext | implementiert |
| Chat-Key | `public.chat_keys` + lokale IndexedDB | Public Key + wrapped private Key | implementiert |
| Share-Snapshot | `public.share_payloads` | Klartext, Sanitize, unlisted | Client implementiert, Migration offen |
| Auth-Session | Browser (Supabase) | JWT, RLS | implementiert |
| Logs | `public.app_logs` | keine Secrets, Retention | Client implementiert, Migration offen |

**Wichtig:** Backups sind **nicht Ende-zu-Ende-verschlüsselt**; beim Sync ist
aktuell nur das Journal E2EE (Daten-Tresor), alle anderen Stores bleibt der
Server im Klartext lesbar.

---

## 4. Auth & Accounts

### Aktuell

- **E-Mail + Passwort** über Supabase; Auto-SignUp beim ersten Login.
- **„Confirm email" ist aus** (laut AI-README; im Dashboard verifizieren).
- Session liegt im Browser; `assertAuthenticated()` prüft per `getUser()`.
- Auth-Cache: 30 s, nur im RAM, wird bei Auth-Events geleert; **RLS bleibt Autorität**.
- Kein Anonymous-/Gast-Auth-Flow im aktuellen Stand.
- Kein Passwort-Reset, keine E-Mail-Verifikation, keine MFA, keine
  Account-Löschung im UI (offen).
- Profil: `profiles` mit `display_name`, `friend_code`, Avatar, Primärfarbe (`primary_color`, nullable, #rrggbb).
- Freundescode: 10 Hex, wirkt als Bearer-Token für Anfragen, regenerierbar.
- Account-Guard für Sync: `lastSyncedAccountId` verhindert Cross-Account-Merges.

**Risikobild:** Supabase Auth selbst (Passwort-Hashing, JWT, RLS) ist solide.
Die praktischen Risiken liegen in Konfiguration und Flows: stilles Auto-SignUp,
fehlende E-Mail-Verifikation, kein Passwort-Reset, fehlende Rate-Limits und
Session in `localStorage` bei gleichzeitig fehlender CSP/XSS-Härtung. Das
größte Konto-Übernahme-Risiko ist damit **XSS + Session/Key-Diebstahl**, nicht
das Passwort-Handling von Supabase.

### Offene Entscheidungen

- E-Mail-Verifikation und Passwort-Reset einführen?
- Auto-SignUp bei fehlgeschlagenem Login beibehalten oder explizite
  „Anmelden“/„Konto anlegen“-Wege?
- Session-Storage: `localStorage` (SPA) vs. httpOnly-Cookie (Backend/SSR)?
- MFA für sensible Konten?
- Konto-Löschung + Datenexport (Privacy/GDPR)?
- Anonymous Auth nur für Invite-Flows (siehe §12)?
- Rate-Limits/CAPTCHA für Login/SignUp/Freundescode?

---

## 5. Server- & RLS-Modell

Grundregeln:

- Client nutzt **nur** den Supabase-Publishable/Anon-Key. Der Key ist bewusst
  öffentlich; Schutz kommt ausschließlich aus **RLS**.
- **Kein Service-Role-Key im Frontend.** Service-Role nur serverseitig
  (z. B. Cleanup/Logs).
- Schreibpfade laufen über `security definer`-RPCs mit `auth.uid()`.
- Keine User-IDs vom Client als Sicherheitsgrenze. **Admin:** `admin_users` (Rolle) + gemeinsames bcrypt-Passwort (`admin_auth`, nur per RPC lesbar), `is_admin()`/`verify_admin_password()`; RLS bleibt Autorität, Passwort nur UI-Hürde.
- Direkte Tabellen-Grants sind minimiert (`revoke all`, dann gezielte Grants).

### Wichtige Tabellen / Policies

| Bereich | Modell | Status |
|---|---|---|
| `profiles` | Select nur eigene Zeile; Schreiben über RPCs | implementiert |
| `friendships` | Nur Beteiligte; Schreiben über RPCs | implementiert |
| `challenges` / `challenge_participants` / `challenge_entries` | Nur Teilnehmer; Schreiben über RPCs | implementiert |
| `chat_keys` / `chat_conversations` | Kein direkter Tabellenzugriff; RPCs | implementiert |
| `chat_messages` | Select nur Teilnehmer (Realtime); Insert über RPC | implementiert |
| `share_payloads` / `share_links` | Öffentlich nur über `get_shared_link`; Owner-Select | Client implementiert, Migration offen |
| `app_logs` | Eigenes Select; Insert über RPC | Client implementiert, Migration offen |
| `hgc_sync_docs` | Erwartet: `user_id = auth.uid()` | **nicht versioniert/verifiziert** |

> **Drift-Risiko:** `hgc_sync_docs` und `hgc_sync_push` stehen nicht in
> `supabase/migrations/`. Sie wurden vermutlich manuell im Dashboard angelegt.
> Das muss als Migration nachgezogen und gegen das Dashboard geprüft werden.

---

## 6. Sync-Sicherheit

- 21 Stores werden synchronisiert (inkl. `hgc-file-links`: nur portable Asset-Referenzen, keine Dateien/Handles); **Journal, Storyline-Verlauf & Fokus-Tripel-Vorlagen** verschlüsselt
  (`services/crypto/dataVault.js`: PBKDF2-Master aus dem Login-Passwort,
  HKDF pro Store, AES-GCM; Server sieht Ciphertext, kein Schlüssel auf dem
  Server). Übrige Payloads sind **Klartext-JSON** (u. a. Charakter-Profil,
  Questlines, Schlaf-Tracker, Sprachtexte, Icon-Bibliothek).
- Server-Funktion `hgc_sync_push` hat einen Revisions-Guard
  (`p_expected_revision`); Client nutzt ihn als Preflight.
- Client-Sicherheit:
  - Pending-Merge-Journal,
  - Local-Changed-Guard,
  - Cross-Tab-Lock (Web Locks),
  - Empty-Push-Guard,
  - Account-Guard (`lastSyncedAccountId`).
- Realtime: `hgc_sync_docs` muss in `supabase_realtime` sein; RLS gilt auch
  für Realtime. Signal enthält `store_key`.
- **E2EE nur für `ENCRYPTED_SYNC_KEYS` (Journal, Storyline, Fokus-Tripel):** Master = PBKDF2(Login-Passwort, 250k), pro Store HKDF + AES-GCM; Master liegt max. 12 h im IndexedDB-Cache (`hgc-data-crypto`) und nur im Speicher. Session-Restore ohne Passwort kann nach TTL nicht entsiegeln → globaler **Re-Unlock-Dialog** fragt das Login-Passwort erneut ab (kein separater Schlüssel, kein Upload) und wiederholt den Sync; falsches Passwort scheitert erst an der AES-GCM-Authentifikation beim Pull. Supabase kann andere Payloads weiter lesen.
- Kein anonymer Sync vorgesehen.

### Zu prüfen

```sql
select schemaname, tablename
from pg_publication_tables
where pubname = 'supabase_realtime';

select store_key, revision, updated_at
from public.hgc_sync_docs
order by store_key;

select policyname, cmd, qual
from pg_policies
where schemaname = 'public' and tablename = 'hgc_sync_docs';

select pg_get_functiondef('public.hgc_sync_push'::regproc);
```

---

## 7. Social: Freunde & Challenges

- Challenge-Regeln: aktuell **nur Freunde**, Teilnehmerzahl je nach Modus,
  Einträge nur selbst, beide dürfen beenden/reopen.
- RLS: Nur Teilnehmer lesen Challenge, Teilnehmer und Einträge; Schreiben
  ausschließlich über `security definer`-RPCs. Profilfarbe (`profiles.primary_color`, nullable, #rrggbb) ist nur per RPC setzbar und wird über `friend_overview`/`challenge_overview` an Freunde/Teilnehmer geliefert; der Server validiert das Format.
- **Start ab zwei Zusagen (23.11.2026):** Gruppen-Challenges werden `active`,
  sobald zwei zugesagt haben. Offene Einladungen bleiben auch bei laufender
  Challenge beantwortbar. Ablehnen setzt `hidden_at` statt zu löschen;
  `is_challenge_member` ignoriert versteckte Zeilen, damit abgelehnte Nutzer
  weder lesen (RLS) noch schreiben – die Zeile bleibt nur für die anderen
  sichtbar (ausgegraut, kein Label). Migration
  `20261123_challenges_open_start.sql` noch ausführen.
- **Chat-Challenge (23.11.2026):** Beim Senden legt der Client die Challenge
  über `challenge_create_multi` an; der E2EE-Anhang trägt nur die UUID
  (keine Challenge-Daten). Empfänger sehen die pending-Karte per RLS und
  öffnen sie über `/challenges?challenge=<id>`; fremde oder gelöschte IDs
  liefern nur „nicht gefunden“ (kein Datenleck).
- Freundescode: 10 Hex; `send_friend_request` sucht darüber. **Kein
  erkennbares Rate-Limit** im SQL → Brute-Force/Spam-Risiko.
- Kein Guest-/Invite-Flow im aktuellen Stand; Challenge-Invites sind Konzept.
- Chat ist separat (siehe §8).

### Offen

- Rate-Limit für Freundescode/Anfragen.
- Blockieren/Melden/Moderation.
- Invite-Tokens für Nicht-Freunde (Gäste).
- Lösch-/Archivierungsregeln für alte Challenges.

---

## 8. Chat-Verschlüsselung (E2EE)

### Implementiert

- **ECDH P-256 + AES-GCM**; ein Schlüsselpaar pro Nutzer.
- Public Key in `chat_keys`; privater Key lokal in IndexedDB.
- Multi-Device: privater Key mit **PBKDF2-SHA-256 (250.000 Iterationen) +
  AES-GCM** und Nutzer-Passphrase gewrappt; Backup liegt als Ciphertext in
  `chat_keys`.
- Server sieht nur Ciphertext, IV, Salt und wrapped Key.
- RLS: Nur Chat-Teilnehmer; `chat_messages` Select-Grant für Realtime;
  direkte Tabellenzugriffe sonst entzogen.
- Retention: 30 Tage (SQL-Filter); Rate-Limit: 30 Nachrichten/Minute.
- Anhänge (Skilltree/Workout/Challenge) sind Demo-Metadaten im E2EE-Text.

### Bewusste Grenzen

- Keine Forward Secrecy, kein Signal-Protokoll.
- Passphrase vergessen → Backup nicht entschlüsselbar.
- Entsperrter Key liegt in IndexedDB; **XSS kann ihn lesen**.
- Kein Key-Verifikations-/Fingerprint-UI.
- Kein Guest-Chat; Anonymous Auth nicht implementiert.
- Nachrichten bleiben 30 Tage; Löschkonzept fehlt.

---

## 9. Share-Links

### Aktueller Stand

- Client-Flow implementiert: `shareService.js`, `shareApi.js`, `shareKinds.js`,
  `ShareDialog.vue`, `/share/:slug` (+ `/s/:slug`) und `/shares`.
- `20261117_share_links.sql` enthält Tabellen, RPCs, RLS, `app_logs` und
  Cleanup; laut `supabase/migrations/README.md` ist die Migration **noch nicht
  angewendet** (Status ⏳).
- Gast-Links liegen lokal in `hgc-share-links` (Manage-Token, Ablauf) und sind
  bewusst nicht im Sync; im Vollbackup sind sie enthalten.
- Legacy: statische Workout-JSONs unter `public/share/<id>.json`.

### Implementierte Schutzmaßnahmen

- Snapshot statt Referenz; 14-Zeichen-Base62-Slugs (rund 83 Bit).
- `unlisted` als Default; `public`/`private`/verschlüsselt später.
- Eingeloggte Shares dauerhaft; Gast-Shares 30 Tage + Manage-Token.
- 256-KB-Hartlimit clientseitig **und** per DB-Check; UI blockiert mit Meldung.
- Dedupe über Payload-Hash in `share_payloads`.
- Sanitize pro Kind im Client: keine Mastery/XP/Notizen/Point-Stats bei
  Skilltrees, keine ID-/Historienfelder bei Workouts.
- Öffentliche Vorschau nur über `get_shared_link`; kein direkter Tabellen-Select.
- Gast-Erstellung: Rate-Limit (20/Stunde/IP-Hash). Fehlt der Header, greift ein
  gemeinsamer Fallback-Bucket.
- Account-Löschung kaskadiert auf `share_links`.
- Client-Logging über `appLogger` (keine Secrets, max. 8 KB Kontext).

### Manage-Token-Hash

Der Manage-Token entsteht aus zwei UUIDv4 (64 Hex-Zeichen). Gespeichert wird
nur `encode(sha256(token), 'hex')` (Postgres-Bordmittel, unabhängig vom
pgcrypto-Schema). Der Roh-Token liegt ausschließlich lokal beim Ersteller.

### Offen

- Migration 06 anwenden und RLS/Anon-Zugriff testen.
- Täglichen Cleanup planen (pg_cron oder Supabase Scheduled Function).
- CAPTCHA/Turnstile und härtere Rate-Limits.
- Serverseitige Payload-Schema-Validierung (aktuell prüft der Server nur
  Objekt + Größe; Sanitize ist clientseitig).
- XSS-Prüfung für geteilte Rich-Text-Beschreibungen beim Import/Rendern.
- OG-Endpoint (Cloudflare Function) und Cache-/Revoke-Verhalten.
- `PUBLIC_SHARE_BASE_URL` für dauerhafte Produktionslinks.
- Öffentliche/private/verschlüsselte Shares.
- Melden/Deaktivieren von missbräuchlichen Links.
- IP-Hash: Datenschutz/Retention prüfen; `app_logs`-Retention und Admin-UI.

---

## 10. Lokale Dateien & Offline

- File System Access: Handles in IndexedDB (`videoDirectory`, `musicDirectory`, `docsDirectory`, `backupDirectory`); Berechtigungen nur nach explizitem Klick (`localFileAccessStore`), Seiten prüfen nur `queryPermission()`. **Schreiben** auf Musik/Videos nur auf ausdrückliche Aktion („In Datei schreiben“, `showOpenFilePicker` bzw. verbundenes Handle mit `ensurePermission`): `services/rating/` patcht/rewritet ID3 (POPM/TXXX), FLAC/OGG/OPUS Vorbis-Comments, MP4/MOV/M4A/M4B-Atome und WebM-Matroska-Tags mit Größen-/Timeout-Guard und Re-Read-Verifikation; native Ratings lesen nur, 0 entfernt den Tag. **Rename** bevorzugt `FileSystemHandle.move()` (Einzeldatei); Fallback ist Kopie + `removeEntry` im Musikordner und braucht `readwrite` auf den Ordner. Handles werden nicht gespeichert. **Backup-Ordner** (`backup`, readwrite): automatische lokale Vollbackups im Full-Backup-Format aller Stores mit Rotation der letzten N Dateien; automatische Läufe schreiben nur bei bereits erteilter Permission und lösen nie einen Browser-Prompt aus.
- Keine Dateiinhalte werden hochgeladen; nur Pfade/Metadaten in lokalen Stores.
- `hgc-video-library` und `hgc-music` sind **nicht im Cloud-Sync**, aber im
  Vollbackup. Lokale Pfade sind gerätespezifisch und können beim Teilen
  von Backups Folderstrukturen verraten.
- Android: `showDirectoryPicker` nicht verfügbar → Button versteckt,
  kein stiller Fallback.
- XSS kann IndexedDB-Handles und lokale Daten lesen.

---

## 10a. Web-Härtung: CSP, Security-Header & XSS

**Status 17.11.2026:** CSP ist als **Report-Only** in
`frontend/public/_headers` aktiv. `NoteModule` rendert über `RichTextView`
statt raw `v-html`; `SkillTree.hasRichTextContent` sanitisiert vor dem Parsen.
Nächster Schritt: Testmatrix, dann Enforcement + restliche Header.

### Header-Plan (Cloudflare Pages `_headers`)

Zuerst **Report-Only** ausrollen, Verstöße sammeln, dann enforcement.
Mindestens:

```http
Content-Security-Policy: default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' https://www.youtube.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://i.ytimg.com https://img.youtube.com https://*.supabase.co; media-src 'self' blob:; frame-src https://www.youtube.com https://www.youtube-nocookie.com; connect-src 'self' https://*.supabase.co wss://*.supabase.co https://www.youtube.com; font-src 'self' data:; worker-src 'self' blob:; manifest-src 'self'; upgrade-insecure-requests
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
X-Frame-Options: DENY
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Resource-Policy: same-origin
```

- `style-src 'unsafe-inline'` ist zunächst nötig (Vue/Quasar-Inline-Styles).
- `connect-src` muss die echte Supabase-Domain und `wss://` enthalten.
- `frame-ancestors`/`X-Frame-Options` nur lockern, wenn `/embed/:slug` kommt.
- Kein COEP erzwingen (würde YouTube/Assets brechen).
- Später: Trusted Types, Nonces/Hashes, Report-Endpoint.

### XSS-Audit (Stand 17.11.2026)

- `RichTextView` rendert nur `sanitizeRichText` (DOMPurify, Tag-/Attribut-Allowlist). OK.
- `WorldPeaceDetailPanel` nutzt `markdown-it` + DOMPurify. OK.
- `QuestlineNarrator` nutzt `sanitizeRichText`. OK.
- **`NoteModule.vue` rendert `v-html="noteData.note"` roh** → höchste Priorität; auf `RichTextView`/`sanitizeRichText` umstellen.
- `SkillTree.hasRichTextContent` parst unsanitized HTML in einem detached Div → vorher sanitisieren.
- `RichTextInput` speichert Editor-HTML; Render-Pfade müssen sanitizen. `csvToTableHtml` escaped Zellen.
- Externe Links mit `target="_blank"` auf `rel="noopener noreferrer"` prüfen.
- Share-Beschreibungen: keine raw `v-html`-Nutzung gefunden; beim Import/Render weiter sanitizen.

### UX-Auswirkung

- Korrekte CSP: **keine sichtbare Änderung**.
- Report-Only: keine Blockade, nur Console-Reports.
- Zu testen: YouTube/Thumbnails, Supabase REST + Realtime, lokale Video-/Audio-Blobs, PWA-Update/Reload, Share-Seite, Chat.
- Legacy-Notizen mit eingebetteten Bildern/iframes können nach der Sanitize-Umstellung anders aussehen; Formatierung/Tabellen/Links bleiben.
- `frame-ancestors`/`X-Frame-Options` verhindern Einbetten der App in fremde iframes.

---

## 11. Backups

- Vollbackup: Klartext-JSON über alle Registry-Keys (inkl. Config).
- Device-ID (`hgc-device-id`) ist bewusst **nicht** enthalten.
- Import: Bestätigung + automatische `-preimport`-Sicherung; Sync-Basis,
  Revision und Konto-Zuordnung werden geleert.
- Keine Verschlüsselung, kein Passwortschutz.
- Offen: optionales verschlüsseltes Backup; Aufbewahrungs-/Löschhinweise;
  Warnung bei sensiblen Daten (Chat-Keys sind nicht im Backup, lokale Pfade schon).

---

## 12. Anonymous / Guest Auth — Entscheidung & Guardrails

**Aktuell nicht implementiert.** Die bisherige Entscheidung war
E-Mail+Passwort statt Anonymous.

### Wofür Anonymous Auth sinnvoll wäre

- Invite-first Challenges: Link öffnen → sofort teilnehmen.
- Chat/Challenge-Kontext ohne Registrierung.
- Späteres Upgrade auf ein festes Konto.

### Guardrails, falls eingeführt

- **Nur Invite-only**, kein offenes „Gast-Konto erstellen".
- Single-use-Invite-Tokens mit Ablauf.
- CAPTCHA/Turnstile + serverseitige Rate-Limits.
- Kein anonymer Cloud-Sync in v1 (oder harte Quoten/Ablauf).
- „Konto sichern"-Upgrade direkt nach dem Beitritt.
- E2EE-Chat für Gäste nur mit klarer Key-/Passphrase-Strategie.
- Cleanup inaktiver Gäste; Löschfristen.
- Keine öffentlichen Chats/Challenge-Listen ohne Invite.

**Empfehlung:** Public Share-Links ohne Auth; Anonymous Auth nur für
Challenge-Invites; Chat erst nach Konto-Upgrade oder mit bewusst
vereinfachtem Guest-Chat-Modell.

---

## 13. Offene Risiken (Review-Liste)

| ID | Bereich | Risiko | Schwere | Status | Nächster Schritt |
|---|---|---|---|---|---|
| SEC-01 | Sync | `hgc_sync_docs`/`hgc_sync_push` nicht in Migrationen; RLS unverifiziert | hoch | offen | Migration + Dashboard-Check |
| SEC-02 | Share | Migration 06 nicht angewendet | hoch | offen | anwenden + Anon-/RLS-Test |
| SEC-04 | Web | Security-Header: CSP bisher nur Report-Only; HSTS/XFO/Permissions-Policy offen | hoch | teilweise | Testmatrix + Enforcement + restliche Header |
| SEC-05 | Auth | „Confirm email" aus, kein Passwort-Reset | mittel | offen | Entscheidung + Flow |
| SEC-06 | Social | Kein Rate-Limit für Freundescode/Anfragen | mittel | offen | RPC-Limit + Tests |
| SEC-07 | Privacy | Keine Account-Löschung/Datenexport-UI | mittel | offen | Konzept + RPC |
| SEC-08 | Chat | Keine Forward Secrecy; XSS kann entsperrten Key lesen | mittel | akzeptiert | dokumentieren, XSS-Härtung |
| SEC-09 | Share | Gast-Endpunkt: IP-Hash/CAPTCHA/Turnstile offen | mittel | offen | Schutz + Retention |
| SEC-10 | Backup | Klartext-Backups ohne Passwortschutz | mittel | akzeptiert | optional verschlüsseln |
| SEC-11 | Migrations | Chat-Migrationen fehlen in `migrations/README.md`; 03–05 offen | mittel | offen | Status im Dashboard abgleichen |
| SEC-12 | RLS | Keine automatisierten Policy-Tests | mittel | offen | SQL-Testfälle |
| SEC-13 | Drittanbieter | YouTube/Thumbnails laden remote; Privacy/CSP – auch Musik-Online-Library (Thumbnails, `youtube-nocookie`-Embeds) | niedrig | offen | CSP/Allowlist, Offline-Poster |
| SEC-14 | XSS | `v-html`/Rich-Text-Pfade prüfen | hoch | teilweise | NoteModule + SkillTree gefixt; restliche Pfade + `rel=noopener` auditieren |
| SEC-15 | Service Role | Nur serverseitig; Client darf ihn nie erhalten | hoch | implementiert | bei neuen Functions prüfen |
| SEC-16 | Share | Payload-Sanitize nur clientseitig; geteilte Rich-Text-Beschreibungen können HTML enthalten | mittel | offen | Server-Schema + XSS-Audit beim Import |
| SEC-17 | Auth | Stilles Auto-SignUp + fehlende E-Mail-Verifikation → Konto-Squatting/Verwirrung | hoch | offen | explizite Signup-/Login-Wege + Verifikation |
| SEC-18 | Auth | Kein eigenes CAPTCHA/Rate-Limit auf Login/SignUp | mittel | offen | Supabase-Limits prüfen + Turnstile |

---
## 14. Verifikations-Checkliste

Vor einem Release / bei Review:

- [ ] `npm audit` (Frontend) ohne kritische Findings.
- [ ] Keine `.env`/Secrets im Repo (`git ls-files | findstr .env`).
- [ ] `supabase/migrations/README.md` gegen Dashboard abgeglichen.
- [ ] RLS auf allen Tabellen aktiv; direkte Grants minimiert.
- [ ] `hgc_sync_docs`-Policies und `hgc_sync_push`-Guard geprüft.
- [ ] Realtime-Publication enthält nur erwartete Tabellen.
- [ ] Share-Migration angewendet; `get_shared_link` für `anon` getestet;
      abgelaufene/widerrufene Links liefern 404/410.
- [ ] Chat: kein direkter Tabellen-Select außer `chat_messages` (Teilnehmer);
      Key-Backup-RPCs nur `authenticated`.
- [ ] Backups: Device-ID nicht enthalten; Import löscht Sync-Basis/Konto.
- [ ] Offline-Hub: keine Auto-Prompts; `requestPermission` nur per Klick.
- [ ] Security-Header/CSP vorhanden.
- [ ] Diese Datei aktualisiert (Stand, Risiken, Migrationen).

---
## 15. Review-Log
| Datum | Prüfer | Änderung / Ergebnis |
|---|---|---|
| 17.11.2026 | Agent + Nico | Initiale Security-Strategie; RLS-/Migrations-Drift + Share-MD5 dokumentiert. Share Phase 1 im Client (RPC-Wrapper, Sanitize, 256-KB-Block, Gast-Speicher, Dialog, `appLogger`), Token-Hash auf SHA-256 (SEC-03 erledigt), Migration 06 offen, fehlende Server-Validierung als SEC-16. CSP Report-Only in `public/_headers`; `NoteModule` → `RichTextView`, `hasRichTextContent` sanitisiert; nächster Schritt: Testmatrix + Enforcement. |
| 17.11.2026 | Agent | Charakter-Verlauf wird aus vorhandenen Statistik-Buchungen rekonstruiert; keine neue Speicherung, kein neues Sync-Feld, keine neuen Empfänger. |
| 18.11.2026 | Agent | Eigene Lebensmittel (`hgc-nutrition.customFoods`, Schema 4) sind Nutzerdaten im bestehenden Sync-/Backup-Store; Archiv statt Hard-Delete, keine neuen Empfänger/Secrets. |
| 21.–22.11.2026 | Agent | UI-Sprache folgt nur noch der Browsersprache (`hgc-locale` entfällt). User-Sprachtexte neu in `hgc-language-texts` (Sync + Fullbackup, Klartext-Payload wie alle Stores). Icon-Bibliothek (`hgc-icons`, Favoriten/zuletzt) mit `id`/`updatedAt` im Sync; damit 16 Stores. Keine neuen Empfänger/Secrets. |
| 24.11.2026 | Agent | Offline-Files-Dialog bündelt die Ordner-Aktionen (Header + Player-Zahnrad); „Aktualisieren“ prüft zuerst `queryPermission` und scannt nur bei erteilter Freigabe – kein neuer Prompt, keine neuen Empfänger/Secrets. |
| 27.11.2026 | Agent | Musik-Bewertung schreibt POPM in eine einzelne MP3: `showOpenFilePicker` (Einzeldatei-Recht), Pfadprüfung via `resolve()`, 1-Byte-Patch, Handle nicht persistiert; **Rename** nutzt `move()` oder im Fallback Ordner-`readwrite` (Kopie + löschen); **Tags:** TXXX im vorhandenen ID3-Tag, kein Audio-Rewrite, keine neuen Empfänger. |
| 27.11.2026 | Agent | Musik-Online-Library: Thumbnails (`i.ytimg.com`) laden erst beim Anzeigen, Videos als `youtube-nocookie`-Embed per Klick; Import über Data API v3, API-Key nur lokal in `hgc-config` (aus Fullbackups entfernt). **Journal-Sync E2EE (Stufe 1):** `services/crypto/` (kdf/aes/dataVault); Master = PBKDF2(Login-Passwort), pro Store HKDF + AES-GCM, versiegelt nur `ENCRYPTED_SYNC_KEYS` (Journal, Storyline, Fokus-Tripel-Vorlagen); kein Schlüssel auf dem Server, Logout sperrt; Passwortwechsel braucht Rotation (TODO); Backups bleiben Klartext; Chat-Crypto nutzt dieselben Bausteine (bytetreu). **28.11.: Re-Unlock statt Sackgasse** – nach 12-h-Cache-Ablauf bei gültiger Session fragt ein globaler Dialog erneut das Login-Passwort ab (nur lokal abgeleitet, kein Upload), wiederholt den Sync; falsches Passwort scheitert erst an AES-GCM. **01.12.:** Node-/Color-Design liegen weiter im Klartext-Sync-Store `hgc-skilltree-settings` (kein neuer Store, keine neuen Empfänger); Persistenz jetzt zentral im Settings-Store (entprellt, erst nach `loadStore`), damit Werte nicht nur bei montierter Skilltree-UI gespeichert werden. **14.12.:** `hgc-file-links` nun im Sync (nur Metadaten/Refs, keine Dateien/Handles; Missing-State bleibt lokal, Import verwirft fremde `fileLinkId`/`assetRef`) und mit `ready`-Gate + serieller Schreibkette gegen Überschreiben vor dem Laden geschützt; Schema v2 ergänzt Grabsteine (`deletedAt`/`deviceId`, TTL 30 Tage) gegen Wiederbelebung gelöschter Links; File-System-Handles bleiben ausschließlich in IndexedDB. |
| 15.12.2026 | Agent | Lokales Auto-Backup (FSA): neuer Handle `backupDirectory` (readwrite, IndexedDB), vollständiges Backup aller Stores im Full-Backup-Format in `hgc-auto-backup-*.json` (Rotation letzte N), keine automatischen Permission-Prompts, keine Serverübertragung; Auto-Sync to Local als bidirektionaler Datei-Sync (`hgc-local-sync.json`) mit Zähler-/Dreier-Merge, Merge-Basis in IndexedDB, `hgc-config`/`hgc-sync-settings` bleiben gerätelokal (default aus). |
| 15.12.2026 | Agent | Backup-Härtung: Vollbackup-Preflight (korrupte/neuere/nicht migrierbare Stores brechen Export ab), kein `youtubeApiKey` aus Backup-Dateien, lokaler Key bleibt auch ohne Config-Eintrag erhalten, Import mit Roh-Snapshot-Rollback bei Schreibfehlern, Auto-Backup-Rotation schützt die neueste Datei; Zählerstände ohne Account-ID. |
| 15.12.2026 | Agent | Backup-Ordner im Offline-Files-Dialog als dritter FSA-Ordner (readwrite): Full-Backup/Full-Import/Auto-Backup nutzen ihn bevorzugt; Picker `startIn` mit Fallback; ungültige Ordnerpfade brechen den Picker nicht ab. Quellen-Schema: Altbestände werden einmal normalisiert persistiert (kein unnormalisierter Sync-Push), Legacy-Merge erhält Herkunft/Unterlinks, externe `origin`/`received*` bleiben erhalten. Auto-Backup intervallbasiert: nächste Fälligkeit aus dem jüngsten `hgc-auto-backup-*`-Dateizeitstempel im Backup-Ordner statt Reload-Trigger. |
| 15.12.2026 | Agent | Profil-Primärfarbe (`profiles.primary_color`, nullable #rrggbb) per Security-Definer-RPC `publish_profile_primary_color`; Ausgabe nur an Beteiligte über `friend_overview`/`challenge_overview` (Migration `20261215_profiles_primary_color.sql` offen), Format serverseitig geprüft; keine neuen Secrets/Empfänger, eigene Farbe lokal sofort, Cloud-Farbe gewinnt beim Abgleich. |
| 21.12.2026 | Agent | Musikordner-Sync: Single-Flight gegen parallele Scans, 5-min-Scan-Timeout statt stillem leeren Fallback (verhindert falsches Missing-Markieren), konkrete Fehlercodes/Toasts; keine neuen Berechtigungen/Prompts/Uploads, Handle-/Storage-Format unverändert. **Datei-Rating A–C:** native Rating-Writer (ID3/Vorbis/MP4/Matroska/Ogg) schreiben nur explizit per Haken/Aktion, streamen mit Guards, verifizieren per Re-Read; Scan liest nur, keine neuen Handles/Rechte/Uploads. **View/Edit-Dialog:** Kommentar-/Datei-Infos (Größe/Zeiten) lesen nur mit vorhandener Berechtigung ohne neuen Prompt; keine neuen Handles/Uploads. **Quota-Schutz:** große Store-Envelopes (u. a. `hgc-music` bei >10k Titeln) lagern transparent nach IndexedDB `hgc-local-storage` aus (gleiche Rohdaten, keine neuen Empfänger/Rechte). **LibraryLoadingService:** lokale Lese-Jobs (Metadaten/Cover/Ratings) teilen Queue/Prioritäten; keine neuen Rechte/Prompts/Uploads. **HQ-Thumbnails:** nur sichtbare Zeilen, 64-MB-LRU mit Blob-Revoke, gleiche Lese-Berechtigungen. **Härtung:** Storage-Write-Queue pro Key + verifizierte IDB-Bereinigung, Datei-Lock pro Pfad (Timeout hält Lock), Permission vor Read, `metaVersion`-Retry, Prefetch-Fenster max. 120; Scan-Schnellpfad + Writer-Guards (WAV malformed, fragmentiertes MP4 unsupported vor Mutation), HQ-Pins für sichtbare Blob-URLs; keine neuen Rechte/Empfänger. **Auto-Write:** Opt-in-Toggle (Default aus) schreibt nur nach lokalem Stern-Klick, pro Datei serialisiert, gleiche Rechte/Guards, keine Hintergrund-Writes. |

---
## 16. Referenzen

- `AI-README.md` §16 — Kurzfassung
- `AGENTS.md` — Pflicht, diese Datei bei Security-Änderungen zu lesen/aktualisieren
- `frontend/src/services/share/README - Share.md` — Share-Konzept
- `supabase/migrations/README.md` — Migrationsreihenfolge/Status
- `frontend/src/services/supabase.js` — Env-Vars, Client
- `frontend/src/services/sync/syncService.js` — Auth, Push/Pull/Merge, Account-Guard
- `frontend/src/services/challenges/chatCrypto.js` / `chatIdentity.js` — E2EE
- `frontend/src/stores/localFiles/localFileAccessStore.js` — Offline-Permissions
- `frontend/src/services/backup/fullBackupService.js` / `frontend/src/utils/localFileSystem.js` — Backups & IndexedDB-Handles
