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

### 04.12.2026
- **Neue Standard-Designs:** Neue Nutzer starten mit **Neon Full Body Borderless** (`design`) und **Nico Extras (Earth)** (`colorDesign`); bestehende gespeicherte Einstellungen bleiben unverändert.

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
