# HGC Share — Konzept

**Ziel:** Ein zentrales Share-System für Skilltrees, Workouts, Skills, Videos,
Challenges, Questlines und App-Einladungen. Links müssen außerhalb der App
funktionieren (Signal, WhatsApp, E-Mail, Website, Profil) und lange gültig
bleiben.

**Status:** Phase 1 umgesetzt (17.11.2026). Der Link-Erstellen-Flow,
`share_payloads`/`share_links`, Gast-Links (30 Tage), die generische
Vorschau-/Import-Seite und „Meine Links“ stehen. Legacy-Workout-JSONs
(`public/share/<id>.json`) bleiben als Fallback lesbar. Das Dokument
beschreibt weiterhin Zielbild und spätere Phasen.

---

## 1. Grundentscheidungen

- **Snapshot statt Referenz.** Beim Teilen wird der Inhalt als normalisierter
  JSON-Snapshot gespeichert. Das Original darf sich ändern oder gelöscht werden,
  der Link bleibt gültig.
- **Phase 1 nur `unlisted`.** `public`, `indexable`, `private` und
  verschlüsselte Shares sind vorgemerkt, aber nicht Teil der ersten Version.
- **Eingeloggte Shares: dauerhaft.** `expires_at = null`, Owner, serverseitige
  Link-Liste und Widerruf.
- **Gast-Shares ohne Login: 30 Tage.** `expires_at = now() + 30 days`, ein
  lokal gespeicherter Manage-Token erlaubt dem Ersteller den Widerruf, und ein
  täglicher Cleanup löscht abgelaufene Links. Im Share-Dialog steht ein klarer
  Hinweis auf die 30-Tage-Grenze.
- **Account-Löschung löscht Share-Links.** Vorher Warnung mit Link-Liste; keine
  verwaisten Dauerlinks.
- **Widerruf ist Soft-Delete.** `revoked_at` setzen; der Link liefert öffentlich
  404/410, bleibt aber in der eigenen Link-Liste sichtbar.
- **Unguessbare Slugs.** 12–16 Zeichen Base62, keine fortlaufenden IDs.
- **Payload-Limit 256 KB, hart.** Überschreitung wird blockiert und im Frontend
  mit einer klaren Meldung angezeigt; keine stille Kürzung.
- **Dedupe von Anfang an.** `share_payloads` per Hash; mehrere Links teilen
  denselben Payload.
- **Phase 1: Workout + Skilltree.** Skilltree als ganzer Tree **ohne**
  Sub-Trees, ohne Mastery/Fortschritt und ohne persönliche Notizen; Import als
  Kopie mit neuen IDs.
- **Challenge-Invites sind Phase 2.** Erst die grundsätzliche Share-Logik.
- **OG:** Preset-Text zuerst, dynamische Karten später.
- **Logging:** separater, serviceübergreifender `appLogger`/`app_logs`;
  erste Integration im Share-Service.
- **Eine generische Share-Seite** (`/share/:slug`, Alias `/s/:slug`) plus
  Kind-Registry.
- **Einladungen sind ein Sonderfall.** Token + Join-Flow, kein Content-Import.
- **OG-Vorschauen serverseitig.** Die SPA allein liefert nur eine generische
  Karte; Messenger lesen kein JavaScript.

---

## 2. Begriffe

| Begriff | Bedeutung |
|---|---|
| Share | Ein Snapshot + Metadaten + Slug |
| Kind | Inhaltstyp (`skilltree`, `workout`, `invitation`, …) |
| Owner | Ersteller, `auth.uid()` (optional) |
| Preview | Read-only-Ansicht des Shares |
| Import | Kopie in den lokalen Store, neue IDs |
| OG | Open Graph, Vorschau in Messengern |

---

## 3. Datenmodell

### Tabelle `public.share_payloads` (Dedupe)

```sql
create table public.share_payloads (
  id uuid primary key default gen_random_uuid(),
  hash text not null unique,
  payload jsonb not null,
  byte_size int not null,
  created_at timestamptz not null default now(),
  check (octet_length(payload::text) <= 262144)
);
```

### Tabelle `public.share_links`

```sql
create table public.share_links (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  owner_id uuid references auth.users(id) on delete cascade,
  guest boolean not null default false,
  manage_token_hash text,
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
  last_accessed_at timestamptz
);
```

Regeln:

- `slug`: serverseitig erzeugt, zufällig, eindeutig. Bei Kollision neu ziehen.
- `payload_id`: verweist auf den deduplizierten Snapshot; derselbe Inhalt wird
  nur einmal gespeichert.
- `payload`: normalisierter Snapshot; Größenlimit **256 KB hart**
  (`octet_length(payload::text) <= 262144`). Überschreitung wird abgelehnt.
- `guest`: `true` für Shares ohne Login. Dann ist `owner_id = null`,
  `expires_at = now() + 30 days` und `manage_token_hash` gesetzt.
- `manage_token_hash`: SHA-256 des einmalig ausgegebenen Manage-Tokens; der
  Roh-Token liegt nur lokal beim Ersteller.
- `title`: max. 120 Zeichen; `description`: max. 500.
- `payload_version`: pro Kind, für Importer-Kompatibilität.
- `visibility`: Phase 1 immer `unlisted`; `public`/`private` später.
- `indexable`: nur bei `public` sinnvoll; Default `false`.
- `expires_at`: `null` bei eingeloggten Shares (dauerhaft); bei Gästen
  `now() + 30 days`.
- `revoked_at`: Soft-Delete; öffentliche Abfrage liefert 410.
- `owner_id`: `on delete cascade` – beim Löschen des Kontos werden die Links
  mitgelöscht (Entscheidung: Nutzerkontrolle/Privacy). Vorher gibt es eine
  Warnung mit Link-Liste.
- `share_payloads`: Cleanup löscht Payloads, wenn kein aktiver Link mehr
  darauf verweist.

### Indizes

```sql
create index share_links_owner_idx
  on public.share_links (owner_id, created_at desc);

create index share_links_active_idx
  on public.share_links (revoked_at, expires_at)
  where revoked_at is null;

create index share_links_payload_idx
  on public.share_links (payload_id);
```

---

## 4. RPCs / Server-API

Schreibzugriffe laufen über `security definer`-RPCs; kein direkter Tabellen-Write
aus dem Client.

| RPC | Zweck |
|---|---|
| `create_share_link(p_kind, p_payload, p_title, p_description)` | Eingeloggter Share: Payload hashen/deduplizieren, Slug erzeugen, dauerhaft speichern; gibt `{slug, url, ...}` zurück |
| `create_guest_share_link(p_kind, p_payload, p_title, p_description)` | Gast-Share ohne Login: 30 Tage, Manage-Token, rate-limited; gibt `{slug, manageToken, expiresAt}` zurück |
| `get_shared_link(p_slug)` | Öffentliche, sanitisierte Vorschau; prüft `revoked_at`/`expires_at`; liest den Payload über `payload_id` |
| `revoke_share_link(p_slug, p_manage_token)` | Owner oder gültiger Manage-Token; setzt `revoked_at` |
| `delete_share_link(p_slug)` | Nur Owner; endgültiges Löschen |
| `list_my_share_links(p_status, p_limit, p_offset)` | Eigene (eingeloggte) Links inkl. Archiv |
| `track_share_import(p_slug)` | Import-Zähler erhöhen; rate-limited |
| `cleanup_expired_share_links()` | Löscht abgelaufene Gast-Links und ungenutzte Payloads |

Fehlercodes (Client mappt auf deutsche Texte):

- `share_not_found`
- `share_expired`
- `share_revoked`
- `share_forbidden`
- `payload_invalid`
- `payload_too_large`
- `rate_limit`
- `kind_invalid`

### RLS

- Select: Owner sieht alle eigenen Zeilen; `unlisted` aktive Zeilen sind für
  `anon`/`authenticated` lesbar. `public`/`private` sind später.
- Insert/Update/Delete: nur über RPCs; Owner-Prüfung serverseitig.
- Öffentliche Vorschau über `get_shared_link` (security definer), nicht über
  direkte Tabellenabfragen.
- `create_guest_share_link` ist für `anon` freigegeben. Deshalb: Rate Limit und
  optional Captcha/Turnstile; ohne Schutz ist der Endpunkt ein Spam-Ziel.
- Gast-Links haben keinen Owner. Widerruf nur über den lokal gespeicherten
  Manage-Token. Nach 30 Tagen entfernt der Cleanup den Link.
- `cleanup_expired_share_links()` täglich per pg_cron oder Supabase Scheduled
  Function ausführen. Löscht abgelaufene Gast-Links und danach Payloads ohne
  aktive Referenz.

---

## 5. Client-Service

`frontend/src/services/share/shareService.js` (Zielstruktur):

```js
createShareLink(input)        // eingeloggt, dauerhaft
createGuestShareLink(input)   // ohne Login, 30 Tage, liefert manageToken
getShareLink(slug)            // Vorschau + payload
revokeShareLink(slug, token?) // Owner oder Gast-Manage-Token
deleteShareLink(slug)
listMyShareLinks(options)     // nur eingeloggt, serverseitig
trackShareImport(slug)
buildShareUrl(slug)           // PUBLIC_SHARE_BASE_URL || window.location.origin
shareLink({ title, url })     // navigator.share, Fallback Clipboard
```

Gast-Links werden zusätzlich **lokal** verwaltet:

```js
saveGuestShare({ slug, manageToken, title, kind, expiresAt })
listGuestShares()
removeGuestShare(slug)
```

Der bestehende `getSharedWorkout(id)` bleibt als **Legacy-Fallback** für alte
statische Links erhalten.

---

## 6. Kind-Registry

`frontend/src/data/share/shareKinds.js`:

```js
export const SHARE_KINDS = {
  skilltree: {
    id: 'skilltree',
    label: 'Skilltree',
    icon: 'mdi-sitemap-outline',
    payloadVersion: 1,
    requiresAuth: false,
    sanitize(payload) {},
    validate(payload) {},
    title(payload) {},
    description(payload) {},
    actions: [
      { id: 'preview', label: 'Ansehen', kind: 'preview' },
      { id: 'import', label: 'Als Kopie importieren', kind: 'import' }
    ],
    import: async (payload, context) => {}
  },
  // workout, skill, video, challenge, questline, invitation
}
```

Jeder Kind-Eintrag bringt mit:

- `sanitize`: private/lokale Felder entfernen, keine Secrets.
- `validate`: Pflichtfelder, Größe, Schema.
- `title`/`description`: Vorschau-Texte.
- `actions`: welche Buttons die Share-Seite zeigt.
- `import`: Store-Aktion; **immer neue IDs**, nie Original überschreiben.
- `previewComponent`: optional eigene Vorschau.
- `requiresAuth`: nur nötig für Join/soziale Aktionen.
- `payloadVersion`: Importer unterstützt ältere Versionen.

**Phase 1 implementiert nur `skilltree` und `workout`.**
Die übrigen Einträge sind Zielbild und kommen später.

### Phase-1-Sanitize

**Skilltree:**
- kompletten Tree übernehmen
- `composition` / `subtree`-Referenzen **entfernen**; beim Teilen Hinweis
  „Sub-Trees werden nicht mitgeteilt“
- Mastery, Fortschritt, `state`, `personalNote` entfernen bzw. auf neutrale
  Defaults setzen
- import als **neuer Tree** mit neuen Tree-/Node-/Edge-IDs
- Bilder: Data-URLs zählen ins 256-KB-Limit; bei Überschreitung blockieren

**Workout:**
- Titel, Beschreibung, Playlist-Reihenfolge, Sets/Reps/Trainingstyp,
  Video-Referenzen
- **ohne** Historie, Checks, Statistiken
- Import als neue Vorlage mit neuen IDs

### Kind-Übersicht

| Kind | Vorschau | Aktionen | Besonderheit |
|---|---|---|---|
| `skilltree` | Titel, Node-Zahl | Ansehen, Import als Kopie | **Phase 1**; ohne Sub-Trees/Fortschritt/Notizen |
| `workout` | Playlist, Dauer | Im Builder öffnen (= Import) | **Phase 1**; Video-Referenzen, keine Dateien |
| `skill` | Skill-Details | In Tree einfügen | später; Ziel-Tree wählen |
| `video` | Metadaten | In Library, Quelle öffnen | später; lokale Dateien nicht mitliefern |
| `challenge` | Definition | Beitreten oder Kopie anlegen | Phase 2; Live-Invite separat |
| `questline` | Questline | Import als Kopie | später |
| `invitation` | Einlader, Ziel | Annehmen | später; Login/Signup, Token |

---

## 7. Routen & Linkformate

| Route | Zweck |
|---|---|
| `/share/:slug` | Kanonische SPA-Share-Seite: Vorschau + Aktionen |
| `/s/:slug` | Kurz-Alias; später serverseitige OG-Antwort, danach SPA |
| `/embed/:slug` | Kompakte Karte für Website/Profil (später) |
| `/join/:token` | Einladung annehmen (später) |

- **Default ist `/share/:slug`.** `/s/:slug` ist ein Alias auf dieselbe Seite.
- Basis-URL: `PUBLIC_SHARE_BASE_URL`, Fallback `window.location.origin`.
  Keine `*.pages.dev`- oder Preview-URLs für dauerhafte Links verwenden.
- Alte `/share/:id`-Workout-Links bleiben als Legacy-Fallback funktionsfähig.

---

## 8. Abläufe

### Erstellen

1. Modul ruft `shareContent(kind, payload, meta)` auf.
2. Registry: `sanitize` + `validate` + Größencheck (256 KB hart).
3. **Eingeloggt:** `createShareLink` → dauerhafter Link, Owner, Liste.
4. **Gast:** `createGuestShareLink` → Link mit 30 Tagen Laufzeit und
   Manage-Token. Im Dialog steht der Hinweis:
   „Gast-Link: läuft am <Datum> ab. Für dauerhafte Links bitte anmelden.“
5. Share-Dialog: Link kopieren, `navigator.share`, Preset-Text
   (z. B. „🏋️ HGC Workout: <Titel> – <URL>“).
6. Gast-Link lokal speichern (`slug`, `manageToken`, `expiresAt`), damit er in
   „Meine Links“ auftaucht und widerrufen werden kann.
7. Eingeloggte Shares serverseitig in „Meine Links“.

### Öffnen

1. Messenger-Crawler ruft `/s/:slug` → OG-HTML (später).
2. Nutzer klickt → `/share/:slug` (SPA).
3. `getShareLink(slug)` → Vorschau.
4. Aktionen aus der Registry.
5. Import → neue IDs → Store → Erfolg + `trackShareImport`.
6. Bei Gast-Links: Ablaufdatum in der Vorschau anzeigen.

### Widerrufen / Ablauf

- `revoked_at` oder `expires_at` gesetzt → öffentliche Abfrage 410.
- Eingeloggte Links: serverseitige Liste/Archiv.
- Gast-Links: lokal über Manage-Token widerrufen; nach 30 Tagen entfernt der
  Cleanup den Link.
- OG-Endpoint liefert ebenfalls 404/410 (kein altes Vorschau-Chaos).
- `cleanup_expired_share_links()` täglich ausführen; danach ungenutzte
  `share_payloads` löschen.

---

## 9. OG-/Social-Vorschauen

**Wichtig:** `index.html` allein reicht nicht. Eine SPA liefert für jeden Link
dieselbe HTML-Seite; Signal/WhatsApp/Telegram führen kein JavaScript aus.

Lösung: Cloudflare Pages Function unter `/s/:slug`:

1. Share-Zeile serverseitig aus Supabase lesen (Service-Role-Key nur in
   Cloudflare-Env).
2. Bei fehlend/abgelaufen/widerrufen: 404/410.
3. HTML mit `og:title`, `og:description`, `og:image`, `og:url` und
   `twitter:card` zurückgeben.
4. Echte Browser per 302/JS zu `/share/:slug` leiten.
5. Cache-Header; bei Widerruf kurze TTL oder Purge.

Grenzen:

- Messenger zeigen eine **Link-Vorschau-Karte**, kein interaktives Widget.
- Vorschauen werden aggressiv gecacht; Widerruf kann kurz alte Karten zeigen.
- OG-Bild zunächst statisch (HGC-Cover), später pro Kind/Link generierbar.
- `private`/verschlüsselte Shares: OG nur generisch, kein Titel/Inhalt.

---

## 10. „Meine Links“ (Verwaltung)

Eigene Seite, z. B. `/settings/shares` oder Einstellungen → „Meine Links“.

Tabs/Filter:

- **Aktiv**
- **Archiv** (abgelaufen/widerrufen)
- **Einladungen**

Spalten:

| Spalte | Inhalt |
|---|---|
| Typ | Icon + Kind |
| Titel | Share-Titel |
| Erstellt | Datum |
| Sichtbarkeit | unlisted/public/private |
| Ablauf | „nie“ oder Datum |
| Importe | Zähler |
| Zugriff | letzter Zugriff |
| Status | aktiv/abgelaufen/widerrufen |
| Aktionen | Öffnen, Kopieren, QR, Widerrufen, Löschen |

Regeln:

- Eingeloggte Links: serverseitige Liste, nur Owner sieht sie (RLS).
- Gast-Links: lokale Liste auf dem Gerät, inkl. Manage-Token und Ablaufdatum.
  Nach 30 Tagen entfernt der Server sie; lokal werden sie als abgelaufen
  markiert/entfernt.
- Standard: **Widerrufen** (soft), **Löschen** nur mit Warnung.
- Warnung, wenn der Link laut Metadaten in Profil/Website eingebettet ist.
- Einladungen zeigen „offen / angenommen / abgelaufen“ (Phase 2).
- Keine personenbezogene Auswertung; nur aggregierte Zähler.
- Bei Account-Löschung werden die Links **gelöscht** (`owner_id` cascade).
  Vorher: Warnung + Liste der betroffenen Links.
- Phase 1 minimal: aktive Links, Öffnen, Kopieren, Widerrufen. Archiv, Filter,
  QR und Import-Zähler können später kommen.

---

## 11. Sicherheit & Datenschutz

- Zufällige, nicht erratbare Slugs.
- RLS + `security definer`-RPCs; Owner-Prüfung serverseitig.
- Rate Limits für Erstellen und Import.
- **256-KB-Limit, bei Überschreitung blockieren**; im Frontend eine klare
  Meldung anzeigen. Storage für große Assets ist ein späterer Schritt.
- **Sanitize pro Kind:** keine E-Mails, Chat-Keys, privaten Notizen,
  Geräte-IDs oder lokalen Pfade.
- Default `unlisted`, `indexable = false`; nur bewusst öffentlich.
- Bilder/Data-URLs: validieren, Größe begrenzen; keine beliebigen HTML-Snippets.
- Private Shares später: Payload clientseitig verschlüsseln, Key im URL-Fragment
  (`#key`); Server sieht nur Ciphertext; OG dann generisch.
- Missbrauch: Meldefunktion/Disable später; zunächst Limits + Owner-Widerruf.

---

## 12. Versionierung & Kompatibilität

- `payload_version` pro Kind; Importer migrieren ältere Snapshots.
- Neues Kind: DB-Check/Validierung + Registry + Preview + Importer + Doku.
- Snapshot ist unveränderlich. Änderungen am Original erzeugen einen **neuen
  Share**; alte Links bleiben stabil.
- Legacy-`/share/<id>.json` bleibt als Fallback; optional später migrieren.

---

## 13. Logging (separater Service)

Der Share-Service ist der **erste Nutzer** eines allgemeinen Loggers, nicht
sein Eigentümer. Ziel: Fehler und wichtige Ereignisse aus allen Services
zentral nachvollziehbar machen, ohne den Nutzer nach DevTools zu fragen.

Tabelle `public.app_logs` (Skizze):

```sql
create table public.app_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  source text not null,        -- share | sync | chat | skilltree | ...
  level text not null,         -- error | warn | info
  event text not null,         -- share_payload_too_large, share_import_failed, ...
  context jsonb,
  created_at timestamptz not null default now()
);
```

Regeln:

- Client-Service `services/logging/appLogger.js`:
  `logError(event, context)`, `logWarn(...)`, `logEvent(...)`.
- RLS: Nutzer schreibt eigene Logs, Admin liest; kein öffentlicher Zugriff.
- Keine Secrets, keine Nachrichteninhalte, keine E-Mails, keine Tokens.
- Retention 30–90 Tage; Rate Limit gegen Log-Spam.
- `info` sparsam; Standardfehler und wichtige Produkt-Events.
- Phase 1 loggt Share-Fehler:
  - `share_payload_too_large`
  - `share_create_failed`
  - `share_import_failed`
  - `share_revoke_failed`
- Später können Sync, Chat, Skilltree usw. denselben Logger nutzen.
- Serverseitige Fehler (RPC, Edge Function) getrennt loggen.

---

## 14. Umsetzungsphasen

**Phase 1 — Fundament** ✅ 17.11.2026
- `share_payloads` (Dedupe) + `share_links` + RPCs + RLS + Slug-Generator
- Eingeloggte Shares (dauerhaft) + Gast-Shares (30 Tage, Manage-Token)
- `shareService` (generisch) + Gast-Link-Speicher lokal
- `shareKinds`-Registry
- `ShareDialog` / `ShareButton` (Copy, Native Share, Preset-Text)
- Generische `/share/:slug`-Seite + `/s/:slug`-Alias + Legacy-Fallback
- Workout + Skilltree als erste Kind-Importer
- „Meine Links“: aktive Links, Kopieren, Widerrufen
- Minimaler `appLogger` für Share-Fehler

**Phase 2 — Vorschauen, Verwaltung, Challenges**
- Cloudflare Function `/s/:slug` mit dynamischen OG-Tags
- `/embed/:slug` für Website/Profil
- Share-Verwaltung erweitern (Archiv, Filter, QR, Zähler)
- Challenge-Invites (`challenge_invites`, Kapazität, „voll“-Status)
- Gast-/Anonymous-Auth für Challenge-Beitritt

**Phase 3 — Rest**
- Skill, Video, Questline, Einladungen
- Private/verschlüsselte Shares
- OG-Bildgenerierung
- Storage für große Skilltree-Bilder

---

## 15. Offene Entscheidungen

**Entschieden:**
- Phase 1 nur `unlisted`
- `public`/`indexable`/`private`/verschlüsselt später
- Gast-Shares: 30 Tage + Manage-Token + Cleanup
- Eingeloggte Shares: dauerhaft
- Account-Löschung löscht Links
- Workout + Skilltree; ganzer Tree ohne Sub-Trees, ohne Fortschritt/Notizen
- 256-KB-Limit, bei Überschreitung blockieren und im Frontend melden
- Dedupe von Anfang an
- Challenge-Invites Phase 2
- Preset-Text zuerst, dynamische OG-Karten später
- `/share/` kanonisch, `/s/` Alias
- Separater Logging-Service, erste Nutzung im Share-Service

**Noch offen:**
- [ ] Finaler Link-Host / `PUBLIC_SHARE_BASE_URL` für Produktion
- [ ] Attribution „Geteilt von …“ standardmäßig an/aus
- [ ] Guest-Rate-Limit/Captcha (Turnstile) konkret
- [ ] `app_logs`-Retention und Admin-UI
- [ ] Skilltree-Bilder: bei häufigem 256-KB-Block Storage/höheres Limit nachziehen
- [ ] QR-Code in Phase 1 oder später
- [ ] Zeitpunkt für öffentliche Profile/`public`-Shares

---

## 16. Dateien (Umsetzung)

```text
frontend/src/services/share/
├── README - Share.md        ← dieses Konzept
├── shareService.js          ← fachliche API + Gast-Speicher + Legacy-Workout
└── shareApi.js              ← Supabase-RPC-Wrapper + ShareError

frontend/src/services/logging/
└── appLogger.js             ← serviceübergreifender Logger (erster Nutzer: Share)

frontend/src/services/skilltree/
└── skilltreeShare.js        ← Snapshot/Import (neue IDs, ohne Sub-Trees/Fortschritt)

frontend/src/services/workout/
└── workoutShare.js          ← Snapshot/Import (neue Vorlage, ohne Historie)

frontend/src/data/share/
└── shareKinds.js            ← Kind-Registry + Sanitize + 256-KB-Konstante

frontend/src/components/share/
└── ShareDialog.vue          ← Vorschau, Gast-Hinweis, Kopieren/Teilen

frontend/src/pages/
├── SharePage.vue            ← generische Vorschau/Import-Seite (+ Legacy)
└── ShareLinksPage.vue       ← „Meine Links“ (Account + lokal)

supabase/migrations/
└── 20261117_share_links.sql ← Tabellen, RPCs, RLS, app_logs, Cleanup
```

---

## 17. Referenzen im Code

- `shareService.js` und `shareApi.js` verweisen im Header auf dieses Dokument.
- `SharePage.vue`, `ShareDialog.vue` und `ShareLinksPage.vue` verweisen darauf.
- `AI-README.md` verweist in §7 und §16 auf dieses Konzept.
- Route: `/share/:slug` (Alias `/s/:slug`), Verwaltung `/shares`.
