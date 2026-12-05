# Changelog

Alle nennenswerten Änderungen an HGC.

## So liest du die Versionsnummer

`MAJOR.MINOR.PATCH.BUILD` — zum Beispiel **V0.8.0.105** (unten rechts im Settings-Menü).

| Stelle | Bedeutung | Wer pflegt |
|---|---|---|
| **MAJOR** | Neubau/Bruch — bei HGC lange `0` | manuell, sehr selten |
| **MINOR** | Roadmap-Meilenstein `V0.x` (V0.8 → 8) | manuell, einmal pro Phase |
| **PATCH** | Hotfix innerhalb der Phase | manuell, nur wenn nötig |
| **BUILD** | Anzahl der Commits beim Bauen | automatisch |

Die Build-Nummer wird beim Start von `quasar dev` bzw. `quasar build` einmal
eingefroren und zählt pro Commit um 1. Ein laufender Dev-Server behält seine
Nummer, bis er neu startet.

**Pflege:** Pro Commit bzw. Datum **max. 7 Listenpunkte**, Themen gebündelt,
ein Punkt = eine Zeile (Hinzugefügt/Geändert/Behoben/Entfernt). Reine
Refactorings, Kommentare und Formatierung gehören nicht hierher — dafür ist
`git log` da. Beim Deploy wandert `Unreleased` in einen Block mit Datum und
Build-Nummer.

---

## [Unreleased]

### 05.12.2026
- **Settings-Menü neu sortiert:** 6 Sektionen mit Tree-Kopf (Name + „Tree“-Badge): Dieser Tree (Design/Color/Glow-Overrides), Global (Design, Color, Glow, Button-Stil), Darstellung (Zoom, Cover, Transparenz, Hover, Fokus), Verbindungen (Stil, Pfeile, Default-Typ, Presets), Layout (Abstände), Fortschritt (Modi, Badges, Glanz, Anzeigen, Level-Namen). Alle bisherigen Funktionen bleiben erhalten.
- **Sub-Tree als Top-Layer:** Der ausgeklappte Sub-Tree-Canvas hat jetzt einen Blur-Hintergrund (`backdrop-filter: blur(10px)`) mit sanftem Primary-Schleier, Rand und Tiefenschatten; der Hauptbaum darunter wird unscharf, die Ebenen sind klar unterscheidbar.
- **Layout nur um Sichtbares:** Sortieren/Aufräumen rechnet nur mit sichtbaren Nodes; eingeklappte/ausgeblendete bleiben an ihrer Position (hidden) und beeinflussen das Layout nicht mehr. Gilt für alle Strategien. Ausgeklappte Sub-Trees zählen ausschließlich mit ihrer Titel-Leiste (300×64), nie mit dem großen Canvas; der Frame wird am Titel oben links verschoben.
- **Layout „Anker“:** Neuer optionaler Modus, bei dem Haupt-/Eltern-Nodes dicht beieinander bleiben; Unterknoten werden darunter platziert und weichen bei Platzmangel nach rechts aus, statt die Eltern auseinanderzuziehen. Im Layout-Dialog wählbar, gespeichert als `skillLayoutPreset: 'anchored'`.
- **Chevrons nur im Edit-Modus:** Im Ansichtsmodus sind Isolation, Selbst-Einklappen und der offene Zweig-Chevron ausgeblendet; sichtbar bleibt nur ein bereits eingeklappter Zweig (zum Ausklappen). Gilt für Skill-Nodes und alle `NodeBranchControls`-Typen.
- **Phase C – Per-Tree-Aussehen überall:** Export/Import nimmt `appearance` (Design, Color Design, Glow-System) mit und validiert beim Import; `SkillTreeMiniView`/Fokus-Ansicht nutzt dieselben per-Tree-Overrides inkl. Color-/Glow-Klassen; Mini-Kanten lesen jetzt `--skill-node-color-*`/`--skill-node-edge-common` und folgen damit auch Heaven/Hell.
- **Design & Color Design pro Tree:** Unter „Design“ zwei neue Selects „Node-Design (dieser Tree)“ und „Color Design (dieser Tree)“; Default = globale Einstellung, eigene Auswahl hat Vorrang. Gespeichert in `treeAppearance[treeId]`, additiv/validiert, beim Tree-Wechsel sofort aktiv.
- **Heaven/Hell färbt alles:** Gleiche Variablen wie das Color Design, nur Farben – Nodes (Rand/Fläche/Glow), Kanten (auch Common im Light Mode) und Detail-Panel folgen. Little Light bleibt gold-weiß.
- **Sub-Trees beliebig einbinden:** Die „enthält selbst Sub-Trees“-Sperre ist entfernt – jeder Tree ist als Karte/Frame nutzbar, auch mehrfach und nach dem Entfernen erneut.
- **Verweis-Regel für Karten-Kanten:** Verbindungen zu Sub-Tree-/Referenzkarten werden beim Laden und beim Verbinden nie „Voraussetzung“; Altbestände werden auf „Verwandt“ normalisiert.
- **Verweis-Button im Detail-Panel:** Eingebettete Sub-Tree-Nodes zeigen oben rechts (statt Bearbeiten) „Im Original-Tree öffnen“ – wechselt dorthin, klappt Vorfahren auf und zentriert/selektiert den Skill.
- **Ausklappen vollständig:** „Alles ausklappen“ löst zusätzlich verschachtelte Zweig-Einklappungen unterhalb des Nodes (alle Ebenen), „Eine Ebene“ bleibt beim ersten Level.
- **Glow-Systeme Phase 2:** Heaven/Hell färbt Titel/Status/Badges mit der Stufenfarbe, Little Light warm-weiß; Icon-Glow skaliert mit der Rarity (Blur 2→14 px) und gilt für Icons wie Cover.

### 05.12.2026 – Fix
- **F11-Vollbild blendet den Header aus:** Erkennung über `outer ≈ inner` (F11 ohne Chrome, zoomfest); `revealHeader()` respektiert jetzt eine zentrale `fullscreenLock` im Store, die der Vollbild-Watcher im Modus `auto` setzt. Damit sind **alle** Reveal-Pfade (WrapperHeader, Reveal-Menü, SkillTree/Music/WPM, Settings, Questline-Aktionen, Pull-Geste, `syncFromMode`) im Vollbild blockiert. Resize beendet F11 nicht mehr fälschlich, Key-Repeat wird ignoriert.

### 04.12.2026
- **Icon-Glow in Neon-Designs:** Icon- und Emblem-Nodes erhalten denselben Farb-/Glow-Filter wie Bild-Cover (`--skill-node-icon-glow`, `drop-shadow`); Little Light nutzt gold-weiß, Rarity/Heaven-Hell die Stufenfarbe. Behebt, dass nur Nodes mit Bild leuchteten.
- **Farb-Glow pro Tree:** Neue Sektion im Toolbar-Settings-Menü (Override + Tree-Default). Systeme: Rarity, **Little Light** (gold-weiß, Intensität nach Stufe), **Heaven/Hell** (Legendary grün bis Common rot, inkl. Fläche/Rand/Glow). Fallback: Override → Tree-Default → global; gespeichert in `treeAppearance`/`defaultGlowSystem`.
- **Neue Standard-Designs:** Neue Nutzer starten mit **Neon Full Body Borderless** (`design`) und **Nico Extras (Earth)** (`colorDesign`); bestehende gespeicherte Einstellungen bleiben unverändert.

### 05.12.2026 – Musik
- **Wiedergabeliste – Default-Funktionen:** `addToQueue` (ans Ende/als Nächstes), `removeFromQueue`, `clearQueue`, `moveQueueItem` in `useMusicPlayer`. Bibliothek (lokal + Online) hat „Zur Wiedergabeliste“/„Als Nächstes“; Music-Page-Zeilen „Aus Wiedergabeliste entfernen“ und ein Leeren-Button im Playlist-Kopf.

### 03.12.2026
- **Player-Fokus:** Start aus Bibliothek, Playlist, Zeilen-Play/Pause, Play und Shuffle setzt den Fokus auf die Player-Karte (`focusPlayer` in `useMusicPlayer`), damit Space/Pfeile/M/L sofort greifen.
- **Leertaste global:** `useMediaFocus` merkt den zuletzt benutzten Player (Audio/Video, per Fokus, Klick oder Play). Space startet/stoppt danach diesen Player – auch wenn der Nutzer inzwischen daneben geklickt hat; Eingabefelder bleiben ausgenommen.
- **Leertaste über Header-Buttons:** Der globale Handler lauscht jetzt in der Capture-Phase – Quasars Header-/Menü-Buttons konsumierten das Space-Event vorher (StopPropagation), dadurch wirkte die Leertaste „verloren“.
- **Pfeiltasten global:** Beim zuletzt benutzten Player springen ←/→ 5 s (Shift 30 s) und regeln ↑/↓ die Lautstärke (±5 %) – auch ohne Fokus; VideoPlayer bekam dafür `seekRelative` und den Capture-Listener. Space bestätigt keine Menüs mehr (dafür Enter), Pfeile in offenen Menüs bleiben der Navigation.
- **Datei-Service (Phase 1):** Neuer `services/files/fileSystemService.js` bündelt FSA-Schreiben: `writeInPlace`/`writeWhole` (POPM, HGC-Tags), `renameFile` (move oder Kopie+Delete), `copyFile`, `removeFile`, `exists`, `resolveFile`, `createObjectUrl`, Permission-Check mit `readwrite`. Bestehende Helfer bleiben, Aufrufer nutzen den Service.
- **Datei-Service (Phase 2):** Alle Lesezugriffe laufen jetzt ebenfalls über den Service (`findFile`, `findDirectory`, `resolveDirectory`, `createObjectUrl`, `queryPermissionState`/`requestPermissionState`); umgestellt in `VideoPlayer`, Musik-/Video-Store und `localFileAccessStore`. Entfernt: `getFileHandleByPath`, `getDirectoryHandleByPath`, `createVideoUrl` und die vier Permission-Helfer samt toten Zeitkonstanten.
- **Datei-Service (Phase 2b):** `pickDirectory`/`pickFile` im Service (Ordner- und MP3-Picker), `ensurePermission` statt direkter `requestPermission`-Aufrufe, `readFile` für Cover-, Metadaten- und Tag-Reads, Capability-Checks über `isSupported`/`canWrite` (Musik, Video-Bibliothek, Tools-Test).
- **Sleep-Ziele:** Ziel-Button links vom Zeitraum-Select; Menü mit Aufsteh- und Schlafenszeit (leer = inaktiv, Reset je Feld). Aktive Ziele erscheinen pro Tag als dünne, weit gepunktete, sehr transparente gelb-weiße Linien im Rhythmus-Chart.
- **Sleep-Chart & Singleton:** Chart lädt immer 30 Tage; 3/7/14 Tage sind nur ein Fenster am rechten Rand, nach links scrollbar (Start rechts). Sleep-Modul ist im Page Builder auf **eine** Instanz begrenzt.

### 02.12.2026
- **Musik – Eintrag bearbeiten:** 3-Punkte-Menü (Music-Page, Musikbibliothek, Videobibliothek) mit „Eintrag bearbeiten“; Dialog zeigt Titel, lokalen Pfad (read-only), YouTube-URL/ID mit `extractYouTubeId`, Online-Pfad und Thumbnail; Speichern über `updateTrackMetadata` (Einweg, Datei bleibt unangetastet), Body scrollt, Aktionen bleiben sichtbar.
- **Mini-Player:** globales Overlay (dauerhaft gemountet), Start unten rechts, an allen Ecken 200–640 px skalierbar, immer ≥ 8 px im Viewport; Auto-Übergabe aus der Videobibliothek (Sichtbarkeit/Route) mit Positionsübernahme.
- **Musik/Video-Kopplung:** Online-Track startet im Mini-Player statt auf `/music` umzuleiten; beim Wechsel auf die Music-Page übernimmt die Stage (Musik-Tracks), X am Mini übergibt Position an die Stage.
- **Player-Tastatur:** Space, ←/→ (5 s, Shift 30 s), Strg+←/→ (Titel), ↑/↓ (Lautstärke), M, L, Strg+↑ (Music-Page) – nur bei fokussierter Player-Karte.
- **Cover:** Größe A/B/C jetzt im Format-Menü auf dem Cover; Cover/Video-Toggle ohne Rahmen, aktiver Tab in Primary.
- **Wiedergabeliste:** fester Kopf, scrollende Queue, aktiver Titel oben, Titelzeile klickbar (öffnet `/music`), Trenner default 30 %, Suchfeld randlos mit Innenabstand.
- **Musikbibliothek:** „Bewertung“ und Sterne in einer Zeile; Videobibliothek-Zeilen mit 3-Punkte-Menü (Bearbeiten oben).

### 01.12.2026
- **Sleep-Tracker:** eigene Seite `/sleep-tracker` (Alias `/sleep`), Modul-Dialog rendert auch ohne RLG-Instanz, Quick-Menü mit „Wie letztes Mal“ (Datum +1) und 30-Minuten-Shifts.
- **RLG-Status:** Status-Bars (XP, Mastery, HP) rechts, Stufe über dem XP-Balken, Neon-Farben aus `rewardStyles`.
- **Quests:** Titelfarbe = höherer Grad aus Priorität/Schwierigkeit, XP-Badge in den Rohdaten, Klick-Feedback bei X × XP.
- **Lifestyle-Menü:** Quellen (Dev) neben Statistiken, ein globaler `showDevTools`-Toggle für Header und Homepage, einzeilige Beschreibungen, Alpha-/Versions-Badge mit Changelog-Link (Hover/Klick nur auf der Version, `@click.stop` gegen das Aufklappen), Footer-Padding, Hover-Feedback und 420-px-Menübreite. Unter 600 px Breite öffnet derselbe Button die Liste als Dialog (`LifestyleToolsMenu.vue` als gemeinsame Quelle).
- **Homepage:** Dev-Paare (Questlines/Storyline, Statistiken/Quellen) im Bibliotheks-Layout; der Dev-Schalter ist ein voll breiter, komplett rahmenloser `q-btn` (Border/Outline/Schatten hart aus) mit Icon, Label und Toggle innen (Hover/Klick 17/24 % Grau, volle Fläche). Die separate „Dev-Tools“-Section entfällt.
- **Fokus & Credits:** Questboard als Hero auf `/focus` mit Skilltree darunter; Sebastian-
- **Skilltree-Layout:** Sub-Trees/Referenzkarten rechnen nur noch mit eingeklappter Größe (300×64); ausgeklappte Embedded-Sub-Trees werden beim Sortieren geschlossen, virtuelle Inner-Nodes bleiben außen vor. Kein Springen ans andere Baumende mehr.
- **Skilltree Export/Import mit Sub-Trees:** Neue Checkbox „Mit Sub-Trees & Referenzkarten exportieren“ (Default aus) schreibt die Composition samt Titeln in die Datei. Import übernimmt die Referenzen; fehlt der verlinkte Tree, bleibt die Karte mit Titel („Sub-Tree fehlt“) und der Öffnen-Button meldet den fehlenden Tree. Ohne Häkchen bleiben Karten/Frames wie bisher draußen. **Format v3:** saubere Node-Daten (keine Vue-Flow-Runtime-Felder), Fokus-Stufen-Option wirkt jetzt, Einklapp-Zustand wird mit exportiert/remappt importiert, neue Typen (Text/Inhalt/Link/Klasse/Header) mit vollständigen Defaults und Feldern (Video/Musik, Größe, `multiline`).
- **Einklapp-Chevron ohne Umweg:** Hat ein offener Node keine willentlich zugeklappten Kinder, klappt ein Klick auf den unteren Chevron sofort ein, statt das Ein-Optionen-Menü zu öffnen (Doppelklick-Zweitschlag <300 ms wird ignoriert). Gilt für alle Node-Typen.
- **Skilltree-Darstellung:** Fokus-Stufen als opt-in (Aus/Standard, Fokus-Stufen, Fokus + Default) – Default bleibt die bisherige Abdunklung; Strg-Mehrfachauswahl im View und Orb-Batch, Color-Designs (Nico Air/Earth, Pastel, Inferno, Heatmap) inkl. Kantenfarben.Dank ab V0.8 (0.8.0.120^).

### 21.–30.11.2026
- **Storyline/Narrator:** Keeper, Chat-Befehle mit Autocomplete, Tag-Trenner, Peek-Leiste, Android-Höhe, Session-Verlauf, Journal-Sync.
- **Questlines:** Editor mit Hierarchie und Aktionen, Trigger, Semi-Automatik, Hilfe- und Seed-Questlines.
- **Musik & Audio:** Bibliothek (Suche, Tags, POPM, Online-Import), Player-Toolbar, Mini-Player, Wiedergabeliste, Cover/Video-Umschalter.
- **Skilltree:** Mastery-/XP-Skalen, Node-Typen (Text, Inhalt, Link, Klasse), Layouts und Zoom, Einklapp-Chevrons, Neon- und Color-Designs, Import/Export.
- **RLG:** Quests/Dailies mit Klassifikation, Sleep-Tracker mit Chart, Statistik-Tabs, Seeds.
- **Nutrition, Workout, Challenges:** Suche/Portionen, Rezepte, XP und Impact, Templates, Coop-Fortschritt, Aktivitäten.
- **Plattform:** E2EE-Sync, Vollbackup, i18n, Design-System, System-Map und Tools-Test.

### Roadmap (Stand 01.12.2026)
- **Erledigt:** Verbindungen lösen (Phase 1), Einklapp-Chevrons für alle Node-Typen, Eine-Ebene-Ausklappen, Neon-Designs.
- **Offen:** Hervorhebung 2.0 und eigene Main-Streams (Phase 2–3).
- **Offen:** Sortier-/Layout-Werkzeuge und getrennte Info-Nodes (Phase 4–5).
- **Offen:** Verlauf/Undo ≥30 Schritte (Phase 6) und Titel in eine Node-Ecke einklappen (Phase 7).

---

## [0.8.0] — Stand 17.11.2026

### 17.11.2026 · Build 105
- **Systemkarte** (`/system-map`): Punkteflüsse, Skill-XP/Mastery, Charakter-XP, Live-Werte und Level-Balken.
- **Tools-Test** (`/tools-test`): neun read-only Selbsttests (Speicher, Keys, XP, Grenzen, Vollbild, Dateien, Sync, Größe).
- **Reward-Animationen** für XP, Mastery, Stufe, Level-Up und „Gemeistert“ inkl. Testbühne.
- Profil-XP-Einstellungen, Musikseite und Skilltree-Track-Progress überarbeitet.
- Videoplayer-Fullscreen blendet den App-Header aus.

### 17.11.2026 · Build 104
- **Share-Service v0.1** (Gast-Links), **Credits-Seite**, Security-Patch 1.

### 17.11.2026 · Build 103
- **Android-UI:** Workout Builder, Skilltrees und Video Library auf schmalen Screens.
- **Header-Titel:** Breite wird gemessen statt pauschal abgezogen.

### 16.11.2026 · Build 102
- Ungelesen-Markierungen im Chat, Challenges-UI überarbeitet.

### 14.11.2026 · Build 101
- Mehrpersonen-Challenges, Questline-Tool v0.1, Skillpunkte/-stufen, zentraler Offline-Service.

### 13.11.2026 · Build 96–100
- Sync-Protokoll und Einstellungsmenü neu strukturiert (96–97).
- Workout-Tracking überarbeitet (98).
- Chat-Fenster v0.1 als Demo (99–100).

### 12.11.2026 · Build 95
- Profilseite v0.1, Freunde-Seite v0.1, erste Challenge-Typen.

### 10.11.2026 · Build 94
- Musik-Player: Ordnerverbindung, Overlay, Songliste, eigene Musikseite.
- Erste Skilltree-Workout-Builder-Anbindung.

---

> **Ab hier nur aus den Commit-Messages rekonstruiert** — Kurzfassung des Commit-Inhalts.

### 09.11.2026 · Build 93
- Skills-Section, Workout-Templates mit Checkbox, Video-Checkoff, Sessions mit Reset.

### 09.11.2026 · Build 92
- Skilltree i18n (DE).

### 08.11.2026 · Build 91
- Skill-Node-Expansion, Seltenheits-Detailpanel, Auto-Sync-Merge-Fix, Video-Library-Duplikate, Gewicht bei Reps, Notizen, Quests-Überarbeitung.

### 06.11.2026 · Build 90
- Mikronährstoff-Chart auf der Nutrition-Seite.

### 06.11.2026 · Build 89
- Nährstoff-Synonyme, Rezeptbibliothek, Quellen-Kategorien, Skilltree-Verbindungen.

### 03.11.2026 · Build 88
- EmojiPicker, externe Links im Skilltree, Header-Reveal-Rework.
