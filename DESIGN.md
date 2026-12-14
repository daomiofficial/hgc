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

Regeln: neue Dialoge bauen auf `DialogShell`; Aktionen nutzen `toolbar-btn`;
Labels über i18n, keine hartkodierten `ok`/`close`.

### 2.2 Flächen & Inhalte

| Wrapper | Pfad | Rolle |
|---|---|---|
| `GlowWrapper.vue` | `components/general/` | Hervorgehobene Bereiche: Varianten `none`/`glow`, Hover/Touch-Variante, optionales Wasserzeichen-Icon, klickbar per Maus/Tastatur |
| `IconImageMenu.vue` | `components/general/` | Cover-Trigger mit q-menu für Icon/Emoji/Bild-URL/Upload/Entfernen; read-only ohne `editable` |
| `RichTextInput.vue` | `components/general/` | q-editor-Wrapper (Toolbar, Farben, CSV-Tabelle, Mehrfachauswahl); Toolbar dicht, Buttons 22 px ohne Padding |
| `RichTextView.vue` | `components/general/` | Ausgabe: DOMPurify, Collapse (`collapsible`, `collapsedLines`) |
| `MiniInfoIcon.vue` | `components/general/` | Inline-Info-Icon mit Tooltip (max. 260 px), `text` + `size` |
| `ConnectFolderDialog.vue` | `components/localFiles/` | Vollflächige Verbinde-Section: `label` oben, Pseudo-CTA darunter, ganze Fläche = `q-btn` (Hover/Ripple von Quasar); Props `label`, `cta`, `supported`, `unsupportedLabel`, `color`, `textColor`; Event `connect` |

### 2.3 Buttons & Toggles

| Wrapper | Pfad | Rolle |
|---|---|---|
| `BtnWrapper.vue` | `components/button/` | Generische Button-Hülle: `icon`/`label` (Slots), `size`, `radius`, `round`, `bordered`, `background`, `foreground`, `borderColor`, `hoverBackground`, `shadow`; Rahmen auf innerer Frame-Ebene |
| `SkillTreeToolbarButton.vue` | `components/skilltree/` | Baut auf `BtnWrapper`; nur Skilltree-Toolbar-Design (Varianten, Tone, Gradient, Dark) |
| `BtnTabs.vue` | `components/button/` | Standard für Multi-Choice-Toggles (2+ Optionen): `q-btn-toggle`, dense/flat/unelevated, aktiv Primary, inaktiv Secondary |

Regeln: jeder `q-btn` trägt `toolbar-btn` (außer der Wrapper gestaltet
bewusst eigenen Rahmen/Schatten). Button-Gruppen nie roh als `q-btn-toggle`.

### 2.4 Menüs

| Wrapper | Pfad | Rolle |
|---|---|---|
| `QMenuWrapper.vue` | `components/general/` | Menü-Hülle mit 3 Sections: `header` (optional), Default-Inhalt, `footer` (optional). Separatoren nur, wenn die Section Inhalt hat. Props: `showHeader`, `headerPadding` (Default **on**, 8 px) / `footerPadding` (Default **off**), `design` (`default`/`dark`, sonst global `hgc-config.menuDesign`), `resizable` (nur >600 px), `initialWidth`/`update:width`, `noParentEvent` |
| `SkillTreeMenu.vue` | `components/skilltree/` | Skilltree-Menü: Header (Badge-Umschalter, Suche, Breiten-Chevron), Inhalt (Trees/Skills), Footer (Import/Export/Teilen/Löschen) |

Regeln: Section-Padding kommt aus der Hülle, nicht aus den Inhalten
(Header standardmäßig gepolstert, Footer standardmäßig bündig).
Header/Footer optional; Design-/Resize-Logik gehört in den Wrapper.

### 2.5 Detail-Panels

| Wrapper | Pfad | Rolle |
|---|---|---|
| `DetailPanelWrapper.vue` | `components/skilltree/` | Panel-Hülle: Rahmen/Rarity-Variablen, Slots `header`/`content`/`footer`, Separatoren, Scroll, Mobile-Sheet, Drag; Props `position`, `edgePadding`, `width` |
| `SkillDetailPanel.vue` | `components/skilltree/` | Baut auf `DetailPanelWrapper`; skill-spezifische Sections |

Regeln: Panel-Design (Border, Glow, Rarity, Scroll, Mobile) nur im Wrapper.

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
- [ ] Section-Padding/Trenner aus dem Wrapper, nicht aus dem Inhalt?
- [ ] Buttons `toolbar-btn`; Gruppen `BtnTabs`?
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
