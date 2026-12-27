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
| C-11 | **P1 – jetzt** | Video-Mini-Player: frei verschiebbar + 8-fach skalierbar (4 Ecken + 4 Seiten) | 📝 ausgearbeitet | 26.12.2026 | `TODO.md` VideoPlayer |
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
