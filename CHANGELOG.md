# Changelog

Die letzten 15 Commits – jeweils mit Commit-Nachricht und optionaler Kurz-Erklärung (im Frontend aufklappbar).

## Letzte 15 Commits

<!-- hgc-commit:c4db99cd6228e748140c88c8895233ea343c06d3 -->
### c4db99c · 27.12.2026
sleep module overhaul

<!-- hgc-explain:start -->
- Sleep: Präsenzrhythmus mit Schlafphasen, Drag-Tooltip, Rechtsklick-Löschen und Info-Icon.
- Wake-Statistik neu sortiert („Wach seit“, Ø Schlaf 3 Tage); Einstellungen kompakter.
<!-- hgc-explain:end -->

<!-- hgc-commit:f1c49bc40152c5c1056eca9e2dff9b7ee0defd1a -->
### f1c49bc · 27.12.2026
music page ui overhaul, skilltrees vueflow fixes

<!-- hgc-explain:start -->
- Musikseite: Cover/Video-Layout, Vollbild-Button und Player-Leiste überarbeitet.
- Audio-/Video-Tastaturkürzel vereinheitlicht; Auto-Mini-Overlay nachgeschärft.
- Skilltree: sauberere Auswahl, Kantenmenü, Toolbar und Layout-Fixes.
<!-- hgc-explain:end -->

<!-- hgc-commit:6d07551a2ca5545861b8cf42abf9bf375cb8e7eb -->
### 6d07551 · 26.12.2026
more animation tests, added concepts.md (for better agent-memorization), skilltrees layouting menu rework v0.2, video player overlay rework v0.2

<!-- hgc-explain:start -->
- Layout-Menü: Verbindungsmodus-Tabs, Verbindungstyp-Toggle und eingeklappte Sektionen.
- Animations-Tests (Feuer, Heilung, Teleport, Vignette) und Overlay-Feinschliff erweitert.
- Video-Player-Overlay mit Auto-Hide und Maus-Weckung überarbeitet.
- Konzepte in `concepts.md` als gemeinsame Agenten-Basis gebündelt.
<!-- hgc-explain:end -->

<!-- hgc-commit:e91e6f5b7d2524b9c1aa12e81cf2632c90dde4f3 -->
### e91e6f5 · 24.12.2026
more animation tests

<!-- hgc-explain:start -->
- Animations-Testseite um weitere Feuer-, Buff-, Heilungs- und Level-Up-Varianten erweitert.
- Overlay- und Vignette-Auslöser flexibler platziert; aktive Buttons zeigen ihren Zustand.
<!-- hgc-explain:end -->

<!-- hgc-commit:df4c686cdcd5b10c4b3016eabeed22703d0901b5 -->
### df4c686 · 23.12.2026
sleep module presence tracking statistic UI extension, sun & moon data // audio player queue add to playlist, jump to list options

<!-- hgc-explain:start -->
- Sleep: Präsenz-Statistik um Sonnen-/Monddaten, Sky-Leiste und Standort-Menü erweitert.
- Audio-Player: „Zu Playlist“ und „In Bibliothek öffnen“ direkt in der Wiedergabeliste.
- Tooltip-, Filter- und Playlist-Details aufgeräumt.
<!-- hgc-explain:end -->

<!-- hgc-commit:0b10491c9ce0664dd48a14ccfb2b2ae3e1b583af -->
### 0b10491 · 23.12.2026
Skilltrees 3 dots button bugfix, 2x hover on double click for all node types // components for date / time picker

<!-- hgc-explain:start -->
- Skilltree: 3-Punkte-Menü korrigiert; Doppelklick-2×-Hover gilt für alle Node-Typen.
- Neue Datei-/Zeit-Picker-Wrapper (`QDatePickerWrapper`, `QTimePickerWrapper`).
<!-- hgc-explain:end -->

<!-- hgc-commit:4f70b91f9de1aa8879942f06331982f234a4985d -->
### 4f70b91 · 22.12.2026
Skilltrees List Titelbaum in Export

<!-- hgc-explain:start -->
- Export-Dialog: Titelbaum-Ansicht ergänzt (JSON aus Titeln/Kindern, ohne Inhalte/IDs).
- Gespiegelte Baumansicht mit „Eingeblendet/Alle“ und gleicher Sortierung.
<!-- hgc-explain:end -->

<!-- hgc-commit:85550e496c45f08b16ad7dcffb34862c8ec2be17 -->
### 85550e4 · 22.12.2026
Library Rating Write Fixes & Fallbacks // Skilltrees List Layering & Seed Deletion Fix // Dailies Page v0.2

<!-- hgc-explain:start -->
- Bibliotheken: robustere Rating-Schreibpfade und Fallbacks ergänzt.
- Skilltree-Liste: visuelle Unterordnung per Drag und Seed-Löschung mit Aufräumen.
- Dailies: Heute-Module, Builder und neues Opener-Modul erweitert.
<!-- hgc-explain:end -->

<!-- hgc-commit:be707f554fceaad1222816bc9542877269732770 -->
### be707f5 · 21.12.2026
Libraries - editable ratings (MP3, WAV, FLAC, OGG; OPUS, MP4, MOV, WebM) // Add/Edit entry dialog added view/edit mode, UI refresh // audio player animations

<!-- hgc-explain:start -->
- Bibliotheken: bearbeitbare Song-/Film-Bewertungen für lokale Audio- und Videoformate.
- Add/Edit-Dialog mit Ansichts-/Bearbeitungsmodus und aufgefrischter Optik.
- Audio-Player: neue Animationen und überarbeitete Wiedergabe-Ansichten.
<!-- hgc-explain:end -->

<!-- hgc-commit:bd6995fca79653ae287f220ca013c2285fa5d65c -->
### bd6995f · 21.12.2026
Audio, Video & Sources Library Overhaul

<!-- hgc-explain:start -->
- Audio-, Video- und Sources-Bibliothek auf gemeinsame Layout-/Baum-Bausteine umgestellt.
- Filterzeile, Suche, Listenansichten und Datei-Verknüpfungen vereinheitlicht.
- Player- und Bibliotheks-Overlays besser auf schmale Bildschirme abgestimmt.
<!-- hgc-explain:end -->

<!-- hgc-commit:c883ea7181f4074d78227ab15149d99cd72febd0 -->
### c883ea7 · 16.12.2026
Audio, Video und Sources Library Wrapper Component Merge, Challenges UI Rework, etc., Changelog Rework, i18n fiextension

<!-- hgc-explain:start -->
- Großer UI-Pass: Bibliotheks-Wrapper zusammengeführt, Challenges und RLG-Module überarbeitet.
- Dailies-/Heute-Module und Buchungen erweitert; i18n-Labels breit nachgezogen.
- Changelog-Format und diverse Detailtexte bereinigt.
<!-- hgc-explain:end -->

<!-- hgc-commit:ed931037b548250e122aff5f13ffe6c450f7ec15 -->
### ed93103 · 15.12.2026
Auto Backup, Auto-Sync to Local, Settings Menu Overhaul, Sources Page Overhaul

<!-- hgc-explain:start -->
- Auto-Backup und Auto-Sync auf lokale Ordner ausgeweitet.
- Einstellungsmenü neu strukturiert; Quellen-Seite mit Suche, Kategorien und Lock überarbeitet.
- Video-Mini-Player und Player-Menüs angepasst.
<!-- hgc-explain:end -->

<!-- hgc-commit:457c3b5178b421b801e71a68f5359e036932855c -->
### 457c3b5 · 15.12.2026
File Link, video & audio & sources library overhaul, audio player overhaul

<!-- hgc-explain:start -->
- File-Link-System für Video, Audio und Quellen eingeführt (Resolver, Dialoge, Badges).
- Bibliotheken und Audio-Player auf geteilte Wrapper/Komponenten umgestellt.
- Skilltree-/RLG-Anbindungen an File Links und neue Player-Menüs vorbereitet.
<!-- hgc-explain:end -->

<!-- hgc-commit:fd582eaaeb8e820037a9c349c14ba024c677eba7 -->
### fd582ea · 14.12.2026
skilltrees overhaul v0.5

<!-- hgc-explain:start -->
- Skilltree-Overhaul v0.5: Layout-Ebenen, Hauptpfad, Fokus-Layout und Lern-Tour gefestigt.
- Player-/Bibliotheksdetails und Darstellungsoptionen weiter vereinheitlicht.
<!-- hgc-explain:end -->

<!-- hgc-commit:7b9face05c0330d1f4894210e98a5a1f74726d2c -->
### 7b9face · 12.12.2026
skilltrees overhaul v0.4

<!-- hgc-explain:start -->
- Skilltree-Overhaul v0.4: Node-Größen, Ein-/Ausklappen, Layout-Strategien und Verbindungsstile.
- Canvas-, Menü- und Performance-Feinschliff für große Trees.
<!-- hgc-explain:end -->
