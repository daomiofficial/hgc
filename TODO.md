# HGC — TODO

Aktueller Arbeitsstand: **alle offenen Todos**, gruppiert nach Bereich.

| Datei | Rolle |
|---|---|
| `TODO.md` | ausführlicher Arbeitsstand — offene Todos (und zuletzt Erledigtes) |
| `TODO-ARCHIVE.md` | alte, erledigte und verworfene Todos + Brainstormings |
| `CHANGELOG.md` | lesbare Historie je Version/Build |
| `/changelog` | schlanke Kurzfassung für Nutzer im Frontend |
| `AI-README.md` | Architektur, Entscheidungen, Risiken |
| `concepts.md` | Default-Basisdatei für Konzepte/Ideen vor der Umsetzung |
| `SECURITY.md` | Auth/RLS/Sync-Sicherheit |

**Pflege:** Pro Commit bzw. Änderungsstack abhaken oder ergänzen. Erledigtes beim
Aufräumen nach `TODO-ARCHIVE.md` verschieben, nicht löschen.

---

## Konzept — Volume-Controls-Karte (01.01.2027)

- **Konzept:** `concepts.md` C-30 (Entwurf, nicht umgesetzt): kleine schwebende Karte „Volume Controls“ neben Audio-/Video-Player mit schlanker Inputs-/Outputs-Liste; dynamische Inputs (Haupt-Audio, Audio-Layer, Video/YouTube, Capture) je Zeile Icon, Mute, `QSliderWrapper compact`, Prozent; Outputs mit Master/Mute (Output-Gerät optional per `setSinkId` V2); zentrale Mixer-Registry (`audioMixerService`) über bestehende Player-Volumes, `volumeControlsMaster` in `hgc-config`, Position/Collapse persistiert, Karte mit Quasar/Wrappern, DE/EN. Offene Fragen in C-30.
- [ ] **`B` 🟩 🟠 — 01.01.2027:** Volume-Controls-Karte umsetzen: Mixer-Registry + Quellen-Registrierung (AudioPlayer, Layer, Video/Capture), `VolumeControlsCard.vue` (Inputs/Outputs, Mute, kompakte Slider, Drag/Dock, Collapse, Persistenz), Toggle-Button neben den Playern, Master-Faktor, i18n/Doku/Changelog; Entscheidungen aus C-30 klären.

## Konzept — Surfer-Reverb & Effekt-Keybinds (01.01.2027)

- **Konzept V2 (01.01.2027, konzipiert, nicht umgesetzt):** `concepts.md` C-29 V2: R = Reverb an/aus; Space = Jump/Hold, W/S = Boost Up/Down mit Rubberband, Ctrl+W/S = Speed (bisheriges W/S); Boost erh?ht Reverb-Wet-Anteil; mit dem Surfer-Envelope (Hold-Delay/Fade/Pull/Bounce-Back) klingt der Boost auf Basis-Mix ab; V1 ohne Bandpass/Frequenzabh?ngigkeit, kein Pre-Delay-Boost; Capture-Pfad gleich.

- **Konzept:** `concepts.md` C-29 (Entwurf, nicht umgesetzt): Web-Audio-Reverb nativ per `ConvolverNode` + `DelayNode` + Damping/Return (kein Framework, prozedurale Impulse Response); Taste **R** schaltet den kompletten Reverb-Modus (Default aus, nur Surfer-Overlay/Live-Mode): Modus an = Reverb an + Keybind-Override (Leertaste boostet Reverb-Delay, Bounce-Back zieht Hall-Delay zurück, A/D verschiebt das Surfer-Band), Modus aus = Reverb aus + normale Surfer-Keybinds. Reverb-Send bandbegrenzt um das Surfer-Frequenzband (Bandpass-Näherung). Slider Mix, Room Size (Small→Big Hall), Pre-Delay, Decay, Damping; Toggle/Regler in `hgc-config`, Vorlagen/Reset, Keybind-Checkbox, HUD-Status. Offene Fragen in C-29.
- [x] **`B` 🟩 🟠 — 01.01.2027:** Surfer-Reverb umsetzen: Reverb-Bus in `createLiveAudioGraph()` (Send/PreDelay/Convolver/Damping/Return, Rampe, Limiter), prozedurale Impulse Response, Settings-Slider/Toggle, Keybind R nur in Ansicht D (`handleSurferKeyDown`, Checkbox `audioPlayerDjKeybindReverb`), Default aus, Templates/Reset/i18n/Doku. — Umgesetzt 01.01.2027: Band-Reverb-Bus (Bandpass aufs Surfer-Band, Pre-Delay, Convolver mit prozeduraler IR, Damping, Return), R schaltet Reverb-Modus (Default aus), im Modus Space = Delay-Boost (Hold-Delay/Fade/Pull + Bounce-Back) und Bounce-Back = Hall-Rückzug; Slider Mix, Room Size, Pre-Delay, Decay, Damping, Band-only; HUD-Status; Config/Vorlagen/Reset/Keybind-Checkbox.

## Konzept — Live-Mode YouTube-Capture (01.01.2027)

- **Konzept:** `concepts.md` C-28 (abgenommen, baubereit): Bei aktivem `audioPlayerDjLiveMode` läuft per Tab-Capture (`getDisplayMedia`) abgegriffener YouTube-/Online-Ton durch dieselbe Filterkette wie lokales Audio (Dry/Wet-Mix, EQ, Surfer-Band, Limiter); Original-Video stummgeschaltet, Lautstärke über WebAudio-Gain, bei Stop/Fehler sofort zurück auf iframe-Ton. Entscheidungen: automatisch hörbar sobald Live-Mode an + Capture läuft, manueller Capture-Start über Musik-Button, Desktop-only mit Notification „Capture nicht verfügbar“.
- [x] **`B` 🟩 🟠 — 01.01.2027:** C-28 hörbarer YouTube-Capture-Boost: Same-Tab-Capture koppelt hörbaren Ausgang zurück (Feedback/Echo) bzw. Original-Mute stoppt die Quelle. Lösung: separates Audio-Ausgabefenster (Popup, eigener AudioContext) + `getDisplayMedia` mit `suppressLocalAudioPlayback: true`/`preferCurrentTab`, verifiziert via `getSettings()`, `VideoPlayer.setCaptureOutputActive` (Quelle 100 %/unmuted, Lautstärke/Mute über Capture-Master), Capture-Graph mit Live-/Surfer-/Reverb-Parametern; Fallback ohne verifizierten Tab-Capture strikt visuell + `captureLiveFallback`-Notify. — Umgesetzt 01.01.2027.


## Konzept – Wave Surfer Visualizer (01.01.2027)

- **Konzept:** `concepts.md` C-27 (festgehalten, Prio P2/B): Audio-Spektrum per Keybinds/Movesets „surfen“ – WASD verstärkt/verschiebt Frequenzbänder, hebt/senkt Wellen, Space/Shift als Modifier, Combos als Movesets mit Glow/Sparkles/HUD; rein visuell auf bestehenden Analyser-Daten, kein Eingriff in Audioausgabe/Queue; Fokus-/Shortcut-Guard wegen A/D ±5 s. Offene Fragen in C-27.
- [ ] **`B` 🟩 🟡 · 01.01.2027:** Wave-Surfer-Konzept weiter ausarbeiten/abstimmen (Modus-Ort, Keybinds/Movesets, Flow vs. Score, rein visuell vs. Audio-Effekte); danach V1 im DJ-Canvas umsetzen.

## Konzept – Game Loop 1.0: Tagesloop & Tool-Verbindungen (27.12.2026)

- **Konzept:** `concepts.md` C-12 (Phase 1–4, offene Fragen). Ziel: erst einen kleinen spielbaren Loop (Dailies → `today-goals` → Abhaken/Reward → Tagesrückblick/Storyline), dann Builder/Buffs/Serie.
- [ ] **`B` 🟩 🟡 · 27.12.2026:** Phase B (2): Training-Zeile in `today-goals` + Fire-Buff-Trigger im Builder + globaler `BuffLayer`/Memory-Runtime (Konzept 28.12.2026 in `concepts.md` C-12; Runtime/HUD aus C-13 ist umgesetzt; offene Fragen dort).
- [ ] **`B` 🟩 🟢 · 28.12.2026:** Phase C (2b, vorgemerkt): Eigenes Erfolgsfeedback statt simpler Toast-Notification – Erfolgsdialog/-animation (klein für Zeilenabschluss, groß für „Tag geschafft“/Buffs), bestehende Animationen/Wrapper, Queue, reduced-motion, abschaltbar.
- [ ] **`B` 🟩 🟠 · 27.12.2026:** Phase 3: Tages-Streak mit Gnadentagen, Meilensteine, Wochenreflexion, Achievement-Toasts.
- [ ] **`C` ◻️ 🟠 · 27.12.2026:** Phase 4: Buff-Engine/Store/Editor, Ability-Tree, Tutorial-Questline, Deep-Link-/Begriffs-Polish.

## Nächster Fokus – Nutrition-Gamification (29.12.2026)

- **Richtung:** Erst Nutrition-Tracker gamifizieren (Heilung über Kalorien, XP über Kalorien, Feedback/Animationen); manuelle Video-/Skilltree-Tracker bleiben zurückgestellt (siehe „Workout Builder & Tracking“).
- **Konzept:** `concepts.md` C-18 (N1 Kalorien-XP + N2-Kern Heilungs-Buff/HE1/HE1+2 umgesetzt 29.12.2026; Polish/Statuszeile/HUD-Historie offen).
- [x] **`A` 🟨 🟠 · 29.12.2026:** **Healing-Buff über Kalorien im Nutrition-Tracker:** Umgesetzt 29.12.2026: `nutritionBuffBridge.js` mappt heutige Kalorien 5/15/30 % Tagesziel → `heal-well/rays/dawn` (45/90/180 Min), Refresh/Upgrade, sofortiges Absenken/Deaktivieren bei Kürzen/Löschen/Reset, Workout-Stack-Guard, Reload-/Sync-Guard; `NutritionPage` ruft Bridge nach allen lokalen Mutationen; Buff/HUD/Overlay über bestehende `BuffRuntime`.
- [x] **`B` 🟩 🟡 · 29.12.2026:** **Healing-Animation beim Nutrition-Eintrag:** Umgesetzt 29.12.2026: HE1 (`neon`) pro Food, HE1+2 (`neon-aqua`) pro Rezept als kurzes 4-s-Overlay in `NutritionPage`; letzter Eintrag gewinnt, `buffAnimationsEnabled` + Reduced-Motion-Guard; globale Buff-Animation/HUD unverändert.
- [x] **`A` 🟨 🟠 · 29.12.2026:** **Nutrition-XP nach Kalorien:** Umgesetzt 29.12.2026 (N1): `kcal`/`xp`-Snapshots an Food-/Recipe-Einträgen (`nutritionRewards.js`, `storeNutrition`), `1 XP/10 kcal` ohne Cap, neue Statistik-Quelle „Ernährung (Kalorien-XP)“, Legacy-Fallback für Altbestand, `+X XP`-Animation in `NutritionPage`; Kürzen/Löschen nimmt XP automatisch zurück; Konzept C-18.
- [x] **`B` 🟩 🟡 · 29.12.2026:** **Nutrition-Gamification gesamt konzipieren:** In `concepts.md` C-18 ausgearbeitet (XP + Heilung + HE1/HE1+2-Feedback, offene Fragen/Raten festgelegt).
- [ ] **`B` 🟩 🟡 · 30.12.2026:** **Lichtstrahlen-Loop (`heal-rays` / `aqua-rays-long`) fixen:** Bänder faden einmal beim Buff-Start ein und bleiben danach sichtbar mit sanftem Atmen/Schwingen (wie `dawn`), nur Sporen loopen; Design-Test bleibt einmalig.
- [ ] **`B` 🟩 🟡 · 30.12.2026:** **Nutrition-Statuszeile/Polish (C-18 N2):** Im Tracker kompakte Heilungs-Statuszeile (Stufe, Restzeit, „noch X kcal bis Stufe Y“), Reduced-Motion/`buffAnimationsEnabled`-Guards; optional HUD-Trigger-Historie („1 × 200 kcal“ / „Workout +1 Stufe“).
- [ ] **`B` 🟩 🟢 · 30.12.2026:** **Nutrition ↔ Skilltree verknüpfen (später, C-18):** Rezepte/Food-Einträge optional mit Skill verbinden, damit Skill-Fortschritt/Mastery gebucht wird; aktuell nur Charakter-XP.

## Konzept – App-Papierkorb für FSA-Ordner (30.12.2026)

- **Konzept:** `concepts.md` C-21 (ausgearbeitet, nicht umgesetzt): eigener FSA-Papierkorb für gelöschte Dateien aus verbundenen Quellordnern (Windows-/Linux-Papierkorb wird bei FSA-`removeEntry` nicht gefüllt), inkl. Wiederherstellen, endgültig Löschen, Leeren und einstellbarer Aufbewahrung.
- [ ] **`A` 🟨 🟠 · 30.12.2026:** **App-Papierkorb für FSA-Ordner:** Nutzer verbindet einen Trash-Ordner (FSA-Handle lokal in IndexedDB, kein Sync/Backup); Nutzer-Löschungen aus verbundenen FSA-Quellordnern verschieben die Datei erst sicher nach `items/<uuid>/` + `meta.json`, verifizieren und entfernen erst danach das Original (nie direkt `removeEntry`; interne Backup-/Rename-Löschungen bleiben permanent). UI mit Verbinden/Wechseln/Trennen, Liste (Name, Quelle, Größe, Löschdatum/Restzeit), Wiederherstellen (Konflikt-/fehlender-Quellordner-Hinweis), endgültig löschen, Leeren und Aufbewahrung (z. B. 7/14/30/60/90 Tage oder „nie“, Default 30, Einstellung in `hgc-config`); Auto-Cleanup nur mit gültiger Berechtigung; Guards für Permission/Quota/Pfad-Traversal/Namenskonflikte/abgebrochene Kopien.

## Feature-Idee – Storyline Real Life HUD (später, 29.12.2026)

- **Konzept:** `concepts.md` C-19 (ausgearbeitet, nicht umgesetzt): zweite, umschaltbare Storyline-Ansicht „Real Life HUD“ mit WoW-artiger unterer Aktionsleiste (10 Slots: Eat, Walk, Cycle, Run, Train, Hike, Drive, Workout, Sleep, Learn/Focus) und rechter Navigationsleiste (10 Slots: Video/Audio Library, Journal, File Links, Profil, Home, Workout Builder, Nutrition, Statistik …), alles per Keybind; Multi-Press (z. B. 10× `W` = 10 Min Walk) batcht in bestehende Tracker; zentrale Action-Registry, XP/Buff-/Heal-Animationen und Storyline-Feed; später evtl. globale HUD-Shell.
- [ ] **`C` ◻️ 🔴 · 29.12.2026:** Phase H1 – HUD-Ansicht + Umschalter (Klassisch/HUD), feste Demo-Leisten unten/rechts, Keybinds über `keybindService`, Multi-Press-Batch/Undo für Aktivitäten (z. B. `W` Walk), klassische Ansicht unverändert.
- [ ] **`C` ◻️ 🟠 · 29.12.2026:** Phase H2 – Edit-Modus (10/10 Slots, Picker, Key-Capture, Reset), zentrale Action-Registry, Eat/Sleep/Workout/Focus/Navigation, XP-/Buff-/Heal-Animationen am Slot, Storyline-Feed-Einträge, Mobile-Layout.
- [ ] **`C` ◻️ 🟠 · 29.12.2026:** Phase H3 – Optionale globale HUD-Shell/Statusleisten, mehr Tool-Slots, ggf. Tools/Navigation durch HUD ersetzen; Keybind-Konfliktprüfung, Guards, Doku/Changelog.

## Konzept – Klick-Hold-Toolbar & Skilltree-Ausklappen (29.12.2026)

- **Konzept:** `concepts.md` C-17 (ausgearbeitet, nicht umgesetzt): generische Icon-Toolbar nach Vorbild `MusicRatingStar`; zuerst für Skilltree-Ausklappen (Einklappen bleibt 1 Klick), PC Hover/Hold-Drag, Android Tap-Hold/Drag-Release mit Zweit-Tap-Fallback, Tooltip 300 ms.
- [ ] **`B` 🟩 🟡 · 29.12.2026:** `HoldDragToolbar.vue` generisch bauen (Trigger-Slot, Icon-Items, Hover-/Hold-/Drag-State, Hit-Test, `QMenuWrapper`/`QTooltipWrapper`, Placement/Flip, Pointer-Capture, Click-Suppress, Cleanup).
- [ ] **`B` 🟩 🟡 · 29.12.2026:** `NodeBranchControls.vue` anbinden: eingeklappt Icon-Toolbar statt `SkillExpandMenu` (Fold-Items/Überlauf + Klick-Default klären), ausgeklappt direkter Einklapp-Klick; Expand-Events/Undo unverändert.
- [ ] **`B` 🟩 🟢 · 29.12.2026:** Toolbar-Politur & Live-Test: ARIA/i18n DE/EN, Tastatur/Esc, Touch-Targets/Scroll-Guard, Reduced-Motion, Hover-Grace; optional `MusicRatingStar` später migrieren.

## Offen – Rich-Text Toolbar & Formatierung (25.12.2026)

- **Konzept:** `concepts.md` C-10. **Umgesetzt 25.12.2026:** Schriftgrößen-Dropdown (Klein/Normal/Groß/Sehr groß/Riesig, `<font size="2..6">`) und sauberes „Formatierung entfernen“ (setzt Schriftgröße/Farbe/Styles/Hüllen sowie Überschriften/Zitate/Pre auf Default zurück) in `RichTextInput.vue` + Größen-CSS in `RichTextView.vue`.
- [ ] **`B` 🟩 🟢 · 25.12.2026:** Live-Test Schriftgrößen-Dropdown + Clear Formatting (Auswahl teilweise/komplett, verschachtelte Farben/Größen, Überschriften, Tabellen, Undo/Redo).
- [ ] **`B` 🟩 🟡 · 25.12.2026:** Rich-Text Stufe 1: Überschriften H1–H3 / Zitat / Codeblock / Absatz, Durchstreichen, Ausrichtung, Links (inkl. `rel`/`target`-Guards) in Toolbar + CSS/Editor/View/Sanitizer ergänzen.
- [ ] **`B` 🟩 🟢 · 25.12.2026:** Rich-Text Toolbar kompakt/erweitert für schmale Panels; fehlende Toolbar-Tooltips i18n (DE/EN).
- [ ] **`C` ◻️ 🟠 · 25.12.2026:** Rich-Text Stufe 3: Tabellenbearbeitung (Zeile/Spalte), Highlight/Farbe (`mark`/Whitelist), Einfügen als Klartext.

## Konzept – Audio-Timeline Fine-Tune (31.12.2026)

- **Konzept:** `concepts.md` C-26 (ausgearbeitet): Hover-Overlay über der Audio-Timeline mit `−`/`+` für Millisekunden-Nudge; V1 präziser Seek (`seek(currentTime ± step)`, z. B. 50 ms, Hold-Repeat, Clamp), optional V2 DJ-Pitch-Bend (`playbackRate` kurz 0,98/1,02× und zurück); alle Audio-Player inkl. Layer, keine Queue-/Statistik-Änderung.
- [x] **`B` 🟩 🟡 · 31.12.2026:** Timeline-Fine-Tune-Overlay im AudioPlayer umsetzen (Hover/Fokus, ± Buttons, Hold-Repeat, Seek-Nudge, Guards); Entscheidungen C-26 klären. – Umgesetzt 31.12.2026: Hover-/Fokus-Pill per Teleport über der Timeline, ±50 ms Seek-Nudge, Pitch-Bend-Slider (±5 %, Mitte 0 %, gefederte Rückkehr per rAF), `playbackRate` in Haupt- und Layer-Controllern. DJ-Mode-Toggle im Player-Zahnradmenü (Default aus) kapselt das Overlay; Live-Waveform per AnalyserNode + Canvas im offenen Overlay ergänzt.

## Konzept – Media-Timestamps (31.12.2026)

- **Konzept:** `concepts.md` C-25 (ausgearbeitet): wichtige Zeitmarken pro Video-/Audio-Datei in eigenem Store `hgc-media-timestamps` (Sync + Fullbackup), Setzen im Player/über Library-Menü, Timeline-Marker, Liste mit Sprung/Edit/Löschen, 50er-Limit; Player-Anbindung auch für Mini-Player und Audio-Layer.
- [ ] **`B` 🟩 🟠 · 31.12.2026:** Media-Timestamps umsetzen: Store/Service `hgc-media-timestamps` + UI zum Setzen/Springen/Verwalten (Video zuerst, danach Audio), Timeline-Marker, Sync/Backup, Guards/Offline-Fehlerfälle; Entscheidungen C-25 klären.

## Konzept – Layerbarer AudioPlayer (31.12.2026)

- **Konzept:** `concepts.md` C-24: `AudioPlayer` mehrfach instanziierbar (max. 12 Layer), State pro Instanz statt `useMusicPlayer`-Singleton, vertikaler Flex-Stack mit Gap (Expanded und Mini/Docked rechts), Einklappen verkleinert nur den eigenen Slot; neuester Player oben (Empfehlung); Breathing Tool `/breath` nutzt zwei Layer-Player.
- [ ] **`B` 🟩 🟠 · 31.12.2026:** AudioPlayer multi-instance-fähig machen (Per-Instanz-State + Layer-Manager, 12er-Limit, Stack-Layout mit Gap, Mini-/Docked-Stack, Haupt-Player als Spezialfall) und Breathing Tool auf zwei Layer-Player umstellen; Entscheidungen C-24 klären. – Teil 1 umgesetzt 31.12.2026: Library-Toggle (Video/Musik) mit First-Player (erster bleibt Haupt-Singleton; neue Audio-Layer oben, neue Video-Panels links), max. 12 inkl. Haupt; Breathing-Tool-Umstellung offen.

## Offen – Audio-Queue & Playlist-Aktionen (24.12.2026)

- **Konzept:** `concepts.md` C-05 (ausgearbeitet): „Als Nächstes“ in Klickreihenfolge hinter den letzten Next-Eintrag, Labels trennen („Ans Ende der Warteschlange“ vs. „Als Nächstes“), „Nur diesen Titel abspielen“ ergänzen; Entscheidungen zu Einfügepunkt bei Titelwechsel und Startverhalten offen.
- [ ] **`B` 🟩 🟡 · 24.12.2026:** `useMusicPlayer.addToQueue` Einfüge-Logik + Labels + „Nur diesen Titel abspielen“ umsetzen; Queue-Metadaten/Marker, Guards bei Remove/Move/Clear/Wechsel, Tests für Reihenfolge.

## Konzept – Dailies-Verbesserung, App-Zugriff & KI/Voice (24.12.2026)

- **Bestand `/dailies` (geprüft 24.12.2026):** Kopf mit Titel + Stift (Edit-Toggle), Ansicht über `ModuleSelector`; im Edit-Modus getrennte Buttons für bestehende RLG-Module und Heute-Module, Drag-Sortierung (`VueDraggable`), Löschen mit Confirm; Module: `today-opener`, `today-quote`, `today-data`, `today-bars`, `today-focus`, `today-achievements`, `today-random`, `today-quick`, `dailies`; `?module=` scrollt zum Modul. Kein KI-/Voice-Einstieg, keine Inline-Konfiguration in der Ansicht, wenig Tageszusammenfassung/Reflexion.
- [ ] **`B` 🟩 🟠 · 24.12.2026:** **Tagesziele (`today-goals`):** kompakte Akkordeon-Karte auf `/dailies` (Zeilen wie Dailies, Todos/Quests, Training); Klick auf Zeile öffnet direkt darunter eine dünne Liste der heutigen Einträge. Klick auf Eintrag = erledigt über bestehenden Buchungsweg (Dailies-/Quest-/Workout-Toggle), inkl. XP-Animation und dezenter Narrator-Meldung („Good job!“), rückgängig wo Quelle es erlaubt; keine Doppelbuchung. Konzept: `concepts.md` C-02.
- [ ] **`B` 🟩 🟡 · 24.12.2026:** **Tagesziele-Guards & Daten:** gemeinsame Action-Helfer aus `QuestRow`/`DailiesModule` extrahieren (gleiche Buchung/Rückbuchung, Difficulty-/Bestätigungsdialoge nicht umgehen); Quellen Stufe 1: Todos/Quests + Dailies, danach Workout-Todo klären; Konfiguration in `data[0]`, kein neuer Store; Narrator-Meldung frequenzbegrenzt/abschaltbar.
- [ ] **`B` 🟩 🟠 · 24.12.2026:** **Dailies-Seite verbessern:** Tages-Cockpit klarer priorisieren (Überblick/Reflexion oben), Module schneller konfigurieren, Edit-UX mobil prüfen; KI-/Voice-Einstieg oben links vor den Modulen.
- [ ] **`B` 🟩 🟠 · 24.12.2026:** **Connection & Access zu anderen Apps:** Zugriff/Teilen/Öffnen über andere Apps (Android-Intents, Deep-Links, Teilen-Menü, Browser-Integration) konzipieren und mit den bestehenden Android-Intent-Todos verbinden.
- [ ] **`B` 🟩 🟠 · 24.12.2026:** **Voice-Aktivierung & Voice-Input:** Sprachsteuerung/-befehle für Operationen über die KI-Chat-Integration; erster Einsatz auf der Storyline-Konsole (z. B. „öffne Dailies“, „logge …“).
- [ ] **`B` 🟩 🟠 · 24.12.2026:** **Zentraler KI-Button:** KI-/Voice-Integration als Button auf mehreren Seiten anbieten (z. B. Dailies-Edit oben links vor den Modulen); KI hilft beim gemeinsamen Aufbau/Zusammenstellen der Module, manuelle Pflege bleibt zweite Option für geduldige Nutzer. Datenschutz/Opt-in/Provider offen.

## Konzept – Reflexionen & Nutzungsbindung (24.12.2026)

- **Leitidee:** Fortschritt sichtbar spiegeln, ohne zu nerven. Reflexionen laufen primär in der **Storyline-Konsole** als Feed, ausgelöst über **Questlines** (Tagesstart/Morgen, Abend, Woche) und optional dezente **Notifications**. Daten nur aus bestehenden Stores lesen (Dailies, Quests, XP/Mastery, Workouts, Schlaf, Charakterpunkte), keine Doppelbuchung.
- [ ] **`B` 🟩 🟢 · 24.12.2026:** **Start 1 – Tagesrückblick:** „Heute geschafft“ in der Storyline-Konsole (XP, Dailies, Schlaf, 1 Satz Fortschritt; kompakt, überspringbar).
- [ ] **`B` 🟩 🟡 · 24.12.2026:** **Start 2 – Tages-Streak:** Serie für Dailies/Training mit Gnaden-/Freeze-Tagen statt Strafe; Anzeige in Storyline/Dailies.
- [ ] **`B` 🟩 🟡 · 24.12.2026:** Meilenstein-Feiern: 7/30-Tage-Serien, Level-Ups, Skill-Meilensteine mit vorhandenen Reward-Animationen feiern.
- [ ] **`B` 🟩 🟠 · 24.12.2026:** Wochenreflexion: 3 kurze Fragen (lief gut / war schwer / nächster Schritt) als Questline-/Storyline-Eintrag.
- [ ] **`B` 🟩 🟠 · 24.12.2026:** Erfolge/Achievements-Pflege (Phase 2): Katalog, Fortschrittsbalken, Persistenz.
- [ ] **`B` 🟩 🟢 · 24.12.2026:** Micro-Feedback nach Aktionen: „+80 XP · 3 Tage Serie“ dezent, kein Spam.
- [ ] **`B` 🟩 🟡 · 24.12.2026:** Identitäts-/Kontextsatz: „Du trainierst gerade …“ + Fortschritt statt nur Zahlen.
- [ ] **`B` 🟩 🟡 · 24.12.2026:** Questline-Trigger (Tagesstart, Abend, Woche) + Notification-Anbindung für Reflexions-Einträge/Erinnerungen; erst nach Start 1–2.

## Konzept – Bilder-Upload & KI-Vorschläge (24.12.2026)

- **Leitidee:** Nutzer können Bilder hochladen, damit wir sehen, was sie z. B. gegessen haben. KI-Integration soll daraus Vorschläge ableiten (Food, Rezepte, Workout-/kcal-Kontext). Vor Umsetzung Datenschutz, Speicherort und Opt-in klären; KI nur lesend/beratend, keine automatische Buchung.
- [ ] **`B` 🟩 🟠 · 24.12.2026:** Essen-Foto-Upload: Bilder an Nutrition-Einträge hängen (Komprimierung, lokale/Sync-Speicherung, Anzeige im Tagebuch und in der Statistik).
- [ ] **`B` 🟩 🟠 · 24.12.2026:** KI-Integration Food: Vorschläge basierend auf hochgeladenen Essens-Bildern (Erkennung, Kalorien/Makros, Mahlzeiten-/Rezeptvorschläge); Anbieter/API, Privacy, Opt-in und Offline-Fallback offen.
- [ ] **`B` 🟩 🟠 · 24.12.2026:** KI-Integration Workout: Vorschläge nach erledigtem Workout anhand Trainingsdaten, kcal burned und Zielen.
- [ ] **`B` 🟩 🟡 · 24.12.2026:** KI-Kontext & Feedback: nur lesende Datenübergabe nach Zustimmung, Feedback („hilfreich?“), Kosten-/Latenz-/Missbrauchsgrenzen.

## Offen – Skilltree-Tiefenprüfung / Restpunkte (22.12.2026)

- **Kontext:** Restpunkte aus der Skilltree-Prüfung vom 21.12.2026; klare Datenverlust-/Tracking-Bugs sind bereits gefixt (siehe `AI-README.md` §9.3/§13).
- [ ] **`A` 🟨 🟠 · 22.12.2026:** Guard gegen Seed-Überschreiben bei `storageService.load = null` (kaputtes JSON): Skilltree-Seite darf den Rohstand nicht mit Seeds überschreiben; Fehlerzustand sichtbar machen.
- [ ] **`B` 🟩 🟢 · 22.12.2026:** Export-Option „Mastery“: klären, ob `xp` mit exportiert oder wie Mastery entfernt werden soll; Verhalten/Guard + UI-Hinweis angleichen.
- [ ] **`C` ◻️ 🟡 · 22.12.2026:** Mini-/Fokus-Ansicht: prüfen, ob Text-/Inhalt-/Teleport-Nodes dort erscheinen sollen (aktuell bewusst auf Skill/Header/Class/Link begrenzt).
- [ ] **`A` 🟨 🟡 · 22.12.2026:** Zwei-Geräte-Test für `renameSkillTreeId` + Sync-Metadaten (`contentHash`/`updatedAt`) inkl. Reload/Export/Sub-Trees.

## Offen – Skilltree-UI, Kanten & Layout (22.12.2026)

- [x] **`B` 🟩 🟡 · 22.12.2026:** 2×-Zoom per Doppelklick auf alle Node-Typen ausweiten (nicht nur Skill-Nodes); gemeinsame Zoom-Logik/Guards prüfen. – Umgesetzt: Wrapper-Klasse `node-zoom2x--expanded` für alle Nicht-Skill-Typen, Controls/Eingaben ausgenommen, Reset beim Tree-Wechsel.
- [ ] **`A` 🟨 🟡 · 22.12.2026:** Hover-3-Punkte-Button auf Verbindungslinien verschwindet nicht zuverlässig und bleibt teils „in der Luft“; Sichtbarkeit an Linien-/Button-Hover koppeln und bei Verlassen/Scrollen/Canvas-Wechsel aufräumen. – Ursache gefunden, Fix eingebaut (Pointerleave/Window-Blur + Pending-rAF-Cleanup), Live-Test offen.
- [ ] **`A` 🟨 🟡 · 22.12.2026:** 3-Punkte-Menü einer Verbindungslinie muss am geöffneten Linien-Button verankert bleiben, solange es offen ist; beim Bewegen über das Menü darf es nicht auf eine nahe parallele Linie umspringen (Geometrie/Button-State einfrieren, erst Schließen gibt frei). – Ursache gefunden, Fix eingebaut (Hover/Update bei offenem Menü eingefroren, Bubble schaltet über sich selbst nicht mehr auf Parallelkanten um, Menü direkt am Button verankert), Live-Test offen.
- [ ] **`B` 🟩 🟠 · 22.12.2026:** Auto-Layout: Einzelne Nodes, Subtree- und Referenzkarten wandern bei großen Trees teils extrem weit weg; Abstands-/Komponentenregeln, Fallback-Spalte und Karten-/Frame-Anbindung prüfen und stabilisieren.
- [ ] **`B` 🟩 🟠 · 23.12.2026:** Layouting-Überarbeitung: hierarchisch mittig unter den Eltern ausrichten (gemeinsames Kind unter der Verbindungsgruppe seiner Eltern zentrieren, z. B. 3 Eltern → Kind mittig unter allen 3 statt links am globalen Mittelstrang); Layout-Option + ausführliches Konzept zu Abständen, Ebenen, Mehrfach-Eltern und Unterbäumen.
- [ ] **`C` ◻️ 🟠 · 22.12.2026:** Layout-Option „Verbindungen um Nodes herumführen“ konzipieren und optional anbieten (Edge-Routing statt Linien über Nodes; Kollisionen, Routing-Algorithmus und Performance bei großen Trees vorab ausführlich auskonzipieren).
- [ ] **`A` 🟨 🟠 · 22.12.2026:** VueFlow-Performance bei großen Trees: FPS/Lag beim Dragging, Verschieben, Pannen/Zoomen und bei Re-Renders messen und optimieren (Re-Render-Ketten, Node-/Edge-Updates, Culling/Lazy-Rendering, rAF-Throttling, CSS/Blur). – Ursache Drag-Grab-Verlust eingegrenzt: pro Drag-Frame `saveSkillTree` (Deep-Clone/Store-Write), voller `flowNodes`/`flowEdges`-Neuaufbau, laufende Animationen, Auswahlmodus-Prop-Wechsel mitten im Drag. Erste Maßnahmen eingebaut: 180-ms-Save-Debounce mit Flush, In-place-Position, `flowEdges` ohne Positionsabhängigkeit, Drag-Animation-Pause, Auswahlmodus-Aus erst beim Drag-Stop, Abort-Guards; Live-Test + FPS-Messung offen.
- [ ] **`A` 🟨 🟡 · 22.12.2026:** `flowNodes()` pro Drag-Frame entschlacken: stabile Node-Objekte/`data`/Class-Identitäten für unbeteiligte Nodes, nur `position` ändern, kein neues `data`/Klassen-Array je Node und Frame; Ziel: VueFlow-`setNodes` und Node-Rerenders minimieren.
- [ ] **`A` 🟨 🟡 · 22.12.2026:** Deep-Watcher `[nodes, edges, …]` durch flachen Dirty-/Version-Trigger ersetzen: kein Traversieren des kompletten Tree-States pro Frame; Save-Debounce + Flush-Pfade behalten.
- [ ] **`B` 🟩 🟡 · 22.12.2026:** `viewportZoom` aus den Node-Wrapper-Props entfernen (Zoom lokal bei Bild-Drag/Resize abfragen), damit Zoomen nicht alle Nodes neu rendert.
- [ ] **`B` 🟩 🟠 · 22.12.2026:** CSS-Last pro Node senken: `drop-shadow`-/`filter`-Daueranimationen (Orbs/Gems/Crystal/Sparkles/Shine) auf statische Glows bzw. weniger Layer reduzieren; Low-Power-/Reduced-Motion-Option; `will-change` nur temporär.
- [ ] **`B` 🟩 🟠 · 22.12.2026:** Culling/Detailstufe für 50–100+ Nodes: `onlyRenderVisibleElements` prüfen, Partikel/Ornamente ab Schwelle vereinfachen, Pointermove/rAF bündeln, Kantenpfade nur im sichtbaren Bereich berechnen; danach FPS-Messung (Performance-Tab) + Live-Test.

## Konzept – Skilltree: Kalorien-/Makro-Overlay (24.12.2026)

- **Konzeptionell, nicht umgesetzt:** Details in `AI-README.md` §9.3 („Kalorien-/Makro-Overlay an Skillnodes“); offene Entscheidungen: Datenquelle (manuell vs. Rezept-Verknüpfung + Refresh), Badge-Kollision unten links, Wiederverwendung der Einstellung für Rezepte/Kalorien-Tracker.
- [ ] **`B` 🟩 🟠 · 24.12.2026:** Skillnode-Kalorien-/Makro-Overlay: Standard-Skilltree „Ernährung“ in den Skilltree-Settings wählbar machen (nur dort sichtbar), pro Skill-Node unten links kcal + Makros per Detail-Panel an/aus (Snapshot oder Rezept-Import), Guards/Export/Import; Umsetzung nach „go“.

## Konzept – Skilltree: Titel-Zeilen & Multi-Bilder (24.12.2026)

- **Konzeptionell, nicht umgesetzt (Besprechung/Ausarbeitung später):** Details in `concepts.md` C-07 (Titel-Zeilen im Detail-Panel) und C-08 (bis zu 50 Bilder pro Skill-Node mit horizontaler Bildzeile im Detail-Panel).
- [x] **`B` 🟩 🟡 · 24.12.2026:** Skillnode-Titel: Einstellung im Detail-Panel „Titel-Zeilen“ (1–4, feste Zeilenhöhe/Clamp) bzw. Header-artiger Mehrzeilig-Modus; Titel-Varianten/Export/Import/Undo/2×-Zoom berücksichtigen. Konzept: `concepts.md` C-07. – Umgesetzt 25.12.2026 final wie Header-Node: `data.multiline`, Default einzeilig, kleine Checkbox „Mehrzeilig“ (Textarea + `pre-wrap`), Pille wächst als runde Box; `titleLines` verworfen.
- [ ] **`B` 🟩 🟠 · 24.12.2026:** Skillnode-Multi-Bilder: bis zu 50 Bilder pro Node (Komprimierung/Speicherung/Guards), Detail-Panel-Bildzeile mit allen Thumbnails 1–x in einer Reihe, Cover-Auswahl; Konzept: `concepts.md` C-08; Besprechung/Ausarbeitung später.

## Offen – Achievement-System (28.12.2026)

- [ ] **`B` 🟩 🟠 · 28.12.2026:** **Achievement-System konzipieren/umsetzen (nach Workout-Connection & Fire-Buff):** Meilensteine/Erfolge getrennt von Buffs; sollen in der Workout-Summary als eigene Zeile/Sektion auftauchen (z. B. erste Einheit, 7 Tage Streak, 100 Reps); Konzept in `concepts.md` C-15; noch kein System/keine Daten vorhanden.

## Konzept – Abilities, Buffs & Animationen (23.12.2026)

- **Konzeptionell, nicht umgesetzt:** Details in `AI-README.md` §9.19; offene Entscheidungen: Heilungs-Effekt, Ability-Freischaltung (frei/Mastery-Gate), Buff-Editor-Umfang (Seeds/User), Default-Dauer/Boost/Heilungsformel.
- [ ] **`B` 🟩 🟡 · 28.12.2026:** **Fokus-Buff für Wissen (später, Phase B/C):** Wissen-/XP-Tracking (Overlay-Track) soll automatisch „Fokus“ (Klarer Kopf) aktivieren – Gegenstück zu Feuer für kognitive Arbeit; Regeln/Stufen/Dauer noch offen, Konzept in `concepts.md` C-15.
- [ ] **`B` 🟩 🟡 · 28.12.2026:** **Buff-Runtime persistieren (Reload):** `storeBuffRuntime` mit gerätelokalem Key (z. B. `hgc-buff-runtime`, Version 1) für aktive Einträge + Heal-Tagesguard; abgelaufene beim Laden verwerfen, kein Sync/Backup; Konzept in `concepts.md` C-15.
- [ ] **`B` 🟩 🟡 · 28.12.2026:** **Buff-Konzepte nach Gefühl + Verbindungen (Konzept 28.12.2026, Liste auf `/tools-test` unter Animationsdesigns):** Feuer = „In Flammen“ (Anstrengen; Bewegung/Workout/Radfahren/Spaziergang im rollenden 60-Min-Fenster, Pause >10 Min setzt Fortschritt zurück; Stufen 1/10/30 Min ODER 10/50/100 Reps, 10 Reps in max. 3 Min; Buff hält 15/30/60 Min, Workout refresh), Glück = „Glückssträhne“ (Dranbleiben; Streaks/Level-up/aufgeschobenes To-do; 3/7/30 Tage), Heilung = „Regeneration“ (Versorgen; Ernährungstracker: 5/15/30 % des Tages-Kalorienziels ≈ 200/600–700 kcal, Makro-Balance erstmal raus; Haltedauer ~45 Min / 90 Min / 3 h, nächste Mahlzeit refresh; Workout ≥10 Min hebt nur bei bereits aktiver Heilung +1 Stufe, stacked, max. 1×/Tag, Deckel Stufe 3, startet allein keine Heilung; HUD-Tooltip zeigt Trigger-Historie z. B. „1 × 200 kcal“ / „1 × 10 min Workout (gestapelt)“), Schaden = „Erschöpfung“ (Vernachlässigung, sanfter Debuff; Schlaf letzte 24 h <6/<4/<2 h, Sitzen am Stück 2/4/8 h oder keine richtige Mahlzeit (≥20 % des Tages-Kalorienziels, Einträge in 60 Min zusammengerechnet; Snack <20 % pausiert nur 30 Min) >5/>8 h nur bei heutigem Ernährungstracking, Hunger max. Stufe 2 → leicht/mittel/stark, höhere Quelle zählt; Dauer 30 Min/60 Min/2 h, erneuter Trigger verlängert; Sonderregeln: Heilung senkt 1 Stufe, guter Schlaf entfernt; grob, Pausen-/Bewegungs-Timer offen). Regel: Feuer=Anstrengen, Heilung=Versorgen, Glück=Dranbleiben, Schaden=Vernachlässigung; Kreislauf: Sitzen → Kratzer, Pause/Spaziergang → grüne Funken + Rot weg. Weitere Ideen: Fokus (blaue ruhige Ringe, konzentriert lernen/arbeiten; 1/10/30 Min), Ausgeruht/Mondschein (gut geschlafen → nächster Buff zählt stärker, WoW-Erholungsbonus), Gruppenbuff (goldene Aura, Sport/Zeit mit Freunden). Details: `concepts.md` C-15; Trigger/Engine später.
- [x] **`A` 🟨 🟡 · 23.12.2026:** `FireOverlay.vue` (Feuer-Funken: rot/gelb, unten→oben) + Animations-Design-Test-Reihe „Fire / Buff“ (`ToolsTestPage.vue`, `FI1` embers / `FI2` sparks / `FI3` blaze); Props `active/variant/within/fadeOut`, Reduced-Motion-Guard. – Umgesetzt 24.12.2026; Buff-Anbindung offen.
- [ ] **`A` 🟨 🟠 · 23.12.2026:** Buff-Engine + Stores: `hgc-buffs` (Definitionen, Sync+Backup), Laufzeit getrennt/gerätelokal, Trigger mit rollendem Zeitfenster/Cooldown/Refresh/Stacking, Event-Adapter (`workout.reps`, `nutrition.entry`), `getActiveModifiers(tool)` beim Booking + Snapshot am Eintrag.
- [x] **`B` 🟩 🟡 · 24.12.2026:** Buff-Page `/buffs` (Alias `buff`) als Inventar-Liste: Seed-Katalog `data/buffs/buffCatalog.js` (6 Buffs) + `components/buffs/BuffAnimationOverlay.vue` verlinkt auf Fire/LightCoins; Klick toggelt an/aus (Session-State), Aktiv-Zähler + „Alle aus“. – Umgesetzt als Prototyp.
- [ ] **`B` 🟩 🟡 · 24.12.2026:** Buffs persistieren/editieren: Store `hgc-buffs` (Sync+Backup), Editor für Animation/Dauer/Effekt/Trigger, aktive Instanzen/Countdown; Buff-Layer/Engine-Anbindung.
- [ ] **`A` 🟨 🟠 · 23.12.2026:** Ability-Tree als Seed-Skilltree „Fähigkeiten/Abilities“: `skill`-Nodes mit `abilityId`/`buffId`/`animationId`/`tools[]`, Aktivierung pro Tool in `hgc-abilities` (Sync/Backup), Verknüpfung Ability→Buff→Animation; Skilltree-Fortschritt bleibt getrennt.
- [ ] **`A` 🟨 🟡 · 23.12.2026:** Globale Buff-Layer in `MainLayout`: kleines Buff-Fenster (Icon/Titel/Effekt/Restzeit), Animations-Loop während Aktivität mit Performance-/Reduced-Motion-Guards, mehrere Buffs, Klick auf Details.
- [ ] **`A` 🟨 🟠 · 23.12.2026:** Fire-Buff-Prototyp: Workout Builder 10 Reps/60 s oder 20 Reps/180 s → „Feuer-Boost“, rollende Rep-Zeitstempel, XP-Modifikator (z. B. ×1,25 für 120 s), Refresh/Cooldown statt Endlos-Trigger.
- [ ] **`A` 🟨 🟡 · 23.12.2026:** Healing-Buff-Prototyp: Nutrition-Kalorien → Heilungsdauer (Formel/Cap konfigurierbar), bestehende `HealOverlay`-Variante + Buff-Fenster; Effekt-Hook offen (HP ist Demo).
- [ ] **`B` 🟩 🟡 · 23.12.2026:** Guards/Doku: Buff-Modifikatoren nur beim Booking, keine rückwirkenden Änderungen; Performance-Caps für Overlays; Sync-/Backup-Grenzen; AI-README/System-Map/Changelog nach Umsetzung.

## Offen – File Sync (21.12.2026)

- **Richtung:** Lokale Datei-/Ordner-Synchronisation explizit steuerbar machen (über den bestehenden FSA-Sync/Refresh hinaus): Status/Richtung pro Ebene sichtbar, kein stilles Überschreiben.
- [ ] **`A` 🟨 🟠 · 21.12.2026:** File Sync per Row: einzelne lokale Datei mit Library-Eintrag abgleichen (Metadaten/Rating/Datei-Status), Aktion + Ergebnis am Eintrag.
- [ ] **`A` 🟨 🟠 · 21.12.2026:** File Sync Library: gesamte Bibliothek mit lokalem Ordner synchronisieren (neue/fehlende/geänderte Dateien, Fortschritt/Ergebnis).
- [ ] **`B` 🟩 🟠 · 21.12.2026:** File Sync Tree View: Baumknoten/Teilbaum manuell synchronisieren (Ordner-Scan, Zähler/Status je Knoten).

## Offen – VideoPlayer: eigene Overlays statt nativer Controls (21.12.2026)

- **Richtung:** Eigene Overlays sind bevorzugt (selbst pflegbar); YouTube-Controls lassen sich nicht vollständig deaktivieren und überlappen. Daher `controls: 0` in `playerVars` und alle nativen Controls durch ein eigenes Overlay ersetzen: Play/Pause, Timeline/Seek, Volumen (wie AudioPlayer); lokale `<video>`-Player gleich mit eigenem Overlay ausstatten, damit ein einheitliches Bedienmuster gilt. (Ersetzt langfristig den alten Offset-Punkt bei „Player-Toolbar überlappt native YouTube-Controls“.)
- [ ] **`A` 🟨 🟠 · 21.12.2026:** VideoPlayer eigenes Controls-Overlay (Play/Pause, Timeline/Seek, Volumen, Mobile) + native Controls deaktivieren (`controls: 0` YouTube, `controls` lokal aus).
- [x] **`B` 🟩 🟡 · 26.12.2026:** **Overlay-Buttons im Vollbild statt Burger-Menü:** Die weiteren Buttons (Loop, Mute/Volumen, Speed, Mini usw.) direkt in die erste Overlay-Schicht neben Vollbild/Prev/Next legen; den 3-Streifen-`menu`-Button nur noch im Mini-Player und als Fallback bei Platzmangel (schmale Breite/Mobil) mit `q-menu` zeigen. – Umgesetzt 26.12.2026 als Toolbar-Einstellung im Zahnrad des Wiedergabe-Optionen-Menüs: „Kompakte Toolbar“ (Default, bisherige Ansicht) / „Volle Toolbar“ (alle Buttons im Overlay) plus „Eine Zeile“ (Default) / „Zweizeilig“ (Kompakt-Zeile oben, Options-Zeile unten); `hgc-config.videoPlayerToolbarMode`/`videoPlayerToolbarRows`, gemeinsame Buttons in `VideoPlayerOptions.vue`.
- [ ] **`A` 🟨 🟠 · 26.12.2026:** **Video-Mini-Player frei verschiebbar + 8-fach skalierbar:** Globalen Mini (`VideoMiniPlayer.vue`) und lokalen Auto-Mini (`VideoPlayer.vue`, `autoMiniDocked`) vereinheitlichen – Header-Drag überall, Resize an allen 4 Ecken + 4 Seiten, freie Breite/Höhe (Video contain/Letterbox), Min-/Max-Grenzen + Viewport-Clamp; doppelten Top-Left-Handle klären. Konzept: `concepts.md` C-11; noch nicht umsetzen, erst nach „go“. – Teil-Fix 26.12.2026: Auto-Mini hat den Top-Left-Griff mit proportionalem Breiten-Resize (200–640 px) bereits erhalten; Drag + 8-Griffe bleiben offen.
- [ ] **`B` 🟩 🟡 · 26.12.2026:** **Unterschiedliche Outfading-Zeiten YouTube vs. Local Player:** Auto-Hide-/Fade-Zeiten getrennt nach Quelle konfigurieren bzw. an das jeweilige native UI-Verhalten anpassen (YouTube-iframe vs. lokales `<video>` mit nativen Controls); später prüfen/umsetzen.
- [ ] **`B` 🟩 🟡 · 26.12.2026:** **Overlay-Toolbar neue Ansichten säubern + Gap-Toggle:** Kompakt/Voll und Ein-/Zweizeilig optisch/strukturell aufräumen (Abstände, Mobil, Dark, Konsistenz) und im Toolbar-Einstellungsmenü einen Toggle für den Button-Abstand ergänzen: „Normaler Gap“ (Default) ↔ „Tighter Gap“; gerätespezifisch in `hgc-config` (z. B. `videoPlayerToolbarGap`), wirkt auf Overlay-Zeile und Burger-Menü.
- [x] **`A` 🟨 🟠 · 26.12.2026:** **Overlay-Auto-Hide härten (wichtig):** Ausblenden nach 4 s Inaktivität greift nicht in allen Zuständen – offenes `q-menu` (Burger/Volume/Speed) blockiert Hide nicht, `playerHovered`/`controlsHold`-Kombinationen und lokaler `<video>`-Player (Overlay bleibt beim Abspielen teils sichtbar) prüfen; Menüs beim Ausblenden sauber schließen, Guards/States zentral bündeln. – Umgesetzt 26.12.2026: `playerHovered` blockiert Hide nicht mehr (Hover zeigt/bleibt nur Aktivitäts-Trigger, 4-s-Uhr läuft bei Wiedergabe immer), Menü-Interaktionen (Burger, Settings, Volume, Speed – auch portiert) und Menü-Öffnen starten die Uhr neu, `closeOverlayMenus()` schließt alle vier Menü-States gemeinsam beim Ablauf/Moduswechsel, `speedMenuOpen` neu getrackt, lokales Video-Ende setzt `isPlaying=false` + zeigt Controls.
- [x] **`A` 🟨 🟠 · 26.12.2026:** **Parallele Player lokal + YouTube (wichtig):** Bei lokalen Videos in 1:1/4:3 (Letterbox) ist links/rechts am Rand teils noch ein laufender YouTube-Player sichtbar; Ursache der parallelen `VideoPlayer`-Instanzen (Mini-/Ursprungs-Player, Skill-Node, `MAX_CONCURRENT_VIDEOS`) analysieren und fixen, dass nur der aktive Player sichtbar bleibt. – Umgesetzt 26.12.2026: YT.Player ersetzt/umschließt den Host im DOM außerhalb Vues Klassenbindung; neuer Vue-Wrapper `.video-youtube-host` mit `youtubeHostHidden` (`localVideoUrl`/`localVideoLoadPending`/`hasError`) blendet den iframe sicher aus, `pauseVideo()` + Stop des Progress-Pollings bei Lokalstart/Watcher/`PLAYING`-Guard verhindern paralleles Weiterlaufen (iframe bleibt versteckt „ready“).

## Offen – Konfliktdialog Rating (21.12.2026)

- **Kontext:** Batch-Button „Ratings in Dateien schreiben“ (Musik + Video) ist umgesetzt: schreibt nur fehlende lokale Datei-Ratings (`rating > 0`, `fileRating === 0`); abweichende Datei-Ratings werden im ConfirmDialog nur gelistet, nicht überschrieben.
- [ ] **`B` 🟩 🟠 · 21.12.2026:** Konfliktdialog/-service für abweichende Datei-Ratings (Anzeige + spätere bewusste Übernahme/Überschreiben).

## Offen – APK (Android-App, 14.12.2026)

- **Hülle:** **Capacitor** über den Quasar-Modus (`quasar mode add capacitor`, `quasar build -m capacitor -T android`), **nicht Cordova** (in Quasar Legacy). Zielbild + Ebenenvergleich: `AI-SYSTEM-MAP.md` §0. Ein Bundle, drei Hüllen — `frontend/src` bleibt identisch, keine Storage-Key-Umbenennung.
- **Kein `src-capacitor`/keine `@capacitor/*`-Dependency vorhanden** (geprüft 14.12.2026) — der Modus ist neu anzulegen.

- [ ] **`B` 🟩 🟠 · 14.12.2026:** Hülle anlegen: `src-capacitor`, `@capacitor/android`, Android Studio, Keystore, `targetSdk`, App-Icon/Splash, Safe-Areas + Statusbar über Config (nicht CSS `env()`), Hardware-Back → `router.back()`.
- [ ] **`A` 🟨 🟠 · 14.12.2026:** **Dateisystem direkt steuern (FSA-Ersatz):** SAF (`@capacitor/filesystem`) statt `showDirectoryPicker()`; persistente Folder-/File-URIs statt IndexedDB-Handles. Adapter hinter `services/files/fileSystemService.js`, Aufrufer unverändert.
- [ ] **`A` 🟨 🟡 · 14.12.2026:** **Capability-Layer** (`utils/platform.js`): `{fsa, saf, notifications, ota, nativeShare, node}`; Komponenten fragen die Capability, nicht `Capacitor.isNativePlatform()`. FSA-Buttons nie hart verstecken.
- [ ] **`A` 🟨 🔴 · 14.12.2026:** **Persistenz-Schicht ↔ App-Anbindung:** austauschbares Storage-Backend (localStorage → Capacitor Preferences / SQLite / IndexedDB) hinter `storageService` (API bleibt async, Envelope + Keys fix, Migration unverändert). Wichtig: „App-Daten löschen" = Totalverlust → Backup/Sync bleibt Pflicht.
- [ ] **`B` 🟩 🟡 · 14.12.2026:** **Datei-Metadaten in-App ändern:** ID3/POPM/Tags/Rename über SAF-Schreibpfad (`writeInPlace`/`writeWhole`-Adapter), Permission- + Read-Back-Kette wie `applyTrackFileMetadata`; heute Desktop-only.
- [ ] **`B` 🟩 🟡 · 14.12.2026:** **Speichern/Überschreiben aus der App:** Backup-/Export-Zieldatei im gewählten Ordner, Overwrite-Semantik mit Bestätigung, Temp-Datei-Verfahren > 150 MB, Quota-/Fehlerdialog.
- [ ] **`B` 🟩 🟡 · 14.12.2026:** Benachrichtigungen (`@capacitor/local-notifications` inkl. Kanäle/Scheduling) ersetzt SW-Notify; OTA-Update via `@capgo/capacitor-updater` oder Store-Update.

## Offen – Android-Intent & externe Quellen („Quellen-Verlauf", 14.12.2026)

- **Ziel:** HGC erscheint als Auswahl beim Teilen/Öffnen aus anderen Apps (YouTube-Link, Bild, Datei), öffnet den Link sofort in HGC und legt ihn in einem **Verlauf externer Quellen** ab; über Device-Sync landet derselbe Verlauf auf allen Geräten.
- **Datenentscheidung (Vorschlag):** kein zweiter Quellen-Store, sondern derselbe `hgc-sources` mit `origin: 'external'` + `kind: 'link'|'video'|'image'|'file'` + `receivedFrom`/`receivedAt`; das Tool bekommt eine Untersektion/Filter „Extern" (Quellen-Verlauf). Datei-Blobs bleiben gerätelokal, nur Metadaten + URLs syncen.

- [ ] **`B` 🟩 🟠 · 14.12.2026:** Intent-Filter: `ACTION_SEND` (text/plain URL, `image/*`, `application/pdf`) + `ACTION_VIEW`/App-Links für `youtube.com`/`youtu.be`; Kalt-Start-Puffer (Intent triff vor dem Router ein), Dedupe über `assetKey`/URL-Key.
- [ ] **`A` 🟨 🟠 · 14.12.2026:** Externe Quellen modellieren (`origin: 'external'`, `receivedFrom`, `receivedAt`, `kind`), Untersektion + Filter im Quellen-Tool, `sourceUrlKey`-Dedupe, Sync-Aufnahme in `SYNC_STORES`.
- [ ] **`B` 🟩 🟡 · 14.12.2026:** Abspielen in der App: YouTube über den gemeinsamen `VideoPlayer` (eingebettet im Quellen-Detail), Bild/Doc über File Link/Asset-Picker, „Quelle speichern/übernehmen" aus dem Verlauf.
- [ ] **`C` ◻️ 🟡 · 14.12.2026:** Verlaufs-Komfort: „wer hat was erhalten", Gruppen/Freunde als Absender, Löschen/Archiv, Suche; nur Metadaten syncen, nie Dateien.

## Offen – Persistenz/Sync: Tiefenprüfung, Egress & Absicherung (14.12.2026)

- **Begriff (Naming):** gewünscht ist **Delta-Sync / inkrementeller Sync** (auch *incremental*, *differential* oder **pro Record/Chunk**). Für konfliktfreies Zusammenführen ohne Server-Hoheit wäre der Oberbegriff **CRDT** — bewusst *nicht* nötig, wenn Revision + Hash reichen.
- **Ist-Stand:** Whole-Store-Push pro Änderung in `hgc_sync_docs` (nur Skilltrees sind per-Tree stabil, DB-Chunking steht erst als Entwurf in „Skilltree-Sync Step 2"). Absicherung heute = Zählernummer/Revision + `updatedAt` — zu wenig.

- [ ] **`S` 🟧 🔴 · 14.12.2026:** **Audit + Messung:** Payload-Bytes je Store × Lauf (rauf/runter), Realtime-Signalgröße, Backup-Größe, `evaluateSync`-Reads; Zähler + Status in der UI. Vor jeder Optimierung messen.
- [ ] **`S` 🟧 🔴 · 14.12.2026:** **Delta-Sync (Egress verkleinern):** Manifest + `contentHash` + `revision` + Tombstones; nur geänderte Records/Chunks pushen und ziehen (Skilltrees, Quellen, Storyline/„Chat" = nur neue Nachrichten per Cursor, Nutrition-Tage, Workout-Statistik-Tage). Kein Push bei leerem Store, Alt-Clients blocken.
- [ ] **`A` 🟨 🟠 · 14.12.2026:** **„Nur Neuestes"-Regeln** pro Store (`since`/`updatedAt > lastSynced`), gzip/brotli, Autosave entprellen (~0,5–1 s + Mindestabstand), Push-Batching, Pull-Fenster statt Vollliste.
- [ ] **`A` 🟨 🟠 · 14.12.2026:** **Absicherung statt Zählernummer:** Record-`updatedAt`/`deviceId`, `contentHash` (heute FNV-1a → serverseitig berechnet), **Compare-and-Set** über `expected_revision`/`If-Match` im RPC (optimistic concurrency), idempotente Event-/Eintrags-IDs, Konflikt → Fehler statt stilles Überschreiben, Tombstones für Löschen.
- [ ] **`A` 🟨 🟠 · 14.12.2026:** **Sicherheitsprüfung Sync/Persistenz:** RLS + Grants auf `hgc_sync_docs`/Chunk-Tabellen, Realtime-Filter, `dataVault` (E2EE) auch für Chunks, keine Klartext-Metadaten in Chunk-Keys/Manifest, Schlüsselrotation bei Passwortwechsel, `SECURITY.md` fortschreiben.
- [ ] **`A` 🟨 🟠 · 14.12.2026:** **Fix/Aufbereitung + Finalisierung:** ein werfender Store bricht den Lauf nicht ab, Merge-/Konflikt-/Queue-Dialoge, Restore-Pfad, Einzel-Store-Backup, Seed-Hygiene (stabile IDs, Tombstones), Doku in `AI-README.md` §13.
- [ ] **`A` 🟨 🟠 · 14.12.2026:** **Fehlerprüfung (Testmatrix):** zwei Geräte (offline, Konflikt, Reload mitten im Merge, Konto-A→B, Alt-Client), Egress-Vorher/Nachher, Backup-Import, „frisches Gerät" ohne Duplikate.

## Offen – Desktop-Version (Windows/Linux, 14.12.2026) — für anderen Agenten

- **Hülle:** Quasar-Electron-Modus (`quasar mode add electron`, `quasar build -m electron`), `src-electron`, `electron-updater`; Zielbild `AI-SYSTEM-MAP.md` §0.4. Kein bestehender Electron-Code (geprüft 14.12.2026).

- [ ] **`B` 🟩 🟠 · 14.12.2026:** Electron-Modus + Builds: Windows (NSIS, optional portable), Linux (AppImage/deb, kein Signaturzwang), App-Icon, Fenstergröße/-titel, Persistenz-Pfad im User-Data-Ordner.
- [ ] **`B` 🟩 🟡 · 14.12.2026:** Dateizugriff: FSA im Renderer **oder** `fs` über IPC (stabiler, aber eigener Adapter) — gleiche Schnittstelle wie APK (`fileSystemService.js`); Entscheidung dokumentieren.
- [ ] **`B` 🟩 🟡 · 14.12.2026:** Web-Notifications, Auto-Start, Tray, Datei-Verknüpfungen (`.hgc-backup`), „Ordner verbinden"-Flow auf dem Desktop prüfen.
- [ ] **`C` ◻️ 🟡 · 14.12.2026:** Auto-Update-Kanal + Signatur (Windows-Zertifikat offen), Crash-/Log-Pfad, Release-Artefakte in der Doku.

---

## Zuletzt erledigt (25.11.2026)

- **Skilltree-Store Phase 1 (per-Tree):** Datenmodell v3 (`hgc-skilltrees` bleibt der Key): Hülle `{schemaVersion:3, trees}`, jeder Tree trägt `updatedAt` + `contentHash` (FNV-1a). Migration v2/legacy ist idempotent; vorhandene Seeds, `composition`, `territory`, `collapsedNodes`/`collapsedSnapshots` und `edgeOverrides` bleiben erhalten. Testlauf mit Vite/ssrLoadModule: Erstmigration, zweiter Load ohne erneuten Write, `saveTree` nur für einen Tree, `mergeTree` mit Server-Stempel – alles grün.
- **Store-API:** `loadTree`, `saveTree`, `removeTree`, `listTreeIds`, `getTreeMeta`, `touchTree`, `mergeTree`; `saveSkillTree`/`addSkillMastery`/`addSkillXp`/Subtree-Helfer schreiben nur den betroffenen Tree-Stempel. `loadStore` speichert nur bei echter Migration und nutzt `silent` (kein Auto-Sync-Impuls).
- **Storage/Tooltip:** `storageService.getStoreMeta(key)` liefert Hülle + Datenversion; `save(..., {silent})` unterdrückt die Auto-Sync-Benachrichtigung. Im PC-Settings-Q-Menü → „Daten & Sync“ → „Protokoll“ zeigt jeder Store beim Hover „Migrationsversion“ (und bei Skilltrees „Datenmodell: 3“).
- **Offen (Step 2):** DB-Chunking `hgc_sync_chunks` + Manifest, atomarer Push, Tombstones, Alt-Client-Whole-Store-Pushes blocken, Realtime auf schlankes Signal, Metadata-first in `evaluateSync`.
- ESLint grün, Produktions-Build erfolgreich.

---

## Offen – Skilltree-Sync Step 2 (DB-Chunks, Entwurf 25.11.2026)

- **Tabelle:** `hgc_sync_chunks` mit `(user_id, store_key, chunk_key)` als PK, `payload jsonb`, `revision bigint`, `content_hash text`, `device_id`, `updated_at`; RLS `user_id = auth.uid()`.
- **Manifest:** `chunk_key = '__manifest'` mit `{schemaVersion, treeIds, deleted:{treeId:at}}`; pro Tree `chunk_key = treeId`.
- **RPCs:** `hgc_sync_manifest(store_key)` (nur Metadaten), `hgc_sync_pull_chunk(store_key, chunk_key, expected_revision)`, `hgc_sync_push_chunks(store_key, chunks, expected_manifest_revision, device_id)` atomar; Konflikt → Fehler, nichts schreiben.
- **Client:** Manifest holen → Hashes vergleichen → nur geänderte Trees pullen → `mergeTree` → nur geänderte Trees pushen; `lastSyncedChunks` als Merge-Basis. Löschen als Tombstone im Manifest.
- **Metadata-first:** `evaluateSync` lädt nur `revision`/`updated_at`/`content_hash`; Payload erst bei `merge`/`pull`. Braucht `content_hash` serverseitig (Push berechnet ihn).
- **Realtime:** schlanke `hgc_sync_signals(store_key, chunk_key, revision, device_id)` oder Broadcast; nicht die volle Chunk-Zeile abonnieren.
- **Migration/Alt-Clients:** bestehende `hgc_sync_docs`-Zeile einmalig in Manifest+Chunks splitten; `sync_model=2` setzen; `hgc_sync_push` für `hgc-skilltrees` ablehnen, solange kein Chunk-Modell (klare Update-Meldung).
- **Tests:** Zwei Geräte: ein Tree ändern → nur ein Chunk; Löschen → Tombstone; offline Merge; Egress-Vergleich; Alt-Client-Push blockiert.

---

## Offen – Skilltree-Vorlagen (Templates, 28.11.2026)

- **Ziel:** Beim Anlegen eines Trees eine Vorlage wählen: **5-Stufen-Tree** (Standard, fünf Stufen) und **Single-Level-Tree** (eine Stufe/0–100 %).
- **Mastery-Skalen als Presets:** **1000** (fünf 200er) und **10000** (fünf 2000er), frei mit der Stufen-Vorlage kombinierbar. Der Cap bleibt pro Tree im Detail-Panel (Edit-Modus) änderbar; die Stufen wachsen mit.
- **Umsetzung:** `masteryMax` ist bereits Tree-Metadatum (`getMasteryMax`, `normalizeMasteryMax`, `masteryThresholdsFor`, `withTreeMasteryCaps`). Offen: `masteryLevels` (1 oder 5) als Tree-Feld inkl. Node-/Detail-Panel-Anzeige für Single-Level.
- **UI:** Vorlagen-Auswahl im „Neuer Skilltree“-Dialog (`SkillTreeManager`), optional Vorschau der fünf Stufen/Schwellen; bestehende Trees bleiben unverändert.
- **Offen:** Default für Alt-Trees, Sync-/Merge-Feld, Doku und Test.

---

## Offen – Skilltree-Templates 2.0 (08.12.2026)

- **Ziel:** Beim Anlegen eines Trees nicht nur die Mastery-Skala, sondern eine **Struktur-/Inhalts-Vorlage** wählen. Templates erzeugen Nodes/Edges mit neuen IDs; bestehende Trees bleiben unverändert. Keine neue Persistenz außer dem erzeugten Tree (optional `templateId` in `customSkillTrees`).
- **Architektur-Vorschlag:** Registry `data/skilltree/templates/` mit `{id, title, category, description, icon, build({treeId,title,masteryMax}) → {nodes,edges,appearance?}}`; Picker im „Neuer Skilltree“-Dialog (`SkillTreeManager`) mit Kategorie-Tabs/Karten und Mini-Vorschau; nach Anlegen optional Layout anwenden. Alle IDs über `createSkillTreeId`/`treeId-…`, keine Seed-ID-Kollisionen.
- **Typen (Vorschlag für V1, 8 Stück):**
  - `empty` – leerer Tree (nur Start-Node optional)
  - `hierarchy-3` – 3 Nodes vertikal (der genannte Hierarchie-Starter)
  - `chain-5` – lineare 5er-Kette (Lern-/Workout-String)
  - `branch-3` – 1 Root → 3 Skills (klassischer Skilltree)
  - `family-tree` – Stammbaum: 2 Parents → 1 Child, darüber weitere Ebene
  - `family-tree-ancestors` – Stammbaum umgekehrt: Start oben, darunter Eltern, darunter Großeltern
  - `milestones-5` – 5 Meilensteine/Stufen (Fortschritt, keine Verzweigung)
  - `image-gallery` – Bild-/Rezept-Bibliothek: 6 Content-Nodes als Raster, locker „related“ verbunden
  - `knowledge-path` – Header-Sektionen + Text-/Content-Nodes (Wissenspfad)
- **Kategorien:** Struktur (empty/hierarchy/chain/branch/family/milestones), Inhalt (image-gallery/video-chain/knowledge-path), Zweck (Workout, Lernen, Projekt, Gewohnheit) — V1 zeigt Struktur + Inhalt; Zweck-Templates später.
- **Offen:** Endgültige Typ-Auswahl, Export/Import von Vorlagen, Vorlagen-Updates (bestehende Trees nicht automatisch ändern).
- **Phase A umgesetzt (09.12.2026):** Registry `data/skilltree/templates.js` mit 11 Presets (`default`, `empty`, `hierarchy-3`, `chain-5`, `branch-3`, `family-tree`, `family-tree-ancestors`, `milestones-5`, `image-gallery`, `video-chain-5`, `knowledge-path`), Builder liefert Nodes/Edges mit neuen IDs. `createSkillTree(title, templateId)` speichert `templateId`/`masteryMax` in `customSkillTrees`; Picker im Anlegen-Dialog.
- **Phase B umgesetzt (09.12.2026):** SVG-Mini-Vorschau der gewählten Vorlage (`SkillTreeTemplatePreview.vue`, kompaktes Raster statt Roh-Skalierung, auch für lange Ketten lesbar). Eigene Vorlagen: „Bearbeiten“-Dialog → **Als Vorlage** sichert den gespeicherten Tree (Fortschritt wird zurückgesetzt) in `customTemplates` (`hgc-skilltree-settings`); Picker listet sie als `user:<id>`, Anlegen klont Nodes/Edges mit neuen IDs (`skillTreeTemplates.js`, `cloneTreeGraph.js`). Bugfix: `customSkillTrees`/`customTemplates` sind jetzt Store-State und werden persistiert (vorher fehlten Tree-Metadaten nach Reload).
- **Bugfix-Pass (09.12.2026):** Vorlagen-Select wieder volle Breite (Flex-Konflikt mit dem Namensfeld), Vorlagen setzen `xp`/`mastery`/`state` zurück, eingebettete Sub-Tree-Kopien (`embeddedTreeId`) werden nicht mitkopiert, doppelte Vorlagennamen werden automatisch nummeriert.
- **Offen (Phase B-Rest):** Video-Content mit echten Video-IDs, Bild-Galerie mit Upload/URLs, Template-Updates bestehender Trees (bewusst nicht automatisch).
- **Phase C Teil 1 umgesetzt (09.12.2026):** Verwaltungs-Dialog für eigene Vorlagen (Umbenennen mit eindeutigem Namen, Löschen mit Confirm, Auswahl-Reset), Picker gruppiert nach Struktur/Inhalt/Eigene inkl. Suche, Content-Hinweise an leeren Bild-/Video-Nodes (`placeholder`), `templateVersion` an Vorlage und Tree-Metadatum, JSON-Export/Import einer Vorlage (Format `hgc-skilltree-template`, FormatVersion 1).
- **Offen (Phase C Teil 2):** Diff-Vorschau für Vorlagen-Updates, Community-Upload des Template-JSON, Import-Vorschau vor dem Speichern, Vorlagen-Version beim Bearbeiten erhöhen.
- [x] **`B` · 09.12.2026:** Template-Registry + Factory-Schema (`build`) inkl. ID-Generierung.
- [x] **`B` · 09.12.2026:** Picker + SVG-Mini-Vorschau im „Neuer Skilltree“-Dialog, Mastery-Skala bleibt separat.
- [x] **`B` · 09.12.2026:** V1-Typen (11 Presets inkl. Stammbaum Nachfahren/Vorfahren, siehe oben).
- [x] **`B` · 09.12.2026:** Eigene Vorlagen aus gespeicherten Trees (Picker, Klonen, Fortschritt-Reset).
- [x] **`C` · 09.12.2026:** Verwaltung, Gruppen/Suche, Content-Hinweise, Version merken, JSON-Export/Import.
- [ ] **`C` · 09.12.2026:** Diff-/Update-Vorschau und Community-Anbindung der Vorlagen.

## Offen – Skilltree-Baum-Modi (09.12.2026)

- **Ziel:** Pro Tree ein Verbindungsmodus, persistiert in `treeAppearance[id].treeMode`: `default` (oben/unten, hierarchisch), `compass` (zusätzlich links/rechts, nur Verbindungen), `universe` (360°, runde Nodes, direkte Vault-Kanten).
- **Phase A umgesetzt:** Modus-Select unter „Dieser Tree“, drei Modi-Vorlagen (`mode-classic`, `mode-compass`, `mode-universe`) in der Picker-Gruppe „Modi“; `createSkillTree` übernimmt `treeMode` und schaltet bei Universe auf `nodeShape: 'round'` (Getter erzwingt rund, Shape-Toggle dort gesperrt). Compass-Handles links/rechts, Universe-Center-Handle, Kanten in Universe direkt (`connectionStyle: 'direct'`), Cross-/Universum-Kanten immer `related` (auch beim Kantentyp-Wechsel gesperrt). Eigene Vorlagen/JSON-Export tragen `treeMode`/`nodeShape` mit. Universe hat zusätzlich **Node-Hintergrund** `universeNodeBackground` (`default`/`blurred`, 10-px-Backdrop-Blur).
- **Offen (Phase B):** Hinzufügen-Menü/Drag-Verbindungen für links/rechts im UI klarer kennzeichnen, Kanten-Snapping an runde Ränder, Modus-Wechsel-Migration bestehender Kanten, Übersetzungen. **Universe-Layout:** Fokus um Skill, Kreis, Raster und Path-of-Exile-Radial sind umgesetzt (keine Hierarchie).
- [x] **`B` · 09.12.2026:** Baum-Modus Setting + 3 Modi-Vorlagen + Handles/Kanten-Grundlogik (Phase A).
- [ ] **`B` · 09.12.2026:** Universe-Layout, Kanten-Feinschliff, Modus-Export.
- [x] **`B` · 09.12.2026:** Layout ohne Skill-Auswahl zentriert um den Viewport-Mittelpunkt, ohne den View zu verschieben (Hierarchie + Universe).
- [ ] **`B` · 09.12.2026 (Phase 2):** Nodes wachsen während der Layout-Animation noch nicht mit (Größen/Bounds werden erst am Ende aktualisiert); Live-Resize/Reflow während des Laufs.

## Offen – Node-Wachstum beim Zoom (09.12.2026)

- **v0.1 umgesetzt:** Pro Tree `nodeGrowth` (off/on), `nodeGrowthStartZoom` (0 = Auto-Fit nach dem Laden) und `nodeGrowthMax` (100–400 %). CSS `scale` auf `.skill-node`; Handle-Bounds werden nach Zoom entprellt neu gemessen.
- **Offen (Phase 2):** Wachstum pro Node-Typ/Größe, Edge-Endpunkte während des Zoomens flüssig nachziehen, Layout-Abstände mitwachsen lassen (kein Overlap), Start-Zoom pro Tree aus dem initialen Fit speichern, Vorschau im Settings-Menü.
- [x] **`B` · 09.12.2026:** Node-Wachstum v0.1 (Schalter, Start-Zoom, Max %, Auto-Baseline).
- [ ] **`B` · 09.12.2026:** Wachstum/Abstände/Edges during zoom verfeinern.

## Offen – Skilltree-ID / Tag (09.12.2026)

- **Entstehung:** `createSkillTreeId(title, existingIds)` in `services/skilltree/skillTreeIdentity.js`: Titel lowercase → NFKD → Diakritika weg → alles außer `a-z0-9` zu `-` → trim; Kollisionen bekommen `-2`, `-3`. Seed-IDs sind feste Keys in `data/skilltree/catalog.js` (z. B. `martialarts`); `monk-skilltree`/`world-systems-map` sind solche festen bzw. historisch gewachsenen IDs.
- **Anzeige vs. ID:** Der Anzeigename liegt separat (`skillTreeTitles[id]` bzw. `customSkillTrees[id].title`). Umbenennen ändert nur den Namen; die ID bleibt der Storage-Key und wird im Bearbeiten-Dialog als „ID (Tag)“ angezeigt.
- **Aktuell editierbar:** Nur eigene Trees (`renameSkillTreeId` migriert Record, Design, Punkte, Pins, Fokus, Sub-Tree-Kompositionen, Karten/Frames, eingebettete Nodes, aktive ID). Seed-IDs sind gesperrt, weil der Katalog Seeds beim Laden erneut unter Original-ID anlegt.
- **Breaking-Risiken:** Alte Exporte/Deep-Links/Community-Payloads mit alter ID greifen nicht mehr; andere Geräte im Sync können die alte ID kurzzeitig wieder anlegen; Seed-Rename bräuchte Alias/Tombstone. Kein Undo (nur Snapshot).
- [x] **`B` · 09.12.2026:** ID-Feld im Bearbeiten-Dialog + Migration eigener Trees.
- [ ] **`A` · 09.12.2026:** ID-Rename mit Reload/Sync/Export/Sub-Trees testen; Warnhinweis + optionaler Snapshot vor Migration.
- [ ] **`B` · 09.12.2026:** Seed-Aliase/Tombstones, damit Seed-IDs umbenennbar werden.
- [ ] **`C` · 09.12.2026:** Externe Referenzen (Share/Community) auf ID-Mapping prüfen.

## Offen – Einstellungs-Menü kompakt (09.12.2026)

- **Umgesetzt:** dünnere Sektions-Header im Skilltree-Einstellungs-q-menu, Chevron rechts, dynamische Panel-Höhe (Viewport-Rest − 16 px) statt 70vh.
- **Offen:** Messung auf sehr kleinen Viewports/On-Screen-Keyboard prüfen; globale Einstellungen (Dialog) haben weiterhin eine feste `70vh`-Body-Höhe.
- [x] **`B` · 09.12.2026:** Kompakte Header + dynamische Höhe.
- [ ] **`C` · 09.12.2026:** Dialog-Body ebenfalls dynamisch begrenzen.

## Offen – Doppelklick & Auto-Layout (09.12.2026)

- **Umgesetzt:** Doppelklick auf einen Node klappt alle Ebenen darunter auf und selektiert Node + Nachfahren (Mehrfachauswahl) · Setting \`layoutAuto\` (Aus/Auto) im ✨-Layout-Menü; \`auto\` layoutet entprellt nach Ausklappen/neuer Verbindung (nur Edit).
- **Offen:** Auto-Layout nach dem Hinzufügen/Löschen von Nodes, Undo für automatische Läufe, kurze Layout-Sperre während Node-Drag, Doppelklick im View-Modus (Selektion sichtbar?) prüfen, Touch-Alternative (Long-Press).
- [x] **\`B\` · 09.12.2026:** Doppelklick-Auswahl + Auto-Layout-Setting.
- [ ] **\`B\` · 09.12.2026:** Auto-Layout-Trigger erweitern (Add/Delete) und Drag-Schutz.

## Offen – Lern-Tour „Nacheinander“ (09.12.2026)

- **Umgesetzt:** Modus \`sequential\` (Top-Node → Strang komplett top-down → zurück → nächster Strang; Kinder nach X, Fallback Y) und Modus \`outward\` („Von <Skill> nach außen“, nur bei genau einer Auswahl; Ringe über Vor- und Nachfahren). Menü zeigt \`outward\` nur als Auswahl-Eintrag, nicht in der Modusliste.
- **Offen:** Richtungs-Setting (bevorzugt links→rechts vs. oben→unten), Autoplay-Pause pro Strang, Modus in den Settings speichern statt nur im Menü.
- [x] **\`B\` · 09.12.2026:** Nacheinander + Nach-außen-Modus.
- [ ] **\`B\` · 09.12.2026:** Achsen-Setting und Strang-Pause für die Tour.

## Offen – Teleport-Node (09.12.2026)

- **v0.1 umgesetzt:** Neuer Node-Typ `teleport` (Fenster mit Skill-Snapshot, Quelle-Tree, Badge, Öffnen-Button), Picker-Dialog (Tree + Skill), Sprung in den Ziel-Tree mit Auswahl + Toolbar-Zurück, Duplizieren/Löschen.
- **Offen:** Live-Daten statt Snapshot (Titel/State/Mastery), mehrere Skills pro Teleport, Mini-Vorschau des Ziel-Trees, alternatives Portal-Icon, Export/Import-/Community-Test.
- [x] **`B` · 09.12.2026:** Teleport v0.1.
- [ ] **`B` · 09.12.2026:** Teleport Live-Daten + Mehrfach-Skills.

## Offen – Skilltree Sections/Cluster (08.12.2026)

- **Ziel:** Skills im Edit-Modus auswählen und zu einer **Section/Cluster** verbinden; die Section liegt als farbige Fläche (~20 % Opazität) hinter den Nodes und fasst sie sichtbar zusammen. Keine neue Node-Art, nur Gruppierung.
- **UI:** Bei Mehrfachauswahl Aktion „Section bilden“ (Toolbar/Kontextmenü), Dialog für Name + Farbe; Section als abgerundetes Rechteck hinter den Nodes, Bounds wachsen automatisch mit; Klick auf Fläche selektiert die Section, Klick auf Node bleibt Node. Umbenennen/Farbe/Löschen im Section-Menü.
- **Daten:** Pro Tree `sections: [{id,title,color,nodeIds}]` im Tree-Record (oder `treeAppearance`-nah), Export/Import inklusive; Node-Löschen entfernt ID aus Sections, leere Sections werden entfernt. Keine neue Storage-Key-Struktur.
- **Verhalten:** Sections bewegen sich mit ihren Nodes (rein visuell), überlappende Sections erlaubt (Farben mischen), optional „Section einklappen“ später; kein Einfluss auf Layout/Verbindungen in V1.
- [ ] **`B` · 08.12.2026:** Datenmodell + Edit-Aktion „Section bilden“ (Name, Farbe, 20-%-Tint).
- [ ] **`B` · 08.12.2026:** Rendering/Bounds, Klick-/Auswahlverhalten, Umbenennen/Farbe/Löschen.
- [ ] **`C` · 08.12.2026:** Export/Import, Section-Collapse, Layout-Integration, Mehrfach-Sections pro Node.

### Erweiterung: POV-/Vogelperspektive (13.12.2026)

- **Idee:** Sections nicht nur als Fläche, sondern als **eigene Navigationsebene**: In der Vogelperspektive sieht man nur die Section-Karten (Titel, Farbe, Node-Anzahl, ggf. Mini-Vorschau). Klick auf eine Section zoomt hinein; Breadcrumb/„Zurück“ führt wieder heraus. Innerhalb der Section normale Nodes/Kanten.
- **Optionaler Top-down-Flow:** Sections als vertikale/flussartige Reihenfolge anordnen; Verbindungen zwischen Sections werden zu **aggregierten Kanten** (Section A → Section B), nicht jede Node-Kante einzeln. Umschaltbar: „Alle Nodes“ ↔ „Sections (POV)“.
- **Layer-Regel:** Section-Fläche liegt hinter Nodes (V1), POV-Karten ersetzen die Node-Ebene (kein Doppel-Rendering); Zoom-/Pan-State pro Ansicht merken.
- **Offen:** Section-Grenzen als echte Viewport-Clips, Übergangsanimation, Mobile (Tap statt Hover), Suche springt in Section + Node.

## Offen – Skilltree Subtree-Canvas (13.12.2026)

- **Ziel:** Sub-Tree-Karten/-Frames und eingeklappte Nodes sauber vom Haupt-Canvas trennen, damit Overlays, Kanten und Trefferflächen nicht über Nodes liegen.
- **Layer 2 – Overlay:** Subtree-Frames als eigene Ebene **unter** den Nodes rendern; Header/Border/Resize-Griffe dürfen Nodes nicht verdecken oder Klicks abfangen. Z-Order: Section/Frame-Fläche → Kanten → Nodes → Overlays/Toolbar.
- **Layer 2 – eingeklappte Nodes:** Eingeklappte/ausgeblendete Nodes auf einem separaten, nicht interaktiven Layer halten (oder aus dem Render-Layer nehmen), damit sie weder Layout noch Klickflächen stören; beim Ausklappen sauber zurückholen.
- **Darstellung:** Sub-Tree-States klarer zeigen (eingebettet, referenziert, fehlend, eingeklappt), konsistente Rahmen/Farben, bessere Trennung von Karte und Frame.
- [ ] **`A` · 13.12.2026:** Layer-/Z-Order-Konzept + Rendering der Frames/Overlays fixen; Trefferflächen prüfen.
- [ ] **`A` · 13.12.2026:** Eingeklappte Nodes auf eigenen Layer; Layout/Kanten dürfen sie nicht mitzählen.
- [ ] **`B` · 13.12.2026:** Sub-Tree-Zustände visuell vereinheitlichen, Mobile-/Touch-Trefferflächen, POV-Kombination mit Sections prüfen.

## Offen – File Link / Media-Registry (14.12.2026)

- **Ziel:** Bestehende Asset-Stores (Video, Audio, Sources) bleiben Wahrheit; neuer `hgc-file-links`-Store gruppiert Assets über `{store, id}`. Keine Massenmigration, keine Storage-Key-Umbenennung.
- **Layer 1 – Handles:** bestehender `localFileAccessStore` + IndexedDB (`videoDirectory`/`musicDirectory`/`docsDirectory`), strikt gerätegebunden, **nie** Sync/Backup/Share.
- **Layer 2 – File Links:** `links[] = {id, title, tags, assets:[{store,id}], coverAsset, createdAt, updatedAt}`; Assets bleiben in ihren Stores.
- **Lookup:** Suche über Assets; Reverse-Index `assetRef → fileLinkIds` aus `fileLinks`; fehlende Assets bleiben als „nicht verfügbar“ sichtbar.
- **Interchangeability:** Content-Node behält Typ, bekommt optional `fileLinkId` + `assetRef`; Legacy `videoId`/`musicTrackId`/`sourceId` als Adapter.

### Phase A – Fundament (keine UI-Umbauten)

- [x] **`A` · 14.12.2026:** `hgc-file-links`-Store + Schema (`links`, `{store,id}`, Titel, Tags, Cover, Zeitstempel).
- [x] **`A` · 14.12.2026:** Handle-Layer erweitert (`docs` in `localFileAccessStore`/IndexedDB), gerätelokal, nicht im Sync/Backup-JSON.
- [x] **`A` · 14.12.2026:** Resolver/Service: `fileLink(id)`, `linksForAsset(store,id)`, `assetsForLink(id)`, Missing-State.
- [x] **`A` · 14.12.2026:** Adapter für Video-/Audio-/Source-IDs; Content-Node optional `fileLinkId`/`assetRef`, Legacy-Felder bleiben lesbar.
- [x] **`A` · 14.12.2026:** Persistenz/Backup registriert; `hgc-file-links` bewusst noch **nicht** im Sync (referenziert lokale Video-/Audio-Assets); idempotente Normalisierung, keine Key-Umbenennung.
- [x] **`A` · 14.12.2026:** Tests: Smoke-Test Normalisierung/Dedupe/Merge, Build/Lint; fehlendes Asset im Resolver.
- [x] **`A` · 14.12.2026:** Bewusst **keine** UI-Änderungen; nur Store, Service, Adapter, Doku.
- [ ] **`A` · 14.12.2026:** Sync-Anschluss von `hgc-file-links` erst mit portabler Asset-Strategie (Phase C).

### Phase B – UI & Interchangeability

- [x] **`B0` · 14.12.2026:** `assetKey`-Schema + Fingerprint (`utils/files/assetKeys.js`): YouTube-ID, lokaler Pfad, Source-URL; Fingerprint aus Name/Pfad/Dauer/Größe.
- [x] **`B0` · 14.12.2026:** Backfill in Video-/Audio-/Source-Normalisierung; Resolver-Reihenfolge `id → assetKey → Pfad → Fingerprint`.
- [x] **`B1` · 14.12.2026:** Video-Library: Ordner-Tree aus lokalen Video-Pfaden + Filter, mobile Ordner-Auswahl, Suche bleibt.
- [x] **`B1` · 14.12.2026:** File-Link-Badge in der Video-Liste + „File Link anlegen“ aus dem Video-Menü.
- [x] **`B1` · 14.12.2026:** Video-Playlists (Store + rechte Playlist-Liste, Videos zuordnen, Filter) und File-Link-Badge.
- [ ] **`B1` · 14.12.2026:** FSA-Scan für noch nicht gematchte lokale Videos, Baum-Performance, gemeinsames Tree-/Playlist-Component mit Music.
- [x] **`B2` · 14.12.2026:** Content-Node: „File Link anlegen“, Asset-Wechsel im Node-Menü und im Dialog (Video/Audio/Source), Broken-State. Bild/Doc als Link-Asset folgt mit eigenen Stores.
- [x] **`B3-1` · 14.12.2026:** Audio File-Link-Badge in der Music-Liste; `FileLinkDialog` mit Tabs pro Asset, View/Edit, Öffnen, Titel ändern, Asset entfernen.
- [x] **`B3-2a` · 14.12.2026:** Gemeinsames `MediaFolderTree` für Video + Music (Scopes Alle/Lokal/Online) und Sources (Online/Kategorien).
- [ ] **`B3-2a` · 14.12.2026:** Video-FSA-Scan für nicht gematchte Dateien; Baum-Performance (Path-Index/Lazy) und gemeinsames Playlist-Component.
- [x] **`B3-2b` · 14.12.2026:** File-Link-Dialog: Assets per Suche hinzufügen, entfernen, Titel ändern, Video-Player, mobile Tabs, Öffnen pro Typ.
- [ ] **`B3-2c` · 14.12.2026:** Relink fehlender Assets (Vorschläge/ersetzen), Audio-Preview im Dialog, gemeinsames Playlist-Component.
- [x] **`B3-3a` · 14.12.2026:** File-Search-Service: Assets (Video/Audio/Source) + File-Link-Badge, Filter `types/provider/linked/tags/categories/fileLinkId`, Limit/Exclude.
- [x] **`B3-3b` · 14.12.2026:** Optionale Inhaltssuche über Skill-Titel/Beschreibung/Notiz/Content-Blöcke (`includeContent`, In-Memory-Index mit TTL).
- [x] **`B3-3c` · 14.12.2026:** `FileSearchInput.vue` (Debounce, Trefferliste, Typ-/Link-Badge, `@select`).
- [x] **`B3-3d` · 14.12.2026:** Rollout in Video-Library-Suche (Asset-Treffer wählt Video); Content-Node-Asset-Suche nutzt denselben Service.
- [ ] **`B3-3d` · 14.12.2026:** Rollout in Music-, Sources-, Workout-Suche und Docs/PDF-Textindex.
- [ ] **`B3-3e` · 14.12.2026:** Persistenter Content-Cache (IndexedDB, `assetKey`+Hash), falls Docs groß werden.
- [ ] **`B` · 14.12.2026:** Content-Node-Erweiterung: weitere Assets (Bild/Doc) auswählen/hinzufügen, Picker über alle Stores.
- [ ] **`B` · 14.12.2026:** Music-Page: Audio bleibt Basis; verlinktes Video/Cover aus File Link, Broken-State + Relink-Hinweis.
- [ ] **`B` · 14.12.2026:** Einheitlicher Asset-Picker (Video/Audio/Source) mit File-Link-Badge; Suche über alle Stores.
- [ ] **`B` · 14.12.2026:** Sources-Page als gefilterte View (Source-Assets), Export/Import der Teilmenge.
- [ ] **`B` · 14.12.2026:** Mobile/A11y und Dark-Mode-Prüfung der neuen Picker/Trees.

### Phase B4 – AssetPicker & UI-Konsolidierung

- [x] **`B4` · 14.12.2026:** `AssetPickerDialog.vue` (Suche über `FileSearchInput`, Einzel-/Mehrfachauswahl, Chips, Exclude, Bestätigen) im FileLinkDialog integriert; `mode="dialog"|"menu"` über `AssetPickerPanel`.
- [x] **`B4` · 14.12.2026:** AssetPicker in Content-Node, Video/Music/Sources/Workout-Suche ausgerollt (Video/Workout über `VideoLibraryFilterToolbar`, Music Audio, Sources source).
- [ ] **`B4` · 14.12.2026:** SkillTree-Menü Inhalt/Skills, Sources File-Link-View, Export-Teilmenge, Mobile/Dark/A11y-Polish.

### Phase C – Workout, Docs & Robustheit

- [ ] **`C` · 14.12.2026:** Workout-Builder: Asset-Referenzen statt kopierter Video-Objekte (oder bewusste Snapshots), Statistik-Kompatibilität.
- [ ] **`C` · 14.12.2026:** Docs/PDF/Ordner als Asset-Typen; FSA-Scan für Docs-Ordner.
- [ ] **`C` · 14.12.2026:** Relink-/Konfliktdialog: Auto-Match (Hash/Größe/Dauer/Name/Ordner), Vorschläge abhaken, Pfad ersetzen.
- [ ] **`C` · 14.12.2026:** Globale Suche über Assets + File Links; Treffer nach Link gruppieren.
- [ ] **`C` · 14.12.2026:** Export/Import/Share-Regeln, Orphan-Cleanup, fehlende Assets, Gerätewechsel.
- [ ] **`C` · 14.12.2026:** Sync-Konflikte `links[]`/`assets[]` by id prüfen; lokale Pfade nie überschreiben.

### Nach Phase C – Abschlussprüfung & UI-Polish

- [ ] **`A` · 14.12.2026:** Alle drei File-Link-Phasen vollständig prüfen: UI → Store → Persistenz → Reload → Backup → Sync; inkl. Live-Tests, Missing/Relink, Mobile.
- [ ] **`A` · 14.12.2026:** File-Link-UI schön aufbereiten: Video-Tree, Source-View, Content-Node-Picker, Music-Page; konsistente Abstände, Dark Mode, A11y.
- [ ] **`B` · 14.12.2026:** Erst danach Skilltree-UI-Overhauls (weitere Design-/Toolbar-/Listen-Runden) als eigener Bereich.

## Offen – Skilltree-Button-Designs (09.12.2026)

- **Basis:** Einheitliches `SkillTreeToolbarButton.vue` (quadratisch, Props für Hintergrund/Farbe/Rand/Radius, `variant` default/active/secondary/accent/ghost, `tone` neutral/mastery/xp, `gradient`). Alle Toolbar-Icon-Buttons nutzen es; im Detail-Panel sitzt das Zahnrad rechts am Mastery-/XP-Balken.
- **Gradient-Designs:** `data/skilltree/buttonDesigns.js` → `TOOLBAR_BUTTON_GRADIENTS`; erster Preset **`tiger`**: transparenter orange/schwarzer Streifenverlauf („transparent gradient tiger skin“). Aktuell nirgends angewendet, nur als Prop verfügbar.
- [ ] **`B` · 09.12.2026:** 2–3 Gradient-Presets (tiger + ruhige Varianten) im Settings-Menü wählbar machen, pro Toolbar/Section speichern (`hgc-skilltree-settings`).
- [ ] **`C` · 09.12.2026:** Weitere Varianten (Rand-Gradient, Hover-Glow) und Vorschau in den Settings.

## PRIO 3 — Währungs-System (Vorschlag, 29.11.2026)

- **Ziel:** Neben XP zwei weitere ausgebbare „Währungen“ (Punkte) einführen, mit denen Nutzer Inhalte freischalten: **Magisches Erz** (Gothic-Anlehnung) und **Heiliges Wasser**. XP bleibt Fortschritt/Level, die beiden neuen Konten sind separat und werden ausgegeben statt automatisch aufzusteigen.
- **Magisches Erz (weltlich/technisch):** verdient über Workout, Skill-Mastery, Streaks und Tool-Nutzung; schaltet „weltliche“ Extras frei (Design-Pakete, Layouts, Frames/Effekte, Werkzeug-Zugänge, zusätzliche Fokus-Slots).
- **Heiliges Wasser (rituell):** verdient über Breathwork, Meditation, Journal, Sleep und Dailies; schaltet rituelle/kosmetische Inhalte frei (Ornamente, Klang-/Narrator-Pakete, Story-Extras, besondere Skilltree-Themes).
- **Anzeige:** beide Konten im Header (kompakt) und im Profil; Belohnungs-Animationen (`useFloatingRewards`) um Erz/Wasser erweitern, nicht mit XP mischen.
- **Technik offen:** eigener Store (`hgc-currencies`) vs. Feld im Charakter-Profil, Schema/Backup/Sync, Verdienst-Raten, Cap/Inflation, Undo bei Löschungen.
- **Shop/Unlock offen:** Wo wird ausgegeben (Profil-Menü, neuer „Markt“-Dialog)? Welche Inhalte sind überhaupt gesperrt? Entscheidung nötig: nur kosmetisch oder auch funktional (Pay-to-Win vermeiden).
- **Erster Schritt:** Katalog der freischaltbaren Inhalte + Verdienst-Raten festlegen, dann Store + Anzeige, zuletzt Shop-UI.

## Offen – Skilltree Sortierung & Hervorhebung (Roadmap, 01.12.2026)

- **Phase 1 – Verbindungen lösen:** Im Auswahl-Modus ein Menü „Verbindungen“ mit *Eingehend lösen*, *Ausgehend lösen*, *Beide lösen* und *Nur innerhalb der Auswahl lösen*; Anzahl je Aktion, Toast mit **Undo**. Löschen über `edgeOverrides` (Seed-Kanten kommen nicht zurück), Karten/Frames als Endpunkte ausgenommen.
- **Phase 2 – Hervorhebung 2.0:** Fokus-Stufen klar sichtbar: F1 100 %, F2 ~70 %, F3 ~40 %, Rest ~10 % Deckkraft; Glow wächst pro Stufe (ca. 12/20/32 px), Farbe je Stufe, Hover hebt kurz auf. Zusätzlich „Main-Stream dieses Nodes hervorheben“ (Kette in beide Richtungen) mit Escape/Hintergrundklick zum Beenden. **Schritt A umgesetzt (01.12.2026):** Select „Fokus-Hervorhebung“ (`focusMode`: Aus = Default, Fokus-Stufen, Fokus + Default); Staffel nur bei aktiver Option (`skill-tree--focus-tiers`, `skill-node--focus-1..4`), „Fokus + Default“ multipliziert mit der State-Dämpfung. Offen: Schritt B (Main-Stream-Kette), Test der 10-%-Reststufe.
- **Phase 3 – Eigene Main-Streams:** Mehrere benannte Stränge pro Tree (nicht nur die Q-Kette): Auswahl im Edit-Modus als Stream markieren, Name/Farbe, Markierung persistiert; Layout zieht Stränge bevorzugt in eine Linie, Hervorhebung kann einen ganzen Strang zeigen. Offen: Überlappung erlaubt, pro Tree oder pro Sub-Tree.
- **Phase 4 – Sortier-/Layout-Werkzeuge:** Dialog „Sortieren“ nach Fokus/Rarity/Name/Verbindungsgrad, „Main-Stream zuerst“, horizontal/vertikal, „Aufräumen“ (Dagre) mit Undo; wahlweise nur Auswahl oder ganzer Tree. Offen: Auto-Layout vs. manuelle Positionen, Undo-Tiefe.
- **Phase 5 – Info-Nodes & Skill-Nodes trennen:** Info-Nodes (Header, Text, Inhalt, Link, Klasse) als eigene Kategorie ausbauen: eigene Listen-/Sortier-/Layoutregeln, klare visuelle Abgrenzung und eigene Aktionen; Details besprechen wir vor der Umsetzung.
- **Phase 6 – Verlauf/Undo mit ≥30 Schritten:** Tree-History-Stack mit mindestens 30 rückwärtskompatiblen Schritten (Node-/Kanten-Änderungen, Kanten-`edgeOverrides` aus Phase 1, Layout/Positionen); ältere Stände müssen weiter lesbar bleiben.
- **Phase 7 – Titel einklappen:** Den Titel eines Skill-Nodes optional zu einer **Ecke der Node** einklappen (kleiner Titel-Badge in der Ecke, Rest der Node ruhig); Zustand pro Node persistiert, im View- und Edit-Modus sichtbar. Details (welche Ecke, Kürzel/Tooltip, Verhalten bei Cover-Bild) vor der Umsetzung festlegen.
- **Reihenfolge:** 1 → 2 → 3 → 4 → 5 → 6 → 7; jeder Schritt allein nutzbar, alles additiv (keine Storage-Key-Umbenennung). Phase 1 ist umgesetzt (01.12.2026), Test offen; als Nächstes Phase 2.

## Offen – Skilltree Lern-Tour (06.12.2026)

- **V1 umgesetzt:** Play-Button in der linken Toolbar startet eine geführte Tour durch den offenen Tree. Modi: *Empfohlen* (available/active, schwächste Mastery zuerst; Fallback alle nicht gemeisterten), *Rundgang* (alle sichtbaren Skills von oben nach unten), *Schwächste zuerst* (Mastery aufsteigend), *Fokus* (nur `focusTier > 0`), *Shuffle* (zufällige Skills zum Reflektieren) und *Hierarchie* (alle Wurzeln/Strings von links nach rechts, je Strang Layer für Layer abwärts; Ebenen mit mehreren Unter-Trees in X-Reihenfolge). Jeder Schritt klappt Vorfahren/Fold-Tags auf, selektiert den Skill (Detail-Panel) und zentriert den Canvas (`setCenter`, Zoom 1,05–2). Schwebende Schrittleiste: Prev/Next, Auto (7 s), Beenden. Bei ausgewähltem Ober-Node (mind. ein verbundener Skill darunter) bietet das Menü „Ab <Titel>“ den Hierarchie-Lauf nur für diesen Teilbaum. Klick auf einen anderen Skill oder die Canvas-Fläche stoppt die Tour; Klick auf den aktuellen Tour-Skill nicht.
- **Phase 2 – Bestätigen statt Timer (vorgemerkt, 06.12.2026):** Statt Auto-Timer schickt eine **User-Bestätigung** weiter; Vor/Zurück wie in Questline-Dialogen aufbauen und die bestehende Questline-Komponente (`QuestlineResponseButton`, Antwort-/Weiter-Layout) dafür wiederverwenden. Beim letzten Skill den Lauf abschließen. Offen: als sichtbare **aktive Questline** im Verlauf einbauen oder als **versteckte interne Funktion** führen (nicht in der Questline-Liste); Entscheidung vor Umsetzung.
- **Offen:** Kadenz einstellbar (z. B. 5/10/15 s) und als User-Setting merken; letzte Modus-Wahl persistieren; Tastatur (Leertaste = weiter); Mobile-Offset, damit das Bottom-Sheet das zentrierte Ziel nicht verdeckt; Tour über eingeklappte Zweige (aktuell nur sichtbare Skills, da verborgene Positionen veraltet sind); „gelernt“-Markierung/Fortschritt pro Sitzung; optional Auto-Start und Loop; i18n der Menü-/Bar-Texte; Tour pausiert bei offenem Video/Dialog. Shuffle: zuletzt gezeigte Skills in der Sitzung meiden (Bag statt reinem Zufall). Hierarchie: DAG-Merges (mehrere Eltern) und mehrere Wurzeln je Ebene bewerten – aktuell wird jeder bereits besuchte Node übersprungen; Start-Node-Option auch für mittlere Nodes (derzeit nur mit Kind erlaubt) prüfen.

## Offen – Rich-Text Mehrfachauswahl (06.12.2026)

- **V1 umgesetzt:** Doppelklick (mit oder ohne Ctrl/Cmd) merkt sich im `q-editor` weitere Wörter/Textstellen; die Bereiche werden über die CSS Custom Highlight API (`::highlight(hgc-rich-text-multi)`) gezeichnet, ohne DOM/QEditor-Modell anzufassen. Ein einfacher Klick (außer Toolbar) oder Fokusverlust im Editor löst die Zusatzauswahl; Strg+C kopiert alle Bereiche in Dokumentreihenfolge als Klartext (aktive Auswahl inklusive). Mehrere Editoren teilen sich den Highlight-Namen über einen Range-Registry.
- **Offen:** Toolbar-Kommandos (Fett/Kursiv/Farbe) auf alle gemerkten Ranges anwenden (pro Range Selection setzen, Kommando ausführen, aktive Auswahl wiederherstellen); Mobile ohne Tastatur (Long-Press/Zwei-Finger statt Doppelklick); Shift+Klick-Bereiche; Undo-Verhalten nach Mehrfach-Formatierung testen; Doppelklick-Verzögerung (`SINGLE_CLICK_CLEAR_MS`, aktuell 300 ms) an OS-Einstellung koppeln.

## Offen – Skilltree-Liste & Ordnung (07.12.2026)

- **Phase 1 umgesetzt:** `SkillTreeList.vue` kapselt die Baum-Liste aus dem Bibliotheksmenü (Drag-Reihenfolge, Sichtbarkeit, Klassen-Markierung, Umbenennen, Anlegen) plus Alle/Klassen-Filter. Verwendet im Toolbar-Menü (320 px, 16 px Innenabstand, kompakte Zeilen), im Bibliotheksmenü (volle Breite) und über `SkillTreeManager` auch auf der Verwaltungsseite. Das Toolbar-Select ist ersetzt.
- **Phase 2 umgesetzt (07.12.2026):** Sortiermodi Manuell/A–Z/Zuletzt benutzt/Größe, Favoriten/Pins (immer oben) und `skillTreeLastUsed` (in `switchSkillTree`/Verwaltungsseite gepflegt); gespeichert über `skillTreeSort`/`skillTreePins`/`skillTreeLastUsed` in `hgc-skilltree-settings`. Drag setzt auf „Manuell“ zurück; Filter bleibt lokal. Dieselbe Reihenfolge in Toolbar, Bibliothek und Verwaltung.
- **Offen/Verbesserbar:** „Fortschritt“ als eigene Sortierung (benötigt Mastery-Summe aus `savedTrees`), Suche in langen Listen, Pin-Limit/Reihenfolge innerhalb der Pins, Sortierung pro Ansicht (global vs. Bibliothek) und ein Undo nach Drag; mobil Pin-Zeile auf 200 px weiter entlasten.
- [ ] **`C` ◻️ 🟡 · 26.12.2026:** Skilltree-Liste später vom direkten `VueDraggable` in `SkillTreeManager` auf die gemeinsame `SortableList`-Komponente umstellen (Design, Verschachtelung, Pin/Drag vorher prüfen), um Listen-Optik und -Verhalten appweit zu vereinheitlichen. Nur Todo, nicht jetzt umsetzen.

## Offen – Bibliothekssuche (07.12.2026)

- **V1 umgesetzt (07.12.2026):** Lupe links neben den Tabs (28×32 px, flach), `q-menu` mit Checkboxen **Trees / Skills / Inhalte / Versteckt** (dense, mini), Suchfeld und Ergebnisliste darunter. Die vier Toggles werden pro Gerät in `hgc-config.librarySearchSources` gemerkt. Index wird beim Suchen aus aktivem Tree (Live-Nodes), `skillTreeStore` und Katalog gebaut; Suche case-/diakritik-insensitiv. Enter öffnet den ersten Treffer. Treffer zeigen Tree-Kontext + Typ; Tree-Klick lädt den Tree, Skill-/Inhaltstreffer öffnen den Tree, selektieren/zentrieren den Node und öffnen das Detail-Panel. Inhalte und verborgene Trees sind default aus.
- **Offen/Verbesserbar:** Suchwort in Treffern/Detailtext hervorheben, Content-Treffer im Panel zur passenden Sektion scrollen, Gruppierung nach Trees/Skills/Inhalten + Trefferlimit, Debounce/Performance bei sehr großen Trees, Mobile-Breite des Suchmenüs.

## Offen – Skilltree-Datenverlust (07.12.2026)

- **Ursache (07.12.2026):** Die Trees waren im Store (`hgc-skilltrees`) vorhanden, die Liste baute aber nur den Katalog aus Seeds + `customSkillTrees`; fehlende Metadaten (oder `hiddenSkillTrees`) machten sie unsichtbar. Zusätzlich existierte eine gefährliche Cross-Tree-Reparatur, die bei einer einzigen ID-Überschneidung auf Seeds zurücksetzen konnte.
- **Fix (07.12.2026):** `buildSkillTreeCatalog` übernimmt jetzt auch Saved-IDs ohne Metadaten (Titel aus `skillTreeTitles`/ID). Verborgene Trees werden automatisch gezeigt, wenn keine aktiven da sind, sonst per Chevron. Auto-Reset und Speicher-Blockade sind entfernt; Seed-Migrationen ergänzen nur noch Nodes/Edges. Regel steht verbindlich in `AI-README.md` §11.
- **Wiederherstellung:** Lokal überschriebene Stände sind ohne Backup nicht rekonstruierbar. Prüfen: Fullbackup-Import, anderes Gerät/Konto, Supabase `hgc_sync_docs` (falls Auto-Sync den alten Stand noch nicht überschrieben hat). Vor weiteren Aktionen `localStorage.hgc-skilltrees` und `hgc-skilltree-settings` per DevTools kopieren. Offen: optionaler „Vor-Reset-Snapshot“ und ein manueller Seed-Reset-Button mit Bestätigung.

## Status – Community Hub (08.12.2026)

**Phase A/1 – Lesen & Download: ✅ umgesetzt**
- `/community` (Default-Layout), „Community Hub“ + Tab „Trees“, Einstieg über `/skill-tree/manage`.
- Statischer Seed-Beispiel-Tree (`data/community/communitySkillTrees.js`), Login-Dialog, neue Kopie mit neuen IDs, Versionierung `(Community v2 …)`, Payload-Grenze (Fortschritt/Design ja, globale User-Settings nein).
- Einschränkung: Inhalte liegen im Bundle; Login ist Phase-1-UI-Gate, keine Server-Sperre.

**Phase B/2 – Admin & Backend: 🟡 teilweise · vertagt (08.12.2026)**
- ✅ SQL `20261207_admin_access.sql` (admin_users, gemeinsames bcrypt-Passwort, Rate-Limit, `is_admin`, `verify_admin_password`).
- ✅ 5-Klick-Admin-Dialog: Login → `is_admin` → Admin-Passwort → Tools.
- [ ] **`S` · 08.12.2026:** Admin-Unlock testen (richtig/falsch, Nicht-Admin, Rate-Limit).
- [ ] **`S` · 08.12.2026:** Supabase `community_skilltrees` (+ optional Versionshistorie) mit RLS: public read `published`, write nur `is_admin()`.
- [ ] **`S` · 08.12.2026:** Admin-Upload aus eigenem Tree, Metadaten (Titel/Beschreibung/Tags/Cover), Draft/Publish/Unpublish/Delete.
- [ ] **`B` · 08.12.2026:** Update/Versionierung serverseitig, Download-Zähler per RPC, Payload-/Bildlimits.
- [ ] **`B` · 08.12.2026:** Community-Liste aus Supabase laden (statt statisch), Fehler-/Leerzustände, Suche/Tags.

**Phase C/3 – Trust & Discovery: ⬜ nicht begonnen · vertagt (08.12.2026)**
- [ ] **`B` · 08.12.2026:** Bewertungen/Favoriten, Sortierung „neu/beliebt“, Update-Hinweise.
- [ ] **`C` · 08.12.2026:** Reports, Moderation, Creator-Seiten, ggf. Fremd-Uploads mit Review.

## Offen – Local Backup / Snapshots (nach Phase 3, 07.12.2026)

- **Ziel:** Lokale, versionierte Snapshots ergänzen das Datei-Fullbackup. Sie liegen nur im Browser (kein Sync/Cloud), damit ein Fehler, Import, Reset oder eine fehlerhafte Migration sofort rückholbar ist. Kein Ersatz für Fullbackup, sondern schnelle Wiederherstellung.
- **Beispiel-Trigger:** „Save Skilltree“ (bzw. `saveSkillTree()`) legt **sofort** einen Snapshot an; zusätzlich vor destruktiven Aktionen: Tree löschen/resetten, Import, Seed-Migration, „Standard wiederherstellen“. Auto-Save nur gedrosselt (z. B. max. 1 Snapshot je 5 Min. pro Tree) gegen Spam.
- **Inhalt:** Pro Snapshot `{id, treeId, createdAt, reason, contentHash, payload}` mit Tree-Record (nodes/edges/masteryMax/edgeOverrides/collapsed), Per-Tree-Settings (`treeAppearance`, `pointStat`, Titel/Kategorie) und optional Personal Notes. Keine globalen User-Settings.
- **Speicher:** Bevorzugt IndexedDB (`hgc-local-backups`) wegen Größe/Quota; alternativ neuer localStorage-Key mit hartem Größenlimit. Dedupe über `contentHash`, Kompression optional. Nur die letzten N Snapshots je Tree (z. B. 10) plus täglicher Sammel-Snapshot; automatisches Pruning nach Alter/Größe.
- **UI:** In der Skilltree-Verwaltung (und/oder Detail-Menü) eine Snapshot-Liste mit Datum, Grund und Größe; Aktionen „Als Kopie wiederherstellen“ (Default, neue IDs) und „Überschreiben“ (nur mit Bestätigung). Snapshot nie automatisch einspielen.
- **Sicherheit/Regeln:** Aktuellen Stand niemals durch Snapshot-Logik löschen; Restore ist explizit. Personal Notes nur lokal. Größenlimit und Fehler (Quota) sichtbar melden. Snapshots sind gerätespezifisch, nicht im Sync.
- **Offene Entscheidungen:** IndexedDB vs. localStorage; pro Tree vs. kompletter Store; Retention (Anzahl/Tage); Auto-Save-Intervall; ob Snapshots im Fullbackup als Datei exportierbar sind; UI-Ort (Manage-Page vs. Detail-Panel).

## Offen – Admin Access (Phase 2, 07.12.2026)

- **SQL-Grundlage gelegt:** `supabase/migrations/20261207_admin_access.sql` mit `admin_users` (echte Autorisierung), `admin_auth` (ein gemeinsamer bcrypt-Hash, keine RLS-Policies), `admin_auth_attempts` (Rate-Limit) sowie `is_admin()` und `verify_admin_password()` (max. 5 Fehlversuche/15 Min.). Kein Passwort im Client.
- **Bootstrap (manuell im SQL Editor):** Admin-User-UUID in `admin_users` eintragen, gemeinsames Passwort per `crypt(..., gen_salt('bf',12))` in `admin_auth` setzen/rotieren. Kein Klartext im Repo.
- **UI umgesetzt (08.12.2026):** Der 5-Klick-Dialog in `LayoutSettings.vue` prüft jetzt Supabase-Login → `is_admin` → gemeinsames Admin-Passwort (`verify_admin_password`). Admin-Tools (bisher Debugging/Reset) erscheinen erst nach erfolgreichem Unlock; Passwort bleibt nur im Speicher, Dialog-Reset löscht es.
- **Nächster Schritt:** SQL in Supabase ausführen, Admin-User + Passwort-Hash bootstrappen, Login/Unlock testen. Danach Community-RLS-Policies (`is_admin()`) für Upload/Update/Delete.

## Zuletzt erledigt (28.11.2026)

- Musikbibliothek: „Dateiname umbenennen“ im 3-Punkte-Menü (Dialog, POPM optional, `move()`/Kopie+`removeEntry`); Pfad und Name werden live nachgezogen, danach liest `refreshTrackFromFile` die Datei neu (Tags/POPM), Fallback für veraltete Store-Chunks.
- Musikbibliothek: Jeder POPM-Write liest die Datei danach neu (Tags/POPM) und zeigt währenddessen einen Spinner am Eintrag.
- Musikbibliothek: „Tags umbenennen“ als Chip-Dialog; Tags in `hgc-music` plus optional ID3v2-TXXX `HGC-TAGS`, POPM optional mit; Schreiben nur in vorhandenen Tag mit genug Padding.
- Musikbibliothek: Letzte Playlist pro Gerät in `hgc-config.musicLastPlaylistId`; Bibliothek öffnet den Playlists-Tab, `/music` lädt die Queue ohne Autoplay.
- Audio-Player: Loop-Toggle (Default aus, session-only); am Queue-Ende springt `next()` auf 0.
- Musik-Datenmodell: Records mit `audio`/`video` (Schema 5), `/music` audio-first mit YouTube-Fallback, Play-Button an Online-Einträgen.
- Online Library: Baum mit Unsortiert + Playlist-Ordnern, rechte Liste wie Local (Thumbnail/Play/Entfernen), Playlists per X im Baum löschbar.
- Musikbibliothek: Jeder Pfeil-Toggle setzt den Split auf 1/3 : 2/3 zurück (schmal und breit); ein Drag bleibt bis zum nächsten Toggle, `musicFolderWidth`/`musicLibraryWideWidth` (0 = auto).

---

## Zuletzt erledigt (27.11.2026)

- Storyline Keeper: Trigger `storyline-route` + Seed-Questline („Fertig?" → „Weiter" nach /storyline); Storyline merkt den Zielpfad, MainLayout startet ihn 900 ms nach internem Seitenwechsel nur ohne offene Questline. Sektion „Regelmäßige" → „Semi-automatische Questlines".

- Storyline Auto-Scroll (Nutzerwunsch, ersetzt 21.11.): neuer Inhalt scrollt sofort animiert ans Ende (600 ms, rAF, Ziel wächst mit Reveal); Mount bleibt instant.

- Fokus-Tripel-Vorlagen: Inhaltstexte Awareness/Focus/Release als editierbare Defaults (`data/focus/focusTripletTemplates.js`), Zahnrad rechts in der Tab-Zeile, Dialog mit Speichern/Reset; Store `hgc-focus-triplet` im E2EE-Sync + Fullbackup.

- Musikbibliothek: Bewertung Phase 1+2 – 5 Sterne im 3-Punkte-Menü (`rating` in `hgc-music`), Badge; POPM wird beim Abgleich als `fileRating` gelesen (`metaVersion` 2) und per Datei-Picker als 1-Byte-Patch zurückgeschrieben.
- Musikbibliothek: Linke Spalte mit drei Bäumen (Alle Titel / Online Library / Local Library), scope-präfixierte Ordner-IDs, Online-Platzhalter mit Hinweis.
- Musikbibliothek: Breiten-Toggle im Kopf (`mdi-arrow-left-right`), `wrapper-card` zwischen 800 px und `full`, in `hgc-config.musicLibraryWide`.
- Musikbibliothek: Der Trenner zwischen Ordnerbaum und Songliste ist ziehbar (140–420 px, Doppelklick = 210, Pfeiltasten ±16). Breite liegt in `hgc-config.musicFolderWidth` und wird erst beim Loslassen gespeichert.
- Lint grün, Produktions-Build erfolgreich.

---

## Zuletzt erledigt (24.11.2026)

- Offline-Files-Button ist jetzt ein reines Button-Component (`OfflineFilesButton.vue` ohne eigenen Dialog); der Dialog hängt einmal in `LayoutHeader.vue` an `storeUiSurfaces.offlineDialogOpen`. Im Player-Zahnrad („Musikordner“) ersetzt er den alten Ordner-Button; der alte Sync-Button und der Reconnect-Banner sind entfernt, `AudioPlayer` nutzt `useStoreMusicLibrary` direkt.
- Offline-Files-Dialog: je verbundenem Ordner ein „Aktualisieren“-Button (Video → `autoMatchLocalFiles`, Musik → `syncWithFolder`) mit Ladezustand, Vorab-Permission-Check und Notify-Rückmeldung (DE/EN).
- Lint grün, Produktions-Build erfolgreich.

---

## Zuletzt erledigt (23.11.2026)

- `AI-SELF.md` neu geschrieben: 500 Zeilen Standortbestimmung (Architektur-Lesart, 25 Keys, Migrationen, Tools, Doku-Drift, Fehlermuster, Risiken, Debug-Vorgehen, Grenzen). Regel in `AI-README.md` §1 von „max. 500 Wörter/100 Zeilen“ auf „max. 500 Zeilen“ angepasst.
- Doku-Drift Doku/Code: `AI-SYSTEM-MAP.md` §2.3 und §2.2 auf die realen Raten (4/Minute Default, profiländerbar) korrigiert; Header-Modi in `AI-SYSTEM-MAP.md` und im 18.11.-Eintrag hier auf zwei Zustände (`normal`/`scroll`) richtiggestellt.
- Code-Gegenproben: Registry 25 Keys, `CURRENT_SCHEMA_VERSION = 5`, `DEFAULT_POINTS_PER_MINUTE = 4`, `DEFAULT_POINTS_PER_REP = 1`, `videoMinutes()` = `ceil` (Fallback 5, min 1, max 120).
- Import-Case-Check: `scripts/check-import-case.mjs` (+ `npm run check:imports`) prüft `@/`-Importe case-sensitiv gegen Git-Baum/Dateisystem, warnt bei untracked Zielen; eingebunden im Pre-commit-Hook und in `prebuild`/`prebuild:spa` (Cloudflare erbt ihn damit).
- Cloudflare-Build-Blocker behoben: 5 Imports `@/data/rlg/…` → `@/data/RLG/rlgModuleTypes` (Windows-Case-Falle); Sweep danach 0 Mismatches, ESLint grün, PWA-Build lokal erfolgreich.
- Offen: `useEmojiPicker.js` ist untracked — muss ins Paket, sonst bricht der nächste CI-Build (der Check warnt bereits).
- Import-Kosmetik: drei `@//utils/…` (AboutUsPage, KnowledgeHomePage, BananaTime) auf `@/utils/…` korrigiert; Case-Check und ESLint grün.
- Emoji-Picker A (Zwischenschritt): eigene Kategorie-Leiste (8 Kategorien; „Zuletzt verwendet“ nur wenn `vue3-emoji-picker.recent` belegt), Bibliothek rendert nur die aktive Kategorie, Suche schaltet auf alle, Spinner beim Laden, Suchzustand wird beim Öffnen aus dem DOM neu gelesen. Lint + PWA-Build grün.
- Emoji-Picker offen: Browser-Gegenprobe (erster vs. zweiter Öffnen), B/Fensterung erst nach Messung; Suche lädt weiterhin alle Kategorien (bewusst).
- Emoji-Picker-Messung eingebaut: `window.__hgcEmojiPerf` mit `chunk-load`, `first-open`, `category-switch`, `search-all` (+ `console.info` je Messung). Richtung des Nutzers: **nicht Daten kürzen, sondern nur laden/rendern, was man sieht** — B erst, wenn `first-open`/`search-all` das rechtfertigen.

---

## Zuletzt erledigt (22.11.2026)

- Zeitliche Questline-Seeds: „Tagesstart“ (`session-start`), „Quest-Reminder“ (`interval`, 2 Std.) und „Tageszeit-Angebot“ (`time-window`, 17:00–20:00); Seed-Version 5.
- Questline-Trigger `interval`/`time-window` inkl. Editor-Felder und minütlicher Runner-Prüfung (Start/Rückkehr/Tick); `session-start` läuft im selben Tick.
- Task-Questline: dreiteiliger Fluss (Einstieg, Sortieren, 10-Minuten-Fokus) mit 4–5 Antworten pro Block; Content-Version 10 migriert unveränderte/leere Task-Seeds.
- Icon-Bibliothek: eigener Store `hgc-icons` (Favoriten/zuletzt, Sync + Fullbackup), freies MDI-Feld mit Auto-Präfix, Pictogrammers-Link, Live-Glyphenprüfung und Favoriten-Stern pro Vorschlag/Feld.
- Seed-Sprachtexte DE/EN: Questline-Titel und Schnellstart-Labels werden in `hgc-language-texts` ausgeliefert; Questline-Editor nutzt denselben Sprachtext-Button wie die Schnellzugriffe.
- Narrator bleibt nach Seiten-/Modul-Aktionen offen; am Seitenende entsteht ein zusätzlicher Freiraum in Dialoghöhe (kein Viewport-Padding, außer Skilltree/Music), Seed-Content v11 zieht unveränderte Seed-Antworten nach.
- Questline-Branching: Antworten haben `nextBlockId` + „Danach“ im Editor (bleiben/Zielblock/beenden); Wake v13 springt nach „Tagesplan öffnen“, „Morning Flow starten“ und „Frühstück planen“ auf passende Info-Blöcke mit Rückweg zur Storyline; Video-Fullscreen hat Vorrang.
- Social-Schnellzugriff: Intent + Quick-Button „Social“ (Seed v6) startet die Social-Questline mit Profil, Freunden (`/challenges?friends=1`) und Challenges; DE/EN-Label.
- Wake/Sleep: Seed-Antworten öffnen nur das Sleep-Modul, kein automatischer Eintrag (Content v14); v15 sichert das Offenbleiben der vier Aktionsantworten; `track-sleep` bleibt für bewusste Automatisierung.
- Questline-Hierarchie (Fundament): `parentResponseId` + Content v17; Inhaltsliste zeigt Dialoge → Antworten → Unterdialoge, Antworten immer sichtbar und inline editierbar (Titel im Header, Trigger/Ziel in der Zeile), `Weiter` als Geschwisterkante; Runner navigiert geschwisterweise (zurück zusätzlich zum Eltern-Dialog), Löschen kaskadiert Unterdialoge; separate Ablauf-Übersicht entfernt.
- Hierarchie-Drag&Drop: Drag-Handles per Pointer-Events (Maus/Touch/Stift), mitlaufender Ghost, Drop-Linien pro Ebene, Validierung (Typ/Zyklus) vor dem Zustandswechsel, rotes X im Header; ungültige Drops verändern nichts.
- Hierarchie-Aufräumen: Seeds tragen `parentResponseId` nativ (v17 bleibt für Altbestand), ungenutztes `ignoreNestedLists` entfernt, interner Lock-State klarer benannt (`hierarchyUnlocked`).
- Seed-Rework (Content v18): Wake/Task/Workout/Food/Sleep/Social/Tagesstart/Quest-Reminder mit Unterdialogen und Titeln; neuer `stay`-Trigger; unveränderte Seeds werden ersetzt, bearbeitete bleiben erhalten.
- Seed-Titel i18n: Questline-Titel DE/EN; Block-/Antworttitel mit EN-Seeds und Sprachtext-Button im Editor; Schnellstart-Untertitel DE/EN im Button-Editor (Seed-Version 7).
- Rituale: Schnellstart + Questline „Erwachen/Wake“ (Untertitel „Tagesstart/Day start“) und „Schlafen/Sleep“ („Tagessende/Day end“); Sprachtext-Seed v4, Quick-Button-Seed v8, Content v19.
- Schnellstart-Untertitel: Task „Heutiger Fokus“, Food „Mahlzeit eintragen“, Skills „Fähigkeiten“ (EN: Today's focus / Log a meal / Abilities); Sprachtext-Seed v5, Quick-Button-Seed v9.
- Erwachen-Icon: `mdi-weather-sunset` (im Set `mdi-v7` 7.4.47 gibt es kein `weather-sunrise`); Quick-Button-Seed v11 stellt Altwerte um.
- Schnellstart im 2×4-Raster: feste Reihenfolge Erwachen/Task/Workout/Food oben, Schlafen/Skills/Social/Hilfe unten; eigene Buttons dahinter, frei sortierbar; Seed v14; Zahnrad in der Kopfzeile; Inhalt linksbündig.
- Storyline-Verlauf: Narrator-Name bis ~20 Zeichen sichtbar (dann Ellipsis); im Antwortfenster des Users Hinweis „Antwort wählen“ links, Profilname rechts am Profilbild.
- Task-Questline flach: ein Block mit vier Direktaktionen (RLG, 10-Minuten-Fokus/Timer, Main Skilltrees, Kopf leeren/Notiz), keine Unterdialoge und kein eigener Schließen-Button; Content v20, Sprachtext-Seed v6.
- Questline-Rewards: Snapshot beim Laufstart, Chips im Narrator-Footer/Kompaktleiste, zentrierte „Diese Questline“-Summary im Verlauf (XP/Mastery/Skill-XP/Level/Punkte/Quests/Minuten); Eintragstyp `rewards`.
- Nutrition-XP v1: Food-Eintrag = 1 Rep, Rezept-Eintrag = 1 Minute, read-time in `useCharacterStats` (rückwirkend, ratenabhängig).
- Questline-Editor: Chevron links am Einzug klappt Unterpunkte eines Dialogs zu/auf; Inhalte starten beim Öffnen komplett eingeklappt.
- Workout-Questline: Antwort „Zum Skilltree“ → „Workout Skilltrees ansehen“ (v32, Sprachtext v12).
- Tageszeit-Angebot → „Nachmittag Reminder (Demo)“ + Block „Nachmittag“ mit neuem Kurztext; Content v34, Sprachtext v14.
- Freiflug-Bubble v1 (`presentation: 'bubble'`): verschiebbare Narrator-Bubble mit „Verstanden", Editor-Select, Tagesstart nutzt sie; Antwort „Tagesanfang loggen". Phase 2 offen (Safe-Area, Anker-Dialoge).
- Dev-Modus: Reward-Chips zeigen zusätzlich die Rechnung (XP je Quelle count×factor, Mastery je Trainingsart/Kategorie) — im Narrator und in der Storyline-Bubble.
- Storyline-Kopf: User/Dev-Select aus dem Zahnrad-Menü in den Header links vom Zahnrad (max. 10 vw), Menü behält Verlauf/Design/Narrator.
- Fix: Questline-Reward-Nullpunkt wartet auf geladene Stats-Stores (verhinderte +8000-Mastery-Sprünge bei App-Start-Triggern).
- Storyline-Hinweis: X-Button blendet die Box aus und setzt „Hinweis anzeigen" auf false (persistiert).
- Tagesstart: erste Antwort „Storyline öffnen" (`/storyline`), Rest bleibt; Content v31, Sprachtext-Seed v11.
- Nutrition-XP: Portionsstaffel Food (150/250 … Cap 6), Getränke 100 ml (Cap 20, Gruppe N), Rezepte 1 min; read-time.
- Werte-Quests: Schwierigkeit beim Check Pflicht; Demo-Dailies Presets (Morning Routine 20, Jog 80).
- Dailies-XP: `xpMode` (none/difficulty/duration), Buchung nur bei voller Erfüllung pro Tag in `hgc-quest-statistics` (`source:'daily'`, XP-Snapshot), Animation am Klickpunkt, XP-Sektion im Daily-Edit-Dialog; Wochenziel nur Anzeige.
- RLG-Todos ohne Schwierigkeit: Check öffnet Menü mit 5 Stufen + XP-Chips, Auswahl setzt Stufe und hakt danach ab.
- RLG-Quests: XP nach Schwierigkeit (1,25/2,5/5/10/20 Min × Profil-Rate = 5/10/20/40/80 XP, keine = normal), Difficulty-Snapshot in der Statistik, XP-Animation am Klickpunkt (auch erneut).
- XP-Modell: Workouts zählen über Dauer (Minuten×1) und Reps, nicht mehr über Sessions (10 XP); Sessions bleiben nur als Statistik. AI-SYSTEM-MAP/README-Formeln nachgezogen.
- Questline-Rewards: Auslöser-Chips je Trainingsart/Kategorie, Reps/Sessions/Minuten, Food-/Rezept-Zähler; Profil-Hinweise Food=1 Rep, Rezept=1 Minute. Nutrition-XP-Buchung bleibt beim Reward-Umbau des Nutzers.
- Narrator klappt beim Tool-Öffnen automatisch zur Kompaktleiste zu (Seite/Skilltree/RLG-Modul/UI-Menü/Musik/Vorschläge); Zurück-Pfeil auch in der Kompaktleiste.
- Task v30: Altbestand mit Platzhalter-Antworten wird ohne Schutz durch den Seed ersetzt (vier Direktaktionen); Titel/Trigger bleiben.
- Task-Rework v29: Migration prüft nur Blöcke (eigene Antworten blockieren nicht mehr); Restore-Icon pro Seed auf der Questlines-Seite (`resetSeedContent`).
- Zurück-Pfeil verkauft sich verlauf-artig: geöffnete Tool-Flächen (Settings/Layout/Offline/Profil-Tracking/RLG-Modul/Musikbibliothek) werden zuerst wieder geschlossen; Stack in `storeToolSurfaceHistory`.
- Editor: „Seed neu laden“ für Seed-Questlines (Entwurf wird ersetzt, Speichern übernimmt) — nötig, weil v20/v21/v23/v24 bearbeitete Seeds bewusst nicht anfassen.
- Hilfe-Questline: 3 Blöcke (Einstellungen/Design/Offline → Profil-Tracking/System-Map/Algorithmen → Design-Test/Animationen testen (Tools-Test)/Credits), Navigation nur über den Weiter-Pfeil; neuer Trigger `open-ui` + Store `useStoreUiSurfaces`; Content v24–v27, Sprachtext-Seed v9/v10.
- Offen: Animation-Test-Seite, Settings-/Layout-Menüs als Dialoge, Profil-Tracking per Deep-Link, Offline-Hinweis ohne FSA.
- Storyline: kein Auto-Scroll mehr beim Einblenden von Schnellstart-/Block-Inhalten; nur das Öffnen der Seite springt ans Ende.
- Skills-Questline: erste Antwort „3 Main Trees“ → `/skill-tree/focus`; „Verwalten“ entfällt (max. 5), Content v23, Sprachtext-Seed v8.
- Wake: Antwort „Musik starten“ über neuen Trigger `open-music` (Player + Bibliothek oder letzte Warteschlange); Content v22.
- Schnellstart-Buttons: Icon und Titel linksbündig mit kleinem Abstand, auch mobil (kein Stapeln mehr).
- Task-Icon im Schnellstart: `mdi-checkbox-marked-circle-auto-outline` (wie RLG); Quick-Button-Seed v12.
- Food-Questline: ein Block mit drei Direktaktionen (Rezepte/Skilltree „Rezepte“, Ernährung loggen `/nutrition`, Statistik `/statistics?tab=nutrition`); „Erst planen“ und die drei Unterdialoge entfernt; Content v28.
- Narrator einklappbar: Chevron-down ersetzt das X, kompakte ~84px-Leiste mit Bild/Titel/Schritt, Chevron-up zum Öffnen; neue Questlines starten offen. Seiten-Freiraum wird per ResizeObserver neu berechnet und animiert (0,2 s, reduced motion aus).
- Offen: Reward-Feedback im Workout Builder + zentraler XP/Mastery-Ledger; danach Session-Zusammenfassung und Animationen für Nutrition/Quests; v17-Seed-Snapshot nach vollständigem Rollout entfernen.
- Block-Titel: optionales Titelfeld über dem Inhalt; Inhaltsliste und Baum zeigen nur den Titel (leer = erste Textzeile).
- Inline-Inhalt: Chevron klappt nur den Rich-Text auf; Titel-Input, Cover-Icon und „Weiter“-Chip im Zeilen-Header (nur entsperrt); Antworten sind Unterzeilen mit eigenem Inline-Editor, Delete/+Unterdialog nur entsperrt.

---

## Zuletzt erledigt (21.11.2026)

- Language-Rework: UI-Sprache folgt ausschließlich der Browsersprache; `hgc-locale`/App-Override entfernt, Settings-Button zeigt zwei deaktivierte Sprachzeilen + Browser-Hinweis.
- User-eigene Sprachtexte: `useStoreLanguageTexts` (`hgc-language-texts`, Sync + Fullbackup), `useLanguageText` + `languageTextService`, `LanguageTextEditorButton` (zwei Flaggen-Inputs, leer = Default-Placeholder). Priorität User → i18n → Fallback.
- Erster Einsatz im Schnellstart-Button-Editor (`context='quick-button'`, `field='label'`); Titel bleibt Fallback für alle Sprachen.
- Questlines: Bereiche starten eingeklappt, teilen einen gemeinsamen Lock im Expansions-Header (nur aufgeklappt sichtbar) und erlauben Drag zwischen den Listen inklusive leerer Dropzonen; Bereichswechsel setzt Trigger bzw. `manualGroup`.

---

## Zuletzt erledigt (18.11.2026)

- Header-Verhalten als 3-Zustands-Select (`normal`/`scroll`/`auto`), Reveal-Zugänge und Chevron-Position. (Später auf zwei Zustände reduziert — `auto` ist entfallen und fällt auf `normal` zurück.)
- Systemkarte (`/system-map`) inkl. Live-Charakter-XP; `AI-SYSTEM-MAP.md` als Entwickler-Referenz.
- Tools-Test (`/tools-test`) und Reward-Animationen (XP/Mastery/Stufe/Level/Gemeistert + Funken).
- Changelog im Frontend (`/changelog`), Pflicht-Hook, Version 0.8.0.
- Verwandt-Verbindungen ohne anvisierten Endpunkt kaum sichtbar (6 %), bei Hover/Auswahl weiterhin volle Hervorhebung.
- Header-Node-Panel: „Mehrzeilig“ und „Als Teil-Tree anbieten“ als getrennter Optionsblock mit Hints und sauberem Abstand.
- Branch-Isolation-Chevron nur bei Hover/Fokus/Auswahl, auf Touch erst nach Antippen (nicht dauerhaft sichtbar).
- Neuer Skilltree startet mit Header („Neuer Bereich“) + Skill („Erster Skill“), prerequisite vom Header zum Skill.
- Skilltree-Verwaltung als `SkillTreeManager` (Karte/45 vh, Anlegen sichtbar, Umbenennen/Sichtbarkeit/Reihenfolge) + Seite `/skill-tree/manage`; Mobil Toolbar → Seite, Desktop bleibt Menü.
- Neue Trees übernehmen den eingegebenen Titel für Header und ersten Skill.
- Header: „Ansicht & Layout“-Button (Aspect-Ratio-Icon) bündelt Header ausblenden, Vollbild und Seitenwechsel; Chevron + Vollbild-Direktbuttons entfernt.
- Skilltree-Bibliotheksmenü: Chevron oben rechts schaltet auf doppelte Breite (320 → 640 px, mobil begrenzt) und zurück; Inhalt wächst mit (Breite über `--skill-tree-menu-width`, nicht per Scoped-Selektor).
- Skilltree-Liste: Charakterwert + Punkte als Badge rechts in der Zeile (z. B. „Stärke 6“) statt „Kein Charakterwert“-Text; ohne Wert kein Badge.
- Skilltree-Zoom: Minimum von 0,1 auf 0,2 angehoben; Node-Menü (3 Punkte) bleibt beim Rauszoomen mindestens ~18 px groß (Scale-Floor 0,9).
- Skilltree ohne Main-Header: zweite Toolbar rechts (gleiche Karten-Optik, 24 px Rand) mit nur dem „Ansicht & Layout“-Button (Header/Vollbild/Seitenwechsel); mit Header nicht vorhanden, mobil unten rechts.
- Charakterwerte: `endurance` (Ausdauer) zwischen Weisheit und Vitalität ergänzt; „Konstitution“ nur umbenannt in „Vitalität“ (ID bleibt `constitution`). Kürzel sprachabhängig: DE `AUS`/`VIT`, EN `END`/`VIT` (`characterPointShort`).
- Profil-Anzeigefelder: feste 6er-Grenze entfernt, `MAX_CHARACTER_POINT_SLOTS` = Anzahl der Werte (aktuell 7) und wächst automatisch mit neuen Charakterwerten.
- Skilltree-Overlay-Buttons: gemeinsame Zoom-Logik (18–36 px, Basis 20 px bei 100 %, Deckel ab 180 %) für 3-Punkte, Node-Zoom, Auf-/Zuklappen und Kanten-Bubble; Stil in Einstellungen → Design → „Button-Stil“ (`primary` Default / `soft`). Die vier Skill-Node-Buttons nutzen eine gemeinsame Klasse mit Node-Hintergrund + Node-Rahmenfarbe; Tooltips „Von oben einklappen (Baum)“ / „Von unten einklappen (Zweig, N Nodes)“.

---

## Workout Builder & Tracking

- [ ] **`B` 🟩 🟠 · 29.12.2026:** **Manuelle Tracker / Phase C zurückgestellt:** Library-/Skilltree-/Challenge-`trackVideo` mit `at`-Markern + Heilungs-Stack dort, Fokus-Buff für Wissen/XP und automatische Track-Auswahl erst nach der Nutrition-Gamification angehen (Konzept `concepts.md` C-15).
- [ ] **`B` 🟩 🟠 · 29.12.2026:** **Workout-Einträge/Videos mit Skills verknüpfen:** damit verknüpfte Skills automatisch Fortschritt erhalten und der User auch Mastery für Workouts bekommt; aktuell gibt es für Workouts erstmal nur XP.
- [ ] **`B` 🟩 🟠 · 28.12.2026:** **Abbruch automatisch buchen + 10-s-Revision (später):** Bricht User ein Video ab/wechselt, Track automatisch in Statistik buchen, Summary automatisch zeigen und 10 s „Rückgängig“ anbieten (rollt alles zurück: Statistik, XP/Mastery, Achievements, getriggerte Buffs); „Schließen“ beendet nur die Animation. In Phase B erst Ende/Stopp; Abbruch-Automatik später.
- [ ] **`B` 🟩 🟠 · 28.12.2026:** **Workout-Summary nach „Erledigt buchen“ konzipieren:** Summary-Animation mit gesammelten XP/Mastery, Achievements, Buffs usw. am Ende; Live-Track liefert Punkte/Buffs live, Statistik erst bei Commit. Animation existiert noch nicht; Konzept in `concepts.md` C-15.
- [ ] **`B` 🟩 🟢 · 28.12.2026:** **Track-Wahl automatisch nach Video-Kategorie (später, nicht Phase B):** Beim Track-Start Workout/Mastery vs. Wissen/XP anhand der Video-Kategorie vorauswählen; in Phase B bleibt die manuelle Auswahl als Default.
- [ ] **`B` 🟩 🟡 · 28.12.2026:** **Track-Video im Player-Overlay statt am Ende (später):** Tracking direkt am Anfang über die Overlay-Toolbar startbar machen (dort, wo optional die Checkbox ist): „Track“ aktivieren (Icon zeigt aktiven Zustand), Minuten live mitzählen, Nutzer wählt XP/Mastery bzw. Wissen/Workout; danach können Buffs (Feuer/Heilung) live greifen. Erstmal bestehendes Track-Video am Ende behalten; Konzept in `concepts.md` C-15.
- [ ] **`B` 🟩 🟡 · 28.12.2026:** **Sitzen-Timer für Erschöpfung konzipieren:** noch nicht an Workout/Präsenz angebunden; Start/Reset klären (App-Start, Workout-/Bewegungs-Commit, manueller Pausen-Button; Idee Sleep-Präsenzstatistik als Näherung – ungenau).
- [ ] **`B` 🟩 🟡 · 28.12.2026:** **Wochenplan im Workout Builder (Konzept C-16 in `concepts.md`):** Dünne einklappbare Leiste via Expansion-Section in `WorkoutBuilderPage.vue` direkt über `WorkoutTemplates`; 7 Tage Mo–So, pro Tag ein Template wählen oder „Frei“; 2/3/4 geplante Tage werden automatisch als „2-/3-/4-Tage-Woche“ erkannt, nicht geplante Tage einfach aus. Zugeklappt Summary + heute-Status, aufgeklappt Tages-Chips mit Template-Auswahl; „Heute laden“ lädt das heutige Template, „Woche leeren“; heute markieren, gelöschte Templates als „Template fehlt“ behandeln; vorerst wiederkehrendes Wochenmuster, Key `hgc-workout-week-plan` (Version 1, Sync/Backup); keine automatische Buchung/XP; offene Fragen: aktuelle Woche vs. wiederkehrend, Erinnerung/Dailies-Anbindung.
- [ ] **Player-Overlay-Check an Settings koppeln:** Ist „Show checkboxes“ (`showPlaylistCheckboxes`) aus, muss der Check im Video-Overlay als „Track video“ (bzw. ohne Checkbox-Optik) dargestellt werden statt als Checkbox.
- [ ] **Schlanke Design-Version anbieten.** Zwei Varianten: „schlank" und „voll"; pro Variante ein Aufklapp-Bereich mit Detailoptionen. Schaltbar: Video-Typen, Checkbox, Player-Overlay-Checkbox, Video-Beschreibung.
- [ ] **Ersteller je Video anzeigen** (Channel/Interpret/Urheber) — neben dem Titel, überall wo Videos gelistet werden (Library, Builder, Skilltree-Content).
- [ ] `weight` in Statistik/Belohnungen berücksichtigen (Playlist-Item, View- und Edit-UI sind umgesetzt).
- [ ] Eigener Store für `workoutSkillPlaylist` statt in den Skilltree-Settings.
- [ ] Tracking vereinheitlichen (`AI-SYSTEM-MAP.md` §8): **eine Pipeline** `amount (seconds/reps) + domain (workout|knowledge)` → daraus `xp`/`mastery` ableiten (pure, mit Raten + Skill-Status, Snapshot beim Buchen); Events als Wahrheit, Statistik/Skill-Summen als Projektion. Offene Pfade: Library-Track mit Nutzung/Skill, Wissen-XP-Tagescap, `type:'skill'`/`type:'video'` zusammenführen, `apply*Rewards`-Direktaufrufe im Builder ersetzen.
- [ ] Track-Video-Kategorie auch im Player/Builder (bisher nur im Skill-Detail).
- [ ] Skill-Badge im Builder klickbar → Skill öffnen.
- [ ] Player-Toolbar überlappt native YouTube-Controls (Settings/Volume) — Offset oder andere Position.
- [ ] Solo-Export: `showPlaylistCheckboxes` aus `hgc-config` mit exportieren.
- [ ] RLG-Anbindung (read-only), Check-Status je Zeile bei Duplikat-Videos, Count-0-Löschung (Delete-wins), Alt-Einträge ohne Rep-Länge (0 min).

## Video Library

- [ ] Doppelte Seed-ID `4a1e5b91…` auflösen.
- [ ] Seeds nicht bei jedem `loadStore` neu anhängen → Ledger/Tombstone.
- [ ] Seed-`createdAt` deterministisch statt `Date.now()`.
- [ ] `localFilePath`/`localFileMatchType`/`lastUsedAt` als Gerätefelder kennzeichnen.
- [ ] `saveStore()` am Ende von `loadStore()` entfernen (kein Phantom-Sync).
- [ ] Lokale Videos: gleiche Bedienung wie YouTube (eigene Fullscreen-Logik bleibt).
- [ ] Lokale Dateien einzeln und als ganzen Ordner in die Library übernehmen.
- [ ] Fallback ohne File System Access (`webkitdirectory`) für Brave/Safari/Ecosia.
- [ ] Tag-Filter ausbauen; YouTube-Playlist-Import; Thumbnails.
- [ ] Test mit Chrome als Pflichtschritt vor Abschluss.

## Nutrition

- **Konzept Loading:** `concepts.md` C-20 (2 Phasen: 1) Generelles Loading, 2) Suchfeld/Autocomplete).
- [x] **`A` 🟨 🟠 · 30.12.2026:** **Nutrition-Loading Phase 1 – Generelles Loading (C-20):** Umgesetzt 30.12.2026: Diary first (keine `loadCatalog`-Blockade), Index/Manifest getrennt, 32 deterministische Shards + `nutrition-nutrients.json` statt Monolith (Build-Skript, `nutritionShard.js`), `nutritionCatalogService` lazy per ID/Shard mit Dedup, max. 4 parallel, IDB-Cache/Version/Offline-Retry + Legacy-Cache-Aufräumen; Store mit `ensureFoods`/`getLoadedFood`/`getLoadedTotals`/`foodCatalogRevision`, `getTotals`/`getDailyTotals`/Mikros nur mit Shards der Einträge (Fehler statt stille 0); `NutritionPage` mit vorbereiteten `entryRows`, Mikros lazy beim Aufklappen (Cache pro Tag+Signatur), Lade-/Fehlerzustände + Retry pro Zeile/Bereich/Add-Panel, Shard-Vorladen vor Eintrags-Mutationen, Rezept-Dialog gebündelt, Performance-Marks/-Measures; ESLint/Build/Service-Test/Referenz-/Such-Checks grün.
- [x] **`A` 🟨 🟠 · 30.12.2026:** **Nutrition-Loading Phase 2 – Suchfeld/Autocomplete (C-20):** Umgesetzt 30.12.2026: `nutritionSearch.worker.js` + `nutritionSearchClient.js` (einmaliger Index-Transfer, Corpus-Prewarm im Idle, sanitisierte Optionen, Request-ID/Stale-Discard, Timeouts, Main-Thread-Fallback); leere Suche ohne Corpus/`searchAll('')` über `store.searchEmpty` + `searchPinnedFoods` (leichte ID-Map); `onPartial` zeigt lokale Rezepte/Custom-Foods sofort, BLS-Treffer gemerged; `searchLoading` vor Await, Enter wartet auf laufende Suche; Suchfehler-Hinweis + Retry (auch `retryCatalog`), `NutritionFoodPicker` teilt Worker/Partial; ESLint/Build/Client-/Service-/Such-/Referenz-Checks grün. Optionale Build-Such-Tokens bewusst nicht nötig (Worker-Prewarm).
- [ ] **`B` 🟩 🟡 · 21.12.2026:** Kalorien-Tracker-Page: Header-Button verweist auf Skilltree „Rezepte“; Rezepte-Skilltree muss in den globalen Settings einstellbar/gesetzt sein (ohne Einstellung deaktiviert mit Hinweis).
- [ ] **`C` ◻️ 🟠 · 24.12.2026:** Kalorien-Sektion/Auto-Vorschläge (später): Aus BMI + Wochenbudget automatisch die gesündeste und kcal-/makro-beste Option auswerten; Bestand zu Hause (Schrank/Vorräte) berücksichtigen. Konzept/Umsetzung folgt später.

- [ ] **Zuletzt verwendete Menge je Lebensmittel (Idee, 21.11.2026):** Beim Auswählen eines Foods die zuletzt dafür eingetragene Grammzahl als Vorschlag/Chip anbieten („zuletzt 120 g“) und die Menge vorbelegen. Feste Gramm-Presets passen je nach Lebensmittel nicht (Fett 5–30 g, Fleisch 200–500 g, Apfel 50–150 g). Dafür `recent` von reinem Zeitstempel auf `{at, grams}` pro Such-ID erweitern (Migration/Sync prüfen); Rezepte ausgenommen. Nicht mit der Rezept-Schnellwahl verwechseln.
- [ ] **USDA + BLS zusammenführen.** USDA FoodData Central (EN) als zweite Quelle importieren, auf das HGC-Schema abbilden, Duplikate erkennen, Nutzerdaten nie überschreiben. USDA: https://fdc.nal.usda.gov/download-datasets · BLS: https://blsdb.de/
- [ ] Open Food Facts (Markenprodukte, Barcodes) als dritte Quelle.
- [ ] Barcode-Scanner.
- [ ] **Eigene Lebensmittel snapshot-fähig machen:** Bearbeiten soll alte Tagebuch-Einträge nicht rückwirkend verändern; optional Barcode/Import für eigene Foods.
- [ ] UI zum Selbstpflegen eigener Synonyme; fehlende Kräuter/Gewürze im BLS (Oregano, Kurkuma, Muskat, Kümmel, Minze).
- [ ] Profilwahl für DGE-Referenz (aktuell Default Männer 25–51).
- [ ] Optional: Datenpakete/aktualisierbare Kataloge.

## Skilltree

- [ ] **Drei Varianten als Produktidee prüfen** (aus „Erweitertes Skilltree Konzept"): **A Skillgraph** (Was hängt womit zusammen?), **B Progression Tree** (Was lerne ich als Nächstes?), **C Quests & Challenges** (Was tue ich konkret?). Getrennte Sichten/Modi oder ein gemeinsames Modell?
- [ ] **Level-Labels am Skill anzeigen:** „Neu" (XP und Mastery niedrig), „Theoretiker" (viel XP, wenig Mastery), „Praktiker" (wenig XP, viel Mastery), „Sehr erfahren" (beides hoch) — ersetzt bzw. ergänzt die Dreyfus/Gaming-Namen.
- [ ] **Punktwerte diskutieren:** +5 / +10 / +20 für Fortschritt; −5 als bewusste Selbsteinschätzung („habe mich überschätzt") — als Fortschritt behandeln, nicht als Malus.
- [ ] Phase 4b: 5-Stufen-Plan pro Skill (`pointPlan`, Stufe 1–5 → je ein Charakterwert) inkl. Presets; Vorrang vor `pointStat`, dann Tree-Leitwert.
- [ ] Phase 4c: XP-Level als Wissenspunkte, Punkte-Historie/Respec, dynamische Balkenskala im Profil.
- [ ] **Wissens-Kategorien (später, nicht jetzt):** `category` ist heute nur für Workout gefüllt (Yoga, Breathwork …). Für `domain: knowledge` eigene Inhalts-Kategorien vorsehen (z. B. Breathwork, Meditation, NSDR), damit das Feld nicht dauerhaft workout-only ist. `domain` (workout|knowledge) bleibt davon getrennt.
- [ ] Phase 5: XP-/Mastery-Quellen automatisieren, Schwellen/Labels konfigurierbar, alte `masteryDisplayMode`-Logik ablösen.
- [ ] Primärachse am Node; Export/Import der Punkte-Zuordnung.
- [ ] Stufen-Farben/Skins pro Design; Feinschliff 160×148 (lange Titel, Cover, Mobile, zwei Achsen).
- [ ] Per-Skill-Override für Fortschritts-Bausteine (bisher global).
- [ ] Layout v2: Undo/Snapshot vor dem Layout-Lauf, alternative Geschwister-Sortierung (A–Z / Erstellreihenfolge), branch-isoliertes Layout, Header-Bänder (Header als Eltern-Band), Zweit-/Querkanten optional als Bündel zeichnen.
- [ ] **`A` · 13.12.2026 · Canvas-/Layout-Feinschliff:** Auto-Verschieben weiter stabilisieren (Offscreen-Nodes live, Messung/Reflow, Layout-Sperre, Undo) und das Verhalten der Verbindungslinien insgesamt prüfen; Ziel: ruhiger, vorhersehbarer Canvas ohne Nachzieher/Springen.
- [ ] **`A` · 13.12.2026 · Kanten-Routing (Option):** Pro Tree/global wählbar: **(1) „dazwischen“** – Linien laufen zentriert zwischen Nodes, berühren keine Skill-/Info-Nodes und weichen bei Bedarf aus; **(2) „direkt drüber“** – gerade Linie über die Nodes hinweg. Default „dazwischen“, Fallback auf direkt, wenn kein kollisionsfreier Pfad existiert. Offen: Orthogonal vs. Spline, Endpunkt-Docking, Performance bei vielen Kanten.
- [ ] Hervorhebung: Heat-Kalibrierung mit echten Daten, Fokus-Layout (Karten in Reihen), Prerequisite-Mitte v2, Fokus-Queue v2 (Drag, „Heute trainieren"), Fokus-Stufen mit Statistik koppeln, Fallback-Spalte für unverbundene Karten.
- [ ] 3-Panel-View: eingebettete Sub-Trees, Node-Klick als Sprung, Mobile-Layout, Auto-Fit, optionale Zoom-Synchronisation.
- [ ] Freischalt-Animation: mehrere Skills gleichzeitig testen, Abbruch definieren, Dauer/Intensität als Setting, Mobile-Performance.
- [ ] Modularisierung: v2 gespeicherte Scopes (`skillTreeScopes`), v3 Sub-Tree auslagern, v4 Gruppen/Tags, v5 echte Cross-Tree-Kanten; dazu Grenzkanten, opt-in, Scope-Titel, Verwaltung im normalen Skilltree.
- [ ] Design-Test-Reste entfernen: 4 Sample-Nodes (`design-test-*`) und `data/skilltree/designTest.js`; `design-test-arcaneglow` referenziert einen entfernten Stil.
- [ ] Resizable Nodes (Konzept): Presets pro Tree → Resize-Handles mit Snap → Content-Skalierung per Container Queries.
- [ ] **Per-Tree-Design (Phase A, 04.12.2026):** Neue Sektion ganz unten im Toolbar-Settings-q-Menü (unter „Filter/Hervorhebung“, per `q-separator` abgegliedert). Erster Select = **Color Mode/Color System** (Override, Default-Option „Default Color System“), darunter **Default Color System** (Tree-Default). Priorität: oberer Select, wenn nicht „Default“; sonst unterer Tree-Default; darunter globale Settings. Layout-Preset ebenfalls pro Tree, Default bleibt Rarity. Das Farbsystem steuert Fläche **und** Glow zusammen: alte Stile (Default/Modern/Fantasy) nur Rand/Glow, Neon-Designs (Full Body) zusätzlich die Body-Fläche. Speicherung additiv `treeAppearance[treeId]` in `hgc-skilltree-settings`, Export/Import mitnehmen, keine Key-Umbenennung. **Design + Color Design pro Tree umgesetzt 05.12.** (Selects unter Design, Fallback global); Layout-Preset bleibt offen.
- [ ] **Layout-Preset pro Tree (offen, 05.12.2026):** `treeAppearance[treeId].layoutPreset` (Default = global) im Layout-/Design-UI; beim Tree-Wechsel anwenden, Fallback global, Export/Import mitnehmen.
- [ ] **Verbindungslängen & Abstände konfigurierbar (Konzept, 06.12.2026):** Zwei Achsen statt nur Narrow/Wide: **Verbindungslänge** (vertikaler Rangabstand 40–320 px) und **Geschwisterabstand** (horizontal 20–200 px), Presets Kompakt/Standard/Luftig/Weit + Custom; globaler Default, pro Tree über `treeAppearance.layout` überschreibbar. Migration `layoutSpacing: narrow` → 100/60, `wide` → 180/140. Wirkt in Dagre (`ranksep`/`nodesep`), Tidy-Tree und Anker; Kanten-Routing bleibt. UI im Layout-Abschnitt: Slider + Zahlenfeld + Reset; Export/Import. Offen: Werte pro Kantentyp, Maximalwerte, Live-Vorschau.
- [ ] **Phase-3-Review Other-Nodes (06.12.2026):** **P1–P3 umgesetzt:** Radius je Typ, `box-sizing`, Frame ohne Neon-Full-Tint, Klassen-Ring behält Conic-Animation; Dark-Mode-Ränder/Glows, Content-Tint + Video darüber, Vorschau/Reset je Override; Ornamente bei Text/Inhalt kleiner/innen; Export-Hinweis zur User-Default-Grenze; Performancetest (Gradients/Blur) unauffällig, keine JS-Kosten. Offen nur Feinschliff je Node-Typ.
- [ ] **Info-Node-Designs (06.12.2026):** Zweiter Design-Select „Other Nodes“ neben dem Skill-Node-Design für Header, Text, Inhalt, Link, Klasse, Karten/Frames. Presets **Default** (bestehende Styles), **Modern**, **Arcane** (Rand-Ornamente), **Neon Outline**, **Neon Full** (Fläche + Inset/Glow, Inhalte/Video über der Fläche). Tokens `--other-*`, globale Einstellung; Skill-Nodes behalten ihre Designs. **Umgesetzt Phase 1–3:** Store `otherNodeDesign` + `otherNodeColor` (global) und als `treeAppearance`-Override inkl. Reset/Export; Presets Default/Modern/Arcane/Neon Outline/Neon Full/Neon Full (ohne Rand); Farbe Grey (Default) oder Primary steuert Rand/Glow/Inset/Ornamente; Ornamente auch am runden Klassen-Ring.
- [ ] **Node-Style pro Tree (offen, 05.12.2026):** Weitere Style-Optionen über Design/Color Design hinaus (Form, Buttons, Frames) pro Tree überschreibbar; Default global, `treeAppearance` erweitern.
- [ ] **Glow-Color-System (Phase B, 04.12.2026):** Rarity nur Helligkeit, Farbe separat: **(1) Rarity** (Default, wie heute). **(2) Little Light:** Glow golden-weiß, Intensität steigt mit Rarity – Kurve noch festlegen (Vorschlag: `t = rarityIndex/4`, Blur 4→26 px via `t^1.6`, Alpha 0,18→0,8 linear; Common = wenig Licht, Legendary = viel). **(3) Heaven/Hell:** Bewertungsskala statt Rarity – Legendary sehr grün (Himmel), Common rot (Hölle), dazwischen Jungle-Grün → Gelb → Orange. Steuert Fläche + Glow gemeinsam; alte Designs nur Rand/Glow, Neon-Full-Body zusätzlich Body. `glowSystem` pro Tree, CSS-Klassen getrennt von `--skill-node-color-*`. **Umgesetzt 04.12. (Rarity/Little Light/Heaven-Hell als `skill-tree--glow-*`; Little-Light-Kurve 5/9/13/18/26 px, Alpha 0,3→0,85). 05.12.: Heaven/Hell färbt Titel/Status/Badges, Little-Light hält sie warm-weiß; Icon-Glow skaliert mit der Stufe (`--skill-node-icon-glow-blur`). **05.12. Phase B komplett:** Heaven/Hell überschreibt dieselben `--skill-node-color-*`/`--skill-node-glow-*` für Nodes, Kanten, Common-Edge (Light Mode) und Detail-Panel; Little Light bleibt die Ausnahme mit goldenem Glow und Rarity-Farben.**
- [ ] **Designs für alle Node-Typen (offen, 04.12.2026):** Node-Designs gibt es heute fast nur für Skill-Nodes; Header, Text, Inhalt, Link, Klasse und Karten/Sub-Tree-Frames brauchen eigene (oder adaptierte) Design-Presets inkl. Vorschau und Per-Tree-Anwendung.
- [ ] **Connection-/Docking-Design (offen, 04.12.2026):** Neues Feld neben den Kurven-Stilen: Wie viele Verbindungspunkte hat ein Node, wo sitzen sie (Kreis vs. quadratische Kante) und wie docken Linien an? Ziel: gerade Linien zwischen 3 Nodes im Dreieck, Endpunkte/Dots am jeweils nächstgelegenen Node-Punkt statt an festen Ankern. Dazu runde Node-Variante (rund + runde Dots) prüfen; erst Konzept, keine Umsetzung.
- [ ] **3-Phasen-Plan Appearance:** Phase A/B ✅ (Per-Tree-Speicher, Design/Color/Glow, Heaven/Hell inkl. Kanten). **Phase C teilweise (05.12.):** Export/Import von `appearance` und Mini-View ✓. Offen: Vorschau im Menü, Nicht-Skill-Node-Feinschliff, Testfälle hell/dunkel/Cover/Reload, Layout-Preset/Node-Style pro Tree.

## Persistence, Sync & Backup (V0.7)

- [ ] **Persistenz-Ebenen: Reihenfolge von unten nach oben (13.12.2026, verbindlicher Plan):** 1) Cache (`localStorage`/Envelope, vorhanden) → 2) Einzel-Backup pro Store (teilweise vorhanden) → 3) Single-File-Export/Import (neu) → 4) Local Sync ohne Server (neu) → 5) Sync zu lokalem Server (neues Feature) → 6) Sync zum Community-Server (Payload-Fix). Jede Ebene einzeln nutzbar; Storage-Keys bleiben fix.
- [ ] **Single-File-/Einzel-Export (Prio B):** Einzelnen Store, Baum oder Workout als Datei exportieren/importieren (JSON, optional komprimiert), Validierung + ID-Remap beim Import; UI im jeweiligen Tool und in den Settings.
- [ ] **Local Sync ohne Server (Prio A):** Auto-Sync zwischen Browser-Profil und einem lokalen Ordner (FSA/OPFS) als Zwischenschicht vor jedem Server: Manifest + `contentHash`, gedrosselter Auto-Save, Konfliktregel über `updatedAt`/Hash, Wiederherstellung mit Vorschau. Baut auf dem Local-Backup-Service auf.
- [ ] **Sync zu lokalem Server (Prio B, neues Feature):** Eigenes lokales Backend als Sync-Ziel (Java/Spring, SQLite/Postgres, minimal Auth), Manifest + Chunks statt Whole-Store, Ein-Klick-Start (`.exe`/`.bat`). Unabhängig vom Community-Server nutzbar.
- [ ] **Community-Server-Sync: Payloads reparieren (Prio A, dringend):** Kein Whole-Store-Push mehr — nur geänderte Skilltree-Chunks + Manifest (`contentHash`, `revision`, Tombstones), gzip/brotli, Delta statt Vollbild; Autosave entprellen (kein Push pro Tastendruck, ~0.5–1 s + Mindestabstand), Egress/Quota messen. Details in „Skilltree-Sync Step 2"; Alt-Clients blocken.

- [ ] **Local Backup Sync Service (Prio A, 13.12.2026):** Vor dem Server-Fix die Persistenz sichern — Nutzer-Backup leicht machen: lokaler Backup-/Sync-Service ohne Cloud (Export/Import erleichtern, Automatik, Zielordner, Wiederherstellung inkl. Prüfung). Ziel: Datenrettung und Umzug funktionieren, bevor Backend/Server umgebaut werden.
- [ ] **Lokaler Server-Host leicht gemacht (Prio B, 13.12.2026):** Backend/Frontend lokal mit einem Klick startbar machen — `.exe`/`.bat`-Starter, Konfig-Datei, kurze Anleitung; Ziel: Hosten ohne Toolchain-Kenntnisse.
- [ ] Seed-Hygiene: stabile Seed-IDs (Workouts/Skilltrees), Skilltree-Seed-Updates additiv statt Baum-Ersatz, `saveStore()` nach `loadStore()` raus, `hasData` pro Store statt `{trees:{}}`.
- [ ] Sync-Robustheit: ein werfender Store darf den Lauf nicht abbrechen; niemals leere Daten pushen; `updatedAt` je Eintrag + Tombstones.
- [ ] Phasen: Seed-Hygiene · Overlay + Migration (nächste Schema-Version) · Store-Anbindung · Sync-Diagnose/Seed-Verwaltung (Vorschau, Guard, Isolation).
- [ ] Verifikation: frisches Gerät (Seeds erscheinen, keine Duplikate, Löschung bleibt), Queue/Hot-Reload, Account-Guard (Konto A→B), Reload mitten im Merge.
- [ ] Edit-Lock für ungespeicherte In-Memory-Änderungen (Skilltree/RLG).
- [ ] Protokoll-Ausbau (optional): Run-Historie, „nur geänderte", Per-Feld-Diff, „neu seit letztem Öffnen"; Server-History (letzte 10 Versionen) + 3-Punkte-UI.
- [ ] Single-Store-Backup/-Restore zusätzlich zum Vollbackup.
- [ ] **E2EE Stufe 2 (Tresor):** Chat-`deriveChatKey` auf HKDF + Kontext (Dual-Derive-Fenster, Alt-Messages bleiben lesbar); Store-Erweiterung (Schlaf/Aktivitäten) erst nach Nutzer-Freigabe; **Schlüssel-Rotation bei Passwortwechsel** (alter Cloud-Bestand sonst unlesbar); expliziter Unlock-Dialog statt „neu anmelden"; optional Backup-Versiegelung; X3DH/Ratchet nur für Chat erwägen, nie für Stores (bewusst statisch — Geräte müssen Altstände lesen).

## Social, Challenges & Konto

- [ ] SQL-Migrationen anwenden: `20261103_challenges_realtime`, `20261104_challenge_types`, `20261115_challenges_multiplayer`, `20261117_share_links`.
- [ ] Tests: Multiplayer (3 Accounts, Decline, Owner-Finish), Zwei-Geräte (Eintrag A→B ohne Reload), Cross-Device nach Push, Challenge-Typen mit zwei Accounts.
- [ ] Offene Einladung blockiert den Start — Entfernen/Start erzwingen ermöglichen.
- [ ] Invite-Flow (Link/WhatsApp/SMS, Gast via Anonymous Auth); Realtime für Freundes-Updates.
- [ ] Workout-Einzelvideo als Challenge-Quelle; Challenge-Statistik als Social-Layer ohne Doppelzählung; Altbestand-Import komfortabler.
- [ ] **Challenges: Coop-Modi (04.12.2026):** Coop in zwei Varianten — **competitive** (jede:r mit eigener Statistik, Vergleich/Ranking innerhalb der Gruppe) und **non-competitive** (keine Einzelstatistik, nur ein **gemeinsamer Gruppenwert**, der zusammen wächst). Anforderungen: Quelle je Teilnehmer (Workout/Activity/Skill), klare Regel „zählt einzeln vs. zählt gemeinsam“, Anzeige im Challenge-Layer ohne Doppelzählung.
- [ ] **Challenges: Turnier-Modus (04.12.2026):** Mehrere Gruppen → mehrere Brackets, **der/die Schnellere kommt weiter** und steigt Runde für Runde auf, bis ein Finalgewinner oben steht. Offen: Seeding, Zeitfenster pro Runde, Freilos bei ungerader Zahl, Runden-Auswertung aus Statistik, Anzeige des Baums.
- [ ] Versus: Profilfarben statt `positive`/`negative` (`profiles.profile_color` + RPC, kuratierte Palette, Kontrast/Kollisionen); Avatare als Storage-URL + Thumbnail statt Data-URL; Coop-Anonymität prüfen.
- [ ] **Konto-Bereich** als eigene Settings-Sektion: E-Mail, Passwort (altes prüfen), Anzeigename, Freundesliste; Cloud-Sync behält nur Sync-Themen.

## Layouting & App-Design

- [ ] **Sound-Design – Interface:** Leise, kurze UI-Sounds für Dialog Weiter/Zurück, Antwort wählen, Öffnen/Schließen, Erfolg/Fehler und Toggles. Eigene Lautstärke + Mute getrennt nach UI, Narrator und Musik (Default moderat, komplett abschaltbar), nie über laufende Sprach-/Musikwiedergabe legen. Regeln: erst nach erster User-Geste abspielen (Autoplay), kleine Preloads, fehlende Dateien still ignorieren (wie `useQuestlineAudio`).
- [ ] **Sound-Design – Narrator/Questlines:** Bestehende `nextSound`/`backgroundMusic` erweitern um Block-Eintritt, Antwort-Auswahl, Erfolgs-/Abschluss-Sound; pro Questline pflegbar. Der vorhandene RLG-„Moments“-Track ist als **Tutorial-Song** gedacht und soll die First-Time-Questline begleiten.
- [ ] **Sound-Design – Tools:** Kurze Bestätigungen für Kern-Tools (Timer-Ende, Sleep-Eintrag, Quest abgehakt, XP/Mastery optional), jeweils abschaltbar; keine Dauerberieselung.
- [ ] **Sound-Assets & Lizenz:** FOSS-/CC0-Quellen dokumentieren, OGG/MP3-Fallback, Lautheit normalisieren (LUFS), Dateigrößen klein halten, Credits-Seite ergänzen.
- [ ] **First-Time-Tutorial (Narrator-Questline):** Beim ersten Start eine geführte Questline mit dem Tutorial-Song: Homepage → RLG (Quests/Dailies) → Skilltree → Nutrition/Workout → Statistik → zurück zur Homepage. Pro Station 1–2 Dialoge, „Überspringen“ und „Später“, Fortschritt merken, nur einmal automatisch starten; bestehende Nutzer sehen sie ausschließlich manuell.
- [ ] **Tutorial-Feinschliff:** Trigger/Flag (neuer Store vs. `hgc-config`), i18n DE/EN, Verhalten bei fehlenden Tools/Seiten, Mobile-Safe-Areas, Abschluss-Belohnung (optional XP) und „Tutorial erneut ansehen“ in den Settings.

## UI, Layout & Technik

- [ ] **`B` 🟩 🟡 · 28.12.2026:** **QTooltipWrapper für alle Tooltips migrieren:** nach dem Buff-HUD-Test (`BuffWindowTile.vue`) bestehende direkte `q-tooltip`-Stellen schrittweise auf `QTooltipWrapper` umstellen (Konzept `concepts.md` C-14).
- [ ] **Header-Ausblenden ohne Animation / „weniger Ploppen" (Prio C, 07.12.2026):** Im Modus `hidden` (und beim Umschalten auf „Ausblenden") soll der Header **direkt headerless** starten — keine Ein-/Ausklapp-Animation, kein kurzes Aufblitzen beim Laden, Seitenwechsel oder Reload. Weiches, ruhiges Ausblenden statt harter `max-height`-Sprünge; user-freundliches Design, weniger visuelles „Ploppen". Prüfen: `layout-header--instant` beim Moduswechsel und im Initial-Render setzen, `transition` nur bei bewusster Nutzeraktion, `prefers-reduced-motion`, Verhalten in PWA/Fullscreen.
- [ ] **Header-Modus `scroll` prüfen & verbessern (07.12.2026):** Gegen `auto`/`hidden`/`pinned` abgleichen: wann blendet Scrollen aus (nur abwärts?), Reveal per Chevron/Pull mit 8-s-Timeout, Zusammenspiel mit Vollbild-Lock und der temporären Freigabe aus `hidden`, Verhalten auf Canvas-Seiten (Skilltree, Weltfriedenskarte), Touch und Seiten mit eigenem Scroll-Container. Ziel: klare, testbare Regeln statt Sonderfälle.
- [ ] **Pergament als drittes Seiten-Design (04.12.2026):** `WrapperCard appearance="parchment"` (Papier-Optik der WorldPeaceMap) existiert, ist aber nur pro Karte wählbar. Ziel: **globale Design-Version Light · Dark · Parchment** für die ganze Seite, umschaltbar im Haupt-Layout-Menü (Settings oben), inkl. Header, Buttons, Dialoge und Papier-Typografie; `hgc-config` speichert die Wahl gerätebezogen.
- [ ] **Primary-Farbmodi (Dark/Light getrennt):** momentan global nur `colorPrimaryLight`; `colorPrimaryDark` und der Dark-Zweig in `activeColorPrimary` sind deaktiviert. Wieder aktivieren in `storeConfig` (`activeColorPrimary`) und `LayoutSettings` (`activeColorPrimary`/`activePrimaryDefault`/`activePrimaryLabel`, `updateActivePrimary`, `resetActivePrimary`); danach Settings-/Backup-Test. Optional: 2-Modus-Toggle im „Farben“-Header.
- [ ] Mobile: Wrapper volle Breite für maximalen Platz.
- [ ] **RLG Status-Bars (`vitals`):** HP-Datenquelle definieren (aktuell Demo 68/100), Mastery-Obergrenze 100000 bestätigen, optional Modul-Einstellungen (Titel/Balkenfarbe).
- [ ] **WrapperCard-Animation (allgemein, 28.11.2026):** Eine gemeinsame Animationszeit für Karten-Übergänge prüfen — z. B. CSS-Variable `--hgc-card-transition` oder ein Prop in `QPageCardWrapper` (Default aus oder 0.38 s wie die Music-Library). Aktuell animiert nur die Musikbibliothek ihren `max-width` lokal; Ziel: `narrow` ↔ `full` (und ggf. Margin/Appearance) auf allen Seiten gleich, ohne die ~38 bestehenden Einbindungen zu ändern. Risiken: Layout-Sprünge, `prefers-reduced-motion`, Seiten mit eigenem `style-fn`/fester Höhe (SkillTree), mobile Volle Breite.
- [ ] Settings-UX: Sync-Statuskopf + Primäraktion, „Was wird synchronisiert?", Sicherheits-Einstellung bündeln, „Zuletzt gesichert", mobil stapeln.
- [ ] **Language-Rework verifizieren:** deaktivierter Browser-Switch + Hinweis; Sprach-Editor (leer/Placeholder/Override/Reset); Schnellstart-Titel in DE/EN; Persistenz + Sync-Merge auf zwei Geräten.
- [ ] **Sprachtext-Editor ausrollen:** weitere Stellen mit user-eigenen Texten (Blocktexte, Antwort-Labels, Referenz/Tooltip) — Questline-Titel und Schnellzugriffe sind versorgt.
- [ ] **Icon-Bibliothek für weitere Sets öffnen:** `hgc-icons` ist generisch, die Prüfung/UI aktuell MDI-only; später `fa-`, `sym_`/Material und eine Set-Auswahl ergänzen.
- [ ] **MDI-Font-Ladung global prüfen:** `document.fonts.ready`/`document.fonts.check` im Tools-Test; im Icon-Feld reicht der CSS-Glyphen-Check (Tippfehler), ein Font-Ausfall betrifft die ganze App.
- [ ] **`hgc-locale` aufräumen:** verwaisten Key nach der Umstellung migrationsartig löschen (Daten bleiben sonst ungenutzt liegen).
- [ ] Eine Tool-Registry statt drei Listen (`lifestyleTools`, `navigationLinks`, `OurProjectsData`).
- [ ] **Tool-Host (Phase A):** `components/layout/ToolDialog.vue` + `stores/toolHostStore.js` + `composables/useOpenTool.js`; Registry = erweiterte `lifestyleTools` mit optionalem `host`-Feld; erster Testkandidat Workout Builder. Genau ein Dialog, **kein Stapel** (Desktop später als Dock, nicht als Overlay-Stapel).
- [ ] **RLGModuleDialog in den Tool-Host übernehmen:** Store-Auflösung (`findModule`) und `ready`-Gate in den Host ziehen, dann `RLGModuleDialog` ersetzen; bis dahin parallel laufen lassen.
- [ ] **Dialoge vereinheitlichen:** eine gemeinsame Hülle (Kopf/Body/Fuß, Dark-Optik, `toolbar-btn`, i18n statt hartem `close`/`ok`). Kandidaten: `ConfirmDialog`, `ConfirmDeleteDialog`, `InputDialog` (ist nur eine `q-card`), `ButtonInfoDialog`, `ShareDialog`.
- [x] **Header-Leiste i18n (22.11.2026):** `LayoutHeader`, `HeaderRevealMenu`, `ToolSwitcherSelect`, `OfflineFilesButton`, `MusicPlayerButton`, Drawer-Burger und Settings-Button nutzen `header.*`; Marke und „LIFESTYLE TOOLS" bleiben.
- [x] **Settings-Menü i18n:** Profil-Zeile, Quickbar, „Design"-Sektion (Header-Verhalten, Zahlen-Picker, Dark Mode, Erscheinungsbild, Background Stars, Colouring, Header-Verlauf) und „Daten & Sync"-Kopf.
- [x] **Drawer + Datenlisten i18n:** `navigation.title`, Tool-/Seiten-Links, Footer, `headerModes`, `headerGradients`, `counterPopupVersions`, `lifestyleTools`, `navigationLinks` (nur Keys, Übersetzung beim Rendern).
- [x] **Sync-/Konto-Bereich i18n:** Sync-Info-Dialog, Status, Auto-Sync, Protokoll, Backup-Zeile, Fußzeile/Update, Konto-Dialog und Admin-Dialog laufen über `settings.sync.*`/`settings.account.*`/`settings.admin.*`; Log-Texte und Badges übersetzen beim Rendern.
- [ ] **Merge-/Queue-/Import-Dialoge i18n:** Bootstrap-, Backup-Wahl-, Konflikt-, Pending-Merge-, Entscheidungs-Queue- und Import-Dialoge in `LayoutSettings.vue` inkl. `$q.dialog`-/Notify-Texte.
- [x] **`DialogShell.vue` anlegen:** gemeinsamer `q-dialog` + `q-card`-Rahmen (optionaler Titel, Body, Aktionszeile, Dark-Optik) als interne Basis; `ConfirmDialog` und `ConfirmDeleteDialog` zuerst darauf umstellen.
- [x] **`ConfirmDialog` sanieren:** Labels `close`/`ok` sind hartkodiert → i18n; Buttons ohne `toolbar-btn`; im Dark Mode weißer Glow (`box-shadow: white 0 0 15px 5px`). API (`visible` + `onCloseEvent`/`onOkEvent`) beibehalten, damit die 7 Aufrufer unverändert bleiben.
- [ ] **`ConfirmDeleteDialog` auf die Hülle ziehen:** Optik/Aktionen wie `ConfirmDialog`, destruktiver Ton bleibt (`color="negative"`); „Nicht mehr fragen“ als optionales Prop statt immer sichtbar; deutsche Default-Labels → i18n.
- [ ] **`InputDialog` + `InputDialogWithoutKeydown` zusammenführen:** zwei fast identische Dateien (Unterschied: `@keydown.enter` und `q-pr-lg`). Ziel: ein Baustein mit Prop `submit-on-enter`; Rolle klären (`q-card` trotz „Dialog“ im Namen) — Aufrufer PageBuilder, Quests, Dailies, Notes dürfen nicht brechen.
- [ ] **`VideoLibraryDialog`:** `icon="close"` (bar) → `mdi-close`, Titel „Manage Video Library“ → i18n.
- [ ] **Komponenten zusammenführen (Sammelpunkt):** beim Bauen immer prüfen, ob eine bestehende Komponente erweitert werden kann, statt eine ähnliche neu anzulegen; Auffälligkeiten hier notieren.
- [ ] `VideoListItem.vue` für Library/Builder/Skilltree; `createModule(type)` für Modul-Defaults.
- [ ] `SkillTree.vue` splitten (Detail-Panel, Toolbar, Layout, Clipboard); `LayoutSettings.vue` und `StatisticsPage` aufteilen.
- [ ] `VideoPlayer`: DOM-ID per `useId()` statt fix `youtube-player`.
- [ ] Prettier als devDependency (oder `format` entfernen); Vitest für Merge/Migration/Nutrition-Search.
- [ ] Share-ID validieren (`/^[a-z0-9-]+$/`); Cloudflare-SPA-Fallback prüfen.
- [ ] Security: `hgc_sync_docs`/`hgc_sync_push` als Migration nachziehen (RLS, Grants, Realtime); Share-Token von MD5 auf SHA-256; CSP-Testmatrix → Enforcement + HSTS/XFO/Referrer/Permissions-Policy; Rate-Limits, Passwort-Reset, Account-Löschung/Datenexport entscheiden.
- [ ] Totholz entfernen: `pages/sorted_out`, `templates/VueTemplate.vue`, `InventoryModule`, `ChallengesModule`, `skilltree/nutritioning.js`, `acrobatics.js`, ungenutzte WAVs/Bilder, `statisticsApi.js`, `boot/axios.js`.

## Focus-Tripel (`/focus`, `/open-awareness`, `/release`)

- [ ] **Phase 2 – Inhalte:** je Seite die Blöcke Was / Wie / Heute; Focus zusätzlich „Regelmäßig“ (täglich, wöchentlich, monatlich).
- [ ] **Awareness:** Übergang zwischen Bündeln und Loslassen ausformulieren (wahrnehmen ohne Ziel, 3-Minuten-Praxis).
- [ ] **Release:** Loslassen als Handlung (Input stoppen, ausatmen, bewegen, offene Schleifen notieren, Leere zulassen) plus Chill-Werkzeuge.
- [ ] **„Heute“-Logik entscheiden:** statisch lassen oder Intention speichern (neuer Store vs. `hgc-config`).
- [x] **Navigationseinstieg (Header):** Lifestyle-Tools-Menü, kompakte Zeile unter Storyline (Awareness · Focus · Release, `mdi-sync` dazwischen).
- [ ] **Drawer-Einstieg entscheiden:** zusätzlich in die Side-Nav oder nur Header-Menü + URL.
- [ ] **Verknüpfungen:** RLG (Fokusblock), Timer, Music, NSDR – erst nach Inhaltsentscheidung.
- [ ] **i18n-Inhalte:** Texte in DE/EN, sobald die Inhalte stehen.

## WorldPeaceMap

- [ ] Restliche ~23 Nodes aus `worldPeaceMap.js` nach Markdown migrieren (inkl. Kategorien aus den 7 Kommentar-Gruppen).
- [ ] Platzhalter in `minimum-wage.md` / `inheritance-tax.md` mit geprüften Quellen füllen.
- [ ] Zwei Levels (unerforscht/erforscht), Meilenstein-Nodes, mehrere Maps (pro Level generiert).
- [ ] Idee: „Eine Landkarte für den Frieden" als One-Piece-Map (Start Grand Line unten, Weltfrieden oben).

## Musik

- [x] **`B` 🟩 🟡 · 26.12.2026:** **Audio-Player-Tastenkürzel prüfen/fixen:** ←/→ und A/D sollen 5 s in der Timeline springen (aktuell wirkt es eher wie 1 s; `SEEK_STEP` prüfen); mit Ctrl oder Shift + ←/→/A/D pro Tastendruck 10 % der Timeline weit springen; ↑/↓ sowie W/S = Lautstärke hoch/runter. Globalen und lokalen Handler (`handleGlobalMediaKeys` & Karten-Handler in `AudioPlayer.vue`) angleichen, Input-/Menü-Fokus respektieren, Tooltips/Hilfe prüfen. – Umgesetzt 26.12.2026: gemeinsame Keymap/`handleAudioShortcut` für global + Karte, nur sichtbarer Player + `activeMedia === 'audio'` (ausgeblendet = keine Kürzel, bei Audio+Video letzter aktiver Player), A/D/W/S + Strg/Shift-10-%-Sprung (geklemmt) neu, Strg+←/→ und Strg+↑ entfernt, Inputs/Menüs/Dialoge ausgenommen, Tooltips ohne alte Strg-Hinweise.
- [x] **Sichere Tag-Schreib-Logik (umgesetzt 08.12.2026, Prio B):** Zentraler Service `applyTrackFileMetadata()` (POPM → Tags → Rename) bündelt alle Datei-Änderungen; Tag-Rebuild im RAM mit Ziel-Padding **1 KB**, Read-Back-Check, Limit **150 MB**, **max. 30 Tags**. Der Edit-Dialog ersetzt die alten Einzelmenüs (Umbenennen, Tags, Bewertung-in-Datei). Offen: Lock pro Datei gegen parallele Writes, Temp-File-Verfahren für >150 MB, Fehler-Dialog mit Retry.
- [x] **Tag-Diagnose im Dialog (08.12.2026):** `inspectTrackTagSpace()` zeigt freie Bytes im ID3-Tag (inkl. ersetzbarem HGC-Frame) und warnt unter 100 B; Schreiben bleibt unverändert.

- [x] **Online Library Phase 1 (27.11.2026):** `+` am Online-Baum, Dialog mit Video-/Playlist-Feld, YouTube-Erkennung über `utils/youtube.js`, Einträge in `hgc-music.onlineTracks` (Schema 4), Einzelvideos im ersten Ordner „Einzelvideos“, Playlist-Ordner darunter, `youtube-nocookie`-Player.
- [x] **Online Library Phase 2 (27.11.2026):** Playlist-Import mit Bestätigung: `youtubePlaylist.js` holt Titel + alle Videos (Data API v3, paginiert), `onlinePlaylists` + `playlistId` an den Einträgen (Schema 4), Anzeige als aufklappbarer Ordner; API-Key lokal in `hgc-config.youtubeApiKey`, aus Fullbackups entfernt.
- [ ] **Online Library – Rest:** Key-Beschaffung/Umgang dokumentieren (Google-Cloud-Key, Quota), Videos ohne API-Key (CORS/Atom-Feed nicht nutzbar), private/gelöschte Playlist-Videos, Online-Einträge in Suche/Queue/Playlists.
- [x] **Bewertung Phase 1+2 (27.11.2026):** `rating` (HGC, 0–5) und `fileRating` (aus POPM, `metaVersion` 2); 5 Sterne im 3-Punkte-Menü, Ein-Klick-Favorit pro Zeile (0 ↔ 5), Badge in der Zeile. Suche mappt `favorite`/`★`/`n/5` auf die Bewertung. Nur `hgc-music`, Datei bleibt unberührt bis „In Datei schreiben“.
- [x] **Bewertung Phase 2 (27.11.2026):** Schreib-Button im 3-Punkte-Menü (nur MP3, Desktop-Chromium): `showOpenFilePicker` für die Einzeldatei, `resolve()`-Pfadprüfung, `musicRatingWriter` patcht das POPM-Byte per `createWritable({keepExistingData})`; Handle wird verworfen, fehlendes POPM → Hinweis.
- [ ] **Bewertung – Rest:** FLAC/OGG/M4A (kein POPM), ID3v2.2 und mehrere POPM-Frames (aktuell wird der erste gepatcht), Schreib-Test auf Windows mit gesperrter/OneDrive-Datei.
- [ ] **Player-Zustand persistieren:** Volume liegt bereits in `hgc-config.volume` (Watcher in `useMusicPlayer`, Mute = 0), letzte Playlist in `musicLastPlaylistId`. Offen: letzter Track + Wiedergabeposition, separates Mute-Flag.
- [ ] i18n der übrigen Player-Labels (Ansicht-/Rand-Design-Selects, Tooltips/Menüs; Schließen-Menü ist unter `audioPlayer.close` übersetzt); MediaSession-Metadaten + Action-Handler.
- [ ] Android-/Browser-Fallback ohne `showDirectoryPicker()`.
- [ ] Mehrere Musik-Roots (Quellen-Select, `sourceId`, per-Source-Handles); Smart-Playlists (P4/P5).
- [ ] YouTube als Mini-Player (sichtbares Video, kein Audio-Only).
- [ ] Offene Designpunkte: Umbenennen bricht Playlist-Referenzen (Content-Hash), localStorage-Größe bei vielen Metatags, stabile Track-Identität für Sync.
- [ ] **Slide-Transition Bibliothek ↔ Bühne (Konzept 19.11.2026, noch nicht gebaut):** Klick auf den Cover-Button in der Bibliothek → Bibliothek slidet nach rechts raus, Bühne kommt von links; Zurück-Pfeil auf der Bühne → reverse. Aufwand **mittel**: nur Router-View + die zwei Seiten-Layouts, kein Datenmodell, keine Stores.
  - **Ansatz:** `<router-view v-slot>` in `MainLayout.vue` bekommt eine `<transition>` mit dynamischem Namen (z. B. `music-slide-left` / `music-slide-right`). Richtung aus alt/neu ableiten: `meta.musicLayer` (`/music` = 0, `/music-library` = 1) plus Vergleich im `beforeEach`-Guard oder einem kleinen Watcher; ohne History-Bezug reicht der Layer-Vergleich.
  - **Layout:** Wrapper um den Router-View `position: relative`; während der Transition beide Seiten `position: absolute; inset: 0` mit eigener `overflow-y`, sonst springt die Höhe. Dauer 280–320 ms, `cubic-bezier(.4, 0, .2, 1)`.
  - **Risiken:** Scroll-Position je Seite, Android-Hardware-Back (Richtung aus der History statt nur aus dem Layer), `prefers-reduced-motion` (dann hart schalten statt sliden), Seiten mit fixen Höhen (SkillTree) dürfen nicht mit animiert werden → Transition auf die Musik-Routen begrenzen.
  - **Test zuerst:** eigene Demo-Route (oder Abschnitt in `/tools-test`) mit zwei Dummy-Panels und derselben Transition; Timings/Easing dort einstellen, dann die echten Seiten anschließen. Echte Unit-Tests erst, wenn Vitest eingerichtet ist (siehe UI-Abschnitt).

- [ ] **`B` 🟩 🟡 – 17.12.2026:** **Playlists unter „Playlists“ aufführen:** YouTube-Playlist-Importe (Quellen-Marker `hgc-sources.libraryMeta.isPlaylist/playlistId/playlistTitle`) als eigene Einträge im Playlists-Tab zeigen; Detail mit Tracks, Importstatus, Anzahl, Öffnen/Entfernen; kein neuer Storage-Key. Offen: manuelle vs. importierte Playlists mischen, Sync/Backup.
- [x] **`A` 🟨 🟡 – 17.12.2026 (umgesetzt 18.12.2026):** **Gemeinsamer Musik-Eintrag-Dialog:** `+` im Baum und „Eintrag bearbeiten“ in `MusicEntryDialog` zusammengeführt; oben YouTube-Video-URL (Playlist-URL nur im Add-Modus, Edit blendet sie aus), Rest in `q-expansion-item` default eingeklappt; Plus-/Import-Buttons behalten + Speichern unten (gleiches Payload, kein Doppelanlegen); Auto-Jump zur neuen Zeile nach Anlegen/Import. Sicherheit/Migration geprüft: keine Storage-Key-/Schema-Änderung, Online-Rating/Tags additiv in `hgc-sources`.

## Quellen

- [ ] **`B` 🟩 🟡 – 15.12.2026:** Sources local paths: Verknüpfung zu allen Videos/Inhalten in der App.
- [ ] Tags: freie Nutzer-Tags pflegbar (einheitliches Vokabular, Suche/Autocomplete, Nutzungszahl). Die Skill-Chips (`skill:<nodeId>`) sind die erste Tag-UI und werden gesondert dargestellt.
- [ ] Quellen-Anker: optionaler Abschnitt/Sprungmarke (`#…`) je Skill-Quellenblock, damit derselbe Artikel auf verschiedene Abschnitte zeigen kann. Dedupe bleibt ohne Fragment; Anzeige-URL bleibt unverändert.
- [ ] `subLinks` im Editor pflegbar; Drag-Reihenfolge für „Manuell" + Sortier-Persistenz.
- [ ] „Übernehmen" aus den empfohlenen Quellen (Opt-in); Import/Export als JSON.
- [ ] Bias-Kennzeichnung (Perspektive/Rationale) — bewusst zurückgestellt.

## Quests

- [ ] Erledigen-Dialog, Fortschritt `2/5`, Collapse für Unterquests.
- [ ] Progressive Difficulty, Filter/Sortierung (vs. Drag), Dailies-Anbindung.
- [ ] **Questline „nur einmal pro User" (05.12.2026, braucht Sync):** Option pro Questline („einmal pro Nutzer, geräteübergreifend"), nicht „einmal pro Gerät". Umsetzung: serverseitige Markierung `user_id + questline_id` (Tabelle `hgc_questline_runs` mit RLS, `run_at`, `device_id`) plus lokaler Cache für Offline-Start; Konfliktregel „erster Lauf gewinnt", Nachziehen beim Sync. Offline-Grenzfall: lokal einmal erlaubt, Server entscheidet beim nächsten Sync (kein Doppel-Dialog). Vorerst bewusst als TODO, weil Schema + RLS + Migration + Offline-Verhalten zusammenkommen. **Entschieden (06.12.):** Offline lokal einmal erlauben, Server korrigiert beim Sync; **Gast-Modus bleibt „pro Gerät"**. **Zurückgestellt:** vorerst **keine** Backend-/Sync-Logik dafür — Option bleibt reines TODO, UI-Schalter kommt erst mit dem Server-Feld.
- [ ] Questline-Antwort `open-rlg-module`: Timer bewusst nicht als Dialog; weitere Modultypen/Deep-Links prüfen.
- [ ] Quest-Reminder über Browser-Notification/Service Worker prüfen (aktuell nur in-app, solange die App offen ist).

## Sleep-Tracker (RLG, V0.1)

- [x] Ziele (Aufstehen/Schlafen) + Selbsteinschätzung „Ausgeschlafen“ 0–100 % erfasst (06.12.2026).
- [ ] Wertung von Zielen/Qualität (Trefferquote, Ø-Qualität je Zeitraum) und Statistik-Tab.
- [ ] Verlauf/Zusammenfassung auf der Statistik-Seite (eigener Schlaf-Tab).
- [ ] Charakter-XP für Schlaf-Einträge (Entscheidung offen; aktuell bewusst keine XP).
- [ ] Zeitzonen-/Reise-Verhalten prüfen (`at` ist ein fester Zeitstempel, Sessions werden lokal gepaart).
- [ ] **Sleep-Buttons – Quick-Menü (Rest):** weitere Presets festlegen, Feedback nach dem Check (Toast), Wiederholungs-Einträge auf doppelte Zeiten prüfen.
- [ ] **`B` 🟩 🟡 · 23.12.2026:** `astronomy-engine` prüfen: anschauen, ob sich eine Erweiterung/Ersatz für `suncalc` bei den Tagesdaten lohnt (Genauigkeit, Bundle-Größe, Pflege) – erst nach dem ersten `suncalc`-Konzept/Test.
- [ ] `track-sleep` als Muster für weitere Direkt-Tracks (z. B. Nutrition) prüfen; optionales Nachtragen mit Zeitpunkt (`at`) im Trigger.

## Storyline-Verlauf (offen, 28.11.2026)

Ziel: Der Verlauf soll ein vollwertiges, dauerhaftes Chat-Archiv werden – nicht nur ein Demo-Feed mit 200er-Kappung.

- [ ] **Session-Modell festziehen:** `session` (nur aktuelle Sitzung) vs. `persist` (alles) endgültig definieren; Session-ID beim Öffnen, saubere Trenner auch nach Reload/Seitenwechsel; Alt-Einträge ohne Session-ID zuordnen.
- [ ] **Top-Modus fertigstellen:** Begrüßung (oben anpinnen oder unten lassen?), Session-Trenner in gedrehter Reihenfolge, Reveal-Staffelung, Auto-Scroll bei kurzen Listen (kein Platz zum Scrollen) und Scroll-Anchoring prüfen.
- [ ] **Persistenz/Sync:** 200er-Kappung überdenken (Archiv statt Feed?), Merge-Semantik (Last-Write-Wins vs. Eintrag-Merge), Delete-wins-Risiko beim Mount, Konflikt bei gleichzeitigen Geräten.
- [ ] **Löschen/Undo:** „Rückgängig"-Snackbar nach dem Löschen; Buchung (XP/Aktivität) optional mitlöschen; Papierkorb/Soft-Delete?
- [ ] **Suche & Filter:** Volltextsuche im Verlauf, Filter nach Rolle (User/Narrator), Questline, Zeitraum; „ältere laden" statt nur ein/ausblenden.
- [ ] **Gruppierung:** zusammengehörige Questline-Blöcke als Einheit (einklappbar), Tages-Trenner, Duplikate/Alt-Greetings beim Laden bereinigen.
- [ ] **Performance:** bei vielen Einträgen virtualisieren oder seitenweise rendern; Reveal-Animationen nur für neue Einträge, nicht beim Öffnen.
- [ ] **Export/Teilen:** Verlauf als Markdown/JSON exportieren (gerätespezifisch, nicht im Sync) – oder bewusst weglassen?
- [ ] **Fehlerfälle:** fehlgeschlagenes Speichern sichtbar machen (Hinweis + Retry), Sync-Status pro Eintrag.
- [ ] **i18n:** alle Verlaufstexte (Trenner, Tooltips, Löschdialog) über Übersetzungen.
- [ ] **Tests:** Store-Merge, Kappung, Session-Filter und Top-/Bottom-Sortierung als Unit-Tests absichern.

## Storyline (Chat-Intents)

- [ ] **Direkt-Buchungen als Intents (03.12.2026):** Chat soll ohne Umweg über Seiten buchen — Ist-Stand: **walk** (Aktivität, mit Kommentar) ✓, **wake/sleep** (Sleep-Modul) ✓; **offen:** **eat** (`eat 1 Apfel`, Portion/Makros → Nutrition) und **morning** (Tagesstart-Routine als eigener Intent). Beide brauchen Ziel-/Mengen-Logik, Session- und Tagesbuchung, Bestätigung im Verlauf (kein Modul-Sprung).
- [ ] **Verben als Intents:** „schauen", „gucken", „ansehen", „öffnen" brauchen eine Ziel-Logik (welche Seite/Bibliothek?), sonst bleiben sie mehrdeutig.
- [ ] **Tags pflegen (28.11.):** `STORYLINE_TAGS` (`movement`, `tasks`, `release`, `food`, `day`, `social`) erweitern; offen: Tag + Freitext ist bewusst nicht absendbar, weitere Synonyme, Tags zusätzlich im Befehlsmenü listen, Tag „food" um echte Eat-/Nutrient-Befehle (Phase 2) ergänzen.
- [ ] **Audio-Player vs. großer Narrator (28.11.):** überlagern sich aktuell bewusst (nur Peek schiebt den Player um 44 px hoch). Nach dem Review entscheiden: ganz nach oben schieben, Player ausblenden oder Überlagerung behalten; 44-px-Abstand ebenfalls noch nicht final.
- [x] **Fuzzy-Matching (28.11.):** Estimate-Ranking für Vorschläge (exakt → Präfix → Wortanfang → Teilstring → Gegenrichtung → Distanz ≤ 2) in `utils/storyline/storylineEstimate.js`; exakte Treffer behalten Vorrang. Offen: Toleranz für Präfix-Tippfehler und Freitext bleibt bewusst aus.
- [ ] **Bare-Zahl-Regeln vereinheitlichen:** `walk 30` = Minuten ist umgesetzt; bei weiteren Aktivitäten dieselbe Konvention prüfen.
- [ ] **Aktionszeilen:** weitere User-Seiten-Aktionen (Rewards, Level) auf die gespiegelte Zeile umstellen (`open-ui`-Klickziele sind seit 27.11. umgesetzt).
- [ ] **Befehls-Erweiterung abgeschlossen (27.11.):** journal, stats, settings, focus, release, awareness, questline, profile, offline, friends sind echte Intents und öffnen ihr Ziel; Social-Synonyme umgezogen. Neue Ideen wieder hier sammeln.

## Offene Fragen — Bundle (28.11.2026)

Aus dem Storyline-Ausbau gesammelt; bewusst als Fragen geparkt, nicht umgesetzt.

**Befehle & Subbefehle**
- [ ] **Mehrfachtreffer:** Bei `skill:`/`workout:`/`skilltree:` erst der beste Treffer (aktuell) oder eine Auswahl-Liste im q-menu, wenn mehrere ähnlich gut passen?
- [ ] **Aliase:** Weitere Präfixe (`baum:`, `übung:`, `vorlage:`) oder reicht `skilltree:`/`skill:`/`workout:`?
- [ ] **Unbekannter Name:** Nur Narrator-Text (aktuell) oder klickbare Vorschläge („Meintest du …?")?
- [ ] **Ohne Argument:** `skilltree:` allein → Tree-Liste als Menü anzeigen?
- [ ] **Slash-Form:** `/skilltree strength` zusätzlich zum Doppelpunkt unterstützen?
- [ ] **Befehlshistorie:** Pfeil hoch/runter im Eingabefeld (letzte Befehle)?
- [x] **Tippfehler (Ziele):** Fuzzy-Matching (Distanz ≤ 2) für Tree-/Skill-/Template-Namen umgesetzt (28.11.), exakte Treffer bleiben zuerst. Offen: Toleranz auch für das Präfix selbst (`skiltree:`)?
- [ ] **Phase 2 Food:** `food: eat <Item>` — Portion, Makros, Rezept vs. Einzelitem, Buchung inkl. Tagesziel?

**Seiten & Navigation**
- [ ] **`home` vs. `storyline`:** Welche Seite ist nach Login/Start wirklich Default?
- [ ] **`social` vs. `challenges`:** Social bleibt Questline, Challenges eigene Seite — in Hilfe/Menü klarer benennen?
- [ ] **Dev/Recht:** `system-map`, `algorithms`, `tools-test`, `design-test`, `changelog`, `credits`, `impressum`, `datenschutz` dauerhaft ohne Chat-Befehl?

**UI & Settings**
- [ ] **Top-Modus:** Begrüßung im „neueste oben"-Modus unten lassen oder oben anpinnen?
- [ ] **X-Glow:** 4 px/30 % Primary fix, theme- oder hover-abhängig?
- [ ] **Greeting-Wiederherstellung:** Gibt es dieselbe „wieder anzeigen"-Option auch für die Chat-Seite?
- [ ] **Reveal-Animation:** Gestaffeltes Einblenden im Top-Modus prüfen (Reihenfolge/Wartezeit).

**Daten, XP & Sync**
- [ ] **XP-Quelle teilen:** Charakter-Statistik um „Aktivitäten low impact" trennen (Summen korrekt)?
- [ ] **Woche:** Kalenderwoche (aktuell) oder rollende letzte 7 Tage?
- [ ] **Löschen/Undo:** „Rückgängig" nach dem Löschen, Buchungen mitlöschen?
- [ ] **Krypto Stufe 2:** Weitere Stores versiegeln (welche zuerst?), Chat-HKDF-Fix, Schlüsselrotation bei Passwortwechsel?
- [ ] **Konflikte:** `historyOrder`/`welcomeHidden` — Last-Write-Wins im Sync ausreichend?

**Technik**
- [ ] **Resolver-Tests:** Subbefehl-Parsing + Trefferlogik als Unit-Tests absichern?
- [ ] **Performance:** Skilltree-Katalog pro Send neu bauen oder im Store cachen?

## Ideen (unbewertet)

- [ ] **Smartwatch-Integration (User-Idee, 28.12.2026 – sehr weit in der Zukunft / Backlog):** Vitaldaten (Schritte, Puls, Schlaf, Trainings) von Apple Health / Health Connect / WearOS optional und nur lesend einlesen, um Workout-/Schlaf-/Regenerations-Trigger (Feuer, Ausgeruht, Erschöpfung) automatisch zu speisen; Datenschutz, Offline-Fallback und manuelle Eingabe als Default vorher klären. Nicht geplant, nur vorgemerkt.
- [ ] **Minigame-Modus (User-Idee, 27.12.2026):** Kleines 2D-Vogelperspektiven-Spiel als ruhige Pause/Alltagsbrücke: Charakter läuft auf Wegen durch Wiese, Wasser und Vegetation; an Gabelungen wählt man z. B. „Fokus“, „Chill“, „Todos“ oder „Reflexion“. Belohnungen sind kleine Erlebnisse statt Pflichten: Teich mit Wasserfall → Naturgeräusche + Breathwork; Guru-/Meister-NPC gibt kleine Lern-Quests (z. B. 10 Skills lernen, Lern-Tour im Skilltree, Todos reflektieren, eine Todo erledigen). Bestehende Animationen, Lern-Tour, Todos, Breathwork und Skilltree andocken; keine Pflicht-/Bestrafungsmechanik.
- [ ] **Bounce & Slide – Flussfahrt (User-Idee, 31.12.2026):** Konzept in `concepts.md` C-22 ausgearbeitet (nicht umgesetzt): runder Charakter liegt auf dem Rücken und fließt/rutscht rückwärts einen welligen Fluss hinunter; „bounce & slide“ mit weichen Abprallern an runden Ufern/Wellen/Bumpern, wavey-round Optik, minimaler Lenk-/Bounce-Steuerung, Flow-/Highscore-Modus (V1 lokal, keine Rewards); Perspektive, Steuerung, Einstieg und Grafik noch offen.
- [ ] **Login-Härtung prüfen (User-Idee):** Zweiter Faktor per SMS-Code (wie beschrieben) oder „Verify"-Button per E-Mail (Discord-Vorbild); zusätzlich Mensch-/Bot-Prüfung bei sensiblen Eingaben.
- [ ] **Mailing-/Marketing-Bot (User-Idee, Vorbild DistroKid):** automatische Cover-/CD-/Poster-Mockups und Jubiläums-Mails (z. B. Album-Jahrestag) als Engagement-Idee.
- [ ] **Videoinhalte als Werbung für die App (Prio C, 13.12.2026, unbewertet):** Tutorials, Trailer und kurze Erklärvideos als Werbung/Marketing für HGC (Formate, Länge, Platzierung in App/Website/Community, Produktionsaufwand, FOSS-/Community-Verträglichkeit) — Ideen sammeln, keine Umsetzung.
- [ ] Pilates als Sportart ergänzen.
- [ ] Lifetime-Happiness-Calculator als Tool.
- [ ] Capacitor-App (inkl. „Connect Folder" auf Android).
- [ ] Mehr Animationen/Designs für den Skill-Orb.
- [ ] Statistik: Charakter-Tab mit Verlauf/Filter (XP pro Tag), Mastery-Historie, i18n.
