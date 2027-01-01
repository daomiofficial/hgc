# HGC — DESIGN

Globale Design-Defaults und Basis-Wrapper. Vorlage für jeden UI-Umbau:
**Basis-Wrapper zuerst, erst danach das seitenspezifische Design.**

> **Rangfolge:** Code = Wahrheit. Widerspricht diese Datei dem Code, gilt der
> Code; danach wird diese Datei korrigiert. Bestehende Design-Entscheidungen
> (Ausrichtung, Größe, Farbe, Abstände, Typografie) bleiben, bis der Nutzer
> sie ausdrücklich ändert.

---

## 1. Schichten-Modell (verbindlich)

Jede UI besteht aus maximal drei Design-Schichten. Nie eine Schicht
überspringen:

```text
1) Quasar-Rohbaustein        q-btn, q-menu, q-dialog, q-card, q-select …
        ↓
2) Basis-Wrapper (global)    BtnWrapper, QMenuWrapper, DialogShell,
                            DetailPanelWrapper, RichTextInput, …
        ↓
3) Spezifisches Design       pro Seite/Feature (SkillTree, Music, RLG …)
```

- **Schicht 2 ist überall gleich.** Fläche, Rand, Radius, Schatten, Form,
  Icon/Label-Slots, Default-Padding liegen im Wrapper.
- **Defaults (verbindlich):** `q-select` → **`QSelectWrapper`**, `q-menu` →
  **`QMenuWrapper`**, `q-slider` → **`QSliderWrapper`**, `q-date`/`q-time` →
  **`QDatePickerWrapper`/`QTimePickerWrapper`**, `q-dialog` →
  `DialogShell`, `q-btn` → **immer `BtnWrapper`** (`design="default"` oder
  `design="skilltree"`), das automatisch `toolbar-btn` trägt. Rohe
  `q-btn`/Quasar-Bausteine nur mit Grund (z. B. Tabellen-Zellen), dann hier
  als Abweichung notiert. Kein `q-btn` ohne Wrapper und ohne `toolbar-btn`.
- **Schicht 3 liefert nur Varianten** (Farben, Zustände, Content), niemals
  eine zweite Hülle um denselben Quasar-Baustein.
- Kein Feature baut `q-menu`/`q-dialog`/`q-btn`-Hüllen nach, wenn ein
  Basis-Wrapper existiert. Fehlt eine Variante: Wrapper erweitern, nicht
  kopieren.
- Neue Basis-Wrapper werden hier eingetragen, bevor sie breit verwendet
  werden.

---

## 2. Basis-Wrapper

### 2.1 Dialoge

| Wrapper | Pfad | Rolle |
|---|---|---|
| `DialogShell.vue` | `components/dialog/` | Einziger q-dialog/q-card-Rahmen: Breite (Default 420, `max 100vw-32`), optionaler Kopf, Body-Slot, Actions-Slot, `parchment` |
| `ConfirmDialog.vue` | `components/dialog/` | Bestätigung mit zwei Aktionen (50/50) auf `DialogShell` |
| `ConfirmDeleteDialog.vue` | `components/general/` | Löschbestätigung mit „Nicht mehr fragen“; eigener Rahmen (Soll: auf `DialogShell`) |
| `ButtonInfoDialog.vue` | `components/button/` | Info hinter einem Button; `mini` = kleines Icon, mobil Bottom-Sheet |
| `InputDialog.vue` | `components/general/` | Eingabe-Karte (Titel + Slot + Speichern/Abbrechen), wird in q-dialog/q-menu gehängt; keine eigene Dialoghülle |

Regeln: neue Dialoge bauen auf `DialogShell`; Aktionen über `BtnWrapper`
(`design="default"`, enthält `toolbar-btn`); Labels über i18n, keine
hartkodierten `ok`/`close`.

### 2.2 Flächen & Inhalte

| Wrapper | Pfad | Rolle |
|---|---|---|
| `GlowWrapper.vue` | `components/general/` | Hervorgehobene Bereiche: Varianten `none`/`glow`, Hover/Touch-Variante, optionales Wasserzeichen-Icon, klickbar per Maus/Tastatur |
| `IconImageMenu.vue` | `components/general/` | Cover-Trigger mit q-menu für Icon/Emoji/Bild-URL/Upload/Entfernen; read-only ohne `editable` |
| `RichTextInput.vue` | `components/general/` | q-editor-Wrapper (Toolbar, Farben, CSV-Tabelle, Mehrfachauswahl); Toolbar dicht, Buttons 22 px ohne Padding |
| `RichTextView.vue` | `components/general/` | Ausgabe: DOMPurify, Collapse (`collapsible`, `collapsedLines`) |
| `MiniInfoIcon.vue` | `components/general/` | Inline-Info-Icon mit Tooltip (max. 260 px), `text` + `size` + `design` (`info` Default / `warning` gelb / `error` rot) + optionales `icon`; fester Inline-Flex-Box mit 2 px Padding rundum, zentriert; Tooltip-Slot für Listen |
| `ConnectFolderDialog.vue` | `components/localFiles/` | Vollflächige Verbinde-Section: `label` oben, Pseudo-CTA darunter, ganze Fläche = `q-btn` (Hover/Ripple von Quasar); Props `label`, `cta`, `supported`, `unsupportedLabel`, `color`, `textColor`; Event `connect` |
| `LibraryPageLayout.vue` | `components/library/` | Gemeinsame Bibliotheks-Hülle: links `LibraryTree`, rechts Main-Slot; Props `showTree`, `treeWidth`, `resizable`, `stackOnMobile`, `treeBorder`, `gap`, `treeMaxHeight`, `treePadding`, `treeHint`; Slots `tree-footer`, `node-action`, `resizer`, Default; lib-spezifische Aktionen bleiben in der Seite. Genutzt von Video Library, Musikbibliothek und Sources |
| `LibraryTree.vue` | `components/library/` | Baum-Shell: `sections`-Modell (`all` kombiniert Lokal+Online, `local`, `online`; `createLibraryTreeSections`), Tabs über `BtnTabs` (36 px/14 px, wie bisherige Bibliotheks-Schalter), `MediaFileTree` als `q-tree`-Renderer, Hinweis + Footer-Slot; letzte Auswahl pro Section. Wird über `LibraryPageLayout` in Video, Musik und Sources genutzt |
| `LibraryItemThumb.vue` + `LibraryImagePreviewDialog.vue` | `components/library/` | Gemeinsame Thumbnail-Spalte + Zeilenbasis (`.library-list`/`.library-list-item`): 16:9, volle Zeilenhöhe, max. 2/12 Listenbreite, gleicher Platzhalterrahmen wie Video Library; Low-Res lazy per IntersectionObserver, Klick öffnet die globale Bildvorschau mit dynamischem Full-Size-Nachladen. Musik-Adapter `MusicLibraryTrackThumb.vue` (lokales Cover/YouTube), Listen progressiv über `useProgressiveList` |
| `LibraryEntryDialog.vue` | `components/library/` | Gemeinsames Add/Edit-Dialog-Gerüst für Video und Audio auf `DialogShell` (540 px): Kopf/Close, YouTube-Zeile mit Mini-Preview/Status, Haupt-Titelfeld, eingeklappte „Weitere Details“-Expansion mit `specific`-Slot, fester Footer. Weitere Slots: `url-action`, `url-hint`, `actions-leading`, `actions-hint`, `save-tooltip`; Fachlogik/Validierung bleibt in der jeweiligen Bibliothek |
| `LibraryFilterSection.vue` + `LibraryFilterToolbar.vue` | `components/library/` | Gemeinsame einzeilige Filterzeile: links Filter-Label mit Chevron (links = einklappen, rechts = ausklappen), aufgeklappt fest links Suche und Cloud vor den Filter-Inputs, dann spezifische Filter, Sortierung/Richtung/Reset, Suche und optionaler `actions`-Slot; eingeklappt nur Label + Zusammenfassung. Reset/Richtung grau wie inaktive Suche/Cloud. Genutzt von Workout Builder, Video Library, Musikbibliothek und Sources; Video-Filtercontrols in `components/video-library/VideoLibraryFilterControls.vue` |
| `FileLinkMiniTabs.vue` | `components/library/` | Sehr kleine Chip-Tab-Leiste (18 px, 12-px-Icons, nur Tooltips, `BtnTabs` mit Slot-Durchreichung) für File Links in Musik-, Video- und Sources-Zeilen: Tabs = Asset-Arten, aktiv = Bibliotheks-Store, Klick startet/öffnet das jeweilige Asset |
| `MusicRatingStar.vue` | `components/music/` | Favoriten-Stern der Musikzeile: Klick/Tap toggelt 0/5; Halten oder Links-Drag öffnet links ein direkt angedocktes `QMenuWrapper` mit 4 Zusatzsternen (1–4, Hauptstern = 5), Preview beim Ziehen, Loslassen committet, Escape/Pointercancel bricht ab |

### 2.3 Buttons & Toggles

| Wrapper | Pfad | Rolle |
|---|---|---|
| `BtnWrapper.vue` | `components/button/` | **Die** generische Button-Hülle für jeden `q-btn`; setzt automatisch `toolbar-btn`. Designs: `design="default"` (globaler Standard, flach/randlos/rund bei Icon-Only wie Sync-/Refresh-Button) und `design="skilltree"` (Fläche, Rahmen, Varianten). Props: `icon`/`label` (Slots), `size`, `radius`, `round`, `bordered`, `background`, `foreground`, `borderColor`, `hoverBackground`, `shadow`; Rest per `$attrs` (color, loading, disable, click, aria) |
| `SkillTreeToolbarButton.vue` | `components/skilltree/` | Baut auf `BtnWrapper design="skilltree"`; nur Skilltree-Toolbar-Design (Varianten, Tone, Gradient, Dark) |
| `BtnTabs.vue` | `components/button/` | Standard für Multi-Choice-Toggles (2+ Optionen): `q-btn-toggle`, dense/flat/unelevated, aktiv Primary, inaktiv Secondary; reicht Slots an `q-btn-toggle` durch (Options-Slots mit Tooltip) |

**Design-Namen für Absprachen:**
- **`default`** = globaler Standard-Button (wie Refresh/Sync in Musik-/Video-
  Bibliothek): flach, randlos, Icon-Only automatisch rund, Quasar-Farben/Ripple.
- **`skilltree`** = Skilltree-Toolbar-Button: eigene Fläche + Rahmen, Tone/
  Varianten.

Regeln: **jeder `q-btn` läuft über `BtnWrapper` und trägt `toolbar-btn`**.
Design nur über `design` wählen; keine zweite Hülle um `q-btn` nachbauen.
Bestehende rohe `q-btn` mit `toolbar-btn` sind technische Schuld und werden
bei Gelegenheit auf `BtnWrapper design="default"` migriert. Button-Gruppen
nie roh als `q-btn-toggle`.

### 2.4 Menüs

| Wrapper | Pfad | Rolle |
|---|---|---|
| `QMenuWrapper.vue` | `components/general/` | Menü-Hülle mit 3 Sections: `header` (optional), Default-Inhalt, `footer` (optional). Separatoren nur, wenn die Section Inhalt hat. Props: `showHeader`, `headerPadding` (Default **on**, 8 px) / `footerPadding` (Default **off**), `design` (`default`/`dark`, sonst global `hgc-config.menuDesign`), `resizable` (nur >600 px), `initialWidth`/`update:width`, `noParentEvent`, `offset` (Default `[0, 0]`), `persistent` |
| `SkillTreeMenu.vue` | `components/skilltree/` | Skilltree-Menü: Header (Badge-Umschalter, Suche, Breiten-Chevron), Inhalt (Trees/Skills), Footer (Import/Export/Teilen/Löschen) |

Regeln: Section-Padding kommt aus der Hülle, nicht aus den Inhalten
(Header standardmäßig gepolstert, Footer standardmäßig bündig).
Header/Footer optional; Design-/Resize-Logik gehört in den Wrapper.
**Default:** Jedes `q-menu` läuft über `QMenuWrapper` (Design, Sections,
Padding, Resize). Rohe `q-menu` nur mit Grund und als Abweichung notiert.

### 2.5 Detail-Panels

| Wrapper | Pfad | Rolle |
|---|---|---|
| `DetailPanelWrapper.vue` | `components/skilltree/` | Panel-Hülle: Rahmen/Rarity-Variablen, Slots `header`/`content`/`footer`, Separatoren, Scroll, Mobile-Sheet, Drag; Props `position`, `edgePadding`, `width` |
| `SkillDetailPanel.vue` | `components/skilltree/` | Baut auf `DetailPanelWrapper`; skill-spezifische Sections |

Regeln: Panel-Design (Border, Glow, Rarity, Scroll, Mobile) nur im Wrapper.

### 2.6 Selects & Eingabefelder

| Wrapper | Pfad | Rolle |
|---|---|---|
| `QSelectWrapper.vue` | `components/general/` | **Default für jedes `q-select`**: setzt `outlined dense options-dense`, Label inline über `label-slot` (Default an, `labelSlot`-Prop), reicht `modelValue`/`options`/Slots (`option`, `selected`, `label`, `no-option`) und nicht deklarierte Props (`clearable`, `use-input`, `stack-label`, …) an Quasar durch. Props u. a. `label`, `emitValue`, `mapOptions`, `optionLabel`, `optionValue`, `multiple`, `useChips`, `disable`, `hideBottomSpace`. `design`: `default` (normales Feld) \| `chip` (flach, klein, ohne Label, Badge-/Caret-Optik wie der Rarity-Chip im Skill-Detail-Panel) |
| `QDatePickerWrapper.vue` | `components/general/` | **Default für Datumsfelder** (`YYYY-MM-DD`, Anzeige `DD.MM.YYYY`): `q-input`-Label-Feld öffnet per Klick `QMenuWrapper` mit `BtnTabs` **Woche** (Default, 1 Zeile + Pfeile) \| **3 Wochen** (3 Zeilen) \| **Monat** (volles `QDate`). Zuletzt genutzte Ansicht in `hgc-config.datePickerView` (gerätespezifisch); Props `modelValue`, `label`, `dense`, `outlined`, `hideBottomSpace`, `disable`; „Heute“-Footer |
| `QTimePickerWrapper.vue` | `components/general/` | **Default für Uhrzeitfelder** (`HH:MM`, 24 h): `q-input`-Label-Feld öffnet `QMenuWrapper` mit `BtnTabs` **Uhr** (Default, `QTime` 24 h) \| **Scroll** (zwei scrollbare Zahlen-Spalten Stunden/Minuten). Zuletzt genutzte Ansicht in `hgc-config.timePickerView` (gerätespezifisch); Props wie Datum; Footer „Jetzt“/„Fertig“ |
| `GeolocationButton.vue` | `components/general/` | Wiederverwendbarer „Standort ermitteln/aktualisieren“-Button (Browser-Geolocation nur auf Klick, `v-model` `{latitude, longitude}`, Lade-/Fehlerzustand, optionale `requestLabel`/`refreshLabel`), mit `MiniInfoIcon`-Hinweis „nur lokal – kein Server“; Koordinaten bleiben beim Aufrufer |

Regeln: Auswahlfelder immer über `QSelectWrapper` (Label/Design kommen aus
der Hülle); Feature-CSS stylt nur Inhalte (Chips, IDs, Badges), nie die
Feld-Hülle neu. Ein eigener Select-Inhalt (Titel + Mini-ID) gehört in eine
spezifische Komponente, die `QSelectWrapper` nutzt (z. B.
`components/RLG/QuestLogSelect.vue`).

**Label-Regel (Default):** Das Label steht **inline im Select-Feld** — über
das `label`-Prop bzw. den `#label`-Slot mit `label-slot` (im
`QSelectWrapper` standardmäßig aktiv). Ein Label **außerhalb** (eigenes
Element über dem Feld) ist die Ausnahme: nur wenn das Layout es erzwingt,
mit `:label-slot="false"` und begründet. Neue Selects und Design-Overhauls
folgen immer der Inline-Regel.

### 2.7 Slider

| Wrapper | Pfad | Rolle |
|---|---|---|
| `QSliderWrapper.vue` | `components/general/` | **Default für jeden `q-slider`**: App-Design (7-px-Track, 17-px-Thumb, `primary`/`secondary`/`black`) plus einheitliches Hover-/Drag-Tooltip (im `body`-Portal, Glas-Pille hell/dunkel). Hover zeigt den Wert an der Mausposition, Drag/Pan den Wert am Thumb; `formatValue` formatiert die Anzeige. Passt sich dem Section-Wrapper an (horizontal 100 % Breite); `width`/`height` überschreiben die Größe (vertikal Default 38 × 200 px). Weitere Props: `min`, `max`, `step`, `snap`, `vertical`, `color`, `selectionColor`, `innerTrackColor`, `compact` (Menü-/Settings-Variante: dense + 4-px-Track + 12-px-Thumb; Settings-Regler stehen als tighte Zeile Label – Slider – Wert), `trackSize`, `thumbSize`, `disable`, `readonly`, `ariaLabel` |

Regeln: Slider immer über `QSliderWrapper`; Feature-CSS stylt nur die äußere
Section/Größe (Klasse am Wrapper), nie Tooltip, Track- oder Thumb-Design neu.
Tooltip-Daten kommen aus `formatValue` (z. B. Zeit oder Prozent), die Schrittweite
aus `step`/`snap`; vertikale Slider setzen `height` (und ggf. `width`).

---

## 3. Globale Design-Defaults

- **Abstände:** gleichmäßig, eine Skala; X/Y je Achse identisch. Sonderwerte
  nur als begründete Ausnahme.
- **Separatoren:** **kein Padding/Margin** – sie laufen randlos; Abstand
  entsteht nur durch die angrenzenden Sections.
- **Inhalts-Sections:** tragen das Padding (Header/Footer/Body je nach
  Wrapper-Prop). Padding gehört nie an den Trenner. Default: **8 px** auf
  allen Seiten.
- **Dichte:** kompakt ist Standard (Toolbars, Menüs, Settings). Kein
  großzügiges Padding ohne Grund.
- **Select-Labels:** immer **inline im Feld** (`label`/`label-slot` über
  `QSelectWrapper`); externes Label über dem Feld nur als begründete Ausnahme.
- **Dark/Light:** beide Modi prüfen. Flächen/Texte aus Theme-Variablen oder
  `color-mix`, keine Hell-only-Werte im Dark.
- **Icons:** immer mit Präfix (`mdi-…`, `fas …`), nie bar.
- **Typografie:** bestehende Größen/Weights nicht ungefragt ändern; Panels
  und Menüs bleiben bei ihren etablierten Werten.
- **Radien/Schatten:** Basis-Wrapper gibt Radius/Schatten vor; Feature-CSS
  überschreibt sie nicht ohne Auftrag.
- **Blur/Transparenz:** nur wo vorgesehen (z. B. Skill-Node/Overlays) und
  über die bestehenden Settings/Variablen.
- **Z-Order:** Inhalt unten → Ring/Auswahl → Overlays (Titel, Buttons) oben.

---

## 4. Kommando: Design-Overhaul

**Auslöser:** `Design-Overhaul` (deutsch/englisch gleich, Schreibweise egal), am besten mit Bereich: `Design-Overhaul: <Bereich>`.

**Nur auf ausdrückliche Ansage:** Ohne diesen Befehl wird **nicht** overhauled – auch wenn etwas „unsauber“ aussieht. Normale Prompts bleiben reine Aufträge.

**Bedeutung:** „Überarbeite den aktuell fokussierten Bereich nach den
Vorgaben dieser Datei.“ Konkret:

1. Fokus bestimmen: der zuletzt genannte Bereich (Seite, Komponente, Dialog,
   Menü, Sektion). Ohne klaren Fokus: **fragen**, nicht raten.
2. Bestehende Struktur lesen; Basis-Wrapper identifizieren und erzwingen
   (Quasar → Wrapper → spezifisch).
3. Nur Optik/Struktur ändern: Abstände, Dichte, Typografie, Flächen, Ränder,
   Zustände, Wrapper-Einsatz. **Keine** Funktions-, Daten- oder
   Verhaltensänderungen.
4. Scope-Grenzen respektieren: nur der fokussierte Bereich; keine
   Nachbarseiten „harmonisieren“.
5. Danach: kurzer Delta-Bericht (was, wo, warum) + offene Abweichungen.
   Dark- und Mobile-Prüfung (≤600 px) gehören dazu.

**Beispiele:**
- `Design-Overhaul: Skilltree-Toolbar`
- `Design-Overhaul: dieser Dialog` (mit sichtbarem/benanntem Dialog)
- `Design-Overhaul: Settings-Menü, nur Abstände`

**Ohne dieses Kommando gilt:** nur die ausdrücklich genannte Änderung.
Kein ungefragtes Aufräumen oder Umdesignen.

**Optionale Zusätze im Prompt:**
- `nur Optik` (Default) – keine Struktur-/Markup-Umbauten.
- `inkl. Struktur` – Wrapper/Section-Aufbau darf umgebaut werden.
- `nicht: <Bereich>` – explizit ausnehmen.

---

## 5. Reflektion: Wie den Overhaul ansagen?

Kurz und mit Scope:

```text
Design-Overhaul: <Bereich>
```

- **Bereich** = sichtbarer Name (Seite, Menü, Dialog, Sektion) oder
  „dieser <X>“ direkt nach dem Öffnen/Nennen.
- **Ein Bereich pro Prompt.** Mehrere Bereiche = mehrere Prompts.
- **Unsicherheit:** Formulierung „Bereich: X, wenn unklar frag nach“.
- **Nur Detail:** `Design-Overhaul: X, nur Abstände` – engt die Erlaubnis ein.
- **Struktur erlaubt:** `Design-Overhaul: X, inkl. Struktur`.
- **Nicht gewünscht:** ohne Kommando wird **nicht** designt; normale Prompts
  bleiben reine Aufträge.

---

## 6. Checkliste vor Abschluss eines Umbaus

- [ ] Basis-Wrapper verwendet (kein zweiter q-menu/q-dialog/q-btn-Rahmen)?
- [ ] Selects über `QSelectWrapper`, Menüs über `QMenuWrapper`?
- [ ] Select-Label inline im Feld (kein externes Label über dem Feld)?
- [ ] Section-Padding/Trenner aus dem Wrapper, nicht aus dem Inhalt?
- [ ] Buttons über `BtnWrapper` (`default`/`skilltree`, immer `toolbar-btn`); Gruppen `BtnTabs`?
- [ ] Abstände auf einer Skala, X/Y konsistent?
- [ ] Light **und** Dark geprüft?
- [ ] Mobile (≤600 px) unverändert bzw. bewusst geprüft?
- [ ] Keine fremden Bereiche verändert?
- [ ] `CHANGELOG.md` bei sichtbaren Änderungen ergänzt?

---

## 7. Bekannte Abweichungen (Stand 12.12.2026)

- `ConfirmDeleteDialog.vue` und `InputDialog.vue` nutzen (noch) nicht
  `DialogShell`.
- `InputDialog` + `InputDialogWithoutKeydown` sind fast identisch.
- `SkillDetailPanel.vue` reicht Sections noch durch; Inhalte liegen in
  `SkillTree.vue`.
- Einige Seiten nutzen noch rohe `q-menu`/`q-dialog`-Hüllen statt der
  Basis-Wrapper.
- **`QSelectWrapper` (14.12.2026) neu:** erst zwei Stellen umgestellt
  (`QuestLogSelect` für `/quests` und `/groceries`); die übrigen
  `q-select`-Felder sind noch roh und werden bei Gelegenheit migriert.
