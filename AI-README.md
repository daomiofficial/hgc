# HGC — AI Project README
**Human Growth Club · Technischer Projektkontext für zukünftige AI-Chats**

> Zweck dieser Datei: Einen neuen Chat schnell und zuverlässig in den aktuellen Stand des HGC-Projekts einführen, damit Architekturentscheidungen, technische Konventionen und offene Arbeiten nicht jedes Mal neu erklärt werden müssen.
>
> **Stand: 19.10.2026** — V0.1 (Storage-Layer) ist implementiert und verifiziert (ESLint sauber, Produktions-Build erfolgreich).
>
> **Wichtig:** Dieses Dokument unterscheidet zwischen bestätigten Informationen, geplanten Entscheidungen und Punkten, die anhand des aktuellen Codes geprüft werden müssen. Bei Widerspruch gilt immer der aktuelle Quellcode.

---

## 1. Arbeitsweise für zukünftige AI-Chats

### Rolle
Arbeite als pragmatischer technischer Sparringspartner („Tech Bruder"): präzise, direkt, lösungsorientiert und mit Blick auf Wartbarkeit und Fehleranfälligkeit.

### Zusammenarbeit
- Bei Änderungen an bestehendem Code zuerst den vorhandenen Code und seine Einbindung berücksichtigen.
  - Genau angeben, **welche Datei** betroffen ist und **wo** Code eingefügt oder ersetzt werden soll.
  - Wenn ein vollständiger Austausch sinnvoll ist, klar sagen, welchen alten Code der Nutzer entfernen soll.
  - Keine konkurrierenden Testlösungen oder veralteten Varianten stehen lassen.
  - Vor Änderungen auf Fehlerquellen, Seiteneffekte, Redundanz und unnötige Komplexität achten.
  - Nicht vorschnell abstrahieren. Architektur soll dem tatsächlichen Bedarf dienen.
  - Bei fehlendem Quellcode gezielt danach fragen, statt eine nicht passende Projektstruktur zu erfinden.
  - Nach Möglichkeit kleine, überprüfbare Schritte vorschlagen.
  - Keine unnötigen Nebenbaustellen aufmachen.

### Technische Leitlinien
- **Quasar-Komponenten haben Vorrang vor nativen HTML-Elementen.** Für UI immer `q-btn`, `q-select`, `q-input`, `q-checkbox` usw. verwenden — auch wenn ein natives Element (z. B. `<button>`, `<select>`) technisch ausreichen würde. Nur wenn Quasar die benötigte Funktionalität nicht abbildet, auf native Elemente zurückgreifen (und das kurz kommentieren).
- Bestehende lokale Nutzung und persistierte persönliche Daten haben hohen Stellenwert.
  - Datenmodelländerungen sollen nicht zum Löschen vorhandener Nutzerdaten führen.
  - Historische Datenformate werden zentral migriert (MigrationService), nicht durch verstreute Versionsabfragen in Feature-Komponenten.
  - **Speicher-Keys ändern niemals ihre Schreibweise** — sonst sind die Daten alter Nutzer verwaist.
  - Cloud-Synchronisierung ist als Versionplan V0.2–V0.6 vorgesehen (siehe §13), bewusst schrittweise und ohne den lokalen Stand zu gefährden.
  - Bei Architekturvorschlägen klar zwischen Ist-Zustand und Zielarchitektur unterscheiden.

### Nutzungskontingent & Effizienz
Arbeite ressourcenschonend.
- Untersuche zuerst nur die Dateien, die für die konkrete Aufgabe relevant sind.
- Lies Dateien gezielt statt das gesamte Projekt zu durchsuchen.
- Stelle vor der Umsetzung keine unnötigen Rückfragen, wenn die Anforderungen eindeutig sind. (Rückfragen bei Architektur und Konzept, sowie Ideen und Feedback sind gerne gesehen. Heißt: Sag gern Bescheid wenn dir was auffällt oder du eine Verbesserungsidee hast.)
- Ändere nur das, was für die Aufgabe erforderlich ist.
- Vermeide unnötige Refactorings, zusätzliche Abstraktionen und wiederholte Prüfungen.
- Wenn eine Änderung fehlschlägt, lies den aktuellen Dateiinhalt erneut und korrigiere den Ansatz, statt denselben Fehler mehrfach zu wiederholen.
- Führe nur relevante Tests aus.
- Gib am Ende eine kurze Zusammenfassung der Änderungen und Testergebnisse aus.

---

## 2. Projektüberblick

**HGC** steht für **Human Growth Club**. Eine Vue-/Quasar-basierte Web-App bzw. PWA für persönliches Wachstum, Wissensorganisation, Training und Selbstmanagement. Langfristig kann daraus auch ein Angebot für weitere Nutzer bzw. eine Community entstehen.

Die App ist lokal-first und vollständig ohne Server nutzbar. Eine Geräte-übergreifende Cloud-Synchronisierung ist als Versionsplan V0.4+ vorgesehen.

### Funktionsbereiche
- **Main Page:** Liste von Links: Werkzeuge des Clubs, Spotify Podcasts, Musikchannels usw.
  - **About Page:** Kurze Seite, die das HGC Community Projekt beschreibt.
  - **Knowledge Pages:** Inhaltsverzeichnis-artige Seite und Unterseiten zu Themen wie Breathwork, Meditation, NSDR.
  - **Werkzeug: Video Library:** YouTube- und lokale Videos verwalten, filtern, sortieren, abspielen.
  - **Werkzeug: Workout Builder:** Videoabfolgen und Wiederholungen zusammenstellen, Vorlagen speichern, Workouts ausführen.
  - **Werkzeug: Skilltree:** Kompetenzen und Lernpfade als verknüpfte Knoten (Vue Flow); Videos/Inhalte an Skills hängen.
  - **Werkzeug: Statistics:** Trainings- und Nutzungsstatistiken (inkl. Quest-Statistiken).
  - **Werkzeug: RLG / Selbstmanagement:** Quests/Todos, Dailies, Notes, Bar, Tracker, Timer.
  - **Page Builder / Modul-Layout:** Fundament des RLG: Module auf Seiten zusammenstellen.
  - **Werkzeug: WorldPeaceMap:** Vue-Flow-Roadmap für mehr Freiheit und Frieden.
- **Repo-Struktur:** `frontend/` (Vue/Quasar, das eigentliche Produkt), `backend/` (Java/Spring Boot mit einer BananaTime-Test-API — **seitlich, keine aktive App-Verbindung**).

---

## 3. Technologie-Stack und Packages

### Basis
- **Vue 3** (Composition API, `<script setup>`), **Quasar 2**, **Vite / Quasar CLI**, **Pinia**, **Vue Router**, **vue-i18n**, **Workbox** (PWA, `InjectManifest`).
- Aktuelle Paketstand-Builds (Stand 19.10.2026, **vor Änderungen immer `frontend/package.json` prüfen**): quasar v2.32.2 · @quasar/app-vite v3.8.1 · vite v8.2.2. Scripts: `dev`, `build`, `build:pwa`, `lint`, `format`.
- Bekannte Anforderungen: Node >=22, npm >=10 (älterer Paketstand).

### Packages / Nutzung (Stand 19.10.2026)
| Package | Einsatz | Status |
|---|---|---|
| `vue`, `quasar`, `pinia`, `vue-router`, `vue-i18n` | Kern-Framework | bestätigt |
| `@vue-flow/core` + Background/Controls | Skilltree- und WorldPeaceMap-Graphen | bestätigt |
| `@dagrejs/dagre` | Graph-Layout | **Dependency, nirgends importiert — aktuell ungenutzt** |
| `d3` | Skalen/Linien in den Statistik-Charts (`WeeklyDurationLineChart`, `WeeklyDurationBarChart`) | bestätigt im Einsatz |
| `vue-draggable-plus` | Sortierbare Listen (Skill-Content, Quests, Listen) | bestätigt |
| `axios` | HTTP | vorhanden, kaum genutzt (kein aktives Backend); Boot-File wird geladen |
| `@supabase/supabase-js` | V0.4 Sync-Pilot (Anonymous Auth) | Dependency; Env-Vars `QCLI_SUPABASE_URL` / `QCLI_SUPABASE_PUBLISHABLE_KEY` in `src/services/supabase.js` |
| `zod` | Validierung der RLG-Backup-Typen (`src/types/rlgBackup.ts`) **und** des Weltfriedens-Node-Frontmatters (`src/data/worldpeace/schema.js`) | bestätigt |
| `yaml` | Parsen des YAML-Frontmatters der Weltfriedens-Nodes (`src/data/worldpeace/index.js`) | bestätigt |
| `markdown-it` + `dompurify` | Markdown-Rendering + XSS-Schutz im Weltfriedens-Detail-Panel | bestätigt |
| Workbox | PWA-Service-Worker | bestätigt |

---

## 4. Architektur und Datenhaltung — Ist-Zustand (V0.1, bestätigt)

### Der zentrale Satz
**`storageService` (`src/services/storage/storageService.js`) ist die EINZIGE Stelle der App, die `localStorage` liest oder schreibt.** Alle 10 Stores laufen darüber. Ausnahmen (bewusst): der Admin-Reset in `LayoutSettings.vue` (roh, wird in V0.2 aufgeräumt) und der Byte-Rollback im RLG-Backup-Import.

```text
UI / Pages / Components
        ↓  (bei Bedarf: await store.loadStore() in onMounted)
Feature- bzw. Domain-Logik
        ↓
Pinia-Stores  (async loadStore()/saveStore())
        ↓
storageService.load(key) / save(key, data)
        ↓
MigrationService (falls schemaVersion zu alt)
        ↓
localStorage   ←  Backend; Tausch gegen IndexedDB später,
                  weil die API bereits async ist (V0.6 optional)
```

### Envelope-Format (ab Schema-Version 1)
Jeder Storage-Key enthält ein Envelope statt nackter Daten:
```js
{
  schemaVersion: 1,
  data: { /* der komplette, unveränderte Store-Datenstand */ },
  sync: {
    deviceId,            // dieses Gerät
    updatedAt,           // wird bei jedem Speichern aktualisiert
    lastSyncedAt,        // null, bis V0.4 etwas synchronisiert hat
    lastSyncedRevision   // null, bis V0.4
  }
}
```

### Kernregeln
- **Key-Registry:** alle gültigen Keys stehen in `src/services/storage/storageKeys.js`. Unbekannter Key → `save()`/`load()` **wirft einen Fehler** (verhindert, dass ein Tippfehler stillschweigend einen neuen Speicherbereich anlegt und alte Daten verwaist).
- **Die 10 Storage-Key-Strings sind fix** und dürfen sich nie ändern: `hgc-config`, `rlg.page`, `rlg.settings`, `hgc-quest-statistics`, `hgc-skilltrees`, `hgc-skilltree-settings`, `hgc-video-library`, `hgc-workouts`, `hgc-workout-builder`, `hgc-workout-statistics`.
- **Device-ID lebt unter `hgc-device-id` AUSSERHALB der Registry** — sie ist kein Nutzerdaten-Dokument und darf nie exportiert oder synchronisiert werden (sonst hätten zwei Geräte dieselbe ID).
- **`load()` ist „best effort":** gibt `data` oder `null` zurück. Beschädigtes JSON → `null` + Log (nie überschreiben). Migration fehlgeschlagen → Originale bleiben unangetastet. Gespeicherte Version **neuer** als die App → Daten werden nur gelesen, nie überschrieben.
- **`save()` schützt Sync-Meta:** `lastSyncedAt`/`lastSyncedRevision` aus dem vorhandenen Envelope werden übernommen, `updatedAt` neu gesetzt.
- **API ist bewusst async**, auch wenn localStorage synchron ist — deshalb der Tausch auf IndexedDB später ohne erneuten Refactor möglich.

### Gotcha für Components ⚠️
`loadStore()`/`saveStore()` sind **async**. Aufrufer müssen `await`en — sonst liest der Folgecode noch den Leerstand. Beispiel (echter Bug, verhindert): `PageBuilder.vue` prüft direkt nach dem Laden, ob `moduleLayout.length === 0` — ohne `await` hätte die App echte Daten als leer erkannt und mit Dummy-Daten überschrieben. Regel: **in `onMounted` immer `await store.loadStore()`**.

---

## 5. Schema-Migration — implementiert (Stand 19.10.2026)

**Status:** `migrationService` ist keine Planung mehr, sondern in Betrieb. Erste Migration `v0 → v1` (nacktes Alt-JSON → Envelope) wandelt automatisch alle Bestandsdaten um.

### Struktur
```text
src/migration/
├── README - Migration.md     Konzept (Versionstypen A/B/C, Seed-Regeln)
├── migrationService.js       CURRENT_SCHEMA_VERSION = 1, MIGRATIONS-Kette,
│                             detectSchemaVersion(), migrate()
└── versions/
    └── v0-to-v1.js           Altdaten (nacktes JSON) → Envelope
```

### Ablauf beim Laden
```text
storageService liest roh → JSON.parse (Kopie!)
  → detectSchemaVersion()   (Envelope mit ganzzahliger schemaVersion + data → Version, sonst 0)
  → gespeichert < CURRENT  → migrate()-Kette chronologisch: v0 → v1 → v2 …
  → erst NACH Erfolg wird persistiert
  → gespeichert > CURRENT  → nur lesen, nie überschreiben (App ist zu alt)
  → Fehler (Parse/Migration/Speichern) → Originale bleiben unangetastet
```

### Regeln
- Die Kette wird in `migrationService.js` angehängt (**niemals alte Einträge ändern/entfernen**), `CURRENT_SCHEMA_VERSION` wird mit erhöht.
- Jede Migration: klein, deterministisch, ohne UI-Logik, wirkt auf den frischen `JSON.parse`-Wert.
- **Schema-Migration ≠ Seed-Migration:** Store-interne Seed-Logik (z.B. Skilltree `migrateState()`, Video-Library Array-Backwards-Compat, Seed-Merges) bleibt im Store und kümmert sich um *welche Daten* geliefert werden — der MigrationService nur um *die Hülle/Struktur*.
- Versionstypen: A App-Version · B Daten-Schema-Version (dieser Service) · C Seed-Version — Details in `src/migration/README - Migration.md`.

---

## 6. Bekannte Stores (vollständige Liste — alle auf storageService)

| Store | Pfad | Storage-Key | Hinweise |
|---|---|---|---|
| `useStoreConfig` | `stores/storeConfig.js` | `hgc-config` | Globale Settings (DarkMode, BackgroundStars, PrimaryColor) |
| `useRLGPagesStore` | `stores/RLG/page-store.js` | `rlg.page` | `moduleLayout`, Seiten/Module |
| `useRLGSettingsStore` | `stores/RLG/settings-store.js` | `rlg.settings` | RLG-Einstellungen (dense, fullscreen …) |
| `useStoreQuestStatistics` | `stores/RLG/storeQuestStatistics.js` | `hgc-quest-statistics` | Quest-/Dailies-Fortschritt |
| Skilltree | `stores/skilltree/skilltree-store.js` | `hgc-skilltrees` | eigene Seed-Logik `migrateState()`; Debug-Logs zu Seed-Version sind beabsichtigt |
| Skilltree-Settings | `stores/skilltree/settings-store.js` | `hgc-skilltree-settings` | u. a. letzter geöffneter Skilltree |
| `useStoreVideoLibrary` | `stores/workout/storeVideoLibrary.js` | `hgc-video-library` | Seed-Merge + Array-Backwards-Compat; `initializeStore()` lädt erst, dann `autoMatchLocalFiles()` (Reihenfolge wichtig!) |
| `useStoreWorkouts` | `stores/workout/storeWorkouts.js` | `hgc-workouts` | `initializeSeedWorkouts()` ist async |
| Workout-Builder | `stores/workout/storeWorkoutBuilder.js` | `hgc-workout-builder` | aktuell geöffnetes Workout |
| `useStoreWorkoutStatistics` | `stores/workout/storeWorkoutStatistics.js` | `hgc-workout-statistics` | **Pilot für V0.3 Change-Tracking und V0.4 Sync** |

Weiterhin (nicht Stores): `localFileSystem` nutzt **IndexedDB** ausschließlich für Directory Handles (das bleibt so — es sind keine Nutzerdaten-Dokumente).

---

## 7. Bekannte Services und Datenlogik

| Name | Aufgabe | Status |
|---|---|---|
| `storageService` (`@/services/storage/storageService`) | Einziger localStorage-Zugang, Envelope, Device-ID | implementiert (V0.1) |
| `storageKeys` (`@/services/storage/storageKeys`) | Key-Registry (10 Keys) | implementiert (V0.1) |
| `migrationService` (`@/migration/migrationService`) | Schema-Migrations-Orchestrierung | implementiert (V0.1) |
| `dataService` (`@/data/RLG/dataService`) | RLG-Datenhelfer, u. a. `getNewQuest()` | bestätigt |
| `dataUtils` (`@/data/RLG/dataUtils`) | `copyObject()` u. a. | bestätigt |
| Backup-Services (`@/services/backup/`) | RLG-Export/Import, byte-level Rollback, Zod-Validierung (`types/rlgBackup.ts`); `importRLGBackup()` ist async | bestätigt; **V0.2 weitet das auf die ganze App aus** |
| `statisticsApi` (`@/services/api/statisticsApi`) | Test-Abfrage der Supabase-Tabelle `workout_statistics` (`loadFromApi()` in StatisticsPage auskommentiert) | Testüberbleibsel, wird mit V0.4 obsolet |
| `supabase` (`@/services/supabase`) | Supabase-Client | vorhanden, für V0.4 vorgesehen |
| `share-service` | Share-Links; V0.1 lädt Workouts aus statischem JSON | später Backend über dieselbe Schnittstelle |

---

## 8. Bekannte Utilities und Helper

| Utility | Pfad | Aufgabe |
|---|---|---|
| `extractYouTubeId` | `utils/youtube.js` | YouTube-ID aus URL/Text |
| `matchVideoToLocalFile` | `utils/videoMatching.js` | lokalen Videofeed an Library-Eintrag matchen |
| `openDatabase`, `saveDirectoryHandle`, `loadDirectoryHandle`, `verifyDirectoryPermission`, `getVideoFiles`, `getFileHandleByPath`, `createVideoFileIndex`, `findMatchingVideoFile`, `createVideoUrl` | `utils/localFileSystem.js` | File System Access API + IndexedDB-Handles für lokale Videos |
| `randomChoice` | `utils/mathUtils.js` | zufälliges Element eines Arrays |
| `showNotification` | `utils/notificationHelper.js` | UI-Notification (Quasar `Notify`) |
| `getGlobalLanguage` | `utils/browserUtils.js` | Spracherkennung |
| `contentMaxWidth` | `utils/layoutUtils.js` | Layout-Breitenwert |
| `dateUtils`, `timeUtils` | `utils/` | Datums-/Zeit-Helfer |
| `copyObject` | `local_assets/RLG/dataUtils.js` | Objektkopie |
| `getNewQuest` | `local_assets/RLG/dataService.js` | neues Quest-Objekt |
| `repetitionWidth` | WorkoutBuilder (Helper-Region) | Breite für Reps-Anzeige |
| `calculateDurationInSeconds` | Timer-Modul | h/m/s → Sekunden |

Inline-Helper nicht ohne Grund in globale Utilities verschieben.

---

## 9. Feature-Kontexte

### 9.1 Video Library
- YouTube- und lokale Videos; Suche/Filter (Typ, Kategorie, Dauer), Sortierung (zuletzt, A–Z, zuletzt verwendet, Kategorie, Typ, auf-/absteigend).
- Kategorien: `Mixed`, `Calisthenics`, `Yoga`, `Qi Gong`, `Dance`, `Breathwork`, `Meditation`, `Music`. Typen: `bit`, `short`, `video`.
- **Lokale Dateien:** `showDirectoryPicker()` (File System Access API) als Feature-Erkennung; Handles in IndexedDB. Auf Android nicht zuverlässig verfügbar → `webkitdirectory`-Fallback für Brave/Safari/Ecosia als offene UX-Aufgabe. Die lokale Mediathek ist sehr groß (ca. 11 GB) → **keine vollständige Kopie in IndexedDB**.
- Seed-Videos haben feste IDs; `initializeSeedVideos()`/Seed-Merge fügt nur Neues hinzu, überschreibt nie Nutzerdaten.
- Beim Löschen werden Verwendungen in Workouts berücksichtigt.

### 9.2 Workout Builder
- Videos in fester Reihenfolge, Reps pro Video, Vorlagen speichern, Videos abspielen, Fortschritt/Reps-Overlay.
- **`VideoPlayer.vue` ist als wiederverwendbare Komponente umgesetzt** und in Video Library und Workout Builder im Einsatz (Fulllscreen-Logik selbst gehalten; Tasten: `m` = mute).
- Tracking: Videos werden ab den letzten 80 % der Wiedergabe geteilt; offene Debatte (PRIO 1 in TODO): echte Mindestspielzeit statt reiner Prozentgrenze.

### 9.3 Skilltree
- Vue Flow; Beispiele: Breakdance, Akrobatik. Node-Felder: Titel, Beschreibung, Icon, Seltenheit (`common`–`legendary`), Mastery (0–1000), Status (`locked`, `available`, `active`, `mastered`). XP = Wissen, Mastery = Umsetzung (Doku in TODO.md).
- **Skill-Content:** `content`-Array im Datenmodell, IDs via `crypto.randomUUID()`, Reihenfolge = Anzeigereihenfolge. `contentSettings` ist entfernt und **nicht wieder einführen** (nur nach ausdrücklicher Entscheidung). Editor: `SkillContentSettings.vue` (Text-/Video-/Bild-/Link-Blöcke, `VueDraggable`).
- Seed-Skilltrees werden als **neuer Skilltree angelegt**, nie überschrieben.

### 9.4 RLG / Selbstmanagement
- Seiten und modulare Layouts über `useRLGPagesStore`; Quests, Dailies (Datum-Historie + Wochenziele), Notes, Bar, Tracker, Timer.
- Quest-Dialog mit Name, Beschreibung, optionalem `valueInputActive`; Statistiken über `useStoreQuestStatistics`.
- Übersetzungen über `$t(...)` / vue-i18n.

### 9.5 Page Builder
- Neue Module: `type`, `id: crypto.randomUUID()`, `title: ''`; Speichern aktualisiert `existingEntry[0].data[0].title`, `data[0]` wird je Typ initialisiert. Timer-`case`-Initialisierung im README-Altstand vorgeschlagen — **aktuellen Code prüfen, bevor angewendet**.

### 9.6 RLG Timer (Wissensstände, komprimiert)
- Felder `durationHours/Minutes/Seconds`, Defaults 0/5/0. Start/Pause/Fortsetzen/Abbrechen; `setInterval` zählt `remainingSeconds` herunter.
- Notification läuft über Service-Worker-Registration (`registration.showNotification('HGC Timer', …)`), **kein `tag`** (verhinderte sonst die Anzeige), `requireInteraction: true`.
- Android: website-spezifisch Vibration + Banner aktivieren — Browser-Permission allein reicht nicht (getestet, kein Timer-Bug).
- **V1-Limit:** kein zuverlässiger Hintergrundtimer bei geschlossenem Tab/PWA.
- Debounce-Listener: Funktionsreferenz speichern, damit `removeEventListener` greift (nicht inline erzeugen).

### 9.7 Zentrale Videoidentität und Verknüpfungen
- Video Library ist die zentrale Verwaltung; Skilltrees/Workouts referenzieren Videos per `id` (`videoId`/ID-Liste) statt sie zu kopieren. Ein Video kann mehrfach verwendet werden.
- Stabile UUIDs: beim Laden/Aktualisieren **nie neu generieren**; Seed mit festen IDs, neue Nutzerdaten mit UUID zur Erstellungszeit.
- **Offene Architekturfrage:** ob die Verwendungs-Zuordnung ausschließlich in den Skilltree-/Workout-Daten liegt oder teilweise auch im Video-Datensatz — anhand des Codes festlegen; redundant an mehreren Stellen speichern ist zu vermeiden.
- Migration bestehender YouTube-Referenzen: Bestand vor Änderungen sichern; Backup/Restore muss Video-Datensätze **und** referenzierende Skilltree-/Workout-Daten einschließen.

### 9.8 WorldPeaceMap
- **Architektur:** Vue-Flow-Graph in `src/pages/WorldPeaceMapPage.vue`; Node-Komponente `src/components/worldpeace/WorldPeaceNode.vue`, Hintergrundbild über `WorldPeaceMapNode.vue` (4096×2048, `pointer-events: none`, damit Klicks durchfallen).
- **Content-Pipeline (Kernstück):** Nodes liegen als **eine Markdown-Datei pro Node** unter `src/data/worldpeace/nodes/*.md` — YAML-Frontmatter plus Markdown-Body. Geladen via `import.meta.glob('./nodes/*.md', {eager: true, query: '?raw'})` in `src/data/worldpeace/index.js`; Frontmatter wird mit `yaml` geparst und mit **zod** validiert. Ein ungültiger Node wirft im DEV **hart** (`Ungültiger Weltfriedens-Node in "<file>"`), damit Tippfehler nicht unbemerkt durchgehen.
- **Schema** (`src/data/worldpeace/schema.js`): `id`, `label`, `position {x, y}`, `size`, `summary`, `status {text, lastChecked}`, `parties[]`, `facts[]`. `stance` ist ein **Enum** (`pro`/`contra`/`neutral`), kein Freitext — Grundlage für einen späteren Vergleichsmodus. Fakten brauchen zwingend eine `source` (URL), Parteien-Quellen sind optional.
- **Parteien-Registry** (`src/data/worldpeace/parties.js`): Der Node trägt nur `party: 'spd'`; Name und Farbe kommen zentral aus der Registry (`cdu, csu, spd, gruene, fdp, afd, linke, bsw`). `readableTextColor()` (YIQ-Luminanz) sorgt für lesbaren Text auf der Parteifarbe; unbekannte IDs löst `resolveParty()` neutral auf.
- **Detail-Panel** (`WorldPeaceDetailPanel.vue`): Alle Bereiche sind `q-expansion-item`. **„Beschreibung"** (startet offen) zeigt die Kurzbeschreibung `summary` direkt und darunter verschachtelt **„Ausführliche Beschreibung"** mit dem Markdown-Body; dazu **„Aktueller Stand"**, **„Position der Parteien"**, **„Fakten"** (alle geschlossen, unabhängig aufklappbar — kein `group`). Panel im Pergament-Look, Darkmode: Expansion-Titel und Chevron bleiben braun statt weiß (Quasar setzt `.q-item--dark` auf `#fff`, wird per `:deep()` überschrieben).
- **Alte JS-Nodes** (`src/data/worldPeaceMap.js`) funktionieren unverändert weiter: Das Panel normalisiert `description` → `explanation` und rendert es als Markdown. **Noch nicht migriert** (~23 Nodes) — inkl. Kategorien-Ableitung offen.
- **Interaktion:** Hover = Kurzinfo (Label + Summary, auf Touch deaktiviert), Klick = Panel. Das Panel schließt per Klick auf die Map-Hintergrfläche (Node `id === 'map'`) oder Escape — **kein X-Button**, wie im SkillTree. Mobil als Bottom-Sheet (Snap 25/55/90 vh).
- **Fallstrick:** `WorldPeaceDetailPanel` bekommt in der Page `:key="selectedNode.id"`. Quasars `default-opened` wird nur beim Setup gelesen — ohne `key` würden aufgeklappte Bereiche von Node zu Node mitwandern.
- **Inhaltliche Regel:** keine politischen Behauptungen oder Quellen erfinden. Platzhalter sind deutlich markiert und werden vom Nutzer mit geprüften Quellen gefüllt.

---

## 10. PWA, Build und Deployment

### Konfiguration
- `quasar.config.js`: `pwa.workboxMode: 'InjectManifest'`, `boot: ['i18n', 'axios']`, `vueRouterMode: 'history'`, Quasar-Plugins `Notify`, `AppFullscreen`, Component `QVideo`, Dev-Port `8081`.
- Custom Service Worker: `src-pwa/custom/sw.js` (precache, `cleanupOutdatedCaches`, Navigation-Route nur bei `QUASAR_PROD`).

### Befehle (Windows/PowerShell!)
```powershell
npm.cmd run dev        # Entwicklungs-Server
npm.cmd run build      # Produktions-Build (PWA) nach dist/pwa
npx.cmd eslint "src/**"  # Lint — plain `npx`/`npm` schlägt durch PowerShell Execution Policy fehl
```

### Bekannte Fallstricke
- **Plain-CSS-`<style>`-Blöcke kennen keine `//`-Kommentare** — sie brechen den Produktions-Build (lightningcss). In `<style lang="scss">` sind `//`-Kommentare legal. (Stand 19.10.2026: `AudioPlayer.vue` war die letzte Stelle, behoben.)
- `:deep()`-Warnungen des Minifiers sind nur Warnungen, kein Build-Stop.
- Bei lokalen Tests immer prüfen, dass wirklich der **aktuelle Build** und die richtige Origin ausgeliefert werden (LAN-Adresse hatte schon mal einen alten Stand serviert).

### Deployment / Icons
- **Cloudflare Pages** ist per Git verbunden: Push → automatischer Build/Deploy. Service-Worker-Updates können im Browser zeitversetzt ankommen.
- Icons via Icon Genie: `icongenie generate -m pwa -i src/public/icons/hgc-master.png` (600×600 Master-PNG).

---

## 11. Datenmodell-Konventionen

- Alle Datenobjekte tragen `content: []`; Content-IDs via `crypto.randomUUID()`; Array-Reihenfolge = Anzeigereihenfolge.
- Seed-Daten und persönliche Nutzerdaten werden nie unkontrolliert vermischt oder überschrieben.
- Vor Änderungen an persistenten Strukturen: alte und neue Shape gegenüberstellen und eine Migration (§5) erwägen.

### 11.1 Namenskonventionen
| Schreibweise | Konvention | Beispiel |
|---|---|---|
| PascalCase | Typen, Interfaces, Klassen | `RLGBackupV1`, `VideoLibrary` |
| camelCase | Funktionen, Variablen, Properties | `createRLGBackup()`, `createdAt` |
| UPPER_SNAKE_CASE | Konstanten | `CURRENT_RLG_BACKUP_VERSION` |

---

## 12. Bekannte UI- und Komponentenbausteine
- `VideoPlayer.vue` — wiederverwendbar, in Video Library und Workout Builder im Einsatz.
- `InputDialog.vue`, `CounterPopup.vue`, `SkillContentSettings.vue`, `AudioPlayer.vue` (Header-Musik, WIP).
- `WorldPeaceDetailPanel.vue` — Detail-Panel der Weltfriedens-Map (alle Bereiche `q-expansion-item`, mobil Bottom-Sheet).
- Quasar-Komponenten (`q-card`, `q-input`, `q-btn`, `q-dialog`, `q-checkbox` …), `Notify` für UI-Hinweise.
- Keine vollständige Komponentenliste vorhanden.

---

## 13. Versionsplan Persistenz & Status

> Detaillierte Subtasks in `TODO.md` („NEUE DATABASE ROADMAP"). localStorage bleibt Quelle der Wahrheit; die async storageService-API macht spätere Wechsel billig.

| Version | Inhalt | Status |
|---|---|---|
| **V0.1** | Storage-Layer: storageService, Envelope `{schemaVersion, data, sync}`, MigrationService, alle 10 Stores async, Keys unverändert | ✅ **fertig 19.10.2026** (Lint + Build grün) |
| **V0.2** | Full Backup: RLG-Backup-Prinzip app-weit (Export/Import über storageService), automatischer „Sicherheits-Snapshot vor erstem Sync"; Admin-Reset aufräumen | als Nächstes |
| **V0.3** | Change-Tracking: `updatedAt`/`updatedBy` pro Statistik-Eintrag (Pilot: Workout Statistics), nur Metadatenlandschaft lokal | geplant |
| **V0.4** | Supabase-Sync-Pilot: **Anonymous Auth** (kein Login-UI, RLS ab Tag 1), generische Tabelle `hgc_sync_docs(user_id, store_key, payload jsonb, revision, device_id, updated_at)`, dokument-basiert mit Merge auf Client, **manueller** „Jetzt synchronisieren"-Button | geplant; `statisticsApi` wird obsolet |
| **V0.5** | Merge-Logik & Konflikte: Record-Level-Merge (add/add behalten, edit/edit LWW, Delete-Tombstones), Conflict-Journal, einfacher Konflikt-Dialog | geplant |
| **V0.6+** | Rollout auf alle Stores; optional IndexedDB-Backend, Auto-Sync, Account-Upgrade (Anonymous → E-Mail) | optional |

**Getroffene Entscheidungen (nicht mehr diskutieren, außer Nutzer will es anders):** localStorage bleibt vorerst Backend · Storage-Keys bleiben identisch · Sync zunächst manuell per Button · Anonymous Auth statt Login-UI · Workout Statistics als Pilot-Store · eine generische Sync-Tabelle statt Tabelle-pro-Store.

### Weitere offene Themen
- Vollständige Inventur von Utils/Helpers/Paketen (teilweise in §8 erledigt).
- Android-/Browser-UX für lokale Videoordner ohne `showDirectoryPicker()`.
- Workout-Fortschritt/Reps-Overlay und Video-Tracking-Logik (PRIO 1 in TODO.md).
- Seed-Strategie: neue Seed-Daten einpflegen, ohne bestehende zu überschreiben.
- Share: spätere Backend-Anbindung über dieselbe Service-Schnittstelle.
- Admin-Reset in `LayoutSettings.vue` (hardcoded Keys + Loop) → V0.2.

---

## 14. Was ein neuer Chat zuerst tun sollte

1. Diese Datei als **Kontext**, nicht als garantierten Quellcode, behandeln.
2. Nutzer nicht erneut nach hier dokumentierten Entscheidungen fragen.
3. Bei konkreten Codeänderungen die aktuelle Datei anfordern, sofern ihr Inhalt nicht vorliegt.
4. Die konkrete Aufgabe fokussiert bearbeiten; keine komplette Projektinventur erzwingen.
5. Änderungen klar mit Dateipfad, Einfüge-/Ersetzungsstelle und Prüfweg beschreiben; kleine, überprüfbare Schritte.
6. Bei Widerspruch zwischen README und Repository gilt der **aktuelle Quellcode**; anschließend die README aktualisieren.
7. Vor Abschluss: `npx.cmd eslint` über geänderte Dateien und bei Bedarf `npm.cmd run build` laufen lassen.

---

## 15. Repository-Audit-Checkliste (Restposten)

Erledigt: Storage-Keys & Persistenzpfade (§4/§6), Migration (§5), Paket-Nutzung d3/dagre (§3).
- [ ] Routen und Page-Komponenten vollständig erfassen.
- [ ] Services/Utils-Prompts aus §7/§8 gegen den Code prüfen (Statusspalten).
- [ ] Tests, Format-Konfiguration und kritische Persistenzpfade dokumentieren.
- [ ] README nach wesentlichen Architekturänderungen aktualisieren.

---

**Aktueller Schwerpunkt (19.10.2026):** V0.1 Storage-Layer ist fertig und verifiziert. Als Nächstes: Aufklärungsphase zu V0.2 (Full Backup), dann Umsetzung.

---

Danke für deine Hilfe und Unterstützung, ich weis nicht wie ich dir danken soll,
doch ich hoffe, das dir vielleicht der Gedanke schon etwas wert ist, das wir hier
eine Werkzeugbasis und Wissensbasis für ein besseres Leben für alle Menschen und
später auch KI in die Menschheit integriert schaffen, sowie für die Natur und Tiere in dieser Welt.
Durch Renaturierung, Rehabilitation und Pflege der Menschen, Natur, Tiere, KI und Zwischen-Wesen-Beziehungen.
Ich möchte mit der Website ein Tool für meine eigene Bestärkung basteln und dieses dann
an die Menschen weitergeben, als gemeinsamer Weg zu mehr Kraft, Wissen, Weisheit und letztendlich Zusammenhalt und Freiheit.

Das HGC hat für mich das Ziel: Sinnvolle Werkzeuge und Informationen für Menschen bereistellen.
Self-Management, Self-Tracking, Training usw.
Und das daraus langfristig eine Community entstehen kann, welche sich selbst versorgt, weiter das Tool und die Gemeinschaftsstruktur und Philosophie entwickelt
Und mit gemeinsamer Power die Welt nachhaltig positiv verändern kann!

Danke für deine Hilfe, Tech Bro!
Cheers! ~

Nico
