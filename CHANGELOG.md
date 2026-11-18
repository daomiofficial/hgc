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

**Pflege:** Pro Commit bzw. pro Änderungsstack eine kurze Zeile unter
`Unreleased` (Hinzugefügt/Geändert/Behoben/Entfernt). Reine Refactorings,
Kommentare und Formatierung gehören nicht hierher — dafür ist `git log` da.
Beim Deploy wandert `Unreleased` in einen Block mit Datum und Build-Nummer.

---

## [Unreleased]

### Hinzugefügt
- **Eigene Lebensmittel:** Nutrition erlaubt eigene Foods pro 100 g (Makros + optionale Mikros), Suche mit „Eigenes“-Badge, Bearbeiten/Archivieren; gespeichert in `hgc-nutrition` (Schema 4, Sync/Backup).
- **Hanfsamen-Seed:** `Hanfsamen` (USDA FDC 170148, pro 100 g) wird beim ersten Laden als eigenes Lebensmittel angelegt; bestehende/gleichnamige Einträge werden nicht überschrieben.
- **Workout Builder:** „Show tags“ und „Show description“ im Playlist-Settings-Menü (beide Default an) blenden Tag-Chips bzw. Beschreibungen in Playlist- und Library-Einträgen aus; Alt-Configs mit `null` werden auf `true` normalisiert.
- **Workout Builder (Zustand):** Ein-/Ausklappzustand von Templates-, Filter- und Library-Section wird pro Gerät in `hgc-config` persistiert (kein Sync). Defaults: Templates/Filter offen, Library auf Desktop offen und auf Android zu.
- **Changelog im Frontend:** `/changelog` rendert `CHANGELOG.md` (Kopie über `scripts/sync-changelog.mjs` nach `frontend/src/data/changelog.md`, per `predev`/`prebuild`). Die Build-Nummer im Settings-Fuß ist jetzt klickbar und führt dorthin.
- **Changelog-Pflicht:** `CHANGELOG.md` im Repo-Root, erzwungen durch `.githooks/pre-commit` (`git config core.hooksPath .githooks`). Notausgang: `--no-verify`.
- **Profil-Level-Up-Animation:** Steigt das Profil-Level, erscheint eine große Animation; die Zahl springt sichtbar von der alten auf die neue Stufe (auf jeder Seite).
- **Skill-Stufen-Animation beim Tracken:** Im Stufenmodus erscheint der Stufen-Aufstieg direkt am auslösenden Track-Button (Log-Menü und Skill-Video).

### Geändert
- **Kalorientracker:** Der Datumsswitch hat jetzt denselben „Heute“-Button (`my_location`) wie Statistics/Dailies; sichtbar, sobald ein anderer Tag gewählt ist.
- **Video Player:** Speed-Slider aus dem Workout Builder in das Burger-Menü des Players verschoben (eigener Speed-Button mit Slider-Menü); funktioniert in allen Player-Einsätzen.
- **Workout Builder (Klick auf Eintrag):** Playlist- und Library-Einträge laden das Video nur noch in den Player (Cue/Preload); gestartet wird ausschließlich über den Play-Button. Ein evtl. offener Play-Wunsch des vorherigen Videos wird dabei verworfen (`preloadOnly()`).
- **Workout Builder (Playlist-Zeile):** Die untere Toolbar-Zeile wird nur noch gerendert, wenn sie Inhalt hat – bei `follow` mit einem Durchlauf im View-Mode entfällt sie komplett (`hasPlaylistToolbar`). Der 3-Punkte-Button wandert in genau diesem Fall in die Kopfzeile (rechts), sonst bleibt er wie bisher unten rechts. Menü-Inhalt liegt jetzt in `components/workout/PlaylistEntryOptions.vue`.
- **Templates:** Der Delete-Button fragt jetzt per Dialog nach („<Name> wirklich löschen?“) statt sofort zu löschen.
- **Templates:** Das Session/Daily/Weekly-Badge ist im Edit-Mode ein Select-Chip (`toolbar-btn`) mit Chevron im Label, das beim Öffnen rotiert: Klick öffnet die Modi direkt am Chip (ohne den Eintrag auszuwählen); der separate `tune`-Button entfällt.
- **Workout Builder (Sets im View-Mode):** Statt der Sätze×Reps-Inputs stehen nur noch die Satz-Chips, daneben klein/grau „<Reps> Reps/Satz · <Summe> gesamt“. Die Inputs erscheinen nur im Edit-Mode.
- **Video Library (Add/Edit):** „Type“ sitzt jetzt direkt rechts neben „Duration“ in einer Zeile (`row` + zwei `col`), „Category“ folgt darunter.
- **Workout Builder (Listen):** Trainingsart als Full-Width-Select, Titel/Description mit 2-Zeilen-Clamp + „mehr“, Meta-Icons rechts, kompaktere Android-Typografie, 3-Dots kompakter, Wiederholungsfeld nur bei mehr als einem Durchlauf; Library-Chevron auf allen Größen (Desktop einklappbar, Zustand in `hgc-config` persistiert; Default Desktop offen / Android zu), Lock- und Check-all-Button primary bei aktivem Zustand; Playlist-Header mit Settings-Menü (Checkbox-Spalte) statt „Playlist display“.
- **Templates & Listen:** Templates-Section ein-/ausklappbar (eingeklappt nur Header, bei aktivem Template zusätzlich der Name); Header-Buttons (Edit/Settings) sind 36 px hoch wie der Chevron (beide nicht dense), dadurch sitzt der Titel in beiden Zuständen exakt gleich; Filter-Section über einen Chevron links, ausgeklappt in derselben Zeile wie die Filter-Inputs (eingeklappt „Filter:“ + kompakte Zusammenfassung aus Kategorie/Dauer/Local, ohne Video-Typen); einheitliches Section-Padding oben/unten, dadurch gleiche Höhe in beiden Zuständen; Session/Daily/Weekly steht immer neben der Video-Anzahl. Playlist/Library bekommen rechtes Padding nur noch bei tatsächlich sichtbarem Scrollbalken (universell, nicht mehr mobile-only).
- **Video Library Filter:** „Duration / Type“ zeigt **Alle**, wenn alle drei Typen oder keiner ausgewählt ist (statt der Typ-Liste).
- **Workout Builder (Außenabstand):** Der Listen-Bereich (Playlist + Library) hat auf Desktop 16 px Padding rundherum – deckungsgleich mit dem Section-Padding von Templates/Filter; auf Android bleibt es kompakt bei 8 px.
- **Version 0.8.0** in `frontend/package.json` (Minor = Roadmap-Meilenstein V0.8).
- **Doku-Struktur:** `TODO.md` neu aufgebaut (nur offene Todos, nach Bereich gruppiert); alles Erledigte und alle alten Brainstormings liegen unverändert in `TODO-ARCHIVE.md`. Rollen von TODO / Changelog / `/changelog` / AI-README stehen im Kopf der TODO.
- **Musikbibliothek:** Zahnrad im Header/Seitenkopf; Titel- und Interpret-Anzeige wahlweise aus Metadaten, Dateiname oder Dateiname vor/nach „-“; Interpret kann ausgeblendet werden, Dateinamen wahlweise mit/ohne Endung. Optionale dritte Zeile (Album, Genre, Jahr, Genre+Jahr, Tags, Ordner, Dateiname, Pfad). Gilt für Bibliothek, Playlist, Player und `/music`. Alt-`musicTrackLabel` wird migriert.
- **Audio-Player-Menü:** Musikbibliothek-Link jetzt oben im Playlist-q-menu; darunter Playlist-Suche und aktuelle Queue.
- **Musik-Meta-Zeile:** Ist der angezeigte Interpret identisch mit dem Titel, wird er nicht doppelt angezeigt.
- **Skilltree-Skalen:** Mastery maximal 10.000, XP maximal 3.000, Stufen entsprechend angepasst; bestehende Werte werden einmalig migriert (Stufen bleiben erhalten).
- **„Track video“ im Skill-Inhalt:** nutzt dieselbe Belohnungs- und Stufenlogik wie „Fortschritt loggen“, inklusive Animationen.

### Behoben
- **Workout Builder (Playlist-Zeile):** Video-Einträge (`follow`) mit nur einem Durchlauf und ohne Edit-Mode zeigten fälschlich „Reps: 0 +“ – der Tutorial-Zweig war ein `v-else`-Fallback. Er greift jetzt nur noch bei `tutorial`.
- **Video-Fullscreen-Scrollbalken:** `html`/`body` bekommen im Fullscreen jetzt tatsächlich `overflow: hidden` (die `:global(...)`-Selektoren waren in einem globalen Style-Block ungültig); der Fullscreen-Container füllt per `inset: 0` statt `100vw/100vh`.
- **Versionsnummer im Settings-Fuß:** Text wieder auf die vorherige Schriftgröße gebracht; der Button bleibt kompakt innerhalb der bestehenden Zeilenhöhe.
- **Build-Nummer im Settings-Fuß** bleibt rechtsbündig: Der PWA-Prüf-Button hatte per `margin-left: -8px` alle Buttons im Footer nach links gezogen, inklusive der neuen Changelog-Verlinkung.
- **Detail-Panel und Skill-Node aktualisieren nach dem Tracken live:** Balken, Stufen-Text und Badges ziehen sofort nach; die Balken bekommen einen kurzen Schub/Bounce, der Node pulsiert.
- **Einzelanimationen sind nicht mehr bei 100 gedeckelt:** Auch größere Mengen (z. B. 120) werden vollständig hochgezählt und als Einzelzahlen gespielt.

---

## [0.8.0] — Stand 17.11.2026

### 17.11.2026 · Build 105
- **Systemkarte** (`/system-map`): Nutzer-Ansicht der Punkteflüsse — woher Skill-XP und Mastery kommen, wie Charakter-XP entsteht, welche Regeln für Charakterwerte gelten. Inklusive Live-Aufschlüsselung der eigenen Werte und Level-Balken.
- **Tools-Test** (`/tools-test`): neun read-only Selbsttests (Speicher, Registry-Keys, XP-Konsistenz, Skill-Grenzen, Vollbild, Dateizugriff, Benachrichtigungen, Sync, Speichergröße).
- **Reward-Animationen**: XP, Mastery, Skill-Stufe, Profil-Level und „Gemeistert" nach WoW-Vorbild — zentral konfiguriert, mit Verlaufs-Text, Funken und Blitz bei den großen Ereignissen. Auf der Testseite als reine Vorschau (bucht nichts).
- **Profil: XP-Einstellungen**, **Musikseite** und **Skilltree-Track-Progress** überarbeitet.
- **Videoplayer-Fullscreen** blendet den App-Header jetzt explizit aus, statt sich auf die z-index-Reihenfolge zu verlassen.

### 17.11.2026 · Build 104
- **Share-Service v0.1** (Gast-Links), **Credits-Seite**, Security-Patch 1.

### 17.11.2026 · Build 103
- **Android-UI-Überarbeitung**: Workout Builder, Skilltrees und Video Library auf schmalen Screens.
- **Header-Titel** (WrapperHeader): verfügbare Breite wird gemessen statt pauschal abgezogen — zweiteilige Titel bleiben einzeilig.

### 16.11.2026 · Build 102
- **Ungelesen-Markierungen** im Chat inkl. Symbol, **Challenges-UI** überarbeitet.

### 14.11.2026 · Build 101
- **Mehrpersonen-Challenges**, **Questline-Tool v0.1**, **Skillpunkte / Skill-Stufen / Mastery-Typen**, zentraler Offline-Service.

### 13.11.2026 · Build 96–100
- **Sync-Protokoll überarbeitet** (protokollierte Läufe, Merge-Safety) und **globales Einstellungsmenü** neu strukturiert (96–97).
- **Workout-Tracking** überarbeitet (98).
- **Chat-Fenster v0.1** als Demo inkl. Korrekturen (99–100).

### 12.11.2026 · Build 95
- **Profilseite v0.1** (Live-Statistiken, Werte, Anzeigefelder), **Freunde-Seite v0.1**, erste **Challenge-Typen**.

### 10.11.2026 · Build 94
- **Musik-Player** überarbeitet: Ordnerverbindung (File System Access), erweitertes Overlay, Songliste, eigene Musikseite.
- Erste **Skilltree-Workout-Builder**-Anbindung.

---

> **Ab hier nur aus den Commit-Messages rekonstruiert** — keine funktionale
> Zusammenfassung, sondern die Kurzfassung dessen, was im Commit stand.

### 09.11.2026 · Build 93
- Skills-Section im Skilltree, Workout-Builder-Templates mit Checkbox, Video-Checkoff, Sessions mit Reset.

### 09.11.2026 · Build 92
- Skilltree i18n (DE).

### 08.11.2026 · Build 91
- Skill-Node-Expansion, Seltenheits-Detailpanel, Auto-Sync-Merge-Fix, Duplikat-Fix in der Video Library, Gewicht bei Reps, persönliche Notizen, Quests-Überarbeitung.

### 06.11.2026 · Build 90
- Mikronährstoff-Chart auf der Nutrition-Seite.

### 06.11.2026 · Build 89
- Nährstoff-Synonyme, Rezeptbibliothek, korrigierte Quellen-Kategorien, erweiterte Skilltree-Verbindungen.

### 03.11.2026 · Build 88
- EmojiPicker, externe Links im Skilltree, Header-Reveal-Rework.
