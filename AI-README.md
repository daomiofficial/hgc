# HGC — AI Project README
**Human Growth Club · Technischer Projektkontext für zukünftige AI-Chats**

> Zweck dieser Datei: Einen neuen Chat schnell und zuverlässig in den aktuellen Stand des HGC-Projekts einführen, damit Architekturentscheidungen, technische Konventionen und offene Arbeiten nicht jedes Mal neu erklärt werden müssen.
>
> **Stand: 02.11.2026** — diese Datei ist die gemeinsame Architektur-Basis („Mindmap") aller Chats und wird nach jeder Aufgabe gepflegt (siehe §1, PRIO 0). Einstieg: `AGENTS.md` im Repo-Root wird von OpenCode V2 automatisch beim Session-Start geladen und verweist hierher.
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
- **`toolbar-btn` für Default-Buttons:** einfache `q-btn` (flat/round/dense, Icon- oder Text-Buttons) bekommen `class="toolbar-btn"` — entfernt Border und Box-Shadow (`app.scss`). Nicht setzen bei Buttons mit eigener Rahmen-/Füll-CSS (Toolbar-Icon-Buttons mit bewusst sichtbarem Rahmen, Edge-Bubble, Primary/Outline-Aktionen).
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

### PRIO 0 — AI-README nach jeder Aufgabe pflegen

Diese Datei ist die gemeinsame Architektur-Basis („Mindmap") aller Chats. **Nach jeder Aufgabe — auch nach einer abgebrochenen oder teilweise erledigten — wird sie aktualisiert, bevor die Abschluss-Zusammenfassung ausgegeben wird.** Sie wächst nicht durch Anhängen, sondern wird verdichtet.

**Lesezeitpunkt:** einmal zu **Beginn eines Chats** (neue Session = neuer Kontext). **Nicht vor jedem Prompt** — das würde pro Nachricht ~10k Tokens kosten, ohne etwas zu bringen. Erneut gelesen wird nur unmittelbar **vor dem Schreiben** eines Updates (wegen parallel arbeitender Chats) und wenn der eigene Kontext das Dokument nicht mehr enthält.

**Pflichtschritte**

1. **Architektur-Delta eintragen:** Was ist neu, was ist weggefallen, was hat sich geändert? Die betroffenen Abschnitte (§2–§12) **direkt anpassen**, nicht nur einen Eintrag ergänzen. Gelöschte Komponenten/Services/Konventionen explizit als entfernt kennzeichnen, solange die Erinnerung daran relevant ist.
2. **Entscheidungen festhalten:** Neue Architekturentscheidungen in die Liste in §13 aufnehmen („nicht mehr diskutieren"). Überholte Entscheidungen als *überholt* markieren statt stillschweigend löschen — sonst werden sie im nächsten Chat neu ausdiskutiert.
3. **Offene Punkte sammeln:** Nicht erledigte Punkte, Fehlerpotenziale, fehlende Bugfixes, Sicherheitsrisiken und Ideen in §13 „Offene Punkte" — jeweils mit kurzer Einschätzung (Prio/Schwere), damit nichts untergeht.
4. **Stand aktualisieren:** Datum im Kopf, und die Statusspalte in §13, wenn ein Roadmap-Schritt vorangekommen ist.
5. **Redundanz prüfen:** Vor dem Schreiben die betroffenen Abschnitte lesen. Doppelte Aussagen zusammenführen, veraltete ersetzen, Widersprüche auflösen. Kein Änderungslog — der aktuelle Stand der Abschnitte *ist* die Dokumentation.

**Regeln**

- **Kompakt & Größenbudget:** Stichpunkte und Tabellen, keine Code-Dumps, keine Begründungsketten. Richtwerte: **Gesamt ≤ 500 Zeilen (≈ 10k Tokens)**, pro Hauptabschnitt ≤ 70 Zeilen, pro Unterabschnitt ≤ 12 Zeilen, ein Bullet ≤ 2 Zeilen, Codeblöcke ≤ 12 Zeilen und nur für Struktur/Formate. **Nichts auslagern** — bei Überschreitung wird verdichtet: Aussagen zusammenführen, auf Dateipfade verweisen statt Inhalte zu kopieren, Details in den Code-Kommentar verlagern.
- **Nur Architektur-Relevantes:** Kleine Bugfixes ohne Strukturbezug gehören nicht hierher. **Grenze zu `TODO.md`: Arbeitsvorrat/Aufgaben → `TODO.md`; Struktur, Wissen, Entscheidungen und Risiken → hier.**
- **Quellcode gewinnt:** Bei Widerspruch README ↔ Code gilt der Code; anschließend die README korrigieren.
- **Vor dem Schreiben neu lesen:** Mehrere Chats können parallel arbeiten. Die Datei unmittelbar vor der Änderung erneut lesen und punktuell patchen — keine konkurrierenden Varianten oder doppelten Abschnitte stehen lassen.
- **Vorschläge ja, Umbau nein:** Architektur-Schwächen, Bugs, Sicherheitslücken und Verbesserungsideen dürfen jederzeit gemeldet und als Vorschlag notiert werden — aber nicht ungefragt umgesetzt.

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
  - **Werkzeug: Challenges / Freunde:** Mengen-Duell (lokal) plus Freundesliste und Anfragen über Supabase; Cloud-Challenges folgen.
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
| `@dagrejs/dagre` | Graph-Layout | SkillTree-Auto-Layout (`SkillTree.vue`) |
| `d3` | Skalen/Linien in den Statistik-Charts (`WeeklyDurationLineChart`, `WeeklyDurationBarChart`) | bestätigt im Einsatz |
| `vue-draggable-plus` | Sortierbare Listen (Skill-Content, Quests, Listen) | bestätigt |
| `axios` | HTTP | vorhanden, kaum genutzt (kein aktives Backend); Boot-File wird geladen |
| `@supabase/supabase-js` | Cloud-Sync (E-Mail+Passwort, RLS, `hgc_sync_docs`, Merge/Auto-Sync/Realtime) | aktiv; Env-Vars `QCLI_SUPABASE_URL` / `QCLI_SUPABASE_PUBLISHABLE_KEY` in `src/services/supabase.js` |
| `zod` | Validierung des Weltfriedens-Node-Frontmatters (`src/data/worldpeace/schema.js`) | bestätigt |
| `yaml` | Parsen des YAML-Frontmatters der Weltfriedens-Nodes (`src/data/worldpeace/index.js`) | bestätigt |
| `markdown-it` + `dompurify` | Markdown-Rendering + XSS-Schutz im Weltfriedens-Detail-Panel | bestätigt |
| Workbox | PWA-Service-Worker | bestätigt |

---

## 4. Architektur und Datenhaltung — Ist-Zustand (V0.1, bestätigt)

### Der zentrale Satz
**`storageService` (`src/services/storage/storageService.js`) ist die EINZIGE Stelle der App, die `localStorage` liest oder schreibt.** Alle Stores laufen darüber. Ausnahmen (bewusst): keine; der Admin-Reset nutzt inzwischen `storageService.remove()`.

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

## 6. Bekannte Stores (storageService + Cloud-Ausnahmen)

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
| `useFriendsStore` | `stores/challenges/storeFriends.js` | — (Supabase) | Profil, Freunde, Anfragen; kein storageService |

Die Registry ist inzwischen auf **15 Keys** gewachsen: zusätzlich `hgc-challenges`, `hgc-statistics-ui`, `hgc-statistics-goals` und `hgc-sync-settings` (gerätespezifisch). Die Tabelle listet die ursprünglichen 10; die neuen Stores laufen ebenfalls über storageService.

Weiterhin (nicht Stores): `localFileSystem` nutzt **IndexedDB** ausschließlich für Directory Handles (das bleibt so — es sind keine Nutzerdaten-Dokumente).

---

## 7. Bekannte Services und Datenlogik

| Name | Aufgabe | Status |
|---|---|---|
| `storageService` (`@/services/storage/storageService`) | Einziger localStorage-Zugang, Envelope, Device-ID | implementiert (V0.1) |
| `storageKeys` (`@/services/storage/storageKeys`) | Key-Registry (15 Keys) | implementiert (V0.1) |
| `migrationService` (`@/migration/migrationService`) | Schema-Migrations-Orchestrierung | implementiert (V0.1) |
| `dataService` (`@/data/RLG/dataService`) | RLG-Datenhelfer, u. a. `getNewQuest()` | bestätigt |
| `dataUtils` (`@/data/RLG/dataUtils`) | `copyObject()` u. a. | bestätigt |
| Backup-Services (`@/services/backup/`) | Full Backup (Registry), Store-Export, Pre-Import-Sicherung; RLG-Backup-UI und -Services entfernt | implementiert (V0.2) |
| `statisticsApi` (`@/services/api/statisticsApi`) | Test-Abfrage der Supabase-Tabelle `workout_statistics` (`loadFromApi()` in StatisticsPage auskommentiert) | Testüberbleibsel, seit V0.4 obsolet |
| `supabase` (`@/services/supabase`) | Supabase-Client | vorhanden, aktiv für Sync & Friends |
| Sync-Services (`services/sync/`) | syncService (9 Bereiche, Push/Pull/Merge), mergeService (Dreier-Merge), autoSync (3 Netze), realtimeSync (Signal) | implementiert (V0.4–V0.6) |
| `friendService` (`@/services/challenges/friendService`) | Supabase-RPCs für Profil/Freunde; kein direkter Tabellen-Write | implementiert (Phase 1) |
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
- **Mastered-Regel:** „Gemeistert“ gilt nur bei voller Mastery (`1000`). Sinkt der Wert wieder darunter, wird der Skill automatisch wieder `active` (Gold/Ring verschwindet); Header-Gold folgt dem prerequisite-Branch. Ein „Gemeistert“-Status ist damit kein endgültiger Meilenstein mehr und über die Mastery rücksetzbar; im Detail-Panel ist die Option „Gemeistert“ unter 100 % deaktiviert.
- **Node-Typ wechseln:** Im 3-Punkte-Menü „Durch Header ersetzen“ (Skill) bzw. „Durch Skill ersetzen“ (Header). ID, Titel, Position und alle Verbindungen bleiben erhalten. Skill → Header verwirft alle Skill-Daten (nur Titel/State bleiben), Header → Skill erzeugt einen frischen Skill mit Defaults (Titel bleibt). Danach werden Verfügbarkeit/Header-Gold neu berechnet.
- **Node-Größe ist titelunabhängig:** alle Skill-Nodes sind fix `160×148` (CSS-Fallbacks, Klasse `skill-tree--fixed-node-size`), Titel max. 2 Zeilen mit Clipping. Gilt auch für eingebettete Sub-Trees. Die frühere Root-Messung (`uniformNodeSizeRoots`) ist entfernt – vorher machten lange Titel Nodes breiter und eingebettete Nodes hatten keine feste Größe.
- **Settings:** Design-Auswahl als `q-select` (Modern/Fantasy/Arcane/Arcane Glow) statt vier Radios (spart Platz); der Cover-Toggle heißt „Bild-Cover“ (ohne „Design B“). „XP-Bar Shine“ ist bei Arcane Glow deaktiviert (dort läuft die Mastery als Ring statt Leiste).
- **Default-Verbindungstyp:** Einstellungen → „Neue Verbindungen“ (kompakter `q-select`: Prerequisite/Empfohlen/Verwandt) speichert `defaultEdgeType` in `hgc-skilltree-settings` (Default `related`). `handleConnect` nutzt den Wert; bei `prerequisite` greift zusätzlich die Zyklusprüfung.
- **Multi-Skilltree (Composition, v1):** `schemaVersion: 2`; jeder Tree hat `territory` (Welt-Bounding-Box) und `composition.subtrees[] = {treeId, order, mode, frameOrigin}`. `mode: 'reference'` = reine Verlinkungskarte ohne Nodes, `mode: 'embedded'` = aufklappbarer Frame mit sichtbaren, klickbaren Nodes (read-only; Bearbeitung über „einzeln öffnen“). Nur ein Level; verschachtelte Sub-Trees werden abgelehnt, Zyklen bereinigt. Fehlender `mode` wird als `reference` normalisiert.
- **Karten/Frame-Interaktion:** 3-Punkte-Menü oben rechts (`top/right: -15px`, Bubble wie `SkillNode`). Beim eingebetteten Frame hängt das Menü am **Header (Karte)** oben rechts, nicht an der äußeren gestrichelten Territorium-Ecke – nur der Header ist hover-/klickbar, dadurch bleibt der Button erreichbar. Menü bietet Moduswechsel (Referenz ↔ eingebettet), Zuklappen/Aufklappen und Löschen der Verknüpfung (Tree bleibt bestehen). Nur der Pfeil-Button (`toolbar-btn`) öffnet den Tree; der Kartenkörper verlinkt nicht, bleibt aber draggable.
- **Menü-Button-Skalierung:** `menuScaleForZoom()` zielt auf eine konstante Bildschirmgröße (22 px) und rechnet gegen den Canvas-Zoom (`--skilltree-menu-scale`). Global begrenzt (`MENU_SCALE_MIN 0.2`, `MENU_SCALE_MAX 10`), damit Buttons im Canvas nicht absurd groß/winzig werden. Gilt für SkillNode, Header, Karte, Frame **und** die Kanten-Bubble (Screen-Space, wird bei Zoom per Watcher nachgezogen).
- **Visuelle Unterscheidung:** Referenzkarte = solide Primärfarbe, Link-Icon, Meta „Referenzkarte · nur Verlinkung · n Skills“, keine Nodes. Eingebetteter Subtree = gestrichelter Container (Territorium), Header-Meta „Subtree · n Skills · gemeistert/zugeklappt“, auf-/zuklappbar per Chevron im Header **oder** 3-Punkte-Menü („Subtree zuklappen/aufklappen“). Zugeklappt bleiben Rahmenform und „zugeklappt“-Label als Unterscheidung zur Referenzkarte; der Header wird vertikal zentriert, damit die Rahmenabstände oben/unten gleich sind.
- **Bestandsdaten:** Vor Einführung der Modi angelegte Einträge sind `reference` und sehen daher wie Karten aus; Umstellung über das 3-Punkte-Menü („Als aufklappbaren Subtree einbetten“), neu eingefügte Sub-Trees sind direkt `embedded` + aufgeklappt.
- **`+`-Menü (Edit):** Neuer Header, Neuer Skill, Skill einfügen, Tree-Referenz, Sub-Tree (ohne Untertitel); bleibt offen bis `+`/`X`. Embedded-IDs: `subtree-frame-<treeId>`, `subtree-node:<treeId>:<nodeId>`, `subtree-edge:<treeId>:<edgeId>`; Expand-Zustand in `hgc-skilltree-settings` unter `<mainId>:<subtreeId>`.
- **Nach dem Einfügen** wird der Viewport deterministisch auf den neuen Eintrag zentriert (`focusSubtreeEntry`, `setViewport` anhand von `frameOrigin` + Territorium/Kartengröße). `fitView()` allein reichte nicht: der neue Frame war beim ersten Messen oft noch nicht erfasst und blieb außerhalb des Viewports – dadurch wirkte „Subtree einfügen“ wie „nichts passiert“/alte Karte sichtbar. Der eingebettete Modus wird nach dem Add zusätzlich defensiv per `setSubtreeMode` gesetzt.
- **Auto-Layout:** Dagre layoutet Skill-/Header-Nodes; Referenzkarten und Subtree-Frames werden anschließend rechts in Spalten platziert (gemessene Kartengröße bzw. Territorium, Umbruch bei zu hoher Spalte), mitanimiert und am Ende per `moveSubtree` in `composition.frameOrigin` gespeichert. Danach holt `fitLayoutContent()` (deterministischer `setViewport`) die Gesamt-Bounding-Box in den Blick.
- **Auswahlmodus / Multi-Drag:** Referenzkarten und Subtree-Frames sind im Edit-Modus `selectable`/`draggable` und werden von der Auswahlbox erfasst. Während des Drags hält `layoutSubtreeOrigins` die Position lokal (kein Store-Spam); bei `selection-drag-stop` bzw. `node-drag-stop` werden alle ausgewählten Karten/Frames über `moveSubtree` persistiert. Eingebettete Sub-Tree-Nodes bleiben read-only und folgen ihrem Frame.
- Keine Cross-Tree-Edges/Bridges; eingebettete Frames sind noch nicht frei verschiebbar (nur über Multi-Auswahl; Header blockiert Einzel-Drag).

### 9.4 RLG / Selbstmanagement
- Seiten und modulare Layouts über `useRLGPagesStore`; Quests, Dailies (Datum-Historie + Wochenziele), Notes, Bar, Tracker, Timer.
- Quest-Dialog mit Name, Beschreibung, optionalem `valueInputActive`; Statistiken über `useStoreQuestStatistics`.
- **Quest-Klassifikation (02.11.2026):** pro Quest `difficulty` (`''` | `trivial`…`veryHard` → Titelfarbe), `types[]` (`solo, group, elite, chain, daily, repeatable` → `q-badge`-Pills unter der Beschreibung), `priority` (`0` = keine | `1`–`4` → Flaggen-Icon). Absolute Selbsteinschätzung, keine Referenzstufe; Defaults in `normalizeModule()`; Light-/Dark-Farben getrennt in `QuestsModule.vue`. RLG-Setting `questsStartWithNeutralDifficulty` (Default `false`) setzt bei neuen Quests `difficulty = 'normal'`.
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

### 9.9 Layout, Header & App-Modus
- **App-Modus:** Setting `revealLayoutHeader` im Config-Store (**gerätespezifisch, nicht im Sync** — `config` steht bewusst nicht in `SYNC_STORES`). Scrollen/Pannen blendet den Header **nur aus**, nie ein.
- **Desktop-Reveal:** Zieh-Geste am oberen Rand; ausgewertet wird erst nach `scrollend` (kein Raten von Gestengrenzen beim Mausrad). Touch hat **bewusst keine** Geste — konkurriert mit Pull-to-Refresh, Momentum und Adressleiste.
- **Manuelle Zugänge:** Header-Chevron-Up (ausblenden) · `WrapperHeader` rechts (Info + Chevron, auf Tool-Seiten 3-Dots-Menü) · SkillTree-Toolbar · WorldPeaceMap-Controls · RLG-Settings-Dialog.
- **Komponenten:** `wrapper/WrapperHeader.vue` (Titel exakt zentriert, Side-Buttons absolut), `layout/HeaderRevealMenu.vue` (Header anzeigen + Vollbild + Werkzeug-Select), `layout/ToolSwitcherSelect.vue` (Quelle `data/lifestyleTools.js`). `LayoutQuickMenu.vue` ist **entfernt**.
- **Store:** `stores/layoutHeaderStore.js` — `headerVisible`, `hideHeader()`, `revealHeader()` (mit 8 s Auto-Hide, abgebrochen bei Hover), `setHeaderHovered()`, `syncFromSetting()`.
- **Favicon:** `utils/dynamicFavicon.js` zeichnet den Baum auf `settings.colorPrimary` (Canvas → Data-URL → `<link rel="icon">`), rund mit Verlauf. PWA-/OS-Icon bleibt statisch (`manifest.json`).
- **Statische Icons:** `index.html` verweist auf `icons/favicon-*.png` + `favicon.ico`; das alte Set liegt in `public/icons/old-icons/`.

### 9.10 Challenges & Freunde (Social, Phase 2)
- Challenges: eigenes Tool `/challenges` (nicht RLG). Phase 2 = geteilte Cloud-Challenges (`challenges`/`challenge_participants`/`challenge_entries`, Status `pending|active|declined|finished`).
- Regeln: nur Freunde, genau zwei Teilnehmer; jeder schreibt/löscht nur eigene Einträge; beide dürfen beenden/reopen; Einheit nach Annahme fix; Owner löscht pending/declined/finished.
- Freunde: `profiles`/`friendships` wie Phase 1; Freundescode, eine Anfrage + Annahme. RPCs für Freunde + Challenges (`challenge_create/respond/add_entry/delete_entry/finish/reopen/delete/overview`); RLS + `security definer`.
- UI: Tabs + `FriendsPanel` („Herausfordern“) + `CloudChallengeDialog` + `useCloudChallengesStore`/`challengeApi` + `ChallengeCard` (Cloud-Status + read-only Legacy); `hgc-challenges` nur noch lokaler Altbestand, **nicht mehr im Sync**. SQL-Historie: `supabase/migrations/20261102_profiles.sql`, `..._friends_phase1.sql`, `..._challenges_phase2.sql`; Realtime-Migration `20261103_challenges_realtime.sql` (ausführen) mit signal-only/debounced Kanal + Fokus-Fallback.

---

## 10. PWA, Build und Deployment

### Konfiguration
- `quasar.config.js`: `pwa.workboxMode: 'InjectManifest'`, `boot: ['i18n', 'axios']`, `vueRouterMode: 'history'`, Quasar-Plugins `Notify`, `AppFullscreen`, Component `QVideo`, Dev-Port `8081`.
- Custom Service Worker: `src-pwa/sw/custom-sw.js` (precache, `cleanupOutdatedCaches`, Runtime-Cache für same-origin-Bilder, Navigation-Route nur bei `QUASAR_PROD`).
- **PWA-Update (V0.7a):** `src-pwa/register-sw.js` prüft aktiv (`updateViaCache: 'none'`; Start/Sichtbarkeit/online/15 min/Knopf) und meldet per `hgc:pwa-update-available`; `PwaUpdateBanner.vue` bietet „Später / Jetzt neu laden". `skipWaiting` an, bewusst **kein** `clientsClaim` (laufende Tabs behalten ihren Cache bis zum Reload). Precache-Diät + `public/_headers` für Cloudflare. Einmaliger Umstieg: alte PWA einmal komplett schließen.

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
| PascalCase | Typen, Interfaces, Klassen | `VideoLibrary`, `WorldPeaceNode` |
| camelCase | Funktionen, Variablen, Properties | `createFullBackup()`, `createdAt` |
| UPPER_SNAKE_CASE | Konstanten | `CURRENT_SCHEMA_VERSION` |

---

## 12. Bekannte UI- und Komponentenbausteine
- `VideoPlayer.vue` — wiederverwendbar, in Video Library und Workout Builder im Einsatz.
- `InputDialog.vue`, `CounterPopup.vue`, `SkillContentSettings.vue`, `AudioPlayer.vue` (Header-Musik, WIP).
- `WorldPeaceDetailPanel.vue` — Detail-Panel der Weltfriedens-Map (alle Bereiche `q-expansion-item`, mobil Bottom-Sheet).
- **Quasar-Gotcha:** `.q-item--dark .q-item__section--side` setzt `color-mix(currentColor 70%, transparent)` — im Dark Mode werden Side-Sections (Chevrons, Icons) also gedämpft. Bei farbigen Expansion-Headern (`header-class="text-primary"`) deshalb zusätzlich `expand-icon-class="text-primary"` setzen, sonst bleibt der Chevron blass.
- Quasar-Komponenten (`q-card`, `q-input`, `q-btn`, `q-dialog`, `q-checkbox` …), `Notify` für UI-Hinweise. Keine vollständige Komponentenliste vorhanden.

---

## 13. Versionsplan Persistenz & Status

> Detaillierte Subtasks in `TODO.md` („NEUE DATABASE ROADMAP"). localStorage bleibt Quelle der Wahrheit; die async storageService-API macht spätere Wechsel billig.

| Version | Inhalt | Status |
|---|---|---|
| **V0.1** | Storage-Layer: storageService, Envelope `{schemaVersion, data, sync}`, MigrationService, alle Stores async, Keys unverändert | ✅ 19.10.2026 |
| **V0.2** | Full Backup: Export/Import aller Registry-Keys, Pre-Import-Sicherung, Admin-Reset | ✅ 20.10.2026 |
| **V0.3** | Change-Tracking: `updatedAt`/`updatedBy` pro Statistik-Eintrag (Pilot Workout Statistics) | ✅ 20.10.2026 |
| **V0.4** | Supabase-Sync: **E-Mail+Passwort** (Plan A), RLS, `hgc_sync_docs`, manueller Knopf | ✅ 21.10.2026 |
| **V0.5** | Dreier-Merge (`lastSyncedData`), Backup-Wahl, Merge-/Konfliktdialog | ✅ 21.–22.10.2026 |
| **V0.5+** | RLG im Sync, Auto-Sync (3 Netze), Realtime-Signal, pro-Store-Isolierung | ✅ 22.10.2026 |
| **V0.6** | Weitere Stores (Workouts, ToDo-Statistiken, Ernährung, Challenges, Statistik-Ziele, Skilltrees), Sync-Protokoll + Live-Status, PWA-Update | ✅ 02.11.2026 (Deploy-Test PWA offen) |
| **V0.7** | Seed-/Sync-Architektur für große Stores (Overlay-Modell) | Konzept 26.10.2026; Phase 1 offen |
| **V0.8** | Social-Backend: Phase 1 `profiles`/`friendships` ✅; Phase 2 Cloud-Challenges (Statusmodell, eigene Einträge, beenden/reopen, Altbestand read-only) | ✅ 02.11.2026 (Zwei-Account-Test grün); Realtime-Code ✅, SQL offen; Enddatum offen |

**Getroffene Entscheidungen (nicht mehr diskutieren, außer Nutzer will es anders):** localStorage bleibt vorerst Backend · Storage-Keys bleiben identisch · Sync per Button UND Auto-Sync (Schalter) · E-Mail+Passwort (Plan A) statt Anonymous · Workout Statistics als Pilot-Store · eine generische Sync-Tabelle statt Tabelle-pro-Store · Sync-Protokoll zeigt nur den letzten Lauf (keine Historie) · Freundescode statt Benutzername · gegenseitige Anfrage mit Annahme · Challenge-Einträge nur selbst · beide dürfen beenden/reopen · Einheit nach Annahme sperren · Cloud-Challenges ersetzen den lokalen Schreibmodus, Altbestand bleibt read-only.

### Offene Punkte, Risiken & Ideen (Sammelstelle laut §1, PRIO 0)
- **V0.7 vs. Code:** Workouts und Skilltrees sind bereits in `SYNC_STORES`, obwohl die Seed-Hygiene (V0.7 Phase 1: stabile IDs, keine destruktive Seed-Migration, Tombstones) noch offen ist → Risiko Duplikate/Datenverlust. Video Library ist bewusst noch nicht im Sync.
- **Challenges Phase 2:** angewendet und mit zwei Accounts getestet. Offen: Realtime-SQL `20261103` ausführen, Enddatum, Altbestand-Import und der Invite-Flow (Link/WhatsApp/SMS, Gast-Profil).
- **Social-Realtime:** Challenges-Kanal ist implementiert (signal-only, Debounce, RLS, Fokus-Fallback); Freunde-Realtime fehlt noch. Login-UI ist doppelt (Settings + FriendsPanel).
- **Auth-Risiko:** „Confirm email" aus; für echte Duelle braucht jede Person einen eigenen Account. Freundescode ist ein Bearer-Token (10 Hex, regenerierbar).
- **PWA-Update (V0.7a):** Code + Build grün (Precache 12,51 → 6,04 MB); Deploy-Test auf thgc.info offen (Banner, ein Reload, `_headers`).
- **Sync-Protokoll:** zeigt nur den letzten Lauf je Bereich (kein Verlauf); nach Reload aus `lastSyncSummary` rekonstruiert.
- **Backup-UI:** RLG-Backup-UI entfernt (Vollbackup deckt RLG ab); generisches Single-Store-Backup/-Restore als TODO vorgemerkt.
- **SkillTree-Toolbar bei 360px:** Zusätzlicher 36px-Button + Select mit `min-width: 140px` — im Edit-Modus Überlauf möglich. `min-width` auf Mobile prüfen/senken.
- **WorldPeaceMap:** Pan blendet den Header nicht aus (keine Store-Anbindung) — der Header verschwindet dort nur über den Chevron.
- **Icons:** `hgc.png` wird nur noch von der nicht gerouteten `pages/templates/VueTemplate.vue` referenziert; `apple-icon-*`/`ms-icon-144x144.png` sind nicht in `index.html` verlinkt (Home-Screen/Windows-Kachel).
- **Favicon:** nur der aktuelle Tab ändert sich — PWA-/OS-Icon bleibt statisch; Browser cachen Favicons hartnäckig.
- Vollständige Inventur von Utils/Helpers/Paketen (teilweise in §8 erledigt).
- Android-/Browser-UX für lokale Videoordner ohne `showDirectoryPicker()`.
- Workout-Fortschritt/Reps-Overlay und Video-Tracking-Logik (PRIO 1 in TODO.md).
- **Quests-Klassifikation (02.11.2026, V1 gebaut):** drei unabhängige Achsen — Schwierigkeit (Titelfarbe), Typen (Soft-Pill-Badges unter der Beschreibung), Priorität (Flaggen-Icon). Absolute Selbsteinschätzung, „Daily" bleibt vorerst. **Badge-Typografie bewusst im Test:** `font-weight: 500` (vorher 600) + `letter-spacing: .03em` — Rückfall auf 600 vorgemerkt. Offen: progressive Difficulty/Referenzstufe, Randstreifen statt Flagge, Filter/Sortierung (fights manuelle Drag-Reihenfolge), Übernahme in Dailies.
- Seed-Strategie: neue Seed-Daten einpflegen, ohne bestehende zu überschreiben.
- Share: spätere Backend-Anbindung über dieselbe Service-Schnittstelle.

---

## 14. Was ein neuer Chat zuerst tun sollte

1. Diese Datei als **Kontext**, nicht als garantierten Quellcode, behandeln.
2. Nutzer nicht erneut nach hier dokumentierten Entscheidungen fragen.
3. Bei konkreten Codeänderungen die aktuelle Datei anfordern, sofern ihr Inhalt nicht vorliegt.
4. Die konkrete Aufgabe fokussiert bearbeiten; keine komplette Projektinventur erzwingen.
5. Änderungen klar mit Dateipfad, Einfüge-/Ersetzungsstelle und Prüfweg beschreiben; kleine, überprüfbare Schritte.
6. Bei Widerspruch zwischen README und Repository gilt der **aktuelle Quellcode**; anschließend die README aktualisieren.
7. Vor Abschluss: `npx.cmd eslint` über geänderte Dateien und bei Bedarf `npm.cmd run build` laufen lassen.
8. **Nach der Aufgabe: AI-README aktualisieren** (§1, PRIO 0) — Architektur-Delta, Entscheidungen, offene Punkte, Stand.

---

## 15. Repository-Audit-Checkliste (Restposten)

Erledigt: Storage-Keys & Persistenzpfade (§4/§6), Migration (§5), Paket-Nutzung d3/dagre (§3).
- [ ] Routen und Page-Komponenten vollständig erfassen.
- [ ] Services/Utils-Prompts aus §7/§8 gegen den Code prüfen (Statusspalten).
- [ ] Tests, Format-Konfiguration und kritische Persistenzpfade dokumentieren.

> README-Pflege nach Aufgaben ist keine Checkliste mehr, sondern Pflicht: §1, PRIO 0.

---

## 16. Sicherheit (v0.1)

> Bewusst schlank: gesicherte Fakten und Prüfpunkte. Kein Anspruch auf Vollständigkeit — bei sicherheitsrelevanten Änderungen hier ergänzen.

### Grundmodell
- **Lokal-first:** Nutzerdaten liegen im Browser (localStorage) und verlassen das Gerät nur bei explizitem Sync oder Backup-Export.
- **Keine Verschlüsselung at rest:** Wer Zugriff auf Gerät/Browserprofil hat, kann die Daten lesen. Bekannt und akzeptiert.
- **Backups sind Klartext-JSON** über alle registrierten Stores (inkl. Config) — nicht öffentlich teilen.
- **Device-ID** (`hgc-device-id`) liegt außerhalb der Key-Registry und ist damit nicht in Sync oder Backup (§4) — bei neuen Exportpfaden erneut prüfen.

### Secrets & Auth
- Supabase nur über Env-Vars `QCLI_SUPABASE_URL` / `QCLI_SUPABASE_PUBLISHABLE_KEY` (`services/supabase.js`), nie im Repo.
- Der Publishable/Anon-Key ist **bewusst öffentlich**. Schutz kommt ausschließlich aus **RLS**, nicht aus dem Key.
- Auth: E-Mail+Passwort (Plan A), Auto-SignUp beim ersten Login, Session im Browser.
- **Social-RLS (Phase 1+2):** `profiles` nur eigene Zeile; `friendships`/`challenges`/`challenge_entries` nur Beteiligte; alle Schreibpfade sind `security definer`-RPCs mit `auth.uid()`. Keine User-IDs vom Client. Freundescode ist ein Bearer-Token (10 Hex, regenerierbar).

### Prüfpunkte (offen)
- [ ] **RLS auf `hgc_sync_docs`:** nur `user_id = auth.uid()` les-/schreibbar. Ohne RLS sind fremde Stände lesbar.
- [ ] **XSS:** Markdown nur über `markdown-it` + `dompurify` rendern (Weltfriedens-Panel). Jeder neue Render-Pfad für datengetriebenes HTML ebenso.
- [ ] **Share-Links** (später Backend): Zugriff serverseitig prüfen, nicht nur über eine schwer ratbare ID.
- [ ] **Dependencies:** `npm audit` vor Releases; Supabase/Quasar aktuell halten.

---

**Aktueller Schwerpunkt (02.11.2026):** Social-Phase 2 (Cloud-Challenges) mit Zwei-Account-Test; Realtime-Code steht, SQL-Migration `20261103` ausführen, dann Cross-Device-Test/Push und Invite-Flow. Dazu weiterhin PWA-Update (V0.7a) und Multi-Skilltree-Composition (§9.3). Offene Punkte siehe §13.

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
