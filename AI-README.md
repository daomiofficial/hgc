# HGC — AI Project README
**Human Growth Club · Technischer Projektkontext für zukünftige AI-Chats**

> Zweck dieser Datei: Einen neuen Chat schnell und zuverlässig in den aktuellen Stand des HGC-Projekts einführen, damit Architekturentscheidungen, technische Konventionen und offene Arbeiten nicht jedes Mal neu erklärt werden müssen.
>
> **Stand: 17.11.2026** — diese Datei ist die gemeinsame Architektur-Basis („Mindmap") aller Chats und wird nach jeder Aufgabe gepflegt (siehe §1, PRIO 0). Einstieg: `AGENTS.md` im Repo-Root wird von OpenCode V2 automatisch beim Session-Start geladen und verweist hierher.
>
> **Wichtig:** Dieses Dokument unterscheidet zwischen bestätigten Informationen, geplanten Entscheidungen und Punkten, die anhand des aktuellen Codes geprüft werden müssen. Bei Widerspruch gilt immer der aktuelle Quellcode.

---
## 1. Arbeitsweise für zukünftige AI-Chats

### Rolle
Arbeite als pragmatischer technischer Sparringspartner („Tech Bruder"): präzise, direkt, lösungsorientiert und mit Blick auf Wartbarkeit und Fehleranfälligkeit.

### Zusammenarbeit
- **Antworten in Häppchen (global für alle Agenten):** pro Nachricht 1–3 Themen, danach die Reaktion abwarten und die nächsten 1–3 Themen senden. Gilt besonders für Konzeption, Diskussion und Entscheidungsfragen; lieber mehrere kurze Nachrichten als eine lange. Umsetzungsarbeit darf intern in einem Zug laufen – gestückelt wird die Kommunikation, nicht künstlich der Code.
- **Design-Guardrail (verbindlich):** Bestehendes Design/Verhalten nie ungefragt überarbeiten – auch nicht als Nebenwirkung. Ein Auftrag gilt **nur für den genannten Scope** (z. B. „auf Android kleiner“ darf Desktop nicht vergrößern; „Button X“ nicht Button Y). Wenn eine Änderung den Ist-Zustand an anderer Stelle verändert: stoppen, zurückbauen, nachfragen. Keine „Modernisierung“ ohne explizite Anweisung.
- Bei Änderungen an bestehendem Code zuerst den vorhandenen Code und seine Einbindung berücksichtigen.
  - Genau angeben, **welche Datei** betroffen ist und **wo** Code eingefügt oder ersetzt werden soll.
  - Wenn ein vollständiger Austausch sinnvoll ist, klar sagen, welchen alten Code der Nutzer entfernen soll.
  - Keine konkurrierenden Testlösungen oder veralteten Varianten stehen lassen.
  - Vor Änderungen auf Fehlerquellen, Seiteneffekte, Redundanz und unnötige Komplexität achten.
  - Nicht vorschnell abstrahieren. Architektur soll dem tatsächlichen Bedarf dienen.
  - Bei fehlendem Quellcode gezielt danach fragen, statt eine nicht passende Projektstruktur zu erfinden.
  - Nach Möglichkeit kleine, überprüfbare Schritte vorschlagen.
  - Keine unnötigen Nebenbaustellen aufmachen.
  - **Bestehende Design-Entscheidungen erhalten.** Ausrichtung (links/rechts/zentriert), Größe, Farbe, Abstände und Typografie vorhandener Elemente bleiben bestehen, auch wenn ein Umbau sie technisch beiläufig verändern würde. Geändert wird nur, was ausdrücklich besprochen ist; sonst optisch gleichwertig umsetzen und im Zweifel nachfragen.
    - Beispiel: Die Build-Nummer im Settings-Fuß ist **rechtsbündig**. Ein neuer Button/Wrapper darf sie nicht nach links ziehen — ein `margin-left` auf allen `.q-btn` im Footer hat genau das verursacht.
  - **Dev-Server-Neustart aktiv vorschlagen**, wenn eine Änderung im Browser nicht sichtbar wird: HMR greift bei neuen SFC-Dateien, verschobenen `<style>`-Blöcken, CSS-Variablen und geänderten Store-Defaults nicht zuverlässig. Der Nutzer musste mehrfach neu starten, bevor eine Änderung erschien — am Ende der Zusammenfassung kurz darauf hinweisen, statt den Code zu verdächtigen.

### Technische Leitlinien
- **Quasar-Komponenten haben Vorrang vor nativen HTML-Elementen.** Für UI immer `q-btn`, `q-select`, `q-input`, `q-checkbox` usw. verwenden — auch wenn ein natives Element (z. B. `<button>`, `<select>`) technisch ausreichen würde. Nur wenn Quasar die benötigte Funktionalität nicht abbildet, auf native Elemente zurückgreifen (und das kurz kommentieren).
- **`toolbar-btn` ist der Default für Buttons:** fast alle `q-btn` (Icon-only, flat/round/dense, Text-Buttons) bekommen `class="toolbar-btn"`; die globale Dark-Mode-Regel setzt sonst einen grellen grauen/weißen Border. Borderless ist Standard (~90 %). Nicht setzen bei bewusst gerahmten Aktionen (Outline, Edge-Bubble, eigene Rahmen-CSS) oder wenn die Komponente den Rahmen selbst gestaltet.
- Bestehende lokale Nutzung und persistierte persönliche Daten haben hohen Stellenwert.
  - Datenmodelländerungen sollen nicht zum Löschen vorhandener Nutzerdaten führen.
  - Historische Datenformate werden zentral migriert (MigrationService), nicht durch verstreute Versionsabfragen in Feature-Komponenten.
  - **Speicher-Keys ändern niemals ihre Schreibweise** — sonst sind die Daten alter Nutzer verwaist.
  - Cloud-Synchronisierung ist als Versionplan V0.2–V0.6 vorgesehen (siehe §13), bewusst schrittweise und ohne den lokalen Stand zu gefährden.
  - Bei Architekturvorschlägen klar zwischen Ist-Zustand und Zielarchitektur unterscheiden.

### Nutzungskontingent & Effizienz
Arbeite ressourcenschonend.
- Untersuche zuerst nur die für die Aufgabe relevanten Dateien und lies sie gezielt statt das gesamte Projekt zu durchsuchen.
- Stelle vor der Umsetzung keine unnötigen Rückfragen, wenn die Anforderungen eindeutig sind. (Rückfragen bei Architektur und Konzept, sowie Ideen und Feedback sind gerne gesehen. Heißt: Sag gern Bescheid wenn dir was auffällt oder du eine Verbesserungsidee hast.)
- Ändere nur das, was für die Aufgabe erforderlich ist; vermeide unnötige Refactorings, zusätzliche Abstraktionen und wiederholte Prüfungen.
- Wenn eine Änderung fehlschlägt, lies den aktuellen Dateiinhalt erneut und korrigiere den Ansatz, statt denselben Fehler mehrfach zu wiederholen.
- Führe nur relevante Tests aus und gib am Ende eine kurze Zusammenfassung der Änderungen und Testergebnisse aus.

### PRIO 0 — AI-README nach jeder Aufgabe pflegen

Diese Datei ist die gemeinsame Architektur-Basis („Mindmap") aller Chats. **Nach jeder Aufgabe — auch nach einer abgebrochenen oder teilweise erledigten — wird sie aktualisiert, bevor die Abschluss-Zusammenfassung ausgegeben wird.** Sie wächst nicht durch Anhängen, sondern wird verdichtet.

**Lesezeitpunkt:** einmal zu **Beginn eines Chats** (neue Session = neuer Kontext). **Nicht vor jedem Prompt** — das würde pro Nachricht ~10k Tokens kosten, ohne etwas zu bringen. Erneut gelesen wird nur unmittelbar **vor dem Schreiben** eines Updates (wegen parallel arbeitender Chats) und wenn der eigene Kontext das Dokument nicht mehr enthält.

**Pflichtschritte**

1. **Architektur-Delta eintragen:** Was ist neu, was ist weggefallen, was hat sich geändert? Die betroffenen Abschnitte (§2–§12) **direkt anpassen**, nicht nur einen Eintrag ergänzen. Gelöschte Komponenten/Services/Konventionen explizit als entfernt kennzeichnen, solange die Erinnerung daran relevant ist.
2. **Entscheidungen festhalten:** Neue Architekturentscheidungen in die Liste in §13 aufnehmen („nicht mehr diskutieren"). Überholte Entscheidungen als *überholt* markieren statt stillschweigend löschen — sonst werden sie im nächsten Chat neu ausdiskutiert.
3. **Offene Punkte sammeln:** Nicht erledigte Punkte, Fehlerpotenziale, fehlende Bugfixes, Sicherheitsrisiken und Ideen in §13 „Offene Punkte" — jeweils mit kurzer Einschätzung (Prio/Schwere), damit nichts untergeht.
4. **Stand aktualisieren:** Datum im Kopf, und die Statusspalte in §13, wenn ein Roadmap-Schritt vorangekommen ist.
5. **Redundanz prüfen:** Vor dem Schreiben die betroffenen Abschnitte lesen. Doppelte Aussagen zusammenführen, veraltete ersetzen, Widersprüche auflösen. Kein Änderungslog — der aktuelle Stand der Abschnitte *ist* die Dokumentation.
6. **Rechtstexte gegenprüfen (nur wenn relevant):** Betrifft die Aufgabe Architektur, Datenflüsse, Datenschutz/Privatsphäre oder geschäftliche Aspekte (Accounts, Sync-Bereiche, Chat, Share-Links, Logs, Hosting, Werbung/Bezahlmodelle, Spenden, Trägerschaft)? Dann die beiden Seiten `/impressum` und `/datenschutz` nachziehen — Texte in `frontend/src/data/legal.js`, Layout `LegalTextPage.vue` — und zwar nur die Stellen, die durch die Änderung tatsächlich falsch würden. Kein Anlass, die Texte bei jedem Feature anzufassen; ein pauschales „nichts geändert“ kostet nur Zeit.
7. **`CHANGELOG.md` fortschreiben:** Pro Commit bzw. pro Änderungsstack eine Zeile unter `Unreleased` (Hinzugefügt/Geändert/Behoben/Entfernt). Beim Deploy wandert der Block mit Datum + Build-Nummer (`git rev-list --count HEAD`) in die Historie. Reine Refactorings, Kommentare und Formatierung bleiben draußen — dafür ist `git log` da.

**Regeln**

- **Kompakt & Größenbudget:** Stichpunkte und Tabellen, keine Code-Dumps. Ziel **650 Zeilen**, harte Grenze **700**; pro Bullet ≤ 500 Zeichen. Ein Bullet = ein Thema (Subthemen erlaubt); Details in Code-Kommentare statt hier. **Nichts auslagern** — bei Überschreitung verdichten (§13 zuerst ausdünnen). Security-Details stehen in `SECURITY.md` (Ziel 450, harte Grenze 500).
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
  - **Credits Page (`/credits`, 17.11.2026):** Intro + **Danke-Block** (zwei Absätze: Mitspieler, Ausprobierer, Kritiker, Mithelfer, Spender, entstehendes Team – und die AI-Agenten, die die Idee verstanden haben und mitbauen) + **Sektion „Philosophie“** (Einstieg: HGC als Wachstumsclub/Wachstumsgemeinschaft; 4 kompakte Grundsätze: Gemeinwohl statt Ausbeutung, Wachstum durch Wissen/Übung, gegen das Muster „Mensch als Mittel zum Zweck“, offen und nachvollziehbar), dann Sektion „Ideen & Konzepte" für Menschen, die beigesteuert haben (Name + zweisprachiger Beitrag, optionaler Link, `contributors`-Array in der Page). Gefüllt mit Robin/Greeen Coach (Grundidee und Grundpfeiler des HGC, Gemeinschaftskonzept „Growth Gemeinschaft“, Wachstumswissen, Logo-Redesign), Anton (Questlines/Narrator, Decision-Algorithmen, Reflektion/Testen), Sebastian (SkillTree-Inhalte Mindset/Intelligenz/Recht, Rechtsfragen) und Shanti (XP-Popup-Idee). Darunter Herkunft/Lizenzen von Icons, Schriften, Daten und Technik; erreichbar über die Drawer-Fußzeile (zusammen mit Impressum und Datenschutz).
  - **Rechtstexte (`/impressum`, `/datenschutz`, 17.11.2026):** Beide als **Entwurf** angelegt – gemeinsames Layout `components/legal/LegalTextPage.vue`, Inhalte in `data/legal.js` (DE verbindlich, EN Höflichkeitsübersetzung). Impressum nach § 5 DDG (Name, Anschrift, E-Mail, § 18 MStV, Register/USt optional, Streitbeilegung, Haftung). Datenschutz spiegelt den echten Code: localStorage/IndexedDB lokal, optionaler Supabase-Account + 12 Sync-Bereiche, Freunde/Challenges, E2EE-Chat (30 Tage), Share-Links inkl. IP-Hash bei Gast-Links, `app_logs`, Cloudflare-Hosting, YouTube-Embeds, keine Analytics. Sichtbare `[TODO]`-Marker für alles, was nur der Betreiber weiß.
  - **Knowledge Pages:** Inhaltsverzeichnis-artige Seite und Unterseiten zu Themen wie Breathwork, Meditation, NSDR.
  - **Werkzeug: Video Library:** YouTube- und lokale Videos verwalten, filtern, sortieren, abspielen.
  - **Werkzeug: Workout Builder:** Videoabfolgen und Wiederholungen zusammenstellen, Vorlagen speichern, Workouts ausführen.
  - **Werkzeug: Skilltree:** Kompetenzen und Lernpfade als verknüpfte Knoten (Vue Flow); Videos/Inhalte an Skills hängen.
  - **Werkzeug: Statistics:** Trainings- und Nutzungsstatistiken (inkl. Quest-Statistiken).
  - **Werkzeug: Challenges / Freunde:** Cloud-Mengen-Duell mit Freunden (RLS, Realtime), Freundesliste; auch in der HomePage-Tool-Liste (EN/DE, Demo) unter Skill-Tree.
  - **Werkzeug: RLG / Selbstmanagement:** Quests/Todos, Dailies, Notes, Bar, Tracker, Timer.
  - **Page Builder / Modul-Layout:** Fundament des RLG: Module auf Seiten zusammenstellen.
  - **Werkzeug: WorldPeaceMap:** Vue-Flow-Roadmap für mehr Freiheit und Frieden.
  - **Werkzeug: Questlines (Demo):** Session-Questlines mit Trigger (App-Öffnen, Rückkehr, Session-Start, manuell), Start/Stop und Narrator (Phase 1: Textbox tippt die Rich-Text-Blöcke zeichenweise, Klick/Touch = vervollständigen/weiter, optionales Charakterbild); Auswertung/Orientierungsalgorithmus offen.
- **Repo-Struktur:** `frontend/` (Vue/Quasar, das eigentliche Produkt), `backend/` (Java/Spring Boot mit einer BananaTime-Test-API — **seitlich, keine aktive App-Verbindung**).
- **Doku-Karte:** `SYSTEM-MAP.md` = Entwickler-Ansicht der End-to-End-Datenflüsse (Tracking/Rewards, Reps→Profil, XP/Mastery, Nutrition, FSA, Store-/Sync-Matrix); die Seite `/system-map` zeigt dieselbe Landkarte entschlackt für Nutzer (Fokus: Skill- und Charakterpunkte). Bei Logikänderungen beide mitpflegen.

---
## 3. Technologie-Stack und Packages

### Basis
- **Vue 3** (Composition API, `<script setup>`), **Quasar 2**, **Vite / Quasar CLI**, **Pinia**, **Vue Router**, **vue-i18n**, **Workbox** (PWA, `InjectManifest`).
- Aktuelle Paketstand-Builds (Stand 10.11.2026, **vor Änderungen immer `frontend/package.json` prüfen**): quasar v2.32.2 · @quasar/app-vite v3.8.1 · vite v8.2.2. Scripts: `dev`, `build`, `build:pwa`, `lint`, `format`.

### Packages / Nutzung (Stand 10.11.2026)
| Package | Einsatz | Status |
|---|---|---|
| `vue`, `quasar`, `pinia`, `vue-router`, `vue-i18n` | Kern-Framework | bestätigt |
| `@vue-flow/core` + Background/Controls | Skilltree- und WorldPeaceMap-Graphen | bestätigt |
| `@dagrejs/dagre` | Graph-Layout | SkillTree-Auto-Layout (`SkillTree.vue`) |
| `d3` | Skalen/Linien in den Statistik-Charts (`WeeklyDurationLineChart`, `WeeklyDurationBarChart`) | bestätigt im Einsatz |
| `vue-draggable-plus` | Sortierbare Listen (Skill-Content, Quests, Listen) | bestätigt |
| `axios` | HTTP | vorhanden, kaum genutzt (kein aktives Backend); Boot-File wird geladen |
| `@supabase/supabase-js` | Cloud-Sync (E-Mail+Passwort, RLS, `hgc_sync_docs`, Merge/Auto-Sync/Realtime) | aktiv; Env-Vars `QCLI_SUPABASE_URL` / `QCLI_SUPABASE_PUBLISHABLE_KEY` in `src/services/supabase.js` |
| `zod` + `yaml` | Frontmatter-Validierung/Parsen der Weltfriedens-Nodes (`data/worldpeace/schema.js`, `index.js`) | bestätigt |
| `markdown-it` + `dompurify` | Markdown-Rendering + XSS-Schutz im Weltfriedens-Detail-Panel | bestätigt |
| `music-metadata` | Eingebettete Cover/Tags lokaler Audiodateien (`parseBlob`, lazy in `useMusicCover`) | bestätigt |

---
## 4. Architektur und Datenhaltung — Ist-Zustand (V0.1, bestätigt)

### Der zentrale Satz
**`storageService` (`src/services/storage/storageService.js`) ist die EINZIGE Stelle der App, die `localStorage` liest oder schreibt.** Alle Stores laufen darüber. Ausnahmen (bewusst): `hgc-device-id` und das lokale `hgc-sync-pending-merge`-Journal (keine Nutzerdaten, nicht gesynct/exportiert); der Admin-Reset nutzt `storageService.remove()`.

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
## 5. Schema-Migration — implementiert (Stand 10.11.2026)

**Status:** `migrationService` ist keine Planung mehr, sondern in Betrieb. Die Kette läuft inzwischen bis `v5` (v0 → v1 Envelope, v1 → v2 Nutrition, v2 → v3 Video-Tags, v3 → v4 Musikbibliothek, v4 → v5 Skill-Skalen).

### Struktur
```text
src/migration/
├── README - Migration.md     Konzept (Versionstypen A/B/C, Seed-Regeln)
├── migrationService.js       CURRENT_SCHEMA_VERSION = 5, MIGRATIONS-Kette,
│                             detectSchemaVersion(), migrate()
└── versions/
    └── v0-to-v1.js           Altdaten (nacktes JSON) → Envelope
```

### Ablauf beim Laden
```text
storageService liest roh → JSON.parse (Kopie!)
  → detectSchemaVersion()   (Envelope mit ganzzahliger schemaVersion + data → Version, sonst 0)
  → gespeichert < CURRENT  → migrate()-Kette chronologisch: v0 → … → v5
  → erst NACH Erfolg wird persistiert
  → gespeichert > CURRENT  → nur lesen, nie überschreiben (App ist zu alt)
  → Fehler (Parse/Migration/Speichern) → Originale bleiben unangetastet
```

### Regeln
- Die Kette wird in `migrationService.js` angehängt (**niemals alte Einträge ändern/entfernen**), `CURRENT_SCHEMA_VERSION` wird mit erhöht. Jede Migration bleibt klein, deterministisch, ohne UI-Logik und wirkt auf den frischen `JSON.parse`-Wert.
- **Schema-Migration ≠ Seed-Migration:** Store-interne Seed-Logik (z.B. Skilltree `migrateState()`, Video-Library Array-Backwards-Compat, Seed-Merges) bleibt im Store und kümmert sich um *welche Daten* geliefert werden — der MigrationService nur um *die Hülle/Struktur*.
- Versionstypen: A App-Version · B Daten-Schema-Version (dieser Service) · C Seed-Version — Details in `src/migration/README - Migration.md`.
- **v5 (17.11.2026):** skaliert in `hgc-skilltrees` Mastery ×10 (Max 10.000) und XP ×0,8 (Max 3.000) — beide Faktoren erhalten die erreichte Stufe exakt. Dieselben Faktoren gelten für gebuchte Skill-Mengen in `hgc-workout-statistics` (Snapshot/Einheit/`checks[]`), damit Uncheck und Verlauf stimmen; Clamping auf die neuen Maxima.

---
## 6. Bekannte Stores (storageService + Cloud-Ausnahmen)

| Store | Pfad | Storage-Key | Hinweise |
|---|---|---|---|
| `useStoreConfig` | `stores/storeConfig.js` | `hgc-config` | Globale Settings (DarkMode, BackgroundStars, PrimaryColor); `showPlaylistCheckboxes`/`showPlaylistTags`/`showPlaylistDescription` (Builder-Playlist+Library, Default an, beim Laden auf Boolean normalisiert); `workoutLibraryCollapsed` (Tri-State `null` = Default nach Screen); `musicCoverAspect` (Music-Page-Cover, Default 1:1); `chatBackgroundTransparent` (Chatfenster halbtransparent, Default an); `questlineNextSound`/`questlineSoundVolume` (Questline-Sounds, gerätespezifisch) |
| `useRLGPagesStore` | `stores/RLG/page-store.js` | `rlg.page` | `moduleLayout`, Seiten/Module |
| `useRLGSettingsStore` | `stores/RLG/settings-store.js` | `rlg.settings` | RLG-Einstellungen (dense, fullscreen …) |
| `useStoreQuestStatistics` | `stores/RLG/storeQuestStatistics.js` | `hgc-quest-statistics` | Quest-/Dailies-Fortschritt |
| Skilltree | `stores/skilltree/skilltree-store.js` | `hgc-skilltrees` | eigene Seed-Logik `migrateState()`; Debug-Logs zu Seed-Version sind beabsichtigt |
| Skilltree-Settings | `stores/skilltree/settings-store.js` | `hgc-skilltree-settings` | u. a. letzter geöffneter Skilltree, Anzeige-Optionen, Charakterwert je Tree und zentrale Tracking-Raten (`trackingPointsPerMinute`, `trackingPointsPerRep`) |
| `useStoreVideoLibrary` | `stores/workout/storeVideoLibrary.js` | `hgc-video-library` | Seed-Merge + Array-Backwards-Compat; `initializeStore()` lädt erst, dann `autoMatchLocalFiles()` (Reihenfolge wichtig!) |
| `useStoreWorkouts` | `stores/workout/storeWorkouts.js` | `hgc-workouts` | `initializeSeedWorkouts()` ist async |
| Workout-Builder | `stores/workout/storeWorkoutBuilder.js` | `hgc-workout-builder` | aktuell geöffnetes Workout + Tracking-Session (`sessionId`, `sessionStartedAt`) + sessionlokaler Fortschritt (`sessionProgress`: Sätze/Reps je Playlist-Item, **nicht** in der Statistik); `ready`-Promise vor dem ersten Save abwarten |
| `useStoreWorkoutStatistics` | `stores/workout/storeWorkoutStatistics.js` | `hgc-workout-statistics` | **Pilot für V0.3 Change-Tracking und V0.4 Sync**; `videoKey` + `checks` (Checkbox-Marker), Log-reps |
| `useStoreSources` | `stores/sources/storeSources.js` | `hgc-sources` | persönliche Quellen (Quellen-Tool); im Sync + Fullbackup |
| `useStoreNutrition` | `stores/nutrition/storeNutrition.js` | `hgc-nutrition` | Ernährungstagebuch Schema 4 (Tage, Ziele, Pins, Rezepte, eigene Foods); Katalog read-only; im Sync + Fullbackup |
| `useFriendsStore` | `stores/challenges/storeFriends.js` | — (Supabase) | Profil, Freunde, Anfragen; kein storageService |

Die Registry ist inzwischen auf **20 Keys** gewachsen: zusätzlich `hgc-challenges`, `hgc-statistics-ui`, `hgc-statistics-goals`, `hgc-sources`, `hgc-music`, `hgc-character-profile`, `hgc-questlines`, `hgc-sync-settings` (gerätespezifisch) und `hgc-share-links` (lokale Gast-Links, nicht im Sync). Die Tabelle listet die ursprünglichen 10; alle laufen über storageService.

Weiterhin (nicht Stores): `localFileSystem` nutzt **IndexedDB** ausschließlich für Directory Handles (das bleibt so — es sind keine Nutzerdaten-Dokumente).

---

## 7. Bekannte Services und Datenlogik

| Name | Aufgabe | Status |
|---|---|---|
| `storageService` (`@/services/storage/storageService`) | Einziger localStorage-Zugang, Envelope, Device-ID | implementiert (V0.1) |
| `storageKeys` (`@/services/storage/storageKeys`) | Key-Registry (20 Keys) | implementiert (V0.1) |
| `migrationService` (`@/migration/migrationService`) | Schema-Migrations-Orchestrierung | implementiert (V0.1) |
| `dataService` (`@/data/RLG/dataService`) | RLG-Datenhelfer, u. a. `getNewQuest()` | bestätigt |
| `dataUtils` (`@/data/RLG/dataUtils`) | `copyObject()` u. a. | bestätigt |
| Backup-Services (`@/services/backup/`) | Full Backup (Registry), Store-Export, Pre-Import-Sicherung; RLG-Backup-UI und -Services entfernt | implementiert (V0.2) |
| `statisticsApi` (`@/services/api/statisticsApi`) | Test-Abfrage der Supabase-Tabelle `workout_statistics` (`loadFromApi()` in StatisticsPage auskommentiert) | Testüberbleibsel, seit V0.4 obsolet |
| `supabase` (`@/services/supabase`) | Supabase-Client | vorhanden, aktiv für Sync & Friends |
| Sync-Services (`services/sync/`) | syncService (10 Bereiche, focus/only, Pending-Journal, Local-Changed-Guard), mergeService, autoSync (3 Netze + Realtime + Cross-Tab-Lock), realtimeSync (Signal mit store_key) | implementiert (V0.4–V0.6) |
| `friendService` (`@/services/challenges/friendService`) | Supabase-RPCs für Profil/Freunde; kein direkter Tabellen-Write | implementiert (Phase 1) |
| `shareService` (`@/services/share/shareService`) | Zentrales Share-System Phase 1: Snapshot/Sanitize, 256-KB-Block, Account- und Gast-Links (30 Tage), lokale Gast-Liste, Vorschau/Import; Legacy-Workout-JSONs funktionieren auch ohne neue RPCs | implementiert (Phase 1, 17.11.2026) |
| `shareApi` (`@/services/share/shareApi`) | Supabase-RPC-Wrapper (`create_share_link`, `create_guest_share_link`, `get_shared_link`, `revoke_share_link`, `list_my_share_links`), `ShareError`-Codes | implementiert |
| `shareKinds` (`@/data/share/shareKinds`) | Kind-Registry: `skilltree`, `workout`; Sanitize/Validate/Summary/Preview/Import | implementiert |
| `appLogger` (`@/services/logging/appLogger`) | Serviceübergreifender Logger (`error`/`warn`/`info`) über `app_logs`; erster Nutzer ist Share | Basis implementiert |
| `trackingRewardSettings` (`@/services/skilltree/trackingRewardSettings`) | Zentraler Zugriff auf die Tracking-Raten (`getTrackingRates`, `setTrackingRates`, `resetTrackingRates`) + Normalisierung (ganze Zahlen 0–999); Quelle ist der Skilltree-Settings-Store | implementiert |
| `shareLinks` (`hgc-share-links`) | Lokale Gast-Links mit Manage-Token, Ablauf und Widerruf; gerätebezogen, nicht im Sync | implementiert |

---

## 8. Bekannte Utilities und Helper

| Utility | Pfad | Aufgabe |
|---|---|---|
| `extractYouTubeId` | `utils/youtube.js` | YouTube-ID aus URL/Text |
| `matchVideoToLocalFile` | `utils/videoMatching.js` | lokalen Videofeed an Library-Eintrag matchen |
| `openDatabase`, `saveDirectoryHandle`, `loadDirectoryHandle`, `saveMusicDirectoryHandle`, `loadMusicDirectoryHandle`, `verifyDirectoryPermission`, `getVideoFiles`, `getAudioFiles`, `getFileHandleByPath`, `createVideoFileIndex`, `findMatchingVideoFile`, `createVideoUrl` | `utils/localFileSystem.js` | File System Access API + IndexedDB-Handles für lokale Videos und Musik (getrennte Keys `videoDirectory`/`musicDirectory`) |
| `randomChoice` | `utils/mathUtils.js` | zufälliges Element eines Arrays |
| `showNotification` | `utils/notificationHelper.js` | UI-Notification (Quasar `Notify`) |
| `getGlobalLanguage` | `utils/browserUtils.js` | Spracherkennung |
| `contentMaxWidth` | `utils/layoutUtils.js` | Layout-Breitenwert |
| `dateUtils`, `timeUtils` | `utils/` | Datums-/Zeit-Helfer |
| `copyObject`, `getNewQuest` | `local_assets/RLG/` (`dataUtils.js`, `dataService.js`) | Objektkopie, neues Quest-Objekt |
| `repetitionWidth` | WorkoutBuilder (Helper-Region) | Breite für Reps-Anzeige |
| `calculateDurationInSeconds` | Timer-Modul | h/m/s → Sekunden |

Inline-Helper nicht ohne Grund in globale Utilities verschieben.

---

## 9. Feature-Kontexte

### 9.1 Video Library
- YouTube- und lokale Videos; Suche/Filter (Typ, Kategorie, Dauer), Sortierung (zuletzt, A–Z, zuletzt verwendet, Kategorie, Typ, auf-/absteigend). Kategorien: `Mixed`, `Calisthenics`, `Yoga`, `Qi Gong`, `Dance`, `Breathwork`, `Meditation`, `Music`; Typen: `bit`, `short`, `video`.
- **Lokale Dateien:** `showDirectoryPicker()` (File System Access API) als Feature-Erkennung; Handles in IndexedDB. Auf Android nicht zuverlässig verfügbar → `webkitdirectory`-Fallback für Brave/Safari/Ecosia als offene UX-Aufgabe. Die lokale Mediathek ist sehr groß (ca. 11 GB) → **keine vollständige Kopie in IndexedDB**.
- Seed-Videos haben feste IDs; der Seed-Merge läuft über die **youtubeId** (nicht `id`), fügt nur Neues hinzu und überschreibt nie Nutzerdaten. Beim Löschen werden Verwendungen in Workouts berücksichtigt.
- **Tags:** freies `tags[]` pro Video als **Zusatzfilter**; Anzeige über `VideoTagChips`, Suche inkl. Tags, Autocomplete im Edit-Dialog aus allen vorhandenen Tags (`existingTags`, case-insensitiv). Trim/Dedupe passiert beim Speichern in `VideoLibraryContent`; der Store hält die Tags unverändert.
- **Identität & Dedupe (07.11.2026):** Identität = `youtubeId` (normalisiert), nicht `id`; Seed-v3 stellte IDs von YouTube-ID auf UUID um, der Merge über `id` legte dadurch alles doppelt an. Der Store merged Seeds per Identität, räumt Duplikate beim Laden auf (Tags/Path/`lastUsedAt` zusammengeführt, erster Eintrag bleibt Basis), repariert ID-Kollisionen; alte IDs bleiben als `legacyIds` auflösbar (SkillTree/SkillContentSettings).

### 9.2 Workout Builder
- Videos in fester Reihenfolge, Reps pro Video, Vorlagen speichern, Videos abspielen, Fortschritt/Reps-Overlay.
- **Templates (02.11.2026):** `components/workout/WorkoutTemplates.vue` — Liste inline oben, Duplicate/Delete je Zeile (Delete mit Bestätigungsdialog `$q.dialog`), Settings-Dialog mit `VueDraggable` (Reihenfolge), Name/Save/New. Check-reset (Session/Daily/Weekly) sitzt als Badge am Eintrag; im Edit-Mode ist es ein Select-Chip (`template-period-select toolbar-btn`, Chevron im Label rotiert beim Öffnen) und öffnet die Modi direkt. UI-Label „Templates", intern weiter `storeWorkouts`/`hgc-workouts` (im Sync; Seed-Guard: mit Login kein Seeding). Playlist-Schema speichert `trainingType/sets/reps` + Herkunft (`source:'skill'`, `skillTitle`, `skillVideoKey`).
- **Checkbox-Tracking (13.11.2026):** `videoKey` = `yt:`+youtubeId / `local:`+UUID. Check = Marker (`sessionId/reps/sets/trainingType`) + `count += reps`, Uncheck nimmt genau ihn zurück. `follow` = Durchläufe, `reps` = angehakte Sätze (sonst Plan), `tutorial` = geloggte Reps (0 ok); davor builder-lokal (`sessionProgress`). Dauer: `follow` = Videolänge×Durchläufe, Sets/Reps = s/Rep×Reps (Default 5, je Item im Edit-Mode). Änderungen an abgehakter Zeile buchen neu (0 Sätze ⇒ uncheck). Zeilen-Toolbar: Durchläufe-Stepper nur bei `follow` mit >1 Durchlauf oder im Edit-Mode; der Tutorial-Zweig („Reps: n +“) ist an `tutorial` gebunden, nicht mehr Fallback für alle übrigen Typen; `hasPlaylistToolbar()` blendet die untere Zeile ganz aus, wenn sie leer wäre; in genau diesem Fall sitzt der 3-Punkte-Button in der Kopfzeile (`PlaylistEntryOptions.vue`), sonst unten rechts wie bisher. `reps` zeigt im View-Mode nur die Satz-Chips, daneben klein/grau Reps pro Satz und Gesamt-Reps (`totalRepsOf()`, i18n `repsPerSetShort`/`repsTotalShort`); die Sätze×Reps-Inputs gibt es nur im Edit-Mode.
- **Skill-Mastery aus Workouts (14.11.2026):** Playlist-Item trägt `skillRef {treeId, nodeId}` (Template-sicher). Nur Sets/Reps: **1 Rep = 1 Mastery**, gebucht über `skilltree-store.addSkillMastery()` (clamp 0–10.000, XP unberührt); Marker speichert `skillRef` + gebuchte `mastery` für exaktes Uncheck/Resync. Fehlender Tree/Node (oder Alt-Item mit `source:'skill'` ohne Ref) ⇒ „nicht verbunden“-Icon/-Tooltip in Playlist + Player-Menü, keine Mastery-Buchung.
- **`VideoPlayer.vue` ist wiederverwendbar** und in Video Library, Workout Builder und SkillTree (Slot `top-right`) im Einsatz (Fullscreen selbst; `m` = mute). Burger (`menu`) zwischen Previous/Fullscreen öffnet ein `q-menu` mit Loop/Mute/Musikplayer. Fullscreen fixiert `<html>` + Video-Container, damit Overlays/Dialoge darüber bleiben. Im Builder wird der Overlay-Check bei Sets/Reps zum Menü (`trackAsMenu` + Slot `track-menu`; `holdControls()` hält das Overlay offen; Reps-Stepper ±1/±5). Klicks auf Playlist-/Library-Einträge laden nur (`preloadOnly()` setzt `playRequested` zurück), Start nur über Play.
- **Overlay-Auto-Hide (02.11.2026):** strikt inaktivitätsbasiert (4 s, nur während Wiedergabe); jede beobachtbare Interaktion zeigt das Overlay und startet den Timer neu. Hover/Pause/Fokus blockieren das Ausblenden **nie** — das YouTube-iframe schluckt `mousemove`, eine Hover-Ausnahme hielte das Overlay sonst dauerhaft sichtbar.
- **Overlay-Grenzen & Tracking:** Mausbewegung über dem iframe ist nicht erkennbar (nur `mouseenter` am Container, API-State-Wechsel, eigene Buttons). Beide Varianten (unten + `top-right`, z. B. SkillTree-Track-Menü) hängen an `.video-overlay--hidden`; der **kombinierte** Selektor ist nötig, sonst gewinnen die Basisklassen per Quellreihenfolge. Videos gelten ab den letzten 80 % der Wiedergabe als getrackt (offene Debatte PRIO 1: echte Mindestspielzeit).
- **Builder-Oberfläche (18.11.2026):** Playlist-Settings (`tune`) steuert Checkbox-Spalte, Tag-Chips und Description beider Listen (Default an, `hgc-config`). Ein-/Ausklappzustand von Templates (`workoutTemplatesExpanded`) und Filter (`workoutFiltersExpanded`) sowie Library (`workoutLibraryCollapsed`, Tri-State `null` = Default nach Screen) liegt gerätespezifisch in `hgc-config`; Defaults: Templates/Filter offen, Library Desktop offen / Android zu. Library-Chevron auf allen Größen (Desktop 36 px, Android 32 px). Listen-Padding rechts nur bei sichtbarem Scrollbalken (`offsetWidth - clientWidth > 1`); der Listen-Wrapper `.builder-lists` hat 8 px, ab 600 px 16 px (deckungsgleich mit dem Section-Padding).
- **Sections ein-/ausklappbar:** Templates und Filter nutzen dasselbe Header-Muster: Chevron links (36 px, nicht dense), eingeklappt Text (`Templates:`/`Template: <Name>` bzw. `Filter: <Zusammenfassung>`, Kategorie/Dauer/Local ohne Video-Typen, sonst „Alle"). Ausgeklappt sitzt der Filter-Chevron **in derselben Zeile** wie die Filter-Inputs. Die Filter-Section hat einheitliches Padding 16 px oben/unten und eine feste Zeilenhöhe (40 px), dadurch ist sie beim Ein-/Ausklappen gleich hoch. Bei Templates sind die Header-Buttons (Edit/Settings) genauso 36 px hoch wie der Chevron – der Titel sitzt dadurch in beiden Zuständen identisch.
- **Speed-Slider im Player (18.11.2026):** eigener Button (`mdi-speedometer`) im Burger-Menü mit `q-menu` + Slider (0.25–2, Schritt 0.25). Player hält `speed` lokal, wendet die Rate selbst an und emittiert `change-playback-rate`; der Builder speichert sie am aktiven Playlist-Item.

### 9.3 Skilltree
- Vue Flow; Beispiele: Breakdance, Akrobatik. Node-Felder: Titel, Beschreibung, Icon, Seltenheit (`common`–`legendary`), Mastery (0–10.000), Status (`locked`, `available`, `active`, `mastered`). XP = Wissen, Mastery = Umsetzung (Doku in TODO.md). **Skill-Content:** `content`-Array, IDs via `crypto.randomUUID()`, Reihenfolge = Anzeige; `contentSettings` ist entfernt und **nicht wieder einführen** (Editor: `SkillContentSettings.vue`, Text-/Video-/Bild-/Link-Blöcke, `VueDraggable`).
- Seed-Skilltrees werden als **neuer Skilltree angelegt**, nie überschrieben. Der Seed `example` („Beispiel-Tree“, 11 Nodes) ist der Onboarding-Tree: er steht zuerst in der Liste und ist Default-`activeSkillTreeId`; er zeigt alle Zustände, Rarities und Kantentypen mit Erklärtexten (`data/skilltree/example.js`). Die Beschreibungen sind HTML (RichTextView). Bild-Cover ist standardmäßig an (`coverLayout: true`).
- **Mastered-Regel:** „Gemeistert“ gilt nur bei voller Mastery (`10.000`). Sinkt der Wert wieder darunter, wird der Skill automatisch wieder `active` (Gold/Ring verschwindet); Header-Gold folgt dem prerequisite-Branch. Ein „Gemeistert“-Status ist damit kein endgültiger Meilenstein mehr und über die Mastery rücksetzbar; im Detail-Panel ist die Option „Gemeistert“ unter 100 % deaktiviert.
- **Mastery, XP & Charakterpunkte:** Achsen (Umsetzung/Wissen), 0-10.000/0-3.000, Level abgeleitet; XP ab `available`, Mastery ab `active` editierbar. Modi Binär/%/Balken/Stufen, Defaults `bar`/`off`. View: Bar/±; Levels = 5 Striche + Bar (Gear). Punkte nur im Stufen-Modus, `active`/`mastered`, 1/Stufe: Tree-Leitwert (`skillTreePointStats`), Skill-Override `pointStat` (`none`=aus), Summe in `skillPoints.js` (ohne Embeds), Profil live. Schwellen Mastery 2000er, XP 600er, Dreyfus/Gaming.
- **Schnellsteuerung nur im Edit:** +/− unter Mastery- und XP-Bar (große Schritte, −1, +1) nur im Bearbeiten-Modus; im View bleibt die Verantwortung beim Workout-Tracking, nicht bei manueller Selbsteinschätzung.
- **Fortschritt loggen:** Panel-Button mit Modus Reps | Wissen | Workout; Chips setzen nur den Feldwert, ±1/±5 steuern ohne Tastatur. Reps → Mastery (Standard 1/Rep), Minuten → Punkte (Standard 4/min; Wissen = XP, Workout = Mastery); Raten zentral in `hgc-skilltree-settings`, im Profil änderbar (ganze Zahlen). Alles im selben Tages-Eintrag (`count`, `minutes`, `workoutMinutes`); Minuten-Chips editierbar und rückbuchbar. Menü: Kopf/Aktionen fix, Tabs+Formular scrollen.
- **Gemeinsamer Buchungs-Kern (17.11.2026):** `services/tracking/trackSkillProgress.js` bucht Reps/Minuten/Video über die Stores, liest den Skill-Stand vorher/nachher und liefert `{entry, skill, rewards, levels}` mit den tatsächlich angewendeten Werten. `useSkillTrackingFeedback().announce()` zeigt Zahlen/Stufen. Log-Menü und Skill-Video nutzen ihn; der Builder folgt.
- **Live-Sync nach Tracking (17.11.2026):** Die Seite hält eine Node-Kopie; `applyTrackedSkillValues(result.skill)` schreibt Mastery/XP/State zurück in lokale Nodes und das offene Panel. Balken wachsen mit Feder-Transition + kurzem Bump, der Node pulsiert (Scale). Store bleibt Quelle der Wahrheit.
- **Stufen-Up beim Loggen (17.11.2026):** `submitTrackSkill` und das Skill-Video-Menü buchen über `trackSkillProgress` und melden per `announce`: Belohnungszahlen unten mittig, Stufe am auslösenden Button – aber nur im **Stufen**-Modus. Andere Tracking-Wege (Builder-„Track video“, ±-Buttons) zeigen noch keine Stufen-Animation.
- **Anzeige-Optionen als QMenu:** je ein Zahnrad pro Achse im Edit-Panel; Mastery-Zahnrad öffnet nur das Mastery-Select, XP-Zahnrad nur das XP-Select (inkl. „Aus“). Kein gemeinsamer Dialog mehr, keine geteilte `progressOptionsOpen`-State-Variable.
- **Design-Vergleich (TEMP):** `SkillNode` akzeptiert `designId`/`data.designOverride`; die Design-CSS-Variablen gelten zusätzlich für `skill-node--design-<id>` (global, weil Vue-Flow-Nodes außerhalb des Scopes rendern). Temporärer Seed `designTest` ("Design Test", 5 Nodes: Modern/Fantasy/Arcane/Alt/Aktuell, gleiche Rarity/Mastery); nach dem Vergleich 4 Nodes + Seed/`data/skilltree/designTest.js` entfernen. Styles: `src/css/skilltree-{flow,node-designs}.css`.
- **Konzept (offen, Details in `TODO.md`):** Drei Varianten — **A Skillgraph** (Wissen: was hängt womit zusammen), **B Progression Tree** (Lernpfad: was als Nächstes), **C Quests & Challenges** (Aktionen: was konkret tun). Level-Labels geplant: „Neu", „Theoretiker" (viel XP, wenig Mastery), „Praktiker" (wenig XP, viel Mastery), „Sehr erfahren" (beides hoch) — als Ergänzung/Ersatz der Dreyfus/Gaming-Namen.
- **Node-Typ wechseln:** 3-Punkte-Menü „Durch Header/Skill ersetzen“; ID, Titel, Position und Verbindungen bleiben. Skill → Header verwirft Skill-Daten, Header → Skill erzeugt Defaults. Header haben `multiline` (Default false): im Detail-Panel per Checkbox; aus = einzeilige Pille/Input, an = Textarea + `pre-wrap`-Titel (max. 360 px, Zeilenumbrüche bleiben). Danach Verfügbarkeit/Header-Gold neu berechnet.
- **External-Link-Node:** `+`-Menü → „External Link“ (Titel + URL; fehlendes `https://` wird ergänzt, nur http(s) erlaubt). Klick öffnet die URL in einem neuen Tab; das 3-Punkte-Menü bietet Bearbeiten/Löschen. Reiner Info-Node ohne State/Mastery, verhält sich für Voraussetzungen transparent wie ein Header, ist verbindbar sowie multi-select-/dragfähig.
- **Node-Größe ist titelunabhängig:** alle Skill-Nodes sind fix `160×148` (CSS-Fallbacks, Klasse `skill-tree--fixed-node-size`), Titel max. 2 Zeilen mit Clipping. Gilt auch für eingebettete Sub-Trees. Die frühere Root-Messung (`uniformNodeSizeRoots`) ist entfernt – vorher machten lange Titel Nodes breiter und eingebettete Nodes hatten keine feste Größe.
- **Settings & Tracking:** Border (Modern/Fantasy/Arcane) + Checkboxen; Slider Mastery = Rarity, XP = Hellblau. Skill-Video: `trainingType` + `category`; Workout/Wissen = Standard 4 Punkte/Min, Reps = Standard 1/Rep, im Profil einstellbar; XP ab `available`, Mastery ab `active`. Builder erbt/übersteuert, Dauer aus Player-Cache; Löschen bucht zurück. Tree-Wert im Dialog; Toolbar faltbar; Cover-Titel deckend.
- **Bibliothek-Bearbeiten statt Inline-Select:** Die Tree-Liste zeigt unter dem Namen nur eine graue Zeile „Charakterwert: <Stat>“ bzw. „Kein Charakterwert“; gesetzt wird der Leitwert im Dialog „Skilltree bearbeiten“ (Name + Charakterwert, über das Stift-Symbol).
- **Kantentypen:** Reihenfolge Voraussetzung → Empfohlen → Möglichkeit → Verwandt im Kantenmenü, Bulk-Drawer und Default-Select. Layout-Prio: prerequisite 4, recommended 3, possibility 2, related 1 (nur Fallback, wenn nichts Stärkeres eingeht); pro Ziel zählt nur die stärkste eingehende Kante. „Verwandt“ ist dauerhaft bei 20 % Deckkraft und leuchtet nur bei Hover/geöffnetem Detail-Panel der Endpunkte auf (Pfeile erst dann). Labels via i18n (`SkillTree.edgeTypes.*`).
- **Hover-Hervorhebung & Auswahl im View-Modus:** Option „Hover-Hervorhebung“ (Default an) zeigt Hover und geöffneten Skill voll farbig (opacity 1, ohne Graustufen); Branch-Nodes tun das für den Chevron ohnehin. In der Ansicht bekommt der geöffnete Skill den bestehenden Auswahl-Ring (`.detail-selected`, gleiche Optik wie `.selected`), ohne Vue-Flow-Selektion/Drag. Pane-Klick schließt Panel und Ring. Nach Klick: echter State-Look, bis die Maus den Node verlässt und neu betritt.
- **Default-Verbindungstyp:** Einstellungen → „Neue Verbindungen“ (kompakter `q-select`: Prerequisite/Empfohlen/Verwandt) speichert `defaultEdgeType` in `hgc-skilltree-settings` (Default `related`); `handleConnect` nutzt den Wert, bei `prerequisite` inkl. Zyklusprüfung.
- **View/Edit-Toggle & Status-Hinweis:** Das Icon zeigt die Aktion – View = Stift („Bearbeiten aktivieren“), Edit = Auge („Zur Ansicht wechseln“); gilt für Canvas-Toolbar und Detail-Panel. Im Edit liegt der State-Text als kleine Pille `position: absolute` auf dem SkillOrb (`pointer-events: none`, dunkle Füllung, glühender Rand, 8,5 px), im View `visibility: hidden`; mobil trennt `q-separator inset` Header und Scrollbereich.
- **Bild verschieben & speichern (Edit):** 3-Punkte-Menü → „Bild verschieben“ macht das Bild greifbar (Draggen `imageFit.x/y` in %, 1:1 zum Zeiger auch bei Canvas-Zoom, Mausrad/Pinch `scale` 1–4). Neue Bubble „frei“ erlaubt Verschieben über den Bildrand hinaus (`imageFit.free`), default bleibt begrenzt; „✓“ speichert `imageFit={x,y,scale,free}`, „Bild zurücksetzen“ löscht es. Clipping bleibt `overflow: hidden`.
- **`+`-Button:** nutzt als Primäraktion dieselbe Purple-Optik wie „Layout“ (`__icon-btn--accent`, `#7c3aed`/`#6d28d9`).
- **Toolbar mobil (≤600px):** Ansicht einzeilig – kompakter Tree-Select + 32-px-Aktionen; Edit blendet eine zweite Zeile nur mit Auswahlmodus/+ /Layout ein. Trainings-Playlist liegt im 3-Punkte-Menü (Dialog), Einstellungen bleiben in der Toolbar; kein Überlauf bei 360/320 px. Eingeklappt bleibt nur die Chevron-Pille. Das 3-Punkte-Icon zeigt die Playlist-Anzahl als Badge.
- **Emoji-Picker:** `components/general/EmojiPickerButton.vue` kapselt `vue3-emoji-picker` v2 als `q-menu`-Button (Suche, Kategorien, Skin Tones, deutsche i18n, Dark-Theme; Emoji-Daten lazy beim Öffnen). Props für Theme/Kategorien/Raster/Positionen/i18n, Events `select|open|close`, `defineExpose`. Im Detail-Panel eine Zeile: Icon-Input (1 Graphem), Picker, Bild-Menü (URL/Upload), Trash.
- **Länderflaggen:** Windows' Segoe UI Emoji enthält keine Flaggen (zeigt „CN“ statt 🇨🇳). Deshalb hängt `assets/fonts/TwemojiFlags.woff2` (77 KB Subset, Twemoji/CC-BY-4.0, nur `U+1F1E6–1F1FF`) global im Body-Font-Stack; dank `unicode-range` lädt sie erst, wenn eine Flagge erscheint, alle anderen Emojis bleiben System-Font.
- **Rich-Text – Architektur:** `RichTextInput.vue` (Quasar `q-editor`) und `RichTextView.vue` trennen Eingabe/Ausgabe. Gespeichert wird HTML; Altbestand als reiner Text wird in `utils/richText.js` lazy zu `<br>`-HTML normalisiert (kein Storage-Key-Wechsel), bestehende Entities (`&amp;` etc.) werden nicht doppelt escaped. `RichTextView` rendert nur DOMPurify-bereinigt (Allowlist, **kein `style`**); `RichTextInput` bereinigt nur Werte von außen, eigene Emits bleiben unangetastet.
- **Rich-Text – Toolbar:** Fett/Kursiv/Unterstrichen, Textfarben (Dropdown inkl. Standardfarbe), Listen, Formatierung entfernen, Undo/Redo; leer = 4 Zeilen (`min-height: 6.5rem`), Auto-Expand bis `65vh`, danach scrollt der Editor intern. `body { font-weight: 300 }` macht `<b>` sonst nur zu 400 – Editor und View setzen `b/strong` auf 700 (ebenso `i/em`, `u`, `s/del`).
- **Rich-Text – Editor-Optik:** Die native Auswahl färbt Text weiß; `::selection` im Editor ist transluzent (`rgba(124,58,237,.35)`) mit `color: inherit`, damit die Textfarbe beim Markieren sichtbar bleibt. Im Detail-Panel gleiche Optik wie die Feld-Inputs (`#2a2a2a`, Rand `#444`, Radius 8 px, Fokus `#333`/`#a78bfa`) statt Quasars `q-dark`-Schwarz.
- **Beschreibung im View:** `RichTextView` hat `collapsible` + `collapsedLines` (Default 3): geklemmt via `max-height: collapsedLines * 1.5em`, Toggle „Mehr/Weniger anzeigen“ nur bei Überlauf (`scrollHeight` > Limit, Messung per `ResizeObserver`); im Detail-Panel aktiv. Der Toggle erbt bewusst die Panel-Textfarbe (`color: inherit`), nicht die Primär-/Rarity-Farbe.
- **Persönliche Notiz & Export:** Optional `personalNote` pro Skill (Rich-Text, eine Notiz). Im View steht sie wie die Beschreibung collapsible mit Badge „Privat“ (Import: „Kommentar des Erstellers“), im Edit als eigener Block unter der Beschreibung. Export-Dialog: Notizen (aus), Mastery/Status (an); abgewählte Felder werden entfernt. Payload `formatVersion: 2` + `exportOptions`; Import setzt `personalNoteOrigin: 'imported'`, Bearbeiten macht sie zu `own`.
- **Gewicht beim Skill-Tracking:** Das Track-Menü erfasst optional `weight` (kg, 0–2000). Statistik-Einträge aggregieren pro Skill/Tag: `count` = Reps, `weight` = gewichtetes Mittel, `weightSum`/`weightedCount`, `weightMin`/`weightMax`. Anzeige als „· 20 kg“ bzw. „· Ø 23,33 kg“ bei gemischten Gewichten – im Detail-Meta und in der Statistik-Zeile neben den Reps. Ohne Gewicht bleibt alles wie bisher.
- **CSV-Tabellen in Beschreibungen:** Toolbar-Button „CSV als Tabelle“ (`mdi-table-plus`) im Rich-Text-Editor; der Dialog akzeptiert Komma/Semikolon/Tab, RFC-4180-Quotes, erste Zeile optional als Kopfzeile. Ergebnis ist echtes HTML (`<table>`), gespeichert wie jeder Rich-Text; der Sanitizer erlaubt Tabellen-Tags (ohne `style`). Tabellen sind `table-layout: fixed` mit Umbruch, damit sie im 360-px-Panel ohne X-Scrollbalken passen.
- **Multi-Skilltree (Composition, v1):** `schemaVersion: 2`; jeder Tree hat `territory` (Welt-Bounding-Box) und `composition.subtrees[] = {treeId, order, mode, frameOrigin}`. `mode: 'reference'` = reine Verlinkungskarte ohne Nodes, `mode: 'embedded'` = aufklappbarer Frame mit sichtbaren, klickbaren Nodes (read-only; Bearbeitung über „einzeln öffnen“). Nur ein Level; verschachtelte Sub-Trees werden abgelehnt, Zyklen bereinigt. Fehlender `mode` wird als `reference` normalisiert.
- **Karten/Frame – Menü & Aktionen:** 3-Punkte-Menü oben rechts (`top/right: -15px`, Bubble wie `SkillNode`); beim eingebetteten Frame hängt es am Header (Karte), nicht an der Territorium-Ecke. Menü: Moduswechsel (Referenz ↔ eingebettet), Zuklappen/Aufklappen, Löschen der Verknüpfung (Tree bleibt); nur der Pfeil-Button öffnet den Tree, der Kartenkörper bleibt draggable. Umbenennen: Stift je Zeile, `skillTreeTitles`-Override wirkt live in Karte/Frame.
- **Menü-Button-Skalierung:** 3-Punkte- und Bild-Zoom-Buttons sind standardmäßig so groß wie der Einklapp-Chevron (20 px) und wachsen/schrumpfen mit dem Canvas-Zoom – sichtbar begrenzt auf 50–150 % (10–30 px). `menuScaleForZoom()` rechnet gegen den Zoom (`--skilltree-menu-scale`). Gilt auch für Header, Karte, Frame und Kanten-Bubble.
- **Zoom-Buttons:** Vue Flows ±-Controls zoomen nur um Faktor 1,2. Beide sind per `#control-zoom-in/out`-Slot ersetzt (`ControlButton`, gleiche Optik) und rufen `stepZoom(±1)` auf: ×2/÷2 relativ zum aktuellen Zoom, geklemmt auf `minZoom`/`maxZoom` (0,1–8), 160 ms Animation + `startZoomInteraction()`. Labels als Text (`skill-tree__zoom-label`): „½“ (rein) und „×2“ (raus) bei 12 px; Disabled via `zoomInDisabled`/`zoomOutDisabled`.
- **Zweige einklappen:** Nodes/Header mit Nachfahren (alle gerichteten Kanten inkl. `related`, ohne Karten/Frames) zeigen unten links eine Pille: offen = Chevron nur bei Hover/Fokus (Touch: immer), eingeklappt = „⌄ N“ dauerhaft, auch im View-Modus/Reload. Branch-Nodes heben beim Hover nur die State-Dämpfung auf, damit der Chevron lesbar ist – kein Overlay über dem Node. `collapsedNodes` liegt pro Tree im Store, Ausblenden via `hidden`. Auch eingeklappt gilt die normale State-Dämpfung.
- **Visuelle Unterscheidung & Zugeklappt:** Referenzkarte = solide Primärfarbe, Link-Icon, Meta „Referenzkarte · nur Verlinkung · n Skills“, keine Nodes; eingebetteter Subtree = gestrichelter Container (Territorium), Header-Meta „Subtree · n Skills · gemeistert/zugeklappt“, per Chevron/Menü auf-/zuklappbar. Zugeklappt bleiben Rahmen + „zugeklappt“-Label, Header zentriert; Alt-Einträge sind `reference`, Umstellung im Menü, neue direkt `embedded` + offen.
- **Bibliothek – Sections (Demo 09.11.2026):** Zwei Accordion-Sections (`group`): „Skilltrees“ (immer zu) und „Skills“. Section-Body max. 55vh (scrollt intern), dadurch bleibt der Skills-Header sichtbar. Skills sammelt Nodes aus Seeds + Store, gruppiert nach Titel, mit Suche/Autocomplete (Clear null-sicher) und Liste (max. 100). Link-Button springt in den Tree, zentriert/selectiert den Node (Desktop: Menü bleibt offen, mobil zu). Identität/Dedupe + Workout-Builder: Phase 2–4.
- **Trainings-Playlist (10.11.2026):** Video-Menü: „Zur Trainings-Playlist" (Toggle per `videoKey`, `mdi-playlist-plus/check`). Staging = `workoutSkillPlaylist` in den Skilltree-Settings (Store-TODO). Toolbar: Drag, Untertitel/Tree, Remove, Clear (Confirm). Einfügen ersetzt die Builder-Playlist (Confirm, Templates bleiben), neue Session, `source: 'skill'`, leert danach das Staging; Badge im Builder = Trainingsart-Select. Template-Save behält `source`/`skillTitle`/`skillVideoKey`.
- **Trainings-Playlist-Achsen & Badge (13.11.2026):** `source`/`trainingType`/`playback` getrennt; `repetitions` = Video-Durchläufe. Badge = Mini-Select (Diamond bei Skill-Herkunft; Primary, 18 px), **nur Edit-Mode**, schreibt `trainingType` (auch Template). Labels Video/Sets/Reps (Werte s. §13); Menü: Hint „Sätze × Reps" + `ButtonInfoDialog mini` je Option (Statistik/Dauer/Tipp). `reps` = `sets × reps` + „Sets:"-Chips (lokal); `tutorial` = „Reps: x" + Primary-`+`.
- **`+`-Menü (Edit):** Neuer Header, Neuer Skill, Skill einfügen, Tree-Referenz, Sub-Tree (ohne Untertitel); bleibt offen bis `+`/`X`. Neuer Skill startet mit leerer Beschreibung. Embedded-IDs: `subtree-frame-<treeId>`, `subtree-node:<treeId>:<nodeId>`, `subtree-edge:<treeId>:<edgeId>`; Expand-Zustand in `hgc-skilltree-settings` unter `<mainId>:<subtreeId>`.
- **Nach dem Einfügen** wird der Viewport deterministisch auf den neuen Eintrag zentriert (`focusSubtreeEntry`, `setViewport` anhand von `frameOrigin` + Territorium/Kartengröße). `fitView()` allein reichte nicht: der neue Frame war beim ersten Messen oft noch nicht erfasst und blieb außerhalb des Viewports – dadurch wirkte „Subtree einfügen“ wie „nichts passiert“/alte Karte sichtbar. Der eingebettete Modus wird nach dem Add zusätzlich defensiv per `setSubtreeMode` gesetzt.
- **Auto-Layout:** Dagre layoutet Skill-/Header-Nodes. Referenzkarten/-Frames mit Verbindung werden danach bevorzugt am verbundenen Node platziert (rechts/links/darunter/darüber, Kollisionsprüfung mit 40 px Puffer); ohne Verbindung oder ohne freien Platz landen sie in der Fallback-Spalte rechts (Umbruch bei Überhöhe). Alles animiert, Endposition per `moveSubtree` in `composition.frameOrigin`, danach `fitLayoutContent()`.
- **Layout & Hervorhebung (12.11.2026):** Filtermenü: `skillHighlightMode` (`focus`/`focusUsage`/`usage`/`recency`/`neglect`/`mastery`/`state`), Stile `glow`/`fade`/`ring`, Zeitraum 7/30/90 T. Fokus-Stufen 1–3 (`focusTier`/`focusUpdatedAt`, Export default aus). Nutzung = Skill-Reps mit Abklingen; Heat via CSS-Variablen. Layout-Presets: Standard, Fokus unter Skill, Prerequisite-Mitte; Karten/Frames lokal am stärksten Anker, Fallback nur ohne Kante. Filter-Button aktiv markiert.
- **Detail-Panel-Deko:** Die vier Arcane-Eckornamente sind entfernt – sie lagen im Scroll-Container (untere Ecken am Scroll-Inhalt statt am sichtbaren Panel) und erzeugten durch `left/right: -2px` einen 2-px-X-Scrollbalken. Panel hat jetzt `overflow-x: hidden`; vertikales Scrollen bleibt. Im mobilen Sheet trennt ein `q-separator inset` den fixen Header vom Scrollbereich. Auge/Stift auch im View-Modus (Toolbar-Wechsel live, Panel-Modus sticky; Reset bei Canvas-Klick/Tree-Wechsel).
- **Auswahl & Multi-Drag:** Strg+Klick ergänzt/entfernt, Klick ohne Strg einzelner Node, Hintergrund leert. Strg+Drag = Box; Auswahlmodus sammelt Boxen bis zum ersten Node-Drag. Additive Boxen behalten die Auswahl schon beim Ziehen (sonst leert Vue Flow pro Move). Subtree-Drag-Toggle unter Auge/Stift: zieht Folgenodes (prerequisite/recommended/possibility; related nur ohne stärkere Kante). Karten/Frames draggable, Persistenz `moveSubtree`. Auswahlmodus persistiert (`skillSelectionMode`).
- **Fokus-Ansicht „3 page view“ (12.11.2026):** Toolbar im Bibliotheks-Menü; Full-Page `/skill-tree/focus` mit 3 Spalten: Tree-/Scope-Select + Jump (`toolbar-btn`), darunter read-only `SkillTreeMiniView` (Fit-View beim Wechsel, Ctrl+Pinch-Zoom Faktor 4, weiche Selects). Header mit `data.scopeRoot` erscheinen als `Tree › Header`; Scope folgt starken Kanten. Slots: `focusViewTreeIds` + `focusViewScopeRoots` (max 3, Sync); Jump speichert `activeSkillTreeId`. Offen: Sub-Trees, Node-Jump.
- **Freischalt-Animation (12.11.2026):** Filter-Toggle `skillUnlockAnimation` (Default aus, Settings/Sync). Nach Aktivierung werden neu `available` gewordene Skills (max. 10, x-sortiert) nacheinander zentriert (40 % Viewport-Breite), per Web-Animations von gedimmt zu hell + Glow (~1,8 s/Skill); danach exakter Viewport-Restore. `prefers-reduced-motion` wird respektiert; kein Trigger bei Load/Edge-Änderungen.
- **Track-Video-Kategorie (13.11.2026):** „Track video“ im Skill-Video-Menü öffnet ein Panel mit `q-select` (`videoCategories`) und Senden/Abbrechen. Default = gültige `video.category`, sonst `Mixed`; Override landet nur im Statistik-Eintrag (`trackVideo(video, {category})`), nicht in der Video-Library.
- **Verbindungen kollektiv umwandeln:** Im Auswahlmodus klappt unter dem Auswahl-Button ein Drawer-Tab (`v-if`) mit Anzahl-Badge der Verbindungen zwischen markierten Nodes heraus. Menü: Zusammenfassung „N Verbindungen zwischen M Nodes“, die drei Typen mit Haken beim gemeinsamen Ist-Typ; mobil dieselben Einträge im Dots-Menü. Umgestellt werden nur Kanten mit beiden Enden in der Auswahl; Prerequisite prüft Zyklus/Visual-Skip pro Kante, Ergebnis als Toast, Overrides in `edgeOverrides`.
- **Verknüpfen & Info-Nodes:** Karten/Frames haben dieselben `anchor-*`/`grab-*`-Handles wie Skills, sind im Edit connectable; Kanten rein visuell (nur `related`/`recommended`, Prerequisite wird zu `related`, im Menü ausgeblendet), Auto-Layout nutzt sie nur zur Kartenplatzierung, Endpunkt-IDs werden beim Moduswechsel umgeschrieben. External Links sind ebenfalls Info-Nodes; Prerequisite-Kanten dorthin werden zu `related` normalisiert. Kantenfarbe theme-aware (`#d1d5db` dark / `#94a3b8` light).

### 9.4 RLG / Selbstmanagement
- Seiten und modulare Layouts über `useRLGPagesStore`; Quests, Dailies (Datum-Historie + Wochenziele), Notes, Bar, Tracker, Timer. Quest-Dialog mit Name, Beschreibung, optionalem `valueInputActive`; Statistiken über `useStoreQuestStatistics`.
- **Quest-Klassifikation (02.11.2026):** pro Quest `difficulty` (`''` | `trivial`…`veryHard` → Titelfarbe), `types[]` (`solo, group, elite, chain, daily, repeatable` → `q-badge`-Pills unter der Beschreibung), `priority` (`0` = keine | `1`–`4` → Flaggen-Icon). Absolute Selbsteinschätzung, keine Referenzstufe; Defaults in `normalizeModule()`; Light-/Dark-Farben getrennt in `QuestsModule.vue`.
- **Quest-Settings:** `questsStartWithNeutralDifficulty` (Default `false`) setzt bei neuen Quests `difficulty = 'normal'`. `questFontFamily` (Default `''` = Roboto) setzt die Schrift von Titel/Beschreibung über `--quest-font-family` (Karte in `QuestsModule`, genutzt in `QuestRow`).
- **Quest-Struktur (02.11.2026):** rekursiv `children[]` (beliebige Tiefe); Rendering/Drag in `QuestRow.vue`, Top-Level in `QuestsModule.vue`; Drag über die ganze Zeile (`.no-drag` als Filter), alle Listen `group="quests"`; „+" oben/unten (nur Drag-Modus) steuert Einfügeposition; 3-Punkte-Menü on hover (nur Desktop) mit Bearbeiten/Löschen; Konstanten in `data/RLG/questClassification.js`.
- Übersetzungen über `$t(...)` / vue-i18n.

### 9.5 Page Builder
- Neue Module: `type`, `id: crypto.randomUUID()`, `title: ''`; Speichern aktualisiert `existingEntry[0].data[0].title`, `data[0]` wird je Typ initialisiert. Timer-`case`-Initialisierung im README-Altstand vorgeschlagen — **aktuellen Code prüfen, bevor angewendet**.

### 9.6 RLG Timer (Wissensstände, komprimiert)
- Felder `durationHours/Minutes/Seconds` + `repeatEnabled`/`repeatIntervalMinutes` (Defaults 0/5/0 · aus · 30); Start/Pause/Fortsetzen/Abbrechen. Countdown läuft im Worker (`src/worker/timer.worker.js`, `tick`/`finished`); `updateCountdown()` synchronisiert nur bei Pause/Visibility.
- Notification via SW-Registration: `tag: hgc-timer-<Zeit>-<runId>` (jede einzeln), `requireInteraction: true`, `vibrate`.
- **Wiederholung:** nach Ablauf alle 5–120 min (Default 30) bis „Stopp"; Timeout-Kette, `timerRepeatNextAt` wird persistiert. Lauf liegt in `data[0]` (`timerEndTime`/`timerPaused`/`timerRemaining`/`timerRepeating`) → Reload setzt fort, verpasste Erinnerung feuert einmal nach. RLG-Seite per `keep-alive` → Seitenwechsel bricht nichts ab. **V1-Limit:** kein Hintergrundtimer bei geschlossenem Tab/PWA.
- Android: website-spezifisch Vibration + Banner aktivieren (Permission allein reicht nicht). Debounce-Listener: Funktionsreferenz für `removeEventListener`.

### 9.7 Zentrale Videoidentität und Verknüpfungen
- Video Library ist die zentrale Verwaltung; Skilltrees/Workouts referenzieren Videos per `id` (`videoId`/ID-Liste) statt sie zu kopieren. Ein Video kann mehrfach verwendet werden. Stabile UUIDs: beim Laden/Aktualisieren **nie neu generieren**; Seed mit festen IDs, neue Nutzerdaten mit UUID zur Erstellungszeit.
- **Offene Architekturfrage:** ob die Verwendungs-Zuordnung ausschließlich in den Skilltree-/Workout-Daten liegt oder teilweise auch im Video-Datensatz — anhand des Codes festlegen; redundant an mehreren Stellen speichern ist zu vermeiden.
- Migration bestehender YouTube-Referenzen: Bestand vor Änderungen sichern; Backup/Restore muss Video-Datensätze **und** referenzierende Skilltree-/Workout-Daten einschließen.

### 9.8 WorldPeaceMap
- **Architektur:** Vue-Flow-Graph in `src/pages/WorldPeaceMapPage.vue`; Node-Komponente `src/components/worldpeace/WorldPeaceNode.vue`, Hintergrundbild über `WorldPeaceMapNode.vue` (4096×2048, `pointer-events: none`, damit Klicks durchfallen).
- **Content-Pipeline (Kernstück):** Nodes liegen als **eine Markdown-Datei pro Node** unter `src/data/worldpeace/nodes/*.md` — YAML-Frontmatter plus Markdown-Body. Geladen via `import.meta.glob('./nodes/*.md', {eager: true, query: '?raw'})` in `src/data/worldpeace/index.js`; Frontmatter wird mit `yaml` geparst und mit **zod** validiert. Ein ungültiger Node wirft im DEV **hart** (`Ungültiger Weltfriedens-Node in "<file>"`), damit Tippfehler nicht unbemerkt durchgehen.
- **Schema** (`src/data/worldpeace/schema.js`): `id`, `label`, `position {x, y}`, `size`, `summary`, `status {text, lastChecked}`, `parties[]`, `facts[]`. `stance` ist ein **Enum** (`pro`/`contra`/`neutral`), kein Freitext — Grundlage für einen späteren Vergleichsmodus. Fakten brauchen zwingend eine `source` (URL), Parteien-Quellen sind optional.
- **Parteien-Registry** (`src/data/worldpeace/parties.js`): Der Node trägt nur `party: 'spd'`; Name und Farbe kommen zentral aus der Registry (`cdu, csu, spd, gruene, fdp, afd, linke, bsw`). `readableTextColor()` (YIQ-Luminanz) sorgt für lesbaren Text auf der Parteifarbe; unbekannte IDs löst `resolveParty()` neutral auf.
- **Detail-Panel** (`WorldPeaceDetailPanel.vue`): Alle Bereiche sind `q-expansion-item`. **„Beschreibung“** (startet offen) zeigt `summary` und darunter **„Ausführliche Beschreibung“** mit dem Markdown-Body; dazu **„Aktueller Stand“**, **„Position der Parteien“**, **„Fakten“** (alle geschlossen, unabhängig aufklappbar — kein `group`).
- **Detail-Panel-Optik:** Pergament-Look. Im Darkmode bleiben Expansion-Titel und Chevron braun statt weiß (Quasar setzt `.q-item--dark` auf `#fff`, wird per `:deep()` überschrieben).
- **Alte JS-Nodes** (`src/data/worldPeaceMap.js`) funktionieren unverändert weiter: Das Panel normalisiert `description` → `explanation` und rendert es als Markdown. **Noch nicht migriert** (~23 Nodes) — inkl. Kategorien-Ableitung offen.
- **Interaktion:** Hover = Kurzinfo (Label + Summary, auf Touch deaktiviert), Klick = Panel. Das Panel schließt per Klick auf die Map-Hintergrfläche (Node `id === 'map'`) oder Escape — **kein X-Button**, wie im SkillTree. Mobil als Bottom-Sheet (Snap 25/55/90 vh).
- **Fallstrick:** `WorldPeaceDetailPanel` bekommt in der Page `:key="selectedNode.id"`. Quasars `default-opened` wird nur beim Setup gelesen — ohne `key` würden aufgeklappte Bereiche von Node zu Node mitwandern.
- **Inhaltliche Regel:** keine politischen Behauptungen oder Quellen erfinden. Platzhalter sind deutlich markiert und werden vom Nutzer mit geprüften Quellen gefüllt.

### 9.9 Layout, Header & App-Modus
- **Header-Verhalten:** `headerMode` (Config-Store, **gerätespezifisch, nicht im Sync**): `normal` (immer sichtbar), `scroll` (Scrollen blendet nur aus, Reveal per Chevron/Pull), `auto` (von sich aus weg, keine Scroll-Logik, nur Chevron). Reveal-Buttons links vom Musik-Button, Settings bleibt rechts außen. `headerGradient` wählt ein Preset aus `data/headerGradients.js`; Header-Background als Inline-Style aus derselben Quelle wie die Swatches.
- **SkillTree-Viewport:** `:style-fn` setzt `height = floor(screen.height - header/footer offset)`; `overflow: hidden` auf der Seite, auf dieser Route zusätzlich `html/body` (Klasse `skill-tree-page-no-scroll`) – kein 1-px-Scrollbalken bei Zoom/Skalierung. Audio-Player ist fixes Overlay (kein `q-footer`), reserviert keine Höhe, liegt über dem Canvas; nur die Karte fängt Klicks.
- **SkillTreeREADME.md:** reine Konzept-/Visionsebene, keine Implementierungsdoku; §12 „Umsetzungsstand“ gleicht Konzept und Code ab. Maßgeblich bleiben AI-README (Architektur) und TODO (Arbeitsvorrat).
- **Desktop-Reveal:** Zieh-Geste am oberen Rand; ausgewertet wird erst nach `scrollend` (kein Raten von Gestengrenzen beim Mausrad). Touch hat **bewusst keine** Geste — konkurriert mit Pull-to-Refresh, Momentum und Adressleiste.
- **Manuelle Zugänge:** Header-Chevron-Up (ausblenden) · `WrapperHeader` rechts (Info + Chevron, auf Tool-Seiten 3-Dots-Menü) · SkillTree-Toolbar · WorldPeaceMap-Controls · RLG-Settings-Dialog.
- **Komponenten:** `wrapper/WrapperHeader.vue` (Titel exakt zentriert, Side-Buttons absolut), `layout/HeaderRevealMenu.vue` (Header anzeigen + Vollbild + Werkzeug-Select), `layout/ToolSwitcherSelect.vue` (Quelle `data/lifestyleTools.js`). `LayoutQuickMenu.vue` ist **entfernt**.
- **LIFESTYLE-TOOLS-Menü (17.11.2026):** Statistics ist der letzte Tool-Eintrag mit Vollbreite-Trennern davor/danach; Video Library steht nicht mehr in der Liste. Darunter linksbündig zwei Buttons mit Kurzlabels: „Videos“ (`mdi-bookshelf`, `/video-library`) und „Musik“ (`mdi-playlist-music`, `/music-library`); volle Namen („Videobibliothek“/„Musikbibliothek“) stehen im Tooltip und im Seitenkopf, Texte über `navigation.libraries.*` (DE/EN). `lifestyleTools` bleibt unverändert, damit `ToolSwitcherSelect` Video Library weiter anbietet.
- **Store:** `stores/layoutHeaderStore.js` — `headerVisible`, `hideHeader()`, `revealHeader()` (mit 8 s Auto-Hide, abgebrochen bei Hover), `setHeaderHovered()`, `syncFromSetting()`.
- **Favicon/statische Icons:** `utils/dynamicFavicon.js` zeichnet den Baum auf `settings.colorPrimary` (Canvas → Data-URL → `<link rel="icon">`); `index.html` nutzt `icons/favicon-*.png` + `favicon.ico` (altes Set in `public/icons/old-icons/`). Das dynamische Favicon ändert nur den Tab; PWA-/OS-Icon bleibt statisch (`manifest.json`), `apple-icon-*`/`ms-icon-144x144.png` sind nicht verlinkt, `hgc.png` nur noch in `pages/templates/VueTemplate.vue`; Browser cachen Favicons hartnäckig.

### 9.10 Challenges & Freunde (Social, Phase 2)
- Challenges: eigenes Tool `/challenges` (nicht RLG). Phase 2 = geteilte Cloud-Challenges (`challenges`/`challenge_participants`/`challenge_entries`, Status `pending|active|declined|finished`). Regeln: nur Freunde, genau zwei Teilnehmer; jeder schreibt/löscht nur eigene Einträge; beide dürfen beenden/reopen; Einheit nach Annahme fix; Owner löscht pending/declined/finished.
- Freunde: `profiles`/`friendships` (Freundescode, RPCs); **ein öffentlicher Name** `profile.name` ↔ `profiles.display_name` (`20261113_public_profile_name.sql`), Avatar via `20261113_profiles_avatar.sql`. Chat: `FriendChatWindow`/`useFriendChat`/`chatCrypto`/`chatIdentity`, E2EE ECDH-P256/AES-GCM, Passphrase-Backup (PBKDF2+AES-GCM, `20261113_chat_key_backup.sql`), 2k, 30 Tage; Designs/Transparenz in `hgc-config`. Anhänge (Skilltree/Workout/Challenge) als Demo-Metadaten im E2EE-Text.
- **Chat-Ungelesen:** `chat_conversations.user_{a,b}_last_read_at`, RPC `mark_chat_read`, `friend_overview.unreadCount`; Badge am Chat-Icon, Poll 20 s + Visibility, lokal beim Öffnen genullt (`20261116_chat_unread.sql`). Toggles in `hgc-config`: `unreadBadgeChat`/`Friends` (an), `unreadBadgeSettings` (aus); Header-Badges summieren alle Freunde, gemeinsame `UnreadCountBadge`.
- **Chat-Benachrichtigungen:** `services/notifications/browserNotifications.js` (SW, Fallback `Notification`), Chat-Toggle `chatMessageNotifications` (Default aus) in `hgc-config`; globaler `chat_messages`-Realtime-Kanal (RLS), Notify nur bei Hintergrund/`!hasFocus`, Klick fokussiert App; kein Web Push (Tab muss leben).
- UI: `FriendsDialog` (Header/Settings) + `CloudChallengeDialog` (Mitspieler 1–7, Modus, Typ/Regel, Titel, Deadline-Chips, sticky Footer, Validierung scrollt zum Fehler) + `useCloudChallengesStore`/`challengeApi` + `ChallengeCard` (Profilbilder); `hgc-challenges` Altbestand, **nicht im Sync**. Multi 2–8, Owner-Finish >2; Aktiv + Archiv-Karte; Typen 1–3; Header-Menü; SQL-Historie `supabase/migrations/` (00–02 angewendet, 03–05 offen), Realtime signal-only/debounced + Fokus-Fallback.

### 9.11 Quellen (empfohlen vs. eigene)
- Zwei getrennte Ebenen: **Empfohlene Quellen** (`/knowledge/recommended-sources`, `RecommendedSourcesPage.vue` + `data/knowledge/recommendedSources.js`, statisch/kuratiert, Kategorien + `subLinks`) und **Quellen** (`/knowledge/sources`, `SourcesPage.vue`, Nutzer-CRUD ohne Seed) mit Suchfeld (Titel+URL, Enter öffnet den ersten Treffer) und `+`-`q-menu` (Titel/Beschreibung/URL/Kategorie) rechts daneben.
- Beide nutzen dieselbe Listen-Optik: `q-list`, Main-Eintrag als `q-item`, Sub-Links eingerückt mit linker Linie. `WrapperInlineHeader` gibt es nur in der kuratierten Seite. Im Tool: Filterzeile mit Kategorie-`q-select` (Trefferzahl in Klammern, Suche berücksichtigt) und Sortier-`q-select` + Asc/Desc-Button; Sorten `createdAt` (Default, neueste oben), `lastUsedAt`, Name, Kategorie (Kategorie zuerst, dann A–Z), Manuell.
- Nutzerdaten: `useStoreSources` (`hgc-sources`, im Sync + Fullbackup), Felder `id/name/url/description/category/tags/subLinks/createdAt/updatedAt/lastUsedAt`; die drei Zeitfelder sind numerische Stempel (Eintrags-LWW), `markSourceUsed()` ist auf 5 min gedrosselt; `tags` ist reserviert (noch kein UI); leerer Start.
- Quellen-Liste: Titel → Beschreibung (grau) → URL (grau); bei Sortierung `createdAt` steht das Datum links vor der Beschreibung. Kategorie-Freitext im Formular wird nur getrimmt, Optionen case-insensitiv dedupliziert.
- i18n: `knowledge.recommendedSources.*` (statisch) vs. `knowledge.sources.*` (Tool inkl. Dialog-/Validierungstexten).

### 9.12 Ernährung / Nutrition
- **Zwei Ebenen:** read-only BLS-4.0-Katalog in `public/data/` (7.140 Lebensmittel, 985.261 Nährwerte) vs. persönliches Tagebuch in `useStoreNutrition` (`hgc-nutrition`, Schema 4). Einziger Katalogleser: `services/nutrition/nutritionCatalogService.js` (Version-Probe + IndexedDB-Cache); nie direkt `fetch` in Komponenten. BLS liefert nur Nährwerte pro 100 g inkl. Datenherkunft/Quellenangabe – **keine** empfohlenen Tageszufuhren; die bleiben eine separate Datenebene (z. B. D-A-CH/DGE).
- **Tagebuch:** `{schema: 4, target, pins, recipes, customFoods, days}`; `grams` ist immer die essbare Menge, optionale `weighedGrams`/`edibleShare` sind nur Herkunftsanzeige. `pins`/`recipes`/`customFoods` sind Objekt-Maps für den Merge. Datumsswitch nutzt `DateNavigation` mit Heute-Button. Nutrition ist in `SYNC_STORES`, Fullbackup und der globalen Migration v1→v2 enthalten.
- **Suche:** `services/nutrition/nutritionSearch.js` normalisiert, splittet Komposita, nutzt `nutritionSynonyms.js` und rankt Grundnahrungsmittel vor Gerichten. Der Katalog-Audit (7.140 Namen) deckt getrennte Schreibweisen (`Haferflocken` → `Hafer Flocken`, `Brokkoli` → `Broccoli`), Plural-/Kasusformen, regionale Begriffe (`Karfiol`, `Marillen`, `Paradeiser`) und englische Varianten ab. Zustandsfilter sind Einschlussfilter; fehlende Zustände laufen unter „ohne Angabe“.
- **Anzeige:** `nutritionDefinitions.js` ist die gemeinsame Quelle für Kalorien/Makros inkl. Farben; `MICRONUTRIENT_DEFINITIONS` listet 27 Hauptvitamine/-mineralstoffe (Unterformen bewusst nicht). Einheiten kommen aus `catalog.nutrients`.
- **Mikros:** `getMicronutrientTotals(dateKey)` summiert die Tageswerte und liefert `value: null` ohne Daten sowie `missing` für Einträge ohne Angabe. UI: flacher Toggle, Liste mit feinen Trennlinien, rechts zwei Referenzspalten Bereich/EU (Prozent + Empfehlungsmenge, lazy geladen); `*` = Mindestwert, `–` = keine Angabe. Fehlende Werte zählen nie als echte 0. Vitamin A wird als RAE (`VITAA`) geführt. Farbe: Einzelziel 50/80/120/200; Bereich min–max; ohne UL ab min grün.
- **Rezepte:** Eigene Rezepte liegen als Objekt-Map `recipes` im `hgc-nutrition`-Snapshot (sync-/backup-fähig). Tages-Einträge `type: 'recipe'` speichern Titel/Zutaten als Snapshot; `grams` skaliert die Originalmengen. Rezepte dürfen keine Rezepte enthalten.
- **Eigene Lebensmittel:** `customFoods` ist eine Objekt-Map `custom:<uuid>` im `hgc-nutrition`-Snapshot; Name, Makros + optionale Mikros pro 100 g, `n` mit echten Zahlen. Suche zeigt „Eigenes“, `NutritionCustomFoodDialog` erfasst/bearbeitet, `NutritionCustomFoodLibraryDialog` verwaltet; Archiv statt Hard-Delete. Seed: Hanfsamen aus `src/data/nutrition/seedCustomFoods.js` (USDA FDC 170148). Änderungen wirken aktuell auch auf alte Einträge (Snapshot offen).
- **Rezept-UI:** `NutritionRecipeLibraryDialog` (isolierte Liste, Suche, Neu/Bearbeiten/Löschen) + `NutritionRecipeDialog` (Titel, Zutatenliste, `NutritionFoodPicker`). Hauptsuche kombiniert Rezepte, eigene Foods, dann BLS; Chip „Rezepte“ filtert nur Rezepte, Zustandsfilter blenden Rezepte/eigene Foods aus. Add-Bereich als gruppiertes Panel mit Filter-/Mengenzeile und full-width Footer-CTA; Drag-Reorder v1 bewusst nicht.
- **Referenzwerte:** DGE/ÖGE, EU-NRV und kuratierte Min/Max-Bounds (`nutrition-reference-bounds.json`) liegen in `public/data`; `nutritionReferences.js` bindet sie ein. Bounds = Ø aus DGE/NIH/EFSA/WHO (Männer 25–51), `unitFactor` BLS→Referenz-Einheit, Alias VITAA↔VITA, NIAEQ↔NIA, Zink mittlere Phytatzufuhr. Prüfung: `check-nutrition-references.mjs`; DGE-Importer `build-nutrition-references.py`.
- **Datenquellen:** BLS 4.0 ist aktiv (DE, read-only). **USDA FoodData Central** (EN) ist als zweite Quelle geplant: https://fdc.nal.usda.gov/download-datasets — Merge über das HGC-Schema, Original-ID + Quelle je Datensatz behalten, Duplikate erkennen, Nutzerdaten nie überschreiben. Offene Punkte in `TODO.md` (Nutrition).

### 9.13 Musik-Tool
- **Architektur:** `<audio>` ist ein Singleton in `composables/useMusicPlayer.js` (Queue, Auto-Next, Seek, Volume, URL-Lifecycle); `AudioPlayer.vue` ist reine UI. `MusicLibraryContent.vue` bündelt Tabs „Titel/Playlists", Ordnerbaum, Genre/Tag-Filter und Playlist-Editor und wird im Dialog (`MusicLibraryDialog.vue`, u. a. aus dem Player) sowie auf der Seite `/music-library` (`MusicLibraryPage.vue`) genutzt. `MusicPage.vue` (`/music`) zeigt Cover/Titel/Dateiname; Overlay-Leiste ist dort der Player. Expand/Minimieren merken die letzte Seite, Back zeigt die Leiste; Audio läuft weiter.
- **Ordner & Sync:** `useStoreMusicLibrary` (`hgc-music`) hält `tracks` (folderPath, artist/album/genre/year, tags, metaVersion) und `playlists`. FSA-Root; Ordnerbaum = Kategorien (Unterordner keine Auto-Playlists). Abgleich markiert `missing`, löscht nie automatisch; Metadaten beim Sync gedrosselt (`music-metadata`, lazy). Playlists: manuell + Ordner (verknüpft/Kopie). Nicht im Sync, im Fullbackup. **Keine Statistik:** „Music" in Stats = getrackte Video-/Skill-Einträge, nicht Player.
- **Player-Leiste:** X rechts außen schließt das Overlay über `closePlayer()`; auf `/music` bleibt die Leiste als Player sichtbar, X entfällt und der Chevron minimiert. Playlist-Button: q-menu mit Musikbibliothek-Link oben, Playlist-Suche (Name, Autocomplete, Auswahl startet) und aktueller Queue. Android/schmale Displays: 28-px-Buttons, 18-px-Icons, minimale Abstände, flachere Timeline.
- **Bibliotheks-Page:** `/music-library` nutzt `MusicLibraryContent` ohne eigenen Titel (den liefert `WrapperHeader`); der Sync-Button sitzt rechts in der Statuszeile und trägt `toolbar-btn`. Im Dialog bleibt die Titelzeile mit Vergrößern-Button (`mdi-arrow-expand` → `/music-library`) und Schließen-Button.
- **Playlist-Detail:** Manuelle Playlists sind per `VueDraggable` sortierbar; der Lock-Button (`mdi-sort-variant-lock`) entsperrt die Drag-Reihenfolge und blendet je Track links ein Drag-Handle (`mdi-drag-vertical`) ein. Ordner-Playlists bleiben read-only; Track-Entfernen läuft über das X rechts. Die Playlist-Übersicht hat links neben „Neue Playlist“/„Aus Ordner“ eine Namenssuche und darunter einen `q-separator` vor der Liste.
- **Titel/Interpret:** `musicTitleSource`/`musicArtistSource` in `hgc-config` (Default `title`/`artist`) bestimmen die Anzeige. Titel: Metadaten, Dateiname oder Dateiname vor/nach „-“; Interpret: Metadaten, Dateiname vor/nach „-“ oder „Nichts anzeigen“. Dateiname-Quellen ohne Endung; `musicFileNameWithExtension` blendet sie ein. Zahnrad im Header/Seitenkopf; wirkt auf Bibliothek, Playlist, Player-Queue und `/music`. Alt-`musicTrackLabel` wird migriert.
- **Dritte Zeile:** `musicThirdLineSource` (Default `none`) zeigt optional Album, Genre, Jahr, Genre+Jahr, Tags, Ordner, Dateiname oder Pfad als dritte Zeile in Bibliothek, Playlist, Player-Queue und `/music`-Queue.
- **Doppelte Meta-Zeile:** Ist der angezeigte Interpret identisch mit dem Titel (z. B. kein „-“ im Dateinamen bei „vor/nach“), wird er nicht wiederholt; ein Album bleibt sichtbar, sonst entfällt die Meta-Zeile.

### 9.14 Charakter-Profil (Demo 0.1, 12.11.2026)
- Seite `/profile` (Einstieg: Settings → Profil): Profilkopf (Bild, Name, Titel, Motto, XP), Live-Statistiken, Werte und "Anzeigefelder". Jede Karte hat oben links einen `q-select` für die Ansicht (Statistiken, Werte, **Charakterpunkte**, Fokus-Skilltrees, Erfolge); darunter eine gestrichelte `+`-Karte. Charakterpunkte: bis zu 6 Eigenschaften (STR/DEX/INT/WIS/CON/CHA), live aus Stufen (`calculateCharacterPointTotals`); leerer Tree-Wert = keine Punkte, kein Demo-Fallback.
- Store `useCharacterProfileStore` (`hgc-character-profile`, im Sync + Fullbackup): Profil, Werte und Feldliste mit IDs für den Dreier-Merge; Profilbild wird clientseitig auf 512 px verkleinert (WebP-Data-URL), der Ausschnitt liegt als `avatarFit {x,y,scale}` im Profil (Zoom 1–4, Offsets zoomabhängig geklemmt). Live-Zahlen (Quests, Reps, Trainingszeit, aktive Tage, Skill-Mastery) kommen aus `useCharacterStats` und werden nicht dupliziert.

### 9.15 Questlines (Demo, 15.11.2026)
- **Seite:** `/questlines` (`QuestlinesPage.vue`, WrapperCard + WrapperHeader) in der HomePage-Tool-Liste, im Lifestyle-Tools-Menü und in der linken Navigation (nach Nutrient-Tracker/Sources). Liste mit Aufklapp-Vorschau (RichTextView), Start/Stop (aktiv/inaktiv, startet beim Aktivieren sofort), Edit/Delete und `+`; Löschen mit Bestätigung.
- **Datenmodell:** `useStoreQuestlines` (`hgc-questlines`, im Sync + Fullbackup): `{schema: 1, questlines: [{id, title, trigger, active, lastRunAt, narratorMode, narratorImageUrl, narratorName, introSound, introSoundLoop, blocks[], createdAt, updatedAt}]}`. Blöcke nur `type: 'text'` mit Rich-Text-HTML (`text`) und optionalem `imageUrl` (überschreibt das Questline-Bild), eigener `id` + `updatedAt`; `active`/`lastRunAt` bleiben beim Editor-Speichern erhalten. Questline + Block gestempelt.
- **Trigger:** `data/questlines/questlineTriggers.js` mit stabilen `value`s `app-open` (pro App-Start), `app-return` (Tab-/Fenster-Rückkehr), `session-start` (einmal pro Kalendertag über `lastRunAt`), `manual`; Labels/Icons dürfen sich ändern, die Werte nicht. Unbekannte Werte → `app-open`. `useStoreQuestlineRunner` (nicht persistiert) prüft die Trigger beim App-Start bzw. bei Sichtbarkeit/Fokus.
- **Narrator:** `QuestlineNarrator.vue` global in `MainLayout`: Dialog unten, Titel + Schritt-Zähler, Rich-Text-Blöcke als Schritte. Sprechername `narratorName` (leer = nur Schritt-Zähler). `narratorMode: 'narrator'` zeigt rechts ein Charakterbild (`imageUrl` pro Block überschreibt `narratorImageUrl`), 260×260 mit `contain` – 16:9/9:16 zentriert ohne Beschnitt; `default` bleibt die reine Textblase. Fällige laufen als Warteschlange; leere werden übersprungen; Return-Cooldown 2 s.
- **Typewriter & Bedienung:** Text erscheint zeichenweise (HTML-Struktur bleibt erhalten, lange Texte werden gedeckelt, `prefers-reduced-motion` zeigt sofort alles). Klick/Touch auf die Bubble vervollständigt zuerst den Text, der nächste Klick geht weiter; kleine Zurück-/Weiter-Buttons unten links/rechts, „Schließen“ am letzten Schritt, X/Escape schließen, `←`/`→` blättern. Links in Texten werden nicht als Weiter-Klick gewertet.
- **Editor:** `QuestlineEditDialog.vue` arbeitet auf einer Kopie (Abbrechen verwirft): Titel-Pflichtfeld, Trigger- und Narrator-Modus-`q-select`, Narrator-Name (optional, Platzhalter „Momo/Guide“) und optionales Charakterbild (http(s) oder `/pfad`, Vorschau). Darunter `VueDraggable`-Liste der Text-Blöcke (Drag-Handle, Löschen, `+ Text`) inkl. optionalem Bild pro Block. Jeder Block ist ein `RichTextInput` (q-editor: fett/kursiv/unterstrichen, Farben, Listen, CSV-Tabelle, Undo/Redo).
- **Sound (optional, Default aus):** Dateien unter `frontend/public/sounds/` (Registry `data/questlines/questlineSounds.js`). Weiter-Sound global im Zahnrad der Page (`hgc-config`: `questlineNextSound`/`questlineSoundVolume`, gerätespezifisch), Intro-Sound pro Questline (`introSound`/`introSoundLoop`). Eigener `useQuestlineAudio`-Layer (kein Musik-Player); Start spielt den Intro direkt im Klick, bei App-Open-Autoplay-Blockade erscheint ein Ton-Button, 404s werden ignoriert.
- **Sync/Merge:** `SYNC_STORES`-Eintrag „Questlines"; `countStoreEntries`/`isEmptyStoreData` kennen den Store, `questlines`/`blocks` stehen in `KEEP_EMPTY_ARRAY_FIELDS`, damit eine bewusst geleerte Liste beim Merge nicht verschwindet. `lastRunAt` wird ohne `updatedAt`-Bump geschrieben (Laufzeit-Info, kein Edit-Konflikt).

### 9.16 Systemkarte (17.11.2026)
- **Seite:** `/system-map` (`SystemMapPage.vue`, WrapperCard + WrapperHeader, DE/EN über `getGlobalLanguage`), Einstieg im Drawer-Footer unter „Credits". Nutzer-Ansicht der Punkteflüsse: Skill-XP (Wissens-Videos, +1/min), Skill-Mastery (Workout-Minuten/Reps, 0–10.000, Stufen 0–5), Charakter-XP (Quests×25 + Reps + Sessions×10 + aktive Tage×20 + gemeisterte Skills×150 + Nutrition-Tage×10; Level = XP/750+1) und Charakterwerte (1 Punkt je Mastery-Stufe).
- **Entwickler-Referenz:** `SYSTEM-MAP.md` (ehemals `SYSTEM-FLOWS.md`) = vollständige Flüsse inkl. Feldnamen und Lücken. Bei Änderungen an Tracking/Rewards/Profil beide nachziehen.
- **Live-Aufschlüsselung:** Unter der Charakter-XP-Formel steht „Deine Charakter-XP" (Anzahl × Faktor = Punkte je Quelle, Gesamt, Level-Balken) aus `useCharacterStats`; die Seite lädt dafür Workout-/Quest-Statistiken, Nutrition, Skilltree + Settings.

### 9.17 Tools-Test (17.11.2026)
- **Seite:** `/tools-test` (`ToolsTestPage.vue`, erreichbar über den Button am Ende der Systemkarte). Neun read-only Selbsttests, die der Nutzer einzeln startet: Storage lesbar, Registry-Keys belegt, Charakter-XP-Summe stimmig, Skill-Werte in Grenzen (Mastery 0–10.000, XP ≥ 0), Vollbild-API, File System Access, Notifications + Service Worker, Cloud-Sync-Status, Speichergröße. Ergebnis als Badge OK/Hinweis/Fehler mit Detailzeile.
- **Regel:** Tests dürfen nur lesen. Kein Schreiben, kein Download, keine Netzwerk-Mutation — sonst sind sie auf fremden Geräten nicht mehr harmlos.
- **Reward-Animation:** **Single Source of Truth ist `data/rewardStyles.js`** (Farbe, Icon, Größe, `motion` float/rise/celebrate, Lebensdauer, Texte, fx/flash/centered) — `useFloatingRewards().spawn({type, amount, x, y})` baut daraus ein Item, `FloatingRewardLayer.vue` rendert nur CSS-Variablen (Teleport nach body, z-index 9999, `pointer-events: none`). Mehrere Klicks laufen parallel; Auto-Remove = `lifetime`.
- **Reward-Layer global:** `FloatingRewardLayer` im `MainLayout`; "Fortschritt loggen" spawnt `mastery`/`xp` immer **unten mittig** (Höhe − 150). Helper `spawnSkillReward`: gesammelt eine Zahl (2,2 s), einzeln Brunnen (±70°, Staffel 80→12 ms, **ohne Deckel**) aus einer hochzählenden Hauptzahl, die ab 10/20/50/100 in vier Stufen wächst (2,6–5,6 rem, Bubble) und über den Zahlen liegt (z-index + Halo). Profil-Option `trackingAnimateIndividually`; Testpage nutzt denselben Helper.
- **Profil-Level-Up (17.11.2026):** `useProfileLevelUp` im `MainLayout` lädt Workout-/Quest-/Nutrition-/Skilltree-Stores, merkt sich **danach** die Baseline und watcht `stats.level` (kein Fehl-Start beim Seitenaufbau). Anstieg → `spawnLevelUp({from,to})`: Präfix + große Zahl, die nach 0,9 s je Stufe springt (alte Zahl steigt als Ghost auf), letzte Stufe mit stärkerem Nachhall; Takt 0,9–0,16 s, Lebensdauer ≥ 4,2 s. Abstiege nur still; Testpage nutzt denselben Helper.


### 9.18 Statistik-Seite (17.11.2026)
- **Tabs:** Charakter, Workout, ToDo, Ernährung (Charakter links); der Ziele-Button erscheint nur bei Workout/ToDo. `activeTab` und `characterView` liegen in `hgc-statistics-ui` (lokal, nicht im Sync); die Chart-Ansichten bleiben wochen-/monatsbasiert.
- **Charakter-Tab:** Zwei Subtabs „Übersicht“/„Verlauf“. Die Übersicht (`CharacterStatisticsPanel.vue`) zeigt drei Blöcke: Level/Charakter-XP inkl. Quellenaufschlüsselung, Mastery/Skill-XP inkl. Stufenverteilung und Top-Skills, Charakterpunkte (6 Werte). Alles live berechnet; lädt Nutrition, Skilltree und Settings beim Öffnen.
- **Verlauf:** `CharacterHistoryPanel.vue` wählt eine Metrik (Charakter-XP, Level, Mastery gesamt/Ø, Skill-XP, Charakterpunkte gesamt + 6 Einzelwerte) und 30/90/365 Tage; `WeeklyLineChart` läuft mit `period="range"` (Achsenlabels `dd.MM.`). `useCharacterHistory` rekonstruiert die Tageswerte aus Workout-/Quest-/Nutrition-Statistiken und den gespeicherten `mastery`/`xp`-Buchungen; Altwerte/Seeds bilden die undatierte Baseline. Keine zusätzliche Speicherung.
- **Verlaufs-Tooltip:** Beim Hover zeigt die Tagesaufschlüsselung den Vorher-→-Nachher-Wert der gewählten Metrik plus die Punktquellen (Skill-Mastery/XP, Quests, Reps, Sessions, aktive/Nutrition-Tage, Gemeistert-Bonus), kompakt auf vier Quellzeilen begrenzt.
- **`useCharacterStats`:** liest Skill-Nodes über `node.data ?? node` (Seeds flach, gespeicherte Vue-Flow-Nodes unter `data`) und liefert zusätzlich `xpSources`, `masteryTotal/-AveragePercent/-Levels`, `topSkills`, `skillXpTotal/-AverageLevel`, `characterPoints` und `characterPointTotal`.
- **Info-Dialog:** `StatisticsPageInfo` + `i18n` erklären den Charakter-Tab (DE/EN); die sichtbaren Chart-/Dashboard-Texte bleiben vorerst deutsch.
- **Level-Optik:** Die Level-Zahl nutzt Primary und – falls in den Settings ein Header-Verlauf gewählt ist – denselben Verlauf als Textfüllung (`background-clip: text`); Fallback bleibt Primary.

---

## 10. PWA, Build und Deployment

### Konfiguration
- `quasar.config.js`: `pwa.workboxMode: 'InjectManifest'`, `boot: ['i18n', 'axios']`, `vueRouterMode: 'history'`, Quasar-Plugins `Notify`, `AppFullscreen`, Component `QVideo`, Dev-Port `8081`. Custom Service Worker: `src-pwa/sw/custom-sw.js` (precache, `cleanupOutdatedCaches`, Runtime-Cache für same-origin-Bilder und `/sounds/`-Audio, Navigation-Route nur bei `QUASAR_PROD`).
- **PWA-Update (V0.7a):** `src-pwa/register-sw.js` prüft aktiv (`updateViaCache: 'none'`; Start/Sichtbarkeit/online/15 min/Knopf) und meldet per `hgc:pwa-update-available`; `PwaUpdateBanner.vue` bietet „Später / Jetzt neu laden". `skipWaiting` an, bewusst **kein** `clientsClaim` (laufende Tabs behalten ihren Cache bis zum Reload). Precache-Diät + `public/_headers` für Cloudflare. Einmaliger Umstieg: alte PWA einmal komplett schließen.
- **Changelog im Frontend:** `scripts/sync-changelog.mjs` kopiert `CHANGELOG.md` vor dev/build nach `frontend/src/data/changelog.md` (gitignored, per `predev`/`prebuild`). `/changelog` rendert es per `markdown-it` + `DOMPurify`; die Build-Nummer im Settings-Fuß verlinkt dorthin. Fehlt die Kopie, bricht der Build nicht (Fallback-Hinweis).
- **Versionsanzeige:** `MAJOR.MINOR.PATCH` aus `frontend/package.json` + Build = `git rev-list --count HEAD`, in `quasar.config.js` eingefroren (`__APP_BUILD__`), formatiert in `services/buildInfo.js`. Bei flachem CI-Clone einmal `git fetch --unshallow` — sonst zeigt die App **keine** Build-Nummer statt einer falschen 1. Dev-Server behält seine Nummer bis zum Neustart.

### Befehle (Windows/PowerShell!)
```powershell
npm.cmd run dev        # Entwicklungs-Server
npm.cmd run build      # Produktions-Build (PWA) nach dist/pwa
npx.cmd eslint "src/**"  # Lint — plain `npx`/`npm` schlägt durch PowerShell Execution Policy fehl
```

### Bekannte Fallstricke
- **Plain-CSS-`<style>`-Blöcke kennen keine `//`-Kommentare** (lightningcss bricht den Build; in `lang="scss"` legal). `:deep()`-Warnungen des Minifiers sind dagegen nur Warnungen, kein Build-Stop.
- Bei lokalen Tests immer prüfen, dass wirklich der **aktuelle Build** und die richtige Origin ausgeliefert werden (LAN-Adresse hatte schon mal einen alten Stand serviert).
- **Dev-Server neu starten**, wenn Änderungen im Browser ausbleiben: HMR übernimmt neue SFC-Dateien, verschobene `<style>`-Blöcke, CSS-Variablen und geänderte Store-Defaults nicht zuverlässig (real aufgetreten bei `QuestRow.vue` + `--quest-font-family`).
- **Video-Fullscreen:** Der Player nimmt das ganze Dokument in Fullscreen (damit Quasar-Portale sichtbar bleiben) und legt sich als Overlay darüber. Die App-Chrome wird deshalb per `body.video-fullscreen` explizit ausgeblendet — nicht auf z-index verlassen (`container-type` + fixed erzeugen sonst wechselnde Stacking-Kontexte).

### Deployment / Icons
- **Cloudflare Pages** ist per Git verbunden: Push → automatischer Build/Deploy. Service-Worker-Updates können im Browser zeitversetzt ankommen. Icons via Icon Genie: `icongenie generate -m pwa -i src/public/icons/hgc-master.png` (600×600 Master-PNG).

---

## 11. Datenmodell-Konventionen

- Alle Datenobjekte tragen `content: []`; Content-IDs via `crypto.randomUUID()`; Array-Reihenfolge = Anzeigereihenfolge. Seed-Daten und persönliche Nutzerdaten werden nie unkontrolliert vermischt oder überschrieben.
- Vor Änderungen an persistenten Strukturen: alte und neue Shape gegenüberstellen und eine Migration (§5) erwägen.
- **Neue Settings- und Datenfelder: immer prüfen, ob sie im Fullbackup und im Auto-Sync landen.** Fullbackup nimmt automatisch alle Keys aus `STORAGE_KEYS` (also den ganzen Store inkl. neuer Felder) – ein Feld außerhalb der Registry fehlt dort. Auto-Sync kennt nur `SYNC_STORES`: entweder bewusst aufnehmen oder bewusst gerätespezifisch lassen (`config` ist absichtlich draußen, siehe §9.9) und das im Feld kommentieren.
- **Feste Basis-Datensätze:** Immer Source-Path (relativ zu `frontend/`), Loader/Service, Generator/Importer, Version/Stand und Lizenz dokumentieren. Pfad-/Formatänderungen in README und Code-Kommentar nachziehen; keine stillen Kopien oder zweiten Ladepfade.
- **Rechtstexte gehören zum Datenmodell:** `src/data/legal.js` beschreibt die tatsächlichen Datenflüsse (localStorage, Supabase-Tabellen, Sync-Bereiche, Chat, Share-Links, Logs, Hosting, Geschäftsmodell). Neue Tabellen/Stores, geänderte Fristen, neue Empfänger oder kommerzielle Änderungen ⇒ prüfen und bei Relevanz nachziehen (§1 Schritt 6). Kein Automatismus: nicht jede Code-Änderung berührt die Texte.
- **Basis-Datensätze:** BLS `public/data/nutrition-{catalog,index,version}.json` (Loader `nutritionCatalogService.js`, Build `build-nutrition-catalog.mjs`); DGE/EU/Bounds `public/data/nutrition-reference-{dge,eu-nrv,bounds}.json` (Loader `nutritionReferences.js`, Build `build-nutrition-references.py`); Seeds `src/data/workout/dataVideoLibrary.js`, `dataWorkouts.js`, `src/data/skilltree/*.js`; WorldPeace `src/data/worldpeace/nodes/*.md`; Quellen `src/data/knowledge/recommendedSources.js`.
- **Nutrition-Seeds:** `src/data/nutrition/seedCustomFoods.js` (Hanfsamen aus USDA FDC 170148) wird beim Laden nur ergänzt, wenn weder ID noch Name existiert; Nutzeränderungen/Archiv bleiben unangetastet.

### 11.1 Namenskonventionen
| Schreibweise | Konvention | Beispiel |
|---|---|---|
| PascalCase | Typen, Interfaces, Klassen | `VideoLibrary`, `WorldPeaceNode` |
| camelCase | Funktionen, Variablen, Properties | `createFullBackup()`, `createdAt` |
| UPPER_SNAKE_CASE | Konstanten | `CURRENT_SCHEMA_VERSION` |

---

## 12. Bekannte UI- und Komponentenbausteine
- `ExpandableVideoText.vue` (Workout Builder): Titel/Description auf 2 Zeilen geclampt; bei Überlauf rechts ein „mehr/weniger“-Toggle (nativ, `@click.stop`), Expanded-State pro Zeile lokal, nicht persistiert; nutzt den bestehenden `.video-title`-Clamp.
- `InputDialog.vue`, `CounterPopup.vue`, `SkillContentSettings.vue`, `AudioPlayer.vue` + `MusicLibraryDialog.vue` + `MusicPage.vue`/`MusicCover.vue` (Header-Musik: Leiste = reine UI um `useMusicPlayer`; Library mit Ordnerbaum, Genre/Tag-Filtern, Playlist-Tabs/Editor; `/music` mit Cover/Format-Select, Titel/Dateiname; Overlay-Leiste ist dort der Player). Skills-Content: Textblöcke starten einzeilig (autogrow), neue Text-/Video-Blöcke fokussieren direkt das Feld.
- `WorldPeaceDetailPanel.vue` — Detail-Panel der Weltfriedens-Map (alle Bereiche `q-expansion-item`, mobil Bottom-Sheet).
- `QuestlineEditDialog.vue` + `QuestlineNarrator.vue` — Questline-Editor (Titel, Trigger-/Narrator-Select, Bild-URL mit Vorschau, Intro-Sound, `VueDraggable`-Liste aus `RichTextInput`-Blöcken, Arbeit auf einer Kopie) und globaler Narrator-Dialog (Typewriter-Rich-Text, optionales Charakterbild rechts, Klick-Skip/Weiter, Zurück/Weiter, Warteschlange, Audio über `useQuestlineAudio`).
- **Quasar-Gotcha:** `.q-item--dark .q-item__section--side` setzt `color-mix(currentColor 70%, transparent)` — im Dark Mode werden Side-Sections (Chevrons, Icons) also gedämpft. Bei farbigen Expansion-Headern (`header-class="text-primary"`) deshalb zusätzlich `expand-icon-class="text-primary"` setzen, sonst bleibt der Chevron blass.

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
| **V0.6** | Weitere Stores (Workout-Templates, ToDo-Statistiken, Ernährung, Challenges, Statistik-Ziele, **Skilltrees**), Sync-Protokoll (Zeitstempel, Deltas) + Live-Status, gezielte Realtime-Läufe + Auth-Cache, **Merge-Safety** (Journal, Local-Changed-Guard, Cross-Tab-Lock, Reload-Stopp), **Ergebnisdialog + Entscheidungs-Queue** (Hot-Reload statt Seiten-Reload), **Account-Guard** (Konto-ID je Store), fachliche Datenzähler, PWA-Update | ✅ 06.11.2026 (Safety-Fix; Deploy-Test PWA offen) |
| **V0.7** | Seed-/Sync-Architektur für große Stores (Overlay-Modell) | Konzept 26.10.2026; Phase 1 offen |
| **V0.8** | Social-Backend: Phase 1 `profiles`/`friendships` ✅; Phase 2 Cloud-Challenges (Statusmodell, eigene Einträge, beenden/reopen, Altbestand read-only); Typen 1–3 (Mengen-Ziel, Bestleistung, Check-in) | ✅ 02.11.2026 (Zwei-Account-Test grün); Realtime + Typen-Code ✅, SQL 03/04 offen; Workout/Skill offen |

**Getroffene Entscheidungen (nicht mehr diskutieren, außer Nutzer will es anders):**
- **Persistenz/Auth:** localStorage bleibt vorerst Backend · Storage-Keys bleiben identisch · Sync per Button UND Auto-Sync (Schalter) · E-Mail+Passwort (Plan A) statt Anonymous.
- **Sync-Architektur:** generische Sync-Tabelle · Protokoll nur letzter Lauf · Realtime-Signal mit `store_key` (nur geänderten Store) · Auth-Cache 30 s (memory-only, RLS bleibt Autorität) · **Merge-Safety:** Pending-Journal, Local-Changed-Guard, Cross-Tab-Lock, PWA-Reload-Stopp · manueller Ergebnisdialog + Entscheidungs-Queue (Hot-Reload, kein Seiten-Reload) · **Account-Guard aktiv** (Konto-ID je Store; Backup-Import leert die Sync-Basis).
- **Social:** Freundescode statt Benutzername · gegenseitige Anfrage mit Annahme · Challenge-Einträge nur selbst · beide dürfen beenden/reopen · Einheit nach Annahme sperren · Cloud-Challenges ersetzen den lokalen Schreibmodus, Altbestand bleibt read-only · Challenge-Typen über Metrik/Aggregation/Regel/Modus, **Co-op Default**, Versus Option; Challenge referenziert Domain-Stats, keine zweite Statistik. Liste stabil nach `createdAt` (Statuswechsel verschieben nicht).
- **UI/Daten:** Video-Tags = Zusatzfilter · Video-Identität = `youtubeId`, sonst UUID (alte IDs als `legacyIds`) · Templates = UI-Label für Workouts · Trainingsart: Werte stabil, Labels Video/Sets/Reps · Checkbox-Tracking: Commit-Punkt (Details §9.2), Uncheck = Marker-Reps zurück, Reset session/daily/weekly · Rep-Länge je Playlist-Item (Default 5 s/Rep) · Skill-Mastery 1:1 bei Sets/Reps, reversibel · Quellen getrennt (eigener Store).
- **Nutrition:** BLS bleibt read-only Katalog, Tagebuch separat · Mikros als Tages-Summen aus `MICRONUTRIENT_DEFINITIONS` · fehlende Mikro-Angaben werden als `-`/Mindestwert (`*`) markiert, nicht als 0 · Unterformen einzelner Vitamine werden nicht separat gelistet · Rezepte als eigene Objekt-Map im Tagebuch, Tages-Einträge als Snapshot, keine verschachtelten Rezepte · Synonyme code-only in `nutritionSynonyms.js` (normalisiert, ohne BLS-IDs), getrennt vom Katalog; keine Nutzer-UI.
- **Nutrition-Referenzen:** DGE/EU/Bounds als eigene Service-Ebene · DGE-Default Männer 25–51 (Profilwahl offen) · Bounds min/max, ohne UL ab min grün · fehlende Referenz = „–“, nie 0.
- **Eigene Lebensmittel:** Nutzerdaten in `hgc-nutrition.customFoods` (Schema 4), `custom:<uuid>`, Sync/Backup; Archiv statt Löschen; BLS bleibt read-only.
- **Musik:** ein FSA-Root; `hgc-music` (Schema 2) mit `folderPath`, Metadaten, User-Tags, `metaVersion` und Playlists · `<audio>` als Singleton in `useMusicPlayer` (Queue/Auto-Next), `AudioPlayer` nur UI · Ordnerbaum = Kategorien; Playlists manuell + Ordner (verknüpft/Kopie) · Cover: Tags → Ordner → Symbol, Format wählbar · Sync markiert `missing`, löscht nie automatisch; nicht im Sync, im Fullbackup.
- **Charakter-Profil:** Demo 0.1 als eigene Seite + `hgc-character-profile` (Sync + Fullbackup) · Live-Zahlen nur lesen, keine Duplikate · Anzeigefelder frei kombinierbar, Ansicht pro Karte umschaltbar.
- **Statistik-Tab „Charakter":** Oberbegriff statt „CP"/„XP" (XP ist doppelt belegt, Charakterpunkte sind die 6 Werte) · Dashboard mit Level/Charakter-XP, Mastery/Skill-XP und Charakterpunkten · Verlauf wird aus den Statistik-Buchungen rekonstruiert (keine Snapshots, keine neue Speicherung) · Altwerte/Seeds/manuelle Änderungen sind undatierte Baseline.
- **Questlines:** Seite `/questlines` + `hgc-questlines` (Sync + Fullbackup) · Trigger-Werte stabil (`app-open`, `app-return`, `session-start`, `manual`) · Blöcke nur Text/Rich-Text · Questline + Block mit `id`/`updatedAt` für den Merge · Start = aktiv + sofort abspielen, Stop = inaktiv · Narrator mit Typewriter, Klick-Skip/Weiter, Zurück/Weiter · Narrator optional (`default`/`narrator` mit Charakterbild) · Sounds optional (Default aus), Next global, Intro pro Questline.
- **Share (17.11.2026):** Snapshot statt Referenz · nur `unlisted` · Account-Links dauerhaft, Gast 30 Tage + Manage-Token + lokale Liste (`hgc-share-links`) · Account-Löschung kaskadiert · `share_payloads`-Dedupe · 256 KB hart, blockiert mit Meldung · Skilltree ohne Sub-Trees/Fortschritt/Notizen, Workout ohne Historie · Import als Kopie mit neuen IDs · `/share/:slug` kanonisch, `/s/:slug` Alias · `appLogger` separat.
- **Tracking-Raten (17.11.2026):** zentral in `hgc-skilltree-settings` (`trackingPointsPerMinute`/`trackingPointsPerRep`, Standard 4/min und 1/Rep) · Profil-Menü schreibt über `trackingRewardSettings` · nur ganze Zahlen 0–999 · Änderung wirkt nur auf neue Buchungen, bestehende Statistik-Einträge behalten ihre Summen.
- **Credits (`/credits`, 17.11.2026):** `pages/CreditsPage.vue`, bilingual via `getGlobalLanguage`, datengetrieben: Intro, **Danke-Block** (Community + AI-Agenten), **Philosophie** (HGC als Wachstumsclub, 4 Grundsätze, bewusst kein Rechtsstatus „gemeinnützig“), **Ideen & Konzepte** (`contributors`: Name + `contribution {de,en}` + optional `href`) und Material-Credits (Icons, Schriften, BLS-Daten, Technik). Einstieg nur in der Drawer-Fußzeile, kein Header-Button.
- **Rechtstexte (17.11.2026):** `/impressum` + `/datenschutz` als **Entwurf** (gemeinsames `components/legal/LegalTextPage.vue`, Texte in `data/legal.js`; EN nur Übersetzung, DE verbindlich). Datenschutz spiegelt den Code (lokal-first, 12 Sync-Bereiche, E2EE-Chat 30 T., Share-Links inkl. IP-Hash, `app_logs`, Cloudflare, YouTube, keine Analytics). `[TODO]` bleibt sichtbar bis gefüllt; anwaltliche Prüfung vor breitem Launch. Fußzeile: Credits · Impressum · Datenschutz.

### Offene Punkte, Risiken & Ideen (Sammelstelle laut §1, PRIO 0 — erledigte Punkte regelmäßig entfernen)
- **Sync-/Backup-Abdeckung (15.11.2026):** Vollbackup: 19 Keys (ohne Device-ID), `hgc-sync-settings` gerätespezifisch. Sync: 12 Stores inkl. Skilltrees/Settings, Profil und Questlines. Nicht im Sync: `hgc-config`, `hgc-video-library`, `hgc-workout-builder`, `hgc-statistics-ui`, `hgc-music`; `omitField` deckt nur `fullscreen`, `dense`/`questFontFamily` wandern mit. Offen: Seed-Hygiene (stabile IDs, Tombstones), Single-Store-Backup, Queue/Hot-Reload/Account-Guard (Test offen).
- **Challenges/Social:** Phase 2 mit zwei Accounts getestet; offen sind Realtime-SQL `20261103`, Typen-SQL `20261104` + Zwei-Geräte-Test, Workout-/Skill-Typen, Invite-Flow (Link/WhatsApp/SMS, Gast-Profil), Freunde-Realtime und die doppelte Login-UI (Settings + FriendsPanel). „Confirm email" aus; Freundescode = Bearer-Token (10 Hex, regenerierbar). Check-in-Team-Tage: Summe (Union offen); kein Auto-Finish (manuell); Coop-Balken geteilt ok, Versus-Profilfarben + Avatare später (profiles+RPC).
- **UX-Restposten:** WorldPeaceMap-Pan blendet den Header nicht aus (keine Store-Anbindung); Android-/Browser-UX für lokale Videoordner ohne `showDirectoryPicker()`; Workout-Fortschritt/Reps-Overlay und Video-Tracking siehe §9.2 (PRIO 1 in TODO.md); Settings: „Daten & Sync" gebündelt, Backup-Wahl in der Queue, Konto/Anmeldung oben, `ButtonInfoDialog` mit `mini`-Modus, Sync-Info-Dialog (lokal/Sync/Backup), Offline-Hub, Picker, Rest-UX in TODO.md.
- **Checkbox-Tracking (13.11.2026):** offen/riskant: Count-0-Löschung ist Delete-wins beim Sync (kann Tages-Zählungen anderer Geräte mitnehmen), Duplikat-Zeilen desselben Videos teilen den Check-Status; Rep-Länge ist eine Nutzer-Schätzung, Alt-Einträge ohne `duration` bleiben bei 0 min. Skill-Mastery ist additiv: Statistik-Eintrag löschen oder Check auf anderem Gerät zurücknehmen bucht keine Mastery zurück. RLG-Anbindung offen.
- **Musik-Tool (10.11.2026):** Player, Ordnerbaum, Metadaten/Tags, Playlists (manuell + Ordner) und `/music` stehen. Offen: mehrere Roots, Smart-Playlists, Volume/letzter Track persistieren, MediaSession, i18n, Android-Fallback ohne `showDirectoryPicker()`, YouTube-Mini-Player (sichtbares Video, kein Audio-Only). `/music` ist seit 12.11. aus allen Tool-Listen entfernt und nur über den Player-Expand erreichbar – Absicht?
- **Charakter-Profil (12.11.2026):** Demo 0.1. Node-Datenquelle in `useCharacterStats` korrigiert (`node.data ?? node`), damit gespeicherte Trees Mastery/State liefern. Offen: Karten-Drag, weitere Ansichten, Avatar-Größe im Sync, Erfolge konfigurierbar, Social-Verknüpfung; i18n fehlt; unbekannte Feldtypen werden beim Laden verworfen (Alt-Client kann neuere Karten beim Speichern löschen); Verlauf vor Einführung der Statistik-Buchungen und manuelle Mastery-/XP-Änderungen bleiben undatierte Baseline.
- **Questlines (15.11.2026):** Pflege, Start/Stop, Trigger (App-Start/Rückkehr/Session), Typewriter-Narrator inkl. optionalem Charakterbild, Bedienung und optionale Sounds (Next/Intro) stehen. Offen: Phase 2 = Auswertung/Orientierungsalgorithmus, Session-Zustand über Neustarts, mehr Blocktypen (Video/Bild-Block/Link), i18n, Musikbibliothek-Mapping (Track statt fester Datei, Ducking/Pause des Musik-Players), Autoplay-Grenzen, Bild-Hotlink-Ausfälle, Verknüpfung mit Quests/Skilltree.
- **Share Phase 1 (17.11.2026):** SQL `20261117_share_links.sql` noch ausführen; danach Account-/Gast-Link, Widerruf, Importe und 256-KB-Block testen. Offen: täglicher Cleanup, `PUBLIC_SHARE_BASE_URL`, Guest-Captcha, `app_logs`-Retention/Admin-UI, OG-Karten, Attribution, QR, `public`/`private`, Challenge-Invites, Storage für große Skilltree-Bilder.
- **Credits/Rechtstexte offen:** Contributor-Einträge vorhanden (Robin/Greeen Coach, Anton, Sebastian, Shanti); weitere nur mit Einverständnis. **VOR LIVEGANG:** alle `[TODO]` in `data/legal.js` füllen – Name/Anschrift/E-Mail (auch § 18 MStV), Supabase-Region, `app_logs`-Retention, Aufsichtsbehörde, Art.-9-Einordnung der Ernährungseinträge, Datum; danach Entwurfs-Hinweis entfernen und anwaltlich prüfen lassen. **Risiko:** Logo = Redesign eines öffentlichen Bildes mit unklarer Quelle/Lizenz – klären oder ersetzen. **Gemeinnützigkeit als Status** (Verein/Träger, Satzung, Freistellung) nicht vorhanden und nirgends behauptet. Noch nicht erfasst: Questline-Sounds (`public/sounds/`), Knowledge-/Brand-Bilder, `@quasar/extras`-Roboto-Nachweis.
- **Skill-Skala v5 (17.11.2026):** Migration läuft lokal sauber; **Sync-Docs** tragen keine Schema-Version, ein Merge alter Cloud-Stände kann Werte in alter Skala zurückbringen (vor Cloud-Nutzung prüfen). Raten bleiben 1/Rep bzw. 4/min → volle Mastery dauert relativ zum 10.000-Maximum ~10× länger (bewusst offen).
- **Tracking-Vereinheitlichung offen (17.11.2026):** Builder-Rewards/Marker und die Schnell-„Track“-Buttons (Library/Builder) laufen noch nicht über den Kern; Vorschau im Log-Menü und Notify-Texte sind weiter dupliziert; Undo/Edit außerhalb des Trackings (Statistik-Chips, Löschen) aktualisiert einen offenen Tree nicht live.
---
## 14. Was ein neuer Chat zuerst tun sollte

1. Diese Datei als **Kontext**, nicht als garantierten Quellcode, behandeln.
2. Nutzer nicht erneut nach hier dokumentierten Entscheidungen fragen; bei Codeänderungen die aktuelle Datei anfordern, falls sie nicht vorliegt.
3. Die konkrete Aufgabe fokussiert bearbeiten; keine komplette Projektinventur erzwingen.
4. Änderungen klar mit Dateipfad, Einfüge-/Ersetzungsstelle und Prüfweg beschreiben; kleine, überprüfbare Schritte.
5. Bei Widerspruch zwischen README und Repository gilt der **aktuelle Quellcode**; anschließend die README aktualisieren.
6. Vor Abschluss: `npx.cmd eslint` über geänderte Dateien und bei Bedarf `npm.cmd run build` laufen lassen.
7. **Nach der Aufgabe: AI-README aktualisieren** (§1, PRIO 0) — Architektur-Delta, Entscheidungen, offene Punkte, Stand.

---

## 15. Repository-Audit-Checkliste
Erledigt (Review 06.11.2026): Storage/Migration/Pakete/Routen/Pages/Services/Utils. Offen: Tests, Prettier-Setup, toter Code, Komponenten-Split.

---

## 16. Sicherheit (v0.1)

> Ausführliche, regelmäßig geprüfte Security-Strategie: [`SECURITY.md`](SECURITY.md). Hier nur Kurzfassung; bei sicherheitsrelevanten Änderungen beide Stellen aktualisieren.
>
> **Security & Privacy als Produktfeature:** Jede verifizierte Maßnahme (lokal-first, keine Analytics, E2EE, RLS, Offline-Hub) ist auch ein Vertrauens-/Marketingargument für die dezentrale App; nur belegbare Claims verwenden. Details in `SECURITY.md` §0.

### Grundmodell
- **Lokal-first & at rest:** Nutzerdaten liegen im Browser (localStorage) und verlassen das Gerät nur bei explizitem Sync oder Backup-Export. Keine Verschlüsselung at rest: Wer Zugriff auf Gerät/Browserprofil hat, kann die Daten lesen (bekannt und akzeptiert).
- **Backups sind Klartext-JSON** über alle registrierten Stores (inkl. Config) — nicht öffentlich teilen.
- **Device-ID** (`hgc-device-id`) liegt außerhalb der Key-Registry und ist damit nicht in Sync oder Backup (§4) — bei neuen Exportpfaden erneut prüfen.

### Secrets & Auth
- Supabase nur über Env-Vars `QCLI_SUPABASE_URL` / `QCLI_SUPABASE_PUBLISHABLE_KEY` (`services/supabase.js`), nie im Repo. Der Publishable/Anon-Key ist **bewusst öffentlich**, Schutz kommt ausschließlich aus **RLS**. Auth: E-Mail+Passwort (Plan A), Auto-SignUp beim ersten Login, Session im Browser.
- **Social-RLS (Phase 1+2):** `profiles` nur eigene Zeile; `friendships`/`challenges`/`challenge_entries` nur Beteiligte; alle Schreibpfade sind `security definer`-RPCs mit `auth.uid()`. Keine User-IDs vom Client. Freundescode ist ein Bearer-Token (10 Hex, regenerierbar).

### Prüfpunkte (offen)
- [ ] **RLS auf `hgc_sync_docs`:** nur `user_id = auth.uid()` les-/schreibbar. Ohne RLS sind fremde Stände lesbar.
- [ ] **XSS:** Markdown nur über `markdown-it` + `dompurify` rendern (Weltfriedens-Panel). Jeder neue Render-Pfad für datengetriebenes HTML ebenso.
- [ ] **Share-Links:** RLS/RPCs, unguessbare Slugs und 256-KB-Limit sind implementiert (`20261117_share_links.sql`); offen: Guest-Rate-Limit/Captcha härten, `app_logs`-Retention, XSS-Prüfung für geteilte Rich-Text-Beschreibungen. Siehe `services/share/README - Share.md`.
- [ ] **Dependencies:** `npm audit` vor Releases; Supabase/Quasar aktuell halten.

---

**Aktueller Schwerpunkt (17.11.2026):** Share Phase 1: zentrale Links für Skilltree + Workout (Account dauerhaft, Gast 30 Tage), generische Vorschau/Import-Seite, „Meine Links“, `appLogger`-Basis. SQL `20261117_share_links.sql` ausführen und Zwei-Geräte-/Gast-Test. Danach: OG-Karten, Cleanup-Schedule, Challenge-Invites. Weitere offene: §13.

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
