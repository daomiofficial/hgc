# HGC — System Map (Entwickler-Referenz)

> **Aufbau:** oben meine **User-Sektion** — die pflege **nur ich**. Darunter, nach der
> Trennlinie, die **Agent-System-Map** (der Agent pflegt sie, ich lese sie).
> Kurz: ich sehe vorne, der Agent sieht hinten.

## 0. User-Sektion (nur ich pflege sie)

> **Regel für Agenten:** Diesen Block **nicht** ändern, nicht umschreiben, nicht
> „aufräumen“, nicht formatieren — nur lesen. Er ist die Referenz für Ton, Logik und
> Reihenfolge; die Erklärungen **unter** der Trennlinie richten sich daran aus
> (gleiche Sprache, gleiche Reihenfolge: sichtbare Schicht zuerst, dann tiefer).
> Ableiten und zitieren ja — hier schreiben nur ich.
>
> Ich schreibe hier in meinen Worten, gern unfertig. Kein Format-Zwang.

---

### <<< User Written Section (Specifically Curated) (DON'T CHANGE, DON'T OVERWRITE. THANK YOU!) >>>

Alle Tools & Services im HGC-Code können als Module betrachtet werden.

#### Quick Overview

``.vue`` <template> Sektion = UI (User Interface) (_nur Design_)
``.vue`` <script> Sektion = lokale UI-Funktionen (_Erste Funktionsschicht_)
``xxxService.js`` modularisierte/globale Funktionen (_Zweite Funktionsschicht_)
``xxxStore.js`` Daten-Speicherung im Browser (_Dritte Funktionsschicht, Datenspeicher Browser_)
(optional):
``fileSystemService.js`` Daten-Speicherung auf dem Gerät (_Vierte Funktionsschicht, Datenspeicher Lokal_)
``xxxAPI.js`` Daten-Speicherung zu/von Cloud (_Fünfte Funktionsschicht, Datenspeicher Server_)

#### Schichten

**UI-Schicht**    = Frontend & Design (Ansichten)  
  - Framework       = **HTML** & **JavaScript** -> **Vue** (Reactivity) -> **Quasar** (Design-Templates)  
  - Layout          = **mainLayout** -> **pages** -> **content-wrapper** -> **content**  
    - `mainLayout.vue` (`LayoutHeader.vue`, left navigation, settings, toolbar)
    - pages (each route ("/music" or "/workout-builder") leads to a page (Vue))
    - content-wrapper (per page, we use a content wrapper (card, padding, margin, design))  
    - layer 1: default-content (header, content-wrappers)  
    - layer 2: individual-content (text, buttons, entries, lists, dialogs, etc.)  
    - (layer 3: services (not really UI, this is where the buttons connect to functions and these connect to services (services are libraries providing functions))  
    - (layer 4: local & cloud-backend (this is where the services connect to data-saving (persistence), siehe vvv "Daten-Schichten" vvv)  

**Daten-Schicht** = Persistenz (Daten im Frontend & Backend)  
  Frontend        = Stores (Pinia-Framework, nutzen Browser-Cache: indexedDB und localStorage)  
  Backend         = aktuell Supabase (Externalized DB-Tool)  

##### FRONTEND

DialogShell.vue

##### BACKEND
**Backend Layer 1: Local-Browser-Cache-Backend** (IndexedDB & localStorage) (gone when Cache deleted))

**Backend Layer 1.5: Local Backup (Download & Upload)** (using a local json file download ~0.5-5MB)

###### **Backend Layer 2: Backend-Auto-Sync-Schicht**

Download:

**Automatic Sync (No Opt-In)**  
- User Account (store: ``auth-users``, functions: ``getUser``) (MANAGED BY SUPABASE)
- Character Profile (store: ``profiles``) (social-profile was freunde sehen, name, icon usw.)
  - **INFO**: "hgc-character-profile" which is the "local profile settings" one can change are OPT-IN Layer (see further down)
  - bei trigger von auth.users (new user) -> legt in profiles an display_name (E-Mail/Username)
  - enthält zusätzlich "friend_code" und später "Avatar"
  - beim Speichern von name + avatar in "hgc-character-profile" werden beide daten an "profiles" tabelle weitergegeben
- Friends (store: ``friendships``, functions: ``friend_overview``)
- store: ``challenges`` (Titel, Typ, Modus, Status, Deadline)
  - (functions: ``challenge_overview``)
  - store: ``challenge_participants`` (Teilnehmer, Rolle, Annahme/Ablehnung)
  - store: ``challenge_entries`` (Gebuchte Mengen/Notizen)
- Chats (& Chat-Key)
  - store: ``chat_keys`` (public key + secured private key backup)
  - store: ``chat_conversations`` (1:1 Convo, last message, unread marker)
  - store: ``chat_messages`` (E2EE-Ciphertext, 30 days retention)
- store: ``app_logs`` (error logs)

BACKEND-LOGIK (System-Ablauf)
evaluateSync - lädt vollen Serverstand
hgcSyncDocs - protokolle

**Manual Sync (Opt-In)** - (Settings: "sync now" button (once) & "auto-sync" toggle (on every change)))
- hgc-character-profile
- HGC-SYNC-DOCS
  - RLG (Todos, Dailies, etc.), Sleep
  - Skilltrees, Skilltree Settings (**biggest data chunk**) (umgestellt auf DL per tree, not full store)
  - Storyline, Questlines
  - Workout Templates
  - Nutrition-Tracker Data
  - Sources
  - Statistics (Workout, ToDo, Nutrients, Charakter Points)
  - Video Library & Music Library (structure data (like playlists & folders), no files)

Upload:

#### Module

###### DATENSPEICHERUNG (wie es abläuft)
Browser Cache (deleted with "Delete Browser Cache"-Browser Function! Be careful with your data!)
- this is your local layer, no server, no data online, all on your device.
Layer 1 (fest): BROWSER DATA-SET (Browser SPACE)
  (vvv optional vvv)
- `localStorage` + `indexedDB` - beides browser cache storages (TODO: localStorage ist alter coding stand, indexedDB ist Ziel für alle Stores)
Layer 2: LOCAL DATA-SET (PC, Phone SPACE)
- `OPFS` (aktuell nicht eingebaut) - local file system mapping to browser - local file change from inside the browser
Layer 3: INTRANET-SYNC (PC <-> Phone)
- (aktuell nicht eingebaut) Syncthing + Syncthing Fork übersetzen in User-Funktion (Einfacher User-Intranet Server Setup - System File Setup)
Layer 4: CLOUD-SYNC (PC <-> Phone <-> Community Server (HUMAN GROWTH ONLINE COMMUNITY SERVER 01))
- Daten werden (wenn funktionierend ausprogrammiert) auf einen Cloud-Server gesynced:
- Aktueller Provider: Supabase Free Tier (voll ausgelastet, muss ersetzt werden. Plan: Java + Spring Framework - eigenes Backend, extra server günstiger tarif.)
  - Option A: Manueller Sync (→ du bestimmst, wann was hoch und runtergeladen wird)
  - Option B: Auto Sync (funktioniert noch nicht ganz sauber, muss ausprogrammiert werden)
  - Option C: Community Hub -> Platform für externe Inhalte von unserer Growth Community.

###### Modul: **Offline-Files** (FSA - File System Access)

**Zentraler Zugriffspunkt: ``fileSystemService.js``**  
  **access**  → isSupported/canWrite, ensurePermission (readwrite)
    _directoryHandle & fileHandle liegen im Store: ``localFileAccessStore.js``_
  **read**    → resolveFile, readFile, readBytes, createObjectUrl
  **write**   → writeInPlace (Byte-Patch), writeWhole (Tag-Rebuild)
  **ops**     → exists, copyFile, removeFile, renameFile (move → copy+delete)

UI:     MainLayout → Header → Button (icon: "_mdi-folder-network_", label: "_header.offline_")  
Indikator-Farben (Punkt am Button):  
Grün (Video & Musik), Gelb (Einer verbunden), Orange (Berechtigung erneuern), Rot (Kein Zugriff), Grau (Nichts eingerichtet, unkown)  

System:  
queryPermission() (timeout: 3s) -> (auto) Fragt Browser: "Habe ich noch Lesezugriff?" -> Antwort: granted (Y) / prompt (waiting) / denied (N)  
requestPermission() (timeout: 30s) -> (UI) Fragt Nutzer nach Lesezugriff (führt zu Dialog) -> click = granted (Y)  
Daten-Schicht:  
indexedDB -> 2 keys (videoDirectory, musicDirectory) (enthalten Ordnername, file type) (direkter FSA-Key hidden by browser)  

###### Modul: Skilltree

**Toolbar**
skillTreeList.vue - Liste der Skilltrees für settings dialog und select in toolbar

**selection**:
- multi-select connection change: ``bulkEdgeBuckets`` (bucket = temp data bucket of edges)
  
- 

###### Modul: Musik-Bibliothek & -Player
route ``/music-library`` = Musikbibliothek
route ``/music`` = Musik-Seite mit Player & Showcase
store ``hgc-music``
  hgc-music.playlists = alle playlists
  useMusicPlayer().queue = Wiedergabeliste

Online File Ändern -> To Local File Saving
- POPM setzt nur ein "writeable" auf die lokale Datei.
- Change Layer 1 (local file stays, overwrites local file): `renameTrackFile` versucht zuerst `FIleSystemFileHandle.move()`
- Change Layer 2 (FALLBACK: local file is deleted & copy with new data saved): Kopie + `removeEntry()`

###### Modul: **Storyline**
**Chat-Input**: hat ein q-menu wo autocomplete (suggestions) angeboten werden
gespeist aus "filterStorylineIntents(message)", tippen öffnet die Liste, "pickIntent" übernimmt den Eintrag,
Enter & absende Button ruft "sendMessage".
_Verarbeitung_: sendMessage nutzt "resolveStorylineIntentExact(raw)" und normalisiert den Inhalt der Nachricht über "normalizeStorylineText"
Es wird also auf EINE Funktion pro Input beschränkt. (erstmal so lassen, ist simpler so)
Verglichen wird mit 3 Quellen: value, label, synonyms.
**DATEN**: "storylineIntents.js" hält die kuratierte Liste der Daten (wake, sleep, task, workout, usw.)
Buttons - quickButtonForIntent(intent) + id = quick-<value> (sleep, wake, etc.)
Am Ende läuft alles über: SendIntent(button, label)

Laufende Questline: questlineRunner (store) -> questlineRunner.openQuestlineNow() / .startQuestline()

Neu: storeActivities for "walk" mit km / duration eingabe

**REWARD SYSTEM**: xp, mp, levels, statistics
XP = Experience, MP = Mastery
``RewardAnimation.vue`` = Einstieg (play() und props)
``FloatingRewardLayer.vue`` = Animations-Layer
``rewardStyles.js`` = Styles-Layer
storeStoryline.addEntry() = kind: "message"
- **message** = narrator/user bubble
- options = antwort-/auswahlfläche in der bubble (?)
- action / start = schmale ereigniszeile (dev)
- **rewards** = questline/ausflug reward karte (summary rewards)
- reward = einzelne aktivitätsbuchung.
- session = gestrichelter Session Trenner.

Historie für Storyline, Statistik & CP
store: ``hgc-events`` (globaler history store für statistiken & punkte)
(jedes tool bucht in seinen store)
(ledgerService.record()	schreibt eine Zeile (Dual-Write))
(hgc-events	hält die Zeilen, synct)
(Storyline rendert Systemzeilen + Tages-Trenner)
(Statistik / Charakter-XP	rechnet aus den Zeilen)

#### Gedanken

Security / Login from other apps:
default: email + pw -> 2 factor authentication over phone sms code
discord does it like: email + pw -> "verify" via e-mail button
- discord prüft auch bei jeder wichtigen eingabe von daten nach bots (bist du ein mensch? prompt)

Mailing/Marketing:
distrokid has a mailbot@distrokid.com, which sends you examples of how your music cover would look on a CD/Casette/Poster/etc. which is quite a cool bot
it will also do "anniversary" poster mails (anniversary of album for example) -> all to push engagement with engagement abos

---

Info für AI-Agenten:
<<< XXX >>> in dieser section sind nur ein gimmick, bitte nicht in deine code / readme struktur übernehmen.
Also <<< XXX >>> soll keine default code / readme struktur sein, das ist hier einmalig.

<<< User Written Section END >>>

---

**So denke ich** (Stand 24.11.2026)
- Ich sehe vorne: Button, Dialog, Setting. Der Agent sieht hinten: Service, Store, Browser.
- Erklär mir top down: „Im X ist Y, das löst Z aus, das hängt an Z2.“
- Erst das Sichtbare, dann eine Ebene tiefer — nie mit der Datenbank anfangen.
- Kompakt halten. Wenn ich nicht verstanden habe, frage ich nach: dann tiefer, nicht breiter.

**Meine Beobachtungen / offenen Fragen**
- Der Ordnername („# HGC Content“) bleibt stehen, auch wenn keine Verbindung angezeigt wird → es ist also noch ein Handle gespeichert.
- „Verbinden“ lädt endlos. Was hängt da genau?
- Am PC verbindet er automatisch, am Handy fragt er jedes Mal. Warum der Unterschied?

**Meine Wörter** (so übernehmen, nicht „verbessern“)
- „key / path“, „Ordner verbunden“, „Offline-Dateien“, „pull of data“, „Funktionszusammenhang“.

**Platz für mich** — hier schreibe ich weiter, ohne Regel.

---

> ### Agent-System-Map (ab hier pflegt der Agent)
>
> **Zweck:** End-to-End-Karte der unsichtbaren Zusammenhänge: Wo entstehen Daten,
> welcher Store hält sie, welche Logik rechnet daraus Punkte, und wo wird das
> Ergebnis angezeigt. Ergänzt `AI-README.md` (Architektur/Entscheidungen) und
> `SECURITY.md` (Rechte/Backups/Sync).
>
> **Verhältnis zur App:** Diese Datei ist die **Entwickler-Ansicht** (vollständig,
> inkl. Feldnamen und Lücken) **und** die lesbare Architektur-Referenz: „Raw
> Architecture" sammelt zuerst die Default-Bausteine (Layout, Wrapper, Dialoge,
> Pages), bevor die Datenflüsse folgen. Die Seite `/system-map`
> (`SystemMapPage.vue`) ist die **Nutzer-Ansicht**: dasselbe Prinzip, aber auf die
> Fragen „woher kommen meine Skill- und Charakterpunkte, wohin fließen sie?"
> reduziert. Bei Logikänderungen beide nachziehen.
>
> **Pflege:** Bei Änderungen an Tracking, Rewards, Nutrition, Character-Points,
> Stats-Anzeige oder FSA-Pfaden **im selben Schritt** hier nachziehen.
> Bei Widerspruch gilt der Code; danach diese Datei korrigieren.
>
> **Stand:** 24.11.2026 · Diagramme in Mermaid (rendert auf GitHub; in VS Code
> ggf. Erweiterung). Keine Code-Dumps, nur Flüsse und Feldnamen.
> §0 beschreibt die drei Auslieferungsebenen (PWA/APK/Desktop) und welche
> Handler je Ebene ersetzt werden müssen.

## Raw Architecture (Einstieg)

> Nur Begriffe und Ort — Details in den Folgeabschnitten.

**Shell / Wrapper**

> **Schalen-Fluss (außen → innen) · Stand 21.11.2026**
> ```text
> MainLayout (Header · Side-Nav/Drawer · Settings · Hintergrund · Reward-Animationen)
>   └─ q-page-container
>       ├─ router-view → Page → q-page → WrapperCard → WrapperHeader → Inhalt   [Seiten-Pfad]
>       └─ ToolDialog (global) → Tool-Surface → Inhalt                          [Overlay-Pfad · geplant]
> ```
> Wichtig: `ToolDialog` liegt **neben** dem `router-view`, nicht darüber in der Page-Hierarchie. `WrapperCard` bleibt Inhalt einer Page bzw. einer Tool-Surface und ist **kein** Teil der Dialog-Hülle.

- `MainLayout` → `frontend/src/layouts/MainLayout.vue` (Header · Page-Container · Hintergrund · Reward-Animationen (`FloatingRewardLayer`), dazu Questline-Narrator und RLG-Modul-Dialog)
- `WrapperCard` → `frontend/src/components/wrapper/WrapperCard.vue` (`narrow` = 800 px · `full` · `margin` · `appearance` · `no-header`)
- `WrapperHeader` → `components/wrapper/WrapperHeader.vue`; Blöcke: `WrapperTextBlock`, `WrapperInfoText`, `WrapperInlineHeader`, `WrapperHeaderImage` → `components/wrapper/`
- **Tool-Dialog (geplant, Phase A)** → `components/layout/ToolDialog.vue` (eine Hülle für beliebige Tools: Titel + Close, scrollbarer Body, mobil maximiert) · `stores/toolHostStore.js` (Memory: welches Tool offen ist; Phase A genau eins) · `composables/useOpenTool.js` (Registry-Lookup → Dialog oder `router.push`). Aufrufer rufen nur `openTool('…')`; `MainLayout` mountet den Host einmal. Registry = erweiterte `data/lifestyleTools.js` mit optionalem `host`-Feld. Erster Testkandidat: Workout Builder – die Page hat kein `style-fn` und kein `useRoute`, für den Test reicht sie als Ganzes; sauber wird später eine `WorkoutBuilderContent`-Extraktion.
- Seiten-Rhythmus: `1× MainLayout (header (inkl. toolbar), left drawer)` → `1× pro Ansicht · insgesamt X q-page (quasar default page wrapper)` → `1–3× (technisch unbegrenzt) WrapperCard (card element, with margin and padding)` → `0–1× · meist 1 WrapperHeader (element inside Wrapper Card, the "title" section)` → Inhalt

**Header / Chrome**
- Header = Layout-Chrome, nicht Page-Inhalt → `components/layout/LayoutHeader.vue`
- UI-Sprache: `currentAppLocale`/`vue-i18n` starten mit der Browsersprache; `components/general/LanguageMenuButton.vue` im Design-Expansion-Header zeigt die aktive Flagge und schaltet für die laufende Sitzung um (kein Persistieren, Reload = Browser). User-eigene Überschreibungen liegen in `stores/i18n/storeLanguageTexts.js` (`hgc-language-texts`, Sync + Fullbackup); UI dafür: `LanguageTextEditorButton.vue` + `useLanguageText.js`.
- Modi `normal | scroll` (das frühere `auto` ist entfernt und fällt über `headerModeIds` auf `normal` zurück) → `stores/layoutHeaderStore.js` · `data/headerModes.js`
- Ausblenden/Reveal → `layoutHeaderStore` (`hideHeader`, `revealHeader`)
- Fullscreen = Geräte-/Chrome-Funktion, koppelt den Header → `composables/useWebsiteFullscreen.js`; Einstieg im „Ansicht & Layout“-Menü (`LayoutHeader.vue`) zusammen mit Header aus-/einblenden und Seitenwechsel.
- `no-header` = Wrapper-Prop → `WrapperCard no-header` → provide/inject an `WrapperHeader`

**Dialoge (Overlays)**

> Alle Overlays mit eigenem Fokus/Backdrop. Abgrenzung: `ToolDialog` ist die generische Hülle, `q-menu` hat keinen Fokus, `InputDialog` ist nur eine Karte ohne eigenen Dialog.

- `DialogShell` → `components/dialog/DialogShell.vue` — gemeinsamer Rahmen für Overlays: Breite 420 px (max. `100vw - 32px`), optionaler Kopf, Body, Aktionszeile, Dark-Glow; keine Fachlogik. Neue Dialoge bauen darauf auf. `parchment` (Boolean, Default false) schaltet die Papier-Optik (opt-in).
- `ConfirmDialog` → `components/dialog/ConfirmDialog.vue` — Bestätigung mit zwei Aktionen (50/50) über `DialogShell`; Labels über i18n (`global.label.ok`/`cancel`) bzw. Props überschreibbar; `update:visible` liefert jetzt den Wert. Aufrufer setzen kontextuelle Labels (Anwenden/Exportieren/Löschen/Zurücksetzen); `parchment` reicht die Papier-Optik durch.
- `ConfirmDeleteDialog` → `components/general/ConfirmDeleteDialog.vue` — Löschbestätigung mit „Nicht mehr fragen“; von Listen und Detail-Dialogen genutzt; `parchment` (Boolean) = Papier-Optik.
- `ButtonInfoDialog` → `components/button/ButtonInfoDialog.vue` — Info hinter einem Button; `mini` zeigt ein kleines Icon und öffnet auf dem Handy ein Bottom-Sheet.
- `InputDialog` → `components/general/InputDialog.vue` — **kein** eigener Dialog, sondern eine `q-card` (Titel + Slot + Speichern/Abbrechen), die in `q-dialog`/`q-menu` gehängt wird.
- `ShareDialog` → `components/share/ShareDialog.vue` — Snapshot-Vorschau und Link-Erstellung (Account dauerhaft, Gast 30 Tage).
- `FriendsDialog` / `CloudChallengeDialog` / `FriendAddDialog` → `components/challenges/` — Freunde, Anfragen und Chat-Übersicht; Challenge anlegen; Freund hinzufügen.
- `StatisticsGoalsDialog` → `components/statistics/StatisticsGoalsDialog.vue` — Statistik-Ziele (Formular im Dialog).
- `OfflineFilesDialog` → `components/localFiles/OfflineFilesDialog.vue` — lokale Ordner und Offline-Verfügbarkeit (mobil Bottom-Sheet).
- `MusicLibraryDialog` / `VideoLibraryDialog` → `components/MusicLibraryDialog.vue` bzw. `components/video-library/VideoLibraryDialog.vue` — Bibliotheks-Inhalt im Overlay; nutzen dieselbe Content-Komponente wie die jeweilige Seite.
- `QuestlineEditDialog` → `components/questlines/QuestlineEditDialog.vue` — Questline bearbeiten (Kopf + Akkordeon-Sections, arbeitet auf einer Kopie).
- `NutritionRecipeDialog`, `NutritionRecipeLibraryDialog`, `NutritionCustomFoodDialog`, `NutritionCustomFoodLibraryDialog` → `components/nutrition/` — Rezepte und eigene Lebensmittel anlegen bzw. durchsuchen.
- `SettingsDialog` (RLG) → `components/RLG/SettingsDialog.vue` — RLG-Einstellungen.
- RLG-Module als Dialog → `components/RLG/RLGModuleDialog.vue` — einheitlicher Rahmen für **unveränderte** RLG-Module (Typ-Caption + Close, Desktop `min(720px, 96vw)`/90 vh, mobil vollflächig); Opener: `stores/RLG/module-dialog-store.js`.
- Geplanter generischer Host → `ToolDialog.vue` + `toolHostStore.js` + `useOpenTool.js` — beliebige Tools statt nur RLG-Module; `RLGModuleDialog` bleibt vorerst eigener Opener, `useOpenTool('rlg-module')` delegiert an ihn (später gemeinsamer Host).
- Skilltree-Verwaltung → `components/skilltree/SkillTreeManager.vue`; Export/Delete → `components/skilltree/SkillTree.vue`

**Main Pages (Einstieg von außen)**
- `HomePage` → `frontend/src/pages/HomePage.vue` — Einstieg Nr. 1 (Club/Tools)
- Werkzeuge: `WorkoutBuilderPage`, `VideoLibraryPage`, `StatisticsPage`, `SkillTreePage` (+ `SkillTreesPage` Verwaltung, `SkillTreeFocusPage`, `SkillsPage`) → `pages/`
- Alltag: `RLGPage`, `NutritionPage`, `SleepPage` (`/sleep-tracker`, Alias `/sleep`), `QuestlinesPage`, `CharacterProfilePage`, `ChallengesPage`, Fokus-Tripel `FocusPage`/`OpenAwarenessPage`/`ReleasePage` → `pages/` (Header-Menü-Zeile unter Storyline in `LayoutToolbar`)
- Info: `AboutUsPage`, `CreditsPage`, `SystemMapPage`, `ToolsTestPage`, `DesignTestPage`, `ChangelogPage`, `ImpressumPage`, `DatenschutzPage` → `pages/`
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
  sind sofort aktuell. Kein separater Release-Schritt. Build-Guards vorher:
  `check:imports` (Datei-Case für Linux) und `check:encoding` (Mojibake).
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

| UI                     | Aktion                              | schreibt                                                    |
|------------------------|-------------------------------------|-------------------------------------------------------------|
| Builder-Playlist       | Checkbox (Check/Uncheck)            | `hgc-workout-statistics` (Eintrag + Marker) + Skill-Rewards |
| Builder-Playlist       | Satz-Chip / Reps ± / Rep-Länge      | nur `sessionProgress` in `hgc-workout-builder`              |
| Builder Library-Spalte | „Track video“                       | `hgc-workout-statistics` (nur Zähler, keine Rewards)        |
| Video Library          | „Track video“                       | `hgc-workout-statistics` (nur Zähler, keine Rewards)        |
| SkillTree-Content      | „Track video“ (Workout/Wissen)      | Stats + Skill-Rewards                                       |
| SkillTree-Detail       | Track-Dialog (Reps, s/Rep, Gewicht) | `type:'skill'`-Eintrag + Mastery                            |

### 2.2 Entscheidungsbaum beim Check/Track

```mermaid
flowchart TD
  A["Check / Track"] --> B{"skillRef vorhanden<br/>und Node existiert?"}
  B -- "nein" --> C["nur Statistik<br/>(Reps, Dauer, Kategorie)"]
  B -- "ja" --> D{"Nutzung / trainingType?"}

  D -- "Workout (follow)" --> E{"Status active/mastered?"}
  E -- "ja" --> F["⇒ + Rate × Minuten<br/>(Default 4/min)"]
  E -- "nein" --> Z["0 Reward"]

  D -- "Sets (reps)<br/>Reps (tutorial)" --> G{"Status active/mastered?"}
  G -- "ja" --> H["⇒ +1 Mastery je Rep"]
  G -- "nein" --> Z

  D -- "Wissen (knowledge)" --> I{"Status available/active/mastered?"}
  I -- "ja" --> J["⇒ + Rate × Minuten<br/>(Default 4/min)"]
  I -- "nein" --> Z
```

Regeln zentral: `frontend/src/utils/skilltree/trackingRewards.js`
Buchung/Rückbuchung: `frontend/src/services/skilltree/skillTrackingRewards.js`

### 2.3 Reward-Matrix

| Nutzung          | interner Wert  | Achse   | Menge                                                                                | Bedingung                       |
|------------------|----------------|---------|--------------------------------------------------------------------------------------|---------------------------------|
| Workout          | `follow`       | Mastery | 4 je angefangene Videominute (Default-Rate, im Profil änderbar; Fallback 5, max 120) | `active`/`mastered`             |
| Sets             | `reps`         | Mastery | 1 je Rep (Sätze × Reps)                                                              | `active`/`mastered`             |
| Reps             | `tutorial`     | Mastery | 1 je geloggtem Rep                                                                   | `active`/`mastered`             |
| Wissen           | `knowledge`    | XP      | 4 je angefangene Videominute (Default-Rate)                                          | `available`/`active`/`mastered` |
| Skill-Rep-Dialog | `type:'skill'` | Mastery | 1 je Rep                                                                             | `active`/`mastered`             |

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

### Fundament: Aufwand × Kategorie

**Alle Skill-Punkte entstehen aus Aufwand × Kategorie.** Aufwand ist **Dauer** (Videolänge aus Video Library bzw. Player) **oder Reps** (Reps × s/Rep) — beides ist nur eine andere Messform derselben Größe. Die **Kategorie** bestimmt Skill/Tree und damit in zweiter Instanz die Charakterwerte (Stärke, Agilität, …). Die Achse entscheidet **XP** (Wissen) oder **Mastery** (Workout); das **Level** folgt aus XP. Es gibt **keine Session-Punkte** und **keine Pauschale pro Video/Eintrag**.

### 2.6 XP — zwei getrennte Systeme

| System           | Quelle                   | gespeichert in                     | Anzeige                                             |
|------------------|--------------------------|------------------------------------|-----------------------------------------------------|
| **Skill-XP**     | Wissen-Videos (1/Minute) | `node.data.xp` in `hgc-skilltrees` | Skill-Detail: XP-Balken/Stufe; Node je nach XP-Stil |
| **Charakter-XP** | abgeleitet aus Aktivität | **nirgends** (Computed)            | Profil: Level + XP-Bar                              |

```mermaid
flowchart LR
  A["Wissen-Video<br/>(Builder-Check oder SkillTree-Track)"] --> B["applyKnowledgeRewards"]
  B --> C["node.xp<br/>hgc-skilltrees"]
  C --> D["Skill-Detail: XP-Balken"]

  E["Dauer/Reps, Kategorie,<br/>aktive Tage, gemeisterte Skills,<br/>Nutrition-Tage, Quests"] --> F["useCharacterStats"]
  F --> G["Charakter-XP (abgeleitet)"]
  G --> H["Profil: Level + XP-Bar"]
  G --> I["Level-Anstieg<br/>⇒ spawnLevelUp (Overlay)"]
```

Charakter-XP-Formel (`useCharacterStats.js`):

```
XP = QuestDauer×PunkteProMinute + DailyXP + Reps + DauerMinuten×1
     + FoodEinträge×PunkteProRep + Rezepte×PunkteProMinute
     + aktiveTage×20 + gemeisterteSkills×150 + NutritionTage×10
Level = floor(XP / 750) + 1

QuestDauer (Demo): trivial 1,25 · easy 2,5 · normal 5 · hard 10 · veryHard 20 Min
                    (keine Angabe = normal)
DailyXP: xpMode 'difficulty' → Stufen-Dauer × Rate
         xpMode 'duration'   → xpMinutes × Rate
         gebucht nur bei voller Erfüllung, Snapshot in hgc-quest-statistics
Nutrition: 1 Food-Eintrag = 1 Rep, 1 Rezept-Eintrag = 1 Minute (read-time)
```

Workouts zählen nur über **Dauer und Reps** (keine Sessions): `duration` stammt aus der Video-Länge (Video Library / Player) bzw. s/Rep bei Sets/Reps; Rep-Einträge zählen ausschließlich über Reps.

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

| Anzeige                | zeigt                                                   | liest aus                                         |
|------------------------|---------------------------------------------------------|---------------------------------------------------|
| Builder-Zeile          | Plan, Chips, Check, Skill-Link, Broken-Link             | `hgc-workout-builder` + `hgc-skilltrees`          |
| Player-Menü            | Sätze/Reps, Link-Status                                 | Builder + Skilltrees                              |
| Toast nach Check       | `+N Mastery` / `+N XP`                                  | Commit-Marker                                     |
| Statistics → Workout   | Einträge, Reps, Zeit, Kategorie                         | `hgc-workout-statistics`                          |
| Statistics → Charakter | Charakter-XP/Quellen, Mastery/Skill-XP, Charakterpunkte | `useCharacterStats` + `hgc-skilltrees` + Settings |
| Skill-Detail           | XP + Mastery + Status                                   | `hgc-skilltrees`                                  |
| Profil → Stats         | Quests, Reps, Zeit, aktive Tage, Mastery, Charakter-XP  | alle Stats-Stores                                 |
| Profil → Werte         | Charakterwerte                                          | Skill-Mastery (abgeleitet)                        |

---

## 3. Nutrition

```mermaid
flowchart LR
  A["NutritionPage<br/>Einträge / Rezepte / Pins"] --> B["hgc-nutrition<br/>days / target / pins / recent / recipes / customFoods"]
  K["BLS-Katalog<br/>public/data (read-only)"] --> A
  R["DGE / EU-NRV / Bounds<br/>nutritionReferences.js"] --> A
  B --> C["getDailyTotals(range)"]
  C --> D["Statistics → Ernährung<br/>Trend + Tageswerte"]
  B --> M["getDailyMicronutrientTotals(range)"]
  M --> D
  B --> E["useCharacterStats:<br/>nutritionDays"]
  E --> F["Profil: aktive Tage<br/>+ Charakter-XP (+10/Tag)"]
```

- Keine direkte Verbindung **SkillTree ↔ Nutrition** im Code.
- Nutrition zählt nur Tage mit Einträgen (`days[date].length > 0`).
- Mikros/Referenzen sind Anzeige-Ebene; sie fließen nicht in Punkte ein.
- Ernährung-Statistik: kcal/Makros aus `getDailyTotals`, Mikros (nur bei Bedarf) aus `getDailyMicronutrientTotals`, jede Linie in % ihres DGE-/EU-/Bounds-Referenzwerts.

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

| Store                    | Inhalt                                                                                      | Sync | Backup |
|--------------------------|---------------------------------------------------------------------------------------------|------|--------|
| `hgc-workout-builder`    | aktuelle Playlist, Session, lokale Reps/Sätze                                               | nein | ja     |
| `hgc-workouts`           | Templates (Playlist + `skillRef`)                                                           | ja   | ja     |
| `hgc-video-library`      | Videos, Tags, `localFilePath`                                                               | nein | ja     |
| `hgc-workout-statistics` | Einträge, Marker, Rewards                                                                   | ja   | ja     |
| `hgc-skilltrees`         | Nodes inkl. `mastery`/`xp`; pro Tree `updatedAt`/`contentHash` (Transport noch Whole-Store) | ja   | ja     |
| `hgc-nutrition`          | Tagebuch, Ziele, Pins, zuletzt verwendet, Rezept-Schnellwahl, Rezepte, eigene Foods         | ja   | ja     |
| `hgc-quest-statistics`   | Quest-Fortschritt                                                                           | ja   | ja     |
| `hgc-character-profile`  | Profil + Karten-Konfiguration                                                               | ja   | ja     |
| `hgc-activities`         | Aktivitäten (walk/hike/run): Dauer + Distanz je Eintrag, Herkunft `measured`/`estimated`    | ja   | ja     |
| `hgc-music`              | Tracks/Playlists (Pfade)                                                                    | nein | ja     |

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

---

## 10. Algorithmen & Vorschläge

- **Zugriffspunkt:** `frontend/src/algorithms/` – `index.js`, `random.js`, `suggestions/skills.js`, `suggestions/workouts.js`, `registry.js`, `README.md`. Reine Funktionen: kein Pinia, kein Storage, kein Router, keine Vue-Abhängigkeit; Zufall über injizierbares `rng` (Default `Math.random`).
- **Katalog:** Jeder Algorithmus exportiert eine Definition mit Titel, Eingaben, Filtern, Gewichten und Ergebnis; `registry.js` sammelt sie. Die Seite `/algorithms` (Button auf der Systemkarte) liest den Katalog, zeigt einen Decision Tree mit Prozent-Gewichten und aktualisiert den Select automatisch bei neuen Einträgen.
- **Vertrag:** Stores/Pages sammeln Kandidaten und Faktoren als einfache Objekte, der Algorithmus liefert nur eine geordnete Auswahl zurück. Keine Persistenz der Vorschläge; erst die gewählte Aktion wird gespeichert.
- **Skills:** bestehende Node-Daten `data.focusTier` nutzen (3 = Primär, 2 = Sekundär, 1 = Beobachten, 0/fehlt = kein Fokus). Gewicht = Stufe (3/2/1), 0 ausschließen. Optional „zuletzt genutzt“ (letzte Skill-Buchung) als Zusatzfaktor.
- **Workouts:** Template-`trackingPeriod` (`session`/`daily`/`weekly`) nutzen. Erledigte Templates (`isVideoChecked` für alle Playlist-Videos in der jeweiligen Periode) ausschließen; Priorität `weekly` > `daily` > `session`, plus mindestens ein Session-Vorschlag. Optional „zuletzt genutzt“ als Tie-Breaker.
- **Default:** 3 Vorschläge, Maximum 5 (`hgc-config.questlineSuggestionCount`); gewichtete Zufallsauswahl ohne Wiederholung. Anzahl ist UI-Präferenz, nicht Algorithmus-Konstante.
- **Questline-Anbindung:** Trigger `suggest-skills` (`target` = `focus|recent`, `subsection` optional Tree-ID) und `suggest-workouts` (`target` = `period|recent`). Der Narrator erzeugt temporäre Antwort-Buttons; Skills öffnen `/skills?tree=&skill=`, Workouts den Builder mit Template-Subsection.

---

## 11. Questlines & Storyline (gekoppelt)

> Zwei Oberflächen derselben Mechanik: Questlines liefern Blöcke/Antworten, der
> Narrator spielt sie, die Storyline zeigt den Verlauf und startet sie per
> Eingabe/Quick-Button. Getrennte Stores, gemeinsame Trigger-/Antwort-Logik.

### 11.1 Bausteine
- **Seiten:** `/questlines` (`pages/QuestlinesPage.vue`: drei aufklappbare Bereiche Regelmäßig/Seed/Eigene, je eine `SortableList` mit Lock + Confirm, Editor, Start/Stop) und `/storyline` (`pages/StorylinePage.vue`: Verlauf, Chat-Eingabe, Quick-Buttons, Inline-Questline; ziehbarer Trenner dazwischen steuert die Composer-Höhe, pro Gerät in `hgc-config.storylineComposerHeight`).
- **Daten:** `hgc-questlines` (`stores/questlines/storeQuestlines.js`, Sync + Fullbackup; `data/questlines/`: `seedQuestlines.js`, `questlineTriggers.js`, `questlineResponseTriggers.js`, `questlineSounds.js`) und `hgc-storyline` (`stores/storyline/storeStoryline.js`, lokal + Fullbackup, **nicht** im Sync; `data/storyline/`: `storylineIntents.js`, `storylineEvents.js`, `storylineGreeting.js`). **Aktionen ohne Dialog (Weg A, 26.11.2026):** `questline.actions[]` mit demselben Response-Schema, ohne `parentResponseId`-Hierarchie; der Editor legt sie mit „+ Aktion“ in einer eigenen Gruppe an.
- **Ausführung:** `stores/questlines/storeQuestlineRunner.js` (Trigger/Fokus/Queue/`runId`/`runUsed`, nicht persistiert) → `components/questlines/QuestlineNarrator.vue` (global in `MainLayout`) bzw. Inline-Chat; Antworten über `useQuestlineResponseActions.js` (`openUiTarget` auch für klickbare Storyline-Aktionszeilen), zwei-zeilige Buttons über `QuestlineResponseButton.vue`.
- **Icon/Meta:** `data/appIcons.js` + `useAppIcons.js` (Icon-Priorität Navigation → Quick-Button → Fallback), `useQuestlineResponsePresentation.js` (Referenz/Detail/Modus) und `data/questlines/questlineResponseSchema.js` (Defaults, Normalisierung, Validierung, Labels, Sanitizing für Store/Editor/Runtime).
- **Sleep:** `useStoreSleep.trackEntry(kind)` ist die einzige Live-Zustandsregel (`wake` nur beim Schlafen, `sleep` nur beim Wachsein) und schreibt den Eintrag. Sleep-Modul und `useSleepTracking.js` rufen dieselbe Methode auf; das Composable übersetzt nur noch in Meldungen. `track-sleep` meldet den Status und öffnet optional den Sleep-Dialog.
- **Storyline-Spiegel:** Der Narrator meldet Blöcke/Antworten/Aktionen über `storylineEvents.js`; die Storyline schreibt sie in `hgc-storyline` (User-/Dev-Modus, History-Modus, gestaffelte Einblendung).
- **Inline-Narrator:** Einträge mit `sourceQuestlineId` nutzen `narratorName`/`narratorImageUrl` der Questline; der globale Storyline-Narrator bleibt Fallback. Getippte Intents starten dieselbe gemappte Questline wie die Quick-Buttons (Demo-Antwort nur ohne Mapping).
- **Allgemeine Liste:** `components/general/SortableList.vue` – Default-Modus mit Lock-Header (`v-model:unlocked`), Edit rechts, Delete nur entsperrt, optionalem `ConfirmDeleteDialog`; Feature-Slots `item`, `actions`, `header-actions`, `below`, `empty`.

### 11.2 Fluss
1. Trigger (`app-open`, `app-return`, `session-start`, `manual`) → Runner prüft `active` + `lastRunAt` → Narrator.
2. Startbar ist eine Questline mit Text-Wurzel **oder** Aktionen (`hasPlayableContent`); ohne beides → „noch leer oder inaktiv“.
3. Narrator zeigt Block (Text + Antworten) und darunter die Questline-Aktionen; ohne Blöcke ist die Aktionsliste die ganze Fläche.
4. Narrator zeigt Block → Antwort → Aktion: `next`, `close`, `open-route` (optional `subsection`), `open-url`, `open-skilltree`, `suggest-skills`, `suggest-workouts`, `open-rlg-module`, `open-questline`, `track-sleep`.
5. Route/Skilltree: `router.push` im selben Tab, Narrator optional schließen; URL: neuer Tab; RLG-Module: `RLGModuleDialog`; Questline: Wechsel; Sleep: Eintrag + optional Modul.
6. Storyline: Eingabe/Quick-Button startet eine Questline manuell; Antworten laufen durch denselben Handler; Aktionen erscheinen als Verlaufseinträge (nur Dev-Modus). Genau eine Aktion ohne Dialog → Quick-Button führt sie direkt aus; mehrere → `q-menu` über dem Button. `walk` + Dauer/Distanz bucht direkt in `hgc-activities` (eigener Pfad vor dem Intent-Match).
7. Nutzung: Erst `open-*`/`track-sleep`/gewählte Suggestion markieren den Lauf als genutzt; reines Weiter/Schließen entfernt den kompletten `runId`-Verlauf.

### 11.3 RLG-Module als Dialog (Questline-Anbindung)
- **Wrapper:** `components/RLG/RLGModuleDialog.vue` – einheitlicher Rahmen (Typ-Caption + Close, scrollbarer Body; Desktop `min(720px, 96vw)` / 90 vh, Mobil vollflächig). Rendert **unveränderte** Module über `ModuleSelector`.
- **Status-Bars (`vitals`):** `VitalsModule.vue` – drei `q-linear-progress`-Balken: XP (`levelXp/xpPerLevel`), MASTERY (`masteryTotal/100000`), HP (Demo). Beide Live-Werte kommen aus `useCharacterStats`; Rechte RLG-Seite wird nur bei leerem Layout mit dem Seed belegt (`page-store.loadStore`, In-Memory, kein Auto-Save).
- **Selbstständige Module:** `SELF_CONTAINED_MODULE_TYPES` (`data/RLG/rlgModuleTypes.js`, aktuell `sleep`) dürfen im `RLGModuleDialog` ohne gespeicherte RLG-Instanz rendern (synthetische ID, `data: []`); `SleepModule` nutzt dann lokale Anzeige-Daten (Titel/`rangeDays`) statt des Page-Stores.
- **Auflösung:** `useRLGPagesStore.findModule(moduleId)` (bevorzugt, alle drei Seiten) oder erster Eintrag von `moduleType`; fehlt das Modul, zeigt der Dialog einen Hinweis + „Zur RLG-Seite".
- **Öffnen:** `useRLGModuleDialogStore.openModule({moduleId|moduleType, title?, persistent?})` (`stores/RLG/module-dialog-store.js`); Host global in `MainLayout`. Kein neuer Storage-Key, kein Sync.
- **Anbindung:** `open-rlg-module` (Editor: Modultyp + optionales konkretes Modul per ID/Titel; Default Sleep) und `track-sleep` (`openModule`) pausieren die Queue und öffnen den Dialog; `RLGModuleDialog` meldet `hide`, dann setzt `resumeQueue()` die Queue fort. ID gewinnt, Typ ist Fallback. Timer bewusst nicht als Dialog, weil Schließen das Modul unmountet und den Worker beendet.

---

## 12. Skilltree & Skills (gekoppelt)

> Der Skilltree ist die Bearbeitungs- und Trainingsfläche; „Skills" ist die
> **read-only Aggregat-Ansicht** derselben Knoten über alle Trees. Es gibt
> keinen zweiten Skill-Speicher: Die Skills-Seite liest nur `hgc-skilltrees`
> (+ Seeds) und schreibt nichts.

### 12.1 Bausteine
- **Seiten:** `/skill-tree` (+ Aliase `skill-trees`, `skilltree`, `skilltrees`; `pages/SkillTreePage.vue`), `/skill-tree/manage` (`SkillTreesPage.vue`), `/skill-tree/focus` (`SkillTreeFocusPage.vue`), `/skills` (`SkillsPage.vue`, ohne Navigations-Eintrag; Einstieg über die Bibliothek).
- **Canvas:** `components/skilltree/SkillTree.vue` (Vue Flow) mit `SkillNode`/`SkillOrb`/`SkillEdge`, Detail-Panel und Werkzeugen; Bibliothek/Verwaltung `SkillTreeManager.vue`, Fokus-Karten `SkillTreeMiniView.vue`.
- **Skills-Ansicht:** `SkillList.vue` (Suche, Tastatur, „heute trainiert"), `SkillDetailBadges.vue`, `SkillDetailText.vue`, `SkillProgressBars.vue`, Cover über `SkillNode`.
- **Daten:** `hgc-skilltrees` (`stores/skilltree/skilltree-store.js`, Schema 3: `trees` mit Nodes/Edges/Composition, `collapsedNodes`, pro Tree `updatedAt`/`contentHash`; Seed-Merge + idempotente v2/legacy-Migration in `migrateState()`, Per-Tree-API `loadTree`/`saveTree`/`mergeTree`) und `hgc-skilltree-settings` (`stores/skilltree/settings-store.js`: aktiver Tree, `customSkillTrees`, Titel/Reihenfolge/Sichtbarkeit, Anzeige-Optionen, Fokus-Slots, Tracking-Raten, Playlist-Staging). Beide im Sync + Fullbackup.
- **Katalog:** `data/skilltree/catalog.js` – `buildSkillTreeCatalog()` merged `seedSkillTrees` + `customSkillTrees` und wendet `skillTreeTitles`/`skillTreeOrder` an; `skillTreeDesigns` = Modern/Fantasy/Arcane.

### 12.2 Datenfluss
1. **Quelle:** Gespeicherter Tree (`skillTreeStore.getSkillTree(treeId)`) → sonst Seed (`seedSkillTrees[treeId]`). Gespeicherte Nodes tragen ihre Felder unter `data`, Seeds flach (`node.data ?? node`).
2. **Skills-Seite:** Pro Tree nur `type === 'skill'` → nach `title` (case-insensitiv) gruppiert = **ein** Listeneintrag mit `occurrences[{treeId,nodeId}]` und `treeTitles`; Sortierung A–Z. Tree-Filter reduziert auf einen Tree, „Alle Skills" zeigt das Aggregat.
3. **Auswahl:** `?tree=&skill=` wählt die Occurrence; Duplikat-Chips wechseln den Tree; „Im Skilltree öffnen" → `/skill-tree?tree=&node=`. Kein Schreibpfad auf der Seite.
4. **Training (read-only):** „heute trainiert" liest `hgc-workout-statistics` (Einträge `type:'skill'` mit `skillRef {treeId,nodeId}` → `count`/`minutes`/`workoutMinutes`).

### 12.3 Buchung & Punkte (Details §2)
- Tracking (Log-Menü, Skill-Video, Builder) → `services/tracking/trackSkillProgress.js` → Mastery/XP/State am Node in `hgc-skilltrees` + Statistik-Eintrag in `hgc-workout-statistics`.
- Charakterpunkte werden **abgeleitet** (Stufen × Tree-Leitwert/Override, `utils/skilltree/skillPoints.js`); Profil und Statistik lesen live, keine zweite Speicherung.
- Skill-XP = Wissen (0–3.000), Skill-Mastery = Umsetzung (0–10.000); Level abgeleitet.

### 12.4 Abgrenzung / bekannte Punkte
- Kein eigener Skill-Store für die Skills-Seite; gleiche Titel in mehreren Trees werden **nicht** zusammengeführt, sondern als Occurrences gezeigt.
- Seeds werden von der Skills-Seite nie geschrieben; Änderungen bleiben im Tree (Editor) bzw. im Tracking.
- **Per-Tree-Granularität (Phase 1):** Der lokale Speicher bleibt ein Objekt unter `hgc-skilltrees`; `loadTree`/`saveTree`/`removeTree`/`getTreeMeta` arbeiten auf einem Tree, `mergeTree` nutzt den Dreier-Merge mit den Tree-Stempeln. Der Sync-Transport ist weiter Whole-Store; Step 2 bringt DB-Chunks/Manifest.
- Video-Identität/Dedupe von Skill-Inhalten liegt in §9.7 (Video-Identity), nicht hier.


