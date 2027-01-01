# HGC — AI-System-Map (Agenten-Referenz)

> **Zweck:** End-to-End-Karte der unsichtbaren Zusammenhänge — wo entstehen Daten,
> welcher Store hält sie, welche Logik rechnet daraus Punkte, und wo wird das
> Ergebnis angezeigt. Ergänzt `AI-README.md` (Architektur/Entscheidungen) und
> `SECURITY.md` (Rechte/Backups/Sync).
>
> **Verhältnis zu den Karten:** `#USER-MAP.md` gehört dem Nutzer (handgeschrieben,
> für Agenten **read-only**). Diese Datei ist die **Agenten-Map**: hier werden
> Flüsse, Feldnamen und Lücken gepflegt. Die Seite `/system-map`
> (`SystemMapPage.vue`) ist die Nutzer-Ansicht der Punkteflüsse.
>
> **Pflege:** Bei Änderungen an Tracking, Rewards, Nutrition, Charakterpunkten,
> Stats-Anzeige oder FSA-Pfaden im selben Schritt nachziehen. Bei Widerspruch gilt
> der Code; danach diese Datei korrigieren.
>
> **Stand:** 07.12.2026 · Diagramme in Mermaid (GitHub rendert; VS Code ggf.
> Erweiterung). Keine Code-Dumps, nur Flüsse und Feldnamen.

## Design-Choices (verbindlich, per Prompt gesetzt)

> **Hier** — nicht in `AGENTS.md` (Agenten-Verhalten) und nicht in `AI-README.md`
> (Antwort-/Prompt-Regeln): Design-Entscheidungen, die der Nutzer per Prompt setzt,
> werden mit Datum · Modul eingetragen und dauerhaft behalten. Sie gelten wie Code —
> kein späterer Umbau darf sie stillschweigend überschreiben; geändert wird nur, was
> erneut ausdrücklich angewiesen ist. **Sicherheits-Choices zusätzlich in `SECURITY.md`.**

- **Titel-Varianten im Skilltree (22.12.2026, SkillTree/Detail-Panel/Nodes):** `data.title` bleibt Main-Title, `data.titleVariants[]` hält Alternativen (max. 10 Titel, je 120 Zeichen, getrimmt, keine case-insensitiven Duplikate; leere Liste stellt den vorherigen Stand wieder her, Main nie leer). Pflege nur im Detail-Edit-Panel von Skill/Header/Class: Mini-Settings-Button (`BtnWrapper square`, 24 px, Default-Radius 8, Icon 50 % Opazität, bei offenem Menü 100 %/Primary) sitzt in der Label-Zeile über dem Titel-Input und öffnet `QMenuWrapper` mit `SortableList` (kompakt, View/Edit-Toggle per `BtnWrapper`, Drag-Reihenfolge, „Main“-Badge am obersten Titel). Top-Item wird atomar `data.title` (Header, Edit-Input, Node, Suche folgen). Klick auf Titel-Overlay cycled (nur >1 Titel, stoppt Selektion/Drag, bei Teleport/Link ohne Pflege); Session-Index nicht persistiert, Reload/Tree-Wechsel/Edit-Eintritt zeigt Main. Description/Note und Sprach-Editor sind nicht Teil dieser Runde.

- **Challenges-Gruppenansichten (15./16.12.2026, ChallengeCard):** Coop-Gruppen (Mengen-Ziel, >2 Personen) haben drei Ansichten — **Gemeinsam**, **Verlauf**, **Vergleich** — gewechselt per Klick/Enter/Leertaste auf der Main- oder Mitspieler-Bar (kein Toggle, nur kurzes Label, Tooltip „Klicken zum Wechseln“). *Gemeinsam* = alle Bars mit demselben Team-Füllstand wie die Main-Bar, User-Werte als „X“; *Verlauf* = zusammenhängende Einträge je Person als Block gebündelt, Phasen sichtbar getrennt; *Vergleich* = jeder Eintrag ein Segment; User-Leisten zeigen nur eigene Phasen/Segmente an kumulierten Positionen. Farben aus fester Palette (`getChallengeColorMap`), Phasen aus `getChallengePhaseBlocks` (`challengeData.js`).
- **Challenge-Kopf (15.12.2026, ChallengeCard, alle Typen):** Haupttitel ist das Ziel mit Einheit („300 · Push-ups“; Dauer `mm:ss` ohne Einheit; ohne Ziel Einheit bzw. Typ-Label); der ursprüngliche `challenge.title` steht klein mit 55 % Opacity darunter. Meta-Zeile: Typ (nicht doppelt), Zeitfenster, Richtung, Deadline, Einträge — Ziel/Einheit nicht erneut.
- **Challenge-Bars inline (15.12.2026, ChallengeCard/ChallengeBar):** Alle Fortschritts-Bars tragen Label/Username links und Wert rechts in der Bar (Vorbild `TodayBarsModule.vue`: 26 px, Track + dezente Füllung); die Haupt-Bar ist groß (64 px, Radius 14 px, Icon-Badge + Gradient). Username-Farbe = Bar-Farbe: eigene Profil-Primärfarbe (`profiles.primary_color`), sonst eindeutige Fallback-Palette (`getChallengeColorMap`). Team-Ziel: Haupt-Bar (klickbar für Ansicht) → Mitspieler-Bars in `q-expansion-item` (Default zu; Klick wechselt ebenfalls die Ansicht) → Status-Hinweis → „Wert eintragen“; Versus/each_target: eine Inline-Bar je Person, Split-Bar entfernt.
- **Default-Klasse `toolbar-btn` (12.12.2026, alle Module):** Jeder `q-btn` — Icon-only, flat/round/dense, Text, Toggle — trägt `class="toolbar-btn"`, immer. Ohne sie setzt die globale Dark-Mode-Regel graue/weiße Borders. Ausnahmen nur bei bewusst gerahmten Aktionen (Outline, Edge-Bubble, eigene Rahmen-CSS). Fehlend = Fehler.
- **Einheitliche Library-Ansicht (15.12.2026, Video/Music/Sources):** Links `LibraryTree` (Sections-Modell: `all` kombiniert Lokal+Online, `local`, `online`; `createLibraryTreeSections`; Tabs über `BtnTabs` in 36 px/14 px, letzte Auswahl pro Section gemerkt), rechts Liste über den gemeinsamen `LibraryPageLayout` (Props `showTree`/`treeWidth`/`resizable`/`stackOnMobile`/`treeBorder`/`gap`/`treeMaxHeight`/`treePadding`, Slots `tree-footer`/`node-action`/`resizer`/Default), Zeilen und Thumbnails über `LibraryItemThumb` + `.library-list`/`.library-list-item`: Thumbnail-Spalte volle Zeilenhöhe, 16:9, max. 2/12 Listenbreite, gleicher Platzhalterrahmen wie Video Library. Video zeigt YouTube-/Frame-Thumbnails, Sources YouTube-Thumbnails, Musik lokale Cover (`MusicLibraryTrackThumb`) bzw. YouTube-Thumbnails; lib-spezifische Aktionen/Filter/Tabs bleiben in den Seiten.
- **Weitere Aktionen in allen Bibliotheken (19.12.2026, Video/Musik/Sources):** Gemeinsames `LibraryMoreActionsMenu.vue` (3-Punkte-Button links neben `LibraryViewMenu`); Video führt „YouTube-Videos ohne lokale Datei“ aus; Video/Musik zeigen zusätzlich „YouTube-Playlist importieren“ (`show-import` → Importdialog) und den Dummy „Mit YouTube-Playlist verknüpfen“; Labels in `youtubePlaylist`.
- **YouTube-Playlist-Import (19.12.2026, Video/Musik):** Unter `Online Library` steht zuerst `Import`; Klick selektiert den Ordner, bei Count 0 warnt `showNotification` (`emptyImportHint`), `+` daneben öffnet `YouTubePlaylistImportDialog.vue`. Playlists liegen als Ordner mit `new`-Badge darunter (Klick entfernt es). `services/sources/youtubePlaylistImport.js` schreibt Marker + Item-Quellen in `hgc-sources`; Wiederverwendung per YouTube-ID, direkt abspielbar, nicht in Kategorien/Playlists-Tab.
- **YouTube-Startzeitpunkt (19.12.2026, Video/Musik/Sources):** `utils/youtube.js` parst `t`/`start` aus YouTube-URLs und baut URLs mit `t=<s>s`. Quellen halten `libraryMeta.startTime`, Video-/Musik-Modelle `startTime`; Dialoge speichern die URL mit Zeit. `VideoPlayer` nutzt den Wert als Fallback (YouTube `startSeconds`, lokales Overlay), sofern kein expliziter Mini-/Rückkehr-Start gesetzt ist; MusicPage, Mini-Player, Sources und File-Link-Aktionen reichen ihn durch.
- **Live-Mode lokal (01.01.2027, AudioPlayer):** `audioPlayerDjLiveMode` (Default aus, oben in DJ-Settings, hervorgehobener Card-Toggle) aktiviert lokalen Audio-Boost: WebAudio-Graph `waveformSource → Dry/Wet-Mix → Analyser → Destination` mit Low-/Mid-/High-Biquads + Surfer-Peak + Limiter; Mapping Surfer-Band (wandernder Peaking-Filter 40 Hz–16 kHz mit 3 dB Grundband + Jump/Hold-Envelope) bzw. `surferEqLevels`, ±9 dB * Clip-Schutz, Wellenform-Sättigung, Output-Gain, Limiter, Rampen, Bypass/Reset ausserhalb Ansicht D/Toggle aus; Regler `audioPlayerDjLiveClipLimit` (Default 50 %), `audioPlayerDjLiveOverdrive` (0 %), `audioPlayerDjLiveOutput` (100 %). YouTube-Capture (C-28, umgesetzt 01.01.2027): `useVideoAudioCapture` routet Capture-Audio bei aktivem `audioPlayerDjLiveMode` in ein Popup-Ausgabefenster (eigener AudioContext, nicht capturet); `getDisplayMedia` mit `suppressLocalAudioPlayback: true` + `preferCurrentTab`, verifiziert per `getSettings()` (`displaySurface === 'browser'`, `suppressLocalAudioPlayback === true`). Bei Erfolg HGC-Tab lokal stumm, Original bleibt Capture-Quelle; `VideoPlayer.setCaptureOutputActive` hält Quelle auf 100 %/unmuted, Lautstärke/Mute über Capture-Master (`linkedVolume`); Capture-Graph nutzt denselben Live-Pfad inkl. Band-Reverb, `setVideoAudioCaptureLive` erhält alle Surfer-/Reverb-Parameter, inaktiv Dry-Pfad. Fallback ohne verifizierten Tab-Capture: strikt visuell + `captureLiveFallback`-Notify, kein Quell-Mute; Popup-Schließen stoppt Capture, Original-Volume wird wiederhergestellt. Fehlende Capture-Unterstützung (`getDisplayMedia` fehlt/Mobil/NotSupportedError) → `captureUnavailable`-Notify. Hörbarer Capture-Boost offen (separates Audio-Ausgabefenster + `suppressLocalAudioPlayback`). Capture-`AudioContext` wird vor `getDisplayMedia` in der User-Geste erzeugt/resumiert, Gesture-Resume + Resume im Sync/Waveform-Start; rAF-Tick fängt Audio-Fehler ab, damit Canvas/Analyser weiterlaufen. `audioPlayerDjLiveMode` Default false; Live-Kette für lokales Audio nur bei aktivem Toggle + DJ-Overlay + Ansicht D, sonst strikt neutral (Dry 1/Wet 0, Bänder 0, Output 1, Overdrive 0). Settings-Menü neu gesectioned: feste 380-px-Menübreite (`width:max-content` der QMenu überschrieben), 8-px-Raster, Expander-Karten und Inhalte explizit 100 % breit, konsistentes Header/Body-Padding, Live-Audio-Regler als eigene einklappbare Expansion.
- **Surfer-Reverb (01.01.2027, AudioPlayer, C-29):** `createLiveAudioGraph()` erweitert um Band-Reverb-Bus (`reverbSendGain → reverbBand [Bandpass ums Surfer-Band, Q aus Jump-Breite; peaking-transparent bei BandOnly aus] → reverbPreDelay → reverbConvolver → reverbDamping [Lowpass] → reverbReturnGain → mixBus`), nur aktiv bei `audioPlayerDjReverbMode && liveMode && Ansicht D`; prozedurale Stereo-IR (`createReverbImpulse`, entprellt 140 ms, gecacht per Room/Decay/Damping). Taste R (`audioPlayerDjKeybindReverb`) toggelt Reverb-Modus nur im Surfer-Overlay; im Modus Space -> Reverb-Delay-Boost (Hold-Delay/Fade/Pull/Bounce-Back), Bounce-Back zieht Hall zurück; Default aus. Settings `audioPlayerDjReverbMode/Mix/Room/Delay/Decay/Damping/BandOnly`, HUD-Status, Templates/Reset.
- **Capture-Keybinds (01.01.2027, AudioPlayer/VideoPlayer/useVideoAudioCapture):** Popup-Fenster klont `keydown`/`keyup` ins HGC-Fenster; `surferControlsActive` markiert `<html data-hgc-surfer-controls="1">` und setzt `activeMedia='audio'`, `VideoPlayer.handleKeyboardShortcuts` bricht bei aktivem Surfer-Guard ab.
- **Full Demo Refresh & Capture-Toggle (01.01.2027, AudioPlayer/VideoMiniPlayer):** `performFullDemoRefresh()` (Watch auf `liveMode` + Refresh-Button im DJ-Overlay mit Tooltip „Full Demo Refresh“) resettet Waveform-/Perspektiv-History, Live-Snapshots, Surfer-State/Terrain/Keys, Hold-/Reverb-Envelopes, leert Canvas und pusht Audio-Parameter neu (Wiedergabe läuft weiter). `audioCaptureEnabled` (Default aus, an `isCapturing` gebunden) in Live-Settings + Capture-Button im Player; `requestVideoCaptureToggle` nutzt den bei `VideoMiniPlayer` registrierten Handler (`restart: true` → stop + frischer `startCapture`, `liveOutput` je Live-Mode; ohne aktives Video Notify).
- **Surfer-Hold-Tuning (01.01.2027, AudioPlayer):** Hold-Boost (Leertaste) mit Delay/Fade/Pull: `audioPlayerDjSurferHoldStrength` 0–300 %, `audioPlayerDjSurferHoldDelay` 0–12 s (Boost hält nach Loslassen), `audioPlayerDjSurferHoldFade` 0,05–12 s, `audioPlayerDjSurferHoldPull` 10–300 % (Rückzug), `audioPlayerDjSurferBounceBack` 0,1–8×; Abklingrate = Bounce × Pull / Fadezeit, Hold-Delay-Restzeit `surferHoldDelayRemaining` (Reset bei Blur/Reset). Jump-Limits: Dauer bis 12 s, Attack bis 1000 ms, Falloff bis 6, Stacks bis 8, Stärke/Breite bis 300 %/50 %; alle Werte in `hgc-config`, Vorlagen, Doppelklick-Reset.
- **Surfer-Layer (01.01.2027, AudioPlayer):** Kleines Ebenen-Icon unten rechts im Surfer-Canvas öffnet ein Popup mit 3 togglebaren Overlay-Kurven über der Front-Canvas-Ebene: Live-Feed-Pegel (cyan), Default-Frequenz (weiß gestrichelt) und Differenz-Peaks (`|live-base|×1,5`, amber). Persistenz `audioPlayerDjSurferLayerLive/Base/Difference/Opacity` (Deckkraft 10–100 % im Popup), Templates/Reset; Slice trägt dafür `baseBands` bzw. `baseLeft/baseRight` vor EQ/Jump.
- **Online-Library-Seed (01.01.2027, Audio/Video/Sources):** `data/sources/seedLibrarySources.js` legt „Gabber Gandalf Jazz“ (YouTube `4lQDepOPeiE`) als music- und video-Quelle an; `storeSources.loadStore()` ergänzt fehlende Seeds nach Migration/Normalisierung idempotent und speichert still, bestehende Titel bleiben unverändert; `storeMusicLibrary` awaitet `sourcesStore.loadStore()`, Video-Store tut dies bereits.
- **Wave-Surfer Spielmodi (01.01.2027, AudioPlayer/Ansicht D):** `hgc-config.audioPlayerDjSurferGameMode` (`surfer`/`eq`/`eq-fixed`, Default `surfer`). Surfer: W/S wählen Speed (0,2–4×, persistent in `audioPlayerDjSurferSpeed`, skaliert Abtastung + Paint-Rate + Fade-Tempo), A/D verschieben die Frequenzmitte (links tiefer, rechts höher, kein Boost), Space: Halten = Dauer-Boost am Surfer-Band (`audioPlayerDjSurferHoldStrength`, Default 35 %, Rückfederung mit `audioPlayerDjSurferBounceBack` 0,2–4×), Drücken = Jump-Puls, Spammen = gestapelte stärkere Peaks (visuell + Live-Audio). Eigener Surfer-Settings-Button (nur Ansicht D) öffnet das verschobene Surfer-Menü separat, jetzt in 5 klappbare Sektionen (Spielmodus, Frequenzband & Boost, Jump-Details, Look & Bewegung, Keybinds) mit 2-Spalten-Grid für kompakte Slider. EQ Player: 3 Surfer links/mittig/rechts, Q/A Low boost/lower, W/S Mid boost/lower, E/D High boost/lower (−1…+1, Terrain-Faktor 0,15–2,5; im EQ-Spiel nach Loslassen Rückfederung auf 0, in `eq-fixed` dauerhaft gesetzt). F/Esc gemeinsam; Keybind-Checkboxen je Modus (`audioPlayerDjKeybind*`), Fokus-Toggle unverändert.
- **Komponenten-Split Audio (01.01.2027, AudioPlayer):** `DjOverlay.vue` kapselt das schwebende Spektren-/Surfer-Overlay (Teleport-Root, Fallthrough-Attrs/Events, Default-Slot; Parent-Ref via `getTimelineTuneElement()`), `WaveSurferV1.vue` ist der Surfer/Saucer am Fokuspunkt (Overlay-Canvas ?ber dem Haupt-Canvas, `render()`/`clear()` imperativ pro Frame f?r Trail/Jump-Ring/Board); Settings-Panel bleibt `.audio-player__spectro-panel`, Animation/State/Game-Logik im `AudioPlayer`, Vollbild ?ber `waveformStageEl`. DJ-Overlay-Canvas f?llt per `flex:1` die Karte (Toolbar darunter fest), Mindesth?he 128 px, Resize clamp im Viewport.
- **DJ-Overlay frei verschiebbar (01.01.2027, AudioPlayer):** Die Kartenfläche außerhalb von Canvas/Buttons/Slidern ist per Pointer-Drag verschiebbar; Offset wird in `audioPlayerDjOverlayOffsetX/Y` gespeichert und im Viewport (8 px Rand) geklemmt; Kanten/Ecken bleiben Resize, Doppelklick dort setzt zurück.
- **Gemeinsamer Bibliotheks-Eintrag-Dialog (21.12.2026, Video/Audio):** `LibraryEntryDialog.vue` (`components/library/`) kapselt `DialogShell` (540 px), Kopf/Close, URL-Zeile mit Mini-Preview/Status, Titelfeld, „Weitere Details“-Expansion (`specific`-Slot) und festen Footer (Abbrechen/Speichern; Slots `url-action`/`url-hint`/`actions-leading`/`actions-hint`/`save-tooltip`). `VideoLibraryContent` und `MusicEntryDialog` liefern nur noch ihre spezifischen Felder (Video: Online-/Lokalpfad, Originaltitel, Beschreibung, Dauer/Typ, Kategorie, Tags; Audio: Dateiname/MP3, Interpret, Quellen, Rating, Datei-Tags/Genres); Audio-Titel sitzt wie Video oben, Musik-Schreib-Haken/Hinweis/Tooltip bleiben im Footer, Validierung/Speichern bleibt je Bibliothek.
- **Video-Dialog B einzige Ansicht (20.12.2026, VideoLibraryContent):** Design A und die A/B-Umschaltung (BtnTabs, `videoDialogView`) sind entfernt; der Anlegen-/Bearbeiten-Dialog ist immer `DialogShell` (540 px) mit YouTube-Zeile/Preview, Name, „Weitere Details“-Expansion, scrollendem Body und festem Footer (Abbrechen; Speichern Secondary-Hintergrund/Primary-Label).
- **Enter bestätigt Eintrags-Dialoge (19.12.2026, Video/Musik/Sources):** `utils/enterSubmit.js` (`shouldSubmitOnEnter`/`submitOnEnter`) lässt Enter in einzeiligen Eingaben der Anlegen-/Bearbeiten-Dialoge speichern (Video, Musik, Sources); Textareas, QSelect/Tags, Checkboxen, Buttons, IME/Modifier/Repeat werden nicht als Submit gewertet.
- **Gemeinsame Library-Filter & Baum-Basis (15.12.2026, Workout/Video/Musik/Sources):** `LibraryTree` + `LibraryPageLayout` bilden die gemeinsame Baum-/Listen-Basis. `LibraryFilterSection` (eine Zeile: Filter-Chevron links/rechts, Suche + Cloud links vor den Inputs, `actions`-Slot; eingeklappt Label + Zusammenfassung) + `LibraryFilterToolbar` (Filter → Sortierung/Richtung/Reset → Suche; Reset/Richtung `grey-7`) in Builder + drei Bibliotheken; Separator oben; Aufklappzustand in `hgc-config`.
- **AudioPlayer Playlist-Button (21.12.2026):** Leere Queue (Start-Hinweis) = Default-Farbe; sobald Einträge in der Wiedergabeliste liegen = Primary.
- **AudioPlayer Prev/Next (21.12.2026):** Prev/Next-Buttons neben Play/Pause sind wie Volume immer Primary und nur gedimmt (50 % per `audio-player__btn-dim`) bzw. bei Hover, Klick und Tastaturfokus voll deckend; kein Secondary mehr.
- **AudioPlayer Bibliotheks-Rückweg (23.12.2026):** `libraryTarget` ergänzt bei Playlist-Queue `playlist=<id>` (Name + Mitgliedschaft des aktuellen Titels) und bei Track-Queue `track=<id>`; der Library-Button/Menükopf öffnet so die aktive Playlist (Detail) bzw. den Herkunftsordner mit Baum-Auswahl statt der Playlist-Übersicht.
- **Playlist-Aktivmarkierung Audio/Video (23.12.2026):** Audio-Playlist-Detailzeilen in `MusicLibraryContent` binden `isCurrent(track)` + `music-library__item--active` (Primary-Tint 14 %, Titel Primary/fett, `.music-library__item-title--active`; ersetzt festes Violett); Video-Playlist-Zeilen in `VideoLibraryContent` überschreiben `.video-item-active-secondary` innerhalb `.video-library__playlist-videos` auf Primary-Tint/Titel/Icon.
- **Playlist-Menü-Reihenfolge + MusicPage-Pflege (23.12.2026):** `storeMusicLibrary.manualPlaylistsRecent` sortiert manuelle Playlists nach `updatedAt` absteigend (Fallback `createdAt`, Tie Name); genutzt in Library-Zeilenmenü und Audio-Player-Queue. Gemeinsame `useMusicPlaylistActions.js` versorgt MusicPage-Zeilenmenü (Playlists + Neue Playlist + „In Bibliothek öffnen“) und AudioPlayer-Queue; Online-Titel zeigen Hinweis.
- **AudioPlayer Queue-Titel → Playlist (23.12.2026):** In der Wiedergabeliste jeder Zeile ein 3-Punkte-Button (`mdi-dots-vertical`, `audio-player__queue-more`) mit verschachteltem `QMenuWrapper` (rechtsbündig): Überschrift „Zu Playlist“, manuelle Playlists (Klick fügt via `addTracksToPlaylist` hinzu + Notify), „Neue Playlist …“ (`$q.dialog`-Prompt + `createPlaylist`); Einträge werden über `musicStore.tracks` per ID/Pfad als lokal erkannt, Online-/Datei-Einträge zeigen nur den Hinweis `audioPlayer.playlistLocalOnly`. Klick stoppt Propagation (kein Titelwechsel); Queue-Menü schließt den Untermenü-Key. **„In Bibliothek öffnen“ (23.12.2026):** eigener Menüpunkt; Playlist-Herkunft → `/music-library?tab=playlists&playlist=<id>`, sonst `/music-library?tab=tracks&track=<id>` (lokal oder online); `MusicLibraryContent.applyLibraryRouteTarget` (einmalige Query, danach `router.replace` ohne `playlist`/`track`) öffnet Playlist-Detail bzw. wählt Tracks-Tab + Ordner/Online-Bereich (`selectMusicTreeForTrack`), scrollt die Zeile mit `scrollMusicTrackRow(..., {force:true})` und leert blockierende Filter; unterdrückt für den Lauf `focusActiveMusicPlayer`.
- **Bibliothekssuche: Wert halten & aktiv anzeigen (23.12.2026, LibraryFilterSection/FileSearchInput):** Popup-Schließen (Toggle/Esc/Outside/Enter) setzt nur `searchOpen=false`; `search` bleibt und filtert weiter, Wiederöffnen zeigt den Wert. Geleert wird nur per Quasar-`clearable`-X (mit `clear-icon="mdi-close"`, da MDI-Set kein `cancel` hat) oder Filter-Reset. Suchbutton: `search.trim()` → `mdi-text-search` + Primary-Tint; offen leer Primary; sonst `search`/grau.
- **Video-Mini-Player X schließt aktiv (21.12.2026, VideoMiniPlayer/useVideoMiniPlayer/VideoPlayer):** `VideoMiniPlayer.handleClose` pausiert das Mini-Video und ruft `dismissMiniPlayer()`: alle registrierten Ursprungs-Player desselben Videos erhalten ihren `close`-Callback (`closeFromMini` setzt `hasPlaybackStarted`, Pending-/Auto-Mini-Merker zurück, pausiert), `pendingReturn`/`handoff` werden geleert, danach `closeMiniPlayer()`. Kein erneutes Öffnen des Minis nach Seitenwechsel; lokaler Auto-Mini-X (`closeAutoMini`) setzt dieselben Merker zurück.
- **AudioPlayer Ansichts-Animation (21.12.2026):** Neues Geräte-Setting `hgc-config.audioPlayerAnimation` (`a`/`b`/`c`, Default `a`, Select im Zahnrad-Menü). A = FLIP-Morph der ganzen Karte (translate/scale, Border-Radius elliptisch vorkompensiert; einheitliche Dauer 280 ms für alle Übergänge und Designs A/B/C, Toolbar bleibt per rAF-Gegen-Scale unskaliert/fest und blendet auf; bei Übergängen zu/von Mini bleibt der Inhalt bis ~58 % versteckt und blendet erst im Zielmaß mit leichtem Blur auf). B = nur die Section-Hülle morphe per FLIP (Overlay `audio-player__morph-shell` mit kopierten Flächen-/Schatten-/Masken-Styles, Karte währenddessen `wrapper--shell-ghost`, Inhalt blendet auf); Toolbar schaltet sofort um, kein Width/Height-Layout pro Frame. C = Kartenfenster-Morph: `wrapper--morph-c` animiert Width/Height/Radius per WAAPI, Section füllt die Karte durchgehend (keine Kanten-Fuge), `.audio-player__toolbar`/`__compact-bar` bleiben unskaliert im Zielmaß zentriert (absolute, Content-Fade), Wrapper clippt weich; Edge-/Color-Design (backdrop-filter, drop-shadow, Maske) bleibt während des Laufs aktiv. Dafür sind die Toolbar-Inhalte in `.audio-player__toolbar` (normal) bzw. `.audio-player__compact-bar` (mini) gewrappt; Section-Insets kommen aus dem Wrapper-Padding.
- **AudioPlayer Volume-Button (21.12.2026):** Volume 0 % = Default-Farbe und voll deckend; Song aktiv (`hasTrack`) und Volume > 0 % = Primary und voll; nur ohne ausgewählten Song (und Volume > 0 %, Popover zu) ist die Volume-Gruppe 50 % gedimmt (`audio-player__volume-group--dim`, ohne Hover-/Fokus-Ausnahme; `volumeMenuOpen` wird bei Player zu/Groß-Ansicht zurückgesetzt). Volume-Slider bei 0 % auf 50 % Deckkraft; kein `audio-player__btn-dim` am Volume-Button (verhindert Doppel-Dimmung mit der Gruppe).
- **AudioPlayer-Volume-Popover (21.12.2026):** In der Klein-/Kompakt-Ansicht öffnet der Volume-Button ein flaches Quer-Popover (Mute 28 px · horizontaler 120-px-Slider · Prozentwert, 28/14 px Innenabstand, 8 px Abstand über dem Button per `offset [0,8]`, kein Überlappungs-`translateY`); Groß-Ansicht auf Desktop behält Direkt-Mute + Inline-Slider (165 px); Mute-Button im Popover zeigt immer das Volume-off-Icon in Primary und ist bei 0 % voll, sonst 50 % gedimmt; bei 0 % ist der Volume-Slider (inline und Popover) auf 50 % Deckkraft gedimmt.
- **Video-Auto-Mini-Kopfzeile (15.12.2026, VideoPlayer):** `localAutoMiniActive` (`autoMiniDocked && !isFullscreen`) zeigt `.video-auto-mini-head` mit Titel, `undockAutoMiniToPlayer` (`revealPlayer`), `enterPlayerFullscreen` und `closeAutoMini` (pausiert, dockt ab und setzt `hasPlaybackStarted`/Pending-Merker zurück, damit kein erneuter Mini-Handoff bei Seitenwechsel passiert); Video/Overlays liegen in `.video-container__stage`, Auto-Mini-Overlay bleibt sichtbar, `cycleDisplayMode` schaltet im Auto-Mini zwischen Vollbild und Mini (Zurück nur über Kopfzeile). `autoMiniDockStyle` liefert die Mini-Breite nur bei `localAutoMiniActive`; im Vollbild bleibt sie weg, damit der Player den ganzen Viewport füllt statt als linker Split-Screen neben der Library zu enden (Fix 30.12.2026). **Fokus/Taste F (19.12.2026):** Beim Andocken wird der Player als aktiver Video-Player gesetzt; ein Fokus im YouTube-iframe wandert auf den Container (`tabindex="-1"`, `outline: none`), und `F` schaltet im `autoMiniDocked`-Zustand auch ohne Fokus/aktives Video-Medium ins Vollbild.
- **Video-Vollbild-Taste F (19.12.2026, VideoPlayer):** `focusPlayer()` fokussiert bei YouTube und im Vollbild den Container (`tabindex="-1"`) statt des iframes; `playbackKey`-Wechsel nutzt denselben Fokus. `handleKeyboardShortcuts` behandelt `F` im Vollbild/Auto-Mini früh, sodass es das Player-Vollbild auch ohne aktives Video-Medium oder bei Fokus außerhalb verlässt.
- **Musikbibliothek Play/Shuffle (15.12.2026, MusicLibraryContent):** Tab-Leiste rendert Play/Shuffle permanent; `activePlayableTracks` prüft je Tab (`playlists`: `playableSelectedPlaylistTracks`, `tracks`: `playableFilteredTracks` aus sichtbarer/gefilterter/sortierter Liste). `playActiveList`/`playActiveListShuffled` starten `playQueue` mit `folderQueueLabel` bzw. Playlistname und Origin `tracks`/`playlists`, dann `focusPlayer`; ohne spielbare Liste `disable` + `grey-7`; Shuffle `shuffledCopy`.
- **Online-Library-Knoten + (15.12.2026, MusicLibraryContent/MediaFileTree):** Der dicke "Online hinzufügen"-Button im Tree-Footer ist entfernt; Online Library bleibt im Baum (Alle/Online) auch bei 0 Einträgen. `MediaFileTree`/`LibraryTree`/`LibraryPageLayout` reichen den Slot `node-action` durch; Musik zeigt am Knoten `online` einen 18-px-Rund-Button (BtnWrapper, `mdi-plus`, Primary-Tint, `click.stop`) für `openOnlineDialog`, ohne die Zeilenhöhe zu ändern.
- **Musikordner-Sync: Single-Flight, Fehlergründe & Metadaten-Batching (21.12.2026, storeMusicLibrary/useMusicFolderActions/MusicLibraryContent/MusicLibraryPage/OfflineFilesDialog):** `syncWithFolder` teilt laufende Scans (gleicher Handle) und verkettet neue Ordner; `syncIssue`-Codes werden über `syncIssueMessage`/`notifySyncIssue` (Dedupe pro Issue-Objekt) als konkrete Warnung angezeigt, auch aus automatischem Watcher/Refresh. `isSyncing` = `isScanning || isPreparingMetadata || isLoadingMetadata` steuert Header-Sync-Spinner, Offline-Refresh-Button und Statuszeile („Ordner wird gelesen…“ / „Metadaten done/total“); `restoreFolder` scannt nur Berechtigung, ausstehende Metadaten laufen über `resumePendingMetadata` statt doppeltem Scan. `getAudioFiles` nutzt 5-min-Timeout und wirft `scan-timeout` (kein stilles leeres Array); Sync bricht alte Metadaten-Läufe per Generation ab, mappt Pending-Tracks auf reaktive Proxys, batcht Metadaten-Updates (24/250 ms, bis zu 4 Worker) und speichert Zwischenstände still max. alle 2,5 s.
- **Lazy-Thumbnails & Listen (15.12.2026, Video/Musik/Sources):** Listen rendern progressiv (`useProgressiveList`: Chunks + Sentinel, sichtbare Zeilen zuerst) und Thumbnails laden Low-Res erst bei Sichtbarkeit (`LibraryItemThumb`, IntersectionObserver). Klick öffnet globale `LibraryImagePreviewDialog` mit dynamischem Full-Size-Nachladen (YouTube max/hq720→sd→hq, Musik Original-/Ordner-Cover, Video 1280×720-Frame). `musicCoverService` cached/geteiltes Ordner-Cover, Queue max. 2, 320×180-Crops, Cancel beim Scrollen; Musik-Sync scannt Namen/Pfade zuerst, Metadaten laufen gedrosselt im Hintergrund.
- **Sources lokal/online (15.12.2026, SourcesPage/hgc-sources):** Quellen haben additiv `storage` (`online`/`local`) und `localPath`; online = URL/Provider youtube|web, lokal = lokaler Dateipfad/Provider local (kein URL-Open). Tree-Sections `Alle`/`Lokal`/`Online` (lokal Kind→Kategorie, online Kind→Anbieter→Kategorie), Filter berücksichtigen `selectedStorage`; Editor mit `BtnTabs` Online/Lokal, lokaler Pfadvalidierung und Kind-Autodetect nach Endung. Verknüpfung lokaler Pfade zu Videos/Inhalten bleibt TODO.
- **Zeilennummer bei Hover (19.12.2026, Musik/Video/Sources, LibraryRowWrapper):** Beim Hover einer Zeile erscheint `index + 1` als 9-px-Badge absolut links mittig über der Thumbnail-Kante (`pointer-events: none`, Fade nur per Opacity, Farbe neutrales Grau `#808080` mit 50 % Opacity, kein Layoutplatz/kein Zeilenshift); gespiegelte Zeilen legen die Nummer an die rechte Außenkante. Andere Zeilen/Designs bleiben unverändert.
- **LibraryPageLayout Main-Scrollbasis (19.12.2026, Video/Musik/Sources):** `.library-layout__main` ist immer Flex-Spalte (`flex: 1 1 auto`, `min-height: 0`), auch ohne `--resizable` (<1024 px/mobil); die `LibraryListWrapper`-Liste füllt die feste Section-Höhe und scrollt intern (`overflow-y: auto`). Scroll-Chaining am Listenende/-anfang reicht der Browser nativ an die Seite weiter. Vorher wuchs die Liste unter 1024 px über den `overflow: hidden`-Main hinaus und war geclippt, während nur die Seite scrollte.
- **Progressives Nachladen hält Scroll-Chaining zurück (19.12.2026, useProgressiveList):** Bei `hasMore` erhält der nächste scrollbare Vorfahre des Sentinels inline `overscroll-behavior-y: contain`; ohne weitere Einträge wird der vorherige Inline-Wert wiederhergestellt und der Rest-Scroll am Listenende reicht wieder an die Seite durch (Hauptlisten + Video-/Musik-Playlist-Detail).
- **Sources-Liste scrollt intern (19.12.2026, SourcesPage):** `sources-page__layout` hat feste Höhe (50vh, min. 280px) wie `video-library__body`; `.library-layout__main` ist Flex-Spalte mit overflow hidden, `.sources-page__list` füllt per flex:1 und scrollt `overflow-y:auto`, Baum max-height 100% mit eigenem Scroll; `q-mt-sm` bleibt als kleiner Abstand über der Liste. Mobil (`max-width:700px`) bleibt der Baum gestapelt (max. 240px) und der Flex-Stack streckt Baum/Liste per `align-items: stretch` auf volle Breite, Resizer unter 1024px ausgeblendet.
- **Music-Queue-Klick (15.12.2026, AudioPlayer/MusicPage/useMusicPlayer):** `isCurrentQueueIndex(index, tracks)` erkennt den laufenden Titel per Objekt/ID/Pfad. Klick auf diesen Eintrag ruft kein `playQueue`/`loadQueueIndex` auf (kein Neustart, kein Play/Pause-Toggle): im AudioPlayer-Menü wird `requestQueueFocus()` gesetzt und auf `/music` navigiert; MusicPage scrollt per `queueFocusRequest`-Watcher und beim Mount den `.music-list__item--active` in `.music-list__body` mit `scrollLibraryRowIntoView`. Andere Queue-Einträge wechseln normal; `toggleOrPlayAt` am aktuellen Titel bleibt Play/Pause.
- **Video-Library-Header-Klappung (15.12.2026, VideoLibraryPage/useVideoPlayerHeaderCollapse):** Scroll-/Resize-Listener (rAF) messen `.q-header`/`.layout-header-toolbar` dynamisch; Hide bei `playerSlot.top <= headerH + 1`, Reveal versteckt bei `playerSlot.top >= max(32px, round(headerH * 0.6))`. `hidden`/`pinned`/Vollbild-Lock bleiben respektiert; 360-ms-Reveal-Guard verhindert Re-Hide während der 0,3-s-Animation; `fullscreenchange`/Moduswechsel bewerten neu; Unmount stellt ihn wieder her.
- **Library-Player-Fokus (15.12.2026, Musik/Video/Sources):** Beim Öffnen/in `props.active` prüft die Bibliothek aktive Player (`useMusicPlayer.currentTrack` + `isPlayerVisible`/`isPlaying`, `useVideoMiniPlayer.isOpen/activeVideo`): Musik löst lokalen Track/Online-Track auf, wählt bei `queueOrigin='playlists'` die enthaltende Playlist, sonst Track-Tab + lokalen/Online-Tree-Ordner; Video nutzt `focusVideoId` (von `VideoLibraryPage`: Mini-Video oder `restoredMiniReturn`) und `jumpToNewVideo` inkl. Filterbereinigung/Tree-Wahl; Sources matcht Mini-Video/Audio-Quelle per ID/YouTube-ID und selektiert `storage|kind`/Provider/Kategorie. Fortschrittliche Listen werden per `useProgressiveList.ensureItem` erweitert, Zeilen per `data-*` + `scrollLibraryRowIntoView` gescrollt. Bereits offene Seite: Watcher auf Filter/Suche/Sortierung/Baum/Tab/Playlist rufen `focus...({entry:false})` und scrollen nur, wenn der Eintrag in der gefilterten Ansicht bleibt. **Auto-Jump (19.12.2026):** `libraryListAutoJump` (Default aus, geteilt) schaltet alle Sprünge ab; aus setzen die Trigger die aktive Liste per `scrollLibraryListToTop` auf 0 (Musik/Video) bzw. erste Zeile (Sources), ohne Filter/Tab/Baum zu ändern.
- **Music-Rating-Geste (15.12.2026, MusicLibraryContent/MusicRatingStar):** Der Zeilen-Stern kapselt Pointer-Gesten: normaler Klick/Tap emittiert `update:rating` 0/5 (bisheriges Toggle); Pointerdown startet 220-ms-Hold-Timer bzw. Links-Drag (ab 6 px) und öffnet ein `QMenuWrapper` (`anchor="center left" self="center right" offset [0,0] persistent no-parent-event`) mit 4 Menü-Sternen (Werte 1–4, Hauptstern = 5). Pointermove berechnet den Stern unter dem Zeiger fürs Preview, Pointerup committet den Wert, Escape/Pointercancel/vertikales Verlassen verwirft; `setPointerCapture` unterdrückt den Folge-Klick. `QMenuWrapper` hat dafür `offset`/`persistent` als Props.
- **Bewertungsfilter (21.12.2026, Audio/Video):** `components/library/LibraryRatingFilterButton.vue` sitzt in der Filter-Toolbar; Werte `0` (aus = alle), `'unrated'` (`rating === 0`), `1–5` (`rating >= X`, Unbewertete fallen raus). Button: Outline wenn aus, gefüllter Stern + Badge (0/1–5) wenn aktiv; Klick bei aus öffnet `QMenuWrapper` (Alle/aus, Unbewertet, ab 5→1★), Klick bei aktiv setzt auf aus. Gemeinsame Logik `utils/ratingFilter.js` (`normalizeRatingFilter`/`matchesRatingFilter`), verdrahtet in `MusicLibraryContent.vue` und `VideoLibraryContent.vue`/`VideoLibraryFilterControls.vue` inkl. Filter-Summary und Reset.
- **HQ-Thumbnails sichtbar (21.12.2026, Musik/Video):** `ThumbnailWrapper.vue` beobachtet Sichtbarkeit strikt (viewport, `rootMargin 0`) und lädt HQ nur bei sichtbarer Zeile + `frameWidth * devicePixelRatio > lowResWidth` (Musik 256, Video/YouTube 320) nach 650 ms Ruhe; Low-Res bleibt bis dahin sichtbar. Musik-HQ über `musicCoverService.requestTrackCoverHq` (Ordner-Cover zuerst, Embedded-Fallback, 1024×576), Video-HQ über `useLocalVideoThumbnails.requestHqThumbnail` (1280×720), YouTube über `loadYouTubeFullThumbnail` (max/hq720/sd). Alle Jobs über `libraryLoadingService` (`visible`), Cancel bei Offscreen/Unmount; gemeinsamer MB-LRU `services/library/thumbnailHqCache.js` (64 MB, Blob-URL-Revoke, Prefix-Reset bei Ordnerwechsel).
- **Rating-Scan-Schnellpfad & HQ-Pinning (21.12.2026):** `readRating(file,{scan:true})` (Default im Metadaten-Scan) liest OGG/OPUS bis Comment-/OpusTags-Header (Header-CRC/Sequenz, kein Voll-CRC), Matroska/WebM über Top-Level-Größen/`SeekHead` zu `Tags` und überspringt Cluster (Fallback voll bei unbekannter Struktur, `error` bei Fehlern); Writes/Re-Reads bleiben voll. WAV `id3RatingWriter`: >100k Chunks → `malformed` vor jedem Write; `mp4RatingWriter`: fragmentierte MP4s (`moof`/`sidx`/`mvex`) → `unsupported`. `thumbnailHqCache`: `pinHqCached`/`unpinHqCached` (Refcount, String-Keys, LRU überspringt Pins, Clear räumt Pins); `ThumbnailWrapper` pinnt `hqCacheKey` (`music:<path>`/`video:<localFilePath>`) bei sichtbarem HQ und unpinnt bei Reset/Unmount. Testskript `frontend/scripts/test-rating-writers.mjs`.
- **Storage-/Rating-Härtung (21.12.2026):** `storageService.js` serialisiert Writes pro Key (`save`/`remove`/`restoreRawSnapshot`/Migration), liest Sync-Info innerhalb der Queue und löscht/überschreibt stale IDB-Reste verifiziert (`clearIdbItemVerified`). `storeMusicLibrary`/`storeVideoLibrary` bumpen `metaVersion` nur bei Erfolg (Musik `!parseFailed` + Status != `error`; Video `ok`/`none`/`unsupported`), Fehler behalten alte Werte und versuchen es beim nächsten Sync/Öffnen erneut. `fileRatingService.writeFileRating` hat eine Schreib-Queue pro Datei (`queueKey` aus Pfad/Name), prüft `ensurePermission` vor `readFile`, mappt `NotAllowedError`/`SecurityError` auf `permission`; bei Timeout erhält der Aufrufer `timeout`, der Lock bleibt bis der Writer-Promise settled. Cover-Prefetch in `MusicLibraryContent` nutzt sichtbares DOM-Fenster (−8/+40, min. 80, max. 120, 250 ms) und `musicCoverService` begrenzt auf 160/Aufruf + Trim-Hysterese 900→800.
- **Library-Loading-Service (21.12.2026, Musik/Video/Cover):** `services/library/libraryLoadingService.js` ist der gemeinsame Scheduler für lokale Datei-Jobs (`LOAD_PRIORITY visible 1 / prefetch 2 / current 3 / idle 4`): `enqueue({owner,kind,key,scope,priority,run})` → `{id,promise,cancel,setPriority}`; `cancelOwner`, Scope-Regeln exakt/Präfix mit optionaler Instanz-ID (effektive Prio = Minimum), `getStats`. Worker 2–4 adaptiv (hardwareConcurrency), bei Medien-Wiedergabe 1–2 und Idle-Pause (Capture-Listener play/playing/pause/ended/emptied). Musik-Metadaten (`music:meta:<ordner>/`, Batch 24/250 ms, Silent-Save 2,5 s, Generation/Cancel) und Video-Ratings (`video:meta:<ordner>/`, Single-Flight) laufen als Service-Jobs; UI setzt aktive Bibliothek (`current`) + gewählten Ordner (`prefetch`, Präfix). `musicCoverService` nutzt Service (Ordner-Cover zuerst/gecacht, 256×144, Embedded-Fallback, LRU, Prefetch aktuelle Liste Prio 3, sichtbar→1, Cancel/Reset über Owner).
- **Datei-Rating & Abweichung (21.12.2026, Audio/Video):** `services/rating/ratingScales.js` mappt HGC 0–5 auf POPM (0–255), Vorbis `RATING` 0–5 (`FMPS_RATING` nur Lesefallback), MP4 Freeform `----:com.apple.iTunes:RATING` + `rate` (1–100) und Matroska `RATING` 0–5; `fileRatingService` liest (`readFileRating`/`readHandleFileRating`) und schreibt nur explizit (`writeFileRating`, 0 entfernt Tag, Re-Read-Verifikation, lazy Writer in `writers/`). Audio-Tracks (`hgc-music`) halten `rating`, `fileRating`, `fileRatingStatus`, `metaVersion` 3; Video-Store (`hgc-video-library`, Quellen-Overlay) `rating`, `fileRating`, `fileRatingStatus`, `metaVersion` 1; Scan/Refresh liest native Ratings für ungelesene lokale Dateien im Worker-Batch. UI: `FileRatingBadge.vue` zeigt graue Sterne + „Datei“ unter HGC-Badge (Zeile) bzw. Hinweis unter 5 Sternen (3-Punkte-Menü) nur bei `fileRating > 0 && fileRating !== rating`; Audio-Checkbox/Video-Aktion „In Datei schreiben“ (Audio MP3/WAV/FLAC/M4A/M4B/OGG/OGA/OPUS/WebM, Video MP4/MOV/WebM). AAC HGC-only. Auto-Write (Opt-in `autoWriteRatingToFile`, Default aus, Header-Settings): Stern-Klick in Audio-/Video-Zeile/-Menü ruft `useAutoRatingFileWrite` → lokale Datei + unterstütztes Format: `writeFileRating` (Audio via `getFileHandleForTrack`, Video via `writeVideoFileRating`), 0 entfernt Tag, Fehler-Toast, pro Pfad serialisiert; online/unsupported übersprungen. **Batch-Nachtrag (21.12.2026):** `RatingFileBatchButton.vue` (Kinds `audio`/`video`, unter dem Toggle in `MusicDisplaySettingsButton`/`VideoLibrarySettingsButton`) + `useBatchRatingFileWrite.js`: `analyzeTargets` filtert `rating > 0`, lokal, unterstützt → `missing` (`fileRating === 0`) wird sequenziell geschrieben (Store-Update wie Auto-Write), `differing` (`fileRating > 0 && !== rating`) nur im ConfirmDialog gelistet (nie überschrieben); ConfirmDialog mit Abbrechen/„Schreiben“ bleibt offen und wechselt in dieselbe Dialog-Hülle zu Fortschritt (x/y + Name, Abbrechen stoppt nach der aktuellen Datei) und Ergebnisanzeige („Beenden“); Abschluss-`Notify` zusätzlich. Keine neuen Storage-Keys; Konfliktdialog/-service offen.
- **Eintrags-Dialog View/Edit & Kommentar (21.12.2026, Video/Audio):** `LibraryEntryDialog.vue` schaltet zwischen View (read-only `LibraryEntryDetailsList`: Kopf/Titel → Tags/Beschreibung/Kommentar → Quelle → Dauer/Typ/Kategorie → Datei/Größe/Geändert/Erstellt → Bewertung/Abweichung) und Edit; Edit startet View, Add Edit; `edit-field` öffnet `LibraryEntryFieldDialog` (Einzelfeld, Save über Store/`useTrackMetadataEditor`), `cancel-edit` setzt Entwurf auf Snapshot zurück, Dirty-Schutz über `entryValuesEqual`. Feld-Sichtbarkeit gerätelokal in `hgc-config.libraryEntryFieldVisibility` (`isLibraryEntryFieldVisible`). `VideoEntryDialog.vue` kapselt Video-Formular/ViewRows/Save, `MusicEntryDialog.vue` nutzt gemeinsame Props/Events; Online-Audio-Zeile hat Bearbeiten-Stift. `comment` neu in `hgc-music`-Tracks, Video-`localVideos` und `hgc-sources`-`libraryMeta`/`onlineLibraryMigration` (nativer Tag nur Fallback beim Lesen). Datei-Infos nur lesend über `fileInfoService.readFileInfo` (Größe, `lastModified`, Erstellt wenn geliefert; keine Permission-Prompts).
- **File-Link-Mini-Tabs (15.12.2026, Musik/Video/Sources):** `FileLinkMiniTabs.vue` (`components/library/`) rendert aus `resolveFileLink` eine Chip-Tab-Leiste (`BtnTabs`, Slots + Tooltips) pro Zeile mit File Link. Gruppierung nach Asset-Store, aktiver Tab = Store der Bibliothek (`audio`/`video`/`source`), aktive Asset-ID bevorzugt; Klick emittiert `open` mit `{store, ref, asset, available, active}`, die Seite startet den aktuellen Eintrag bzw. `useFileLinkActions.js` übernimmt andere Formate (Audio → `useMusicPlayer.playQueue`, Video → `useVideoMiniPlayer.openMiniPlayer`, Quelle → URL/YouTube). Unavailable nicht-aktive Tabs disabled; Zeilen-Suche über `linksForAsset`.
- **Maps-Tool (31.12.2026, `/maps`):** `pages/MapsPage.vue` (`WrapperCard` + `WrapperHeader` „Maps“) bindet `components/maps/LeafletCanvas.vue` mit Leaflet 1.9.4 (BSD-2, Paket in `frontend/package.json`) an OSM-Rastertiles (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`, Attribution DE/EN, Start z6 um Deutschland); `ResizeObserver`/`requestAnimationFrame` ruft `invalidateSize({pan:false})`, Cleanup `map.remove()` im Unmount. Header: `BtnWrapper` `mdi-arrow-left-right` toggelt `hgc-config.mapsWide` (800 px ↔ volle Breite, CSS-Transition wie Musikbibliothek) + `MapsSettingsButton.vue` (Zahnrad mit leerem `QMenuWrapper`-Platzhalter). **Anzeige-Toolbar & Zoom (31.12.2026):** `MapsToolbar.vue` oben rechts über der Karte cycelt `standard`/`terrain`/`dark` (OSM / OpenTopoMap / CARTO Dark Matter, `data/maps/mapModes.js`), persistiert in `hgc-config.mapsDisplayMode`, plus Deutschland-Fokus-Button (`LeafletCanvas.focusGermany` -> `setView` z6). Darunter `MapsZoomControl.vue`: kleiner vertikaler `QSliderWrapper` (`reverse`, Plus oben/Minus unten, minZoom 2 bis maxZoom 20 für alle Modi via `maxNativeZoom`-Overzoom 19/17/20); `LeafletCanvas` mit `zoomControl: false`, Events `zoom-change`/`zoom-bounds-change` und `setZoom()`; `QSliderWrapper` unterstützt jetzt `reverse` inkl. Tooltip-Richtung. `LeafletCanvas` cached Tile-Layer, setzt `maxZoom` (19/17/20) und Attribution DE/EN. **Nodes/Edit (31.12.2026):** `+` in `MapsToolbar` -> `MapsPage.addNodeAtCenter()` nutzt `LeafletCanvas.getCenter()` und pusht `{id,lat,lng}` in `mapNodes`; Marker als runde `L.divIcon`s (`maps-node-icon`) im `LeafletCanvas`, `node-move` bei `dragend` aktualisiert Page-State. Header-Lock-Toggle (`mdi-lock-outline`/`mdi-lock-open-variant-outline`) steuert `isEditMode` (Default `false` pro Seitenstart): `editable=false` disables Marker-Drag, `true` enabled Dragging/`maps-node-icon--editable`. Nodes sind aktuell Session-State (keine Persistenz/Sync). **Canvas-Optionen (31.12.2026):** `MapsSettingsButton` (leeres Menü ersetzt) bietet Deckkraft (0–100 %), Helligkeit (20–150 %) via `QSliderWrapper` und Invert-Toggle; Werte `mapsCanvasOpacity`/`mapsCanvasBrightness`/`mapsCanvasInvert` in `hgc-config` (normalisiert), `MapsPage.canvasStyle` wendet `opacity` + `filter: invert() brightness()` auf `LeafletCanvas` an (nicht auf Toolbar/Zoom). **Zoom-Gesten (31.12.2026):** Plus/Minus im `MapsZoomControl` als BtnWrapper (±1 Stufe, bounds-disabled); Node-`dblclick` -> `map.setView(nodeLatLng, targetZoom, {animate:false})` mit Event-Stop, `targetZoom` aus `mapsNodeZoomPercent` (10–100 %, Default 100, Setting im Canvas-Menü; 100 % = `maxZoom` des Modus, linear ab `MIN_ZOOM`); `contextmenu` auf Canvas/Nodes verhindert Browser-Menü, Doppel-Rechtsklick ≤400 ms (`lastRightClickAt` geteilt) -> `resetToDefaultView` (Deutschland z6); Canvas-Doppelklick bleibt Leaflet-Standard +1 Zoomstufe. Layout via `useViewportFitPage`/`WrapperCard` (Desktop volle Höhe, mobil min. 420 px); Eintrag in `router/routes.js`, `appRoutes.js`, `navigationLinks.js`, `lifestyleTools.js`; i18n `mapsPage`/`navigation.tools.maps` DE/EN.
- **Main-Routen Quests/Dailies (15.12.2026, Routing/Struktur):** kanonisch `/quests` (QuestsPage, Aliase `questlog`, `quest-log`, `quest`, `quest-logs`, `todo`, `tasks`; `/groceries` eigene Seite mit demselben Todo-Modul) und `/dailies` (DailiesPage, Aliase `/daily`, `/heute`, `/today`, `/täglich`, `/taeglich`). `QuestLogPage` rendert den gewählten Questlog über `ModuleSelector`.
- **Tages-Erlebnis (15.12.2026, Phase A+B + Verfeinerung):** `/dailies` hat eigenes Layout in `hgc-dailies-page` (`dailiesPageStore`, `{id,type,data}`, Sync + Fullbackup), unabhängig von `rlg.page`/`rlg.pages`. Modul-Kontext (`useModuleInstance`) liefert den Store der umgebenden Seite (RLG-Fallback). Builder auf `/dailies`: Drag, Add/Delete (getrennte Button-Zeilen mit `q-separator`). Seed (nur wenn Key fehlt): `today-opener` → `today-quote` → `today-data` → `today-bars` → `dailies` → `today-achievements`. `today-opener` (22.12.2026, `TodayOpenerModule.vue`): dünne Schnellstart-Karte `{title,label,target:{kind:'rlg-module'|'route'|'daily-module', value}}`, Ziel-Whitelist in `data/dailies/todayTargets.js` (RLG-Dialog bevorzugt, `APP_ROUTES`, sichere Dailies-Modul-ID), ungültige Ziele inert; Seed-Default `seed-today-opener-sleep` öffnet Sleep-Dialog; unveränderte Alt-Seed-Layouts bekommen ihn einmalig davor (angepasste nicht). Tagesanfang-Seed (`questline-seed-daily-start`, `active:false`, Content v45): Begrüßung → „Heute öffnen“ (`open-route` `/dailies`, `closeNarrator:true`); `lastRunAt` wird für ihn erst bei Antwort/Abschluss/Schließen gesetzt (Reload zeigt Unerledigtes erneut). Module: `today-bars` (Inset-Werte in der Bar, konfigurierbar), `today-data` (Tiles konfigurierbar), `today-quote` (gemischte `items`: quote/video/image/source, `display` cards/list/chips, Alt-Config-Migration; gemeinsamer `ContentItemsView`/`ContentItemsEditor`), `today-focus` (Fokus-Skilltrees, `data/skilltree/focusTrees.js`), `today-achievements` (gemeinsame `profileAchievements.js`-Logik; öffnet `/achievements`). `/achievements` (`/erfolge`) zeigt Standard-Fortschritt, Pflege-Dummy (Phase 2); Link von `SkillTreeFocusView`. `DailiesModule` mit Empty-State „Daily anlegen“. Phase C: `today-random` (Top-Level-Filter Audio/Video/Journal/Sources, Session-Historie max. 60, DialogShell mit Prev/Next/Öffnen, Audio→Player, Video→Mini-Player, Journal→`/journal`, Source→URL sicher) und `today-quick` (4 feste HomePage-Buttons); Seed erweitert `today-quote → today-random → today-quick → today-data → today-bars → dailies → today-achievements`, seit 22.12.2026 mit `today-opener` (Sleep-Dialog) ganz oben. Offen: `dismissedDate`/`completedDate`-Tagesstatus, Aktions-Verdrahtung (Playlist/Rezepte/Modulstart), Tagesloops, Achievements-Pflege, dynamisches Schlaf-Morgenfenster.
- **Tagesloop `today-goals` – Quellen (27.12.2026, Dailies/Quests):** `today-goals` liest Dailies aus allen `dailies`-Modulen (RLG + Dailies-Seite) und Quests als offene Top-Level-Quests des Hauptlogs (`useQuestLogs`, plus heute per Statistik erledigte für sichtbaren Haken). Konfiguration `data[0] = {sources:{dailies,quests}, openKey:'dailies'|'quests'|'', multiOpen, showAllLimit:6, feedback, celebratedDate}`. Wert-Einträge springen zur Quelle (`/dailies?module=…` bzw. `/quests`).
- **Tagesloop `today-goals` – Schreibpfad:** `useDayGoalActions` (`setQuestChecked`/`chooseQuestDifficulty`/`toggleDailyCompletion`/`setDailyValue`) → `storeQuestStatistics.trackQuest/untrackQuest/trackDaily/untrackDaily` + XP-Spawn, danach Save des Quell-Stores (`dailiesPageStore` oder `rlgPagesStore`). Dieselben Helfer nutzen `QuestRow` und `DailiesModule`; `QuestDifficultyMenu.vue` ist geteilt.
- **Tagesloop `today-goals` – Feedback/Rückblick:** Zeilenabschluss-Toast (übersprungen bei sichtbarem Narrator), Alles-erledigt-Feier einmal pro Tag über `celebratedDate`; `storeStoryline.upsertTodayReview` speichert genau einen `kind:'today-review'`-Eintrag/Tag (`review:{dateKey,xp,goalsDone,goalsTotal,dailiesDone,dailiesTotal,questsDone,questsTotal,sleepMinutes}`), Storyline rendert ihn read-only; keine Buchung.
- **Buff-Fenster/HUD (28.12.2026, C-13):** `BuffsPage.vue` toggelt `storeConfig.settings.showBuffWindow` (global, Default `true`, `hgc-config`) und nutzt `stores/buffs/storeBuffRuntime.js` (Memory: `active[]` mit `buffId/groupId/tier/startedAt/expiresAt/durationMs/source/triggerKey`, `activate`/`deactivate`/`clear`, 200-ms-Tick, 30-s-Vorschau). Katalog-Gruppen `fire`/`coins`/`heal` (Feuer 1–3, Coins 1–3, Heal „Atemlicht“ mit `HealOverlay`): `activate` ersetzt Einträge derselben `groupId` (Timer-Neustart), andere Gruppen bleiben parallel. Global in `MainLayout`: `BuffRuntimeLayer.vue` rendert alle `BuffAnimationOverlay` (unabhängig vom HUD-Toggle) + `BuffWindowLayer.vue`; `BuffWindowTile.vue` zeigt 56-px-Kachel (mobil 48), Akzent-Icon, SVG-Ring (`pathLength=100`, `strokeDashoffset` clockwise), Tooltip, Ende-Puls; Layer `fixed` unten rechts mit `overlayBottomSpace`-Offset, z-index 1100. Phase-B-Trigger rufen nur noch `buffRuntime.activate(...)` auf.
- **QTooltipWrapper (28.12.2026, C-14):** `components/general/QTooltipWrapper.vue` umschließt `q-tooltip` (Klasse `q-tooltip-wrapper` + `q-tooltip-wrapper--design-<menuDesign|default|dark>`), Default-Design aus `storeConfig.settings.menuDesign`, unscoped Styles (Light/Dark, default/dark wie `QMenuWrapper`), Props `modelValue/delay/hideDelay/anchor/self/offset/maxWidth/target/transitionShow/transitionHide`. Genutzt in `BuffWindowTile.vue`; übrige direkte `q-tooltip`-Stellen bleiben bis zur TODO-Migration unverändert.
- **Inhalt-Node-Dialog (12.12.2026):** Typen als `BtnTabs` im Kopf (Bild/Musik/Video/Link), darunter ausschließlich die Eingaben des aktiven Typs. Leere Inhaltsflächen öffnen den Editor per Klick nur im Edit-Modus (Hover: Primary-Rahmen); im View-Modus keine Aktion.
- **Bild-Upload & Blur (12.12.2026):** Upload-Auflösung pro Tree (`treeAppearance[id].imageUploadSize`): 512 · **1024 (Default)** · 2K · 4K; `readImageFileAsDataUrl` Default 1024 px, Qualität 0.9. Beim Tree-Laden re-encodiert `recompressImageDataUrl` vorhandene Data-URLs einmalig (Marker `imageCompression`, nur kleiner/kleiner skaliert). `backdrop-filter` bleibt nur auf der Node-Fläche; Overlays (Titel, State, Badges, Corner-Buttons) werden nicht mehr mitgeblurrt.
- **Skilltree-Bild-Cover (12.12.2026, `SkillNode.vue`):** Bilder werden **vollständig** gezeigt (`object-fit: contain`), nicht als 1:1-Mittelschnitt. Was durch Zoom/Verschieben über die Node hinausragt, wird per `overflow: hidden` beschnitten. Pan-Grenzen je Achse aus dem tatsächlichen Bildformat (`containScale = min(NodeW/BildW, NodeH/BildH)`, Überstand `(bemalt − Node)/2`); Scale 1 = ganzes Bild, Achse ohne Überstand bleibt fix. „Frei“ erlaubt weiterhin Verschieben über den Rand (±100 %).
- **Skilltree-Bild-Modus (12.12.2026, pro Tree):** Setting „Bild verschieben & zoomen“ mit drei Optionen, Default **Auto**: `auto` = kein Menüpunkt, Bilder mit `data.image` sind im Edit-Modus direkt per Drag/Pinch/Wheel verschieb-/zoombar, Auto-Save beim Loslassen, entprellt beim Wheel und beim Wechsel Edit→View; `menu-auto` = Menüpunkt aktiviert + Auto-Save; `menu-confirm` = Menüpunkt + ✓. Im View-Modus ist der Inside-Node-Zoom aus, Scroll/Zoom geht an den Canvas. Gespeichert wird `data.imageFit` (kein neuer Storage-Key).
- **Skilltree-Node-Größen (12.12.2026, alle Typen):** Ein Griff unten rechts, ein Verhalten: `NodeResizeHandle.vue` + `useNodeResize.js`. Startgröße ist `data.size` oder die gemessene Fläche, Delta wird durch den Canvas-Zoom geteilt, Mindestgrößen je Typ (Skill 120×110, Header 120×40, Klasse 120×120, Text 160×130, Inhalt 180×120, Link 160×48, Teleport 160×80). Gespeichert wird `data.size` beim Loslassen; ohne gespeicherte Größe behalten Skill/Header/… ihre natürliche CSS-Größe. Layout nutzt `data.size`/Messung. **Doppelklick:** Default ↔ letzte User-Größe umschalten; manuelles Ziehen setzt die User-Größe neu.
- **Skilltree-2×-Ansicht (12.12.2026, 22.12.2026 alle Typen):** Doppelklick/-tap auf den Skill-Node toggelt lokal `skill-node--expanded`; Doppelklick auf alle übrigen Node-Typen (Header/Klasse/Text/Inhalt/External Link/Teleport/Subtree-Karten/-Frames) toggelt die Wrapper-Klasse `node-zoom2x--expanded` in `SkillTree.vue`/`skilltree-flow.css` (2×, nicht persistiert, Tree-Wechsel setzt zurück; Buttons/Eingaben/`.nodrag` ausgenommen). Der Overlay-Button ist pro Tree über `showNodeZoomButton` (Default aus) zuschaltbar.
- **Subtree-Drag-Button (13.12.2026):** Default-Optik wie der Bulk-Drawer (Primary 38 %, Accent-Rahmen, aktiv voll); altes Grau über globales UI-Setting `subtreeLegacyDesign` (Default aus).
- **Storyline-Chat Undo/Redo (14.12.2026):** `Strg+Z` = Undo, `Strg+Y` / `Strg+Umschalt+Z` = Redo (Mac: `Cmd`), je **10 Schritte** im Speicher (kein Store/Storage). Tipp-Bursts werden 500 ms gruppiert; Befehle/Vorschläge/Tab-Vervollständigung sind eigene Schritte; Cursor springt ans Ende, Vorschlagsmenü schließt, beim Senden (`resetComposer`) wird der Verlauf geleert. Natives Input-Undo wird unterdrückt.
- **Profil-XP-HUD (15.12.2026, CharacterProfilePage):** Die Level-/XP-Zeile ist ein Game-HUD: großer Gradient-„Level“-Schriftzug (ohne Emblem/Orb links), Prozent-Chip und „Noch X XP bis Level N“, dunkler Rail mit Primary→Cyan-Fill, weich geblurrten langsamen Streifen-Waves, Shine-Sweep, Funken-Sparkles und XP-Wert (`1.250 / 2.000 XP`) direkt im Balken; ARIA-Progressbar, Mobile-Padding, `prefers-reduced-motion` schaltet Effekte ab. Rein dekorativ, keine Datenänderung.
- **Label „Level“ statt „Stufe“ (15.12.2026, global DE/EN):** Fortschritts-/Rang-Labels heißen überall „Level“ (statt „Stufe/Stufen“), u. a. Profil, Statistik (Mastery-/XP-Level), Vitals, Skilltree (ARIA/Tooltips, Fokus-Level, Level-Modus, Meisterschafts-Level), Erfolgs-/Reward-Texte, Systemkarte, Tools-Test, Algorithmen-Hinweise, Storyline-Wertebericht und Template-/Style-Beschreibungen. Nicht gemeint sind generische „Stufen“ (z. B. Rezeptgrößen, Schwierigkeitsstufen, Altersstufen, Log-Stufe) und interne Keys (`levels`, `focusTier`). EN-Texte nutzen entsprechend `level(s)` statt `tier(s)`.
- **Settings-Profil-Button & Wortwahl (15.12.2026, LayoutSettings/CharacterProfilePage):** Links am Profil-Button im Settings-Menü steht bevorzugt das Profilbild (rund, gleiche Größe wie das Icon, `avatarFit`-Ausschnitt), sonst bei echtem Namen (kein Platzhalter wie „Neuer Charakter“) der erste Buchstabe als runde Initiale, sonst das bisherige `mdi-account-circle-outline`-Icon. `/profile`-Kopfzeile und Button nutzen standardmäßig „Charakter“ (EN „Character“), alternativ „Profil“ (EN „Profile“); der Button zeigt kurz „Char“ bzw. „Profil“. Umgeschaltet wird über das Zahnrad rechts im `/profile`-Header (links vom Info-Icon, `BtnWrapper` default, 50 % Opacity, `QMenuWrapper` + `QSelectWrapper`); `profile.labelWord` steuert Titel + Settings-Button (alte `labelMode`-Werte werden ignoriert). Kein Klick-Toggle auf dem Seitentitel mehr; die Eyebrow „Charakterprofil“ im Hero bleibt unverändert. Datenquelle `hgc-character-profile`.
- **WrapperCard Overlay-Padding nur unten (26.12.2026, WrapperCard/useOverlayLayer):** `overlaySpace` wird als CSS-Variable (`--wrapper-padding-bottom` = Rand + Overlay-Höhe, `--wrapper-edge-padding` = normaler Rand) gesetzt; `.wrapper-card:has(~ .wrapper-card)` setzt bei Mehrkarten-Seiten (Video Library, Workout Builder, Challenges/Statistics) für alle bis auf die letzte Karte nur den normalen Rand. Der Audio-Player-Freiraum liegt dadurch ausschließlich unter der letzten Karte/am Seitenende, nicht zwischen Library-Karte und In-Page-Player.
- **Viewport-Fit (26.12.2026, MusicPage/Library-Seiten/WrapperCard/useOverlayLayer):** Gemeinsames `useViewportFitPage` (`composables/useViewportFitPage.js`) misst den Seiten-Offset in `pageTop` (`measurePageTop`, `scheduleMeasurePageTop` mit rAF + 80/220/380-ms-Timeouts, Header-/Fullscreen-Watcher, resize; `null` = ungemessen/Fallback 84 px, `0` = Header hidden gültig) und setzt `--viewport-fit-top` (MusicPage: `--music-page-top`). Desktop `/music` endet oberhalb des Audio-Players ohne Page-Scroll: `.music-page` hat ab 900 px `height: calc(100dvh - var(--music-page-top, 84px))`, `overflow: hidden`; WrapperCard hält die Overlay-Höhe (`overlayBottomSpace`) als `padding-bottom` frei; Wrapper/Grid schrumpfen per Flex (`min-height: 0`, `grid-template-rows: minmax(0, 1fr)`), Playlist-Body scrollt intern. Cover/Video (`flex:1 1 0`, `container-type:size`) füllen den Kartenplatz über `--cover-max-h: 100cqh`; Labels bleiben Flow-Geschwister. Ab 600 px nutzen zudem `MusicLibraryPage`, `SourcesPage`, `FileLinksPage` und die Library-Karte von `VideoLibraryPage` `height: calc(100dvh - var(--viewport-fit-top, 84px))` + Flex-Karte/Inhalt: Padding inkl. Audio-Player bleibt im Viewport, Listen/Baum scrollen intern; die Video-Library scrollt weiter zur Player-Karte darunter. Unter 600 px bleiben gestapelte Scroll-Layouts. `resize` reiht sich in `scheduleMeasurePageTop` ein (rAF + 80/220/380 ms), damit eine geänderte Header-Höhe nicht mit altem Offset hängen bleibt; schmale Karten bleiben per `align-items: center` zentriert.
- **Audio + Video parallel (19.12.2026, useMusicPlayer/useVideoMiniPlayer):** Lokales Audio (`<audio>` in `useMusicPlayer`) und Video-Wiedergabe (VideoPlayer/VideoMiniPlayer) sind unabhängige Tonspuren und dürfen gleichzeitig laufen; `loadQueueIndex()` schließt den Video-Mini-Player nicht mehr. Nur dieselbe Wiedergabe wird beim Handoff an die Music-Page-Stage nicht doppelt gestartet; die Music-Page-Bühne Cover/Video bleibt ein Umschalter.

## Wie der User die App betrachtet (Referenz für Antworten)

> **User-Section:** Daten **vom/über den Nutzer** — Antwort-Vorgaben, Strukturen,
> Hinweise. Vom Agenten formuliert und gepflegt (nicht vom Nutzer geschrieben).
> Verbindlich für jede Erklärung; die Regeln selbst stehen in `AGENTS.md`
> („Erklären", „Schicht-Steckbrief") und `AI-README.md` §1 — hier nur die Sicht.

- Der Nutzer sieht **vorne** Button, Dialog, Setting; der Agent sieht **hinten** Service, Store, Browser.
- Erkläre **top-down**: „Im X ist Y, das löst Z aus, das hängt an Z2." Nie mit DB oder Service beginnen.
- Erst das **Sichtbare**, dann eine Ebene tiefer; pro Ebene 1–3 Sätze.
- **Kompakt** bleiben; bei Unverständnis **tiefer**, nicht breiter (Rückfrage im Dialog).
- Feste Schicht-Reihenfolge: `UI → Store → Service → Storage → Sync → Backend/DB`.

## Raw Architecture (Einstieg)

> Nur Begriffe und Ort — Details in den Folgeabschnitten.

**Shell / Wrapper**

> **Schalen-Fluss (außen → innen) · Stand 21.11.2026**
> ```text
> MainLayout (Header · Side-Nav/Drawer · Settings · Hintergrund · Reward-Animationen)
>   └─ q-page-container
>       ├─ router-view → Page → q-page → WrapperCard → WrapperHeader → Inhalt   [Seiten-Pfad]
>       └─ ToolDialog (global) → Tool-Surface → Inhalt                          [Overlay-Pfad · geplant]
> ```
> Wichtig: `ToolDialog` liegt **neben** dem `router-view`, nicht darüber in der Page-Hierarchie. `WrapperCard` bleibt Inhalt einer Page bzw. einer Tool-Surface und ist **kein** Teil der Dialog-Hülle.

- `MainLayout` → `frontend/src/layouts/MainLayout.vue` (Header · Page-Container · Hintergrund · Reward-Animationen (`FloatingRewardLayer`), dazu Questline-Narrator und RLG-Modul-Dialog)
- `WrapperCard` → `frontend/src/components/wrapper/WrapperCard.vue` (`narrow` = 800 px · `full` · `margin` · `appearance` · `no-header`)
- `WrapperHeader` → `components/wrapper/WrapperHeader.vue`; Blöcke: `WrapperTextBlock`, `WrapperInfoText`, `WrapperInlineHeader`, `WrapperHeaderImage` → `components/wrapper/`
- **Tool-Dialog (geplant, Phase A)** → `components/layout/ToolDialog.vue` (eine Hülle für beliebige Tools: Titel + Close, scrollbarer Body, mobil maximiert) · `stores/toolHostStore.js` (Memory: welches Tool offen ist; Phase A genau eins) · `composables/useOpenTool.js` (Registry-Lookup → Dialog oder `router.push`). Aufrufer rufen nur `openTool('…')`; `MainLayout` mountet den Host einmal. Registry = erweiterte `data/lifestyleTools.js` mit optionalem `host`-Feld. Erster Testkandidat: Workout Builder – die Page hat kein `style-fn` und kein `useRoute`, für den Test reicht sie als Ganzes; sauber wird später eine `WorkoutBuilderContent`-Extraktion.
- Seiten-Rhythmus: `1× MainLayout (header (inkl. toolbar), left drawer)` → `1× pro Ansicht · insgesamt X q-page (quasar default page wrapper)` → `1–3× (technisch unbegrenzt) WrapperCard (card element, with margin and padding)` → `0–1× · meist 1 WrapperHeader (element inside Wrapper Card, the "title" section)` → Inhalt

**Header / Chrome**
- Header = Layout-Chrome, nicht Page-Inhalt → `components/layout/LayoutHeader.vue`
- UI-Sprache: `currentAppLocale`/`vue-i18n` starten mit der Browsersprache; `components/general/LanguageMenuButton.vue` im Design-Expansion-Header zeigt die aktive Flagge und schaltet für die laufende Sitzung um (kein Persistieren, Reload = Browser). User-eigene Überschreibungen liegen in `stores/i18n/storeLanguageTexts.js` (`hgc-language-texts`, Sync + Fullbackup); UI dafür: `LanguageTextEditorButton.vue` + `useLanguageText.js`.
- Modi `auto | hidden | pinned | scroll` (Default `auto`; `hidden` = immer zu, `pinned` = immer an; `normal` wird auf `auto` migriert) → `stores/layoutHeaderStore.js` · `data/headerModes.js`
- Ausblenden/Reveal → `layoutHeaderStore` (`hideHeader`, `revealHeader(force)`): ein expliziter Klick holt den Header auch im Vollbild und in `hidden`; die `hidden`-Freigabe endet bei Vollbild-Eintritt, Header-Toggle und Seitenwechsel.
- Fullscreen = **eine** Logik: F11 wird abgefangen (`preventDefault`) und läuft über `composables/useWebsiteFullscreen.js` / `AppFullscreen` (API auf `<html>`); `fullscreenchange` ist der einzige Taktgeber. Im Modus `auto` blendet er den Header sofort aus (`hideHeaderInstantly` + Lock) und holt ihn beim Verlassen zurück.
- `no-header` = Wrapper-Prop → `WrapperCard no-header` → provide/inject an `WrapperHeader`

**Dialoge (Overlays)**

> Alle Overlays mit eigenem Fokus/Backdrop. Abgrenzung: `ToolDialog` ist die generische Hülle, `q-menu` hat keinen Fokus, `InputDialog` ist nur eine Karte ohne eigenen Dialog.

- `DialogShell` → `components/dialog/DialogShell.vue` — gemeinsamer Rahmen für Overlays: Breite 420 px (max. `100vw - 32px`), optionaler Kopf, Body, Aktionszeile, Dark-Glow; keine Fachlogik. Neue Dialoge bauen darauf auf. `parchment` (Boolean, Default false) schaltet die Papier-Optik (opt-in).
- `ConfirmDialog` → `components/dialog/ConfirmDialog.vue` — Bestätigung mit zwei Aktionen (50/50) über `DialogShell`; Labels über i18n (`global.label.ok`/`cancel`) bzw. Props überschreibbar; `update:visible` liefert jetzt den Wert. Aufrufer setzen kontextuelle Labels (Anwenden/Exportieren/Löschen/Zurücksetzen); `parchment` reicht die Papier-Optik durch.
- `ConfirmDeleteDialog` → `components/general/ConfirmDeleteDialog.vue` — Löschbestätigung mit „Nicht mehr fragen“; von Listen und Detail-Dialogen genutzt; `parchment` (Boolean) = Papier-Optik.
- `ButtonInfoDialog` → `components/button/ButtonInfoDialog.vue` — Info hinter einem Button; `mini` zeigt ein kleines Icon und öffnet auf dem Handy ein Bottom-Sheet.
- `InputDialog` → `components/general/InputDialog.vue` — **kein** eigener Dialog, sondern eine `q-card` (Titel + Slot + Speichern/Abbrechen), die in `q-dialog`/`q-menu` gehängt wird.
- `ShareDialog` → `components/share/ShareDialog.vue` — Snapshot-Vorschau und Link-Erstellung (Account dauerhaft, Gast 30 Tage).
- `FriendsDialog` / `CloudChallengeDialog` / `FriendAddDialog` → `components/challenges/` — Freunde, Anfragen und Chat-Übersicht; Challenge anlegen; Freund hinzufügen.
- `StatisticsGoalsDialog` → `components/statistics/StatisticsGoalsDialog.vue` — Statistik-Ziele (Formular im Dialog).
- `OfflineFilesDialog` → `components/localFiles/OfflineFilesDialog.vue` — lokale Ordner und Offline-Verfügbarkeit (mobil Bottom-Sheet); Video-/Musik-Ordner als standardmäßig geschlossene Expansion-Sections, Header ohne Untertitel, Privacy-Zeile einzeilig.
- `MusicLibraryDialog` / `VideoLibraryDialog` → `components/MusicLibraryDialog.vue` bzw. `components/video-library/VideoLibraryDialog.vue` — Bibliotheks-Inhalt im Overlay; nutzen dieselbe Content-Komponente wie die jeweilige Seite.
- `QuestlineEditDialog` → `components/questlines/QuestlineEditDialog.vue` — Questline bearbeiten (Kopf + Akkordeon-Sections, arbeitet auf einer Kopie).
- `NutritionRecipeDialog`, `NutritionRecipeLibraryDialog`, `NutritionCustomFoodDialog`, `NutritionCustomFoodLibraryDialog` → `components/nutrition/` — Rezepte und eigene Lebensmittel anlegen bzw. durchsuchen.
- `SettingsDialog` (RLG) → `components/RLG/SettingsDialog.vue` — RLG-Einstellungen.
- RLG-Module als Dialog → `components/RLG/RLGModuleDialog.vue` — einheitlicher Rahmen für **unveränderte** RLG-Module (Typ-Caption + Close, Desktop `min(720px, 96vw)`/90 vh, mobil vollflächig); Opener: `stores/RLG/module-dialog-store.js`.
- Geplanter generischer Host → `ToolDialog.vue` + `toolHostStore.js` + `useOpenTool.js` — beliebige Tools statt nur RLG-Module; `RLGModuleDialog` bleibt vorerst eigener Opener, `useOpenTool('rlg-module')` delegiert an ihn (später gemeinsamer Host).
- Skilltree-Verwaltung → `components/skilltree/SkillTreeManager.vue` + rekursiv `SkillTreeManagerNode.vue` (+ `utils/skilltree/treeHierarchy.js`); Export/Delete → `components/skilltree/SkillTree.vue`

**Main Pages (Einstieg von außen)**
- `HomePage` → `frontend/src/pages/HomePage.vue` — Einstieg Nr. 1 (Club/Tools)
- Werkzeuge: `WorkoutBuilderPage`, `VideoLibraryPage`, `StatisticsPage`, `SkillTreePage` (+ `SkillTreesPage` Verwaltung, `SkillTreeFocusPage`, `SkillsPage`) → `pages/`
- Alltag: `RLGPage`, `NutritionPage`, `SleepPage` (`/sleep-tracker`, Alias `/sleep`), `QuestlinesPage`, `CharacterProfilePage`, `ChallengesPage`, Fokus-Tripel `FocusPage`/`OpenAwarenessPage`/`ReleasePage` → `pages/` (Header-Menü-Zeile unter Storyline in `LayoutToolbar`)
- Info: `AboutUsPage`, `CreditsPage`, `SystemMapPage`, `ToolsTestPage`, `DesignTestPage`, `ChangelogPage`, `ImpressumPage`, `DatenschutzPage` → `pages/`
- Route-Einstieg: `router/routes.js` → `MainLayout` → Page

**Daten-Spine**
- Page → Store → `services/storage/storageService.js` → localStorage; Schema → `migration/`

**Legende**

- 🟦 Tool/UI · 🟨 Store (`localStorage`, Envelope) · 🟩 abgeleitete Anzeige (nicht gespeichert)
- `→` Datenfluss · `⇒` Reward-/Punkt-Buchung
- `hgc-*` = Storage-Key (Details: `AI-README.md` §6)

---

## 0. Auslieferungsebenen: PWA / APK / Desktop

> **Drei Hüllen, ein Frontend.** `frontend/src/` ist in allen Ebenen derselbe Code.
> Unterschiedlich sind nur **Bundle-Auslieferung, Dateizugriff, Benachrichtigungen
> und Geräte-APIs**.
>
> **Stand 18.11.2026:** Aktiv ist **nur die PWA** (`quasar build -m pwa` →
> Cloudflare Pages). APK und Desktop sind **geplante** Ebenen — die Spalten
> beschreiben den Zielzustand, nicht vorhandenen Code. Keine `src-capacitor/`,
> keine `@capacitor/*`-Dependency, kein Electron-Modus.

```mermaid
flowchart TB
  SRC["frontend/src — Vue-App<br/>Components · Stores · Services"]

  SRC --> PWA["PWA<br/>quasar build -m pwa<br/>Service Worker · Cloudflare Pages"]
  SRC --> APK["APK / AAB<br/>Capacitor + WebView<br/>Android-Bundle nötig"]
  SRC --> DESK["Desktop<br/>Electron + Chromium<br/>Windows / Linux / macOS"]

  PWA --> BR["Browser<br/>Chrome · Safari · Firefox"]
  APK --> AND["Android<br/>Play Store oder Sideload"]
  DESK --> OS["Installer<br/>NSIS / AppImage / dmg"]

  BR -.->|"Update: Push → SW"| U1["sofort"]
  AND -.->|"Update: OTA-Bundle"| U2["nächster Start"]
  AND -.->|"Update: Store"| U3["Review + Auto-Update"]
  OS -.->|"Update: electron-updater"| U4["Start oder manuell"]
```

### 0.1 Vergleich der Ebenen

| Merkmal | PWA (aktiv) | APK (geplant) | Desktop (optional) |
|---|---|---|---|
| Build | `quasar build -m pwa` | `quasar build -m capacitor -T android` | `quasar build -m electron` |
| Laufzeit | Browser-Engine, Service Worker | Android WebView (Chromium) + native Bridge | Chromium + Node im Hauptprozess |
| Installation | „Zum Home-Bildschirm" | APK/AAB, Play Store | Installer, portable Variante |
| Web-Update | Push → Cloudflare; SW-Banner | OTA-Bundle (JS/Assets) oder Store | `electron-updater` oder Store |
| Nativer Rebuild | nie | bei Plugins, Permissions, `targetSdk` | bei Electron-/Node-Updates |
| Offline-Start | SW-Precache | Assets im APK (immer offline) | Assets im Installer |
| Dateizugriff | FSA (`showDirectoryPicker`) | **muss ersetzt werden** (SAF/Filesystem) | FSA im Renderer **oder** fs per IPC |
| OS-Benachrichtigung | SW `showNotification` | **muss ersetzt werden** (`local-notifications`) | Web-Notification funktioniert |
| Hintergrund-Arbeit | nur bei lebendem Tab/Worker | native Timer/AlarmManager nötig | solange Prozess läuft |
| Herkunft/Signatur | HTTPS-Zertifikat | Keystore + Play Console | Code-Signing-Zertifikat |

### 0.2 PWA (Website-Ebene) — das ist der heutige Stand

- **Auslieferung:** Commit + Push → Cloudflare baut `frontend` → Website und PWA
  sind sofort aktuell. Kein separater Release-Schritt. Build-Guards vorher:
  `check:imports` (Datei-Case für Linux) und `check:encoding` (Mojibake).
- **Cache/Update:** `src-pwa/sw/custom-sw.js` (InjectManifest) mit `skipWaiting()`,
  aber **ohne** `clientsClaim()` — bestehende Tabs behalten ihren alten Worker,
  der Reload läuft über den Update-Banner. Precache-Diät in `quasar.config.js`
  (`maximumFileSizeToCacheInBytes = 1 MB`); Bilder/Audio erst zur Laufzeit.
- **Grenzen:** kein Zugriff außerhalb des Browsers, kein verlässlicher
  Hintergrund-Timer, Benachrichtigungen nur solange der Tab/Worker lebt
  (kein Web Push).
- **Speicher:** `localStorage` (Envelope `hgc-*`) + IndexedDB (Handles, Nutrition-
  Katalog-Cache). Quota und Räumung sind Browser-Sache.

### 0.3 APK (Android-Ebene) — geplant, ersetzt vier Stellen

Das Web-Bundle liegt **im APK**; ein Push auf Cloudflare ändert daran nichts.
Updates kommen über ein OTA-Bundle (`@capgo/capacitor-updater`) oder ein
Store-Update. Native Änderungen (Plugins, Permissions, `targetSdk`) brauchen
immer ein neues AAB.

| Heute (PWA) | Datei | APK-Ersatz |
|---|---|---|
| Service-Worker-Benachrichtigungen | `services/notifications/browserNotifications.js` | `@capacitor/local-notifications` (Berechtigung, Kanäle, Scheduling) |
| `notificationclick` im SW | `src-pwa/sw/custom-sw.js` | Plugin-Listener (Tap → Route), kein SW im WebView |
| FSA-Verzeichnis-Handles | `utils/localFileSystem.js`, `composables/useMusicFolderActions.js`, `components/MusicLibraryContent.vue`, `components/AudioPlayer.vue` | `@capacitor/filesystem` + Storage Access Framework; Handles → persistente URIs |
| Connect-Folder-UI | `components/localFiles/OfflineFilesButton.vue` / `OfflineFilesDialog.vue`, `components/MusicLibraryContent.vue` | SAF-Picker statt `showDirectoryPicker` (im WebView nicht vorhanden) |

Weitere Unterschiede, die im Code ankommen:

- **Hardware-Back** muss auf `router.back()` gelegt werden, sonst schließt die App.
- **Deep Links/Share-Links** brauchen App-Links bzw. ein URL-Scheme, kein reines Routing.
- **OAuth-Login** läuft über In-App-Browser + `appUrlOpen`, nicht per Redirect im gleichen Fenster.
- **Safe Areas/Statusbar/Splash** kommen aus Capacitor-Config statt aus CSS `env()`.
- **`localStorage`** kann bei „App-Daten löschen" weg sein → Backup/Sync bleibt Pflicht, kein Regress.
- **YouTube-iframe** funktioniert, native Controls liegen aber über dem Overlay (§9.3/Builder-Toolbar).

### 0.4 Desktop (Windows/Linux/macOS, Electron) — optional

- **Vorteil:** `showDirectoryPicker()` existiert im Chromium-Renderer, Web-
  Notifications funktionieren, kein Service Worker nötig (Assets lokal).
- **Alternative zum FSA-Pfad:** Node-`fs` über IPC im Main-Prozess — stabiler als
  Handle-Persistenz, aber eigener Adapter (gleiche Schnittstelle wie §0.3).
- **Zusätzlich zu bauen:** Fenster-/Menü-Leiste, Tray, Auto-Start, Datei-
  Verknüpfungen, `electron-updater` + Code-Signing (Windows-Zertifikat, macOS
  Notarisierung). Linux ohne Signaturzwang.
- `localStorage`/IndexedDB liegen im User-Data-Ordner (pro Installation, wird bei
  Deinstallation entfernt) → Backup-Datei bleibt der sichere Weg.

### 0.5 Was auf allen Ebenen gleich bleibt

Stores und Keys (`hgc-*`), Envelope/`schema`, Sync + Backup, Reward-Logik
(`trackingRewards`, `skillTrackingRewards`), Charakter-XP, Nutrition-Katalog,
Router und sämtliche UI-Komponenten. **Keine Storage-Key-Umbenennung** wegen
einer neuen Hülle — höchstens eine Migration.

### 0.6 Konsequenz für den Code

- **Capability-Erkennung statt UA-Sniffing:** eine Stelle (z. B. `utils/platform.js`),
  die `{fsa, notifications, ota, nativeShare}` beantwortet; Komponenten fragen sie,
  nicht `Capacitor.isNativePlatform()` direkt.
- **Ein Adapter pro Ebene** für Dateien und Benachrichtigungen; die Services
  (`localFileSystem.js`, `browserNotifications.js`) bleiben die öffentliche
  Schnittstelle und bekommen nur eine zweite Implementierung.
- **FSA-Buttons dürfen nicht hart versteckt werden**, sondern über die Capability
  laufen — sonst fehlt der Connect-Folder im APK still.

---

## 1. Überblick

```mermaid
flowchart LR
  subgraph Tools["🟦 Tools"]
    B["Workout Builder"]
    L["Video Library"]
    S["SkillTree"]
    N["Nutrition"]
    Q["Quests / ToDos"]
    P["Charakter-Profil"]
  end

  subgraph Stores["🟨 Stores"]
    WB["hgc-workout-builder"]
    WO["hgc-workouts"]
    WL["hgc-video-library"]
    WS["hgc-workout-statistics"]
    ST["hgc-skilltrees"]
    NU["hgc-nutrition"]
    QS["hgc-quest-statistics"]
    CP["hgc-character-profile"]
  end

  subgraph Derived["🟩 abgeleitet"]
    CS["useCharacterStats"]
    PTS["calculateCharacterPointTotals"]
  end

  B --> WB
  B --> WS
  L --> WL
  S --> ST
  N --> NU
  Q --> QS
  WB -->|"Playlist / Template"| WO
  WL -->|"localFilePath"| WB
  WS --> CS
  QS --> CS
  NU --> CS
  ST --> CS
  ST --> PTS
  CS --> P
  PTS --> P
  CP --> P
```

**Kurzfassung:** Tools schreiben in Stores. Stats/Rewards sind die einzige
gemeinsame Rechenstelle zwischen Workout, SkillTree und Profil. Das Profil
speichert fast nichts selbst — es liest die anderen Stores und leitet Zahlen ab.

---

## 2. Workout- & Skill-Tracking

### 2.1 Einstiegspunkte

| UI                     | Aktion                              | schreibt                                                    |
|------------------------|-------------------------------------|-------------------------------------------------------------|
| Builder-Playlist       | Checkbox (Check/Uncheck)            | `hgc-workout-statistics` (Eintrag + Marker) + Skill-Rewards |
| Builder-Playlist       | Satz-Chip / Reps ± / Rep-Länge      | nur `sessionProgress` in `hgc-workout-builder`              |
| Builder Library-Spalte | „Track video“                       | `hgc-workout-statistics` (nur Zähler, keine Rewards)        |
| Video Library          | „Track video“                       | `hgc-workout-statistics` (nur Zähler, keine Rewards)        |
| SkillTree-Content      | „Track video“ (Workout/Wissen)      | Stats + Skill-Rewards                                       |
| SkillTree-Detail       | Track-Dialog (Reps, s/Rep, Gewicht) | `type:'skill'`-Eintrag + Mastery                            |

### 2.2 Entscheidungsbaum beim Check/Track

```mermaid
flowchart TD
  A["Check / Track"] --> B{"skillRef vorhanden<br/>und Node existiert?"}
  B -- "nein" --> C["nur Statistik<br/>(Reps, Dauer, Kategorie)"]
  B -- "ja" --> D{"Nutzung / trainingType?"}

  D -- "Workout (follow)" --> E{"Status active/mastered?"}
  E -- "ja" --> F["⇒ + Rate × Minuten<br/>(Default 4/min)"]
  E -- "nein" --> Z["0 Reward"]

  D -- "Sets (reps)<br/>Reps (tutorial)" --> G{"Status active/mastered?"}
  G -- "ja" --> H["⇒ +1 Mastery je Rep"]
  G -- "nein" --> Z

  D -- "Wissen (knowledge)" --> I{"Status available/active/mastered?"}
  I -- "ja" --> J["⇒ + Rate × Minuten<br/>(Default 4/min)"]
  I -- "nein" --> Z
```

Regeln zentral: `frontend/src/utils/skilltree/trackingRewards.js`
Buchung/Rückbuchung: `frontend/src/services/skilltree/skillTrackingRewards.js`

### 2.3 Reward-Matrix

| Nutzung          | interner Wert  | Achse   | Menge                                                                                | Bedingung                       |
|------------------|----------------|---------|--------------------------------------------------------------------------------------|---------------------------------|
| Workout          | `follow`       | Mastery | 4 je angefangene Videominute (Default-Rate, im Profil änderbar; Fallback 5, max 120) | `active`/`mastered`             |
| Sets             | `reps`         | Mastery | 1 je Rep (Sätze × Reps)                                                              | `active`/`mastered`             |
| Reps             | `tutorial`     | Mastery | 1 je geloggtem Rep                                                                   | `active`/`mastered`             |
| Wissen           | `knowledge`    | XP      | 4 je angefangene Videominute (Default-Rate)                                          | `available`/`active`/`mastered` |
| Skill-Rep-Dialog | `type:'skill'` | Mastery | 1 je Rep                                                                             | `active`/`mastered`             |

Caps: Mastery 0–10.000 (`masteryMax` pro Tree), XP 0–3.000 (`xpMax` pro Tree, Default 3.000). `locked` bekommt nichts.

Gemeinsamer Buchungsweg: `services/tracking/trackSkillProgress.js` (Reps/Minuten/Video) bucht über die Stores und gibt `{rewards, levels}` zurück; UI-Feedback (Zahlen + Stufe am Button) über `useSkillTrackingFeedback`.

### 2.4 Was wird wo gespeichert

**Statistik-Eintrag** (`hgc-workout-statistics`, pro Tag):

- Video: `type:'video'`, `videoKey`, `trainingType`, `duration`, `count`, `checks[]`
- Skill: `type:'skill'`, `skillRef`, `duration` (s/Rep), `count` (Reps), `mastery`, `xp`, Gewichtsfelder
- Check-Marker: `id/at/sessionId/reps/sets` + `mastery`/`xp`/`skillRef` + `characterXpBonus` (Feuer-Bonus auf die abgeleitete Charakter-XP, Snapshot für exaktes Uncheck; Wissen bekommt keinen Bonus). Mehrere Marker pro Eintrag erlaubt: Zusatz-Track an erledigtem Video (`append`) bzw. Resync bearbeiteter Commits (behält `at`).
- **Follow-Live-Track & Check/Uncheck (30.12.2026, WorkoutBuilderPage):** Auto-Track läuft während `playedSeconds` für Follow-Videos (Checkbox/Checked-Zustand unabhängig); Check/Uncheck stoppen nie den Track. Check bucht den Marker mit `secondsOverride = liveTrack.playedSeconds` (falls >0) und lässt den Track weiterlaufen; Uncheck entfernt Marker + `registerWorkoutUncheck` und ruft `resetLiveTrackProgressForVideo` (Baseline = `lastPlayedSeconds`, `playedSeconds/fireStage/healChecked=0`, `checkedAtStart=false`, Heal-Rollback), Clear von `autoTrackSuppressedVideoId`. `stopLiveTrack` bucht bei bereits zu Track-Beginn erledigtem Video (`checkedAtStart`) einen Zusatz-Marker, bei Check mitten im Track nicht doppelt. `activateLiveFireStage` hebt nur an (`currentStage >= stage` bricht ab), damit Live-Fortschritt keine höhere Feuerstufe herabsetzt/refresht; `checkAll`/`uncheckAll` halten denselben Reset/Clear-Pfad.

**Skill-Node** (`hgc-skilltrees`):

- **Skilltree-History (RAM, Phase B 29.12.2026):** `SkillTree.vue` trennt Canvas-History (20 Schritte/25 MB) und Detail-Panel/Node-History (200 Schritte/25 MB); `utils/skilltree/historyPatch.js` speichert Diffs/Patches nur geaenderter Nodes/Felder/Kanten (Bilder geteilte String-Referenzen, kein JSON-Roundtrip); Routing nach Fokus (Panel/Canvas), Orb/Status immer Canvas; Reset bei Tree-Wechsel/Sync/Import/externem Reload, Node-Stack bei Panel zu/Node-Wechsel; Keybinds über `keybindService`, Toolbar Undo/Redo mit Labels.

- `data.mastery` (0–10.000), `data.xp` (0–3.000), `data.state` (`locked/available/active/mastered`)

**Builder** (`hgc-workout-builder`):

- Playlist-Item: `trainingType`, `sets`, `reps`, `repDuration`, `skillRef`, `localFilePath`
- `sessionProgress`: lokale Sätze/Reps bis zum Check (nicht in der Statistik)

### 2.5 Reps von Anfang bis Profil

```mermaid
flowchart LR
  A["Satz-Chips / Reps ±<br/>(Builder oder Player-Menü)"] --> B["sessionProgress<br/>hgc-workout-builder"]
  B --> C{"Checkbox?"}
  C -- "nein" --> B
  C -- "ja" --> D["Commit: reps = Sätze × Reps<br/>duration = s/Rep"]
  D --> E["trackCheckedVideo<br/>hgc-workout-statistics"]
  E --> F["⇒ applyRepRewards<br/>node.mastery"]
  E --> G["Statistics: Reps + Zeit"]
  E --> H["useCharacterStats"]
  F --> I["SkillTree: Mastery-Balken/Stufe"]
  H --> J["Profil: Skill-Reps, Trainingszeit,<br/>Charakter-XP"]
```

Änderungen nach dem Check (Chips, Reps, Rep-Länge) buchen den Marker neu
(`untrack + track`), damit keine Doppelzählung entsteht.

### Fundament: Aufwand × Kategorie

**Alle Skill-Punkte entstehen aus Aufwand × Kategorie.** Aufwand ist **Dauer** (Videolänge aus Video Library bzw. Player) **oder Reps** (Reps × s/Rep) — beides ist nur eine andere Messform derselben Größe. Die **Kategorie** bestimmt Skill/Tree und damit in zweiter Instanz die Charakterwerte (Stärke, Agilität, …). Die Achse entscheidet **XP** (Wissen) oder **Mastery** (Workout); das **Level** folgt aus XP. Es gibt **keine Session-Punkte** und **keine Pauschale pro Video/Eintrag**.

### 2.6 XP — zwei getrennte Systeme

| System           | Quelle                   | gespeichert in                     | Anzeige                                             |
|------------------|--------------------------|------------------------------------|-----------------------------------------------------|
| **Skill-XP**     | Wissen-Videos (1/Minute) | `node.data.xp` in `hgc-skilltrees` | Skill-Detail: XP-Balken/Stufe; Node je nach XP-Stil |
| **Charakter-XP** | abgeleitet aus Aktivität | **nirgends** (Computed)            | Profil: Level + XP-Bar                              |

```mermaid
flowchart LR
  A["Wissen-Video<br/>(Builder-Check oder SkillTree-Track)"] --> B["applyKnowledgeRewards"]
  B --> C["node.xp<br/>hgc-skilltrees"]
  C --> D["Skill-Detail: XP-Balken"]

  E["Dauer/Reps, Kategorie,<br/>aktive Tage, gemeisterte Skills,<br/>Nutrition-Tage, Quests"] --> F["useCharacterStats"]
  F --> G["Charakter-XP (abgeleitet)"]
  G --> H["Profil: Level + XP-Bar"]
  G --> I["Level-Anstieg<br/>⇒ spawnLevelUp (Overlay)"]
```

Charakter-XP-Formel (`useCharacterStats.js`):

```
XP = QuestDauer×PunkteProMinute + DailyXP + Reps + DauerMinuten×1
     + workoutBonus (characterXpBonus aus Feuer-Snapshots)
     + nutritionCalories (Σ entry.xp = 1 XP/10 kcal, Snapshots; ohne Cap)
     + Legacy: FoodEinträge×PunkteProRep + Rezepte×PunkteProMinute (nur ohne xp-Snapshot)
     + aktiveTage×20 + gemeisterteSkills×150 + NutritionTage×10
Level = floor(XP / 750) + 1

QuestDauer (Demo): trivial 1,25 · easy 2,5 · normal 5 · hard 10 · veryHard 20 Min
                    (keine Angabe = normal)
DailyXP: xpMode 'difficulty' → Stufen-Dauer × Rate
         xpMode 'duration'   → xpMinutes × Rate
         gebucht nur bei voller Erfüllung, Snapshot in hgc-quest-statistics
Nutrition: 1 Food-Eintrag = 1 Rep, 1 Rezept-Eintrag = 1 Minute (read-time)
```

Workouts zählen nur über **Dauer und Reps** (keine Sessions): `duration` stammt aus der Video-Länge (Video Library / Player) bzw. s/Rep bei Sets/Reps; Rep-Einträge zählen ausschließlich über Reps.

Ein Level-Anstieg wird global gefeiert: `useProfileLevelUp` (im `MainLayout`) beobachtet das abgeleitete Level nach dem Store-Laden und ruft `spawnLevelUp({from, to})`; die Zahl springt sichtbar von der alten auf die neue Stufe.

### 2.7 Mastery bis Profil

```mermaid
flowchart LR
  A["Reps / Workout-Minuten"] --> B["node.mastery<br/>hgc-skilltrees"]
  B --> C["SkillTree: Mastery-Balken/Ring"]
  B --> D["Status: mastered ab 10.000"]
  D --> E["useCharacterStats:<br/>masteredSkills"]
  E --> F["Profil: Gemeisterte Skills<br/>+ Charakter-XP"]
  B --> G["calculateCharacterPointTotals<br/>1 Punkt je Mastery-Stufe"]
  G --> H["Profil: Werte/Points-Karte"]
```

Stufen-Aufstieg beim Loggen: `submitTrackSkill` vergleicht vor/nach der Buchung `mastery`/`xp`; steigt die Stufe und steht die Achse auf **Stufen**, spawnt `type:'skill-level'` (`spawn` aus `useFloatingRewards`) am Mittelpunkt der Loggen-Schaltfläche.

### 2.8 Wo erscheint was

| Anzeige                | zeigt                                                   | liest aus                                         |
|------------------------|---------------------------------------------------------|---------------------------------------------------|
| Builder-Zeile          | Plan, Chips, Check, Skill-Link, Broken-Link             | `hgc-workout-builder` + `hgc-skilltrees`          |
| Player-Menü            | Sätze/Reps, Link-Status                                 | Builder + Skilltrees                              |
| Toast nach Check       | `+N Mastery` / `+N XP`                                  | Commit-Marker                                     |
| Statistics → Workout   | Einträge, Reps, Zeit, Kategorie                         | `hgc-workout-statistics`                          |
| Statistics → Charakter | Charakter-XP/Quellen, Mastery/Skill-XP, Charakterpunkte | `useCharacterStats` + `hgc-skilltrees` + Settings |
| Skill-Detail           | XP + Mastery + Status                                   | `hgc-skilltrees`                                  |
| Profil → Stats         | Quests, Reps, Zeit, aktive Tage, Mastery, Charakter-XP  | alle Stats-Stores                                 |
| Profil → Werte         | Charakterwerte                                          | Skill-Mastery (abgeleitet)                        |

### 2.9 Challenge → Statistik & Rewards (16.12.2026)

```text
UI: ChallengeEntryDialog → ChallengesPage.saveEntry
  → Backend/DB: challenge_add_entry (Supabase, liefert Eintrags-ID)
  → Service: trackChallengeEntry (Modus reps/duration aus challenges.config.tracking)
  → Store: hgc-workout-statistics (type:'skill', source:'challenge', Marker je Server-ID, Kategorie)
  → Skill: applyRepRewards / applyWorkoutRewards / applyKnowledgeRewards (optional skillRef + rewardPerUnit)
  → Feedback: useSkillTrackingFeedback → FloatingRewards (+Mastery/XP, Charakter-XP)
```

- Löschen: `challenge_delete_entry` → `revertChallengeEntryTracking` entfernt Marker/Statistikmenge und bucht Skill-Rewards exakt zurück.
- `entry.source === 'challenge'` ist in der Statistik gegen Count-/Delete-Bearbeitung gesperrt; Dauer (`challengeSeconds`) zählt in `useCharacterStats`, `todayMetrics` und `getDailySummary`.
- Config im `CloudChallengeDialog`: `mode` (`reps`/`duration`/`none`), `category`, `skillRef`, `secondsPerRep`, `axis` (`workout`/`knowledge`), `rewardPerUnit`; Defaults aus Metrik, Check-in ohne Statistik. Kein neuer Sync-Store: Challenge-Einträge in Supabase, Statistik in `hgc-workout-statistics`.

---

## 3. Nutrition

```mermaid
flowchart LR
  A["NutritionPage<br/>Einträge / Rezepte / Pins"] --> B["hgc-nutrition<br/>days / target / pins / recent / recipes / customFoods"]
  K["BLS-Katalog<br/>public/data (read-only)"] --> A
  R["DGE / EU-NRV / Bounds<br/>nutritionReferences.js"] --> A
  B --> C["getDailyTotals(range)"]
  C --> D["Statistics → Ernährung<br/>Trend + Tageswerte"]
  B --> M["getDailyMicronutrientTotals(range)"]
  M --> D
  B --> E["useCharacterStats:<br/>nutritionDays"]
  E --> F["Profil: aktive Tage<br/>+ Charakter-XP (+10/Tag)"]
```

- Keine direkte Verbindung **SkillTree ↔ Nutrition** im Code.
- Nutrition zählt nur Tage mit Einträgen (`days[date].length > 0`).
- **Heilungs-Buff (N2, 29.12.2026):** `services/buffs/nutritionBuffBridge.js` wertet lokale heutige Nutrition-Mutationen aus (5/15/30 % `target.calories` → Heilungsstufe 1/2/3, 45/90/180 Min; Heilungs-Buff in `storeBuffRuntime`); positive Δ refreshen/upgraden, negative Δ senken/deaktivieren sofort; kein Trigger aus Reload/Sync; Eintrags-Feedback HE1 (Food) / HE1+2 (Rezept) lokal in `NutritionPage`, Buff-Overlay/HUD global.
- **Kalorien-XP (N1, 29.12.2026):** Food-/Recipe-Einträge tragen optional `kcal`/`xp` (Snapshot aus `services/nutrition/nutritionRewards.js`, `1 XP/10 kcal`, ohne Cap); `storeNutrition` aktualisiert sie bei Add/Update/Rezeptzutaten. `useCharacterStats`/`todayMetrics`/`useCharacterHistory` nehmen für Einträge mit `xp`-Snapshot nur die Kalorien-XP (keine Portions-/Rezept-Doppelzählung); Altbestand ohne Snapshot fällt auf die alte Formel zurück. `NutritionPage` zeigt `+X XP` als FloatingReward bei positiver Differenz.
- **Katalog-Shards (C-20 Phase 1, 30.12.2026):** `nutritionCatalogService` lädt `nutrition-index.json` und `nutrition-catalog-manifest.json` getrennt; Nährwerte kommen aus 32 `nutrition-shard-XX.json` per `loadFoodsFor(ids)`/`ensureFoods(ids)` (FNV-1a-32 in `nutritionShard.js`, In-Flight-Dedup, max. 4 parallel, IDB-Cache `shard-N`, Fehler-Retry; Legacy-Cache `catalog` wird entfernt).
- **Store/UI (C-20 Phase 1, 30.12.2026):** `storeNutrition` hält `catalogReady` (Index+Manifest) und `foodCatalogRevision`; `getLoadedTotals` ist synchron, `getTotals`/`getDailyTotals`/Mikros laden nur Shards der Einträge und werfen bei Fehlern statt stiller 0-Werte. `NutritionPage` ist Diary-first, Mikros lazy beim Aufklappen (Cache pro Tag+Signatur), vorbereitete `entryRows`, Lade-/Fehlerzustände mit Retry pro Zeile/Bereich; Rezept-Dialog lädt Zutaten-Shards gebündelt.
- **Suche im Worker (C-20 Phase 2, 30.12.2026):** `nutritionSearchClient` startet einmalig `nutritionSearch.worker.js`, überträgt den Index per `init` und wärmt den Corpus im Idle (`warmSearchCorpus`); `store.searchFoods`/`searchAll` rufen `searchCatalogFoods` mit sanitisierten Pins/Recent/Filterwerten, Request-ID/Stale-Discard und Timeouts (Init 10 s, Suche 6 s), Fallback auf Main-Thread-Suche. Leere Eingabe -> `store.searchEmpty` + `searchPinnedFoods` (leichte ID-Map, kein Corpus); `onPartial` liefert lokale Rezepte/Custom-Foods sofort; Suchfehler -> Hinweis + Retry; `NutritionRecipeDialog`/`NutritionFoodPicker` teilen den Worker.
- Mikros/Referenzen sind Anzeige-Ebene; sie fließen nicht in Punkte ein.
- Ernährung-Statistik: kcal/Makros aus `getDailyTotals`, Mikros (nur bei Bedarf) aus `getDailyMicronutrientTotals`, jede Linie in % ihres DGE-/EU-/Bounds-Referenzwerts.

---

## 4. Quests / ToDos (kurz)

```mermaid
flowchart LR
  A["Quests / Dailies"] --> B["hgc-quest-statistics"]
  B --> C["Statistics → ToDo"]
  B --> D["useCharacterStats:<br/>quests"]
  D --> E["Profil: Quests + Charakter-XP"]
  F["RLG-Module `quests`<br/>3 Seiten (rlg.page / rlg.pages)"] --> G["useQuestLogs(settingKey)"]
  G --> H["rlg.settings:<br/>mainQuestLogId · mainGroceriesLogId (Sync)"]
  G --> I["/quests · /groceries<br/>QuestLogPage → QuestsModule"]
  F --> I
  J["/questboard"] -->|"Header-Link"| I
```

- **Questlog-Seiten:** Beide Seiten nutzen `QuestLogPage` (Kopf wie `/rlg`, zwei
  noch unverknüpfte Chevrons, Zahnrad-Menü mit `QuestLogSelect` über
  `QSelectWrapper`) und zeigen genau einen Log; ohne Wahl/gelöscht greift der
  erste Log der Seiten (Mitte, links, rechts), ohne zu schreiben.

---

## 5. Charakter-Profil

```mermaid
flowchart TD
  A["hgc-workout-statistics"] --> CS["useCharacterStats"]
  B["hgc-quest-statistics"] --> CS
  C["hgc-nutrition"] --> CS
  S["hgc-skilltrees"] --> CS
  S --> PTS["calculateCharacterPointTotals"]
  CS --> T["Profil: Level/XP + Stats-Kacheln"]
  CS --> ACH["Profil: Erfolge (Metriken)"]
  PTS --> V["Profil: Werte/Points-Karte"]
  S --> SK["Profil: Skilltrees-Karte"]
  CP["hgc-character-profile<br/>Name/Bild/Werte/Felder"] --> P["Profil-Seite"]
  T --> P
  ACH --> P
  V --> P
  SK --> P
```

- Live-Zahlen werden **nicht** im Profil gespeichert (nur die Karten-Konfiguration).
- `activeDays` = Vereinigung aus Workout-, Quest- und Nutrition-Tagen.
- Charakterwerte = 1 Punkt je Mastery-Stufe (0–5), nur `active`/`mastered` und
  nur bei Anzeige-Modus `levels`.
- Statistics → Charakter nutzt dieselben Live-Zahlen als Dashboard
  (`CharacterStatisticsPanel.vue`): Level/XP-Quellen, Mastery-Verteilung,
  Skill-XP und Charakterpunkte; keine eigene Speicherung.
- Verlauf: `useCharacterHistory` rekonstruiert Tageswerte aus Workout-/
  Quest-/Nutrition-Statistiken und den gespeicherten `mastery`/`xp`-
  Buchungen; Altwerte/Seeds bilden die Baseline. `CharacterHistoryPanel`
  zeichnet daraus die Linie, ohne zweite Statistik.

---

## 6. FSA / lokale Dateien

```mermaid
flowchart LR
  A["Klick: Connect / Reconnect Folder"] --> B["showDirectoryPicker()"]
  B --> C["Handle in IndexedDB<br/>videoDirectory"]
  C --> D["storeVideoLibrary.autoMatchLocalFiles"]
  D --> E["localFilePath / localFileMatchType<br/>hgc-video-library"]
  E --> F["Builder-Playlist<br/>(Kopie beim Einfügen)"]
  F --> G["VideoPlayer:<br/>createVideoUrl / Blob-URL"]
  E --> H["SkillTree:<br/>Offline-Pin, Einfügen"]
  C --> I["localFileAccessStore:<br/>queryPermission / requestPermission"]

  J["Musik: Connect Folder"] --> K["Handle: musicDirectory"]
  K --> L["hgc-music: tracks / playlists"]
  L --> M["MusicPage / MusicLibraryPage / useMusicPlayer"]
```

- Dateiinhalte werden **nie** hochgeladen; nur Pfade/Metadaten in Stores.
- FSA ändert nur Wiedergabe/Verfügbarkeit (Offline-Pin, Blob-URL), **keine**
  Statistik- oder Reward-Werte.
- Handles liegen in IndexedDB (`hgc`/`fileSystem`), nicht im Backup/Sync.
- Pfade sind gerätespezifisch; `localFileMatchType` = `automatic` | `manual`.
- Android: kein `showDirectoryPicker` → Button versteckt.

---

## 6b. Video-Wiedergabe & Anzeigemodi

```mermaid
flowchart LR
  A["Player-Leiste:<br/>Vollbild-Button"] --> B["cycleDisplayMode"]
  B -->|normal| C["enterPlayerFullscreen<br/>(inline: Element-FS)"]
  B -->|Vollbild| D["leavePlayerFullscreen"]
  D --> E["openInMiniPlayer"]
  B -->|Mini| F["exitMiniToSource"]
  G["Wiedergabe-Menü:<br/>Mini-Button"] --> E
  G --> F
  E --> H["useVideoMiniPlayer:<br/>startTime + autoplay + originId"]
  H --> I["VideoMiniPlayer<br/>(Teleport an body)"]
  F --> J["registerMiniSource.resume<br/>(Node gemountet)"]
```

- **Ein Zyklus, ein Ort:** Vollbild gibt es nur am Leisten-Button
  (normal → Vollbild → Mini → normal). Der Mini-Button im Wiedergabe-Menü
  toggelt ausschließlich Mini ↔ Node.
- **Rückweg:** Jeder sichtbare `VideoPlayer` meldet sich bei
  `useVideoMiniPlayer().registerMiniSource(id, {getVideo, resume})`. Der Mini
  merkt sich `originId`; „Zurück“ (Mini-Kopf oder Menü/Leisten-Button) liest
  den Mini-Zustand, schließt den Mini und ruft `resume(state)` am Ursprung.
- **Unterbrechungsfrei:** Der Node bleibt gemountet (`v-show`, Content-Node
  zeigt wieder das Thumbnail); `resume` setzt `currentTime`/`seekTo` und
  spielt weiter – lokale Datei am selben `<video>`-Element, YouTube am
  bestehenden iframe. Nur der Weg Node → Mini baut eine neue Instanz auf.
- **Schutz:** `autoMiniSuppressedUntil` (2,5 s) verhindert, dass der
  Sichtbarkeits-Observer nach dem Zurückspringen sofort wieder übergibt.
- **Start im Content-Node:** Läuft dort dasselbe Video wie im Mini, übernimmt
  der Node (`SkillContentNode.activateInlineVideo` → `exitMiniToSource` bzw.
  `startTime`/`startPlaying`) und der Mini schließt; ein anderes Mini-Video
  bleibt unangetastet.
- **Zoom über dem Video:** Das Video-Wrapper-Element trägt `nowheel` nur im
  Vollbild (`fullscreen-change`-Event); sonst behandelt Vue Flows d3-zoom das
  Mausrad am Pane und zoomt den Canvas (`zoomOnScroll` = Default). Der
  Pinch-Handler in `SkillTree.handlePinchZoom` ignoriert Ziele in
  `.video-container--fullscreen`. Grenze: Wheel innerhalb eines
  YouTube-iframes erreicht das Dokument nicht (kein Abfangen ohne Overlay).
- **Tastatur (Video/Audio):** `VideoPlayer.handleKeyboardShortcuts` (global, `capture`) – Leertaste/K Play/Pause, M Mute, L Loop, F Vollbild
  (`togglePlayerFullscreen`), C YouTube-Untertitel via API, 0–9 Sprungmarken (0–90 %), Esc
  Vollbild verlassen, ←/→ & A/D ±5 s (am Anfang zurück → `previous`, am Ende vor →
  `next`, von den Eltern an die Playlist/Queue gehängt), Shift/Strg + ←/→/A/D ±10 % (geklemmt,
  kein Eintragswechsel), ↑/↓ & W/S ±5 % Lautstärke; Strg+←/→ (Vor/Zurück) entfernt, Buttons bleiben.
  Buchstaben/Ziffern nur bei `activeMedia === 'video'`/Fokus (F zusätzlich im lokalen Auto-Mini;
  iframe-Fokus wird beim Andocken auf den Player-Container umgelegt); gemeinsamer Guard
  `isMediaShortcutBlockedTarget` blendet Inputs/Menüs/Dialoge aus; Doppelklick aufs `<video>` öffnet
  das Player-Layout.
  `AudioPlayer`: gemeinsame Keymap für global + Karte (`handleAudioShortcut`), nur bei sichtbarem Player
  (`showPlayer`) und `activeMedia === 'audio'`; ←/→ & A/D ±5 s mit Randwechsel (Anfang → vorheriger,
  Ende → nächster Titel), Shift/Strg + ←/→/A/D ±10 % (geklemmt, kein Titelwechsel), ↑/↓ & W/S ±5 %
  Lautstärke, Leertaste, M/L, 0–9; gemeinsamer Guard `isMediaShortcutBlockedTarget` (Inputs/Selects/Menüs/Dialoge,
  jetzt auch im `VideoPlayer`) ausgenommen, Strg+←/→ (Titelwechsel) und
  Strg+↑ (Music-Page) entfernt. Bei gleichzeitigem Audio/Video gewinnt der zuletzt aktive Player;
  per „Nur schließen“ ausgeblendetes Audio hat keine Kürzel, bis der Player wieder sichtbar ist.
  `MusicPage`-Bühne: Video-Ende → nächster Queue-Eintrag, Autoplay bleibt
  im Video-Blick. Mini-Player: Esc klappt ein bzw. springt zum Ursprungs-Player zurück.
- **Vergrößern-Gesten (Mini-Player):** `services/ui/gestureService.js` →
  `bindFullscreenGesture(element, {isActive, enlarge, shrink})` erkennt
  Doppelklick/-Tap (Pointer-Events, 320 ms/28 px) und Pinch (Ctrl/⌘+Wheel,
  Zwei-Finger ≥ 1,25×) mit 700-ms-Cooldown; Buttons/Slider sind ausgenommen.
  `VideoMiniPlayer` ruft `enlargePlayer` → `VideoPlayer.enterPlayerFullscreen()`
  (liefert `true/false`); ohne Vollbild-Recht (`expanded`) füllt das Panel den
  Viewport, Esc/erneute Geste schließt. `exitPlayerFullscreen`/
  `isPlayerFullscreen` sind dafür exponiert.
- **Fallback:** Ohne registrierten Ursprung schließt „Zurück“ den Mini und
  übergibt die Position an die Stage (`handoff`, Music-Page).

- **Lokal vs. YouTube (26.12.2026):** Der YouTube-Mount liegt in einem Vue-Wrapper (`.video-youtube-host`), der bei lokalem Laden/Abspielen (`localVideoLoadPending`/`localVideoUrl`) und Fehler ausgeblendet wird; `pauseVideo()` in `playVideo`, `handleLocalVideoPlay`, im `localVideoUrl`-Watcher und im `PLAYING`-State-Guard stoppt YouTube, der iframe bleibt versteckt geladen.
- **Auto-Mini-Resize (26.12.2026):** Lokaler Auto-Mini hat im Kopf links den Diagonale-Griff (`.video-auto-mini-head__resize`); Ziehen ändert `autoMiniWidth` proportional (200–640 px, 16:9 + Kopf), unten rechts verankert – gleiche Geste wie globaler Mini.
- **Mini-Leave-Hide (26.12.2026):** Verlassen von Auto-Mini/globalem Mini (nicht in Menüs) blendet die Controls sofort aus (`hideControlsOnLeave`, 0.4-s-Fade-out, instant Fade-in); globaler Mini hat Dokument-Mousemove-Fallback wegen iframe.
- **Mini-Auto-Hide (26.12.2026):** `video-overlay--hidden` hängt nur noch an `isPlaying && !showControls` (kein `localAutoMiniActive`-Ausschluss mehr); Auto-Mini-Kopfzeile bleibt sichtbar, Overlay blendet auch im Auto-Mini/globalen Mini nach 4 s aus.
- **Overlay-Auto-Hide (26.12.2026):** Bei ausgeblendeten Controls zeigt eine nur dann aktive `.video-wake-layer` das Overlay schon bei Mausbewegung/Touch (auch über dem YouTube-iframe); während der Wiedergabe blendet der VideoPlayer Overlay + alle Menüs nach 4 s Inaktivität aus (`scheduleControlsHide` → `closeOverlayMenus`); Hover allein hält nicht offen, jede Interaktion (auch in portierten Menüs via `@interact` aus `VideoPlayerOptions` bzw. Handler auf Toolbar/Settings) startet die Uhr neu; `speedMenuOpen` wird als vierter Menü-State mitgeführt, lokales Video-Ende setzt `isPlaying=false`.
- **Toolbar-Einstellungen (26.12.2026):** Der VideoPlayer hat im Wiedergabe-Optionen-Menü ein Zahnrad (`QMenuWrapper`) mit zwei gerätespezifischen Schaltern (`hgc-config`): `videoPlayerToolbarMode` `compact` (Default; Optionen bleiben im Burger-Menü) ↔ `full` (Loop/Mute/Volumen/Speed/Musik/Mini im Overlay), `videoPlayerToolbarRows` `one` (Default) ↔ `two` (nur bei `full`: obere Zeile Prev/Burger/Anzeige-Zyklus/Track/Next, Options-Zeile darunter). Buttons liegen gemeinsam in `VideoPlayerOptions.vue`.
- **Parallele Tonspuren (19.12.2026):** `useMusicPlayer.loadQueueIndex()` schließt den Video-Mini-Player beim Start lokalen Audios nicht mehr; Audio-Player und Video-Player (globaler Mini bzw. Video-Player) laufen unabhängig voneinander weiter. Innerhalb der Music-Page bleibt Cover ↔ Video ein Bühnen-Umschalter, und derselbe Track wird beim Handoff (Mini → Stage) nicht doppelt gestartet.

---

## 7. Store-, Sync- & Backup-Matrix (nur relevant für diese Flüsse)
| Store                    | Inhalt                                                                                      | Sync | Backup |
|--------------------------|---------------------------------------------------------------------------------------------|------|--------|
| `hgc-workout-builder`    | aktuelle Playlist, Session, lokale Reps/Sätze                                               | nein | ja     |
| `hgc-workouts`           | Templates (Playlist + `skillRef`)                                                           | ja   | ja     |
| `hgc-video-library`      | Schema 2: lokale Video-Einträge/Zuordnungen + Seed-Version (Online-Videos in `hgc-sources`) | nein | ja     |
| `hgc-sources`            | Quellen inkl. Online-Bibliotheken (`kind` music/video, `libraryMeta`), im Sync               | ja   | ja     |
| `hgc-workout-statistics` | Einträge, Marker, Rewards                                                                   | ja   | ja     |
| `hgc-skilltrees`         | Nodes inkl. `mastery`/`xp`; pro Tree `updatedAt`/`contentHash` (Transport noch Whole-Store) | ja   | ja     |
| `hgc-nutrition`          | Tagebuch, Ziele, Pins, zuletzt verwendet, Rezept-Schnellwahl, Rezepte, eigene Foods         | ja   | ja     |
| `hgc-quest-statistics`   | Quest-Fortschritt                                                                           | ja   | ja     |
| `hgc-character-profile`  | Profil + Karten-Konfiguration                                                               | ja   | ja     |
| `hgc-activities`         | Aktivitäten (walk/hike/run): Dauer + Distanz je Eintrag, Herkunft `measured`/`estimated`    | ja   | ja     |
| `hgc-music`              | Schema 6: lokale Tracks/Playlists (Pfade); Online-Titel in `hgc-sources`                    | nein | ja     |
| `hgc-file-links`         | File Links mit portablen Asset-Refs (keine Dateien/Handles; Missing-State lokal)            | ja   | ja     |

Details/Abweichungen: `AI-README.md` §6/§13, `SECURITY.md` §3/§6/§10.

---

## 8. Bekannte Lücken / offene Entscheidungen

1. **Library-Track** hat keine Nutzung/Skill-Auswahl → nie Rewards.
2. **SkillTree-Content** bietet nur 2 von 4 Nutzungen (Workout/Wissen).
3. **Wissen-XP „einmal pro Tag/Video“** ist nur als Kommentar dokumentiert,
   aber nicht durchgesetzt (mehrfach farmbar).
4. **Follow-Mastery**: einmal pro Check, Statistik zählt aber `count = repetitions`
   (Dauer × Wiederholungen).
5. **Zwei XP-Begriffe**: Skill-XP (gespeichert) vs. Charakter-XP (abgeleitet).
6. **Zwei Eintragsformen**: `type:'skill'` vs. `type:'video'` mit `trainingType`.
7. **Broken-Link** blockiert nur im Builder Rewards; SkillTree-Flows sind immer verknüpft.
8. **Nutrition ↔ SkillTree**: keine Verbindung (bewusst oder Lücke?).
9. **File-Link-Sync v2:** Eintrags-Merge über `id`/`updatedAt` plus Grabsteine (`tombstones: {id: {deletedAt, deviceId}}`, TTL 30 Tage); Grabstein gewinnt gegen gleich alte/ältere Links, neuerer Link verdrängt alten Grabstein; Merge nimmt je ID den neueren `deletedAt`.

---

## 9. Pflege-Checkliste

- [ ] Änderung an `trackingRewards.js` / `skillTrackingRewards.js` → §2.2/2.3/2.6 prüfen.
- [ ] Neuer `trainingType` / neue Nutzung → §2.3 + Builder/SkillTree-Content-Listen.
- [ ] Neue Statistik-Felder → §2.4 + Statistics- und Profil-Anzeige.
- [ ] Änderung an `useCharacterStats` → §2.6/2.7/5 + Formel.
- [ ] Nutrition-Felder/Referenzen → §3.
- [ ] FSA-Pfade/Permissions → §6 + `SECURITY.md` §10.
- [ ] Neue Browser-/Geräte-API (Dateien, Benachrichtigungen, Deep Links, Kamera) → §0 prüfen: funktioniert sie im Android-WebView bzw. Electron? Sonst Adapter + Ersatzweg dort eintragen.
- [ ] Neuer Store/Key → §7 + `AI-README.md` §6.
- [ ] Stand-Datum oben aktualisieren.

---

## 10. Algorithmen & Vorschläge

- **Zugriffspunkt:** `frontend/src/algorithms/` – `index.js`, `random.js`, `suggestions/skills.js`, `suggestions/workouts.js`, `registry.js`, `README.md`. Reine Funktionen: kein Pinia, kein Storage, kein Router, keine Vue-Abhängigkeit; Zufall über injizierbares `rng` (Default `Math.random`).
- **Katalog:** Jeder Algorithmus exportiert eine Definition mit Titel, Eingaben, Filtern, Gewichten und Ergebnis; `registry.js` sammelt sie. Die Seite `/algorithms` (Button auf der Systemkarte) liest den Katalog, zeigt einen Decision Tree mit Prozent-Gewichten und aktualisiert den Select automatisch bei neuen Einträgen.
- **Vertrag:** Stores/Pages sammeln Kandidaten und Faktoren als einfache Objekte, der Algorithmus liefert nur eine geordnete Auswahl zurück. Keine Persistenz der Vorschläge; erst die gewählte Aktion wird gespeichert.
- **Skills:** bestehende Node-Daten `data.focusTier` nutzen (3 = Primär, 2 = Sekundär, 1 = Beobachten, 0/fehlt = kein Fokus). Gewicht = Stufe (3/2/1), 0 ausschließen. Optional „zuletzt genutzt“ (letzte Skill-Buchung) als Zusatzfaktor.
- **Workouts:** Template-`trackingPeriod` (`session`/`daily`/`weekly`) nutzen. Erledigte Templates (`isVideoChecked` für alle Playlist-Videos in der jeweiligen Periode) ausschließen; Priorität `weekly` > `daily` > `session`, plus mindestens ein Session-Vorschlag. Optional „zuletzt genutzt“ als Tie-Breaker.
- **Default:** 3 Vorschläge, Maximum 5 (`hgc-config.questlineSuggestionCount`); gewichtete Zufallsauswahl ohne Wiederholung. Anzahl ist UI-Präferenz, nicht Algorithmus-Konstante.
- **Questline-Anbindung:** Trigger `suggest-skills` (`target` = `focus|recent`, `subsection` optional Tree-ID) und `suggest-workouts` (`target` = `period|recent`). Der Narrator erzeugt temporäre Antwort-Buttons; Skills öffnen `/skills?tree=&skill=`, Workouts den Builder mit Template-Subsection.

---

## 11. Questlines & Storyline (gekoppelt)

> Zwei Oberflächen derselben Mechanik: Questlines liefern Blöcke/Antworten, der
> Narrator spielt sie, die Storyline zeigt den Verlauf und startet sie per
> Eingabe/Quick-Button. Getrennte Stores, gemeinsame Trigger-/Antwort-Logik.

### 11.1 Bausteine
- **Seiten:** `/questlines` (`pages/QuestlinesPage.vue`: drei aufklappbare Bereiche Regelmäßig/Seed/Eigene, je eine `SortableList` mit Lock + Confirm, Editor, Start/Stop) und `/storyline` (`pages/StorylinePage.vue`: Verlauf, Chat-Eingabe mit Undo/Redo `Strg+Z`/`Strg+Y` (10 Schritte), Quick-Buttons, Inline-Questline; ziehbarer Trenner dazwischen steuert die Composer-Höhe, pro Gerät in `hgc-config.storylineComposerHeight`).
- **Daten:** `hgc-questlines` (`stores/questlines/storeQuestlines.js`, Sync + Fullbackup; `data/questlines/`: `seedQuestlines.js`, `questlineTriggers.js`, `questlineResponseTriggers.js`, `questlineSounds.js`) und `hgc-storyline` (`stores/storyline/storeStoryline.js`, lokal + Fullbackup, **nicht** im Sync; `data/storyline/`: `storylineIntents.js`, `storylineEvents.js`, `storylineGreeting.js`). **Aktionen ohne Dialog (Weg A, 26.11.2026):** `questline.actions[]` mit demselben Response-Schema, ohne `parentResponseId`-Hierarchie; der Editor legt sie mit „+ Aktion“ in einer eigenen Gruppe an.
- **Ausführung:** `stores/questlines/storeQuestlineRunner.js` (Trigger/Fokus/Queue/`runId`/`runUsed`, nicht persistiert; nur für den Tagesanfang-Seed `DAILY_START_QUESTLINE_SEED_ID` wird `lastRunAt` erst bei Antwort/Abschluss/Schließen gesetzt statt beim Öffnen, sodass ein Reload den unerledigten Starter im Wake-Fenster erneut zeigt) → `components/questlines/QuestlineNarrator.vue` (global in `MainLayout`) bzw. Inline-Chat; Antworten über `useQuestlineResponseActions.js` (`openUiTarget` auch für klickbare Storyline-Aktionszeilen), zwei-zeilige Buttons über `QuestlineResponseButton.vue`.
- **Icon/Meta:** `data/appIcons.js` + `useAppIcons.js` (Icon-Priorität Navigation → Quick-Button → Fallback), `useQuestlineResponsePresentation.js` (Referenz/Detail/Modus) und `data/questlines/questlineResponseSchema.js` (Defaults, Normalisierung, Validierung, Labels, Sanitizing für Store/Editor/Runtime).
- **Sleep:** `useStoreSleep.trackEntry(kind)` ist die einzige Live-Zustandsregel (`wake` nur beim Schlafen, `sleep` nur beim Wachsein) und schreibt den Eintrag. Sleep-Modul und `useSleepTracking.js` rufen dieselbe Methode auf; das Composable übersetzt nur noch in Meldungen. `track-sleep` meldet den Status und öffnet optional den Sleep-Dialog. **Präsenz-Schlafphasen (23.12.2026):** `services/sleep/sleepPresencePhases.js` (`derivePresenceSleepPhases`, `splitSleepPhasesByDay`, `snapPresenceTimestamp`) merged `hgc-config.sleepPresenceDays` (Lücken ≥ 3 h) mit `hgc-sleep.sessions`; bestätigte Präsenz-Paare tragen `createdBy:'presence'` + `presenceProposalId` (LWW-Merge unverändert), manuelle Sessions haben keinen Marker. Lokale Vorschlagsdaten `sleepPresencePhaseOverrides`/`sleepPresenceCustomPhases` in `hgc-config`; nur bestätigte Sessions fließen in `sessions`/Statistik ein. **Tagesdaten (23.12.2026):** `services/sky/dayDataService.js` (`buildDayData`, `normalizeDayDataLocation` mit optionalem `label`) nutzt `suncalc` lokal; Standort/Expansion in `hgc-config.dayDataLocation`/`dayDataOpen` (kein Sync/Server); `GeolocationButton.vue` kapselt Browser-Geolocation + Lokal-Hinweis (Label-Props `requestLabel`/`refreshLabel`); `services/sky/geocodingService.js` (`searchPlaces`) fragt Open-Meteo-Geocoding für die Stadt/Land-Suche im Standort-Menü ab (nur Suchbegriff extern).
- **Storyline-Spiegel:** Der Narrator meldet Blöcke/Antworten/Aktionen über `storylineEvents.js`; die Storyline schreibt sie in `hgc-storyline` (User-/Dev-Modus, History-Modus, gestaffelte Einblendung).
- **Inline-Narrator:** Einträge mit `sourceQuestlineId` nutzen `narratorName`/`narratorImageUrl` der Questline; der globale Storyline-Narrator bleibt Fallback. Getippte Intents starten dieselbe gemappte Questline wie die Quick-Buttons (Demo-Antwort nur ohne Mapping).
- **Allgemeine Liste:** `components/general/SortableList.vue` – Default-Modus mit Lock-Header (`v-model:unlocked`), Edit rechts, Delete nur entsperrt, optionalem `ConfirmDeleteDialog`; Feature-Slots `item`, `actions`, `header-actions`, `below`, `empty`.

### 11.2 Fluss
1. Trigger (`app-open`, `app-return`, `session-start`, `manual`) → Runner prüft `active` + `lastRunAt` → Narrator.
2. Startbar ist eine Questline mit Text-Wurzel **oder** Aktionen (`hasPlayableContent`); ohne beides → „noch leer oder inaktiv“.
3. Narrator zeigt Block (Text + Antworten) und darunter die Questline-Aktionen; ohne Blöcke ist die Aktionsliste die ganze Fläche.
4. Narrator zeigt Block → Antwort → Aktion: `next`, `close`, `open-route` (optional `subsection`), `open-url`, `open-skilltree`, `suggest-skills`, `suggest-workouts`, `open-rlg-module`, `open-questline`, `track-sleep`.
5. Route/Skilltree: `router.push` im selben Tab, Narrator optional schließen; URL: neuer Tab; RLG-Module: `RLGModuleDialog`; Questline: Wechsel; Sleep: Eintrag + optional Modul.
6. Storyline: Eingabe/Quick-Button startet eine Questline manuell; Antworten laufen durch denselben Handler; Aktionen erscheinen als Verlaufseinträge (nur Dev-Modus). Genau eine Aktion ohne Dialog → Quick-Button führt sie direkt aus; mehrere → `q-menu` über dem Button. `walk` + Dauer/Distanz bucht direkt in `hgc-activities` (eigener Pfad vor dem Intent-Match).
7. Nutzung: Erst `open-*`/`track-sleep`/gewählte Suggestion markieren den Lauf als genutzt; reines Weiter/Schließen entfernt den kompletten `runId`-Verlauf.

### 11.3 RLG-Module als Dialog (Questline-Anbindung)
- **Wrapper:** `components/RLG/RLGModuleDialog.vue` – einheitlicher Rahmen (Typ-Caption + Close, scrollbarer Body; Desktop `min(720px, 96vw)` / 90 vh, Mobil vollflächig). Rendert **unveränderte** Module über `ModuleSelector`.
- **Status-Bars (`vitals`):** `VitalsModule.vue` – drei `q-linear-progress`-Balken: XP (`levelXp/xpPerLevel`), MASTERY (`masteryTotal/100000`), HP (Demo). Beide Live-Werte kommen aus `useCharacterStats`; Rechte RLG-Seite wird nur bei leerem Layout mit dem Seed belegt (`page-store.loadStore`, In-Memory, kein Auto-Save).
- **Selbstständige Module:** `SELF_CONTAINED_MODULE_TYPES` (`data/RLG/rlgModuleTypes.js`, aktuell `sleep`) dürfen im `RLGModuleDialog` ohne gespeicherte RLG-Instanz rendern (synthetische ID, `data: []`); `SleepModule` nutzt dann lokale Anzeige-Daten (Titel/`rangeDays`) statt des Page-Stores.
- **Auflösung:** `useRLGPagesStore.findModule(moduleId)` (bevorzugt, alle drei Seiten) oder erster Eintrag von `moduleType`; fehlt das Modul, zeigt der Dialog einen Hinweis + „Zur RLG-Seite".
- **Öffnen:** `useRLGModuleDialogStore.openModule({moduleId|moduleType, title?, persistent?})` (`stores/RLG/module-dialog-store.js`); Host global in `MainLayout`. Kein neuer Storage-Key, kein Sync.
- **Anbindung:** `open-rlg-module` (Editor: Modultyp + optionales konkretes Modul per ID/Titel; Default Sleep) und `track-sleep` (`openModule`) pausieren die Queue und öffnen den Dialog; `RLGModuleDialog` meldet `hide`, dann setzt `resumeQueue()` die Queue fort. ID gewinnt, Typ ist Fallback. Timer bewusst nicht als Dialog, weil Schließen das Modul unmountet und den Worker beendet.

---

## 12. Skilltree & Skills (gekoppelt)

> Der Skilltree ist die Bearbeitungs- und Trainingsfläche; „Skills" ist die
> **read-only Aggregat-Ansicht** derselben Knoten über alle Trees. Es gibt
> keinen zweiten Skill-Speicher: Die Skills-Seite liest nur `hgc-skilltrees`
> (+ Seeds) und schreibt nichts.

### 12.1 Bausteine
- **Seiten:** `/skill-tree` (+ Aliase `skill-trees`, `skilltree`, `skilltrees`; `pages/SkillTreePage.vue`), `/skill-tree/manage` (`SkillTreesPage.vue`), `/skill-tree/focus` (`SkillTreeFocusPage.vue`), `/skills` (`SkillsPage.vue`, ohne Navigations-Eintrag; Einstieg über die Bibliothek).
- **Hervorhebungsfilter & Auswahl (19.12.2026, SkillTree):** `flowNodes()` nimmt den ausgewählten Node (`selectedNode`/`zoomFocusNodeId`) vom `skill-heat`-Class und den Heat-Style-Variablen aus; Glow/Fade/Ring wirken nur auf nicht ausgewählte Skills, der ausgewählte zeigt normale State-/Selected-Optik.
- **Kanten-Hover-Bubble (22.12.2026):** Die 3-Punkte-Bubble auf Verbindungslinien bleibt nur sichtbar, solange der Zeiger über Linie/Bubble ist; Pointerleave/Window-Blur räumen ausstehende Hover-Frames und die Bubble auf. Bei offenem Kantenmenü sind Button, Position und Linie eingefroren; über der Bubble wird nie auf eine parallele Kante umgeschaltet.
- **VueFlow-Drag-Performance (22.12.2026, SkillTree):** Während Node-Drags pausieren Node-Animationen (`is-vueflow-interacting`), Positionen werden in-place aktualisiert (kein `flowEdges`-Neuaufbau), Auswahlmodus fällt erst beim Drag-Stop aus, `saveSkillTree` läuft 180 ms entprellt mit Flush bei Drag-Stop/Unmount/`beforeunload` (Abort bei Pointer-Cancel/Blur). Live-Test offen.
- **Canvas:** `components/skilltree/SkillTree.vue` (Vue Flow) mit `SkillNode`/`SkillOrb`/`SkillEdge`, Detail-Panel und Werkzeugen; Bibliothek/Verwaltung `SkillTreeManager.vue` + rekursiv `SkillTreeManagerNode.vue` (visuelle Listen-Hierarchie via `utils/skilltree/treeHierarchy.js`: Drag nistet unter Trees, obere Zeilenhälfte sortiert Geschwister, ausgeklappte Kindliste nimmt Kinder auf, eingeklappt kein Drop-Ziel; Chevron im Edit an allen, sonst nur mit Kindern; Expansion nur in der Sitzung), Fokus-Karten `SkillTreeMiniView.vue`.
- **Skills-Ansicht:** `SkillList.vue` (Suche, Tastatur, „heute trainiert"), `SkillDetailBadges.vue`, `SkillDetailText.vue`, `SkillProgressBars.vue`, Cover über `SkillNode`.
- **Daten:** `hgc-skilltrees` (`stores/skilltree/skilltree-store.js`, Schema 3: `trees` mit Nodes/Edges/Composition, `collapsedNodes`, pro Tree `updatedAt`/`contentHash`; Seed-Merge + idempotente v2/legacy-Migration in `migrateState()`, Per-Tree-API `loadTree`/`saveTree`/`mergeTree`) und `hgc-skilltree-settings` (`stores/skilltree/settings-store.js`: aktiver Tree, `customSkillTrees`, `skillTreeVisualParents` (`{childId: parentId}` rein visuell), `removedSeedTrees` (Seed-Tombstones), Titel/Reihenfolge/Sichtbarkeit, Anzeige-Optionen, Fokus-Slots, Tracking-Raten, Playlist-Staging). Beide im Sync + Fullbackup.
- **Titelbaum-Ansicht:** Export-Dialog in `components/skilltree/SkillTree.vue` → „Titelbaum anzeigen“ öffnet `DialogShell` mit `BtnTabs` „Eingeblendet/Alle“ und readonly-JSON-Feld (`{title, children}` rekursiv, ohne IDs/Inhalte/Export). Quelle: `allSkillTrees` + `skillTreeVisualParents`, Sortierung/Pins via `sortTreeVisualEntries` + `buildTreeVisualForest` (`utils/skilltree/treeHierarchy.js`); „Alle“ enthält ausgeblendete Trees, „Eingeblendet“ rückt Kinder versteckter Eltern hoch.
- **Katalog:** `data/skilltree/catalog.js` – `buildSkillTreeCatalog()` merged `seedSkillTrees` (minus `removedSeedTrees`-Tombstones) + `customSkillTrees` und wendet `skillTreeTitles`/`skillTreeOrder` an; Seed-IDs bleiben generell reserviert (auch gelöschte) für neue Trees; `skillTreeDesigns` = Modern/Fantasy/Arcane.

### 12.2 Datenfluss
1. **Quelle:** Gespeicherter Tree (`skillTreeStore.getSkillTree(treeId)`) → sonst Seed (`seedSkillTrees[treeId]`). Gespeicherte Nodes tragen ihre Felder unter `data`, Seeds flach (`node.data ?? node`).
2. **Skills-Seite:** Pro Tree nur `type === 'skill'` → nach `title` (case-insensitiv) gruppiert = **ein** Listeneintrag mit `occurrences[{treeId,nodeId}]` und `treeTitles`; Sortierung A–Z. Tree-Filter reduziert auf einen Tree, „Alle Skills" zeigt das Aggregat.
3. **Auswahl:** `?tree=&skill=` wählt die Occurrence; Duplikat-Chips wechseln den Tree; „Im Skilltree öffnen" → `/skill-tree?tree=&node=`. Kein Schreibpfad auf der Seite.
4. **Training (read-only):** „heute trainiert" liest `hgc-workout-statistics` (Einträge `type:'skill'` mit `skillRef {treeId,nodeId}` → `count`/`minutes`/`workoutMinutes`).

### 12.3 Buchung & Punkte (Details §2)
- Tracking (Log-Menü, Skill-Video, Builder) → `services/tracking/trackSkillProgress.js` → Mastery/XP/State am Node in `hgc-skilltrees` + Statistik-Eintrag in `hgc-workout-statistics`.
- Charakterpunkte werden **abgeleitet** (Stufen × Tree-Leitwert/Override, `utils/skilltree/skillPoints.js`); Profil und Statistik lesen live, keine zweite Speicherung.
- Skill-XP = Wissen (0–3.000), Skill-Mastery = Umsetzung (0–10.000); Level abgeleitet.

### 12.4 Abgrenzung / bekannte Punkte
- Kein eigener Skill-Store für die Skills-Seite; gleiche Titel in mehreren Trees werden **nicht** zusammengeführt, sondern als Occurrences gezeigt.
- Seeds werden von der Skills-Seite nie geschrieben; Änderungen bleiben im Tree (Editor) bzw. im Tracking.
- **Node-Zwischenablage (14.12.2026):** `services/skilltree/skillClipboardService.js` (`hgc-skilltree-clipboard`, v2 `nodes[]`, liest v1 `node`). `SkillTree.copySelectedNodes` (Strg/Cmd+C): `getSelectedNodes` vor `selectedNode`, ohne Auswahl keine Kopie. `SkillTree.pasteSkill` (Strg/Cmd+V, nur Edit): neue IDs, Gruppe am Viewport-Mittelpunkt, `embeddedTreeId` entfernt, `syncSkillSources`, keine Kanten. Nicht kopierbar: `subtreeFrame`/`subtreeCard` und Nodes mit `embeddedTreeId`. Eingabefelder/Dialoge/Textauswahl behalten die Browser-Shortcuts.
- **Teleport einfügen (22.12.2026):** `SkillTree.pasteTeleportSkills` über `+`-Menü unter „Einfügen“: liest denselben Clipboard-State (`nodes[]`, `sourceTreeId`), filtert `type: 'skill'`, erzeugt Teleport-Nodes mit `treeId`/`nodeId`/Snapshot und gruppiertem Offset am Viewport-Mittelpunkt; mehrere Skills und Tree-Wechsel möglich, Nicht-Skills/fehlender Quell-Tree werden übersprungen.
- **Per-Tree-Granularität (Phase 1):** Der lokale Speicher bleibt ein Objekt unter `hgc-skilltrees`; `loadTree`/`saveTree`/`removeTree`/`getTreeMeta` arbeiten auf einem Tree, `mergeTree` nutzt den Dreier-Merge mit den Tree-Stempeln. Der Sync-Transport ist weiter Whole-Store; Step 2 bringt DB-Chunks/Manifest.
- Video-Identität/Dedupe von Skill-Inhalten liegt in §9.7 (Video-Identity), nicht hier.


