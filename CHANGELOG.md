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

### 01.12.2026
- **Sleep-Tracker:** eigene Seite `/sleep-tracker` (Alias `/sleep`), Modul-Dialog rendert auch ohne RLG-Instanz, Quick-Menü mit „Wie letztes Mal“ (Datum +1) und 30-Minuten-Shifts.
- **RLG-Status:** Status-Bars (XP, Mastery, HP) rechts, Stufe über dem XP-Balken, Neon-Farben aus `rewardStyles`.
- **Quests:** Titelfarbe = höherer Grad aus Priorität/Schwierigkeit, XP-Badge in den Rohdaten, Klick-Feedback bei X × XP.
- **Lifestyle-Menü:** Quellen (Dev) neben Statistiken, ein globaler `showDevTools`-Toggle für Header und Homepage, einzeilige Beschreibungen, Alpha-/Versions-Badge mit Changelog-Link (Hover/Klick nur auf der Version, `@click.stop` gegen das Aufklappen), Footer-Padding und Hover-Feedback.
- **Homepage:** Dev-Paare (Questlines/Storyline, Statistiken/Quellen) im Bibliotheks-Layout; der Dev-Schalter ist ein voll breiter, borderloser `q-btn` mit Icon, Label und Toggle innen (Hover/Klick 6/10 % Grau).
- **Fokus & Credits:** Questboard als Hero auf `/focus` mit Skilltree darunter; Sebastian-Dank ab V0.8 (0.8.0.120^).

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
