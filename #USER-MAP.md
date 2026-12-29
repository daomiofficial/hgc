# HGC — System Map (Entwickler-Referenz)

> **Aufbau:** **User-Sektion** — die pflege **nur ich** (Nutzer, nicht Agent). 
> Agent darf hier höchstens lesen, nicht schreiben!

## 0. User-Sektion (nur ich pflege sie)

> **Regel für Agenten:** Diesen Block **nicht** ändern, nicht umschreiben, nicht
> „aufräumen“, nicht formatieren — nur lesen. Er ist die Referenz für Ton, Logik und
> Reihenfolge; die Erklärungen **unter** der Trennlinie richten sich daran aus
> (gleiche Sprache, gleiche Reihenfolge: sichtbare Schicht zuerst, dann tiefer).
> Ableiten und zitieren ja — hier schreiben nur ich.
>
> Ich schreibe hier in meinen Worten, gern unfertig. Kein Format-Zwang.

---

## <<< User Written Section (Specifically Curated) (DON'T CHANGE, DON'T OVERWRITE. THANK YOU!) >>>

Alle Tools & Services im HGC-Code können als Module betrachtet werden.

## Quick Overview

``.vue`` **template**     = UI-Design (User Interface) (_nur Design_)  
``.vue`` **script**       = UI-Funktionen (_Erste Funktionsschicht_)  
``xxxService.js``         = modularisierte/globale Funktionen (_Zweite Funktionsschicht_)  
``xxxStore.js``           = Daten-Speicherung im Browser (_Dritte Funktionsschicht, Datenspeicher Browser_)  
(optional):  
``fileSystemService.js``  = Daten-Speicherung auf dem Gerät (_Vierte Funktionsschicht, Datenspeicher Lokal_)  
``xxxAPI.js``             = Daten-Speicherung zu/von Cloud (_Fünfte Funktionsschicht, Datenspeicher Server_)  

## Versionierung
git ``master``-branch for ``HGC``

XX.XX.XX.XX: erste drei = App-Version (Major/Minor/Patch), letzte = Commit-Nummer
z.B. ``0.8.0.143`` = Version 0.8.0 nach 143 Commits.

(Stand 2026-12-29)

## Inhalte_Jumps

[Modul_Skilltree](#Modul_Skilltree)

## Schichten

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

####### Hinweis: Für AI-Readme siehe unten.

## AI-AGENT
2 Sätze "nur antworten wenn nötig" (Kurz & Präzise halten)
2 Sätze "Erleben → Wirkung → Technik" (Laienverständlichkeit)

## FRONTEND

Design.md (globale Design Choices)
Befehl: "Design Overhaul: XXXX-Bereich"
(prüft ob globales Design angewendet wird)

### UI-WRAPPERS
Dialog
``DialogShell.vue`` -> ``ConfirmDialog.vue``
^-> (``ConfirmDeleteDialog.vue``, ``ButtonInfoDialog.vue``, ``InputDialog.vue``)
``QMenuWrapper.vue`` -> ``SkillTreeMenu.vue`` (wrapper & inhalt von skilltrees menü)
^-> ``HoldDragToolbar.vue``

Section
``GlowWrapper.vue`` (wrapper for hover glow icon sections) (rare currently)

### UI-INTERACTIBLES
(Input, Button, Select, Group)

Component-Name:                     Description:

Info-Helpers / Tooltip
``MiniInfoIcon.vue``                mini inline-info-icon with ``q-tooltip``
^-> designs: info (grau) (default), warning (gelb), error (rot)
``ButtonInfoTooltip.vue``           info-icon + hover = ``q-tooltip`` + click = opens ``q-tooltip``
``ButtonInfoDialog.vue``            info-btn + hover = ``q-tooltip`` + click = opens dialog, mobil bottom-sheet.
``QTooltipWrapper.vue``

Input-Fields
``RichTextInput.vue``               rich text editor for multiline-text
Multi-Select/Button-Groups
``BtnWrapper.vue``                  wrapper for q-btn components (MAIN BUTTON WRAPPER)
^-> ``SkillTreeToolbarButton.vue``
``BtnTabs.vue``                     wrapper for q-btn-group (multiple choice pseudo-tabs toggle buttons)
^-> uses ``BtnWrapper``
``OverlayWrapper``        

Listen/Inputs/Ausgabe:
``SortableList.vue``                wrapper für VueDraggablePlus base list component (MAIN LIST WRAPPER)
^-> ``SortableLockButton.vue``
``RichTextView.vue``                wrapper for richtext-input fields (description, note, journal, etc.)
``QSelectWrapper.vue``
``QSliderWrapper``
ColorInputFIeld, ColorSwatchPicker
DateNavigation, DatePeriodPicker

#### UI HELPERS
``keybindService.js`` -> ``registerKeybind``
^-> F1 = ``keybindHelpDialog``

``LanguageMenuButton.vue``          change global app language
``LanguageTextEditorButton.vue``    user-specific translations for individual input fields

``IconImageMenu.vue``               cover-/icon-menu (icon, emoji, img-url, img-upload);
^-> ``EmojiPickerButton.vue``       emoji-picker (uses framework: ``vue3-emoji-picker``)

``QTimePickerWrapper.vue``
``QDatePickerWrapper.vue``
``GeolocationButton``               location

#### UI DATEN-SPEFICIC
Daten-Components:
``ConnectFolderDialog.vue``
Libraries (video, audio, etc.): [Libraries](#libraries)

specific
``DetailPanelWrapper.vue`` -> ``SkillDetailPanel.vue`` (wrapper & inhalt von skilltrees detail panel)

- header, inhalt & footer section
- header & footer section padding default off, optional via prop

MAIN NAVIGATION:
(wrapper)
``MainLayout.vue`` (MAIN LAYOUT WRAPPER)
- -> ``LayoutHeader.vue``
- -> q-page-container
(pages)
``HomePage.vue``
- -> ``QuickAccessToolbar.vue`` (toolbar: music, videos, journal, sources, file link)
- ``LifestyleToolsMenu.vue``
- -> using ``lifestyleTools.js`` as source for labels/etc.

Funktion für Padding/Fitting der Page Cards:
**Viewport-Fit**
für spacing bei aktivem audio player / dialogshell, etc.

##### BACKEND

**Backend Layer 1: Local Browser-Cache**
→ _saves data (tables) to browser storage_
- store: ``LocalStorage`` & ``IndexedDB``
- **Warning: data is gone when cache is deleted!**

**Backend Layer 2: Manual Backup**
→ _saves data (file) to local storage (manual)_
- store: ``hgc-backup-*.json``
- import-saveguard: ``hgc-backup-*-preimport.json`` (saves previous dataset, before import, if import breaks)
- see *"Backup"* in settings *"Data & Sync"* section

**Backend Layer 3: Auto Backup**
→ _saves data (file) to local storage (automatic)_
- store: ``hgc-auto-backup-*.json``
- uses interval to auto-backup to chosen folder (FSA)

--- IMPLEMENTED TILL HERE ---

**Backend Layer 4: Auto Sync to Local**
→ _syncs data (file) to/from local storage (automatic in/out)_
- store: ``UNDEFINED``
- ...

**Backend Layer 5: Auto Sync between Devices**
→ _syncs data (file) to/from device storage to device storage (automatic sync via send/receive)_
- store: ``UNDEFINED``
- using a local intranet server
- ...

**Backend Layer 6: Auto Sync to Intranet**
→ _syncs data (tables) to/from local server storage (automatic in/out)_
- store: ``UNDEFINED``
- using a local intranet server
- ...

**Backend Layer 7: Auto Sync to Server**
→ _syncs data (tables) to/from global server storage (automatic in/out) (_HGC COMMUNITY HUB/SERVER_)_
- store: ``UNDEFINED``
- cross device sync
- community hub
- **Info: servers cost money, this is the issue**
- ...

###### Backend-Architecture

**Layer 1 - Base Files & File Links**
1. FSA (File System Access) folder connections:
- audio folder / files (store)
- video folder / files (store)
2. Sources (store)
3. File Link(s) (of Base Files)
4. 
**Layer 2 - Function Layer**
- workout templates
- trees (skilltrees), skills
- playlists (audio, video, etc.)
- 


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

#### Security Layer / Sicherheitsschicht
(1-3 = Sicherheitlayer)
1. Supabase Auth
   - Identifizierung -> **Userdaten** (User/Admin/etc.)
2. DB-Tabelle (admin_users, profiles.role)
   - **Userdaten** = ``user-id``/``is_admin`` (flag)
   3. DB-Policy: RLS (``auth.uid()``, ``is_admin()``)

(4. Hygieneregel & 5. UX-Hürde)
4. Kein Passtwort/Service-Key im Client/Frontend
5. Admin-PW als UI-Hürde / Hidden Access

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

### LIBRARIES
(Audio, Video, Sources, File Link)
[Frontend](#frontend)

(q-page)  
Wrapper: ``WrapperCard.vue``  
Header + Buttons: ``WrapperHeader.vue`` (toolbar 1)  
Library Toolbar: ``LibraryToolbar.vue`` (toolbar 2)  
Filter Toolbar: (toolbar 3)
- ``LibraryFilterSection.vue``
- -> ``LibraryFilterToolbar.vue``

Page Split: ``LibraryPageLayout.vue`` (Split-Gerüst, Resizer-Slot)

Tree (links):
- ``LibraryTreeWrapper.vue`` (tree toolbar) ()
- -> ``FileTreeWrapper.vue`` (tree itself)

Liste (rechts):
- ``LibraryListWrapper.vue`` (q-list, View-Klassen, Mirror, Seperatoren, #row-slot)
- -> ``LibraryRowWrapper.vue`` (q-item-basis) (lib spezifische Row-Komponent: offen)
- -> ``ThumbnailWrapper.vue`` (Thumbnail)

#### local file loading
Service:
``libraryLoadingService.js``

#### rating

Service:
``fileRatingService.js`` using ``ratingScales.js``
UI:
``MusicRatingStar.vue``

APP (HGC):
- using HGC-``rating`` in JSON (App-Daten)

LOCAL (*native* rating tags per data type):
(y = reads & writes, n = reads only)
AUDIO
- Y - MP3/WAV: ID3 ``POPM`` (0-255)
- Y - FLAC: Vorbis ``RATING`` (lesend Fallback ``FMPS_RATING`` (0-1))
- Y - M4A/M4B: ``rate``; sonst Freeform ``----:com.apple.iTunes:RATING``
- N - AAC: nur HGC-Meta, kein Datei-Tag 
- geplant: WMA ``WM/SharedUserRating`` (HGC scannt WMA noch nicht) (1-99)
AUDIO+VIDEO
- Y - OGG/OGA/OPUS: Vorbis ``RATING`` (0-5) (lesend Fallback ``FMPS_RATING``)
- Y - WebM: Matroska ``RATING`` (0–5)
VIDEO
- Y - MP4/MOV: ``rate``; sonst Freeform ``----:com.apple.iTunes:RATING`` 

OTHER
- PDF/DOCX/Video: nur HGC-Meta, kein Datei-Tag

### FILE LINK (new feature)
JSON link that can hold any file, used to link together files:
- link music: song + music video + lyrics + chords file
- link research: multiple video files + audio files + pdf
- usw.

Store: ``storeFileLinks.js`` (key: "hgc-file-links")
``fileLinkService.js`` (Resolver/Adapter)
- ``FileLinkDialog.vue`` (View/Edit File Links)
  - ``FileSearchInput.vue`` (Suche Input Feld)
  - ``AssetPicker.vue`` (Select Options: files, skills und optional inhalte)
- ``MediaFileTree.vue`` (genutzt bei Audio, Video)

UX:
``gestureService.js``
- pinch zoom / double click mini player to fullscreen

###### Modul_Skilltree

``Skilltree.vue``

**Toolbar**
Skilltree Menu & List:
``SkillTreeMenu.vue`` (QMenuWrapper for skilltrees)
^-> ``skillTreeList.vue`` (Filter Toolbar, List Wrapper)
^-> ``skillTreeManager.vue`` (actual LIST)
^-> ``SortableList.vue``

**Vue-Flow CANVAS (Trees)**
Layer 1: visible nodes
Layer 2: hidden nodes
layout-sorting is separated

**selection**:
- multi-select connection change: ``bulkEdgeBuckets`` (bucket = temp data bucket of edges)

**nodes (content items)**
``replaceNodeType({id, type})`` Umwandlung (Node zu anderem Node)
hat verschiedene Node Types untergeordnet wie z.B.:
- skillNode.vue (skill)
- skillHeaderNode.vue (header)
- skillTextNode.vue (text)
- usw.

**CONNECTION-LINES "edges"**
func: ``setEdgeType`` / ``convertSelectedEdges``

###### Modul: Musik-Bibliothek & -Player
route ``/music-library`` = Musikbibliothek
route ``/music`` = Musik-Seite mit Player & Showcase
store ``hgc-music``
  hgc-music.playlists = alle playlists
  useMusicPlayer().queue = Wiedergabeliste

_Metadaten ändern - Browser-Cache to Local File_
Layer 1: Browser-Cache "hgc-music" (Kein lokaler Backup)
Layer 2: Datei ersetzen (createWriteable, POPM/RAM) (wenn available)
Zentraler Zugriffspunkt: ``applyTrackFileMetadata()``
(- aktuell nur Desktop (Chrome, Edge, Brave, Opera), bisher nicht Android fähig (android cap))
Layer 3: (Guard) canWrite + Handle + Permision + MP3/ID3 ()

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

###### Modul: Sleep

Tagesdaten über ``suncalc``
Geodaten über ``Open-Meteo-Geocoding``

##### Animation: Buffs

store: ``hgc-buff-runtime`` (saves buffs for relaod)

1. Feuer - Mastery Points (physical) (reps/min)
- workout builder (3 Trainingstypen außer Wissen)
- video library "track video"
- skilltree video "track video"

videoplayer overlay checkbox hat 2 Funktionen:
- track minutes / sets / reps (start & in between)
- final check done (save to statistics, show pt summary!)
``WorkoutSummaryOverlay.vue``

Effekt	Name	Auslöser im echten Leben	Stufen (Beispiel)
Feuer	In Flammen	Bewegung: Workout, Radfahren, zügiger Spaziergang	1 / 10 / 30 Min
Glück	Glückssträhne	Streaks, Level-up, ein lange aufgeschobenes To-do erledigt	3 / 7 / 30 Tage
Heilung	Regeneration	Essen, Wasser trinken, Schlaf, Pause, frische Luft	eine Quelle / zwei / drei am Tag
Schaden	Erschöpfung (Debuff)	zu wenig Schlaf, stundenlang sitzen, lange ohne Pause am Bildschirm	leicht / mittel / stark

#### Gedanken

Security / Login from other apps:
default: email + pw -> 2 factor authentication over phone sms code
discord does it like: email + pw -> "verify" via e-mail button
- discord prüft auch bei jeder wichtigen eingabe von daten nach bots (bist du ein mensch? prompt)

Mailing/Marketing:
distrokid has a mailbot@distrokid.com, which sends you examples of how your music cover would look on a CD/Casette/Poster/etc. which is quite a cool bot
it will also do "anniversary" poster mails (anniversary of album for example) -> all to push engagement with engagement abos

#### AI-Leitbild

##### Antwortschema

(Header)
Kurzer Titel
Kurze Zusammenfassung

(Body)
Längere Ausführung der Planung
Listen
Erklärungen

(Footer)
Offene Fragen Section (bezieht sich auf Umsetzungs-ToDos):
- 0-7 offene Fragen (Wenn viel - gebündelt)
- 4 Schwierigkeitsstufen (🟢🟡🟠🔴 - leicht bis komplex)
  - (Entscheidungsfaktor für Planungsstrategie, Phasensplittung)
- 6 Prioritätslevel (SSS 🟥, S 🟧, A 🟨, B 🟩, C ◻️ , D ▪)
  - (Wichtigkeitsfaktor, hoch sollten sein: globale bugs, schwerwiegende Fehler, wichtige features = A, geplante Features = B)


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

