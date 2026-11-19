# HGC — System Map (Entwickler-Referenz)

> **Zweck:** End-to-End-Karte der unsichtbaren Zusammenhänge: Wo entstehen Daten,
> welcher Store hält sie, welche Logik rechnet daraus Punkte, und wo wird das
> Ergebnis angezeigt. Ergänzt `AI-README.md` (Architektur/Entscheidungen) und
> `SECURITY.md` (Rechte/Backups/Sync).
>
> **Verhältnis zur App:** Diese Datei ist die **Entwickler-Ansicht** (vollständig,
> inkl. Feldnamen und Lücken). Die Seite `/system-map` (`SystemMapPage.vue`) ist die
> **Nutzer-Ansicht**: dasselbe Prinzip, aber auf die Fragen „woher kommen meine
> Skill- und Charakterpunkte, wohin fließen sie?" reduziert. Bei Logikänderungen
> beide nachziehen.
>
> **Pflege:** Bei Änderungen an Tracking, Rewards, Nutrition, Character-Points,
> Stats-Anzeige oder FSA-Pfaden **im selben Schritt** hier nachziehen.
> Bei Widerspruch gilt der Code; danach diese Datei korrigieren.
>
> **Stand:** 18.11.2026 · Diagramme in Mermaid (rendert auf GitHub; in VS Code
> ggf. Erweiterung). Keine Code-Dumps, nur Flüsse und Feldnamen.
> §0 beschreibt die drei Auslieferungsebenen (PWA/APK/Desktop) und welche
> Handler je Ebene ersetzt werden müssen.

## Raw Architecture (Einstieg)

> Nur Begriffe und Ort — Details in den Folgeabschnitten.

**Shell / Wrapper**
- `MainLayout` → `frontend/src/layouts/MainLayout.vue` (Header · Page-Container · Hintergrund · Reward-Layer)
- `WrapperCard` → `frontend/src/components/wrapper/WrapperCard.vue` (`narrow` = 800 px · `full` · `margin` · `appearance` · `no-header`)
- `WrapperHeader` → `components/wrapper/WrapperHeader.vue`; Blöcke: `WrapperTextBlock`, `WrapperInfoText`, `WrapperInlineHeader`, `WrapperHeaderImage` → `components/wrapper/`
- Seiten-Rhythmus: `1× MainLayout (header (inkl. toolbar), left drawer)` → `1× pro Ansicht · insgesamt X q-page (quasar default page wrapper)` → `1–3× (technisch unbegrenzt) WrapperCard (card element, with margin and padding)` → `0–1× · meist 1 WrapperHeader (element inside Wrapper Card, the "title" section)` → Inhalt

**Header / Chrome**
- Header = Layout-Chrome, nicht Page-Inhalt → `components/layout/LayoutHeader.vue`
- Modi `normal | scroll | auto` → `stores/layoutHeaderStore.js` · `data/headerModes.js`
- Ausblenden/Reveal → `layoutHeaderStore` (`hideHeader`, `revealHeader`)
- Fullscreen = Geräte-/Chrome-Funktion, koppelt den Header → `composables/useWebsiteFullscreen.js`; Einstieg im „Ansicht & Layout“-Menü (`LayoutHeader.vue`) zusammen mit Header aus-/einblenden und Seitenwechsel.
- `no-header` = Wrapper-Prop → `WrapperCard no-header` → provide/inject an `WrapperHeader`

**Dialoge (Overlays)**
- `ConfirmDialog` → `components/dialog/ConfirmDialog.vue`
- `ButtonInfoDialog` → `components/button/ButtonInfoDialog.vue`
- `ShareDialog` → `components/share/ShareDialog.vue`
- `InputDialog` → `components/general/InputDialog.vue`
- Skilltree-Verwaltung → `components/skilltree/SkillTreeManager.vue`; Export/Delete → `components/skilltree/SkillTree.vue`

**Main Pages (Einstieg von außen)**
- `HomePage` → `frontend/src/pages/HomePage.vue` — Einstieg Nr. 1 (Club/Tools)
- Werkzeuge: `WorkoutBuilderPage`, `VideoLibraryPage`, `StatisticsPage`, `SkillTreePage` (+ `SkillTreesPage` Verwaltung, `SkillTreeFocusPage`) → `pages/`
- Alltag: `RLGPage`, `NutritionPage`, `QuestlinesPage`, `CharacterProfilePage`, `ChallengesPage` → `pages/`
- Info: `AboutUsPage`, `CreditsPage`, `SystemMapPage`, `ToolsTestPage`, `ChangelogPage`, `ImpressumPage`, `DatenschutzPage` → `pages/`
- Route-Einstieg: `router/routes.js` → `MainLayout` → Page

**Daten-Spine**
- Page → Store → `services/storage/storageService.js` → localStorage; Schema → `migration/`

**Legende**

- 🟦 Tool/UI · 🟨 Store (`localStorage`, Envelope) · 🟩 abgeleitete Anzeige (nicht gespeichert)
- `→` Datenfluss · `⇒` Reward-/Punkt-Buchung
- `hgc-*` = Storage-Key (Details: `AI-README.md` §6)

---

## 0. Auslieferungsebenen: PWA / APK / Desktop

> **Drei Hüllen, ein Frontend.** `frontend/src/` ist in allen Ebenen derselbe Code.
> Unterschiedlich sind nur **Bundle-Auslieferung, Dateizugriff, Benachrichtigungen
> und Geräte-APIs**.
>
> **Stand 18.11.2026:** Aktiv ist **nur die PWA** (`quasar build -m pwa` →
> Cloudflare Pages). APK und Desktop sind **geplante** Ebenen — die Spalten
> beschreiben den Zielzustand, nicht vorhandenen Code. Keine `src-capacitor/`,
> keine `@capacitor/*`-Dependency, kein Electron-Modus.

```mermaid
flowchart TB
  SRC["frontend/src — Vue-App<br/>Components · Stores · Services"]

  SRC --> PWA["PWA<br/>quasar build -m pwa<br/>Service Worker · Cloudflare Pages"]
  SRC --> APK["APK / AAB<br/>Capacitor + WebView<br/>Android-Bundle nötig"]
  SRC --> DESK["Desktop<br/>Electron + Chromium<br/>Windows / Linux / macOS"]

  PWA --> BR["Browser<br/>Chrome · Safari · Firefox"]
  APK --> AND["Android<br/>Play Store oder Sideload"]
  DESK --> OS["Installer<br/>NSIS / AppImage / dmg"]

  BR -.->|"Update: Push → SW"| U1["sofort"]
  AND -.->|"Update: OTA-Bundle"| U2["nächster Start"]
  AND -.->|"Update: Store"| U3["Review + Auto-Update"]
  OS -.->|"Update: electron-updater"| U4["Start oder manuell"]
```

### 0.1 Vergleich der Ebenen

| Merkmal | PWA (aktiv) | APK (geplant) | Desktop (optional) |
|---|---|---|---|
| Build | `quasar build -m pwa` | `quasar build -m capacitor -T android` | `quasar build -m electron` |
| Laufzeit | Browser-Engine, Service Worker | Android WebView (Chromium) + native Bridge | Chromium + Node im Hauptprozess |
| Installation | „Zum Home-Bildschirm" | APK/AAB, Play Store | Installer, portable Variante |
| Web-Update | Push → Cloudflare; SW-Banner | OTA-Bundle (JS/Assets) oder Store | `electron-updater` oder Store |
| Nativer Rebuild | nie | bei Plugins, Permissions, `targetSdk` | bei Electron-/Node-Updates |
| Offline-Start | SW-Precache | Assets im APK (immer offline) | Assets im Installer |
| Dateizugriff | FSA (`showDirectoryPicker`) | **muss ersetzt werden** (SAF/Filesystem) | FSA im Renderer **oder** fs per IPC |
| OS-Benachrichtigung | SW `showNotification` | **muss ersetzt werden** (`local-notifications`) | Web-Notification funktioniert |
| Hintergrund-Arbeit | nur bei lebendem Tab/Worker | native Timer/AlarmManager nötig | solange Prozess läuft |
| Herkunft/Signatur | HTTPS-Zertifikat | Keystore + Play Console | Code-Signing-Zertifikat |

### 0.2 PWA (Website-Ebene) — das ist der heutige Stand

- **Auslieferung:** Commit + Push → Cloudflare baut `frontend` → Website und PWA
  sind sofort aktuell. Kein separater Release-Schritt.
- **Cache/Update:** `src-pwa/sw/custom-sw.js` (InjectManifest) mit `skipWaiting()`,
  aber **ohne** `clientsClaim()` — bestehende Tabs behalten ihren alten Worker,
  der Reload läuft über den Update-Banner. Precache-Diät in `quasar.config.js`
  (`maximumFileSizeToCacheInBytes = 1 MB`); Bilder/Audio erst zur Laufzeit.
- **Grenzen:** kein Zugriff außerhalb des Browsers, kein verlässlicher
  Hintergrund-Timer, Benachrichtigungen nur solange der Tab/Worker lebt
  (kein Web Push).
- **Speicher:** `localStorage` (Envelope `hgc-*`) + IndexedDB (Handles, Nutrition-
  Katalog-Cache). Quota und Räumung sind Browser-Sache.

### 0.3 APK (Android-Ebene) — geplant, ersetzt vier Stellen

Das Web-Bundle liegt **im APK**; ein Push auf Cloudflare ändert daran nichts.
Updates kommen über ein OTA-Bundle (`@capgo/capacitor-updater`) oder ein
Store-Update. Native Änderungen (Plugins, Permissions, `targetSdk`) brauchen
immer ein neues AAB.

| Heute (PWA) | Datei | APK-Ersatz |
|---|---|---|
| Service-Worker-Benachrichtigungen | `services/notifications/browserNotifications.js` | `@capacitor/local-notifications` (Berechtigung, Kanäle, Scheduling) |
| `notificationclick` im SW | `src-pwa/sw/custom-sw.js` | Plugin-Listener (Tap → Route), kein SW im WebView |
| FSA-Verzeichnis-Handles | `utils/localFileSystem.js`, `composables/useMusicFolderActions.js`, `components/MusicLibraryContent.vue`, `components/AudioPlayer.vue` | `@capacitor/filesystem` + Storage Access Framework; Handles → persistente URIs |
| Connect-Folder-UI | `components/localFiles/OfflineFilesButton.vue` / `OfflineFilesDialog.vue`, `components/MusicLibraryContent.vue` | SAF-Picker statt `showDirectoryPicker` (im WebView nicht vorhanden) |

Weitere Unterschiede, die im Code ankommen:

- **Hardware-Back** muss auf `router.back()` gelegt werden, sonst schließt die App.
- **Deep Links/Share-Links** brauchen App-Links bzw. ein URL-Scheme, kein reines Routing.
- **OAuth-Login** läuft über In-App-Browser + `appUrlOpen`, nicht per Redirect im gleichen Fenster.
- **Safe Areas/Statusbar/Splash** kommen aus Capacitor-Config statt aus CSS `env()`.
- **`localStorage`** kann bei „App-Daten löschen" weg sein → Backup/Sync bleibt Pflicht, kein Regress.
- **YouTube-iframe** funktioniert, native Controls liegen aber über dem Overlay (§9.3/Builder-Toolbar).

### 0.4 Desktop (Windows/Linux/macOS, Electron) — optional

- **Vorteil:** `showDirectoryPicker()` existiert im Chromium-Renderer, Web-
  Notifications funktionieren, kein Service Worker nötig (Assets lokal).
- **Alternative zum FSA-Pfad:** Node-`fs` über IPC im Main-Prozess — stabiler als
  Handle-Persistenz, aber eigener Adapter (gleiche Schnittstelle wie §0.3).
- **Zusätzlich zu bauen:** Fenster-/Menü-Leiste, Tray, Auto-Start, Datei-
  Verknüpfungen, `electron-updater` + Code-Signing (Windows-Zertifikat, macOS
  Notarisierung). Linux ohne Signaturzwang.
- `localStorage`/IndexedDB liegen im User-Data-Ordner (pro Installation, wird bei
  Deinstallation entfernt) → Backup-Datei bleibt der sichere Weg.

### 0.5 Was auf allen Ebenen gleich bleibt

Stores und Keys (`hgc-*`), Envelope/`schema`, Sync + Backup, Reward-Logik
(`trackingRewards`, `skillTrackingRewards`), Charakter-XP, Nutrition-Katalog,
Router und sämtliche UI-Komponenten. **Keine Storage-Key-Umbenennung** wegen
einer neuen Hülle — höchstens eine Migration.

### 0.6 Konsequenz für den Code

- **Capability-Erkennung statt UA-Sniffing:** eine Stelle (z. B. `utils/platform.js`),
  die `{fsa, notifications, ota, nativeShare}` beantwortet; Komponenten fragen sie,
  nicht `Capacitor.isNativePlatform()` direkt.
- **Ein Adapter pro Ebene** für Dateien und Benachrichtigungen; die Services
  (`localFileSystem.js`, `browserNotifications.js`) bleiben die öffentliche
  Schnittstelle und bekommen nur eine zweite Implementierung.
- **FSA-Buttons dürfen nicht hart versteckt werden**, sondern über die Capability
  laufen — sonst fehlt der Connect-Folder im APK still.

---

## 1. Überblick

```mermaid
flowchart LR
  subgraph Tools["🟦 Tools"]
    B["Workout Builder"]
    L["Video Library"]
    S["SkillTree"]
    N["Nutrition"]
    Q["Quests / ToDos"]
    P["Charakter-Profil"]
  end

  subgraph Stores["🟨 Stores"]
    WB["hgc-workout-builder"]
    WO["hgc-workouts"]
    WL["hgc-video-library"]
    WS["hgc-workout-statistics"]
    ST["hgc-skilltrees"]
    NU["hgc-nutrition"]
    QS["hgc-quest-statistics"]
    CP["hgc-character-profile"]
  end

  subgraph Derived["🟩 abgeleitet"]
    CS["useCharacterStats"]
    PTS["calculateCharacterPointTotals"]
  end

  B --> WB
  B --> WS
  L --> WL
  S --> ST
  N --> NU
  Q --> QS
  WB -->|"Playlist / Template"| WO
  WL -->|"localFilePath"| WB
  WS --> CS
  QS --> CS
  NU --> CS
  ST --> CS
  ST --> PTS
  CS --> P
  PTS --> P
  CP --> P
```

**Kurzfassung:** Tools schreiben in Stores. Stats/Rewards sind die einzige
gemeinsame Rechenstelle zwischen Workout, SkillTree und Profil. Das Profil
speichert fast nichts selbst — es liest die anderen Stores und leitet Zahlen ab.

---

## 2. Workout- & Skill-Tracking

### 2.1 Einstiegspunkte

| UI | Aktion | schreibt |
|---|---|---|
| Builder-Playlist | Checkbox (Check/Uncheck) | `hgc-workout-statistics` (Eintrag + Marker) + Skill-Rewards |
| Builder-Playlist | Satz-Chip / Reps ± / Rep-Länge | nur `sessionProgress` in `hgc-workout-builder` |
| Builder Library-Spalte | „Track video“ | `hgc-workout-statistics` (nur Zähler, keine Rewards) |
| Video Library | „Track video“ | `hgc-workout-statistics` (nur Zähler, keine Rewards) |
| SkillTree-Content | „Track video“ (Workout/Wissen) | Stats + Skill-Rewards |
| SkillTree-Detail | Track-Dialog (Reps, s/Rep, Gewicht) | `type:'skill'`-Eintrag + Mastery |

### 2.2 Entscheidungsbaum beim Check/Track

```mermaid
flowchart TD
  A["Check / Track"] --> B{"skillRef vorhanden<br/>und Node existiert?"}
  B -- "nein" --> C["nur Statistik<br/>(Reps, Dauer, Kategorie)"]
  B -- "ja" --> D{"Nutzung / trainingType?"}

  D -- "Workout (follow)" --> E{"Status active/mastered?"}
  E -- "ja" --> F["⇒ +1 Mastery<br/>je angefangene Minute"]
  E -- "nein" --> Z["0 Reward"]

  D -- "Sets (reps)<br/>Reps (tutorial)" --> G{"Status active/mastered?"}
  G -- "ja" --> H["⇒ +1 Mastery je Rep"]
  G -- "nein" --> Z

  D -- "Wissen (knowledge)" --> I{"Status available/active/mastered?"}
  I -- "ja" --> J["⇒ +1 XP<br/>je angefangene Minute"]
  I -- "nein" --> Z
```

Regeln zentral: `frontend/src/utils/skilltree/trackingRewards.js`
Buchung/Rückbuchung: `frontend/src/services/skilltree/skillTrackingRewards.js`

### 2.3 Reward-Matrix

| Nutzung | interner Wert | Achse | Menge | Bedingung |
|---|---|---|---|---|
| Workout | `follow` | Mastery | 1 je angefangene Videominute (Fallback 5, max 120) | `active`/`mastered` |
| Sets | `reps` | Mastery | 1 je Rep (Sätze × Reps) | `active`/`mastered` |
| Reps | `tutorial` | Mastery | 1 je geloggtem Rep | `active`/`mastered` |
| Wissen | `knowledge` | XP | 1 je angefangene Videominute | `available`/`active`/`mastered` |
| Skill-Rep-Dialog | `type:'skill'` | Mastery | 1 je Rep | `active`/`mastered` |

Caps: Mastery 0–10.000, XP 0–3.000. `locked` bekommt nichts.

Gemeinsamer Buchungsweg: `services/tracking/trackSkillProgress.js` (Reps/Minuten/Video) bucht über die Stores und gibt `{rewards, levels}` zurück; UI-Feedback (Zahlen + Stufe am Button) über `useSkillTrackingFeedback`.

### 2.4 Was wird wo gespeichert

**Statistik-Eintrag** (`hgc-workout-statistics`, pro Tag):

- Video: `type:'video'`, `videoKey`, `trainingType`, `duration`, `count`, `checks[]`
- Skill: `type:'skill'`, `skillRef`, `duration` (s/Rep), `count` (Reps), `mastery`, `xp`, Gewichtsfelder
- Check-Marker: `id/at/sessionId/reps/sets` + `mastery`/`xp`/`skillRef` (Snapshot für exaktes Uncheck)

**Skill-Node** (`hgc-skilltrees`):

- `data.mastery` (0–10.000), `data.xp` (0–3.000), `data.state` (`locked/available/active/mastered`)

**Builder** (`hgc-workout-builder`):

- Playlist-Item: `trainingType`, `sets`, `reps`, `repDuration`, `skillRef`, `localFilePath`
- `sessionProgress`: lokale Sätze/Reps bis zum Check (nicht in der Statistik)

### 2.5 Reps von Anfang bis Profil

```mermaid
flowchart LR
  A["Satz-Chips / Reps ±<br/>(Builder oder Player-Menü)"] --> B["sessionProgress<br/>hgc-workout-builder"]
  B --> C{"Checkbox?"}
  C -- "nein" --> B
  C -- "ja" --> D["Commit: reps = Sätze × Reps<br/>duration = s/Rep"]
  D --> E["trackCheckedVideo<br/>hgc-workout-statistics"]
  E --> F["⇒ applyRepRewards<br/>node.mastery"]
  E --> G["Statistics: Reps + Zeit"]
  E --> H["useCharacterStats"]
  F --> I["SkillTree: Mastery-Balken/Stufe"]
  H --> J["Profil: Skill-Reps, Trainingszeit,<br/>Charakter-XP"]
```

Änderungen nach dem Check (Chips, Reps, Rep-Länge) buchen den Marker neu
(`untrack + track`), damit keine Doppelzählung entsteht.

### 2.6 XP — zwei getrennte Systeme

| System | Quelle | gespeichert in | Anzeige |
|---|---|---|---|
| **Skill-XP** | Wissen-Videos (1/Minute) | `node.data.xp` in `hgc-skilltrees` | Skill-Detail: XP-Balken/Stufe; Node je nach XP-Stil |
| **Charakter-XP** | abgeleitet aus Aktivität | **nirgends** (Computed) | Profil: Level + XP-Bar |

```mermaid
flowchart LR
  A["Wissen-Video<br/>(Builder-Check oder SkillTree-Track)"] --> B["applyKnowledgeRewards"]
  B --> C["node.xp<br/>hgc-skilltrees"]
  C --> D["Skill-Detail: XP-Balken"]

  E["Quests, Reps, Sessions,<br/>aktive Tage, gemeisterte Skills,<br/>Nutrition-Tage"] --> F["useCharacterStats"]
  F --> G["Charakter-XP (abgeleitet)"]
  G --> H["Profil: Level + XP-Bar"]
  G --> I["Level-Anstieg<br/>⇒ spawnLevelUp (Overlay)"]
```

Charakter-XP-Formel (`useCharacterStats.js`):

```
XP = Quests×25 + Reps + Sessions×10 + aktiveTage×20
     + gemeisterteSkills×150 + NutritionTage×10
Level = floor(XP / 750) + 1
```

Ein Level-Anstieg wird global gefeiert: `useProfileLevelUp` (im `MainLayout`) beobachtet das abgeleitete Level nach dem Store-Laden und ruft `spawnLevelUp({from, to})`; die Zahl springt sichtbar von der alten auf die neue Stufe.

### 2.7 Mastery bis Profil

```mermaid
flowchart LR
  A["Reps / Workout-Minuten"] --> B["node.mastery<br/>hgc-skilltrees"]
  B --> C["SkillTree: Mastery-Balken/Ring"]
  B --> D["Status: mastered ab 10.000"]
  D --> E["useCharacterStats:<br/>masteredSkills"]
  E --> F["Profil: Gemeisterte Skills<br/>+ Charakter-XP"]
  B --> G["calculateCharacterPointTotals<br/>1 Punkt je Mastery-Stufe"]
  G --> H["Profil: Werte/Points-Karte"]
```

Stufen-Aufstieg beim Loggen: `submitTrackSkill` vergleicht vor/nach der Buchung `mastery`/`xp`; steigt die Stufe und steht die Achse auf **Stufen**, spawnt `type:'skill-level'` (`spawn` aus `useFloatingRewards`) am Mittelpunkt der Loggen-Schaltfläche.

### 2.8 Wo erscheint was

| Anzeige | zeigt | liest aus |
|---|---|---|
| Builder-Zeile | Plan, Chips, Check, Skill-Link, Broken-Link | `hgc-workout-builder` + `hgc-skilltrees` |
| Player-Menü | Sätze/Reps, Link-Status | Builder + Skilltrees |
| Toast nach Check | `+N Mastery` / `+N XP` | Commit-Marker |
| Statistics → Workout | Einträge, Reps, Zeit, Kategorie | `hgc-workout-statistics` |
| Statistics → Charakter | Charakter-XP/Quellen, Mastery/Skill-XP, Charakterpunkte | `useCharacterStats` + `hgc-skilltrees` + Settings |
| Skill-Detail | XP + Mastery + Status | `hgc-skilltrees` |
| Profil → Stats | Quests, Reps, Zeit, aktive Tage, Mastery, Charakter-XP | alle Stats-Stores |
| Profil → Werte | Charakterwerte | Skill-Mastery (abgeleitet) |

---

## 3. Nutrition

```mermaid
flowchart LR
  A["NutritionPage<br/>Einträge / Rezepte / Pins"] --> B["hgc-nutrition<br/>days / target / pins / recipes"]
  K["BLS-Katalog<br/>public/data (read-only)"] --> A
  R["DGE / EU-NRV / Bounds<br/>nutritionReferences.js"] --> A
  B --> C["getDailyTotals(range)"]
  C --> D["Statistics → Ernährung<br/>Trend + Tageswerte"]
  B --> E["useCharacterStats:<br/>nutritionDays"]
  E --> F["Profil: aktive Tage<br/>+ Charakter-XP (+10/Tag)"]
```

- Keine direkte Verbindung **SkillTree ↔ Nutrition** im Code.
- Nutrition zählt nur Tage mit Einträgen (`days[date].length > 0`).
- Mikros/Referenzen sind Anzeige-Ebene; sie fließen nicht in Punkte ein.

---

## 4. Quests / ToDos (kurz)

```mermaid
flowchart LR
  A["Quests / Dailies"] --> B["hgc-quest-statistics"]
  B --> C["Statistics → ToDo"]
  B --> D["useCharacterStats:<br/>quests"]
  D --> E["Profil: Quests + Charakter-XP"]
```

---

## 5. Charakter-Profil

```mermaid
flowchart TD
  A["hgc-workout-statistics"] --> CS["useCharacterStats"]
  B["hgc-quest-statistics"] --> CS
  C["hgc-nutrition"] --> CS
  S["hgc-skilltrees"] --> CS
  S --> PTS["calculateCharacterPointTotals"]
  CS --> T["Profil: Level/XP + Stats-Kacheln"]
  CS --> ACH["Profil: Erfolge (Metriken)"]
  PTS --> V["Profil: Werte/Points-Karte"]
  S --> SK["Profil: Skilltrees-Karte"]
  CP["hgc-character-profile<br/>Name/Bild/Werte/Felder"] --> P["Profil-Seite"]
  T --> P
  ACH --> P
  V --> P
  SK --> P
```

- Live-Zahlen werden **nicht** im Profil gespeichert (nur die Karten-Konfiguration).
- `activeDays` = Vereinigung aus Workout-, Quest- und Nutrition-Tagen.
- Charakterwerte = 1 Punkt je Mastery-Stufe (0–5), nur `active`/`mastered` und
  nur bei Anzeige-Modus `levels`.
- Statistics → Charakter nutzt dieselben Live-Zahlen als Dashboard
  (`CharacterStatisticsPanel.vue`): Level/XP-Quellen, Mastery-Verteilung,
  Skill-XP und Charakterpunkte; keine eigene Speicherung.
- Verlauf: `useCharacterHistory` rekonstruiert Tageswerte aus Workout-/
  Quest-/Nutrition-Statistiken und den gespeicherten `mastery`/`xp`-
  Buchungen; Altwerte/Seeds bilden die Baseline. `CharacterHistoryPanel`
  zeichnet daraus die Linie, ohne zweite Statistik.

---

## 6. FSA / lokale Dateien

```mermaid
flowchart LR
  A["Klick: Connect / Reconnect Folder"] --> B["showDirectoryPicker()"]
  B --> C["Handle in IndexedDB<br/>videoDirectory"]
  C --> D["storeVideoLibrary.autoMatchLocalFiles"]
  D --> E["localFilePath / localFileMatchType<br/>hgc-video-library"]
  E --> F["Builder-Playlist<br/>(Kopie beim Einfügen)"]
  F --> G["VideoPlayer:<br/>createVideoUrl / Blob-URL"]
  E --> H["SkillTree:<br/>Offline-Pin, Einfügen"]
  C --> I["localFileAccessStore:<br/>queryPermission / requestPermission"]

  J["Musik: Connect Folder"] --> K["Handle: musicDirectory"]
  K --> L["hgc-music: tracks / playlists"]
  L --> M["MusicPage / MusicLibraryPage / useMusicPlayer"]
```

- Dateiinhalte werden **nie** hochgeladen; nur Pfade/Metadaten in Stores.
- FSA ändert nur Wiedergabe/Verfügbarkeit (Offline-Pin, Blob-URL), **keine**
  Statistik- oder Reward-Werte.
- Handles liegen in IndexedDB (`hgc`/`fileSystem`), nicht im Backup/Sync.
- Pfade sind gerätespezifisch; `localFileMatchType` = `automatic` | `manual`.
- Android: kein `showDirectoryPicker` → Button versteckt.

---

## 7. Store-, Sync- & Backup-Matrix (nur relevant für diese Flüsse)

| Store | Inhalt | Sync | Backup |
|---|---|---|---|
| `hgc-workout-builder` | aktuelle Playlist, Session, lokale Reps/Sätze | nein | ja |
| `hgc-workouts` | Templates (Playlist + `skillRef`) | ja | ja |
| `hgc-video-library` | Videos, Tags, `localFilePath` | nein | ja |
| `hgc-workout-statistics` | Einträge, Marker, Rewards | ja | ja |
| `hgc-skilltrees` | Nodes inkl. `mastery`/`xp` | ja | ja |
| `hgc-nutrition` | Tagebuch, Ziele, Pins, Rezepte | ja | ja |
| `hgc-quest-statistics` | Quest-Fortschritt | ja | ja |
| `hgc-character-profile` | Profil + Karten-Konfiguration | ja | ja |
| `hgc-music` | Tracks/Playlists (Pfade) | nein | ja |

Details/Abweichungen: `AI-README.md` §6/§13, `SECURITY.md` §3/§6/§10.

---

## 8. Bekannte Lücken / offene Entscheidungen

1. **Library-Track** hat keine Nutzung/Skill-Auswahl → nie Rewards.
2. **SkillTree-Content** bietet nur 2 von 4 Nutzungen (Workout/Wissen).
3. **Wissen-XP „einmal pro Tag/Video“** ist nur als Kommentar dokumentiert,
   aber nicht durchgesetzt (mehrfach farmbar).
4. **Follow-Mastery**: einmal pro Check, Statistik zählt aber `count = repetitions`
   (Dauer × Wiederholungen).
5. **Zwei XP-Begriffe**: Skill-XP (gespeichert) vs. Charakter-XP (abgeleitet).
6. **Zwei Eintragsformen**: `type:'skill'` vs. `type:'video'` mit `trainingType`.
7. **Broken-Link** blockiert nur im Builder Rewards; SkillTree-Flows sind immer verknüpft.
8. **Nutrition ↔ SkillTree**: keine Verbindung (bewusst oder Lücke?).

---

## 9. Pflege-Checkliste

- [ ] Änderung an `trackingRewards.js` / `skillTrackingRewards.js` → §2.2/2.3/2.6 prüfen.
- [ ] Neuer `trainingType` / neue Nutzung → §2.3 + Builder/SkillTree-Content-Listen.
- [ ] Neue Statistik-Felder → §2.4 + Statistics- und Profil-Anzeige.
- [ ] Änderung an `useCharacterStats` → §2.6/2.7/5 + Formel.
- [ ] Nutrition-Felder/Referenzen → §3.
- [ ] FSA-Pfade/Permissions → §6 + `SECURITY.md` §10.
- [ ] Neue Browser-/Geräte-API (Dateien, Benachrichtigungen, Deep Links, Kamera) → §0 prüfen: funktioniert sie im Android-WebView bzw. Electron? Sonst Adapter + Ersatzweg dort eintragen.
- [ ] Neuer Store/Key → §7 + `AI-README.md` §6.
- [ ] Stand-Datum oben aktualisieren.
