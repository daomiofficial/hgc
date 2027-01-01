# HGC — Concepts (Konzept-Werkstatt)

> **Default-Basisdatei für alle Konzipierungen.** Hier werden Ideen, Konzepte,
> Entscheidungsoptionen und offene Fragen gesammelt, geschärft und erweitert,
> **bevor** etwas umgesetzt wird. `TODO.md` hält die dazugehörigen Arbeits-Todos;
> `AI-README.md` beschreibt den umgesetzten Architekturstand; `CHANGELOG.md`
> dokumentiert ausgeliefert Nutzer-/API-Änderungen.

**Regeln**

- Erst konzipieren, abstimmen, dann umsetzen („go“ des Nutzers abwarten).
- Kein Code-Umbau allein auf Basis eines Entwurfs; Code bleibt Wahrheit für
  bereits Gebautes, bis der Nutzer etwas anderes entscheidet.
- Jedes Konzept hat Status, Datum, kurze Idee, UI/Erlebnis, Datenfluss/Technik,
  Guards/Risiken, offene Fragen und Todo-Verweis.
- Bestehende Konzepte zuerst hier nachschlagen und fortschreiben, statt neu
  anzulegen. Erledigte Konzepte bleiben als Historie knapp stehen.
- Keine vertraulichen Schlüssel, Tokens oder personenbezogenen Rohdaten hier
  ablegen. `SECURITY.md` bei Auth/Sync/Upload/KI-Themen mitdenken.

## Status & Index

Legende: 💡 Idee · 📝 Konzept · 🤝 abgestimmt · 🚧 in Umsetzung · ✅ umgesetzt · 📦 geparkt

| ID | Prio | Konzept | Status | Stand | Todo |
|---|---|---|---|---|---|
| C-30 | **P2 - bald (B)** | Volume-Controls-Karte: schlanke Inputs-/Outputs-Liste neben Audio-/Video-Player | 📝 Konzept (nicht umgesetzt) | 01.01.2027 | `TODO.md` Volume-Controls |
| C-29 | **P2 - bald (B)** | Surfer-Effekt-Keybinds & Reverb (R = Reverb-Modus an/aus, Band-Reverb, default aus); V2: Reverb-Boost full-band per Jump, kein Keybind-Override | ? V1 umgesetzt, V2 konzipiert | 01.01.2027 | `TODO.md` Surfer-Reverb |
| C-28 | **P2 - bald (B)** | Live-Mode YouTube-Capture: Surfer/EQ-Filter auf Tab-Audio | ✅ umgesetzt (Popup-Ausgabe + suppressLocalAudioPlayback) | 01.01.2027 | `TODO.md` Live-Mode YouTube-Capture |
| C-27 | **P2 – bald (B)** | Wave Surfer: Audio-Spektrum per Keybinds/Movesets spielerisch „surfen“ (Game-Idee) | 📝 festgehalten | 01.01.2027 | `TODO.md` Wave Surfer Visualizer |
| C-26 | unbewertet | Audio-Timeline Fine-Tune (Hover-Overlay ± Buttons, DJ-Nudge) | ✅ umgesetzt | 31.12.2026 | `TODO.md` Timeline Fine-Tune |
| C-25 | unbewertet | Media-Timestamps: wichtige Zeitmarken pro Video-/Audio-Datei speichern | 📝 ausgearbeitet | 31.12.2026 | `TODO.md` Media-Timestamps |
| C-24 | unbewertet | Layerbarer AudioPlayer (mehrere Instanzen, Stack, Breathing Tool) | 📝 Konzept | 31.12.2026 | `TODO.md` Audio-Layer |
| C-23 | unbewertet | j_SUS – YouTube-Kanal für Yoga & Wohlbefinden (Kanalname/Brand) | 📝 festgehalten | 31.12.2026 | Kanalkonzept offen |
| C-22 | unbewertet | Bounce & Slide – Flussfahrt: rückwärts auf dem Rücken den welligen Fluss hinunter | 📝 ausgearbeitet | 31.12.2026 | `TODO.md` Ideen |
| C-21 | **P0/P1 – Prio A** | App-Papierkorb für FSA-Ordner (verschieben, wiederherstellen, Retention) | 📝 ausgearbeitet | 30.12.2026 | `TODO.md` App-Papierkorb |
| C-20 | **P1 – jetzt** | Nutrition-Datenloading: Katalog-Shards, gestaffeltes Laden, Suche/Mikros lazy | ✅ Phase 1+2 umgesetzt | 30.12.2026 | `TODO.md` Nutrition |
| C-19 | P3 – später | Storyline „Real Life HUD“: zweite Ansicht mit Aktions-/Navigationsleisten + Keybinds | 📝 ausgearbeitet | 29.12.2026 | `TODO.md` Storyline Real Life HUD |
| C-18 | **P1 – jetzt** | Nutrition-Gamification: 1) Kalorien-XP, 2) Heilungs-Buff/Animation | 🚧 N1+N2 umgesetzt, Polish offen | 29.12.2026 | `TODO.md` Nutrition-Gamification |
| C-14 | **P1 – jetzt** | QTooltipWrapper: moderner, theme-aware Tooltip nach Vorbild QMenuWrapper | ✅ umgesetzt (HUD-Test) | 28.12.2026 | `TODO.md` UI (Migration) |
| C-17 | P2 – bald | Wiederverwendbare Klick-Hold-/Hover-Toolbar + Skilltree-Ausklappen | 📝 ausgearbeitet | 29.12.2026 | `TODO.md` Klick-Hold-Toolbar |
| C-13 | **P1 – jetzt** | Buff-Fenster (HUD) auf `/buffs` + globaler Layer (Vorstufe Phase B) | ✅ umgesetzt | 28.12.2026 | `TODO.md` Game Loop |
| C-11 | **P1 – jetzt** | Video-Mini-Player: frei verschiebbar + 8-fach skalierbar (4 Ecken + 4 Seiten) | 📝 ausgearbeitet | 26.12.2026 | `TODO.md` VideoPlayer |
| C-12 | **P1 – jetzt** | Game Loop 1.0: Tagesloop & Tool-Verbindungen (Dailies/Storyline/Builder/Buffs) | 🚧 Phase 1 umgesetzt | 27.12.2026 | `TODO.md` Game Loop |
| C-11 | P2 – bald | Skilltree `+`-Menü per Tastatur & globaler `?`-Page-Info-Dialog | 📝 Konzept | 27.12.2026 | nach Abnahme |
| C-10 | P2 – bald | Rich-Text-Editor: Schriftgrößen, Clear Formatting & fehlende Toolbar-Settings | 🚧 teils umgesetzt | 25.12.2026 | `TODO.md` Rich-Text Toolbar & Formatierung |
| C-09 | **P1 – jetzt** | Skilltree-Layout: Strategien zusammenführen (Phase B) | Konzept (Entwurf) | 25.12.2026 | `AI-README.md` §9.3, Todo nach Abstimmung |
| C-07 | **P1 - jetzt** | Skillnode-Titel: Zeilenbegrenzung & Mehrzeiligkeit | ✅ umgesetzt | 25.12.2026 | `TODO.md` Titel-Zeilen & Multi-Bilder |
| C-05 | P2 – bald | Audio-Queue & Playlist-Aktionen | 📝 ausgearbeitet | 24.12.2026 | `TODO.md` Audio-Queue |
| C-01 | P2 – bald | Reflexionen & Nutzungsbindung (Heute geschafft, Streaks, Storyline) | 📝 ausgearbeitet | 24.12.2026 | `TODO.md` Reflexionen |
| C-02 | P2 – bald | Tagesziele & Dailies-/Heute-Erweiterung | 📝 ausgearbeitet | 24.12.2026 | `TODO.md` Tagesziele |
| C-08 | P3 – später | Skillnode: Bis zu 50 Bilder pro Node (Multi-Bild) | 📝 ausgearbeitet | 25.12.2026 | `TODO.md` Titel-Zeilen & Multi-Bilder |
| C-03 | P3 – später | Bilder-Upload & KI-Vorschläge (Essen, Workout) | 📝 ausgearbeitet | 24.12.2026 | `TODO.md` Bilder/KI |
| C-04 | P3 – später | App-Zugriff, Voice & zentraler KI-Button | 📝 ausgearbeitet | 24.12.2026 | `TODO.md` App-Zugriff/Voice |
| C-06 | Parken | Weitere bestehende Konzepte (Verweise) | 📝 Sammlung | 24.12.2026 | `TODO.md` / `AI-README.md` |

---

## C-09 – Skilltree-Layout: Strategien zusammenführen

**Status:** Konzept (Entwurf), 25.12.2026. Phase A umgesetzt (Verbindungsmodus und
„Neue Verbindungen“ im ✨-Layout-Menü, Kreis/Raster entfernt). Phase B ist dieses
Konzept und wird erst nach „go“ umgesetzt. Verweis: `AI-README.md` §9.3.

**Ziel:** Wenige, klare Strategien mit festen Hauptoptionen: **Hierarchie** (Default)
und **Universum**. Nebenwirkungen werden als Schalter innerhalb einer Strategie
gelöst, nicht als eigene Strategie.

**Ausgangslage:** Der Verbindungsmodus („Oben → unten“, „4 Richtungen“, „360°“)
steuert Handles und Form, die Strategie ordnet die Nodes an. Heute gibt es acht
Strategien mit Überschneidungen (Baum/Anker, Hierarchie/Kompakt, Fokus/Universum-Fokus).

### Punkt 1 – Default „Hierarchie“ und Benennung

- **Ist:** Default ist `tree` („Baum / Zweige“). „Klassisch (oben/unten)“ ist der
  Verbindungsmodus, nicht die Strategie. Hierarchie ordnet die Nodes oben/unten
  nach Ebenen der Voraussetzungen.
- **UI/Erlebnis:** Strategie-Liste mit Hierarchie oben, danach Baum, Fokus, Universum.
  Die Caption erklärt die Ebenen („Jede Voraussetzung liegt eine Ebene tiefer“).
- **Technik:** `DEFAULT_LAYOUT_STRATEGY` (`data/skilltree/layoutStrategies.js`) und der
  Store-Default in `settings-store.js` auf `hierarchy`. Der gespeicherte Wert in
  `skillLayoutPreset` bleibt unangetastet.
- **Guards/Risiken:** Keine stille Umstellung bestehender Layouts. Der Default wirkt
  nur bei neuen Installationen bzw. Reset. Hierarchie wird breiter; die Caption warnt.
- **Offen:** (a) Bestehende Nutzer auf Hierarchie umstellen oder nur neuer Default?
  Vorschlag: nur Default. (b) Label „Hierarchie“ behalten oder „Ebenen“?

### Punkt 2 – Baum + Anker → „Baum“ mit Schalter „Eltern dicht“

- **Ist:** `tree` (Familienblöcke, Eltern mittig über den Kindern, Geschwisterabstand
  1,8× `nodesep`). `anchored` (Eltern bleiben dicht, Kinder darunter, weichen nach
  rechts aus). Beide Funktionen existieren bereits (`buildTreeTargets`,
  `buildAnchoredTargets`).
- **UI/Erlebnis:** Eine Strategie „Baum“. Darunter der Schalter „Eltern dicht“
  (aus = Familienblöcke, an = Anker). Der Schalter erscheint nur bei Strategie Baum.
- **Technik:** Neuer Settings-Key `treeAnchorParents` (bool, Default aus) im
  Settings-Store, normalisiert. Der Layout-Lauf wählt je nach Schalter die Funktion.
  Gespeichertes `anchored` wird bei der Normalisierung auf `tree` + Schalter an
  abgebildet, ohne Storage-Key-Änderung.
- **Guards/Risiken:** Beide Varianten liefern unterschiedliche Positionen. Die
  Hauptpfad-Option wirkt in beiden. Schalter-Wechsel braucht eine Vorschau im Menü
  (Auswahl wird erst mit „Layout anwenden“ sichtbar).
- **Offen:** Reicht ein Familienblock mit kleinerem Geschwisterabstand, oder soll
  „Eltern dicht“ als eigener Schalter bleiben?

### Punkt 3 – Toggle „Verbindungstyp priorisieren / ignorieren“ (umgesetzt 25.12.2026)

- **Ist:** `layoutEdgePriority` stufte Kantentypen überall im Layout ab
  (Voraussetzung 4 > Empfohlen 3 > Möglichkeit 2 > Verwandt 1) in Baum/Anker-Parent,
  Hierarchie-Reihenfolge, Kompakt-Auswahl, Universum-Parent und Hauptpfad-Kette.
- **Entscheidung (25.12.2026):** Statt nur für Hierarchie gilt ein **globaler Toggle
  über „Verbindungsmodus“ im ✨-Layout-Menü**, kurzes Label, kein Erklärtext:
  an = „Verbindungstyp priorisieren“ (Default), aus = „Verbindungstyp ignorieren“.
  An = Typstärke zählt; aus = alle Verbindungen gleich stark (je Ziel gewinnt die
  zuerst angelegte Kante).
- **Technik (umgesetzt):** Settings-Key `layoutEdgeStrength` (bool, Default true) in
  `hgc-skilltree-settings`. `layoutEdgePriority` gibt bei aus für alle bekannten Typen
  1 zurück; `rawLayoutEdgePriority` bleibt für Collapse-Parent. Kompakt wählt bei aus
  die erste eingehende Kante je Ziel (sonst wären alle gleichwertig).
- **Guards/Risiken:** Gespeicherte Bestände ohne Key erhalten Default an (bisheriges
  Verhalten). Toggle wirkt erst beim nächsten Layout-Lauf (wie Abstand/Hauptpfad).
- **Offen:** Kompakt als eigene Strategie streichen? (siehe Reduktionspunkt unten)
  Schalter pro Tree statt global, sobald Strategie pro Tree kommt.

### Punkt 4 – Fokus + Universum-Fokus → eine Strategie „Fokus“

- **Ist:** `focus` (gewählter Skill als Anker, Rest reihenweise darunter) und
  `universe-focus` (nur im 360°-Modus; gewählter Skill mittig, Rest auf Ringen) sind
  zwei getrennte Strategien; beide brauchen einen ausgewählten Skill.
- **UI/Erlebnis:** Eine Strategie **„Fokus“**, die je Verbindungsmodus ihr Ergebnis
  zeigt: Oben/unten → Reihen unter dem Skill; 360° → Ringe um den Skill. Caption nennt
  den aktiven Modus.
- **Technik:** Registry-Eintrag `focus` bleibt; `universe-focus` entfällt als Wert.
  `layoutNodes` wählt bei `focus` im Universum-Modus den Ring-Pfad
  (`layoutUniverseNodes('universe-focus')`), sonst `buildFocusTargets`.
  Gespeichertes `universe-focus` wird auf `focus` gemappt.
- **Guards/Risiken:** Ohne Auswahl bleibt der Fokus-Dialog blockiert (wie heute).
  Altbestände mit `universe-focus` werden verlustfrei auf `focus` abgebildet.
- **Offen:** Soll der Fokus im 360°-Modus weiterhin den Rest gleichmäßig auf Ringe
  legen oder nach Voraussetzungen gruppieren? Vorschlag: wie heute Ringe.

### Punkt 5 – Universum: Path of Exile → „Universum“

- **Ist:** `universe-radial` legt den Baum radial um ein Zentrum; Zentrum ist der
  gewählte Skill, sonst der Node mit den meisten Verbindungen (bevorzugt ohne
  eingehende Kante); Abstände feste Ringe nach Tiefe.
- **UI/Erlebnis:** Eigene Strategie **„Universum“**; sichtbar nur im Modus 360°.
  Zentrum = **erster Skill** (Entscheidung 23.12.2026). Zentrum mittig im Viewport.
- **Technik:** Wert `universe-radial` bleibt (Storage-Kompatibilität), Label „Universum“,
  Caption Path-of-Exile-Stil. Root-Auswahl wird auf den ersten Skill in Baum-Reihenfolge
  (Wurzel ohne eingehende Kante, sonst erster Skill) festgelegt statt degree-basiert.
- **Guards/Risiken:** Bei mehreren Wurzeln entscheidet die feste Reihenfolge; äußere
  Ringe können bei sehr vielen Nodes überlappen (Abstand folgt noch Punkt 7).
- **Offen:** Was ist „erster Skill“: erster Skill-Node der Node-Liste, Wurzel ohne
  Voraussetzung oder zuletzt gewählter Skill? Vorschlag: erste Wurzel, sonst erster
  Skill.

### Punkt 6 – Prerequisite-Mitte (Spine) ablösen

- **Ist:** `spine` nutzt Dagre, sucht die längste Prerequisite-Kette (bzw. Hauptpfad)
  und zentriert deren Zeilen; eigene Strategie mit Fehlermeldung ohne Kette.
- **UI/Erlebnis:** Vorschlag: als **Option im Hauptpfad-Feld** statt eigener Strategie –
  „Mitte (Kette zentrieren)“ / „Zuerst“ / „Aus“. Die Strategie-Liste schrumpft.
- **Technik:** `spine`-Wert aus der Registry entfernen; gespeicherte Werte werden auf
  `hierarchy` mit Hauptpfad-Option gemappt. `centerPrerequisiteSpine` bleibt als
  Funktion erhalten.
- **Guards/Risiken:** Bestehende Spine-Layouts ändern sich beim nächsten Layout-Lauf.
- **Offen:** Option bei Hierarchie/Hauptpfad behalten oder Spine ersatzlos streichen?
  Vorschlag: als Hauptpfad-Option behalten.

### Punkt 7 – Abstand: 5 → 3 Stufen mit einheitlicher Wirkung

- **Ist:** `layoutSpacing` hat 5 Werte (`max/dense/narrow/wide/xwide`); Dagre/Tree/Anker
  nutzen `nodesep`/`ranksep`, Universum nur `nodesep` und feste Ringabstände.
- **UI/Erlebnis:** Drei Stufen **Eng / Normal / Weit** (z. B. 60/100/160 × Faktoren)
  mit derselben Wirkung in allen Strategien – auch Universum-Ringabstände.
- **Technik:** Bestehende gespeicherte Werte werden beim Laden gemappt
  (`max/dense` → eng, `narrow` → normal, `wide/xwide` → weit); danach 3 Optionen.
  `layoutUniverseNodes` liest `ranksep`/`nodesep` statt fester `Math.max(…, 70)`.
- **Guards/Risiken:** Nutzer mit „Max“-Preset sehen ggf. etwas mehr Abstand;
  kompatibel über Mapping.
- **Offen:** Stufenwerte exakt festlegen oder aus vorhandenen Presets ableiten?
  Vorschlag: aus `dense/narrow/wide` ableiten.

### Punkt 8 – Auto-Layout prüfen

- **Ist:** `layoutAuto` (`off|auto`) startet ein Layout nach dem Ausklappen und nach
  neuer Verbindung (400 ms entprellt), nur im Edit-Modus. Parallel gibt es Layout-Ebenen
  (Default/Manuell/eigene).
- **UI/Erlebnis:** Vorschlag: `layoutAuto` streichen, weil Layout-Ebenen das
  Speichern/Anwenden abdecken und der Schalter sonst unvermittelt Nodes verschiebt.
- **Technik:** Feld + Watcher + Optionen entfernen; bestehende gespeicherte `auto`-Werte
  werden ignoriert (Default `off`).
- **Guards/Risiken:** Nutzer, die Auto-Layout aktiv nutzen, verlieren es.
- **Offen:** Streichen oder behalten? Vorschlag: behalten bis Rückmeldung, erstmal
  nicht anfassen.

### Punkt 9 – Verbindungsmodus und Node-Form

- **Ist:** Verbindungsmodus ist seit Phase A im ✨-Layout-Menü (nur Edit-Modus).
  360° schaltet `nodeShape` automatisch auf rund; „Node-Form“ liegt weiter im
  Darstellungs-Menü.
- **UI/Erlebnis:** Vorschlag: keine weitere Verschiebung – Modus steuert Form im
  Universum, Darstellung regelt die Optik.
- **Technik:** Keine (Phase A abgeschlossen).
- **Offen:** Soll „Node-Form“ doch ins Layout-Menü wandern? Vorschlag: nein.

### Gemeinsame Abhängigkeit

- Die Schalter müssen pro Tree gespeichert werden, sobald die Strategie pro Tree
  gilt (Frage 2 aus der Sammelrunde, bereits entschieden). Vorschlag: Schalter in
  `treeAppearance[treeId]` bzw. im per-Tree-Layout, nicht global.

**Abnahmekriterien (Phase B):** Default Hierarchie nur für neue Stände; alte
Werte werden ohne Datenverlust abgebildet; Schalter ändern nur die Anordnung, nicht
die Verbindungen; Layout bleibt animiert und per Undo rückgängig machbar.

**Todo-Verweis:** noch kein Eintrag in `TODO.md`; nach Abstimmung als Checkbox
(Kategorie Skilltree) anlegen.

**Offene Fragen (C-09)**

1. Default Hierarchie auch für bestehende Trees oder nur für neue? (Vorschlag: nur neue)
2. Schalter/Toggles pro Tree speichern? (Vorschlag: ja)
3. Label „Hierarchie“ behalten? (Vorschlag: ja, Caption erklärt die Ebenen)
4. Fokus im 360°-Modus weiter gleichmäßig auf Ringe oder nach Voraussetzungen? (Vorschlag: Ringe)
5. Universum-Zentrum: erste Wurzel, sonst erster Skill? (Vorschlag: ja)
6. Spine als Hauptpfad-Option behalten oder streichen? (Vorschlag: Option)
7. Abstands-Stufen aus `dense/narrow/wide` ableiten? (Vorschlag: ja)
8. Auto-Layout streichen oder vorerst behalten? (Vorschlag: vorerst behalten)
9. „Node-Form“ bleibt im Darstellungs-Menü? (Vorschlag: ja)

**Entschieden (25.12.2026):** Punkt 3 Toggle heißt je Zustand „Verbindungstyp priorisieren“ (an, Default) / „Verbindungstyp ignorieren“ (aus) und ist global über „Verbindungsmodus“ umgesetzt (`layoutEdgeStrength`).

---

## C-10 – Rich-Text-Editor: Toolbar- & Formatierungsausbau

**Status:** 25.12.2026 – Schriftgrößen und sauberes „Formatierung entfernen“
umgesetzt; der Rest ist Konzept/offen (siehe `TODO.md`).

**Bestand (25.12.2026):** `RichTextInput.vue` (Quasar `q-editor`) hat in der
Toolbar: Fett/Kursiv/Unterstrichen, Textfarbe (eigener Mini-Picker, 6 Farben +
Standard), **Schriftgröße (neu)**, Aufzählung/Nummerierung, CSV-Tabelle
einfügen, Formatierung entfernen (neu aufgeräumt), Undo/Redo. `RichTextView`
rendert dasselbe HTML (inkl. Tabellen, `collapsible`) und nutzt dieselben
Größen-CSS-Werte. `utils/richText.js` erlaubt Tags wie `font[size]`, `h1–h6`,
`blockquote`, `pre`, `code`, `sub/sup`, `hr`, `table`, `a` – bewusst **kein
`style`** und kein `img`.

**Umgesetzt (25.12.2026):**
- **Schriftgrößen-Dropdown** (Klein 12 px / Normal 14 px / Groß 17 px / Sehr
  groß 21 px / Riesig 26 px) über Quasars `fontSize`-Befehl → `<font size="2..6">`;
  feste Pixelwerte zentral im Editor- und View-CSS (1/7 für Altbestand).
- **„Formatierung entfernen“** (`removeFormat`) räumt zusätzlich zu Quasars
  `removeFormat` Schriftgrößen/Farben, Inline-Stile/Klassen, `font`/`span`/`b`-
  Hüllen sowie Überschriften/Zitate/Pre auf `div` zurück; Auswahl wird danach
  per Text-Offset wiederhergestellt, `input`-Event aktualisiert das Modell.

**Was noch fehlt (Lücken):**
- **Absatzformate:** Überschriften H1–H3, Zitat, Codeblock, Fließtext –
  Sanitizer erlaubt sie bereits, Toolbar und CSS (v. a. H1–H6 in der View) fehlen.
- **Textausrichtung & Einrückung:** links/mitte/rechts + outdent/indent.
- **Links:** einfügen/bearbeiten/entfernen (QEditor-Link-Editor vorhanden,
  Toolbar fehlt; `rel`/`target`-Guards und Schema-Prüfung nötig).
- **Durchstreichen, Tief-/Hochgestellt:** Sanitizer erlaubt `s`/`strike`/`del`,
  `sub`, `sup`; Toolbar fehlt.
- **Hintergrundfarbe/Highlight:** `mark` oder Styles sind nicht erlaubt – erst
  Konzept (Whitelist + CSS) nötig.
- **Tabellenbearbeitung:** Zeile/Spalte einfügen/entfernen, Zellen verbinden –
  CSV-Insert existiert, danach nicht editierbar.
- **Einfügen als Klartext / Paste-Bereinigung:** Style-Spans bleiben bis zum
  Sanitize im Editor-DOM; expliziter Klartext-Paste fehlt.
- **Toolbar-Modi:** kompakt vs. erweitert für schmale 360-px-Panels; aktuell
  nur Umbruch.
- **i18n:** bestehende Toolbar-Tips (Farbnamen, CSV-Tipp) sind fest deutsch;
  neue Schlüssel `richText.clearFormatting`, `richText.fontSize`,
  `richText.sizes.*` sind DE/EN.
- **Farbpalette/Themes:** feste Hex-Werte; Dark-Mode-/Druck-Kontrast prüfen.
- **Undo/Redo:** Verhalten nach eigenen DOM-Eingriffen (Clear Formatting) testen.

**Vorschläge (Stufen):**
1. **Stufe 1 (klein):** Durchstreichen, Links, Ausrichtung, H1–H3/Absatz/Quote/
   Code über vorhandene QEditor-Definitionen; CSS für H1–H6/Quote/Pre in Editor
   und View; Sanitizer-Liste abgleichen.
2. **Stufe 2:** Toolbar kompakt/erweitert (Setting oder Panelbreite), i18n der
   Tooltips, Tastaturhinweise.
3. **Stufe 3:** Tabellen-Aktionen, Highlight/Farbe, Paste-als-Klartext.

**Guards/Risiken:** Neue Tags/Styles nur mit Sanitizer + identischem CSS in
Editor und View; kein ungeprüftes `style`; Aktionen nur bei Fokus/Auswahl im
Editor; Clear Formatting muss Blockstruktur/Tabellen erhalten.

**Offene Fragen (C-10):**
1. Welche Erweiterung zuerst: Links, Ausrichtung oder Überschriften?
2. Toolbar in schmalen Panels kompakt starten („Mehr“-Menü) oder weiter umbrechen?
3. Highlight/Farbe: `mark`/CSS-Klasse oder bei den 6 Textfarben bleiben?
4. Absatzformate (H1–H3) zusätzlich zur Schriftgröße anbieten?
5. Tabellen nach CSV-Insert jetzt oder später bearbeitbar machen?

**Todo-Verweis:** `TODO.md` → „Offen – Rich-Text Toolbar & Formatierung
(25.12.2026)“.

---

## C-11 – Skilltree `+`-Menü per Tastatur & globaler `?`-Page-Info-Dialog

**Status:** Phase 1+2 umgesetzt (27.12.2026): Keybind-Service, E/+, +-Menü-Navigation,
F1-Übersicht, `?`-Seiteninfo (WrapperHeader), Text-Node-Scroll, Clipboard/History/
Lern-Tour migriert; Tooltip-Hinweise via `KeyHint.vue` an E/+/? (plus Menü-Hinweiszeile).
Offen: Fn-/F1-Grenzfall auf Laptops (Fallback-Key später), weitere Tooltip-Hinweise
an Undo/Redo u. a. optional.

### Zentraler Keybind-Service & F1-Übersicht (Umsetzungsstand: geplant)
- **Service:** `services/keybinds/keybindService.js` (reines JS-Modul, kein Backend):
  `registerKeybind({id, keys, label, group, scope, priority, enabled, handler})`,
  Unregister/Dispose beim Unmount, ein globaler `keydown`-Listener; normale
  Text-/Dialog-/Menü-Guards, aktive Liste für UI. Seiten/Module registrieren
  ihre Tasten selbst (keine zentrale Pro-Route-Switch), globale Tasten im Layout.
- **F1-Übersicht:** `KeybindHelpDialog` (Layout) zeigt per `F1` alle aktiven
  Bindings der Seite gruppiert mit Key-Chips + Label; Esc schließt; keine
  Einträge → leerer Hinweis. F1 nur Zusatz (Fn-Verhalten liegt im OS; später
  ggf. Fallback-Key). `?` bleibt für bestehende Seiten-Info (`WrapperHeader`-
  `#info`-Slot, automatisch nur dort registriert, wo Info existiert).
- **+ Menü-Tastatur:** erster ausführbarer Eintrag vorausgewählt; W/S + Pfeile
  wechseln (Wrap-around ja), deaktivierte überspringen, Space/Enter führt aus,
  Esc schließt; „Dialog persistieren“ bleibt außerhalb der Navigationsreihenfolge.
- **Phase 2:** `useKeybindHint(id)`/`<KeyHint>` hängt Kürzel wie „(E)“/„(+)“ an
  bestehende Tooltips (kein automatisches DOM-Injecting).
- **Offene TODOs:** Service + bestehende Shortcuts (E, +, W/S/Pfeile Text-Node,
  Strg+C/V/Z/Y, Space-Pan, Lern-Tour, Esc) migrieren; `+`-Menü-Navigation;
  F1-Dialog; `?`-Registration im WrapperHeader; danach Tooltip-Hinweise; Tests
  für Guards/Priorität und Fn-/F1-Grenzfall dokumentieren.

### Skilltree `+`-Menü: Auto-Preselect & Tastatur
- **Öffnen:** Klick auf `+` oder Taste `+` (nur Edit-Modus) öffnet das bestehende
  `q-menu`; beim Öffnen wird automatisch der erste **ausführbare** Eintrag markiert
  (erster `q-item` mit Aktion, nicht Header/„Dialog persistieren“/Trenner).
- **Navigation:** `W`/`Pfeil hoch` = vorheriger, `S`/`Pfeil runter` = nächster Eintrag;
  an den Enden umlaufen (Wrap) oder stoppen (Entscheidung offen). Deaktivierte
  Einträge werden übersprungen, aktive Zeile wird sichtbar gehalten.
- **Aktion:** `Leertaste` oder `Enter` löst den markierten Eintrag über denselben
  `runAddMenuAction`-Weg aus (bei `persistAddMenu` bleibt das Menü offen, sonst
  schließt es); `Esc` schließt das Menü ohne Aktion.
- **Optik/A11y:** Markierung wie Hover/Fokus (Primary-Tint, deutlicher Rand);
  `aria-activedescendant`/Rollen für Screenreader; Maus-Hover darf die Markierung
  setzen.
- **Guards:** Tastatur nur bei offenem Menü und nicht in Eingaben/Dialogen; der
  Text-Node-Scroll (W/S) und die Lern-Tour dürfen bei offenem Menü nicht mitfeuern;
  bei leerer Aktionsliste passiert nichts. Bei geöffnetem Dialog/Untermenü pausiert
  die Navigation.
- **Offene Fragen:** Wrap-around ja/nein? Soll „Dialog persistieren“ Teil der
  Tastaturreihenfolge sein? Soll `+` auch aus dem View-Modus direkt in den
  Edit-Modus wechseln (Vorschlag: nein, nur im Edit-Modus)?

### Globaler `?`-Page-Info-Dialog (alle Seiten)
- **Idee:** `?` öffnet auf jeder Seite den Info-Dialog der Seite; gibt es keine
  Seiten-Info, passiert nichts (kein Fehler/Toast).
- **Kein Duplikat:** `WrapperHeader.vue` hat bereits den Info-Button + `q-dialog`
  mit `#info`-Slot. Diesen einen Dialog weiterverwenden: Header bekommt zusätzlich
  optionale `pageInfo`-Prop (oder zentrale Route-Registry) und einen globalen
  `?`-Keydown-Listener, der nur bei vorhandenem `#info`-Slot/`pageInfo` öffnet.
  Kein zweiter Dialog, kein Copy-Paste; Seiten ohne Info bleiben ohne Button/Dialog.
- **Seiten ohne WrapperHeader** (z. B. Canvas-Seiten): dort später denselben
  `PageInfoDialog`/Composable `usePageInfo` zentral im Layout mounten; die Registry
  bleibt Single Source of Truth.
- **Guards:** `?` nicht in Eingaben/Menüs/Dialogen; Tastatur nur solange die Seite
  aktiv ist; kein sichtbarer Info-Button, wenn keine Info hinterlegt ist.

---

## C-12 – Game Loop 1.0: Vom Feature-Sammlung zum spielbaren Tagesloop

**Status:** Analyse + Konzept (27.12.2026); **Phase A (1) umgesetzt 27.12.2026**,
**Phase B (2) konzipiert 28.12.2026**, **Phase C vorgemerkt 28.12.2026**;
Phase 3–4 offen. Ziel: erst ein kleiner, wirklich spielbarer Loop, dann darauf
aufbauen.

### Ist-Stand (geprüft im Code)
- **Vorhandene Buchungen/Rewards:** `storeQuestStatistics` (Quests/Dailies),
  `storeWorkoutStatistics.trackCheckedVideo` (Builder), `trackSkillProgress`
  (Skill-XP/Mastery), Activities/Nutrition/Sleep; `useFloatingRewards` zeigt
  XP/Mastery/Level flüchtig; `useCharacterStats` aggregiert Charakter-XP,
  Mastery, Punkte, Level; Profil/Erfolge/Statistik/Historie lesen daraus.
- **Dailies:** modulare Seite (`hgc-dailies-page`) mit `today-opener/quote/
  random/quick/data/bars/focus/achievements`, `dailies` + RLG-Modulen; Edit/
  Drag/Seeds/Migration; `today-bars` aggregiert read-only, `TodayJumpArea`
  springt zu Zielen. Kein direkt abhakbares Tagesziel-Modul.
- **Storyline:** Chat-Konsole mit Intents/Befehlen, Quick-Buttons, Questline-
  Runner/Triggern und Reward-Snapshots; kann Seiten/Module/Questlines öffnen.
- **Workout Builder:** Playlist, Checkbox-Tracking, XP/Mastery-Animationen,
  Templates; keine Trigger/Buff-Brücke.
- **Buffs:** `/buffs` = Inventar-Prototyp (6 Seed-Buffs, lokaler Toggle,
  Animation); Engine/Store/Layer nur Konzept.
- **Erfolge:** `profileAchievements` reine Metrik-Bibliothek + Seite/Modul.

### Lücken & Ursachen für „noch nicht spielbar“
1. **Kein roter Faden:** Dailies, Quests/Todos und Storyline stehen nebeneinander;
   nirgends steht „das sind heute deine Ziele, das hast du geschafft“.
2. **Feedback-Lücke:** XP-Zahlen erscheinen punktuell, aber Tagesfortschritt,
   Serie und Belohnung nach dem Abhaken sind nicht sichtbar/geführt.
3. **Builder/Buffs/XP nicht verkettet:** Training bucht Stats, aber Buffs und
   Tagesziele reagieren nicht; `/buffs` wirkt wie eine Testseite.
4. **Storyline reflektiert nicht:** Sie narrt, kennt aber Tagesleistung nicht.
5. **Entdeckung:** Kein Tutorial/Onboarding, viele Funktionen versteckt;
   Begriffe (Charakter-XP, Skill-XP/Mastery, Punkte) sind nicht erklärt.

### Konzept: Tagesloop
`Tagesstart/Storyline → Tagesziele (Dailies) → Aktion im Tool → sofortiges
Feedback (XP-Animation, Fortschritt, Tagesrückblick) → Buff/Serie/Erfolg →
Profil/Statistik`.
Prinzipien: keine Doppelbuchung/new Store; alles aus bestehenden Stores
ableiten; ein Check = ein klarer Reward; erst minimal spielbar, dann ausbauen.

### Phasen
- **Phase 1 – Tagesloop spielbar (Vorschlag):**
  1. `today-goals` v1 (aus C-02): eigene Karte auf `/dailies`, Zeilen Dailies
     + offene Quests (Hauptlog), aufklappbar, direkt abhaken über gemeinsame
     Helfer inkl. Rückbuchung, Fortschritt `2/4`; Zahnrad für Quellen.
  2. Abschluss-Feedback: Bei erledigter Zeile eine ruhige Meldung/Animation
     (bestehende Rewards + Narrator-Brief), „Alles erledigt“ feiert einmal.
  3. Brücke zur Storyline: Button „Tagesrückblick“ in `today-goals`/Dailies
     öffnet Storyline mit kompaktem „Heute geschafft“-Eintrag (XP, Ziele,
     Schlaf) – erst lesend, keine neue Buchung.
  - **Abnahme:** Auf `/dailies` Ziele sehen → abhaken → Animation, Balken und
    Rückblick konsistent, Quelle zeigt denselben Haken, mobil bedienbar.
- **Phase B (2) – Training & Buff-Feedback (Konzept 28.12.2026):**
  - **Voraussetzung:** C-13 Buff-Fenster/Runtime zuerst bauen (Toggle auf
    `/buffs`, globaler HUD-Layer unten rechts, Memory-Runtime mit Restzeit);
    Phase B hängt nur noch Trigger + Training-Zeile an.
  - **Ziel:** Training wird als dritte Tagesziel-Zeile sichtbar und der erste
    Buff macht Fortschritt sofort spürbar – klein, ohne neue Buchungswege.
  - **Training-Zeile:** Quelle sind die heutige Builder-Session/Playlist
    (`storeWorkoutBuilder`, Session über `ensureSession`/`sessionStartedAt`)
    und die heutige Workout-Statistik (`storeWorkoutStatistics`); optional
    Minuten-Ziel aus `storeStatisticsGoals.workoutDailyMinutes` (wie
    `today-bars`). Zeile zeigt `erledigt / gesamt` und listet Einträge mit
    Haken-Status; erledigte gedimmt nach unten. Klick auf Eintrag springt in
    den Builder (`/builder`). Inline-Abhaken nur, wenn die bestehende
    Builder-Check-Aktion inkl. Statistik/XP/Rückbuchung sauber extrahiert
    wird; sonst V1 bewusst read-only + Sprung (keine zweite Logik).
  - **Buff-Layer & Runtime:** Globales `BuffLayer.vue` in `MainLayout`, das
    aktive Buffs über `components/buffs/BuffAnimationOverlay.vue` und
    `data/buffs/buffCatalog.js` rendert (max. ein Overlay pro Buff, Queue/
    Ersatz statt Stapel). Kleiner Memory-Store `storeBuffRuntime` (kein
    Storage-Key, kein Sync) hält `{buffId, startedAt, expiresAt, source,
    triggerKey}` und lässt Buffs automatisch ablaufen. Kein Editor; der echte
    Buff-Store/Editor bleibt Phase 4.
  - **Erster Trigger:** Der erste abgeschlossene Builder-Check des Tages
    aktiviert `fire-embers` (Feuer-Buff) einmalig; Guard leitet sich aus der
    heutigen Workout-Statistik ab (vor dem Check 0 Einträge, danach >0), damit
    Reloads/weitere Checks nicht doppelt triggern. Alternativ später
    Reps-Meilenstein oder Trainingsabschluss. Sichtbar als Overlay plus
    dezenter Hinweis/Chip in `today-goals`; Dauer zunächst 10 Minuten
    (Runtime, nicht persistiert) – bei Neustart bewusst weg.
  - **Wirkung V1:** Zunächst kosmetisch/sichtbar (Overlay + Chip), keine
    Änderung an XP-/Statistik-Buchungen. Ein XP-Modifikator bräuchte einen
    zentralen, getesteten Multiplikator in den bestehenden Buchungswegen
    (Snapshot, keine Doppelbuchung) und wird erst nach Entscheidung/Phase 4
    geprüft. `prefers-reduced-motion` zeigt statischen Hinweis statt Overlay.
  - **Abnahme:** Training-Zeile erscheint mit heutiger Playlist und
    Fortschritt; Builder-Check aktualisiert sie; erster Check triggert
    Fire-Buff genau einmal, Overlay läuft ab, kein Doppel-XP/Doppel-Trigger;
    mobil/Desktop ohne Layoutsprung; keine neue Storage.
- **Phase C (2b) – Eigenes Erfolgsfeedback (vorgemerkt 28.12.2026):**
  Die simple Toast-Notification aus Phase A/B ersetzen: eigener
  Erfolgsdialog/-animation-Baustein (z. B. `SuccessFeedbackLayer`/Dialog) mit
  kleinen Varianten für Zeilenabschluss und großen für „Tag geschafft“/Buffs.
  Bestehende Reward-/Overlay-Animationen und bestehendes Card-/Dialog-Design
  wiederverwenden, Queue gegen Spam, `prefers-reduced-motion`, abschaltbar;
  kein blockierendes Modal während Eingaben. Umsetzung nach Phase B (vor
  Phase 3/4 einzuordnen).
- **Phase 3 – Progression & Serie:** Tages-Streak mit Gnadentagen,
  Meilenstein-Feiern, Wochenreflexion, `today-goals`-Vollendung -> Questline/
  Narrator; Erfolgs-Toasts aus `profileAchievements` (später auf Phase-C-
  Erfolgsfeedback umstellen).
- **Phase 4 – Game Shell:** Buff-Engine/Store/Editor + Ability-Tree, Tutorial-
  Questline, einheitliche Deep-Links „Ziel → Tool → Belohnung“, Mobile-Polish,
  konsistente Begriffs-Erklärung (XP/Level/Punkte).

### Entschieden (27.12.2026)
- `today-goals` wird bei unverändertem `/dailies`-Seed einmalig eingefügt
  (angepasste Seiten nur manuell im Builder); aktuelle Umsetzung: direkt nach
  `today-bars`; `today-bars` heißt zur Abgrenzung „Tagesfortschritt“.
- Quest-Quelle: offene Top-Level-Quests des Hauptlogs (heute erledigte bleiben
  für Haken/Fortschritt sichtbar).
- Feedback: nur bei Abschluss einer ganzen Zeile (Toast, bei laufendem
  Narrator aus); „Alles erledigt“ feiert einmal pro Tag (`celebratedDate`).
- Tagesrückblick: eigener Button in `today-goals`, schreibt genau einen
  read-only `today-review`-Eintrag/Tag in `hgc-storyline` (keine Buchung).

### Umsetzung Phase 1 (27.12.2026)
- `TodayGoalsModule.vue`: Akkordeon Dailies/Quests, Zähler, „Alle anzeigen“,
  Zahnrad (Quellen, mehrere Zeilen, Feedback), `data[0]`-Konfiguration;
  Wert-Einträge springen zur Quelle.
- `useDayGoalActions.js`: gemeinsame Daily-/Quest-Aktionen, von `QuestRow`,
  `DailiesModule` und `today-goals` genutzt; `QuestDifficultyMenu.vue` geteilt.
- `dailiesPageLayout.js`/`dailiesPageStore.js`: Modultyp + Seed-Migration für
  exakt unveränderte Alt-Seeds (7er-Seed und Seed mit Opener ohne `today-goals`).
- `storeStoryline.js`: `upsertTodayReview` + `kind:'today-review'`; Storyline
  rendert die kompakte Karte „Heute geschafft“ (XP heute, Ziele, Schlaf).
- Offen für Phase 1: Live-Test auf Gerät (Mobile/Touch, Dark/Light, echter
  Narrator-Guard, Seed-Migration mit Bestandsdaten).

### Offene Fragen (C-12)
1. **Training-Zeile V1:** Inline-Abhaken über extrahierte Builder-Aktion
   (gleicher Statistik-/XP-Flow) oder zunächst nur Fortschritt + Sprung in den
   Builder? Vorschlag: V1 nur Fortschritt + Sprung, Inline-Schritt danach.
2. **Training-Fortschritt:** Zählen Builder-Playlist-Items (`erledigt/gesamt`)
   oder Workout-Minuten gegen `workoutDailyMinutes`? Vorschlag: Items primär,
   Minuten als Zusatzinfo.
3. **Buff-Trigger & Dauer:** Erster Builder-Check des Tages (Vorschlag) oder
   erst abgeschlossenes Training/Reps-Meilenstein? Dauer 10 Minuten
   (Vorschlag) oder bis Tagesende?
4. **Buff-Wirkung:** Zunächst kosmetisch/Overlay (Vorschlag) oder sofort
   sichtbarer XP-Modifikator? XP-Modifikator erst mit zentraler, getesteter
   Buchungslogik.
5. **Phase C – Erfolgsfeedback:** Welche Form zuerst – kleiner
   Erfolgs-Toast mit Animation oder großer Erfolgsdialog (z. B. bei „Tag
   geschafft“/Buffs)? Vorschlag: gemeinsamer Baustein mit klein/groß.

---

## C-13 – Buff-Fenster (HUD) auf `/buffs` + globaler Layer

**Status:** Umgesetzt (28.12.2026). Vorstufe zu C-12 Phase B (liefert Runtime
+ HUD für aktive Buffs). Verweis: `TODO.md` Game Loop.

### Ziel & Benennung

Ein kleines, WoW-artiges **Buff-HUD** unten rechts zeigt aktive Buffs als
quadratische Kacheln mit Icon, Akzentfarbe und clockwise ablaufendem Rand.
Nutzerbegriff: **„Buff-HUD anzeigen“** (EN „Show buff HUD“) – „Overlay/Layer“
bleibt der technische Name für die schwebende Schicht (`BuffWindowLayer`,
`BuffRuntimeLayer`). Der Toggle sitzt im Header-Zahnrad der `/buffs`-Seite
(`QMenuWrapper`, Beschreibung direkt darunter); darunter folgt der Subtitle
„Animationstests“. Er schaltet nur die Sichtbarkeit des Buff-HUD (die
bestehenden Buff-Animationen bleiben davon unabhängig).

### UI/Erlebnis

- **Toggle:** `q-toggle`/schmale Zeile mit Icon (`mdi-widgets-outline`),
  Label „Buff-Fenster anzeigen“; Zustand in `storeConfig.settings.showBuffWindow`
  (Default `true`, in `hgc-config`, kein neuer Storage-Key). Bei aus ist nur
  das HUD versteckt; aktive Buffs/Animationen laufen weiter.
- **Buff-Fenster:** global in `MainLayout` (bei `showBuffWindow`), `fixed`
  unten rechts mit Safe-Area-Abstand und Narrator-Offset
  (`--questline-narrator-offset`); Kacheln 56×56 px (mobil 48×48), Radius 14 px,
  Glas-/Karten-Look mit `--buff-accent`, Icon 26 px und dezentem Innen-Glow.
  Mehrere Buffs vertikal nach oben gestapelt (Reihenfolge: neuester unten),
  Gap 8 px; bei sehr vielen max. 6 + „+N“-Hinweis.
- **Ablaufrand:** abgerundeter SVG-Ring (`rect` mit `rx`, `pathLength=100`)
  als Track + Akzentfortschritt, startet oben und läuft im Uhrzeigersinn
  (`stroke-dashoffset` aus Restzeit/Dauer, Update ~250 ms oder CSS-Transition).
  Kurz vor Ablauf dezenter Puls; `prefers-reduced-motion` zeigt statischen
  Ring ohne Puls/Glow. Tooltip (Hover/Fokus) mit Titel, Kategorie, Restzeit
  und Beschreibung; Kachel ist passiv (kein Klick nötig, blockiert keine
  Seitenklicks).
- **Animation:** aktive Buffs rendern ihre bestehende `BuffAnimationOverlay`-
  Animation (Feuer/Coins) weiter; beim Ablauf blendet sie über `fadeOut` aus
  und die Kachel verschwindet mit kurzem Fade.

### Daten & Technik

- **`stores/buffs/storeBuffRuntime.js` (Memory, kein Storage/Sync):**
  `active: [{id, buffId, startedAt, expiresAt, durationMs, source, triggerKey}]`
  plus `activate(buffId, {durationMs, source, triggerKey})`,
  `deactivate(buffId)`, `clear()`, `remainingMs(buffId)`; Auto-Expire per
  Timer/Computed; gleiche `triggerKey`/`buffId` ersetzt nicht doppelt.
  Bewusst flüchtig (Reload leert aktive Buffs) – Persistenz/Editor kommt erst
  mit der Buff-Engine in Phase 4.
- **`/buffs`-Vorschau:** Klick auf Buff = `activate` mit Vorschau-Dauer
  (Vorschlag 30 s, damit der Rand sichtbar abläuft); erneuter Klick =
  `deactivate`; „Alle aus“ = `clear()`. Der bisherige lokale `activeBuffIds`-
  Ref entfällt; der Status bleibt innerhalb der App-Session über Seitenwechsel
  erhalten (Runtime-Store statt Seiten-Ref).
- **Layer:** `components/buffs/BuffRuntimeLayer.vue` (global in `MainLayout`,
  z. B. neben `FloatingRewardLayer`) rendert `BuffAnimationOverlay` für aktive
  Buffs + `BuffWindowLayer.vue` für das HUD; z-index unter Dialogen/Narrator,
  `pointer-events: none` außer Tooltip-fähigen Kacheln. Keine Doppelmontage:
  `BuffsPage` rendert die Overlays nicht mehr selbst.
- **Phase-B-Anschluss:** Trigger rufen später nur noch
  `buffRuntime.activate('fire-embers', {durationMs, source, triggerKey})` auf;
  HUD/Rand/Animation sind dann bereits fertig.

### Entschieden & umgesetzt (28.12.2026)

- **Global & Toggle:** Toggle „Buff-Fenster anzeigen“ auf `/buffs` ist ein
  globaler Sichtbarkeits-Schalter (`storeConfig.settings.showBuffWindow`,
  Default `true`); die Animationen aktiver Buffs laufen unabhängig davon immer.
- **Runtime:** `stores/buffs/storeBuffRuntime.js` (Memory, 30-s-Vorschau auf
  `/buffs`, Auto-Expire, `activate`/`deactivate`/`clear`, `remainingMs`/
  `progress`); `BuffsPage` nutzt den Store statt lokalem Ref.
- **Layer:** `BuffRuntimeLayer.vue` global in `MainLayout` rendert
  `BuffAnimationOverlay` + `BuffWindowLayer.vue`; `BuffWindowTile.vue` =
  56-px-Kachel (mobil 48), SVG-Ring im Uhrzeigersinn, Tooltip, Ende-Puls,
  `prefers-reduced-motion`; vertikal unten rechts mit Narrator-Offset,
  z-index 1100.
- **Feuer-Buffs (28.12.2026):** gleiches Icon `mdi-fire`; Stufenfarben
  `#ffb347` (gelb-orange) → `#ff7a00` (orange) → `#c62828` (Glutrot) und
  Icon-Größen 24/28/32 px innerhalb der unveränderten 56-px-Kachel;
  Rechtsklick auf eine HUD-Kachel beendet den Buff (`deactivate`).
- **Buff-Gruppen (28.12.2026):** Katalog-Einträge tragen `group` + `tier`;
  Gruppen `fire` (Stufen 1–3), `coins` (Varianten 1–3), `heal` (Stufen
  1–3: HE6 „Quelle“, HE2-5 „Lichtstrahlen“, HE5 „Sonnenaufgang“) und
  `damage` (Stufen 1–3: DM-R2-F1 „Glutblitz“, DM-F3 „Blitzhieb“, DM3-3-3
  „Eskalationshieb“ über `DamageOverlay`). Die
  Runtime hält pro `groupId` nur einen Eintrag: `activate('fire-sparks')`
  ersetzt `fire-embers` inkl. Timer-Neustart; andere Gruppen bleiben parallel.
- **Globale Test-Toggles (28.12.2026):** `animationOverHeader` und
  `vignetteEnabled` liegen in `storeConfig.settings` (`hgc-config`, Default
  aus) und sind im BuffsPage-Zahnrad sowie auf der ToolsTestPage verfügbar;
  `BuffRuntimeLayer` reicht `overHeader` an alle Buff-Overlays durch und zeigt
  bei aktiven Buffs die `VignetteLayer` (Klick beendet die Buffs).
- **BuffsPage gruppiert (28.12.2026):** `getBuffGroups()` gruppiert den
  Katalog; pro Gruppe eine Karte mit Kopf (Icon, Kategorie, `x / n aktiv`) und
  einer Zeile nebeneinander liegender Buff-Kacheln (3 Spalten bei Feuer/Coins,
  Heal eigene Gruppe). Kacheln sind kompakt/dünn (kleine Icons, wenig
  Padding); sichtbar sind Icon, Titel, Code + Animationslabel, die Beschreibung
  nur per `MiniInfoIcon` am Titel (Hover/Fokus). Aktive Kachel wird mit
  Akzentfarbe und Check markiert; Katalog-Beschreibungen gekürzt,
  Animationslabels bleiben.
- **Animations-Test-Verknüpfung (28.12.2026):** Der Code jeder Buff-Kachel
  (`FI1`, `LC1-3`, `HE3` …) ist ein Inline-Button und öffnet
  `/tools-test?anim=<code>`. `ToolsTestPage` sucht den Design-Button über
  `data-animation-code`, scrollt ihn in die Mitte, hebt ihn ~3,4 s hervor und
  startet die Variante. Alle auf `/buffs` genutzten Animationscodes sind auf
  der Testseite mit Punkt + Tooltip-Zeile „Auf Buffs-Seite verwendet“ markiert.
  Die Testseite gliedert sich in drei standardmäßig eingeklappte
  `q-expansion-item`-Sektionen (Routen-Baum, Animationen inkl.
  Animationsdesigns, Systemtests); der Deep-Link öffnet ausschließlich die
  Animations-Sektion (und wartet vor dem Scrollen deren Expand-Transition ab).
- **Stufenwechsel im HUD (28.12.2026):** HUD-Kacheln sind nach `groupId`
  gekeyed, damit ein Gruppenwechsel keine Fade-out/Fade-in-Paarung erzeugt.
  Beim Wechsel derselben Gruppe (z. B. Feuer 1 → 2) triggert
  `BuffWindowTile` einen „Boom“-Pop und tauscht Icon/Farbe/Animation zackig;
  Intensität steigt mit der Zielstufe: Stufe 1 klein (~1.14×, 460 ms),
  Stufe 2 mittel (~1.3×, 640 ms), Stufe 3 groß (~1.52×, 840 ms, stärkerer
  Glow-/Icon-Impuls plus expandierender Burst-Ring); auch der erste Start aus
  dem Nichts boomt passend.
  `prefers-reduced-motion` deaktiviert den Pop. Entfernen einer ganzen Gruppe
  behält den leisen Leave-Übergang.
- **Phase B:** Trigger rufen später nur `buffRuntime.activate(...)` auf.

### Offene Fragen (C-13)

1. Weitere Komfortdetails später: Kachel-Klick öffnet `/buffs` oder beendet
   Buff? (V1 bewusst passiv mit Tooltip.)
2. Weitere Buff-Quellen/Trigger und Editor erst mit Phase B/4.

---

## C-14 – QTooltipWrapper

**Status:** Umgesetzt (28.12.2026) als HUD-Test; übrige Tooltips migrieren
laut `TODO.md` (UI, Layout & Technik) später.

### Ziel

Ein eigener `QTooltipWrapper` ersetzt den grauen Quasar-Standard-Tooltip
(`q-tooltip`) durch eine moderne, theme-aware Karte – orientiert an der
Optik und den Design-Varianten von `QMenuWrapper`. Bestehende direkte
`q-tooltip`-Stellen bleiben zunächst funktionsfähig; der Wrapper wird zuerst
im Buff-HUD genutzt und danach schrittweise migriert.

### UI/Erlebnis

- **Fläche:** Light `#f7f7f7` mit Rand `#ddd`, Dark `#1f1f1f` mit Rand
  `#3a3a3a`; Radius 12 px, Schatten wie `QMenuWrapper`, Padding 8×10 px,
  `max-width: 260px`, `white-space: normal`; Text 11–12 px, kein grauer
  Quasar-Background.
- **Designs:** `default` (Karte mit dünnem Rand/Fläche) und `dark`
  (erhabene Fläche ohne harten Rand); Default aus `menuDesign` (oder eigener
  Einstellung, offene Frage). Design-Dropdown im Wrapper bleibt möglich.
- **Verhalten:** kurzer Fade/Scale-Übergang, `delay` Default ~350 ms,
  `prefers-reduced-motion` statisch; Position/Anchor über Quasar-Props
  (`anchor`, `self`, `offset`, `target`); lange Inhalte umbrechen.

### Technik

- **`components/general/QTooltipWrapper.vue`:** dünner Wrapper um
  `<q-tooltip class="q-tooltip-wrapper">`; Props `design`, `delay`, `anchor`,
  `self`, `offset`, `maxWidth`, `target`, `transition`; Default-Slot für den
  Inhalt (optional `title`-Slot). Teleport nach `body` → CSS bewusst
  **unscoped** wie `QMenuWrapper`, Klassenname eindeutig; kein globaler
  `.q-tooltip`-Override.
- **Nutzung:** `<QTooltipWrapper>` als Kind des Auslösers (wie direktes
  `q-tooltip`); zuerst `BuffWindowTile.vue` (Titel/Meta/Beschreibung/Hinweis)
  umstellen, danach weitere zentrale Stellen (KeyHint/Toolbar) nach Bedarf.
- **Risiken/Guards:** Anchor-Verhalten bei Wrapper-Komponenten prüfen
  (`target`-Prop als Fallback); Tooltip darf keine Klicks blockieren; Dark/
  Light und Mobile (max-width, Viewport-Rand) testen; keine Storage-Änderung.

### Entschieden (28.12.2026)

1. `QTooltipWrapper` nutzt `menuDesign` mit (kein eigenes `tooltipDesign`).
2. Keine breite Migration: erst nur der Buff-HUD-Tooltip in
   `BuffWindowTile.vue` als Test; wrapper für alle Tooltips migrieren ist als
   TODO in `TODO.md` (UI, Layout & Technik) vorgemerkt.

### Umsetzung (28.12.2026)

- `components/general/QTooltipWrapper.vue`: kapselt `q-tooltip` mit
  `q-tooltip-wrapper` + Design-Klasse; Props `design`, `delay`, `hideDelay`,
  `anchor`, `self`, `offset`, `maxWidth`, `target`, `transitionShow/Hide`,
  optionales `modelValue`; Default-Design aus `menuDesign`.
- Unscoped Styles wie `QMenuWrapper` (Light/Dark, default/dark, Radius 12 px,
  Rand/Schatten, 12-px-Text, max-width 260 px, reduced-motion).
- Erster Einsatz: `BuffWindowTile.vue` (HUD-Tooltip); noch keine weiteren
  Tooltips umgestellt (TODO).

### Offene Fragen (C-14)

Keine – weitere Migrationen über `TODO.md`.

---

## C-15 – Buff-Konzepte nach Gefühl & Kreislauf (28.12.2026)

**Ziel:** Buffs werden nach dem **Gefühl** benannt, nicht nach der Aktion –
so passen sie zu mehreren Alltagshandlungen. Die Verbindung ist ein
sanfter Kreislauf ohne Bestrafung.

**Grundregel:** Feuer = Anstrengen · Heilung = Versorgen · Glück =
Dranbleiben · Schaden = Vernachlässigung (immer durch Heilung entfernbar).

| Effekt | Name | Auslöser im echten Leben | Stufen (Beispiel) |
|---|---|---|---|
| Feuer | In Flammen | Bewegung: Workout, Radfahren, zügiger Spaziergang; es zählen nur die letzten 60 Min (ältere Bewegung fällt raus), Pause > 10 Min setzt Fortschritt zurück | 1 / 10 / 30 Min oder 10 / 50 / 100 Reps |
| Heilung | Regeneration | Ernährungstracker: 5 / 15 / 30 % des Tages-Kalorienziels (z. B. ca. 200 kcal / 600–700 kcal); Workout ≥ 10 Min hebt eine bereits aktive Heilung +1 Stufe (stacked, max. 1×/Tag, Deckel Stufe 3, löst allein keine Heilung aus) | Stufe 1–3 nach Kalorienfortschritt (Makro-Balance vorerst raus) |
| Schaden (Debuff) | Erschöpfung | Schlaf letzte 24 h < 6 h / < 4 h / < 2 h, Sitzen am Stück 2 h / 4 h / 8 h oder keine richtige Mahlzeit (≥ 20 % des Tages-Kalorienziels, Einträge in 60 Min zusammengerechnet) > 5 h / > 8 h nur bei heutigem Ernährungstracking; Snack < 20 % pausiert nur 30 Min; Haltedauer 30 Min / 60 Min / 2 h | leicht / mittel / stark (Stufe 1–3) |
| Fokus | Klarer Kopf | konzentriert lernen oder arbeiten (blaue, ruhige Ringe) | 1 / 10 / 30 Min |
| Ausgeruht | Erholungsbonus (Mondschein) | gut geschlafen; der nächste Buff zählt stärker (wie WoW) | 1 / 2 / 3 Nächte gut geschlafen |
| Gruppenbuff | Gemeinschaft | Sport oder Zeit mit Freunden (goldene Aura) | 1 / 2 / 3 gemeinsame Aktivitäten/Woche |
| Glück | Glückssträhne | Streaks, Level-up, lange aufgeschobenes To-do erledigt | 3 / 7 / 30 Tage |

**Heilung im Detail (28.12.2026):** Heilung koppelt an den
Ernährungs-Tracker: Stufe 1 bei 5 %, Stufe 2 bei 15 %, Stufe 3 bei 30 %
des Tages-Kalorienziels (Beispiel: 5 % ≈ 200 kcal, 30 % ≈ 600–700 kcal;
typische Mahlzeit = 25–50 %). Makro-Balance ist erstmal nicht dabei.
Sport löst **keine** Heilung aus, aber solange mindestens Stufe 1 aktiv
ist, gibt ein Workout ab 10 Min **+1 Stufe** (gestapelt, max. 1×/Tag,
gedeckelt auf Stufe 3). Tagesreset, keine Bestrafung. Haltedauer:
Stufe 1 ca. 45 Min, Stufe 2 ca. 90 Min, Stufe 3 ca. 3 h; die nächste
Mahlzeit refresh/verlängert.

**Erschöpfung im Detail (28.12.2026, noch grob):** Sanfte Quellen,
es zählt die höhere Stufe (nicht addiert):
- Schlaf der letzten 24 h (Sleep-Tracker): < 6 h leicht, < 4 h mittel, < 2 h stark.
- Sitzen am Stück: 2 h leicht, 4 h mittel, 8 h stark; Pause/Bewegung setzt den Timer zurück.
- Lange nichts gegessen: > 5 h leicht, > 8 h mittel; Hunger allein max. Stufe 2.
  „Richtige Mahlzeit“ = ≥ 20 % des Tages-Kalorienziels, Einträge innerhalb 60 Min
  zusammengerechnet; Snack < 20 % pausiert den Timer nur 30 Min (2 Kekse/100 kcal
  resetten also nicht). Zählt nur, wenn heute schon Einträge im Ernährungstracker
  stehen (kein Falsch-Trigger bei Fasten/Nicht-Trackern).
Haltedauer: leicht 30 Min, mittel 60 Min, stark 2 h; erneuter Trigger verlängert
bzw. eskaliert, Heilung senkt sofort 1 Stufe, guter Schlaf entfernt den Buff.
Keine Bestrafung für ausgelassene Workouts/Essen.
Offen: Sitzen wird nicht sensorisch gemessen – Pausen-/Bewegungs-Timer oder manueller
Reset nötig; chronischer Schlafmangel/Schlafqualität (Sleep-Rating) als spätere Quelle.

**Feuer im Detail (28.12.2026):** Auslöser ist kumulierte Bewegung im
rollenden 60-Min-Fenster; eine Pause > 10 Min setzt den Fortschritt zurück.
Zeitweg: Stufe 1 nach 1 Min, Stufe 2 nach 10 Min, Stufe 3 nach 30 Min.
Reps-Weg bewusst ungleich/schneller (Reps sind anstrengender): Stufe 1 nach
10 Reps (innerhalb von max. 3 Min), Stufe 2 nach 50 Reps, Stufe 3 nach
100 Reps. Der Buff startet sofort beim Erreichen und hält 15 / 30 / 60 Min
(Stufe 1–3), Workout verlängert/refresh.

**Workout-Verknüpfung – Phase A umgesetzt (28.12.2026):**
- **Quelle:** `storeWorkoutStatistics` bleibt Single Source of Truth; neue
  reine Trigger-Logik (`services/buffs/` o. ä.) leitet aus den heutigen
  Einträgen/Markern (`at`, `reps`, `duration`, `trainingType`, `sessionId`)
  den Zustand ab und ruft `storeBuffRuntime.activate` auf. Kein zweiter
  Event-Speicher; dadurch sind Uncheck/Resync/Sync-Änderungen automatisch
  korrekt.
- **Bewegung zählen:** Minuten zählen **nur bei `follow` (Workout/Follow
  along)** – live während laufender Wiedergabe (abgelaufene Videominuten)
  und beim Commit. `reps`/`tutorial` zählen keine Minuten, sondern echte
  Reps (`reps × repDuration`, Default 5 s/Rep); `knowledge` zählt nicht.
  Live-Schwellen aktivieren den Buff sofort (z. B. nach 1 Min Follow-Video);
  beim Commit/Laden wird aus den Markern neu berechnet, damit Uncheck/Sync
  korrekt bleiben. (28.12.2026 entschieden: Live-Trigger ja, Minuten nur
  Follow.)
- **Feuer:** rollierendes 60-Min-Fenster (nur letzte 60 Min zählen; Pause
  > 10 Min setzt Fortschritt zurück). Zeitweg 1/10/30 Min, Reps-Weg
  10/50/100 Reps (10 Reps nur in ≤ 3 Min); höherer Wert zählt. Stufe
  aktiviert/ersetzt `fire`-Buff mit 15/30/60 Min Haltedauer; jeder neue
  Workout-Commit refresht. Bei Uncheck fällt Stufe ggf. zurück.
- **Heilung:** Workout startet nie Heilung; existiert aktive `heal`-Instanz
  und wird ein Workout mit ≥ 10 Min Bewegung gebucht, wird sie um +1 Stufe
  erhöht (max. 1×/Tag, Deckel Stufe 3, Guard pro Tag) und refresht; History
  „1 × 10 min Workout (gestapelt)“.
- **Sitzen/Erschöpfung:** jeder Workout-Commit/Pausen-Reset setzt den
  Sitzen-Timer auf 0; Schlaf-/Hunger-Trigger bleiben unabhängig.
- **Multiplikatoren:** Beim Booking von Workout-Rewards (`applySkillRewards`,
  Charakter-XP) wird der aktive Feuer-Multiplikator (×1,25/×1,5/×2,0)
  abzüglich Erschöpfungs-Dämpfung als Snapshot am Eintrag/Marker
  gespeichert; Undo stellt exakt den Snapshot wieder her. Keine
  rückwirkende Änderung, keine Multiplikatoren auf Nutrition/Quests.
- **Guards:** `buffAnimationsEnabled === false` ⇒ Trigger-Logik no-op und
  Runtime leer; `trackingPeriod`/Zeitzone lokal; keine Doppelzählung bei
  `resyncCheckedVideo`; Performance nur bei Commit/Laden neu rechnen.
  Phase-A-Umsetzung: `services/buffs/workoutBuffBridge.js` (Feuer-Sync,
  Heal-Stack mit Session-Tagesguard), `applyRepRewards`/`applyWorkoutRewards`
  mit optionalem Multiplikator; seit 29.12.2026 gilt der Workout-Multiplikator
  auf Charakter-XP (Bonus als `characterXpBonus` am Marker) und Skill-Mastery
  bei Skill-Link, nicht auf Wissen/Skill-XP; Uncheck rechnet Feuer neu/entfernt es. Live-Zeit, manuelle Tracks und Overlay-Track
  bleiben Phase B/C; Sitzen-Timer Todo.
- **Entschieden (28.12.2026):** Phase A umfasst nur **Commit-Trigger** aus
  Builder/Player-Checks (Follow/Sets/Reps; Live kommt mit dem Tracker in
  Phase B). Heal-Stack in Phase A nur durch Builder-Workouts ≥ 10 Min
  (Follow = Videolänge, Sets/Reps = Reps × s/Rep); Erweiterung in Phase B.
  Manuelle Tracks (Library-/Skilltree-`trackVideo`,
  Challenges) kommen erst in Phase B (inkl. Heal-Stack), ebenso das
  Track-Video im Player-Overlay. Feuer-Multiplikator galt in Phase A nur auf
  Mastery (Follow/Sets/Reps, nicht Wissen); seit 29.12.2026 zusätzlich auf
  Charakter-XP aller Workouts (Wissen bleibt unberührt). Echte Wiedergabezeit wird aktuell nirgends
  summiert (`VideoPlayer` sendet nur `progress` mit `currentTime`/`duration`);
  dafür ist ein neuer Akkumulator nötig (nur bei `playing`, Pause/Seek raus).
  `storeWorkoutStatistics.trackVideo` braucht später `at`-Marker. Sets (`reps`)
  und Tutorial (`tutorial`) sind beide echte Reps; Unterschied nur
  Sets×Reps-Chips/Gewicht vs. Nur-Reps-Zähler – für Feuer gleich.
- **Offene Fragen:** Sitzen-Timer ist noch nicht angebunden (eigenes Todo;
  Idee Sleep-Präsenzstatistik als grobe Näherung, ungenau). Später:
  Track-Video am Anfang über die Player-Overlay-Toolbar aktivierbar machen
  (statt nur am Ende), Minuten live zählen, Wahl Wissen/Workout (XP/Mastery),
  damit Feuer/Heilung live greifen können (eigenes Todo; erstmal bestehendes
  Track-Video behalten). Persistenz-Idee (Reload): `storeBuffRuntime` bekommt
  einen neuen gerätelokalen Key (z. B. `hgc-buff-runtime`, Version 1) für
  aktive Einträge (`buffId`, `startedAt`, `expiresAt`, `source`, Historie)
  plus Tagesguard; beim Laden abgelaufene/ungültige Einträge verwerfen, Timer
  neu starten, kein Sync/Backup (eigenes Todo).

**Phase B – Echte Wiedergabezeit + Overlay-Track (umgesetzt 28.12./29.12.2026):**
- **Tracker:** `VideoPlayer.vue` bekommt einen Wiedergabezeit-Akkumulator
  (`playedSeconds`): zählt nur echte Wiedergabe-Deltas bei `playing`
  (Play/Pause/Ende, Seek-Sprünge > ~2 s und Pausen zählen nicht), Reset bei
  Video-/Sessionwechsel; `progress`-Payload liefert zusätzlich
  `watchedSeconds`/`playing`. Kein neuer Storage – Sessionzustand lokal.
- **Overlay-Toolbar (final):** Checkbox bleibt an ihrem Ort in der
  Video-Player-Toolbar (mittig, Icons `mdi-checkbox-blank-outline` /
  `mdi-checkbox-marked-outline`); nur bei aktivem Track erscheint direkt
  daneben eine kleine Pill „● 12:34 · +45 Mastery“. Der Builder-Eintrag
  bleibt in Phase B unverändert. Klick auf die Checkbox öffnet das Menü
  (Follow along/Wissen starten, Erledigt buchen, Verwerfen); am Start wird
  Workout/Mastery vs. Wissen/XP gewählt. Follow-/Workout-Minuten speisen
  Feuer live (1/10/30 Min, Stufe springt sofort, ersetzt alte Stufe, Pause
  >10 Min / 60-Min-Fenster laufen weiter); Wissen zählt nicht für Feuer.
  Heal-Stack ab 10 Min aktiver Wiedergabe bei aktiver Heilung. Fokus-Buff
  für Wissen/XP kommt erst Phase C.
- **Live-Punkte vs. Commit + Summary (28.12.2026):** Während des Tracks
  (Minuten oder Reps) laufen XP/Mastery, Buffs und Trigger **live** mit.
  Erst „Erledigt buchen“ schreibt den Stand in die Statistik (inkl.
  Multiplikator-Snapshot) und zeigt danach eine **Summary-Animation** mit
  allen gesammelten Punkten, Achievements, Buffs usw. – Konzept/Animation
  dafür gibt es noch nicht (eigenes Todo; siehe `TODO.md`).
- **Runtime-Persistenz (29.12.2026 umgesetzt):** `hgc-buff-runtime`
  (Version 1, gerätelokal, kein Sync/Backup) speichert aktive Einträge +
  `healStackDate`; Laden prüft TTL/Buff-IDs, startet Timer neu; Buffs-aus
  leert. Abbruch-Auto-Buchung + 10-s-Undo ist aktiv; Check-all erzeugt eine
  Sammel-Summary mit gemeinsamem Undo.
- **Buchung + Summary (Phase B, final):** Video-Ende oder Stopp bucht
  automatisch (ohne Vorab-Dialog); danach erscheint die Summary als dunkle
  Overlay-Karte mit 1,5-s-Count-up: XP/Mastery gesamt, Level-Ups,
  getriggerte Buffs, Achievements; 10-s-Countdown, Buttons „Rückgängig“ /
  „Schließen“, Reduced-Motion statisch. „Rückgängig“ nutzt einen
  Commit-Snapshot (Marker + vorherige Heilungs-Stufe/Dauer), ruft
  `untrackCheckedVideo` + `revertSkillRewards`, stellt Heal exakt wieder her
  und rechnet Feuer per `registerWorkoutUncheck` neu; „Schließen“ beendet
  nur die Animation, die Buchung bleibt. Abbruch (Video wechseln/schließen):
  in Phase B verwerfen, live getriggerte Buffs bleiben; **später** (Todo)
  automatisch buchen + Summary + 10-s-Rückgängig, damit nichts vergessen
  wird. Reload verwirft den laufenden Live-Stand (Session-only); Session
  halten später prüfen.
- **Buchung:** Beim Beenden/Commit werden die tatsächlich gelaufenen
  Wiedergabe-Minuten (statt Videolänge) gebucht; Multiplikator-Snapshot wie
  Phase A. Die Wahl (Workout/Mastery oder Wissen/XP) passiert **am Anfang**
  vor dem Track-Start; Minuten zählen passend zur Wahl. Workout/Mastery
  aktiviert live Feuer; Wissen/XP soll später automatisch „Fokus“ aktivieren
  (Gegenstück zu Feuer für kognitive Arbeit, eigenes Todo). Checkbox-Icons
  bleiben (`mdi-checkbox-blank-outline` / `mdi-checkbox-marked-outline`);
  Auswahlmenü (Workout/Mastery vs. Wissen/XP) erscheint bei Bedarf, Default
  ist die manuelle Auswahl am Anfang. Automatische Vorauswahl anhand der
  Video-Kategorie erst später (Todo, nicht Phase B). Pause/Seek zählen nicht,
  nur echte `playedSeconds`.

**Achievement-System (später, Entwurf 28.12.2026):** Eigene Erfolge/Meilensteine
getrennt von Buffs (z. B. erste abgeschlossene Einheit, 7 Tage Streak,
100 Reps, 10 Workouts). Werden im Workout-Summary als eigene Sektion
angezeigt und beim „Erledigt buchen“/Commit ausgewertet; Achievement-Daten
noch nicht vorhanden, Konzept/Todo vor Umsetzung ausarbeiten.

**Buff-HUD-Tooltip (Trigger-Historie):** Beim Hover über eine HUD-Kachel
zeigt der Tooltip, wodurch der Buff ausgelöst wurde – je Auslöser mit
Anzahl/Menge und bei Stacking als Zusatzzeile, z. B. bei Heilung:
`1 × 200 kcal` (erste Zeile), `1 × 10 min Workout (gestapelt)` (zweite
Zeile). Die Historie kommt aus den noch aktiven Trigger-Ereignissen der
laufenden Buff-Instanz.

**Kreislauf & Beispiel:** Nach langem Sitzen erscheinen Kratzer (Erschöpfung);
eine Pause mit kurzem Spaziergang bringt grüne Funken und lässt das Rot
verschwinden. Schaden bleibt bewusst sanft und bestraft weder ausgelassene
Workouts noch Essen – Heilung bewertet Mahlzeiten nicht.

**Sichtbarkeit:** Die sieben Einträge stehen auf `/tools-test` unter den
Animationsdesign-Buttons zum Nachschlagen (Effekt, Name, Auslöser, Stufen,
Beispiel). Die Anbindung an Trigger/Engine bleibt offen (`TODO.md`).

---

## C-16 – Workout Builder: Wochenplan (7 Tage, 28.12.2026)

**Ziel:** Eine Woche im Voraus planen: pro Wochentag ein Workout-Template
wählen oder den Tag frei lassen. 2, 3 oder 4 geplante Tage werden
automatisch als „2-/3-/4-Tage-Woche“ erkannt; nicht geplante Tage sind
einfach frei/aus. Kein Zwang, kein Pflicht-Tracking, keine Bestrafung.

**UI / Platzierung:**
- Dünne, einklappbare Leiste als Expansion-Section (`q-expansion-item`-Optik)
  in `WorkoutBuilderPage.vue` **direkt über `<WorkoutTemplates>`**.
  Zugeklappt: Icon `mdi-calendar-week`, Titel „Wochenplan“, rechts Summary
  z. B. „3-Tage-Woche · Mo / Mi / Fr“ + heute-Status („Heute: Push“ oder
  „Heute frei“). Aufgeklappt: 7 Tage Mo–So nebeneinander (mobil umbrechend),
  jeder Tag mit Wochentag, Datum und Template-Chip oder „Frei“.
- Klick auf einen Tag öffnet die Template-Auswahl (bestehende Templates,
  plus „Frei/Aus“); dasselbe Template darf mehrfach vorkommen.
  Heute wird hervorgehoben; ein Button „Heute laden“ lädt das heutige
  Template wie ein Klick in `WorkoutTemplates`. „Woche leeren“ setzt alle
  Tage auf frei. Kein eigenes Template-System, sondern Verweis auf
  bestehende Template-IDs.

**Automatik & Regeln:**
- Geplante Tage zählen (Template gesetzt): 0 = „Kein Wochenplan“,
  1–7 = „N-Tage-Woche“ (z. B. 2/3/4/5) – Label aktualisiert sich live.
- Mo–So, lokale Zeit; ein Tag = ein Template. Wird ein Template gelöscht,
  zeigt der Tag „Template fehlt“ und zählt nicht als geplant.
- Vorerst wiederkehrendes Wochenmuster (`weekday → templateId`), damit
  nicht jede Woche neu geplant werden muss; konkrete Datums-Overrides für
  einzelne Wochen als spätere Erweiterung vorsehen.
- Keine automatischen Buchungen/XP/Statistik-Einträge durch Planung;
  „Heute laden“ startet nur den normalen Builder-Ablauf. Später möglich:
  Hinweis „Heute geplant“ in Dailies/Stats, Erinnerung, Wochenrückblick.

**Daten:** Neuer Key `hgc-workout-week-plan` (Version 1, Sync/Backup):
`{version: 1, days: {mo: templateId|null, di, mi, do, fr, sa, so}, updatedAt}`.
Keine bestehenden Storage-Keys ändern; Template-IDs referenzieren
`storeWorkouts`; Auflösen fehlender IDs abfangen.

**Offene Fragen:** wiederkehrend vs. nur aktuelle Woche (Default-Vorschlag:
wiederkehrend), ob geplante Tage automatisch geladen/erinnert werden,
Anbindung an Dailies/Quest-/Stats-Ziele und später an Glück/Streaks.

---

## C-17 – Wiederverwendbare Klick-Hold-/Hover-Toolbar (29.12.2026)

**Status:** Konzept ausgearbeitet (29.12.2026), nicht umgesetzt. Verweis: `TODO.md` Klick-Hold-Toolbar.

**Ziel:** Einen wiederverwendbaren Icon-Toolbar-Baustein nach dem Vorbild des
Rating-Sterns bauen und im Skilltree zuerst für „Ausklappen“ einsetzen.
Einklappen bleibt ein einzelner Klick; kein Menü/Toolbar nötig.

### Analyse Bestand (Audio-/Video-Bibliothek)

- **Eigene Komponente:** `components/music/MusicRatingStar.vue`; eingebunden in
  `MusicLibraryContent.vue` und `video-library/VideoLibraryContent.vue` direkt in
  der jeweiligen Zeile (nicht in `LibraryRowWrapper.vue` und kein generischer
  Toolbar-Baustein).
- **Geste:** `pointerdown` startet Pointer-Capture und 220-ms-Hold-Timer; hält man
  oder zieht ≥6 px nach links, öffnet `QMenuWrapper` links vom Stern (persistent,
  `no-parent-event`). `pointermove` trifft den Stern unter dem Zeiger per
  `getBoundingClientRect`-Hit-Test inkl. Vorschau; `pointerup` löst den
  getroffenen Wert aus und unterdrückt den Folge-Click (120 ms).
- **Klick:** Ohne Geste toggelt der Hauptstern 0/5; Menüsterne sind bisher nur
  Fallback-Klick. Tooltip gibt es nur am Hauptstern; Menüsterne haben nur
  `aria-label`; Hover öffnet nichts.

### UI/Erlebnis (neue Toolbar)

- **Trigger + Fläche:** Bestehender Skilltree-Chevron bleibt Trigger; Toolbar
  erscheint als kompakte, einzeilige Icon-Leiste (28–32 px Buttons, nur Icons,
  keine Labels/Descriptions) seitlich am Trigger, visuell auf `QMenuWrapper`
  (persistent, `no-parent-event`) und Tooltip auf `QTooltipWrapper` (C-14).
- **PC (Maus):** Hover über dem Trigger öffnet nach kurzer Hover-Absicht
  (~150 ms); Klick auf ein Icon führt aus; zusätzlich funktioniert Halten +
  Ziehen auf ein Icon + Loslassen. Hover auf Icon zeigt nach ~300 ms Tooltip.
- **Android/Touch:** Empfehlung **Tap-Hold + Drag-Release**: ~220–250 ms halten
  öffnet die Toolbar, Finger auf Icon ziehen (Highlight + Tooltip nach 300 ms),
  Loslassen führt aus. Wird ohne Icon losgelassen, bleibt die Toolbar angepinnt
  und ein zweiter Tap führt aus (Fallback für kleine Ziele). Einfacher Tap ohne
  Hold bleibt die Standardaktion; außerhalb/Esc schließt ohne Ausführung.
- **Tooltip:** Nur bei Hover bzw. Tap-Hold auf Icon/Button, Delay ~300 ms,
  Reset beim Icon-Wechsel; kein Tooltip-Spam beim schnellen Durchziehen.
- **Skilltree:** Eingeklappt → Toolbar mit Ausklapp-Optionen (vorhandene Events
  `expand-keep-folded`, `expand-one-level`, `expand-all`, `expand-tree`,
  `expand-folded`); ausgeklappt → Klick klappt direkt ein, keine Toolbar.
  Vorschlag: Kernoptionen als Icons; `foldedDescendants` zunächst über ein
  Overflow-Icon mit bisherigem Listenmenü, damit die Zeile kurz bleibt.
  **Finale Labels/Reihenfolge:** „Eine Ebene ausklappen“, „Ganzen Zweig ausklappen
  (außer manuell zugeklappte)“, „Ganzen Zweig ausklappen“, „Ganzen Tree ausklappen“;

### Technik

- **Neue Komponente (Vorschlag `components/button/HoldDragToolbar.vue`):**
  Trigger-Slot + `items: [{id, icon, label, disabled?, active?}]`, `placement`
  (`left`/`right`/`top`/`bottom`, Auto-Flip am Viewport-Rand), Delay-Props
  (`holdDelay`, `hoverDelay`, `tooltipDelay`), Emits `select(item)`/`open`/`close`;
  kapselt Hover-, Hold-, Drag-, Hit-Test-, Pointer-Capture-, Click-Suppress- und
  Cleanup-Logik (angelehnt an `MusicRatingStar.vue`).
- **Einbindung:** `NodeBranchControls.vue` bindet Toolbar für den eingeklappten
  Zustand ein; `SkillExpandMenu.vue` bleibt zunächst für Fold-Einzelitems/Overflow
  oder wird später ersetzt. Die bestehenden Expand-Handler in `SkillTree.vue`
  bleiben unverändert (inkl. Undo-Historie).
- **Guards/Risiken:** `touch-action: none` am Trigger, Primary-Button-Guard,
  Pointer-Capture, Listener/Timer bei Unmount/blur/Esc aufräumen; kein
  Text-Select/Kontextmenü; Toolbar darf Canvas-Pan/Drag/Doppel-/Triple-Click
  nicht stören; Hover-zu-Toolbar-Übergang braucht kurze Grace-Zeit; reduzierte
  Bewegung respektieren; Tooltips nur ARIA-Ergänzung, `aria-label` bleibt.
  Keine Storage-/Datenmodell-Änderung.

### Offene Fragen (C-17)

1. Android: Hybrid (Tap-Hold + Drag-Release, Release ohne Icon pinnt Toolbar für
   zweiten Tap) umsetzen? Vorschlag: ja.
2. Einfacher Klick auf eingeklappten Chevron: direkt Standard ausklappen
   (Vorschlag) oder weiter Menü/Toolbar öffnen?
3. Fold-Einzelitems: Overflow-Icon mit bisherigem Listenmenü (Vorschlag) oder
   alle als eigene Icons in der Toolbar?
4. `MusicRatingStar.vue` später ebenfalls auf den generischen Baustein
   umstellen oder zunächst unverändert lassen? Vorschlag: separat später.

---

## C-18 – Nutrition-Gamification: Kalorien-XP & Heilungs-Buff (29.12.2026)

**Status:** 🚧 N1 (Kalorien-XP) + N2-Kern (Heilungs-Buff +
Eintrags-Feedback-Animation HE1/HE1+2) umgesetzt 29.12.2026; Statuszeile/
HUD-Historie/Polish offen.
**Reihenfolge:** 1) XP aus Kalorien, 2) Heilungs-Buff + Eintrags-Feedback-Animation aus Kalorien.
**Ziel:** Der Nutrition-Tracker bekommt dieselbe Gamification wie der Workout
Builder: Eintragen von Essen gibt Charakter-XP nach Kalorien und speist den
Heilungs-Buff (Versorgen). Manuelle Video-/Skilltree-Tracker bleiben geparkt.

### Ist-Stand (geprüft)

- `hgc-nutrition` speichert Tage mit `food`-/`recipe`-Einträgen (`grams`,
  Rezept-Snapshot), `target.calories` (Tagesziel) und eigene Foods; Tageswerte
  kommen über `storeNutrition.getTotals()` (BLS-/Recipe-Kalorien asynchron).
- Charakter-XP wird in `useCharacterStats` abgeleitet; Ernährung zählt dort
  aktuell über `foodReps` (Portionsstaffel) und `recipes` (Minuten) – **nicht**
  über Kalorien. `todayMetrics.collectCharacterXpToday` und
  `useCharacterHistory` spiegeln dieselbe Formel.
- Buff-Runtime (`storeBuffRuntime`, `hgc-buff-runtime`, device-lokal) +
  Katalog enthalten Heilungsstufen: `heal-well` (45 Min), `heal-rays` (90 Min),
  `heal-dawn` (3 h), Kategorie „Heilung“; `BuffRuntimeLayer` rendert die
  `HealOverlay`-Animationen/HUD automatisch. `buffAnimationsEnabled` ist der
  globale Schalter; ohne ihn bleibt die Runtime leer.
- Workout-Seite nutzt Heilung bereits: Workout ≥ 10 Min erhöht eine aktive
  Heilung +1 Stufe (max. 1×/Tag, `healStackDate`); noch keine
  Nutrition-Trigger-Logik vorhanden.

### Teil 1 – XP aus Kalorien (zuerst)

**Idee & Formel**

- Neue Währung bleibt **Charakter-XP** (universelle Basispunkte), keine
  Skill-/Mastery-Verknüpfung in dieser Phase.
- Vorschlag: **1 XP pro 10 kcal**, auf den Eintrag gerundet:
  `xp = Math.round(kcal / 10)` (Beispiele: 100 kcal = 10 XP, 500 kcal = 50 XP,
  2000 kcal = 200 XP). Einträge mit 0/fehlenden Kalorien geben 0 XP.
- XP hängt nur an den Kalorien des Eintrags, nicht am Tagesziel; Rezepte und
  Lebensmittel gleich behandeln.

**UI/Erlebnis**

- Nach positivem Eintragen zeigt die bestehende XP-Animation am Auslöser
  (`useSkillTrackingFeedback` → `FloatingRewardLayer`) `+X XP`; die bisherige
  Toast-Meldung bleibt.
- Eintragszeile kann dezent `+X XP` als Chip zeigen (optional), Tageskopf
  optional „heute +X XP“.
- Bearbeiten mit positiver Differenz zeigt die Differenz (`+X XP`); Kürzen/
  Löschen nimmt XP still zurück (keine negative Animation).

**Daten & Technik**

- **Snapshot am Eintrag:** `kcal` (Integer) und `xp` (Integer) optional am
  `food`-/`recipe`-Eintrag in `hgc-nutrition` speichern. Kein neuer Storage-Key,
  Schema bleibt rückwärtskompatibel (Sync/Backup tragen Felder automatisch).
- Zentraler reiner Helfer (z. B. `services/nutrition/nutritionRewards.js`):
  `caloriesToXp(kcal)`, `resolveEntryCalories(entry, foods)`,
  `refreshEntryRewards(entry, foods)`; von allen Mutationswegen aufrufen:
  `addEntry`, `addRecipeEntry`, `updateEntry` (Gramm), Rezept-Zutaten ändern,
  `removeEntry`, `resetDay`. Bei Recipe-Einträgen Kalorien aus Snapshot-Zutaten
  skalieren.
- Statistik: `useCharacterStats` ersetzt für neue Einträge `foodReps`/`recipes`
  durch eine Quelle „Ernährung (Kalorien-XP)“ (Summe `entry.xp`); gleiche Summe
  in `collectCharacterXpToday` und `useCharacterHistory`. Alte Einträge ohne
  `xp` behalten per Fallback die bisherige Portions-/Rezept-Formel (pro Eintrag
  genau eine Regel, keine Doppelzählung). `SystemMapPage`-Formel entsprechend
  nachziehen.
- Keine doppelte Buchung: Ein Eintrag zählt einmal (Snapshot); Bearbeiten
  ersetzt den Snapshot atomar.

**Guards/Risiken**

- Kalorien/Snapshot fehlen (alter Eintrag, unbekanntes Food, Rezept gelöscht):
  Fallback-Formel bzw. 0 XP, niemals doppelte Buchung.
- Kalorien über Tagesziel: XP bleibt zunächst an kcal gekoppelt (offene Frage
  Cap); kein Mastery, keine Buffs in Teil 1.
- Snapshot macht Alt-Tage stabil gegenüber Katalogänderungen; beim Sync werden
  die Felder mitübertragen. Heutige Anzeige nutzt weiterhin Live-Kalorien.

### Teil 2 – Heilungs-Buff & Animation aus Kalorien (danach)

**Idee & Stufen**

- Heilung koppelt an die **heutigen** Kalorien relativ zu
  `target.calories` (nur wenn Tagesziel > 0):
  - Stufe 1 ab **5 %** → `heal-well`, 45 Min
  - Stufe 2 ab **15 %** → `heal-rays`, 90 Min
  - Stufe 3 ab **30 %** → `heal-dawn`, 180 Min
- Jede Mahlzeit mit positivem Kalorienzuwachs aktiviert/refresht die
  passende Stufe; höhere Stufe ersetzt die niedrigere. Vergangene/ausgewählte
  andere Tage triggern keinen Live-Buff (XP dort ja).

**UI/Erlebnis**

- Neue/erhöhte Heilung: bestehende `HealOverlay`-Animation läuft über
  `BuffRuntimeLayer` (Stufen-Variante), HUD-Kachel erscheint/wechselt mit Boom.
  Nutrition-Tracker zeigt zusätzlich eine kompakte Statuszeile/Progress:
  „Heilung Stufe 2 · noch X kcal bis Stufe 3 · Restzeit Y Min“.
- Gleiche Stufe erneut: Dauer wird refresht, aber nur dezenter HUD-Puls statt
  voller Screen-Animation (kein Spam bei vielen kleinen Einträgen).
- `prefers-reduced-motion`: statische HUD-/Textanzeige, keine Overlay-Animation.
- Optional HUD-Tooltip-Historie („1 × 200 kcal“, „Workout +1 Stufe“) wie im
  Buff-Konzept C-15.

**Daten & Technik**

- Neuer Bridge-Service `services/buffs/nutritionBuffBridge.js` (analog
  `workoutBuffBridge.js`): wird nach jeder lokalen Nutrition-Mutation mit
  `{dateKey, kcalBefore, kcalAfter}` aufgerufen (zentral in der Nutrition-Page/
  Mutation, inkl. Rezept-Zutaten); keine neue Persistenz, Runtime bleibt
  `hgc-buff-runtime`.
- Trigger nur bei `dateKey === today` und `kcalAfter > kcalBefore`; Stage aus
  `kcalAfter / target.calories`; `runtime.activate(stageId, {durationMs,
  source:'nutrition', triggerKey:'nutrition:'+dateKey})`.
- Reduzieren/Löschen/Reset am heutigen Tag: Basis-Stufe neu berechnen; Stufe
  absenken bzw. bei < 5 % deaktivieren (nicht rückwirkend, aber aktueller Tag
  folgt den Einträgen). Bei gleicher/gesunkener Stufe keine Dauer verlängern.
- **Workout-Stack:** Basis = Kalorien-Stufe; effektive Stufe =
  `min(3, basis + 1)` solange heute gestapelt und Basis > 0; nach Wegfall der
  Basis (z. B. Eintrag gelöscht) muss der Stack sauber neu bewertet werden.
- Reload/Sync/Import/Seitenwechsel dürfen den Buff nicht neu auslösen – nur
  die TTL in `hgc-buff-runtime` läuft weiter; keine Trigger aus abgeleiteten
  Totals beim Laden.

**Guards/Risiken**

- `buffAnimationsEnabled === false`: keine Runtime-Einträge/Animationen; Bridge
  ist no-op, bestehende Runtime leert wie bisher.
- `target.calories <= 0` oder fehlende Kalorien: kein Heilungs-Trigger, Hinweis
  im UI (Tagesziel setzen); XP läuft trotzdem nach kcal.
- Kein Doppel-Trigger durch Sync/Reload, Statistik-Navigation oder
  Tageswechsel; nur lokale Mutationen am heutigen Tag.
- Snack-Spam: gleiche-Stufe-Refresh verlängert, animiert aber nur dezent;
  optional Mindest-Kalorien/„Mahlzeit“-Regel offen.
- Heilung bleibt „sanft“ (keine Bestrafung); Schaden/Erschöpfung über Kalorien
  ist nicht Teil dieses Konzepts.

### Teil 3 – Eintrags-Feedback-Animation (zusätzlich zu XP & Buff)

**Idee (29.12.2026 ergänzt, Regel abgestimmt):** Jeder gespeicherte
Nutrition-Eintrag gibt neben dem XP-Float (`+X XP`) ein kurzes
Heilungs-Feedback als Animation – unabhängig davon, ob dadurch ein
Heilungs-Buff startet/steigt. Vorerst nur zwei Varianten:

- **HE1 (`neon`)** – kleines Heilungs-Feedback, **immer pro Food-Eintrag**
  (normales Lebensmittel) mit Kalorien > 0, unabhängig von Buff-Stufe/
  Tagesziel.
- **HE1+2 (`neon-aqua`)** – größeres Heilungs-Feedback **pro Rezept-Eintrag**
  (angelegtes Ganzes/Meal), ebenfalls unabhängig von kcal/Buff.
- **Entschieden (29.12.2026):** Keine kcal-Schwelle für einzelne Foods
  (einzelne Zutaten erreichen selten 20 % Tagesziel; Rezepte decken das Meal
  ab). Keine Timer-Regel (3 Einträge/Stunde o. ä.). Pro Eintrag genau **eine**
  Variante: Rezept → HE1+2, sonst HE1.

**Regeln**

- Pro neuem Eintrag oder positiver Gramm-Erhöhung genau ein kurzes Feedback
  (keine Animation bei Kürzen/Löschen/Reset, kein Reload-/Sync-Replay).
- Unabhängig vom Buff-Overlay (`BuffRuntimeLayer`): Buff-Animation bleibt
  Neu-/Hochstufung vorbehalten; das Eintrags-Feedback ist eine kurze,
  leichtere Schicht (Queue/Spam-Schutz, z. B. schnelles Nachfeuern nicht
  stapeln).
- Schalter: respektiert `buffAnimationsEnabled`; bei
  `prefers-reduced-motion` nur statischer XP-/Kurzhinweis.
- Schwellen/HE-Varianten als Konstanten im Nutrition-Feedback-Service, später
  konfigurierbar.

### Entschieden (29.12.2026)

- **XP:** `1 XP / 10 kcal`, **ohne Cap** (auch über Tagesziel); Snapshot am
  Eintrag; Legacy-Fallback wie vorgeschlagen (Portions-/Rezeptformel für alte
  Einträge ohne `xp`), sofern nichts anderes entschieden wird.
- **Heilung:** Kürzen/Löschen/Reset senkt bzw. deaktiviert den Heilungs-Buff
  sofort (wie Workout-Uncheck; zurückgenommene Kalorien zählen nicht mehr);
  jeder positive Eintrag refresht/aktualisiert die passende Stufe; gleiche
  Stufe = dezenter HUD-Puls (kein Vollbild-Spam).
- **Eintrags-Feedback:** HE1 pro Food-Eintrag, HE1+2 pro Rezept; keine
  kcal-/Timer-Hochstufung.
- **Über Mitternacht:** Heilung läuft über TTL normal aus (kein Tages-Reset-
  Zwang).

### Offene Fragen (C-18)

1. Alte Einträge ohne Snapshot: Fallback-Portionsformel (umgesetzt als
   Default) oder einmalige Kalorien-Nachberechnung?
2. Verknüpfung zu Skilltree (z. B. „Rezepte“-Skill) – als Todo geparkt.
3. Schnelle Mehrfach-Einträge: gelöst durch überlagernde
   HE1/HE1+2-Schichten (max. 12) statt Ersetzen.
4. HUD-Trigger-Historie („1 × 200 kcal“) – Todo für N2-Polish.

### Umsetzungsphasen (Vorschlag)

- **N1 – Kalorien-XP:** Helper + Snapshots in Store-Mutationen, Statistik/
  Heute/History/SystemMap, XP-Animation, Legacy-Fallback, Doku/Guards.
- **N2 – Heilungs-Buff:** Bridge + Runtime-Trigger/Recompute/Stack-Guard,
  Heal-Animation/Refresh-Regel, Nutrition-Statuszeile, Doku/Guards.
- **N3 – Polish:** HUD-Historie, Tages-/Meal-Feinschliff, optionale Raten/
  Caps; manuelle Video-/Skilltree-Tracker bleiben separat geparkt.

### Umsetzung N1 (29.12.2026)

- **Service:** `services/nutrition/nutritionRewards.js` (`caloriesToXp`,
  `resolveEntryCalories`, `applyEntryNutritionRewards`, `entrySnapshotXp`,
  `foodPortionReps`); `1 XP/10 kcal`, Snapshot-Felder `kcal`/`xp` am Eintrag.
- **Store:** `storeNutrition` setzt/aktualisiert Snapshots bei `addEntry`,
  `addRecipeEntry`, `updateEntry`, `setRecipeEntryIngredients`; Löschen/Reset
  entfernt sie mit dem Eintrag. Kein neuer Storage-Key.
- **Statistik:** `useCharacterStats` neue Quelle „Ernährung (Kalorien-XP)“
  (Ersatz für neue Einträge, Altbestand ohne `xp` fällt auf die bisherige
  Portions-/Rezeptformel zurück); `todayMetrics` und `useCharacterHistory`
  ziehen mit; `SystemMapPage`-Formel/Breakdown ergänzt.
- **Feedback:** `NutritionPage` zeigt beim Hinzufügen und bei positiver
  Gramm-/Zutatendifferenz `+X XP` über `useSkillTrackingFeedback`
  (`FloatingRewardLayer`); Kürzen/Löschen ohne negative Animation.
- **N2-Umsetzung (29.12.2026):** `services/buffs/nutritionBuffBridge.js`
  (`healStageForCalories` 5/15/30 %, `syncHealBuffFromNutrition`) aktiviert/
  refresht/stuft `heal-well`/`heal-rays`/`heal-dawn` (45/90/180 Min) über
  `storeBuffRuntime`; Kürzen/Löschen/Reset stuft sofort zurück/deaktiviert
  (Workout-Stack-Bonus via `healStackDate` berücksichtigt); nur heutige lokale
  Mutationen, kein Reload-/Sync-Trigger. `NutritionPage` ruft die Bridge nach
  Add/Update/Löschen/Reset/Rezeptzutaten auf und zeigt Eintrags-Feedback:
  HE1 (`neon`) pro Food, HE1+2 (`neon-aqua`) pro Rezept (4 s, letzter Eintrag
  gewinnt, `buffAnimationsEnabled` + Reduced-Motion-Guard). Buff-Overlay/HUD
  laufen über die bestehende globale `BuffRuntimeLayer`.
- **Offen (N2-Polish):** Nutrition-Statuszeile/Progress bis zur nächsten
  Stufe, HUD-Trigger-Historie; optionale große-Food-Regel bewusst nicht.

**Todo-Verweis:** `TODO.md` → „Nächster Fokus – Nutrition-Gamification“.

---

## C-19 – Storyline „Real Life HUD“: Spieler-HUD mit Keybind-Leisten (29.12.2026)

**Status:** 📝 Konzept (Feature-Idee für später), 29.12.2026 – nicht umgesetzt.
**Ziel:** Die Storyline bekommt eine zweite, umschaltbare Ansicht
(„Real Life HUD“): statt reiner Schnellstart-Buttons eine WoW-artige
Aktions-/Navigationsleiste unten und rechts, komplett mit Keybinds. Der
User kann Alltag direkt über das HUD tracken (essen, gehen, Rad fahren,
Workout …), bekommt XP/Buffs/Animationen und kann Werkzeuge per Taste
öffnen – Storyline wird zur zentralen Kommandozentrale.

### UI/Erlebnis

- **Umschalter:** `BtnTabs`/Toggle in der Storyline (Header oder Settings)
  „Klassisch ↔ Real Life HUD“; klassische Ansicht bleibt unverändert.
  Empfehlung: zuerst nur innerhalb der Storyline-Seite, später optional
  global über den MainLayout-Rahmen.
- **HUD-Layout (Storyline):**
  - Mitte: bestehender Storyline-Verlauf/Feed (unverändert) mit
    dezenten Aktions-Einträgen („Walk · +1 Min“, „+20 XP“, Buff-Hinweis).
  - **Unten: Aktionsleiste (max. 10 Slots)** – „Do“-Slots für direktes
    Tracken/Kurzkommandos, WoW-artig mit Icon, Keybind-Badge, gedrückter
    Animation, Zähler/Counter (z. B. 10 × W = 10 Min), Cooldown/Buff-Glow.
  - **Rechts: Navigationsleiste (max. 10 Slots)** – „Go“-Slots für
    Seiten/Tools (Video Library, Audio Library, Journal, File Links,
    Profil, Home, Workout Builder, Nutrition, Statistik …).
  - Optional oben/über dem Feed: kompakte Statusleiste (Level/XP/Buffs),
    bestehende Buff-HUD bleibt global sichtbar; XP/Buff-Animationen
    (FloatingRewards, BuffRuntimeLayer) werden bewusst mitgenutzt.
- **Slot-Defaults (Vorschlag, frei belegbar/umbindbar):**
  - Unten: `E` Eat (Nutrition quick-add), `W` Walk, `C` Cycle, `R` Run,
    `T` Train, `H` Hike, `D` Drive, `B` Workout, `S` Sleep, `L` Learn/Focus.
  - Rechts: `V` Video Library, `A` Audio Library, `J` Journal,
    `F` File Links, `P` Profil, `O` Home, `K` Workout Builder,
    `N` Nutrition, `I` Statistik, `U` Challenges/Tools.
  - Wichtig: `W` = Walk-Beispiel (10× drücken → 10 Min), `J` = Journal;
    finale Belegung/Defaults werden im Keymap-Konzept geklärt.
- **Presse-Feedback:** kurzer Icon-Bounce + Zähler-Bubble am Slot
  (`+1 Min` / `10 Min`), XP-Float am Slot (`useSkillTrackingFeedback`),
  Buff-Animation über bestehende Layer; Tastatur-Key-Hinweis im Tooltip.
- **Mobile/Touch:** untere Leiste horizontal scrollbar/2-reihig, rechte
  Leiste als einklappbarer Drawer/Seitenstreifen; Tap = Aktion, langer
  Druck = Slot-Menü/Alternativen (z. B. 5 Min); Vibration optional.

### Interaktion & Keybinds

- **Keybind-Layer:** nutzt den bestehenden `keybindService`
  (`registerKeybind`), dynamisch aus der HUD-Konfiguration generiert.
  Aktiv nur, wenn HUD-Ansicht aktiv und kein Input/Dialog/Menü offen
  (`allowInInput/Dialog/Menu: false`), `ignoreRepeat: true` für
  Mehrfach-Press-Aktionen (Halten erzeugt keine Flut). Konfliktprüfung/
  Warnung bei belegten Kombinationen; HUD-Keymap im Keybind-Hilfe-Dialog
  sichtbar.
- **Mehrfach-Press / Batch-Tracking:** `W` 10× = +10 Min Walk:
  - jeder bewusste Press erhöht lokalen Zähler (+1 Min Standard; optional
    `Shift` = 5 Min oder konfigurierbarer Schritt);
  - nach kurzer Idle-Zeit (z. B. 2–5 s) oder Slot-/Seitenwechsel wird
    **ein** Aktivitäts-Eintrag über die zentrale Track-Funktion gebucht
    (`hgc-activities`, `kind:'walk'`, `durationSeconds`);
  - sichtbarer Zähler + „Rückgängig“-Pill für den letzten Batch; kein
    Eintrag pro Einzelpress (weniger Spam/Statistik-Rauschen);
  - pro Slot definierbar: `repeatable` (Walk/Cycle/Run/Train/Hike/Drive)
    vs. `instant` (Eat öffnet Quick-Add, Sleep öffnet Sleep-Tracker,
    Workout startet/öffnet Builder, Navigation pusht Route).
- **Zentrale Aktionen:** Ein gemeinsamer Action-Registry/Service
  (`data/storylineHudActions.js` + `services/hud/hudActions.js` oder
  ähnlich) kapselt alle Handler und ruft bestehende Stores/Services auf
  (Nutrition, Activities, Workout, Sleep, Router, Skilltree). Storyline-
  Intents, Quick-Buttons und HUD nutzen dieselben Funktionen – keine
  doppelte Tracking-Logik. Buffs/XP/Heilung greifen automatisch über die
  bestehenden Bridges (z. B. Nutrition-XP/Heilung aus C-18).

### Technik & Daten

- **UI-Bausteine:** `StorylineHud.vue` (Layout), `HudActionBar.vue`
  (unten, 10 Slots), `HudNavRail.vue` (rechts, 10 Slots), `HudSlot.vue`
  (Icon, Badge, Zähler, Tooltip, Edit-/Slot-Menü, Animation); HUD-Ansicht
  in `StorylinePage` über `layoutMode`/Boolean umschalten; klassischer
  Verlauf/Composer bleibt dieselbe Basis.
- **Konfiguration:** Slot-Belegung + Keybinds max. 10/10, leere Slots
  erlaubt, Edit-Modus (Picker aus Registry, Key-Capture, Reset auf
  Default). Empfehlung: gerätespezifisch in `hgc-config` (UI-Präferenz,
  kein Sync) oder im Storyline-Store; endgültige Ablage offen.
- **Persistenz bestehender Daten:** keine neuen Storage-Keys nötig;
  Track-Aktionen schreiben in die vorhandenen Stores; HUD-Zustand
  (Zähler/Undo) bleibt Session-lokal.
- **Bestehende Ansichten:** klassische Storyline-Schnellzugriffe bleiben
  in der klassischen Ansicht erhalten; im HUD-Modus werden sie durch
  die Leisten ersetzt/ausgeblendet; Settings-Menü bekommt HUD-Abschnitt.

### Phasen (Vorschlag)

- **H1 – Grundgerüst:** Umschalter „Klassisch/HUD“, starre untere/obere
  Beispiel-Belegung, Navigation per Klick/Keybind, einfache
  Repeat-Aktionen (`W` Walk → 10 Min Batch) über zentrale Function,
  Zähler + Undo, klassische Ansicht unangetastet.
- **H2 – Konfiguration & Ausbau:** Edit-Modus (Slot-Picker, Key-Capture,
  Reset), Eat-Quick-Add, Sleep/Workout/Focus/Navigation, XP-/Buff-/
  Heal-Animationen am Slot, Storyline-Feed-Einträge, Mobile-Layout.
- **H3 – HUD-Shell:** optionale globale HUD-Leisten außerhalb der
  Storyline, Status-/Buff-Leisten, mehr Tool-Slots, ggf. Ausblenden
  klassischer Tools/Navigation („alles über HUD + Storyline-Historie“).

### Guards/Risiken

- Keybinds dürfen Texteingaben, Dialoge, Menüs, Player-Shortcuts und
  bestehende Skilltree-Keybinds nicht kapern; nur im aktiven HUD-Modus,
  Konfliktcheck, `ignoreRepeat`; keine Aktion bei geöffnetem Dialog.
- Doppelbuchung vermeiden: Batching/Idle-Commit, Undo, keine parallele
  Buchung über Quick-Button und HUD; zentrale Handler.
- Track-Aktionen müssen bestehende Guards respektieren (z. B. keine
  Heilung ohne Tagesziel, `buffAnimationsEnabled`, Sync/Reload-Trigger).
- Fehlkonfiguration (gleiche Taste doppelt, Slot leer, gelöschte Seite)
  sauber abfangen; Defaults zurücksetzbar; Touch/kleine Screens ohne
  Überlappung mit Composer/Buff-HUD.
- Kein Zwang: klassische Ansicht bleibt komplett funktionsfähig; HUD ist
  Option, kein Ersatz für bestehende Tools/ToolsPage.

### Offene Fragen (C-19)

1. Umschalter nur in der Storyline oder global (Header/Quick-Settings)?
   Persistenz gerätespezifisch (`hgc-config`) oder im Storyline-Store?
2. Sollen die Leisten in H1 nur in der Storyline sichtbar sein oder
   sofort global über `MainLayout`?
3. Finale Default-Belegung (10 unten/10 rechts) und Tastenkonflikte;
   sollen Tasten frei umbelegbar sein, inkl. Modifier (Shift+W = 5 Min)?
4. Batch-Fenster/Verhalten: Idle 2–5 s, ein Eintrag pro Batch; Undo nur
   letzter Batch oder Verlauf? Maximale Presses/Minute?
5. Welche Slots sind „instant“ (Eat/Sleep/Workout/Navigation) und welche
   „repeatable“ (Walk/Cycle/Run/Train/Hike/Drive)? Standard-Schritt +1 Min
   bestätigen?
6. Sollen Aktionen automatisch Storyline-Feed-Einträge erzeugen (z. B.
   „Walk +10 Min“) oder nur XP/Buffs/Toast?
7. Eat-Slot: direkt Compact-Dialog (Suche + Menge) oder Navigation zur
   Nutrition-Page? `J` Journal nur Navigation oder auch letzte Einträge?
8. HUD-Statusleiste (XP/Level/Buffs) in H1 nötig oder später?
9. Mobile: untere Leiste scrollbar vs. 2 Reihen; rechte Leiste Drawer?
10. Langfristig klassische Tools ausblenden (HUD als Haupt-Shell) oder
    immer als Alternative zugänglich lassen?

**Todo-Verweis:** `TODO.md` → „Feature-Idee – Storyline Real Life HUD (später)“.

---

## C-20 – Nutrition-Datenloading: schnell öffnen statt Katalog-Blockade (29.12.2026)

**Status:** ✅ Konzept 29.12.2026, 30.12.2026 in zwei Phasen geteilt;
**Phase 1 (Generelles Loading) und Phase 2 (Suchfeld/Autocomplete) umgesetzt
am 30.12.2026.**
**Ziel:** Der Nutrition-Tracker soll beim Öffnen sofort bedienbar sein und nicht
am Laden/Parsen des BLS-Katalogs oder an Suche/Mikro-Berechnungen hängen.

### Ist-Stand – Generelles Loading (geprüft)

- `NutritionPage.onMounted` wartet sequenziell: `store.loadStore()` →
  `store.loadCatalog()` (lädt `nutrition-index.json` ~0,9 MB **und**
  `nutrition-catalog.json` ~12,7 MB unkomprimiert / ~2,5 MB gzip, parst JSON
  und baut die Foods-Map) → `refreshTotals()`.
- `refreshTotals()` berechnet **immer** `getTotals()` und
  `getMicronutrientTotals()` (27 Mikros × alle Einträge/Zutaten), obwohl die
  Mikro-Liste eingeklappt ist, und läuft danach sequenziell durch
  `cacheFoods()` (`await store.getFood()` je ID).
- `loadCatalog()` lädt Index und vollen Katalog auch dann komplett, wenn nur
  ein einzelner Tag/Eintrag oder die Suche gebraucht wird; alle Shards/Dateien
  hängen am selben Seiten-Start.
- Entry-Template berechnet Nährwerte mehrfach pro Zeile über `foodCache`
  (reaktiv); viele Rezepte/Zutaten verstärken Re-Renders.

### Ist-Stand – Suchfeld/Autocomplete (geprüft)

- `NutritionPage` nutzt `q-select` mit `use-input`, `input-debounce="200"`,
  `:options="searchResults"` (auf 40 begrenzt), `:loading="searchLoading"`;
  `@filter="onFilter"` ruft `runSearch(query).finally(update)`.
- `runSearch('')` über `onSearchFocus()` (leeres Feld) ruft `store.searchAll('')`
  → `searchNutritionFoods` → `getCorpus(foods)` baut bereits bei leerer Suche
  den kompletten Such-Corpus für ~7.140 Foods synchron auf, obwohl nur Pins
  gebraucht werden. Der erste Fokus/Tastendruck blockiert den Main-Thread.
- `store.searchAll` wartet auf `loadIndex()` (aktuell an `loadCatalog`
  gekoppelt) und durchsucht danach synchron Rezepte, Custom-Foods und den
  kompletten BLS-Index (Normalisierung, Wortgruppen, Synonyme, Ranking) –
  alles auf dem Main-Thread; `searchLoading` kann währenddessen nicht sauber
  rendern.
- `searchRequestId` verwirft nur veraltete Antworten nach Ende der Suche;
  laufende Sucharbeit wird nicht abgebrochen. Einzelzeichen-Suche liefert []
  (Sonderfall); Enter (`addFirstSearchResult`) wartet auf `searchResultsQuery`
  und sucht ggf. synchron nach.
- Suche ist damit aktuell von vollständigem Katalog-Load, Main-Thread-CPU und
  mehreren `searchAll`-Teilsuchen (Rezepte/Custom/BLS) abhängig.

### Phase 1 – Generelles Loading optimieren

**Ziel:** Diary first, Katalog nur so weit/lazy wie nötig, keine unnötigen
Mikro-/Sequenz-Kosten; Seite sofort bedienbar und ehrlich beim Nachladen.

1. **Diary first:** `onMounted` rendert zuerst `loadStore()` + Einträge,
   Tagesziel und vorhandene `kcal`/`xp`-Snapshots; `loadCatalog()`/Index/
   Shards laufen danach asynchron ohne blockierendes `await` vor dem ersten
   sinnvollen Bild. Katalogabhängige Werte zeigen dezente Ladezustände.
2. **Index von Nährwerten trennen:** `nutrition-index.json` (~0,9 MB) wird
   separat/bei Bedarf geladen (Basis für Suche, Pins, Namen).
   `nutrition-catalog.json` (~12,7 MB) wird per Build-Skript
   `build-nutrition-catalog.mjs` in kleine Shards (z. B. 16–32 Hash-/Gruppen-
   Buckets) + `nutrition-catalog-manifest.json` gesplittet.
3. **Shards lazy pro Bedarf:** `nutritionCatalogService` bekommt
   `loadShard(id)`/`loadFoodsFor(ids)`/`ensureFoods(ids)` mit In-Flight-
   Promise-Map und versionsgebundenem IDB-Cache (bestehender `catalogCache`,
   kein neuer Storage-Key). Geladen werden nur Shards für sichtbare
   Tages-Einträge/Rezeptzutaten und das ausgewählte/gesuchte Food; nicht
   benötigte IDs bleiben Platzhalter bis zum Eintreffen. `loadFood(id)` /
   `getCachedFood(id)` bleiben als Wrapper; Voll-`loadFoods()` nur noch
   Legacy/Fallback.
4. **Totals & Mikros entkoppeln:** `refreshTotals()` berechnet nur kcal/Makros
   (aus geladenen Shards/Snapshots); `getMicronutrientTotals()` erst beim
   Aufklappen `showMicronutrients`, gecacht pro Tag/Änderung. `cacheFoods`
   löst synchron aus geladenen Shards/Custom-Foods auf (oder ein Batch-
   Promise) statt sequenzieller `await store.getFood()`-Schleife; Entry-
   Nährwerte als vorbereitete Zeilenwerte cachen statt mehrfach im Template.
5. **UX/Fehler/Messung:** Fehlende Shards/Katalogfehler pro Zeile/Bereich mit
   Retry und Hinweis (keine stillen 0-Werte); Offline ohne Cache zeigt
   sauberen Fallback; Performance-Marks: Ziel interaktiv < 100 ms nach
   `loadStore`, keine Long Tasks > 50 ms beim Öffnen. Optional Idle-Prefetch
   einer kleinen Prioritätsliste (heutige Einträge/zuletzt) nach First Paint.

### Umsetzung Phase 1 (30.12.2026)

- **Build/Daten:** `build-nutrition-catalog.mjs` erzeugt statt des 12,7-MB-
  Monolithen `nutrition-catalog-manifest.json`, `nutrition-nutrients.json`
  und 32 deterministische `nutrition-shard-00…31.json` (FNV-1a-32 der ID,
  gemeinsame Logik in `nutritionShard.js`, ca. 365–442 KB raw pro Shard);
  `nutrition-catalog.json` wird nicht mehr ausgeliefert/entfernt.
- **Service:** `nutritionCatalogService.js` trennt `loadIndex()` /
  `loadManifest()` / `loadNutrients()`; `loadShard()`, `loadFoodsFor(ids)` /
  `ensureFoods(ids)` laden nur benötigte Buckets mit In-Flight-Dedup,
  maximal 4 parallelen Requests, versionsgebundenem IDB-Cache (`shard-N`,
  bestehender `catalogCache`, neues `removeCache` räumt den alten
  `catalog`-Monolithen auf) und klaren Fehlern/Retry. `loadFood(id)` und
  `loadFoods()` bleiben als Wrapper bzw. Legacy-Fallback kompatibel.
- **Store:** `loadCatalog()` lädt nur Index + Manifest; `ensureFoods(ids)`,
  `getLoadedFood(id)`, `getLoadedTotals(dateKey)` und
  `foodCatalogRevision` sind neu. `getTotals`/`getDailyTotals`/Mikros laden
  nur die Shards der jeweiligen Einträge (gebündelt) und werfen bei
  Shard-Fehlern statt stiller 0-Werte; `getDailyMicronutrientTotals` lädt
  Nährstoff-Dictionary + Shards einmal für den ganzen Zeitraum.
- **NutritionPage:** Diary first (`loadStore` → Einträge/Ziele/Snapshots →
  `applyLoadedTotals`), Index/Manifest/Shards asynchron danach; `refreshTotals`
  nur kcal/Makros, Mikros erst beim Aufklappen (Cache pro Tag +
  Eintrags-/Revisions-Signatur, Lade-/Fehlerzustand + Retry); vorbereitete
  `entryRows` statt wiederholter Template-Berechnung; `cacheFoods` entfernt;
  Lade-/Fehlerzustände mit Retry pro Zeile/Bereich und im Add-Panel;
  `NutritionRecipeDialog` lädt Zutaten-Shards gebündelt; Performance-Marks
  (`nutrition:mount-start`, `diary-*`, `catalog-ready`, `entries-ready`,
  `micronutrients-ready`) + Measures.
- **Guards:** Eintrags-Mutationen (Add, Gramm, Rezeptzutaten) laden fehlende
  Shards vor der Snapshot-/kcal-Neuberechnung; Custom-Foods bleiben sofort
  auflösbar; Fehler blockieren keine stillen 0-Anzeigen; alte Katalog-/
  Referenz-Prüfskripte auf `nutrition-nutrients.json` umgestellt.

### Phase 2 – Suchfeld/Autocomplete Loading optimieren

**Ziel:** Tippen/Fokus im Suchfeld blockiert nie den Main-Thread; Suche
startet mit Index, nicht mit vollem Katalog; Spinner/Ergebnisse erscheinen
sofort und nur die letzte Anfrage gewinnt.

1. **Index früh, unabhängig vom Vollkatalog:** Index-Laden aus Phase 1
   separat starten; das Suchfeld wird nutzbar, sobald der Index da ist
   (Ladezustand + Queue der letzten Eingabe, keine Doppel-Suchen). Kein Warten
   auf `nutrition-catalog.json`/Shards für die Namenssuche.
2. **Leere Suche ohne Corpus:** `onSearchFocus()`/leere Eingabe zeigt Pins/
   zuletzt verwendet direkt aus Index/Pins – **kein** `getCorpus`-Aufbau,
   kein `store.searchAll('')`. Erst eine echte Suchanfrage startet die Suche.
3. **Corpus & Filter off-main-thread:** Such-Corpus (`getCorpus` über ~7.140
   Foods) und `searchFoods`/Ranking in einen Web Worker verlagern (oder
   Suchmetadaten im Build vorkompaktieren/Idle-Chunks, wenn Worker zu schwer);
   Worker hält Index + Corpus, Main-Thread sendet nur debounced Query und
   erhält fertige Top-40-Treffer. Stale Antworten per Request-ID verwerfen
   (Worker kann laufende Arbeit abbrechen/ignorieren).
4. **Sofortiges Feedback & Teilresultate:** `searchLoading` muss vor der
   Rechenarbeit rendern (Query an Worker, Spinner an); lokale Rezepte/
   Custom-Foods können sofort synchron beisteuern, BLS-Treffer folgen aus
   Worker und werden gemerged/sortiert; Debounce ~180–220 ms beibehalten,
   Einzelzeichen-Regel prüfen (Pins/zuletzt statt leer), Enter wartet auf
   aktuelle Top-Treffer ohne Doppel-Suche.
5. **Wiederverwendung/Guards:** Worker nur einmal starten, Index/Core-Daten
   einmal übertragen, Korpus im Worker cachen; bei Index-Fehler/Offline
   verständlicher Hinweis + Retry; keine Suchanfrage geht verloren, wenn
   Fokus/Enter/Bibliothek parallel passiert. Optional Build-Option:
   normalisierte Such-Tokens/Zustände direkt in den Index schreiben (Index
   wächst, Main-Thread/Worker-Build entfällt).

### Umsetzung Phase 2 (30.12.2026)

- **Worker:** `services/nutrition/nutritionSearchClient.js` startet einmalig
  `nutritionSearch.worker.js` (Modul-Worker, Vite-Bundle); Index wird einmal
  per `init` übertragen, Corpus im Worker vorgewärmt (`prepareNutritionSearch`
  im Idle nach Index-Load, `warmSearchCorpus`), `searchCatalogFoods` sendet
  nur Query + sanitisierte Pins/Recent/Filter (keine Vue-Proxys). Request-IDs
  verwerfen veraltete Antworten; Timeouts (Init 10 s, Suche 6 s), Worker-
  Fehler/fehlender Support fallen auf die synchrone Main-Thread-Suche zurück.
- **Leere Suche:** `NutritionPage.onSearchFocus`/leere Eingabe nutzt
  `store.searchEmpty` (Rezepte + Pins, `searchPinnedFoods` mit leichter
  ID-Map statt Corpus) – kein `store.searchAll('')`, kein `getCorpus`.
  `searchFoods('')` und `searchPinnedFoods` bleiben pin-only wie bisher.
- **Sofort-Feedback/Teilresultate:** `runSearch` setzt `searchLoading` vor dem
  Await; `onPartial` zeigt lokale Rezepte/eigene Foods sofort, BLS-Treffer
  werden danach gemerged/sortiert; 200-ms-Debounce bleibt. Enter wartet auf
  eine laufende Suche desselben Begriffs (`activeSearchPromise`) statt doppelt
  zu suchen; Fehler zeigen Hinweis + Retry (`searchError`, `retrySearch`,
  `retryCatalog` rerun bei Suchfehler); auch `NutritionFoodPicker` zeigt
  Custom-Teilresultate sofort und teilt den Worker.
- **Optional nicht nötig:** vorkompaktierte Such-Tokens im Index wurden nicht
  eingebaut – der Worker-Prewarm hält den Main-Thread frei, ohne den Index
  aufzublähen. Build/Service/Client-Checks, ESLint und Produktions-Build grün.

### Guards/Risiken

- Keine stillen 0-Werte/Leer-Listen bei fehlendem Shard: Ladezustand/Fehler
  sichtbar, Retry; Offline-Cache-Version passend prüfen.
- Custom-Foods/Rezepte bleiben lokal (nie im Katalog) und müssen weiter
  sofort auflösbar sein; `kcal`/`xp`-Snapshots neuer Einträge (C-18) bleiben
  unabhängig vom Katalog nutzbar, Alt-Einträge brauchen ggf. Shard-Nachladen.
- Keine Schema-/Storage-Key-/Sync-Änderung am Diary; nur Katalog-Cache
  erweitert/versioniert; bestehende Statistik-/Nutrition-APIs kompatibel
  halten (schrittweise Umstellung).
- Search-/Worker-Guards: Eingaben/Dialoge nicht blockieren, kein Verlust
  laufender Suche (requestId), Reduced-Motion irrelevant.
- Speicherbedarf im Browser: Shards nur bei Bedarf,alte Versionen im IDB
  aufräumen; parallele Ladevorgänge begrenzen.

### Offene Fragen (C-20)

1. Shard-Granularität: nach BLS-Gruppe, Hash-Buckets (16/32/64) oder beides?
   Zielgröße pro Shard (z. B. ≤ 200–400 KB gzip)?
2. Darf die Suche/Tagesliste vor den Shards erscheinen und Nährwerte/Summen
   nachladen (Skeleton), oder sollen Summen erst nach Shard-Load sichtbar
   sein? Vorschlag: nachladen mit dezentem Loading.
3. Suche: Web Worker, Idle-Chunks oder Such-Tokens schon im Build in den
   Index schreiben? (Index wächst, Main-Thread bleibt frei.)
4. Sollen im Idle trotzdem alle Shards vorgeladen werden (Offline-Komfort) oder
   nur bei Bedarf + kleine Prioritätsliste (heutige Einträge/Zuletzt)?
5. Statistik-Seite mit vielen Tagen: Shards sequenziell/parallel nachladen
   oder eigene Tages-Aggregat-Cache-Schicht?
6. Legacy-Einträge ohne `kcal`-Snapshot: sofort mit Portions-XP anzeigen und
   Katalogwerte später einsetzen?
7. Akzeptables Performance-Ziel (z. B. interaktiv < 100 ms, keine Long Tasks
   > 50 ms) und Messpunkte festlegen?

**Todo-Verweis:** `TODO.md` → „Nutrition“.

---

## C-21 – App-Papierkorb für FSA-Ordner (30.12.2026)

**Status:** 📝 Konzept ausgearbeitet, 30.12.2026 – nicht umgesetzt.
**Todo-Verweis:** `TODO.md` → „Konzept – App-Papierkorb für FSA-Ordner“.

**Ziel:** Löschungen in verbundenen File-System-Access-Ordnern (Video/Musik/
Docs/Quellen usw.) sollen nicht mehr direkt und endgültig verschwinden,
sondern in einem vom Nutzer verbundenen FSA-Papierkorb landen. Dort gibt es
Wiederherstellen, endgültig Löschen, Leeren und eine einstellbare Aufbewahrung
(z. B. 30 oder 60 Tage).

### Ist-Stand (geprüft)

- `services/files/fileSystemService.js` entfernt Dateien direkt per
  `directory.removeEntry(fileName)` (`removeFile`). Das File System Access
  API löscht damit endgültig und füllt **nicht** den Windows-/Linux-
  Papierkorb.
- Es gibt aktuell kein Papierkorb-Modell, keine Trash-UI und keine
  Aufbewahrungsfrist; Medienlöschungen entfernen bislang meist nur den
  Bibliothekseintrag, künftige „Datei löschen“-Aktionen würden direkt
  `removeFile` nutzen.
- Interne Aufräum-Löschungen gibt es bereits (z. B. Backup-Rotation und
  Rename-Kopie-Cleanup); die dürfen **nicht** in den Nutzer-Papierkorb
  wandern, sondern bleiben bewusste permanente interne Löschungen.
- FSA-Handles liegen geräte-lokal in IndexedDB (`localFileAccessStore` /
  `utils/localFileSystem.js`), nicht im Sync/Backup.

### Leitidee & UX

- **Eigener Papierkorb-Ordner:** Der Nutzer verbindet über
  `showDirectoryPicker()` einen FSA-Ordner als Papierkorb (Status verbunden/
  getrennt, Ordner wechseln, trennen, Permission neu anfordern). Der Handle
  liegt wie die anderen FSA-Handles lokal in IndexedDB; kein Server, kein
  Sync/Backup der Dateien.
- **Löschen statt direkt entfernen:** Jede Nutzer-Löschaktion einer Datei aus
  einem verbundenen Quellordner ruft den neuen Trash-Service auf („In
  Papierkorb verschieben“). Erst wenn die Datei sicher im Papierkorb liegt,
  wird das Original entfernt. Ist kein Papierkorb verbunden oder fehlt die
  Schreibberechtigung, bleibt das Original erhalten und die UI bietet
  „Papierkorb verbinden“ bzw. bewusstes „Endgültig löschen“ an.
- **Papierkorb-UI:** Kompakte Übersicht/Dialog mit Verbindungsstatus,
  Aufbewahrungs-Einstellung, Liste (Dateiname, Quellordner/-pfad, Größe,
  gelöscht am, Restzeit), Aktionen **Wiederherstellen**, **Endgültig
  löschen**, **Papierkorb leeren** (mit Bestätigung) und Hinweis auf fehlende
  Quellordner-Berechtigung.

### Datenlayout im Papierkorb-Ordner (Vorschlag)

```text
<TrashRoot>/
  .hgc-trash.json                 # Version + Index (optional, rebuildbar)
  items/
    <uuid>/
      meta.json                   # id, originalName, kind, rootName,
                                  # relativePath, deletedAt, expiresAt, size
      <originalName>              # die verschobene Datei
```

- Jeder Eintrag bekommt einen eigenen UUID-Ordner → keine Namenskonflikte,
  einfaches Wiederherstellen und sauberes Entfernen.
- `relativePath` wird relativ zur Quell-Wurzel gespeichert und beim
  Wiederherstellen gegen Pfad-Traversal geprüft; der Quell-Root-Handle selbst
  wird nicht in die Datei geschrieben (Handles bleiben lokal in IndexedDB).
- Fällt der Index aus, kann er aus den `items/*/meta.json` neu aufgebaut
  werden; `meta.json` wird erst nach erfolgreicher Kopie geschrieben.

### Ablauf „In Papierkorb verschieben“

1. Quellordner + Papierkorb-Ordner auf Schreibrecht prüfen (Permission nur
   nach User-Geste anfragen).
2. Datei lesen/kopieren (Stream/Kopie, bei Bedarf `move()` falls verfügbar),
   Ziel `items/<uuid>/<originalName>` anlegen, Größe/Existenz verifizieren.
3. `meta.json` + Index-Eintrag schreiben.
4. Erst danach Original mit `removeEntry` entfernen; bei jedem Fehler
   (Quota, Permission, Abbruch) bleibt das Original unangetastet und
   unvollständige Zielreste werden aufgeräumt.
5. Rückgabe `{itemId, expiresAt}` für Toast/Undo; optionale „Rückgängig“-
   Aktion direkt nach dem Löschen.

### Wiederherstellen & endgültiges Löschen

- **Restore:** Quell-Root muss verbunden und berechtigt sein; Zielordner über
  `relativePath` auflösen, bei Namenskonflikt fragen (umbenennen/ersetzen/
  überspringen). Kopie zurück, verifizieren, dann Papierkorb-Eintrag entfernen.
  Fehlt der Quellordner: Eintrag bleibt erhalten, klare Meldung + „Ordner
  erneut verbinden“, kein stiller Verlust.
- **Endgültig löschen / Leeren:** entfernt Datei + `meta.json` + Index-Eintrag
  direkt im Papierkorb; nur mit Bestätigung.
- **Aufbewahrung:** Einstellung z. B. 7/14/30/60/90 Tage oder „nie“ (Default
  Vorschlag 30 Tage, geräte-lokal in `hgc-config`, z. B.
  `trashRetentionDays`). Abgelaufene Einträge werden beim Öffnen des
  Papierkorbs bzw. im Idle/Start nach verbundenem, berechtigtem Ordner
  endgültig entfernt; ohne Berechtigung wird nichts gelöscht, sondern der
  Status angezeigt. Restzeit pro Eintrag sichtbar.
- **Sicherheit/Guards:** niemals Original löschen, bevor Kopie + Metadaten
  geschrieben und verifiziert sind; keine Pfad-Ausbrüche; keine Dateinamen
  überschreiben (UUID-Ordner); Permission-/Quota-/Lock-Fehler sichtbar und
  wiederholbar; Papierkorb nicht innerhalb eines Quell-Scanpfads empfehlen
  (Warnung/Guard); keine Handles/Dateiinhalte in Sync, Backup oder Manifest.
  Interne Löschungen (Backup-Rotation, Rename-Cleanup) bleiben bewusst
  permanent und laufen nicht über den Nutzer-Papierkorb.

### Offene Fragen

1. Ein globaler Papierkorb-Ordner für alle Quellen oder je Quellordner ein
   eigener Trash? (Vorschlag: ein globaler Papierkorb, Quellherkunft im
   `meta.json`.)
2. Welche Auswahl bei der Aufbewahrung: 7/14/30/60/90 Tage + „nie“? Default?
3. Abgelaufene Dateien automatisch endgültig löschen oder vorher fragen?
4. Dateien oder auch ganze Ordner in den Papierkorb? (Vorschlag v1: Dateien,
   Ordner später.)
5. Android/SAF-Adapter und Desktop-Hülle: gleicher Trash-Service hinter dem
   Capability-/FileSystem-Adapter?
6. Soll die Papierkorb-UI eine eigene Seite (`/trash`) oder ein Dialog im
   Offline-/File-Bereich werden? (Vorschlag: Dialog mit Einstieg in den
   Offline-/Datei-Einstellungen.)

---

## C-22 – Bounce & Slide: Flussfahrt (31.12.2026)

**Status:** 📝 Konzept ausgearbeitet, 31.12.2026 – nicht umgesetzt.
**Arbeitstitel:** „Bounce & Slide“ / „Flussfahrt“ (Name offen).
**Todo-Verweis:** `TODO.md` → Ideen (unbewertet).

**Idee in einem Satz:** Ein rundlicher, weicher Charakter liegt auf dem
Rücken und fließt/rutscht rückwärts einen gewundenen Fluss hinunter; der Spieler
steuert nur sanft dagegen, lässt sich von Ufern, Wellen und runden Hindernissen
abprallen und gleitet in einem welligen, runden Bounce-&-Slide-Rhythmus
flussabwärts.

### UI / Erlebnis

- **Perspektive:** 2D-Draufsicht (Vorschlag; Alternative: schräge
  Seiten-/3/4-Ansicht). Runder Charakter liegt sichtbar auf dem Rücken,
  Gesicht nach oben, Blick flussaufwärts, während der Fluss ihn rückwärts
  mitnimmt. (Ob Kopf oder Füße voran flussabwärts zeigen, ist offen – siehe
  Fragen.)
- **Gefühl:** „wavey & round“ – keine harten Kanten, keine hektischen
  Rechteck-Wände: runde Kiesel, Blasen, Schaumkronen, geschwungene Uferbögen,
  squash-&-stretch beim Aufprall, wellenförmige Stromschnellen; weiche
  Farben (Aqua, Mint, Sonnengelb), runde UI/Buttons.
- **Steuerung (Vorschlag, minimal):** Linker/rechter Zug oder Tippen/Ziehen
  neigt den Charakter in die Strömung; Loslassen lässt ihn gleiten; kurzer
  Tap/Bounce in der Nähe einer Welle oder eines runden Bumpers Katapult-/
  Abprall-Impuls. Tastatur: A/D oder ←/→, Leertaste = Bounce; Maus/Touch
  direkt. Kein komplexes Tastenlayout.
- **Kern-Mechanik „bounce & slide“:**
  - Strömung zieht stetig flussabwärts (Tempo steigt langsam an).
  - Ufer und runde Hindernisse prallen weich ab (Restitution, kein harter
    Fail); Wellen tragen und beschleunigen; enge Kurven fordern Lenken.
  - Sanfte Ketten aus Bounce → Slide → Wave geben Flow-Multiplikator/Combo
    (nur Belohnungsgefühl, kein Bestrafungsdruck).
  - Runde Collectibles (z. B. Seifenblasen/Tropfen/Blätter) als optionale
    Punkte; kein Pay-to-win, keine Werbung.
- **Spielziele/Modi:** V1 = endloser „Flow-Modus“ mit Distanz/Flow-Punkten und
  lokalem Highscore; optional später Tages-/Wochenherausforderung oder
  ruhiger „Zen-Modus“ ohne Wertung. Kein hartes Game-over nötig: bei
  Steckenbleiben sanft zurücksetzen/neu treiben.
- **Sound (optional):** weiche Wasser-/Whoosh-/Plop-Laute, Bass-Puls passend
  zum Wellenrhythmus; abschaltbar, kein Autoplay; `prefers-reduced-motion`
  reduziert Wellen-/Kamera-Bewegung.

### Technik / Datenfluss

- **UI:** Neue Seite/Route (z. B. `/bounce-and-slide`) oder Einstieg über die
  bestehende Minigame-/Pausen-Idee (`TODO.md`); **GameCanvas**-Komponente mit
  `requestAnimationFrame`, fixem Timestep, DPR-Skalierung, Pause bei
  Tab-Verlassen/Overlay.
- **Darstellung:** Canvas 2D (leicht, FOSS, keine schwere Engine nötig) mit
  prozeduralem Fluss (Spline-/Wellenfunktionen), runden Kollisionskreisen und
  Squash-&-Stretch-Transform; optional SVG/CSS nur für HUD. Keine neue
  Abhängigkeit, wenn Canvas 2D reicht.
- **Physik:** Kreis-/Kapsel-Collider für Charakter, runde Bumper/Ufer als
  Linien-/Kreis-Kollision, Strömungsvektorfeld entlang der Flussmitte,
  Reibung/Drift, Wellenimpulse; deterministische Schrittweite, keine
  Sprung-Tunneling-Fehler (Substeps).
- **Daten:** V1 rein lokal/Session: Highscore/zuletzt gespielt optional in
  `hgc-config` (geräte-lokal, kein Sync/Backup nötig); keine Server-/Account-
  Pflicht, keine Belohnungs-/XP-Buchung ohne eigenes Konzept.
- **Eingabe/Barrierefreiheit:** Pointer Events + `touch-action: none` nur auf
  dem Canvas, Tastatur-Fokus, Pause/Esc, reduzierte Bewegung, DE/EN-Texte,
  Mobile-Safe-Areas, kein Scroll-Diebstahl außerhalb des Spiels.

### Guards / Risiken

- Kein neuer Storage-Key/Sync zwingend; falls später Rewards -> eigenes
  Konzept (kein stilles XP/Buff-Schreiben).
- Ruckelfreie 60 fps auch auf Mobile anstreben; bei langsamen Geräten
  Qualitätsstufe (weniger Partikel/Glow) statt Einfrieren.
- Keine harten Fail-Strafen/Zeitdruck; Frust vermeiden (Bounce soll sich
  belohnend weich anfühlen, nicht zufällig/chaotisch).
- Audio erst nach User-Geste, stummschaltbar; Reduced-Motion respektieren.
- Keine Kollision mit bestehenden Buff-/Animations-Layern oder Shortcuts;
  Pause bei Routenwechsel/Dialog.

### Offene Fragen (C-22)

1. Einstieg: eigene Seite, verstecktes Easter Egg, Menüpunkt oder Teil des
   bestehenden Minigame-Modus?
2. Perspektive: Draufsicht oder 3/4-/Seitenansicht? Kopf oder Füße voran
   flussabwärts („rückwärts“)?
3. Steuerung: 1-Tap-Bounce + Neigen, nur Ziehen, oder Tastatur + Touch?
   Soll der Charakter automatisch gleiten (Zen) oder aktives Lenken brauchen?
4. Ziel: Endless-Flow mit Highscore, Zeit-/Strecken-Challenge oder reiner
   Zen-Modus? Gibt es Collectibles/Combos?
5. Soll das Spiel rein kosmetisch/Entspannung sein oder HGC-Rewards (XP,
   Dailies, Buffs) anbinden? (Vorschlag: V1 ohne Rewards.)
6. Grafik: Canvas-2D-Prototyp mit prozeduralen runden Formen oder eigene
   Art-Assets? Wie stark „wavey/round“ (Comic vs. minimal)?
7. Name: „Bounce & Slide“, „Flussfahrt“ oder anderer Titel?

---

## C-23 – j_SUS: YouTube-Kanal für Yoga & Wohlbefinden (31.12.2026)

**Status:** 📝 Kanalname/Brand festgehalten, 31.12.2026.
**Name:** `j_SUS` (exakte Schreibweise: kleines `j`, Unterstrich, großes
`SUS`).
**Kontext:** YouTube-Kanal für Yoga-Videos und verwandte Wohlbefindens-
Inhalte (z. B. Atemübungen, Dehnen, kurze Alltagspausen, Entspannung).

### Name & Wirkung

- **Anspielung:** `j_SUS` klingt nach „Jesus“, ist aber als eigener,
  augenzwinkernder Kanalname gedacht; `SUS` steht zugleich für das
  Internet-/Gaming-Meme „sus“ (suspekt/verdächtig) und schafft so einen
  bewussten Kontrast zum ruhigen Yoga-/Wohlfühlthema.
- **Schreibweise:** Kleines `j` + großes `SUS` ist die bevorzugte Variante.
  Das kleine `j` wirkt ruhiger, persönlicher und weniger wie ein lautes
  Akronym/„JESUS“-Plakat; `SUS` bleibt als klarer, frecher Kontrapunkt
  sichtbar. Ein großes `J_SUS` würde die Jesus-Implikation zu stark nach vorne
  stellen.
- **Tonalität:** Warm, ruhig, niedrigschwellig und humorvoll; kein Dogma, kein
  harter Fitness-Druck. Die Anspielung darf schmunzeln lassen, soll aber die
  Yoga-/Wohlfühl-Inhalte nicht überlagern.
- **Visueller Rahmen (Vorschlag):** Wordmarke exakt `j_SUS` (kleines `j`
  bewusst als weicher, runder Buchstabe; `SUS` in klarer Grotesk, ggf.
  leicht versetzt/unterstrichen), runde organische Formen, ruhige Aqua-/
  Sand-/Salbeifarben mit einem frechen Akzent; keine zu religiös
  aufgeladenen Symbole.

### Offene Fragen (C-23)

1. Inhaltliche Säulen: Yoga-Flows, kurze Morgen-/Abend-Routinen,
   Atemübungen, Mobility, Meditation, Anfänger-Serien?
2. Sprache: Deutsch, Englisch oder zweisprachig? Kanalname `j_SUS` bleibt
   sprachneutral.
3. YouTube-Handle/Verfügbarkeit (`@j_SUS` bzw. Varianten) und Domain prüfen.
4. Zielgruppe/Positionierung: Einsteiger, Alltagspausen, Gaming-/Meme-
   affine Zielgruppe, reine Wohlfühl-Praxis?
5. Verbindung zu HGC: eigenständiger Kanal oder Verknüpfung zu Yoga-Skills/
   Workouts in der App?
6. Gewicht der Jesus-/SUS-Anspielung in Logo, Thumbnails und Kanalbanner.

---

## C-01 — Reflexionen & Nutzungsbindung

**Ziel:** Die App spiegelt Fortschritt so, dass sie gern und aktiv genutzt wird:
sichtbare Erfolge, kleine Belohnungen, sanfte Erinnerungen – ohne Spam, ohne
Bestrafung, ohne doppelte Buchungen.

**Kernprinzipien**

- Reflexion ist **Storyline zuerst**: Die Storyline-Konsole ist der ruhige Ort für
  „Was hast du heute geschafft?“ und Wochenrückblicke.
- **Questlines** liefern Trigger (Tagesstart/Morgen, Abend, Woche), **Notifications**
  nur als dezenter Anstoß, wenn der Nutzer es erlaubt.
- Alles wird aus bestehenden Stores **lesend abgeleitet**; Aktionen (Erledigen)
  laufen über die vorhandenen Buchungswege, damit XP/Mastery nicht doppelt zählen.
- **Keine Strafe:** Streaks motivieren, dürfen aber durch Gnadentage geschützt
  werden; keine roten Warnungen oder Verlustängste.
- Reduziert und abschaltbar (Settings), ruhig bei `prefers-reduced-motion`, keine
  Unterbrechung laufender Eingaben.

**Bausteine**

1. **Tagesrückblick „Heute geschafft“** (Start 1)
   - Kurzer Eintrag in der Storyline-Konsole (und optional als Karte auf `/dailies`):
     Tagesbilanz mit 3–5 Zeilen, z. B. XP heute, erledigte Dailies/Todos,
     Training, Schlaf, Journal, plus 1 Satz Zusammenfassung.
   - Read-only aus `hgc-quest-statistics`, Workout-/Nutrition-/Sleep-/Activities-
     und Journal-Stores; keine eigene Buchung.
   - Erscheint abends/beim ersten Öffnen nach Tagesabschluss oder per Questline-
     Trigger; „Danke“/„Schließen“ blendet den Eintrag für den Tag aus.
   - Offene Frage: automatisch beim Öffnen der Storyline oder nur per Questline?

2. **Tages-Streak mit Gnadentagen** (Start 2)
   - Serie = aufeinanderfolgende **Aktivitätstage**; Definition zunächst offen:
     mindestens 1 Daily erledigt **oder** 1 Todo/Quest **oder** Workout/Nutrition-
     Eintrag. Keine mehrfachen Zähler pro Tag.
   - Anzeige dezent in Storyline/Tageskopf (`🔥 4 Tage`), Detail mit „Was zählt?“.
   - **Gnadentage:** z. B. 1–2 Schutz-Tage pro Woche/Monat, sichtbar als Schild;
     verbrauchte Gnadentage werden nur gespeichert, wenn sie benutzt wurden.
   - Technik-Optionen: Serie aus datierten Bestandsdaten ableiten und nur
     Gnadentage/Overrides in einem kleinen Store (`hgc-streaks`) halten – oder
     komplett ableiten und Gnadentage ebenfalls nur als Ergebnis berechnen.
     Vor- und Nachteile in der Umsetzung prüfen (Retro-Änderungen, Sync).
   - Meilensteine: 3/7/14/30/100 Tage mit kurzer Feier (bestehende Reward-/
     Vignette-Animationen), nie bei jedem Klick.

3. **Meilenstein-Feiern**
   - 7/30 Tage, Level-Up, Skill-Meilensteine: vorhandene Reward-Animationen
     (`xp`, `skill-level`, `profile-level`, Vignette) wiederverwenden; Text kurz,
     Ton/Animation optional.
   - Guard: nur einmal pro Meilenstein, nicht rückwirkend spammen.

4. **Wochenreflexion**
   - 3 kurze Fragen („Was lief gut?“, „Was war schwer?“, „Nächster Schritt?“),
     als Questline-/Storyline-Eintrag; optional aus Wochenwerten vorgeschlagen.
   - Speicherung im Storyline-Verlauf oder Journal, kein zweiter Tagebuch-Store.

5. **Erfolge/Achievements (Phase 2)**
   - Katalog mit Fortschrittsbalken aus bestehenden Metriken (Profil-Erfolge-
     Logik ausbauen), freischalten mit kurzer Meldung; Persistenz erst wenn
     Katalog/Definitionen stabil sind.

6. **Micro-Feedback & Identität**
   - Nach Aktionen dezent: „+80 XP · 3 Tage Serie“ (kurz, nicht bei jeder Kleinst-
     aktion).
   - Identitäts-/Kontextsatz: „Du trainierst gerade …“ + Fortschritt statt reiner
     Zahlen.

**Storyline-/Trigger-Integration**

- `storyline`/`konsole` (Aliase `/konsole`, `/console`) istulierter Anzeigeort;
  Einträge erscheinen als spezielle Storyline-Karten (Tagesrückblick, Streak,
  Wochenreflexion) und können vom Nutzer ein-/ausgeblendet werden.
- Questline-Trigger: `session-start`/Morgen, Abend (`time-window`), Woche; keine
  parallelen doppelten Reflexionen am selben Tag.
- Notifications: Opt-in pro Gerät, leise Tages-Erinnerung (z. B. „Dein Tag in
  1 Minute“), niemals In-App-Eingaben unterbrechen.

**Ausarbeitung V1 (24.12.2026)**

- **Phase 1 – „Heute geschafft“ in der Storyline-Konsole**
  - **UI:** Kompakte Karte/Block oberhalb des Verlaufs (oder als ruhiger
    Storyline-Eintrag): Überschrift „Heute geschafft“, 3–5 kompakte Zeilen
    (z. B. `XP heute`, `Dailies 2/4`, `Todos 3/5`, `Training 20 min`,
    `Schlaf 7 h`, `Journal ✓`), ein lokal formulierter Motivationssatz.
    Buttons: „Details“ (Sprung über bestehende Ziele, z. B. Statistik/Dailies)
    und „Für heute ausblenden“.
  - **Auslöser:** Beim Öffnen der Storyline-Konsole abends (z. B. ab 18 Uhr)
    oder per Questline-Trigger; nicht während eines laufenden Narrator-Dialogs.
    „Ausblenden“ merkt nur das Datum lokal in `hgc-config` (kein Sync).
  - **Daten:** Reine Ableitung aus bestehenden Stores über einen neuen Helfer
    `collectTodayReflection(...)` (nutzt vorhandene Funktionen aus
    `todayMetrics.js`: `collectDailiesProgress`, `collectQuestsToday`,
    `collectWorkoutToday`, `getSleepForDay`, `collectCharacterXpToday` sowie
    Nutrition-/Journal-/Activity-Stores). Keine neue Statistik, keine Buchung.
  - **Guards:** lokaler Tageswechsel, leere Daten → freundlicher Kurztext statt
    „0“, `prefers-reduced-motion` statisch, kein Spam (max. 1 Karte/Tag).
- **Phase 2 – Tages-Streak mit Gnadentagen**
  - **Regel:** Aktivitätstag = mindestens eine zählende Aktion (Definition siehe
    offene Fragen); Serie aus datierten Bestandsdaten ableitbar, dadurch kein
    doppelter Zählerstand. Gnadentage werden deterministisch aus dem
    Aktivitätsverlauf berechnet (z. B. 2 pro Monat, verbraucht bei Lücken) –
    dadurch zunächst **kein neuer Store** nötig; nur Anzeige-/Schwellenwerte
    (z. B. bereits gefeierte Meilensteine) lokal in `hgc-config`.
  - **UI:** Dezenter Streak-Chip im Tagesrückblick/Tageskopf (`4 Tage`),
    Detail-Popover mit „Was zählt?“ und verbleibenden Gnadentagen; Meilensteine
    (3/7/14/30) einmalig mit kleiner Feier (vorhandene Reward-Animation/Notify),
    nicht bei jedem Klick.
  - **Optionale Erweiterung:** Wenn Nutzer Gnadentage manuell setzen oder
    rückwirkend korrigieren sollen, später eigener kleiner Store `hgc-streaks`
    (Sync/Backup) statt `hgc-config`; vorher Nutzerentscheidung.
- **Trigger & Storyline-Integration**
  - Neue Reflexions-Einträge als eigener Typ in der Storyline-/Narrator-Schicht
    (nicht in normale Chat-Historie mischen); Questline-Seeds können
    Tagesrückblick/Abendreflexion als Trigger aufrufen. Notifications bleiben
    Opt-in und öffnen nur die Konsole.
- **Abnahmekriterien:** Karte erscheint einmal/Tag, Werte stimmen mit Statistik
  überein, kein XP-Zähler verändert sich durch Öffnen, Streak überlebt
  Gnadentag nachvollziehbar, mobil/desktop lesbar.

**Offene Fragen (C-01)**

1. Welche zwei Startbausteine zuerst? Vorschlag: Tagesrückblick + Tages-Streak.
2. Streak-Quelle: welche Aktionen zählen als Aktivitätstag?
3. Gnadentage: 1 pro Woche, 2 pro Monat oder frei konfigurierbar?
4. Wo erscheint der Tagesrückblick zuerst: Storyline-Konsole, `/dailies` oder beides?
5. Dürfen Meilensteine mit Animation/Ton feiern oder nur als Textkarte?

---

## C-02 — Tagesziele & Dailies-/Heute-Erweiterung

**Ausgangslage (Bestand `/dailies`, Stand 24.12.2026)**

- Kopf mit Titel und Stift (Edit-Toggle); Ansicht rendert Module über
  `ModuleSelector`; Bearbeiten zeigt getrennte Add-Buttons für RLG-Module und
  Heute-Module, Drag-Reihenfolge und Löschen mit Bestätigung.
- Heute-Module: `today-opener`, `today-quote`, `today-data`, `today-bars`,
  `today-focus`, `today-achievements`, `today-random`, `today-quick`, `dailies`.
- `today-bars` ist ein read-only Aggregator (Dailies-Fortschritt, Quests/Todos,
  Training, Ernährung, Schlaf) und springt beim Klick per `TodayJumpArea` zum
  zugehörigen Ziel.
- `?module=<id>` scrollt ein Modul in den Blick; kein KI-/Voice-Einstieg, keine
  Inline-Konfiguration in der Ansicht.

**Idee Tagesziele (`today-goals` oder Erweiterung `today-bars`)**

Ein kompaktes Tagesziel-Modul auf `/dailies`: oben schlanke Zeilen (z. B. Dailies,
Todos/Quests, Training), **Klick auf eine Zeile klappt direkt darunter eine dünne
Liste** mit den heutigen Einträgen auf (Akkordeon, keine schweren Unterkarten).
Der Nutzer sieht auf kurze Distanz, was heute ansteht, und kann Einträge direkt
abhaken:

```
Tagesziele
▸ Dailies       2 / 4
▾ Todos         1 / 3
    ☐ Milch kaufen                 (heute)
    ☑ E-Mails sortieren
    ☐ Quest: 10 Min lesen
▸ Training      20 / 30 min
```

**Interaktion**

- Zeile antippen = auf-/zuklappen; optional nur eine Zeile gleichzeitig offen
  (Mobile freundlich), Einstellung „mehrere offen“ möglich.
- Eintrag antippen/Checkbox = **erledigt** über denselben Buchungsweg wie im
  Ursprungsmodul (keine eigene Kopie der Logik); erneuter Klick = rückgängig,
  falls die Quelle das erlaubt.
- Nach Erledigen: vorhandene XP-/Mastery-Animation am Eintrag oder Tagesziel,
  danach dezente Narrator-Meldung („Good job!“ / „Stark, weiter so“) über den
  bestehenden Storyline-/Narrator-Mechanismus; keine Doppelbuchung, keine
  zweite Statistik.
- Zeilen zeigen Fortschritt kompakt (`2 / 4`), erledigte Einträge gedimmt und
  nach unten sortiert; Fehlendes/Leeres bekommt einen ruhigen Hinweis.

**Datenquellen (Vorschlag für Stufe 1–2)**

| Zeile | Quelle | Abhaken |
|---|---|---|
| Dailies | `dailyQuests` + `completedDates` (heute) | bestehende Daily-Toggle-Logik inkl. XP-Buchung |
| Todos/Quests | `quests`-Module (heute relevante/offene Einträge) | bestehende Quest-Check-Logik inkl. Difficulty-Prompt und XP |
| Training/Workout | Workout-Plan/Playlist-Items bzw. heutige Workout-Statistik | bestehende Workout-/Builder-Checkbox-Logik; „Workout-Todo“-Definition offen |
| Ernährung/Schlaf | optional nur Fortschritt + Sprung | kein Abhaken, nur öffnen |

- Kein neuer Daten-Store für Tagesziele; Konfiguration (welche Zeilen sichtbar,
  Standard-Aufklappzustand) liegt wie bei `today-bars` in `data[0]`.
- Gemeinsame Aktions-Helfer aus den Quellen extrahieren (z. B. Quest-Toggle aus
  `QuestRow`, Daily-Toggle), damit `/dailies` und Ursprungsmodul identisch buchen
  und rückbuchen.
- Schwierigkeits-/Bestätigungsdialoge der Quelle dürfen nicht umgangen werden;
  bei offenen Rückfragen den Original-Dialog/Flow öffnen.

**Narrator-/Erfolgsfeedback**

- Nach dem Abhaken: XP-Animation (bestehendes Reward-System) plus kurze
  Narrator-/Toast-Meldung; Meldungen rotieren („Good job!“, „Erledigt!“, „Weiter
  so!“) und werden nicht bei jedem Klick wiederholt/gestapelt.
- Optional nur bei Tagesziel-Abschluss (alle Einträge einer Zeile erledigt) eine
  größere Meldung; einzelne Klicks bleiben leichtgewichtig.
- Guard: Meldung nicht während laufender Questline-Dialoge/Typewriter oder
  Eingaben; abschaltbar in den Einstellungen.

**Ausbau-Ideen für später**

- Tagesziel-Zeilen in `today-bars` integrieren statt neues Modul (Entscheidung
  nach Platz auf Mobile).
- Wischen/Drag zum Sortieren der Einträge, Suche bei vielen Todos.
- Direktes Anlegen eines Todos aus der aufgeklappten Liste (Name → Quest).
- „Heute geschafft“ als Abschlusskarte, wenn alle Tagesziele erledigt sind
  (Verbindung zu C-01).

**Ausarbeitung V1 (24.12.2026)**

- **Modul & Konfiguration:** Neues Heute-Modul `today-goals` (Alternative:
  `today-bars` erweitern; Vorschlag bleibt eigenes Modul). `data[0]` hält nur
  Anzeige-Konfiguration: `{sources: {dailies: true, todos: true, training: true},
  openKeys: []}`; keine Kopie der Todos/Dailies. Seed: im `TODAY_MODULE_TYPES`
  und Icon-Map ergänzen, Standardansicht nach `today-bars` einsortieren.
- **UI (dünn, mobilfreundlich):**
  - Karte `Tagesziele`; Zeilen ca. 40–44 px hoch, je Zeile Icon, Label,
    Fortschritt (`2 / 4`), Chevron.
  - Klick auf Zeile klappt direkt darunter eine dünne Liste auf (max. eine Zeile
    gleichzeitig offen als Default; Einstellung für mehrere offen möglich).
  - Einträge: Checkbox/Status-Icon + Titel (1 Zeile, Ellipsis), erledigte
    gedimmt nach unten; bei vielen Einträgen „Alle anzeigen“ (Limit z. B. 6).
  - Leer/keine Quelle: ruhiger Hinweis, kein Fehlerzustand.
- **Aktionen (Single Source of Truth):**
  - Gemeinsame Aktions-Helfer aus den Quellen herauslösen: `setQuestChecked`
    aus `QuestRow.vue` (inkl. Difficulty-Prompt/`trackChecked`/
    `untrackChecked`) und Daily-Toggle aus `DailiesModule.vue`
    (`toggleQuestCompletion` inkl. XP-Buchung). Workout-Toggle folgt derselben
    Extraktion aus dem Builder/der Workout-Quelle.
  - `today-goals` ruft nur diese Helfer auf und speichert über den jeweiligen
    Modul-Store; kein zweiter Statistik-/Reward-Pfad. Braucht die Quelle einen
    Dialog (z. B. Difficulty), wird dieser Flow geöffnet statt still zu buchen.
  - Rückgängig: erneuter Klick ruft denselben Toggle mit Rückbuchung auf, wo die
    Quelle es erlaubt; Wert-Quests (Zähler) öffnen ggf. den bestehenden
    Zähler-Dialog.
- **Feedback nach dem Abhaken:**
  - XP-Animation über bestehendes `useFloatingRewards`/`spawn` (gleiche Optik,
    gleicher Betrag, keine Doppelbuchung).
  - Kurze Narrator-Meldung („Good job!“, „Erledigt!“, „Stark!“) über einen
    leichten Narrator-/Storyline-Event-Kanal; nicht stapeln, max. 1 Meldung pro
    Klick, Pause bei laufendem Narrator/Typewriter, abschaltbar. Optional nur
    bei Abschluss einer ganzen Zeile eine größere Meldung.
- **Umsetzungsphasen:**
  1. `today-goals` read-only mit Aufklappliste für Todos/Quests + Dailies.
  2. Direktes Abhaken inkl. XP-Animation, Rückgängig, Guards.
  3. Workout-Zeile + Narrator-Meldung/Feinschliff.
- **Abnahmekriterien:** Auf-/Zuklappen ohne Layoutsprung; Abhaken ändert exakt
  die Originaldaten und Statistik (einmal), XP-Animation sichtbar; auf `/dailies`
  und im Quellen-Modul identischer Zustand; mobil einhändig bedienbar.

**Vorschlag 27.12.2026 (zur Abnahme)**

- **Modul:** Eigenes Heute-Modul `today-goals` (Icon `mdi-format-list-checks`),
  direkt nach `today-bars` einsortiert; `today-bars` bleibt reiner Fortschritts-
  Aggregator mit Sprung. Bestehende Seiten behalten ihre Module; das neue Modul
  ist über den Bearbeiten-Modus hinzufügbar (nicht still nachrüsten).
- **UI:** Karte „Tagesziele“ mit Zeilen (Icon, Label, Fortschritt `2 / 4` bzw.
  `20 / 30 min`, Chevron). Standard nur eine Zeile offen; Schalter „Mehrere
  Zeilen offen“ im Zahnrad. Einträge mit Checkbox/Status, einzeilig + Ellipsis;
  erledigte gedimmt nach unten; ab 6 Einträgen „Alle anzeigen“. Leer: ruhiger
  Hinweis. Touch-Zeilen ≥ 40 px.
- **Quellen V1:** (1) **Dailies**: aktuelle Dailies der `dailies`-Module (wie
  `collectDailiesProgress`), nur heute; Abhaken über extrahierten Daily-Helfer
  (`setQuestValue` + `bookDailyXp`/`untrackDaily`). (2) **Quests/Todos:** offene
  Top-Level-Quests des Haupt-Questlogs (`mainQuestLogId` über `useQuestLogs`,
  sonst erster Log); Unterquest-Fortschritt als Zähler; Abhaken über extrahierten
  Quest-Helfer (`setQuestChecked`/`trackChecked`/`untrackChecked`), Schwierigkeits-
  Prompt öffnet dasselbe Mini-Menü. Werte-/Zähler-Quests (`valueInputActive`)
  springen in V1 zum Quellmodul statt eigenem Zähler-Popup.
- **Training V1 zurückgestellt:** Eigene Zeile erst, wenn „Workout-Todo“ definiert
  ist (Vorschlag: offene Einträge der heutigen Builder-Playlist); bis dahin deckt
  `today-bars` Training ab.
- **Konfiguration:** `data[0] = {sources: {dailies: true, quests: true}, openKey: '',
  multiOpen: false, showAllLimit: 6}`; kein neuer Store, keine Kopie der Einträge
  (Live-Ableitung).
- **Feedback:** XP-Animation über bestehendes `useFloatingRewards`/`spawn` am
  Klickpunkt (gleicher Betrag wie Quelle). Narrator nur bei Abschluss einer ganzen
  Zeile (1 kurze Meldung, rotierend, kein Stack, aus bei laufendem Narrator/
  Typewriter, in Einstellungen abschaltbar); Einzelklick nur XP-Animation.
- **Guards:** Stores geladen; fehlende/leere Module → Hinweis; `getLocalDateKey()`;
  Doppelklick-/Schnellklick-Schutz während Buchung; Rückbuchung exakt wie Quelle;
  keine eigene Statistik; identischer Zustand in Quelle und `today-goals`;
  einhändig bedienbar (keine Hover-Aktionen nötig).
- **Phasen:** 1) Helper extrahieren + `today-goals` read-only mit Aufklapplisten
  (Dailies + Quests, Zähler). 2) Abhaken/Rückgängig inkl. XP-Animation,
  Difficulty-Prompt, Refresh-Schutz. 3) Zeilen-Abschluss-Feedback + Feinschliff.
- **Abnahme:** Zeile auf-/zuklappen ohne Sprung; Abhaken ändert Originaldaten/
  Statistik genau einmal; Quelle zeigt denselben Haken; kein Doppel-XP;
  Leerzustand ruhig; 360-px-Panel ohne Overflow.

**Offene Fragen (C-02) — Empfehlungen im Vorschlag 27.12.2026**

1. Neues Modul `today-goals` oder `today-bars` erweitern? → **eigenes Modul**.
2. Welche Quellen zuerst? → **Dailies + Haupt-Questlog (offene Top-Level-Quests)**.
3. Was ist ein „Workout-Todo“? → **noch offen, Training in V1 zurückgestellt**
   (Vorschlag: offene Einträge der heutigen Builder-Playlist).
4. Narrator-Meldung bei jedem Erledigen oder nur bei Zeilen-Abschluss? →
   **nur bei Zeilen-Abschluss**, abschaltbar.
5. Mehrere Zeilen gleichzeitig aufklappbar oder nur eine? → **standardmäßig eine,
   Schalter für mehrere**.

---

## C-03 — Bilder-Upload & KI-Vorschläge

**Ziel:** Nutzer können Bilder hochladen, damit wir sehen, was sie z. B. gegessen
haben. Eine KI-Integration nutzt diese Bilder (mit Zustimmung) für hilfreiche
Vorschläge – im Essen- und Workout-Kontext.

**Bausteine**

1. **Essen-Foto-Upload**
   - In der Nutrition-Ansicht/Tagebuch: Foto aufnehmen oder auswählen
     (Datei-/Kamera-Picker), Vorschau, Komprimierung, einem Tagebuch-Eintrag/
     Tag zuordnen.
   - Speicherung getrennt klären: Binärdaten lokal (IndexedDB/File Handle) und
     nur Metadaten/Thumbnails im Tagebuch; kein ungefragter Upload in die Cloud,
     keine Binärdaten im Sync. Fullbackup-Größe/Quoten beachten.
   - Anzeige im Tagebuch und in der Statistik als kleine Vorschau; Löschen
     entfernt die Referenz sauber.

2. **KI-Vorschläge Food**
   - Opt-in: Bild an einen vom Nutzer gewählten KI-Anbieter senden oder lokale
     Erkennung; Ergebnis: erkannte Lebensmittel, geschätzte Kalorien/Makros,
     Alternativen/Rezepte, „als Eintrag übernehmen“ nach Bestätigung.
   - Keine automatische Buchung; Schätzungen kennzeichnen und editierbar machen.
   - Fehler-/Kosten-/Limit-Guard (Rate-Limit, Timeout, Offline-Fallback).

3. **KI-Vorschläge Workout**
   - Nach erledigtem Workout / kcal burned / Trainingsdaten: Vorschläge für
     Erholung, nächste Einheit, Ernährung oder Anpassung; nur lesende Datenübergabe
     nach Zustimmung, keine automatische Planänderung.

4. **Feedback & Grenzen**
   - „War das hilfreich?“-Feedback, Grenzen bei Kosten/Latenz, Modell-/Anbieter-
     Wechsel, Datenschutzerklärung und Widerruf.
   - Kein verpflichtender KI-Zwang: alle Funktionen bleiben ohne KI nutzbar.

**Ausarbeitung V1 (24.12.2026)**

- **Phase 1 – Foto an Nutrition-Eintrag (ohne KI):**
  - Einstieg in `NutritionPage.vue`: Kamera-/Bild-Button (Quasar `q-file` mit
    `accept="image/*"`, mobil `capture`), Vorschau vor dem Speichern,
    clientseitige Komprimierung (z. B. max. 1600 px, JPEG/WebP), Rotation aus
    EXIF beachten.
  - Datenmodell-Optionen: Bild-Blob lokal in IndexedDB (`nutrition-photos`
    o. ä., gerätespezifisch) + im Tagebuch-Eintrag nur Referenz `{photoId,
    width, height, createdAt}`; **keine Base64-Bilder im Sync-Store
    `hgc-nutrition`**. Fullbackup optional ohne Binärdaten; Löschen des Eintrags
    räumt Referenz/Blob best-effort auf. Alternative: nur Thumbnail im Eintrag
    (klein) und Original lokal – vor Umsetzung entscheiden.
  - Anzeige: kleines Vorschaubild im Tagebuch-Eintrag, Tap öffnet Bild groß;
    fehlende Datei → ruhiger Platzhalter. Mehrere Bilder pro Tag/Eintrag als
    Erweiterung, V1 ein Bild pro Eintrag.
- **Phase 2 – KI-Vorschläge Food (Opt-in):**
  - Nutzer wählt explizit „Bild auswerten“; Dialog erklärt, was an den
    gewählten Anbieter geht (Bild, Sprache, grober Kontext) und dass nichts
    automatisch gebucht wird. Provider/API-Key in `hgc-config` (lokal, nicht im
    Sync); Service-Adapter `services/ai/aiService.js` (provider-neutral,
    Timeout, Rate-Limit, Fehlertexte, Abbruch).
  - Antwort normalisieren: `{items: [{name, grams, kcal, protein, carbs, fat,
    confidence}], notes}`; Ergebnis als editierbare Vorschlagsliste zeigen
    (Menge/Schätzung änderbar). „Übernehmen“ mappt auf bestehende Lebensmittel
    oder legt ein Custom Food an und bucht über vorhandene Nutrition-Wege
    (`storeNutrition.addEntry`/Custom-Food) – erst nach Bestätigung.
  - Kein KI-Zwang: ohne Key/Offline bleibt Phase 1 voll nutzbar; Hinweis statt
    Fehler. Schätzungen kennzeichnen („KI-Schätzung“).
- **Phase 3 – Workout-/kcal-Kontext:**
  - Nach erledigtem Workout (aus Workout-Statistik/Builder) oder Tagesbilanz
    Vorschläge („leichte Einheit“, „Protein-Hinweis“, „Erholung“) als Karte in
    Storyline/Statistik; nur lesende Datenübergabe nach Zustimmung, keine
    automatische Plan-/Quest-Änderung.
- **Sicherheit/Privatsphäre:** Opt-in pro Funktion, Bilder nie ungefragt in
  Cloud/Sync, API-Key nicht loggen, Löschen/Widerruf erklärt, keine Diagnose o.
  ä. aus Bildern ableiten; `SECURITY.md` bei Upload/AI ergänzen.
- **Abnahmekriterien:** Foto bleibt nach Reload sichtbar (lokal), Sync-Store
  bleibt klein, Löschen räumt auf, KI-Vorschlag bucht nie ohne Bestätigung,
  ohne Netz/Key klarer Fallback.

**Offene Fragen (C-03)**

1. Bilder nur lokal speichern oder optional Sync/Cloud?
2. Welcher KI-Anbieter/API-Key (lokal gespeichert, kein Server-Zwang)?
3. Start nur mit Essen-Foto-Bewertung oder gleich Workout-Vorschlägen?
4. Wie viel darf KI automatisch vorbereiten (nur Entwurf vs. direkt buchen)?

---

## C-04 — App-Zugriff, Voice & zentraler KI-Button

**Ziel:** HGC lässt sich leichter in den Alltag einbinden: Verbindung zu anderen
Apps, Spracheingabe für Operationen und ein zentraler KI-Einstieg, der beim
Aufbau hilft.

**App-Zugriff (Connection & Access)**

- Externe Apps → HGC: Teilen-Ziel/Intents (Link, Bild, Datei), Deep-Links
  (`youtube`, App-Routen), PWA Share Target, Datei-Drop.
- HGC → andere Apps: Teilen von Einträgen/Links, „Öffnen in“-Aktionen, sichere
  externe URLs mit `noopener,noreferrer`.
- Anknüpfung an bestehende Android-Intent-Todos (`TODO.md`); Desktop/Web-PWA-
  Varianten getrennt prüfen (FSA/Share-API/Capabilities).

**Voice-Aktivierung & Voice-Input**

- Erster Einsatz: **Storyline-Konsole** (`/storyline`, Aliase `/konsole`,
  `/console`). Push-to-Talk-Button/Mikrofon: Eingabe -> Transkript -> bestehende
  Storyline-Intents/Subbefehle; Fallback: Text tippen.
- Befehle zuerst lesend/öffnend (z. B. „Öffne Dailies“, „Zeig Statistik“),
  schreibende Aktionen (Sleep/Track/Quest) nur mit Bestätigung im Chat.
- Browser-Grenzen (Mikrofon-Berechtigung, kein zuverlässiges Wake-Word ohne
  Dienst), Datenschutz: Audio nur nach Zustimmung an Anbieter, sonst lokal/Text;
  Opt-in und jederzeit stoppbar, keine Dauerüberwachung.

**Zentraler KI-Button**

- Button auf mehreren Seiten, u. a. **Dailies-Edit oben links vor den Modulen**:
  KI hilft, Module gemeinsam mit dem Nutzer zusammenzustellen/aufzubauen
  (Vorschläge, Vorschau, Übernahme mit Bestätigung); manuelle Pflege bleibt als
  zweite Option für Nutzer mit Geduld.
- Kontext: Seitentyp, aktuelle Module, erlaubte Aktionen; KI liefert Vorschläge/
  Dialog, schreibt nur nach ausdrücklichem „Übernehmen“ über bestehende Stores.
- Einheitlicher Einstieg (gleicher Button/Icon/Dialog) auf weiteren Seiten;
  provider-neutral, abschaltbar, barrierefrei, kein Hover-Glow (wie Header-Toggle).

**Ausarbeitung V1 (24.12.2026)**

- **Bausteine & Dateien (Vorschlag):** gemeinsamer Button
  `components/ai/AiAssistantButton.vue` + Panel `AiAssistantPanel.vue` auf
  `DialogShell`-Basis; Service `services/ai/aiService.js` (provider-neutral,
  nur konfigurierte Aktionen, kein Auto-Schreiben); Kontext-/Action-Vertrag pro
  Seite (z. B. `buildDailiesAssistantContext(pageStore)`); Settings in
  `hgc-config` (Opt-in, Provider/Modell, API-Key lokal, keine Sync-Übertragung
  des Keys). Ohne Key/Offline: klare Hinweise und normale manuelle Bedienung.
- **Dailies-Edit (erster Einsatz):**
  - Button oben links **vor den Modulen** (gleiche Grifffläche wie KI-Button
    anderer Seiten, kein Hover-Glow).
  - Panel zeigt Vorschläge als Vorschau/Diff (welche Module hinzukommen,
    Reihenfolge, Titel) mit „Übernehmen“ / „Verwerfen“; Übernahme nutzt die
    bestehenden `dailiesPageStore`-Aktionen (Module anlegen/verschieben) und
    ist rückgängig machbar (Snapshot). Manuelles Bearbeiten bleibt vollständig
    als zweite Option erhalten.
  - KI darf nur erlaubte Werkzeuge aufrufen (`addModule`, `moveModule`,
    `renameModule`); keine freien Store-Schreibzugriffe, keine automatische
    Buchung von XP/Quest-Fortschritt.
- **Voice (erster Einsatz Storyline-Konsole):**
  - Push-to-Talk-Mikrofonbutton in der Storyline-Eingabe (Start/Stopp sichtbar);
    Transkript landet im bestehenden Eingabefeld und nutzt die vorhandene
    Intent-Erkennung/Subbefehle. Kein Dauer-Mithören/Wake-Word in V1.
  - Browser-Spracherkennung wo verfügbar, sonst klarer Fallback auf Tippen;
    Berechtigung nur auf Klick, Fehler (verweigert/offline) als Toast; Audio
    wird nicht gespeichert. Schreibende Befehle (Sleep/Track) weiterhin mit
    Bestätigung wie im Chat.
- **App-Zugriff (eigene Phase):** Teilen-Ziel/Deep-Links/Android-Intents aus
  bestehenden TODOs bündeln; nicht Voraussetzung für KI-Button/Voice.
- **Phasen:** 1) KI-Button + Dailies-Entwurf/Vorschau/Übernahme; 2) Voice-
  Push-to-Talk in Storyline; 3) weitere Seiten/App-Zugriff; 4) optionale
  Provider-Erweiterungen. Tests: ohne Key, Netzwerkfehler, abgelehnte
  Berechtigung, Abbruch mitten im Entwurf, manuelle Bearbeitung danach.

**Offene Fragen (C-04)**

1. Welche Apps/Plattformen zuerst (Android-App, PWA-Browser, Desktop)?
2. Voice zuerst nur Push-to-Talk auf Storyline oder auch globale Aktivierung?
3. KI-Button als schwebender Button, Header-Icon oder pro Seite kontextuell?
4. Welche Schreibaktionen darf KI nach Bestätigung ausführen (z. B. Module
   anlegen, Quest erstellen, Sleep buchen)?

---

## C-05 — Audio-Queue & Playlist-Aktionen

**Beobachtung (Analyse, noch nichts geändert)**

- Start eines Titels in der Bibliothek übernimmt die gesamte sichtbare Liste als
  Queue (`playQueue`), dadurch steht nach dem ersten Abspielen die ganze Liste in
  der Wiedergabeliste.
- „Zur Wiedergabeliste hinzufügen“ hängt bewusst ans Ende an; „Als Nächstes“
  fügt immer bei `queueIndex + 1` ein → mehrfach hintereinander kehrt die
  Klickreihenfolge um (neuester Titel steht vorn).
- Playlist-Menüs („Zu Playlist“) sind davon getrennt und funktionieren als
  manuelle Playlists.

**Lösungsidee**

- Einfüge-Logik zentralisieren: „Als Nächstes“ fügt hinter den letzten bereits
  als „Als Nächstes“ vorgemerkten Titel ein (Klickreihenfolge bleibt), nicht
  wieder vor die früheren.
- Klare Semantik/Labels: „Ans Ende der Warteschlange“ vs. „Als Nächstes“;
  Entscheidung, ob der Start eines Titels weiter die ganze Liste oder nur den
  Titel spielt (optional Einstellung/Kontext).
- Rückgängig/Entfernen, Duplikate erlaubt?, Tests mit Playlist-/Ordner-Herkunft.

**Ausarbeitung V1 (24.12.2026)**

- **Queue-Modell (Vorschlag, in `useMusicPlayer.js`):**
  - `queue` bleibt die sichtbare Reihenfolge; Einträge bekommen intern eine
    stabile Queue-ID/Markierung (ohne die Track-Objekte aus Stores zu mutieren,
    z. B. parallele Metadaten-Map oder Wrapper), damit „manuell als Nächstes
    eingereiht“ eindeutig markierbar ist.
  - `addToQueue(tracks, {playNext: true})`: Einfügepunkt = **hinter dem letzten
    zusammenhängenden „Next“-Eintrag nach `queueIndex`**; gibt es keinen, direkt
    nach `queueIndex`. Dadurch bleibt die Klickreihenfolge erhalten:
    `[A,B,C]` + X → `[A,X,B,C]`; + Y → `[A,X,Y,B,C]`; nicht mehr `[A,Y,X,B,C]`.
  - Wenn der aktuelle Titel in den Next-Block wechselt: Block-Rest bleibt
    markiert; neue „Als Nächstes“-Titel hängen ans Ende des Blocks (Option:
    bei jedem Titelwechsel direkt nach aktuellen Titel einfügen – offene Frage).
  - `addToQueue(..., {playNext:false})` bleibt Ans-Ende; Labels schärfen:
    „Ans Ende der Warteschlange“ statt missverständlich „Zur Wiedergabeliste“,
    Menü-Reihenfolge deutlich trennen.
  - Recompute/Guards bei `removeFromQueue`, `moveQueueItem`, `clearQueue`,
    `playQueue`, `loadQueue`, leerer Queue sowie Einzel-/Mehrfachauswahl;
    Rückgängig/Undo optional als Snapshot des Vorher-Zustands.
- **Startverhalten Bibliothek:**
  - Heute startet `playTrack` die ganze sichtbare Liste (`playQueue`). V1:
    Verhalten beibehalten und im Kontextmenü zusätzlich „Nur diesen Titel
    abspielen“ (Queue = [Titel]) anbieten; optionales Setting „Titelklick spielt
    nur Titel“ in `hgc-config`. So bleibt Album-/Playlist-Hören erhalten, ohne
    den Nutzer zu überraschen.
- **Playlist-Aktionen abgrenzen:** „Zu Playlist“ (manuelle Playlists, bestehende
  `useMusicPlaylistActions`) bleibt getrennt von der Warteschlange; Texte in
  DE/EN eindeutig („Warteschlange“ vs. „Playlist“), damit „Wiedergabeliste“
  nicht doppelt belegt ist.
- **Tests:** Reihenfolge mehrfach „Als Nächstes“; Einfügen bei leerer Queue;
  Titelwechsel in/aus Next-Block; Löschen/Verschieben des aktuellen Eintrags;
  Playlist-/Ordner-Start; Suche/Filter ändern die laufende Queue nicht.
- **Abnahmekriterien:** Drei Klicks „Als Nächstes“ ergeben Klickreihenfolge
  hinter dem laufenden Titel, „Ans Ende“ bleibt am Ende, keine doppelte
  Buchung/kein Queue-Verlust bei Trackwechsel/Reload (soweit bisheriges
  Verhalten), Menütexte eindeutig.

**Offene Fragen (C-05)**

1. Soll „Zur Wiedergabeliste“ ans Ende bleiben (Label schärfen) oder direkt
   nach dem laufenden Titel einfügen?
2. Soll Titelstart weiter die ganze sichtbare Liste spielen?
3. Wie soll „Als Nächstes“ bei mehreren Klicks sortiert sein (Klickreihenfolge
   vs. zuletzt zuerst)?

---

## C-24 — Layerbarer AudioPlayer (mehrere Instanzen, Stack, Breathing Tool)

**Ziel:** Das bestehende `AudioPlayer`-Tool (Optik, Bedienung, Views) wird
mehrfach instanziierbar (max. **12 Instanzen**), damit z. B. das alte
Breathing-Tool seine Breath-In-/Breath-Out-Player durch denselben Audio-Player
ersetzt. Alle Player bleiben getrennt sichtbar und überlagern sich nicht.

**Ausgangslage / Technik**

- `AudioPlayer.vue` nutzt derzeit den Singleton `useMusicPlayer()` mit
  Modul-State (`queue`, `currentTrack`, `<audio>`-Element, Volume, Loop,
  Queue usw.) und ist als globale Overlay-Leiste (plus Inline-Variante auf
  `/music`) gedacht. Mehrere Instanzen würden sich aktuell denselben Zustand
  teilen.
- **Umbau-Idee:** Player-Zustand pro Instanz kapseln (Factory/Klasse
  `createAudioPlayerInstance` oder Composable-Instanz statt Modul-Singleton),
  gemeinsamer Layer-Manager (`useAudioPlayerLayers`) mit Liste, `id`, `order`,
  `view`, `docked`, Position; bestehender Haupt-Player bleibt eine besondere
  Instanz (Queue/Music-Library nur dort), Breathing-Player sind eigene
  Instanzen mit Einzelquelle/Loop/Rate. Max-12-Limit zentral im Manager
  (13. Anlegen abgelehnt/toastet).
- **Layer-Stack:** Overlay-Container als Flex-Spalte mit kleinem Gap (z. B.
  8 px), zentriert bzw. am rechten Rand (`mini`/`docked`); jede Instanz ist ein
  eigener Slot. Einklappen einer Instanz verkleinert nur ihren Slot
  (`mini`/`docked`), die anderen rücken per Flex nach; Reihenfolge bleibt
  stabil. Kein `position: absolute` auf demselben Punkt mehr.
- **Reihenfolge:** Neuester Player erscheint **oben** im Stack (Empfehlung:
  bestehende Player bleiben an ihrem Platz, der neue schiebt sich von oben
  dazu; im Mini-Mode genauso am rechten Rand von oben nach unten). Alternative:
  neuester unten – dann müssen bestehende Player bei jedem Neuzugang wandern.
- **Breathing Tool:** Route `/breath` bindet die zwei Player (Breath In/Breath
  Out) als Layer-Instanzen mit deren WAV-Assets an; Loop-Checkbox und
  Playback-Rate aus dem alten Tool bleiben als Prop/Steuerung erhalten. Limit:
  Insgesamt max. 12 aktive Player-Layer.

**Stand:** Teil 1 (31.12.2026) umgesetzt: Library-Toggle in Video-/Musikbibliothek (`videoLibraryMultiPlayer`/`musicLibraryMultiPlayer`), First-Player-Architektur (erster Player bleibt unangetastet im Singleton-Haupt-Player; neue Audio-Titel als Extra-Layer oben im Stapel, neue Video-Panels links neben dem Haupt-Mini, max. 12 inkl. Haupt, 8-px-Gap); Breathing-Tool-Umstellung (`/breath`) offen.

**Offene Fragen (C-24)**

1. Neuester Player oben (empfohlen) oder unten?
2. Zählen Haupt-Player + Breathing-Player zusammen ins 12er-Limit?
3. Dürfen Breathing-Player Queue-Funktionen ausblenden (nur Play/Pause,
   Loop, Rate, Volume)?

---

## C-30 - Volume-Controls-Karte (Inputs/Outputs) (01.01.2027)

**Status:** Konzept, 01.01.2027 - nicht umgesetzt. Verweis: neues `components/audio/VolumeControlsCard.vue` (Name offen), `composables/useAudioPlayerLayers.js`, `useMusicPlayer.js`, `useVideoAudioCapture.js`, `VideoPlayer.vue`, `storeConfig.js`.

**Ziel:** Neben Audio- und Video-Player eine kleine, schlanke schwebende Karte „Volume Controls“ anbieten: oben kompakte **Inputs**-Liste aller Tonquellen (Musik-Hauptplayer, Audio-Layer, Video lokal/YouTube, Live-Capture) mit Mute + Pegel, unten **Outputs** (Master/Monitor/Output-Gerät). Kein voller DAW-Mixer – nur schnelle Pegelübersicht ohne die bestehenden Player-Menüs zu öffnen.

### UI/Erlebnis

- **Karte:** klein (~260–300 px breit, max. ~50–60 vh hoch, scrollbar), Glas-/Panel-Optik wie Player, frei verschiebbar/dockbar oder an Ecke angedockt, ein-/ausklappbar; Button zum Öffnen neben Audio-/Video-Player bzw. im Layout (Toggle persistiert, Default aus).
- **Aufbau:** Header (Titel, Collapse, optional X), Sektion **Inputs** und Sektion **Outputs**. Jede Zeile ist eine schlanke Zeile: Icon/Kanal, Name, Mute-Button, `QSliderWrapper compact` (0–100 %), Prozentwert rechts; inaktiv/leer gedimmt, aktive Quelle hervorgehoben; ein Klick auf Mute merkt sich den letzten Pegel.
- **Inputs (dynamisch):** Haupt-Audioplayer, jeder aktive Audio-Layer (max. 12), Video-/YouTube-Player (lokal + Capture getrennt, wenn Capture aktiv), Live-Capture-/Live-Mode-Ausgang; nur tatsächlich vorhandene/aktive Quellen erscheinen, leere Sektionen werden ausgeblendet.
- **Outputs:** Master-Volume (skaliert alle Quellen), Mute-all; optional Output-Gerät-Auswahl (Systemstandard/Lautsprecher/Kopfhörer) über `setSinkId`, nur anzeigen wenn Browser/API es unterstützt (Chrome/Edge), sonst ausblenden. Live-Capture-Popup läuft als eigener Output-/Monitor-Eintrag mit.
- **Settings:** Kartenposition/offen-Zustand + Master-Pegel in `hgc-config`; pro Quelle bleibt der bestehende Volume-Key die Wahrheit (keine doppelten Volume-States).

### Technik / Datenfluss

1. **Registry:** neuer leichter `audioMixerService` (Modul-Singleton) mit `registerSource(id, {label, kind, getVolume, setVolume, getMuted, toggleMute, isActive})` und `unregisterSource`; die bestehenden Player/Composables registrieren ihre Quellen. Die Karte liest reaktiv (Callbacks/Refs) und schreibt über die Player-APIs zurück.
2. **Bestehende Quellen:** `useMusicPlayer`/`useAudioPlayerLayers` (`volume`, `isMuted`), `useVideoAudioCapture` (`linkedVolume`/Capture-Master) und `VideoPlayer` (UI-Volume/Mute; bei aktiver Capture via `captureOutputActive` weiterhin Master-Gain im Popup). Keine neuen parallelen Lautstärke-Refs pro Quelle.
3. **Master/Output:** neuer `volumeControlsMaster` (0–1, Default 1) als separater Faktor in der Registry; Player-Anzeigen können optional den effektiven oder rohen Pegel zeigen (siehe offene Fragen). Output-Geräte: `enumerateDevices()` + `setSinkId` nur auf unterstützten Elementen/Contexts; Fallback = nur Master/Mute.
4. **Karte:** `VolumeControlsCard` mit Quasar-Komponenten (`QSliderWrapper compact`, `QBtn`/`BtnWrapper`, `QMenuWrapper`/`DialogShell` falls nötig), `QTooltip`, i18n DE/EN, dark/light, `prefers-reduced-motion`; Position wie DJ-Overlay (Pointer-Drag, Viewport-Clamp, gespeicherter Offset).

### Guards / Risiken

- Eine Wahrheit pro Lautstärke: Karte und bestehende Volume-Slider/Player-UI müssen synchron bleiben (keine Rundlauf-/Watcher-Schleifen); Mute merkt sich letzten Pegel > 0.
- YouTube/Cross-Origin: nur Lautstärke/Mute über bestehende Bridge (`setVolume`/`toggleMute`/Capture-Master), kein Audio-Graph-Zugriff; Capture-Popup-Regel (C-28) nicht brechen.
- `setSinkId` ist nicht überall verfügbar und liefert keine Gerätenamen ohne Permission → Feature-Detect, sonst Sektion „Output-Gerät“ ausblenden; Auswahl nur sessionlokal oder persistiert (offen).
- Karte darf Player/Timeline/Surfer nicht verdecken (Viewport-Clamp, z-index unter Dialogen/Menüs), max. 12 Layer → Liste scrollt; keine Änderung an Queue/Wiedergabe/Effekten.
- Kein Effekt-/EQ-Mixer: nur Pegel/Mute/Master; Live-Mode-/Surfer-/Reverb-Regler bleiben in ihren Menüs.

### Offene Fragen (Empfehlung)

1. Inputs nur aktive Quellen dynamisch oder feste Liste aller Player (inkl. inaktiver)? Empfehlung: dynamisch, inaktive ausgeblendet.
2. Master-Faktor `Master × Quellvolume` (empfohlen) oder Master schreibt direkt alle Quellvolumes?
3. Output-Geräte-Auswahl in V1 oder erst V2? Empfehlung: V1 nur Master/Mute, Geräte-Wahl als V2 bei API-Support.
4. Karte frei verschiebbar/dockbar wie DJ-Overlay oder fest an einer Ecke? Empfehlung: frei verschiebbar + Position persistiert.
5. Ein-/Aus-Button: wo? Empfehlung: kleiner Icon-Button neben Audio-/Video-Player-Toolbar (z. B. `mdi-tune-vertical`/`mdi-volume-high`).

**Todo:** `TODO.md` Volume-Controls.

## C-29 - Surfer-Effekt-Keybinds & Reverb (01.01.2027)

**Status:** Umgesetzt (01.01.2027): Web-Audio-Reverb-Bus (`ConvolverNode`, Pre-Delay, Bandpass aufs Surfer-Band, Damping/Return), prozedurale Impulse Response, R toggelt Reverb-Modus (Default aus, nur Surfer-Overlay), Space boostet im Modus den Reverb-Delay, Bounce-Back zieht den Hall zurück; Slider + Keybind-Checkbox in Settings/Vorlagen/Reset. Verweis: `AudioPlayer.vue`, `storeConfig.js`, `AudioDjTemplatesSettings.vue`; Keybind R läuft über `handleSurferKeyDown` (keybindService-Liste im UI).

**Ziel:** Live-Audio-Effekte im Surfer per Keybind an/aus schalten; erster Effekt ist **Reverb** mit Taste **R** (nur im Surfer-Overlay/Ansicht D, nur bei aktivem Live-Mode). **R schaltet den Reverb-Modus insgesamt um** (Default aus): Im Reverb-Modus ist Reverb aktiv und die Surfer-Keybinds sind auf Reverb-Regler umgelegt; R erneut → Reverb aus + zurück zu den normalen Surfer-Keybinds. Ohne Live-Mode bleibt der Sound unverändert (bestehender Live-Guard). Weitere Effekte (Delays, Chorus, Filter) können später über dieselbe Registry/Keybind-Struktur folgen.

### Native vs. Framework

- **Kein Framework nötig:** Die Web Audio API bringt alles Nötige nativ mit - `ConvolverNode` (Hall per Impulse Response), `DelayNode` (Pre-Delay), `BiquadFilterNode` (Damping/Höhen), `GainNode` (Dry/Wet/Return), `DynamicsCompressorNode` (Schutz). `<audio>`/`<video>` allein können kein Reverb.
- **Keine externen Audio-Dateien nötig:** Impulse Response prozedural als `AudioBuffer` erzeugen (abklingendes Rauschen + Early Reflections), Parameter Raumgröße/Decay erzeugen den IR neu (kurz gecacht). Optional später FOSS-IR-Presets (MIT/CC0), aber kein Tone.js/Howler-Zwang; eine kleine eigene Wrapper-Funktion reicht.

### UI/Erlebnis

- **Keybind R = Reverb-Modus:** R toggelt den kompletten Reverb-Modus nur solange das Surfer-Overlay aktiv ist (`surferControlsActive`, Ansicht D, DJ-Overlay offen, kein Input/Menü/Dialog); kein Konflikt mit W/S/A/D/Q/E/Space/F. Modus an: Reverb an + Keybind-Override; Modus aus: Reverb aus + normale Surfer-Keybinds. Optional Checkbox `audioPlayerDjKeybindReverb` (Default an) in der Keybind-Liste, Tooltip „R = Reverb-Modus an/aus“, HUD-Kurzstatus.
- **Keybind-Override im Reverb-Modus:**
  - **Leertaste (Hold/Space):** wirkt statt auf den Surfer-Boost auf den **Reverb-Delay** (Hall-/Pre-Delay-Boost); Halten erhöht/boostet den Delay, Loslassen nutzt Hold-Delay/Fade/Pull des Surfer-Hold-Modells für den Rückweg.
  - **Bounce-Back-Faktor:** wirkt im Reverb-Modus auf den **Hall-Delay-Rückzug** (stärkerer Bounce = weniger/weniger langer Hall-Delay, schnelleres Zurückziehen); die normale Surfer-Boost-Rückfederung bleibt in diesem Modus unberührt.
  - **A/D:** verschiebt weiter das Surfer-Frequenzband; der Reverb hängt bandbegrenzt daran (siehe unten).
  - **W/S:** bleibt Surfer-Tempo (kein Audio-Effekt).
- **Band-Reverb (nur Surfer-Frequenzband):** Der Reverb-Send wird bandbegrenzt um das Surfer-Band (`surferActiveRatio` + `surferJumpWidth`, A/D verschiebt es) gespeist – idealerweise nur der Frequenzbereich, in dem der Surfer springt/steht. Web Audio kann keinen exakten FFT-Bin isolieren; Umsetzung als Bandpass/Peaking-Kette (Bandpass mit Q aus Jump-Breite, optional 12 dB/Okt.) vor dem Convolver. Fallback/„wenn möglich“: Bandpass-Approximation; bei sehr schmalem Band hörbar, aber nie ganz trennscharf.
- **Settings (Surfer-Menü, Sektion „Look & Bewegung“ oder eigene Audio-Sektion „Live-Effekte“):** Reverb-Modus-Toggle/Status (Default aus), Mix 0–100 % (Dry/Wet, Default 30 %), Room Size 0–100 % (Small Room → Big Hall), Pre-Delay 0–250 ms, Decay 0,2–12 s, Damping 0–100 %, Band-Breite (Default aus Jump-Breite); alles kompakt als Label-Regler-Wert-Zeile, Doppelklick = Default.
- **Zustand:** Reverb-Modus und Regler persistieren in `hgc-config` (Default aus), in Vorlagen/Reset enthalten; R erneut schaltet den Modus (inkl. Bypass) aus, Regler bleiben erhalten.

### Technik / Datenfluss

1. `createLiveAudioGraph()` erweitert die Filterkette um einen parallelen, bandbegrenzten Reverb-Bus: Wet-Kette → **Band-Bus** (`bandPass`/`peaking` um Surfer-Frequenz, Q aus Surfer-/Jump-Breite) → `reverbSendGain` → `reverbPreDelay` (`DelayNode`) → `convolver` → `reverbDamping` → `reverbReturnGain` → `mixBus`; Dry-Zweig bleibt separat. `surferActiveRatio` verschiebt den Bandfilter live mit (A/D). Bypass per Gain-Rampe (kein Klick), Limiter bleibt am Ende.
2. Impulse Response: `createReverbImpulse(context, {roomSize, decay, damping})` erzeugt Stereo-`AudioBuffer` (Noise mit exponentieller Hüllkurve, Early-Reflection-Spitzen, Dämpfungs-Tiefpass); bei Änderung von Room Size/Decay/Damping neu generieren (kurz entprellt), aufräumen bei Unmount.
3. **Reverb-Modus + Keybind-Override:** `audioPlayerDjReverbMode` (Default false) steuert Reverb-Bypass und Input-Routing: Modus an → `handleSurferKeyDown` fängt Space ab und hält/boostet statt `surferHoldLevel` den Reverb-Delay (eigener Zustand/Envelope, Hold-Delay/Fade/Pull des Surfer-Modells wiederverwendet); `surferBounceBack` skaliert in diesem Modus den Delay-Rückzug (mehr Bounce = weniger Hall-Delay / schneller zurück). Modus aus → bestehende Surfer-Boost-/Jump-Logik unverändert.
4. Parameter-Push wie bei Live-Mode üblich über `updateLiveAudioEffects()`/neue `updateLiveReverbParams()`; aktiver Effekt nur bei `audioPlayerDjLiveMode && djMode && timelineTuneOpen && waveformViewMode === 'surfer'`; Reverb-Modus aus → Dry 1, Wet 0, Reverb-Return 0, Band-Bus umgangen.
5. Keybind in `handleSurferKeyDown`: `KeyR` toggelt `audioPlayerDjReverbMode` (persistiert) + `updateLiveAudioEffects()`; Space-Override nur in diesem Modus; `keybindService`/Keybind-Liste, Templates, Reset, Tooltip und i18n DE/EN ergänzen.

### Guards / Risiken

- Reverb nur im Live-Mode/Surfer; nie im Normalbetrieb oder bei YouTube-Capture (Capture bleibt visuell, C-28).
- Hörschutz/Limiter: Wet-Return begrenzen, Mix max. 100 %, Limiter hinter dem Bus, keine Rückkopplung im Graph; Bypass per Rampe.
- Impulse-Response-Erzeugung kostet kurz CPU → entprellen/cachen, nicht pro Frame neu bauen; Buffer bei Unmount/Reset freigeben.
- Tastatur-Guard: R nur bei fokussiertem Surfer-Overlay (nicht in Inputs/Menüs), keine Media-Shortcut-Kollision; `prefers-reduced-motion` nicht betroffen.
- Moduswechsel R muss Zustände sauber trennen: Beim Verlassen des Reverb-Modus Space-Hold-Boost stoppen, Delay-Envelope zurücksetzen (kein hängenbleibender Hall), beim Betreten normalen Surfer-Hold/Jump-Envelope pausieren; UI/HUD zeigt klar „Reverb-Modus an“.
- Bandbegrenzung ist eine Näherung (Web Audio kann keinen einzelnen FFT-Bin isolieren); falls zu unscharf, Bandbreite/Bandpass-Q als Setting oder Alternative: Reverb-Send nur bei Surfer-Peak-Frequenz mit schmalem Bandpass.

### Offene Fragen (Empfehlung)

1. Hall-Presets (Small Room / Hall / Big Hall) als schnelle Buttons zusätzlich zum Room-Size-Slider? Empfehlung: Slider + 3 Preset-Buttons.
2. Weitere Effekte demnächst per eigenem Keybind (z. B. Delay = T) oder R als Zyklus? Empfehlung: eigener Keybind pro Effekt, R bleibt exklusiv Reverb-Modus.
3. Reverb-Status nur sessionlokal oder persistiert? Empfehlung: persistiert, Default aus, Reset/Template enthalten.
4. Wie stark soll Space den Reverb-Delay boosten (Maximalwert in ms/%), und soll Bounce-Back nur den Rückweg oder auch die Room-/Hall-Zeit im Reverb-Modus skalieren? Vorschlag: Space addiert Pre-Delay bis +250 ms, Bounce-Back skaliert nur den Rückzug (Delay zurück auf Basiswert).

**Todo:** `TODO.md` Surfer-Reverb.

### V2-Konzept (01.01.2027): Reverb-Boost durch Surfer-Jump (ohne Frequenzabh?ngigkeit)

**Status:** Konzipiert, noch nicht umgesetzt. Vereinfacht C-29 V1: statt Bandpass + Pre-Delay-Boost wird der Reverb-Boost direkt an die Surfer-Jump-/Hold-Energie gekoppelt und liegt full-band auf dem Signal.

**Gepr?fter Ist-Stand:** R toggelt `reverbMode`; Reverb-Send l?uft ?ber `reverbBand` (Bandpass um `surferActiveRatio`/Jump-Breite), Space ist im Reverb-Modus auf Pre-Delay-Boost umgelegt (`surferReverbDelayHeld/Level`), und `updateSurferHeldBoost` pausiert im Reverb-Modus (`!reverbMode`). Genau diese Frequenz- und Delay-Abh?ngigkeit entf?llt in V2.

### Ziel

R schaltet den Reverb-Modus an/aus (Default aus). Ist er an, bleibt die normale Surfer-Steuerung aktiv: Space = Surfer-Jump/Hold; **W/S = Boost Up/Down** (Standard, nicht mehr Speed). Jeder Jump-/W-/S-Boost boostet den Reverb h?rbar (Wet-Anteil steigt); sobald der Surfer-Boost abebbt (Jump-Falloff bzw. Rubberband/Hold-Delay/Fade/Pull/Bounce-Back), sinkt der Reverb-Boost wieder auf den Basis-Mix. Erste Version ohne Frequenzabh?ngigkeit: Reverb bearbeitet das gesamte Signal, kein Bandpass/Surfer-Band, kein Pre-Delay-Boost.

### UI/Erlebnis

- **R = Reverb an/aus** wie bisher (nur Surfer-Overlay/Ansicht D, nur bei aktivem Live-Mode h?rbar; Default aus, Keybind-Checkbox bleibt).
- **Space:** kein Keybind-Override mehr; l?st normal Jump/Hold aus und verst?rkt damit den Reverb. A/D (Frequenz) und Q/E (EQ) bleiben unver?ndert.
- **W/S (Standard) = Boost Up/Down:** wie Jump normal, aber vertikal: W boostet nach oben (H?he), S nach unten (Tiefe) am Surfer-Band/Indicator; der Saucer/Selector/Anzeiger wird gegen ein Rubberband verschoben und federt nach dem Loslassen zur?ck (ged?mpft, kein harter Sprung). Audio: W = positiver Boost, S = negativer Boost/Cut; im Reverb-Modus speist die Boost-Energie zus?tzlich den Reverb-Wet-Boost (analog Jump).
- **Ctrl+W/S = Speed:** das bisherige W/S (Surfer-/Frame-Geschwindigkeit, `surferTempo`) wandert auf Strg+W (schneller) / Strg+S (langsamer); ohne Strg kein Tempo mehr.
- **HUD:** zeigt "Reverb ON" plus Boost-Pegel (0-100 %); kein Delay-Boost-Hinweis mehr.
- **Settings:** Mix, Room Size, Pre-Delay, Decay, Damping bleiben; Pre-Delay ist statisch (kein Space-Boost). "Nur Surfer-Frequenzband" wird f?r V1 ausgeblendet; Config-Key bleibt f?r Bestandsschutz erhalten (ignoriert).
- **Basis-Mix:** Reverb an = h?rbarer Basis-Hall (Mix-Regler, Default 30 %); Jump/Hold boostet dar?ber hinaus bis maximal 100 % Wet.

### Technik / Datenfluss

1. **Graph:** `outputGain -> reverbSendGain -> reverbPreDelay -> convolver -> reverbDamping -> reverbReturnGain -> mixBus`; der `reverbBand`-Bandpass wird f?r V1 umgangen/entfernt (keine Abh?ngigkeit von `surferActiveRatio` oder Jump-Breite). Damping bleibt globaler Tiefpass, IR-Berechnung unver?ndert.
2. **Envelope:** Surfer-Boost-Energie = `max(jumpEnvelope, holdEnvelope, boostUpEnvelope, boostDownEnvelope)`, jeweils auf 0..1 normiert (Jump-Falloff bzw. `surferHoldLevel`/W-S-Rubberband-Level relativ zur eingestellten St?rke). Sie nutzt automatisch Hold-Delay, Hold-Fade, Pull-St?rke und Bounce-Back ? der Reverb klingt also mit demselben Abdriften ab wie der Surfer-Boost. W/S-Rubberband: Push-Feder (Level steigt beim Halten), Release zieht per D?mpfung/Feder zur?ck auf 0; `Ctrl+W/S` bleibt reiner `surferTempo`-Pfad ohne Audio-Boost.
3. **Wet-Anteil:** `base = surferReverbMix / 100`; `wet = min(1, base + boostNorm * (1 - base))`; `reverbSendGain` = 1 bei aktivem Modus, `reverbReturnGain` = `wet` (oder stattdessen Send-Skalierung; ein Pfad reicht). Gl?ttung ?ber `setLiveAudioParam`-Ramps (Attack ~30-60 ms, Release folgt dem Surfer-Envelope), kein Delay-Boost mehr.
4. **Keydown/Envelope:** `handleSurferKeyDown` leitet Space im Reverb-Modus wieder in den normalen Jump-Pfad (`surferKeyState.jump`, `triggerSurferJump`); `updateSurferHeldBoost` l?uft auch bei `reverbMode` weiter. Default W/S steuert Boost Up/Down (Key State + Rubberband-Envelope), Ctrl+W/S setzt `surferTempo` wie bisher. Der bisherige `surferReverbDelay`-Zustand entf?llt bzw. wird nur noch f?r Kompatibilit?t zur?ckgesetzt.
5. **Capture:** `useVideoAudioCapture` spiegelt den Full-Band-Pfad und bekommt den berechneten `wet`/Boost (statt Bandfrequenz/Q/Delay-Boost); Verhalten identisch zu lokalem Audio.
6. **Reset/Guard:** Reverb aus, Ansicht verlassen oder Full Demo Refresh setzt Boost auf 0 und fadet Return auf 0; Dry-Pfad bleibt unber?hrt, Limiter bleibt am Ende, `liveMode`-Guard unver?ndert.

### Guards / Risiken

- Reverb nur bei `audioPlayerDjLiveMode` + Ansicht D; sonst rein visuell (bestehender Live-Guard).
- Kein Frequenzbezug in V1; `audioPlayerDjReverbBandOnly`, Bandfrequenz und Band-Q werden im Reverb-Pfad nicht mehr ausgewertet (Config-Kompatibilit?t bleibt).
- Wet-Return auf 1 begrenzen, Send nicht ?ber 1, Limiter dahinter; kein R?ckkopplungsweg; Bypass per Gain-Rampe.
- Moduswechsel R: Boost-Envelope zur?cksetzen, alten Pre-Delay-Boost-State stoppen, damit kein Hall/Effekt h?ngen bleibt.
- Tastatur-Guard: R nur bei fokussiertem Surfer-Overlay, keine Kollision mit Inputs/Men?s; Space bleibt im Reverb-Modus ein normaler Surfer-Jump (Hold liefert Dauer-Boost).
- **Ctrl+W-Browser-Risiko:** Browser reservieren Strg+W oft zum Schlie?en des Tabs (nicht immer per `preventDefault` blockierbar); in PWA/Desktop meist ok. Guard: `keybindService`/Capture-Keydown nur im Surfer-Fokus, preventDefault; im Konzept als Risiko f?hren, ggf. Fallback Ctrl+Shift+W/S, falls Browser-Tab schlie?t. W/S ohne Strg d?rfen nie vertippt Tempo ?ndern.
- W/S-Rubberband nur im Surfer-Overlay/Ansicht D; beim Verlassen/Reset/Fokusverlust Level sauber auf 0.

### Offene Fragen (Empfehlung)

1. Boost-Ziel: unabh?ngig von Mix bis 100 % Wet (Empfehlung) oder fester Boost-Betrag (z. B. +30 % Wet)? Empfehlung: bis 100 % Wet, Formel oben.
2. Soll der Reverb-Boost auch Room/Decay/Pre-Delay mitziehen oder nur Wet? Empfehlung: V1 nur Wet.
3. "Nur Surfer-Frequenzband" in den Settings ausblenden (Empfehlung) oder als deaktivierte Option stehen lassen? Empfehlung: ausblenden, Key bleibt gespeichert.

**Todo:** `TODO.md` Surfer-Reverb (V2).

## C-28 - Live-Mode: YouTube-/Online-Capture mit Audio-Boost (01.01.2027)

**Status:** Umgesetzt (01.01.2027): Hörbarer Capture-Pfad über separates Popup-Ausgabefenster (eigener AudioContext) + `getDisplayMedia` mit `suppressLocalAudioPlayback: true`/`preferCurrentTab` (verifiziert via `getSettings()`); Original bleibt als Capture-Quelle hörbar, `setCaptureOutputActive` hält Volume 100 %/unmuted, Lautstärke/Mute über Capture-Master; Live-/Reverb-/Surfer-Parameter werden auf den Capture-Graph gepusht, inaktiv Dry-Pfad; Fallback ohne verifizierten Tab-Capture = visuell + `captureLiveFallback`-Notify. Verweis: `useVideoAudioCapture.js`, `VideoPlayer.vue`, `VideoMiniPlayer.vue`, `AudioPlayer.vue`.

**Ziel:** Bei aktivem Live-Mode soll der per Tab-Capture (`getDisplayMedia`) abgegriffene Ton eines YouTube-/Online-Videos genauso wie lokales Audio durch die Surfer-/EQ-Filter laufen (Live-DJing/Equalizing) - ohne doppelten Ton und ohne Verlust der bestehenden Lautstärke-/Mute-Steuerung.

### UI/Erlebnis

- Kein neuer Schalter: `audioPlayerDjLiveMode` oben in den DJ-Settings steuert weiter alles; Hinweis im Toggle nennt später "lokal + Capture", sobald umgesetzt.
- Ablauf: Video im Mini-Player -> Musik-/Capture-Button wie bisher -> Tab-Audio freigeben; ist Live-Mode an, klingt das Video ab sofort über die Filterkette (Boost hörbar), sonst wie bisher direkt aus dem iframe.
- Beim Ausschalten/Stop/Capture-Ende: sofort zurück auf iframe-Ton.

### Technik / Datenfluss

1. `useVideoAudioCapture.startVideoAudioCapture()` baut den Graph: `MediaStreamAudioSourceNode` -> Analyser-Taps wie bisher (weiter Gain 0 für Visualizer) und zusätzlich `liveDryGain` / Filterkette (`lowshelf 250 Hz`, `peaking 1 kHz`, `highshelf 4 kHz`, `peaking` Surfer-Band, `DynamicsCompressor`-Limiter) -> `liveWetGain` -> `context.destination`. Beide Pfade über einen Mix-Bus, umschaltbar per Gain-Rampe (kein Klick).
2. AudioPlayer ruft wie lokal `updateLiveAudioEffects()` auf; Parameter (EQ-Level bzw. Surfer-Frequenz + Jump-Envelope) werden an die Capture-Instanz gepusht (`setVideoAudioCaptureLive(params)` als zentrale Modul-Funktion, kein zweiter Store).
3. Original-Video muten: `VideoPlayer` bekommt `setExternalMuted(muted)` (YouTube `mute/unMute`, ohne `isMuted`/`volumeLevel`-State zu verändern); Bridge in `registerVideoAudioLinkControls` erhält `setOutputMuted`. Capture-Ausgang nutzt `linkedVolume` als Gain; `setLinkedVolume` steuert im Live-Betrieb den WebAudio-Gain und aktualisiert weiterhin den Video-Volume-State.
4. Beenden: `stopVideoAudioCapture()` und Toggle aus rufen `setOutputMuted(false)`; Filter/Wet-Gain auf 0, Dry-Gain auf 1; bei Fehler/Verweigerung bleibt Originalton unverändert.

### Guards / Risiken

- Kein Doppelton: Original-iframe ist stumm, solange der Wet-Pfad aktiv ist; bei jedem Fehler/Stop Mute zurücksetzen; Initial-Volume nicht dauerhaft auf 0 schreiben.
- Browser-/Tab-Audio kann weiteren Tab-Ton enthalten (Tab-/System-Freigabe); Nutzerhinweis beibehalten; keine neue Berechtigung, gleicher `getDisplayMedia`-Flow.
- Zwei AudioContexts (lokal + Capture) möglich; immer nur ein aktiver Pfad, Filterparameter geklemmt (±9 dB, Limiter), Reset bei Capture-Ende/Unmount.
- Mute-/Volume-Konflikte: externes Mute-Flag in `VideoPlayer` respektiert Nutzer-Mute; UI bleibt synchron.
- Capture nicht verfügbar (Mobil, fehlendes `getDisplayMedia`, fehlende Freigabe): Desktop-only, Hinweis/Notification "Capture nicht verfügbar" über `Notify.create`; kein Fehlerdialog, kein Auto-Start.

### Entscheidungen (01.01.2027, abgenommen)

1. **Automatisch hörbar:** Sobald Live-Mode aktiv ist und die Capture läuft, geht der Capture-Ton automatisch (per Gain-Rampe/Fade, ohne Extra-Klick) über die Filterkette.
2. **Manueller Start:** Live-Mode wird nur über den Toggle gesteuert; die Capture startet weiterhin manuell über den Musik-Button (kein Auto-Start, kein separater Freigabe-Klick).
3. **Desktop-only + Notification:** Auf Mobil/ohne Tab-Audio-Freigabe erscheint der Hinweis "Capture nicht verfügbar" als Notification (`Notify.create`); kein Fehlerdialog.
4. **Capture nicht verfügbar:** Fehlt `getDisplayMedia` bzw. ist Capture nicht möglich, sendet die App eine Notification und belässt den Originalton unverändert.

**Todo:** umgesetzt 01.01.2027 (Eintrag in `TODO.md` abgehakt).

## C-27 — Wave Surfer: Spektrum-Visualizer als Surf-/Rhythmusspiel

**Status:** 📝 festgehalten (Prio P2 / `B` – coole Idee, noch nicht umgesetzt)
**Datum:** 01.01.2027
**Todo:** `TODO.md` Wave Surfer Visualizer

**Ziel:** Das Audio-Spektrum nicht nur anzeigen, sondern mit Keybinds und
Movesets spielerisch „bespielen“: mit WASD surft der Nutzer durch die
Frequenzen (links/rechts Bänder verstärken/absenken oder Fokus verschieben,
hoch/runter Wellen anheben/absenken bzw. Wellenform ändern) – wie ein
Wellenreiter auf der Live-Wellenform. Der Visualizer bleibt audio-nah; die
Wiedergabe/Lautstärke selbst wird nicht verändert.

**UI/Erlebnis**

- Eigener „Wave Surfer“-Modus im DJ-Overlay-Canvas oder als fokussierte
  Vollbild-Ansicht; ein Surfer-Marker/Cursor liegt auf Frequenzband/Zeit.
- WASD-Moves: `A`/`D` linke/rechte Frequenzhälfte anheben/absenken bzw.
  Fokus verschieben; `W`/`S` Welle anheben/absenken, Amplitude/Form ändern;
  `Space` hält/boostet; `Shift` für feine Schritte.
- Kombinationen/Sequenzen als Movesets (z. B. „Left Boost“, „Wave Ripple“,
  „Drop“) mit kurzen visuellen Effekten (Glow, Sparkles, HUD-Grid).
- Optionales HUD mit Flow-/Combo-Anzeige, „Wellenhöhe“ und Energie; ein
  entspannter Flow-Modus ohne Game-Over ist Default-Idee. `prefers-reduced-motion`
  reduziert Effekte, Funktion bleibt.
- Tastatur nur bei fokussiertem Visualizer und nicht in Inputs/Menüs/Dialogen;
  Konflikt mit bestehenden Media-Kürzeln (`A`/`D` = ±5 s im AudioPlayer) über
  eigenen Modus-/Fokus-Guard lösen.

**Datenfluss/Technik (UI → Logik)**

- UI: Visualizer-Canvas (bestehender AudioPlayer/DJ-Overlay-Canvas) bzw.
  eigener Modus → Composable `useWaveSurfer` (Session: Cursor, Band-Gain,
  Moveset, Combo/Flow, HUD) → bestehende Analyser-Daten.
- Audio: `getByteFrequencyData`/`getByteTimeDomainData` bleiben Quelle;
  Transformationen sind rein visuell (Band-Gain-Kurve, Frequenzmaske,
  Wellenform-Amplitude, Partikel/Glow). Keine Änderung an Datei, Queue,
  Lautstärke oder tatsächlicher Audioausgabe (V1).
- Render: Canvas2D/rAF; Input-Events (keydown/keyup) → gefederte Hüllkurven
  (Attack/Release) → Mapping auf Bänder/Welle; bestehende Effekte (Glow,
  Sparkles) und HUD-Grid werden wiederverwendet. Settings (Keybind-Preset,
  HUD) optional in `hgc-config`; Score/Session flüchtig.

**Guards/Risiken**

- Kein Eingriff in Play/Pause/Seek/Queue/Volume; keine dauerhafte Sperre von
  Media-Shortcuts; Esc verlässt den Modus.
- Capture-/YouTube-Ton (Tab-Freigabe) muss wie beim Live-Audio aktiv sein,
  sonst keine Daten; Audio bleibt hörbar, keine Rückkopplung.
- Performance: Band-/Wave-Transformationen pro Frame günstig halten, Cap bei
  Effekt-Partikeln; Mobile/Touch erst später (V1 Desktop-Tastatur).

**Umsetzung (01.01.2027):** Ansicht D (Wave-Surfer) als vierte Canvas-Ansicht umgesetzt: gleiches 3D-Perspektiv-Modell wie C, zusaetzlich Surfer-Overlay (Designs Board/Komet/Dart, Groesse, Trail, Bewegungs-Glaettung, Terrain-Glaettung X/Y, Struktur-Fade). Keybinds/Movesets/WASD aus C-27 bleiben offen.

**Keybind-Konzept A (01.01.2027, Vorschlag):**

- **W / Pfeil hoch** = Animation/Abtastung schneller, **S / Pfeil runter** = langsamer; Musik bleibt gleich schnell. Verknuepft mit dem Surfer-Tempo (temporaerer Multiplikator auf die Emissionsrate = `audioPlayerDjCanvasFps` * Speed; sichtbarer Wert/HUD; nicht in Config persistiert, Reset bei Loslassen/Esc).
- **A / Pfeil links** = Low-Frequency-Boost, **D / Pfeil rechts** = High-Frequency-Boost als rein visueller EQ (Band-Gain-Kurve mit weichem Attack/Release, keine Aenderung der Audioausgabe). Wirkung im Terrain/Graph sichtbar (Berge/Farben), kleine EQ-Kurve als HUD-Overlay.
- Tasten nur bei fokussiertem Surfer-Canvas; Konflikt mit Media-Kuerzeln (A/D ?5 s, Pfeile) ueber Fokus-/Modus-Guard; Esc/Blur setzt temporaere Modifier zurueck.
- Offen: Boost halten vs. einrasten, St?rke/Step, gleichzeitige Kombination mit WASD-Movesets aus C-27.
- **Stand 01.01.2027:** Keybind-Konzept A in Ansicht D umgesetzt (W/?/S/? Surfer-Tempo 0,25?3? mit R?ckfederung, A/?/D/? Low/High-Boost visuell auf Terrain, Canvas-HUD, Blur/Esc-Reset, Media-Shortcut-Guard); offen bleiben Move-Sets/Gameplay.

**Space-Jump-Konzept (01.01.2027, Ausbau):**

- **Erlebnis:** Leertaste ist der ?Jump? des Surfers: am aktuellen Surfer-Frequenzband entsteht ein kurzer Frequenzbuckel (neuer Berg/Welle) im 3D-Terrain, der mit den Slice-Frames nach hinten wandert und ueber die Struktur-Fade ausklingt. Zusaetzlich dezenter Ring/Hop am Surfer. W/S bleiben Tempo, A/D bleiben Low-/High-Boost.
- **Formen (BtnTabs):** Berg (Gauss-Peak), Welle (Doppelbuckel/Ripple), optional Comb (Mehrfachzacken). Standard: Berg.
- **Slider:** Staerke 20?200 % (Default 100), Breite 3?30 % Spektrum (Default 11), Attack 10?300 ms (Default 55), Dauer/Ausklingen 400?4000 ms (Default 1500), Falloff-Kurve 0,5?3,0 (Default 1,7), Stapel max. 1?5 Pulse (Default 4); Overlay: Ring ein/aus, Hop-Hoehe 0?200 % (Default 100). Alle Slider mit Doppelklick auf Default.
- **Technik:** Puls-Array `{ratio, startedAt, strength, form}`; beim Sampling nach Terrain-Smoothing/EQ wird pro aktivem Puls eine Gauss-/Ripple-Funktion auf die Bandwerte addiert (Clamp 255), danach normale Farb-/Fade-Pipeline. Ring/Hop im Surfer-Draw aus der Puls-Envelope. Zeitbasis performance.now; abgelaufene Pulse werden entfernt; Reset bei Blur/Esc/Moduswechsel.
- **Persistenz/Vorlagen:** eigene Keys `audioPlayerDjSurferJumpStrength`, `-Width`, `-Attack`, `-Duration`, `-Falloff`, `-Stacks`, `-Form`, `-Ring`, `-Hop` sowie `audioPlayerDjSurferHoldStrength/-Delay/-Fade/-Pull` und `-BounceBack`; in `hgc-config` + Vorlagen speicherbar, Reset ueber Perspective-Reset. (01.01.2027 erweitert: Jump-Dauer bis 12 s, Attack bis 1000 ms, Falloff bis 6, Stacks bis 8, Stärke/Breite bis 300 %/50 %, Hold-Delay/Fade bis 12 s, Pull 10–300 %, Bounce 0,1–8×; Abklingrate = Bounce × Pull / Fadezeit.)
- **Risiken:** rein visuell (kein Audio-Effekt), CPU O(Baender ? Pulse) = 48?5 unkritisch; Werte clampen; Space-Guard darf Play/Pause ausserhalb des Surfer-Fokus nicht kapern.

**Offene Fragen (C-27)**

1. Eigener Modus im DJ-Overlay oder separater Vollbild-„Wave Surfer“?
2. Flow-Modus (ohne Score) als Default oder Score/Combo/Level?
3. Nur visuell oder auch Audio-Effekte (EQ/Gain) – Letzteres braucht
   Audio-Graph-Umbau und Schutz vor Hörschäden/Feedback?
4. Welche Keybinds/Movesets (WASD, Pfeile, Gamepad) und wie Konflikt mit
   `A`/`D` ±5 s im AudioPlayer lösen?
5. Replay/Aufzeichnung der Move-Sequenz oder Export gewünscht?

---

## C-26 — Audio-Timeline Fine-Tune (Hover-Overlay ± Buttons)

**Ziel:** Am PC kann der Nutzer beim Hover über die Audio-Timeline die
Wiedergabeposition sekundengenau „wie ein DJ“ nachjustieren – leichte
Millisekunden-Schritte nach vorn/hinten, ohne Trackwechsel oder Neustart.

**UI/Erlebnis**

- Hover (oder Tastaturfokus) über der Timeline blendet eine kleine schwebende
  Pill **über der Timeline** ein: `−` · `+` (dazwischen optional aktuelle Zeit
  bzw. Delta wie `+50 ms`). Beim Verlassen der Timeline/Buttons verschwindet
  sie; sie blockiert keine Klicks auf den Slider (nur oberhalb positioniert,
  `pointer-events` nur auf der Pill).
- Klick auf `+` = Position um einen Schritt nach vorn, `−` = zurück
  (z. B. Standard 50 ms; per Strg/Shift feiner/gröber oder Presets
  10/50/100/250 ms). Gedrückt halten = kontinuierliches Nudge (Wiederholung per
  rAF/Intervall, am Rand geklemmt auf `0…duration`).
- Für alle Audio-Player (Haupt + Extra-Layer) identisch, jeweils am eigenen
  `seek`/`currentTime`; funktioniert auch im Small-View, sofern Timeline sichtbar.
- Touch: optional Long-Press; V1 Desktop-Hover. `prefers-reduced-motion`:
  kein Einblend-Effekt, nur Funktion.

**Technik-Optionen**

1. **Präziser Seek-Nudge (Empfehlung V1):** Button ruft
   `seek(currentTime ± stepSeconds)` (bestehende `useMusicPlayer.seek`/
   Layer-Controller `seek`, sekundengenau auf Millisekunden via Float). Kein
   Rate-Eingriff, kein Drift, kein Ton-Pitch, Track/Queue bleiben unverändert.
   Bei laufender Wiedergabe spielt es ab neuer Position sofort weiter; bei
   Pause bleibt pausiert. Am Ende/Anfang sauber clampen.
2. **DJ-Pitch-Bend (optional V2):** Solange `+`/`−` gehalten wird, läuft
   `playbackRate` kurz z. B. 1,02× bzw. 0,98× und federt beim Loslassen auf 1×
   zurück (rAF-Wiederholung, `preservesPitch=true`). Fühlt sich beim Halten
   lebendiger an, ist aber ungenauer und braucht Rate-Guard (nicht mit
   globaler Geschwindigkeit/Speed-Menüs verwechseln).
3. Kombination: kurzer Klick = Seek-Nudge (Option 1), Halten = temporärer
   Pitch-Bend (Option 2) plus kontinuierlicher Seek-Fallback.

**Guards/Risiken:** Keine Änderung an Queue/Statistik/Volume; während Drag
am Slider kein Overlay-Konflikt; Buttons stoppen Event-Propagation;
`seek` darf `NaN`/negative Werte nicht übernehmen; wenn Track wechselt oder
endet, Overlay schließen/Delta zurücksetzen. Kein Speichern nötig.

**Offene Fragen (C-26)**

1. V1 nur Seek-Nudge oder direkt Pitch-Bend beim Halten?
2. Schrittweite Standard 50 ms oder feiner (10/25 ms)?
3. Overlay nur bei Hover oder auch dauerhaft im Player (Toggle)?
4. Sollen die Buttons auch per Tastatur/Shortcut erreichbar sein?

**Umsetzung (31.12.2026):** Seek-Nudge (±50 ms), Pitch-Bend-Slider (±5 %, federt zurück) und Live-Waveform sind eingebaut, aber hinter dem neuen **DJ-Mode** (`hgc-config.audioPlayerDjMode`, Default aus, Toggle oben im Player-Zahnradmenü) gekapselt: ohne DJ-Mode kein Overlay. Live-Waveform per nativem Web Audio API (AnalyserNode + Canvas/rAF), Graph erst bei laufendem `AudioContext`. Overlay dreizeilig: Canvas oben, `BtnTabs` für vier Canvas-Modelle (Linie, Spiegel, Balken, Punkte; `hgc-config.audioPlayerDjCanvas`), Fine-Tuner unten. Canvas-Klick cycelt drei Ansichtsmodi: Live, Verlauf (rollierende Offscreen-Historie nur im RAM, Freigabe bei Overlay zu/Unmount) und 3D-Perspektive (65→64 Frequenzslices wandern von vorne nach hinten, neueste vorne fixiert, Tail verblasst; Canvas2D-Vektor; Modelle Frequenz und Stereo L/R; Farben Primary und Heatmap). Verlauf mit drei `BtnTabs`-Modellen: Wasserfall (scrollend), gespiegeltes Spektrogramm (Audacity-Stil, Default-Heatmap, dB-Legende, Mittellinie) und gespiegeltes Spektrogramm in Primary-Farbe (wie Wasserfall). Auflösung über Zahnrad-Menü (`QMenuWrapper`): Niedrig (Default), Hoch, Ultra – steuert Pufferskalierung, `fftSize` (256/1024/2048) und Smoothing (`hgc-config.audioPlayerDjHistoryResolution`). Overlay an Kanten/Ecken ohne Handles resizebar (Canvas wächst mit), Größe/Offset persistiert in `hgc-config`, Doppelklick auf Kante/Ecke setzt auf Default zurück. Verlauf-Canvas rendert in Display-Auflösung (DPR), skaliert die Historie beim Resize in den neuen Puffer (keine Unterbrechung) und blendet ab 380 px Breite/150 px Höhe Achsen-Labels ein (Hz, Zeit, dB-Legende im Spektrogramm).

---

## C-25 — Media-Timestamps: wichtige Zeitmarken pro Video-/Audio-Datei

**V1-Umfang (abgestimmt 31.12.2026):** Ein Timestamp besteht nur aus **Zeit +
Label** (`{id, timeSec, label}`) und springt per Klick direkt zur Stelle.
Notiz, Farbe, manuelle Zeit-Eingabe, Timeline-Segmente und Datei-Export sind
später optional; V1 bleibt bewusst schlank.

**Speicher-Konzept (Empfehlung: eigener Store)**

- **Warum eigener Store (`hgc-media-timestamps`):** funktioniert einheitlich
  für lokale und Online-Videos, lokale und Online-Audio-Titel, Mini-Player und
  Audio-Layer; die bestehenden komplexen Video-/Musik-/Sources-Stores,
  Normalisierungen, Merge- und Rating-Pfade bleiben unangetastet. Inline im
  Video-/Track-Record wäre einfacher, würde aber Sync-/Merge-Logik und
  Duplikat-Bereinigung in mehreren Stores anfassen.
- **Schlüssel/Identität:** `mediaKey` = fester Namespace + Record-ID aus dem
  jeweiligen HGC-Store: `video:<hgc-video-library.id>`, `audio:<hgc-music.id>`
  (lokale Titel), `audio-source:<hgc-sources.id>` (Online-Titel). Nicht der
  Dateipfad als Schlüssel; `assetKey`/`path`/`youtubeId` werden nur als
  Recovery-Hinweis mitgespeichert. Jeder einzelne Timestamp-Eintrag hat
  zusätzlich eine eigene `id` (UUID) für Editieren/Löschen/Sync; die
  Zuordnung Datei ↔ Timestamps läuft über `mediaKey`. Bei Datei-Rename bleibt
  die Record-ID stabil; fehlt die Datei, bleiben Timestamps sichtbar mit
  „Datei fehlt“-Hinweis.
- **Datenmodell (Vorschlag):**
  ```json
  {
    "schemaVersion": 1,
    "media": {
      "video:abc123": {
        "kind": "video",
        "store": "hgc-video-library",
        "mediaId": "abc123",
        "timestamps": [
          {
            "id": "uuid",
            "timeSec": 123.4,
            "label": "Wichtige Stelle"
          }
        ]
      }
    }
  }
  ```
  `timeSec` = Sekunden (Zahl, auf 0.1 s normiert), automatisch nach Zeit
  sortiert; `label` = frei vergebener Name des Timestamps (Fallback formatierte
  Zeit `02:03`). Notiz/Farbe sind spätere optionale Erweiterungen.
- **Persistenz:** neuer Storage-Key `hgc-media-timestamps` (Sync + Fullbackup,
  gleiche Envelope-Konventionen; keine Binärdaten). Lösch-/Aufräumlogik: beim
  Löschen einer Datei optional „Timestamps mitlöschen“ abfragen; verwaiste
  Einträge per Aufräum-Aktion entfernbar, nie automatisch still löschen.
  Maximal z. B. 50 Timestamps pro Datei (UI-Guard, Toast).
- **Keine Datei-Tags als Quelle in V1:** Audio-Tags (ID3/MP4/FLAC) und
  Video-Container unterstützen keine einheitlichen Zeitmarken; optional später
  „In Datei exportieren“ (MP3-CHAP/TXXX) als Zusatz, nie als Wahrheit.

**UI/Interaktion**

- **Setzen:** Bookmark-Button im laufenden VideoPlayer (Toolbar/Menü, auch im
  Mini-Player) und im AudioPlayer-Stack (Toolbar/Menü) mit Plus-Symbol:
  übernimmt die aktuelle Wiedergabezeit, öffnet ein kleines Eingabefeld für
  Label/Notiz (leer = Standardzeit) und speichert sofort; Toast als Bestätigung.
  Alternativ in der Bibliothek per 3-Punkte-Menü „Timestamp hinzufügen“ mit
  manueller Zeit `HH:MM:SS` (wenn die Datei gerade nicht läuft).
- **Anzeigen/Springen:** Im Video: kleine Marker-Punkte auf der Timeline,
  Klick springt zur Zeit; im Audio: Marker im Timeline-Bereich bzw. Liste im
  Timestamp-Dialog. Zusätzlich in der Library-Zeile ein kleines Badge/Icon mit
  Anzahl; 3-Punkte-Menü „Timestamps (N)“ öffnet die Liste. Liste sortiert nach
  Zeit, Klick springt und schließt das Menü, Stift editiert, Papierkorb löscht
  (kurze Bestätigung oder Undo).
- **Darstellung:** Labels einzeilig mit Ellipsis, Zeit in `mm:ss`/`h:mm:ss`
  rechtsbündig; mobil Dialog/Sheet (`DialogShell`), Touch-Ziele ausreichend
  groß; Dark/Light über bestehende Theme-Tokens, kein Hover-Glow.

**Technik/Anbindung**

- Neuer Store `stores/media/storeMediaTimestamps.js` + Service
  `services/media/mediaTimestamps.js` (Normalisierung, `add/update/remove/list`,
  `maxPerMedia`, Sortierung, Cleanup). Keine Buchung in Statistik/XP.
- Player liefern `getCurrentTime()` + `seek(seconds)` über ihre bestehenden
  Zustände (`useMusicPlayer`, Audio-Layer-Controller, `VideoPlayer`); ein
  gemeinsames `TimestampMarkerBar`/`TimestampList`-UI nutzt sie. Mini-Player-
  und Audio-Layer-Instanzen zeigen dieselben Marken für ihre jeweilige Datei.
- Nur aktive/aktuell geladene Datei akzeptiert „aktuellen Zeitpunkt setzen“;
  bei manueller Eingabe Zeit auf `[0, duration]` klemmen (falls Dauer bekannt)
  und `NaN`/negative Werte ablehnen.
- Tests/Guards: leerer/zu großer Zeitwert, doppelte Klicks (ID-Dedupe),
  fehlende Datei, Online-/Lokal-ID, Sync-/Backup-Roundtrip, Löschen einer Datei,
  Timestamp-Liste über 50, zwei Geräte (Merge nach `updatedAt`).

**Offene Fragen (C-25)**

1. V1 für Video und Audio gleichzeitig oder zuerst nur Video?
2. Setzen nur per Player-Button (aktuelle Zeit + Label) oder zusätzlich manuell
   über das Library-Menü?
3. Reicht eine Timestamp-Liste im Player-Menü (klick = springen) oder zusätzlich
   Timeline-Punkte?
4. Maximal 50 Timestamps pro Datei okay?
5. Timestamps in Sync + Fullbackup (Empfehlung) oder nur lokal?

---

## C-06 — Weitere bestehende Konzepte (Verweise)

Diese Konzepte liegen bereits in `AI-README.md`/`TODO.md` und werden hier nur
referenziert, bis sie als eigene Abschnitte ausgearbeitet werden:

- **Tages-Erlebnis / Heute-Module:** `/dailies`-Module, `today-opener`,
  `today-random`, `today-achievements`, Phase D Tagesloops (Details `AI-README.md`,
  Abschnitt Tages-Erlebnis; `TODO.md`).
- **Skilltree Kalorien-/Makro-Overlay:** Kalorien + Makros an Skillnodes,
  Rezept-Import/Snapshot (`AI-README.md` §9.3, `TODO.md`).
- **Abilities, Buffs & Animationen:** Ability-Tree, Buff-Engine/-Layer,
  Animationen, Prototypen (`AI-README.md` §9.19, `TODO.md`).
- **File Sync / Plattformen:** Datei-/Ordner-Sync, APK (Capacitor/SAF),
  Electron-Desktop, Android-Intent/Quellen-Verlauf (`TODO.md`).
- **Sync/Persistenz:** Delta-Sync, Chunks, Konflikte, Sicherheit (`TODO.md`,
  `AI-README.md`, `SECURITY.md`).
- **Library/Player:** Video-Controls-Overlay, Rating-Konflikt, Datei-Rating,
  Playlist-/Suche-Themen (`TODO.md`, `AI-README.md`).

---

## C-07 – Skillnode-Titel: Zeilenbegrenzung & Mehrzeiligkeit

**Status:** umgesetzt (25.12.2026, final wie Header-Node): `data.multiline` (Default aus = einzeilig mit Ellipse), kleine Checkbox „Mehrzeilig“ im Detail-Panel, ab aktiv Textarea + `pre-wrap`/`word-break`, Pille wird zur runden Box und wächst mit dem eingetragenen Text; Design A ebenso; Sizer/Titel-Varianten/2×-Zoom kompatibel. Die zuvor angedachte `titleLines`-Zahl (1–4) wurde verworfen. Todo in `TODO.md`
(„Konzept – Skilltree: Titel-Zeilen & Multi-Bilder“).

**Ziel:** Im Detail-Panel (Edit) pro Skill-Node einstellen, wie viele Zeilen der
Titel höchstens belegen darf und wie hoch/mehrzeilig der Titelbereich bleibt;
der Titel soll nicht unkontrolliert wachsen oder über die Node laufen.

**Ist-Stand:** `data.title` wird in `SkillNode.vue` als Titel-Pille
(`.skill-node__title--pill`, absolut oben mittig) bzw. in Design A im Fluss
gerendert; nur die feste Node-Größe klemmt Design-A-Titel global auf 2 Zeilen
(`skilltree-flow.css`). Header haben bereits `data.multiline` (Textarea +
`pre-wrap`, runde Pille) im Detail-Panel. Der 2×-Zoom skaliert die Titelpille
nicht mehr mit.

**Vorschlag (Option A, empfohlen): `data.titleLines`**

- Detail-Panel-Feld „Titel-Zeilen“ (Select/`BtnTabs` 1–4, Default offen, z. B. 2)
  speichert pro Node `data.titleLines` (ganzzahlig 1–4).
- Rendering: Titel-Container mit `line-clamp` = `titleLines`, fester Zeilenhöhe
  (`line-height × Zeilen + Padding`) und `overflow: hidden`; die Boxhöhe bleibt
  unabhängig von der Textlänge konstant („bleibt bei so vielen Zeilen“).
- Gilt für Pille und Design A; `skill-node__title--sizer` nutzt dieselbe
  Zeilenzahl, damit die Node-Höhe stabil bleibt; Titel-Varianten (Cycling) und
  2×-Zoom respektieren das Limit.
- Langes Wort: `overflow-wrap: anywhere`; Ellipse am Zeilenende.

**Alternative (Option B): Header-artiges `multiline`**

- `data.multiline` wie bei `SkillHeaderNode` (Textarea im Detail-Panel,
  `pre-wrap`, freie Zeilen, runde statt pillenförmige Box); Titel darf so hoch
  werden wie nötig, kann aber Nachbarn überlappen/Node-Layout verschieben und
  hat keinen festen Zeilenwert. Ggf. mit Option A kombinierbar (max. Zeilen +
  manuelle Umbrüche).

**Daten/Guards:** Kein neuer Store/Key; Feld reist in `node.data`
(Save/Sync/Export/Import/Undo/Redo/Backup) mit; Alt-Nodes ohne Feld behalten
bisheriges Verhalten (Fallback); ungültige Werte auf 1–4 klemmen; kein Verlust
bei Titel-Varianten oder Wechsel `coverLayout`/Design; i18n DE/EN.

**Offene Fragen (C-07)**

1. 1–4 oder 1–6 Zeilen, Default 2 oder „auto“?
2. Option A (feste Zeilenzahl) vs. Option B (Header-Mehrzeilig) oder beides?
3. Manuelle Zeilenumbrüche im Titel erlauben?
4. Pro Node oder zusätzlich pro Tree/global einstellbar?
5. Soll die Pille ab 2 Zeilen zur rechteckigen Box werden (wie Header)?

**Todo-Verweis:** `TODO.md` → „Konzept – Skilltree: Titel-Zeilen & Multi-Bilder“.

---

## C-08 – Skillnode: Bis zu 50 Bilder pro Node (Multi-Bild)

**Status:** Konzept (24.12.2026) – nicht umgesetzt; Besprechung später; Todo in
`TODO.md` („Konzept – Skilltree: Titel-Zeilen & Multi-Bilder“).

**Ziel:** Ein Skill-Node kann statt einem Bild bis zu 50 Bilder halten. Im
Detail-Panel werden alle Bilder oben in der Bild-Zeile parallel nebeneinander
(1 bis x) gezeigt; auf der Node bleibt das gewählte Cover sichtbar.

**UI/Erlebnis:** Bild-Zeile oben im Detail-Panel als horizontale, scrollbare
Thumbnail-Reihe (z. B. 40–48 px, Lücke 6–8 px), durchnummeriert 1–x; `+`-Tile
am Ende (bis 50, danach deaktiviert/Guard); Löschen je Bild, aktives Bild
markieren, Cover setzen (Stern/erste Position), Reihenfolge per Drag; Klick
öffnet Vorschau bzw. die bestehende Bildbearbeitung (Zoom/Pan/Reset). Leere
Reihe zeigt den bisherigen Upload-/URL-Picker. Einzelbild-Nodes wirken wie
1 Bild. Die Node zeigt weiterhin ein Cover (erstes/explizit gewähltes Bild) mit
bestehendem `imageFit`/Cover-Layout; optional später Indikator „x Bilder“.

**Datenmodell (Vorschlag V1):** `data.images: [{id, src, fit?}]` (max. 50),
`data.coverImageId` (Default erste); `data.image` bleibt als
Kompatibilitäts-Spiegel des Covers für alte Ansichten/Exporte oder wird beim
Laden migriert. Bestehende Upload-Pipeline (`readImageFileAsDataUrl`,
`maxDimension`/`quality`) pro Bild; Data-URL-Größe begrenzen und
Gesamtbudget pro Node warnen. Alternative V2 bei Größenproblemen: Bilder in
separatem Store/IndexedDB (`hgc-skill-images`), Node hält nur IDs/Referenzen;
V1 ist einfacher, lässt aber Tree-JSON/Sync/Backup wachsen.

**Guards/Risiken:** Harte Grenze 50 (UI, Import, Store-Validierung); leere/
kaputte Einträge filtern; kein Bildverlust bei Alt-Nodes; Export/Import/Backup/
Sync/Undo/Redo; Reihenfolge stabil; 50 Data-URLs können `hgc-skilltrees` und
Sync stark vergrößern (Komprimierung, Größenwarnung, ggf. V2); Thumbnails lazy
rendern; `imageFailed` pro Bild; Detail-Zeile horizontal scrollbar und
touch-freundlich; Löschen entfernt nur zugehörigen Fit/Ref.

**Offene Fragen (C-08)**

1. V1 (inline Data-URLs) oder V2 (separater Bild-Store)?
2. Cover = erstes Bild oder frei wählbar?
3. `imageFit` pro Bild oder nur fürs Cover?
4. Mehrere Bilder auch auf der Node (Karussell/Galerie) oder nur im Panel?
5. Erlaubte Quellen: Upload + URL wie heute, max. Datei-/Gesamtgröße?
6. Drag-Reorder schon in V1?

**Todo-Verweis:** `TODO.md` → „Konzept – Skilltree: Titel-Zeilen & Multi-Bilder“.

---

## C-11 – Video-Mini-Player: frei verschiebbar + 8-fach skalierbar

**Status:** 📝 Konzept ausgearbeitet, 26.12.2026, Prio A. Teil-Fix 26.12.2026
(Auto-Mini hat jetzt den Top-Left-Diagonale-Griff + proportionale
Breiten-Resize wie der globale Mini); freies Verschieben + 8-Griffe-System
weiterhin offen, Umsetzung erst nach „go“. Todo-Verweis: `TODO.md` → VideoPlayer.

**Ist-Analyse (Code geprüft):**

- **Globaler Mini (`VideoMiniPlayer.vue`):** Header ist Drag-Fläche
  (`startDrag`, frei verschiebbar mit 8-px-Viewport-Clamp). Resize aktuell nur
  über die 4 Ecken (`resizeCorners`, `.video-mini__handle--tl/tr/bl/br`);
  die Breite bestimmt die Höhe fest über 16:9 + Kopfzeile (`heightFor(width)`),
  `MIN_WIDTH = 200`, `MAX_WIDTH = 640` bzw. Viewport. Keine Kanten-Griffe,
  kein freies Seitenverhältnis. Der alte Top-Left-Handle ist noch vorhanden:
  `.video-mini__resize-handle` im Header (`mdi-arrow-top-left-bottom-right`,
  24×24, Opacity 0.7) plus zusätzlich der dezente Eck-Winkel
  `.video-mini__handle--tl` (14×14, Opacity 0.45) – sichtbar, wirkt aber doppelt.
- **Lokaler Auto-Mini (`VideoPlayer.vue`, `autoMiniDocked`; Video Library):**
  fest per CSS unten rechts (`.video-container--auto-mini`, Breite
  `min(360px, …)`, 16:9), nicht verschiebbar, keine Resize-Griffe und keine
  Handle in `.video-auto-mini-head` – deshalb dort auch kein sichtbarer
  Resize-Handle.

**Ziel / UI:**

- Einheitliches Verhalten für globalen Mini und Auto-Mini: Header = Drag-Fläche;
  Panel an allen 4 Ecken (nw/ne/sw/se) und 4 Seiten (n/s/e/w) per Pointer/Touch
  resizebar.
- Dezente sichtbare Griffe (Ecken-Winkel + Kanten-Leisten, Hover/Fokus
  deutlicher) mit großzügigen unsichtbaren Hit-Zonen an den Rändern; Cursor je
  Richtung (`nwse`/`nesw`/`ns`/`ew`), Touch `touch-action: none`.
- Min-Größe (Vorschlag: 200×150 gesamt inkl. 36 px Kopf, Video ≥ 114 px), Max =
  Viewport minus 8 px Rand; Panel bleibt immer vollständig im Viewport.
- Freie Breite UND Höhe (Seiten-Griffe ändern nur eine Achse, Ecken beide),
  Video `object-fit: contain` mit Letterbox statt erzwungenem 16:9; Kopfzeile
  bleibt 36 px. Der doppelte Top-Left-Handle wird in das 8-Griff-System
  integriert (entweder Ecken-Griff behalten oder durch einheitliche
  Ecken-Winkel ersetzen).

**Technik / Datenfluss:**

- `VideoMiniPlayer`: `width`/`height` statt `width` + `heightFor`; Resize-State
  mit Start-Rechteck + Kanten-Flags; Pointer-Events, `pointercancel`,
  `preventDefault`; gegenüberliegende Kante bleibt beim Resize verankert;
  `clampIntoViewport` für beide Achsen; Doppelklick/Pinch-Vollbild (`expanded`,
  Fullscreen) und Drag bleiben.
- Auto-Mini: Geometrie (x/y/w/h) als State statt CSS-Fixwerten; Header-Drag +
  gleiche 8 Griffe; bestehendes `autoMiniDocked`/Undock/Zurück/Fokus/Tastatur
  bleibt; Stage füllt Resthöhe (`flex: 1`, Video contain),
  `.video-container--auto-mini` bekommt Inline-Style.
- Gemeinsame Geometrie-/Resize-Logik in einem Composable bündeln, damit beide
  Mini-Varianten identisch clampen/resizen.
- Optional Persistenz (offene Frage): Position/Größe gerätespezifisch in
  `hgc-config` oder session-only.

**Guards/Risiken:** Kein Drag/Resize im expanded/Fullscreen; Klick vs. Drag
trennen; Textauswahl verhindern; Musik-Leiste/Bottom-Clearance im Default nicht
überdecken; Fenster-Resize/Rotation clamped; z-index/Portal; bestehende
Play/Pause-, Auto-Hide- und `wakeControls`-Flows nicht stören; Tastatur-Fokus
auf Griffe optional.

**Offene Fragen (C-11):**

1. Sollen Auto-Mini (Video Library) und globaler Mini beide frei
   verschiebbar/resizebar sein? (Empfehlung: ja, einheitlich)
2. 16:9 bei Ecken beibehalten oder freie Breite/Höhe? (Seiten-Griffe sprechen
   für frei)
3. Min-/Max-Werte bestätigen? (Vorschlag 200×150 bis Viewport−16, optional
   Max-Cap)
4. Position/Größe in `hgc-config` merken oder nur Session?
5. Alten Kopf-Handle behalten, entfernen oder mit Eck-Winkeln vereinheitlichen?

---

## Pflege dieser Datei

- Neues Konzept: Abschnitt mit ID, Status, Datum, Ziel, UI/Erlebnis, Technik,
  Guards, offenen Fragen und Todo-Verweis ergänzen; Index aktualisieren.
- Bestehendes Konzept: zuerst hier ändern/erweitern, dann Todo anpassen; bei
  Umsetzung Status auf ✅ setzen und Umsetzungsdetails kurz festhalten.
- Bei Widersprüchen gilt der Code (`AI-README.md`/Repo); diese Datei dann
  nachziehen.
