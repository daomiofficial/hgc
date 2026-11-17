# HGC Share — Konzept

**Ziel:** Ein zentrales Share-System für Skilltrees, Workouts, Skills, Videos,
Challenges, Questlines und App-Einladungen. Links müssen außerhalb der App
funktionieren (Signal, WhatsApp, E-Mail, Website, Profil) und lange gültig
bleiben.

**Status:** Konzept. Der bestehende `shareService.js` unterstützt aktuell nur
statische Workout-JSONs (`public/share/<id>.json`). Dieses Dokument beschreibt
die Ablösung durch ein generisches Modell.

---

## 1. Grundentscheidungen

- **Snapshot statt Referenz.** Beim Teilen wird der Inhalt als normalisierter
  JSON-Snapshot gespeichert. Das Original darf sich ändern oder gelöscht werden,
  der Link bleibt gültig.
- **Unlisted als Default.** Jeder mit Link kann zugreifen, aber nichts wird
  indexiert. `public` (optional indexierbar) und `private` (später) sind
  explizite Optionen.
- **Kein Ablaufdatum als Default.** `expires_at` ist optional; Links bleiben
  dauerhaft, bis sie widerrufen oder gelöscht werden.
- **Widerruf ist Soft-Delete.** `revoked_at` setzen; der Link liefert öffentlich
  404/410, bleibt aber in der eigenen Link-Liste sichtbar.
- **Unguessbare Slugs.** 12–16 Zeichen Base62, keine fortlaufenden IDs.
- **Eine generische Share-Seite** (`/share/:slug`) plus Kind-Registry.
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

### Tabelle `public.share_links`

```sql
create table public.share_links (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  owner_id uuid references auth.users(id) on delete set null,
  kind text not null,
  payload jsonb not null,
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
- `payload`: normalisierter Snapshot; Größenlimit z. B. 256 KB
  (`octet_length(payload::text) <= 262144`).
- `title`: max. 120 Zeichen; `description`: max. 500.
- `payload_version`: pro Kind, für Importer-Kompatibilität.
- `visibility`: `unlisted` (Default), `public`, `private` (später).
- `indexable`: nur bei `public` sinnvoll; Default `false`.
- `expires_at`: `null` = unbegrenzt.
- `revoked_at`: Soft-Delete; öffentliche Abfrage liefert 410.
- `owner_id`: `on delete set null`, damit Website-/Profil-Links nicht
  automatisch mit dem Konto verschwinden. Alternativ bewusst `cascade` –
  Produktentscheidung.

### Indizes

```sql
create index share_links_owner_idx
  on public.share_links (owner_id, created_at desc);

create index share_links_active_idx
  on public.share_links (revoked_at, expires_at)
  where revoked_at is null;
```

---

## 4. RPCs / Server-API

Schreibzugriffe laufen über `security definer`-RPCs; kein direkter Tabellen-Write
aus dem Client.

| RPC | Zweck |
|---|---|
| `create_share_link(p_kind, p_payload, p_title, p_description, p_visibility, p_expires_at)` | Slug erzeugen, validieren, speichern; gibt `{slug, url, ...}` zurück |
| `get_shared_link(p_slug)` | Öffentliche, sanitisierte Vorschau; prüft `revoked_at`/`expires_at` |
| `revoke_share_link(p_slug)` | Nur Owner; setzt `revoked_at` |
| `delete_share_link(p_slug)` | Nur Owner; endgültiges Löschen |
| `list_my_share_links(p_status, p_limit, p_offset)` | Eigene Links inkl. Archiv |
| `track_share_import(p_slug)` | Import-Zähler erhöhen; rate-limited |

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

- Select: Owner sieht alle eigenen Zeilen; `public`/`unlisted` aktive Zeilen
  sind für `anon`/`authenticated` lesbar. `private` später über Allowlist.
- Insert/Update/Delete: nur über RPCs; Owner-Prüfung serverseitig.
- Öffentliche Vorschau über `get_shared_link` (security definer), nicht über
  direkte Tabellenabfragen.

---

## 5. Client-Service

`frontend/src/services/share/shareService.js` (Zielstruktur):

```js
createShareLink(input)        // kind, payload, title, description, visibility, expiresAt
getShareLink(slug)            // Vorschau + payload
revokeShareLink(slug)
deleteShareLink(slug)
listMyShareLinks(options)
trackShareImport(slug)
buildShareUrl(slug)           // stabile Domain + /s/<slug>
shareLink({ title, url })     // navigator.share, Fallback Clipboard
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

### Kind-Übersicht

| Kind | Vorschau | Aktionen | Besonderheit |
|---|---|---|---|
| `skilltree` | Titel, Node-Zahl | Ansehen, Import als Kopie | Bilder/Data-URLs beachten |
| `workout` | Playlist, Dauer | Im Builder öffnen (= Import) | Video-Referenzen, keine Dateien |
| `skill` | Skill-Details | In Tree einfügen | Ziel-Tree wählen |
| `video` | Metadaten | In Library, Quelle öffnen | lokale Dateien nicht mitliefern |
| `challenge` | Definition | Beitreten oder Kopie anlegen | Live vs. Snapshot |
| `questline` | Questline | Import als Kopie | wie Skilltree |
| `invitation` | Einlader, Ziel | Annehmen | Login/Signup, Token |

---

## 7. Routen & Linkformate

| Route | Zweck |
|---|---|
| `/s/:slug` | Kurzlink; serverseitige OG-Antwort, danach SPA |
| `/share/:slug` | SPA-Share-Seite: Vorschau + Aktionen |
| `/embed/:slug` | Kompakte Karte für Website/Profil |
| `/join/:token` | Einladung annehmen |

- Stabile Domain verwenden (z. B. `hgc.app`), nicht Deployment-/Preview-URLs.
- Alte `/share/:id`-Workout-Links bleiben als Legacy-Fallback funktionsfähig.

---

## 8. Abläufe

### Erstellen

1. Modul ruft `shareContent(kind, payload, meta)` auf.
2. Registry: `sanitize` + `validate` + Größencheck.
3. `createShareLink` → Slug + URL.
4. Share-Dialog: Link kopieren, `navigator.share`, QR.
5. Share erscheint in „Meine Links“.

### Öffnen

1. Messenger-Crawler ruft `/s/:slug` → OG-HTML.
2. Nutzer klickt → `/share/:slug` (SPA).
3. `getShareLink(slug)` → Vorschau.
4. Aktionen aus der Registry.
5. Import → neue IDs → Store → Erfolg + `trackShareImport`.

### Widerrufen / Ablauf

- `revoked_at` oder `expires_at` gesetzt → öffentliche Abfrage 410.
- Link-Liste zeigt Status „widerrufen/abgelaufen“ im Archiv.
- OG-Endpoint liefert ebenfalls 404/410 (kein altes Vorschau-Chaos).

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

- Nur Owner sieht eigene Links (RLS).
- Standard: **Widerrufen** (soft), **Löschen** nur mit Warnung.
- Warnung, wenn der Link laut Metadaten in Profil/Website eingebettet ist.
- Einladungen zeigen „offen / angenommen / abgelaufen“.
- Keine personenbezogene Auswertung; nur aggregierte Zähler.
- Bei Account-Löschung: `owner_id → null` (Link bleibt) oder optional
  „alle meine Links löschen“.

---

## 11. Sicherheit & Datenschutz

- Zufällige, nicht erratbare Slugs.
- RLS + `security definer`-RPCs; Owner-Prüfung serverseitig.
- Rate Limits für Erstellen und Import.
- Größenlimit pro Payload; große Assets in Supabase Storage.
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

## 13. Umsetzungsphasen

**Phase 1 — Fundament**
- `share_links` + RPCs + RLS + Slug-Generator
- `shareService` (generisch)
- `shareKinds`-Registry
- `ShareDialog` / `ShareButton` (Copy, Native Share, QR)
- Generische `/share/:slug`-Seite + Legacy-Fallback
- Workout + Skilltree als erste Kind-Importer
- „Meine Links“ (Liste, Kopieren, Widerrufen)

**Phase 2 — Vorschauen & Profile**
- Cloudflare Function `/s/:slug` mit OG-Tags
- `/embed/:slug` für Website/Profil
- Share-Verwaltung erweitern (Archiv, Einladungen, Zähler)

**Phase 3 — Rest**
- Skill, Video, Challenge, Questline
- Einladungen `/join/:token`
- Private/verschlüsselte Shares
- OG-Bildgenerierung

---

## 14. Offene Entscheidungen

- [ ] `public`-Profile/Indexierung: standardmäßig aus?
- [ ] Account-Löschung: Links behalten (`owner_id null`) oder löschen?
- [ ] Challenge: Live-Beitritt oder Definition-als-Kopie (oder beides)?
- [ ] Payload-Limit: 256 KB ausreichend? Bilder in Storage?
- [ ] OG dynamisch ab Phase 1 oder erst Phase 2?
- [ ] Private/verschlüsselte Shares jetzt oder später?
- [ ] Kurzdomain / finaler Link-Host.

---

## 15. Dateien (Zielbild)

```text
frontend/src/services/share/
├── README - Share.md        ← dieses Konzept
├── shareService.js          ← API + Legacy-Workout
└── shareApi.js              ← Supabase-RPC-Wrapper

frontend/src/data/share/
└── shareKinds.js            ← Kind-Registry

frontend/src/pages/
└── SharePage.vue            ← generische Vorschau/Import-Seite

supabase/migrations/
└── YYYYMMDD_share_links.sql ← Tabelle, RPCs, RLS
```

---

## 16. Referenzen im Code

- `shareService.js` verweist im Header auf dieses Dokument.
- `SharePage.vue` verweist im Header auf dieses Dokument.
- `AI-README.md` verweist in §7 auf dieses Konzept.
