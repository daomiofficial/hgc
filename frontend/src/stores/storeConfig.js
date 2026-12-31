/**
 * -------------------------------------------------------------------------
 * Config Store
 *
 * Beschreibung:
 * Verwaltet die zentralen Anwendungseinstellungen.
 *
 * Dieser Store enthält:
 * - load, save & reset store
 * - application configuration
 * -------------------------------------------------------------------------
 */

import {defineStore} from 'pinia'
import {computed, reactive, ref, watch} from 'vue'
import {getCssVar, setCssVar} from "quasar";
// TODO Dark/Light getrennt: Dark wieder importieren, wenn der zweite Modus aktiv wird.

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {DEFAULT_QUICK_ACCESS_ITEMS, normalizeQuickAccessItems} from '@/data/quickAccessTools'
import {storageService} from '@/services/storage/storageService'
import {headerGradientIds, resolveHeaderGradient} from '@/data/headerGradients'
import {normalizeHeaderModeId} from '@/data/headerModes'
import {headerDesignIds} from '@/data/headerDesigns'
import {DEFAULT_MUSIC_COVER_ASPECT} from '@/data/musicCoverAspects'
import {videoCategories} from '@/data/workout/videoCategories'
import {
  DEFAULT_MUSIC_ARTIST_SOURCE,
  DEFAULT_MUSIC_THIRD_LINE_SOURCE,
  DEFAULT_MUSIC_TITLE_SOURCE,
  normalizeMusicArtistSource,
  normalizeMusicThirdLineSource,
  normalizeMusicTitleSource
} from '@/utils/musicUtils'
import {
  CHAT_BUBBLE_DESIGN_IDS,
  DEFAULT_CHAT_BUBBLE_DESIGN,
  DEFAULT_CHAT_BUBBLE_FRIEND_COLOR
} from '@/data/challenges/chatBubbleDesigns'
import {
  DEFAULT_QUESTLINE_SOUND_VOLUME
} from '@/data/questlines/questlineSounds'
import {
  DEFAULT_PRIMARY_DARK,
  defaultPrimaryLight
} from '@/data/themeColors'
import {
  normalizeSleepCustomPhases,
  normalizeSleepHiddenPhases,
  normalizeSleepPhaseOverrides
} from '@/services/sleep/sleepPresencePhases'
import {normalizeDayDataLocation} from '@/services/sky/dayDataService'

export const useStoreConfig = defineStore(
  'storeConfig',
  () => {

    // region STATE
    const defaults = {
      cookiesAccepted: false,
      darkmodeActive: true, // true = dark, false = light, null = system
      headerMode: 'auto', // auto | hidden | pinned | scroll (data/headerModes.js)
      headerDesign: 'default', // data/headerDesigns.js
      backgroundStars: 'overlay',

      // colouring: Primärfarbe pro Modus. Secondary/Accent werden daraus
      // abgeleitet (color-mix), deshalb gibt es dort keine eigenen Werte.
      colorPrimaryDark: DEFAULT_PRIMARY_DARK,
      colorPrimaryLight: defaultPrimaryLight(),
      headerGradient: 'glow', // 'solid' | 'depth' | 'glow' | 'edge' | 'diagonal'
      // colorBackground: getCssVar('accent'),

      // Buff-Animationen global aktivieren (nur Buffs, nicht XP/Mastery/
      // Level-Up usw.); Default aus, muss bewusst eingeschaltet werden.
      buffAnimationsEnabled: false,

      // Workout Builder: Follow-along-Videos automatisch live tracken
      // (Minuten zählen/Buffs); Default an, bewusst deaktivieren.
      autoTrackFollowAlong: true,
      autoTrackFollowAlongMigrated: 0,

      // Globales Buff-Fenster (HUD unten rechts) anzeigen. Die Buff-
      // Animationen laufen unabhängig davon; gerätespezifische UI-Präferenz.
      showBuffWindow: true,

      // Buff-Animationen: über dem Header zeichnen und gemeinsame Vignette
      // (schwarzer Hintergrund) für die Test-Ansicht auf /buffs.
      animationOverHeader: false,
      vignetteEnabled: false,

      // Workout-Builder-Playlist: Checkbox-/Status-Spalte anzeigen.
      // Globale UI-Präferenz (gerätespezifisch, kein Sync).
      showPlaylistCheckboxes: true,

      // Workout Builder: Tag-Chips in Playlist- und Library-Einträgen.
      showPlaylistTags: true,

      // Workout Builder: Description in Playlist- und Library-Einträgen.
      showPlaylistDescription: true,

      // Workout Builder: Library-Spalte eingeklappt?
      // null = noch keine User-Entscheidung (Default: Desktop aus,
      // Android/Mobile ein). true/false = bewusste Wahl, bleibt erhalten.
      workoutLibraryCollapsed: null,

      // Workout Builder: Sections ein-/ausgeklappt (gerätespezifisch,
      // kein Sync). Default jeweils aufgeklappt.
      workoutTemplatesExpanded: true,
      workoutFiltersExpanded: true,
      videoLibraryFiltersExpanded: true,
      musicLibraryFiltersExpanded: true,
      sourcesFiltersExpanded: true,

      // Globale Standard-Lautstärke (0–1) für alle Medien-Player.
      // Startwert 50 %, Änderungen werden sofort übernommen.
      volume: 0.5,

      // Design des CounterPopup (Zahlen-Picker): 1 = klassisch,
      // 2 = Stepper-Reihe (−5 − + +5). Gerätespezifisch.
      counterPopupVersion: 1,

      // Music-Page: Cover-Format (1:1 Default, 'auto', 16:9, 4:3, 3:2, 9:16).
      musicCoverAspect: DEFAULT_MUSIC_COVER_ASPECT,

      // Music-Page: Cover-Größe (Design A–C, Default B = bisherige 380 px).
      musicCoverSize: 'b',

      // Music-Page: Legacy-Preset (nur noch für alte Configs; die Seite ist
      // randlos ohne Karte/Kopf).
      musicPageDesign: 'no-header',

      // Music-Page: Legacy-Karten-Toggle (nicht mehr in der UI).
      musicPageCard: false,

      // Music-Page: Cover/Video-BtnTabs über dem Cover – 'both' (Icons + Labels,
      // Default), 'labels' (nur Labels) oder 'icons' (nur Icons).
      musicPageMediaTabStyle: 'both',

      // Music-Page: deaktivierter Video-Tab (kein Video verknüpft) –
      // 'strike' (Default: „Video“ durchgestrichen) oder 'no-video' („Kein Video“).
      musicPageMediaTabDisabledStyle: 'strike',

      // Musikbibliothek: Breite des Ordnerbaums links (px), per Trenner ziehbar.
      musicFolderWidth: 210,

      // Musikbibliothek: Seite breit (WrapperCard width="full") statt 800 px.
      musicLibraryWide: false,

      // Bibliotheks-Player-Verhalten: false = neuer Start ersetzt den einen
      // Player, true = jeder Start öffnet einen zusätzlichen Layer-Player
      // (Audio: Stapel unten mittig, Video: Mini-Player-Reihe unten rechts).
      // Gerätespezifisch, kein Sync.
      musicLibraryMultiPlayer: false,
      videoLibraryMultiPlayer: false,

      // Video-/Sources-Bibliothek: schmale (800 px) ↔ weite Ansicht.
      videoLibraryWide: false,
      sourcesLibraryWide: false,

      // Maps-Tool: schmale (800 px) ↔ weite Kartenansicht.
      mapsWide: false,

      // Maps-Tool: Anzeigemodus (standard | terrain | dark).
      mapsDisplayMode: 'standard',

      // Maps-Tool: Darstellung der Kartenfläche (Prozent / Boolean).
      mapsCanvasOpacity: 100,
      mapsCanvasBrightness: 100,
      mapsCanvasInvert: false,
      mapsNodeZoomPercent: 100,

      // Video-/Sources-Bibliothek: Baum-Breite (0 = automatisch ein Drittel)
      // für Schmal- und Breit-Modus (pro Gerät).
      videoLibraryFolderWidth: 0,
      videoLibraryWideWidth: 0,
      sourcesLibraryFolderWidth: 0,
      sourcesLibraryWideWidth: 0,

      // Musikbibliothek: Ordnerbaum-Breite im Breit-Modus (px, 0 = auto 1/3).
      musicLibraryWideWidth: 0,

      // Musikbibliothek/Player: zuletzt geöffnete Playlist (pro Gerät).
      musicLastPlaylistId: '',

      // Musikbibliothek: zuletzt offener Tab ('tracks' | 'playlists', pro Gerät).
      musicLibraryTab: 'tracks',

      // Bibliotheks-Listen (Musik/Video/Sources): 'standard' = mit Tags,
      // 'compact' = ohne Tag-Zeile, engere Zeilen (pro Gerät).
      libraryListView: 'compact',

      // Musikbibliothek: zwei Titel pro Zeile statt einem (gerätespezifisch,
      // Default aus). Ab ≤600 px fällt die Liste auf eine Spalte zurück.
      musicLibraryTwoPerRow: false,

      // Musikbibliothek: in der 2er-Ansicht die linke Spalte horizontal
      // spiegeln (nur wirksam mit musicLibraryTwoPerRow; Default aus).
      musicLibraryMirrorLeftColumn: false,

      // Video-/Sources-Bibliothek: generische 2-pro-Zeile-Optionen
      // (Musik nutzt weiter die musicLibrary*-Keys).
      libraryListTwoPerRow: false,
      libraryListMirrorLeftColumn: false,

      // Listen-Infos neben dem Thumbnail: 'top' (Default) oder 'center'.
      libraryListInfoAlign: 'top',

      // Bibliotheks-Listen: automatisch zum aktiven/ausgewählten Eintrag
      // springen (Default aus = Liste zeigt immer ihren Anfang).
      libraryListAutoJump: false,

      // Bewertung über die Sterne automatisch in lokale Audiodateien
      // schreiben (Default aus; Gerätespezifisch, kein Sync).
      autoWriteRatingToFile: false,

      // Video-Liste: lokale Badges als Text-Badge (Default) oder nur Icon.
      libraryListLocalBadgeIcon: false,

      // Musik-Seite: bevorzugte Bühne ('cover' | 'video'). Global für die
      // Music-Page; betrifft nur Titel mit Videoquelle.
      musicPreferredMedia: 'cover',

      // Beim Wechsel Audio ↔ Video: 'continue' = gleiche Sekunde,
      // 'restart' = beide starten von vorn.
      musicMediaSwitchMode: 'continue',

      // Video Library: nach dem Anlegen passenden Tree-Eintrag wählen und
      // die Liste zum neuen Video scrollen (gerätespezifisch, Default an).
      videoLibraryAutoJump: true,

      // Video Library: Verhalten nach dem Anlegen eines neuen Videos:
      // 'jump' = Tree + Scroll zur Zeile | 'newest-top' = Sortierung neueste
      // oben + Listenanfang | 'off' = nichts tun (gerätespezifisch).
      videoLibraryNewVideoMode: 'jump',

      // Video Library: Standard-Kategorie beim Laden: 'ALL', 'auto' (startet
      // mit ALL, merkt sich danach die letzte Wahl) oder eine Kategorie.
      videoLibraryDefaultCategory: 'ALL',

      // Video-Player-Vollbild: Rahmenfarbe (Default borderless).
      videoPlayerFullscreenBorder: 'none',

      // Video-Player-Overlay: Toolbar-Umfang ('compact' = Optionen im
      // Burger-Menü, 'full' = alle Buttons direkt im Overlay) und Zeilen
      // der vollen Toolbar ('one' | 'two'; Default kompakt + eine Zeile).
      videoPlayerToolbarMode: 'compact',
      videoPlayerToolbarRows: 'one',

      // Lokales Auto-Backup (FSA, gerätespezifisch, Default aus).
      localAutoBackupEnabled: false,
      localAutoBackupInterval: '15m',
      localAutoBackupKeep: 5,

      // Auto-Sync to Local (Stufe 2, vorerst Platzhalter; Default aus).
      localAutoSyncEnabled: false,
      localAutoSyncInterval: '15m',

      // Storyline: gezogene Höhe des Eingabebereichs (px); 0 = natürliche
      // Höhe. hgc-config ist bewusst nicht im Sync → gilt pro Gerät.
      storylineComposerHeight: 0,

      // Storyline-Header: angezeigtes Titel-Label (0 Storyline, 1 Konsole,
      // 2 Console) – Klick auf den Titel schaltet weiter, pro Gerät.
      storylineTitleIndex: 0,

      // Skilltree-Bibliotheksmenü: zuletzt gesetzte Breite (px, 0 = 320).
      // Gerätespezifisch, nur im „Reihenfolge bearbeiten“-Modus änderbar.
      skillTreeMenuWidth: 0,

      // Skilltree-Bibliotheksmenü: Drag-/Reihenfolge-Modus (Lock offen).
      // Gerätespezifisch, steuert auch Resize + Breiten-Chevron.
      skillTreeDragUnlocked: false,

      // Menü-Design für `QMenuWrapper` (app-weit): 'default' | 'dark'.
      menuDesign: 'default',

      // Narrator: Peek-Stufe (flache Leiste unten) zuletzt genutzt?
      // Gerätespezifisch, kein Sync – gilt für neue Questlines/Reloads.
      questlineNarratorPeek: false,

      // Musikbibliothek: optionaler YouTube-Data-API-Key für den
      // Playlist-Import (gerätespezifisch, kein Sync, nie im Backup nötig).
      youtubeApiKey: '',

      // Design-Test (Demo-Seite): gewähltes Demo-Design.
      // 'default' | 'modern' | 'card' – gerätespezifisch, kein Sync.
      designTestMode: 'default',

      // Design-Test (Demo-Seite): Schrift-Stack der Testseite.
      // 'auto' = Design-Default (Karte: Georgia, sonst Roboto),
      // dazu 'serif' | 'sans' | 'humanist' | 'mono'.
      // Gerätespezifisch, kein Sync.
      designTestFont: 'auto',

      // Design-Test (Demo-Seite), nur im Modern-Modus: Listen-Design.
      // 'a' = bisherige Liste (graue Ränder/Trenner), 'b' = rahmenlos
      // mit Licht von oben, 'c' = Licht von rechts, 'd' = von unten,
      // 'e' = von links. Gerätespezifisch, kein Sync.
      designTestList: 'b',

      // Audio-Player (Overlay): Rand-Design.
      // 'fade' = Bloom + Transparenzverlauf (Default), 'soft' = leichter
      // Verlauf, 'classic' = runde Kante ohne Maske.
      audioPlayerEdge: 'fade',

      // Audio-Player (Overlay): Ansicht – 'full' = zwei Zeilen (A),
      // 'small' = eine Zeile (C), 'mini' = eingeklappt (B).
      audioPlayerView: 'full',

      // Audio-Player (Overlay): Ansichts-Animation – 'a' = Karte morpht per
      // FLIP (Inhalt skaliert mit + Fade), 'b' = nur die Section-Hülle/Rahmen
      // morphe, Toolbar schaltet sofort um und blendet auf, 'c' = Kartenfenster
      // wächst/schrumpft per Width/Height/Radius, Toolbar bleibt unscaled im
      // Zielmaß und wird beschnitten (Content-Fade).
      audioPlayerAnimation: 'a',

      // Audio-Player: DJ-Mode (Fine-Tune-Overlay + Live-Waveform). Default aus.
      audioPlayerDjMode: false,

      // Audio-Player: DJ-Overlay-Waveformmodell
      // ('line' = Linie, 'mirror' = gespiegelt, 'bars' = Frequenzbalken,
      // 'pulse' = Punkte).
      audioPlayerDjCanvas: 'line',

      // Audio-Player: DJ-Overlay-Verlaufsmodell
      // ('waterfall' = scrollender Wasserfall, 'spectrogram' = gespiegeltes
      // Spektrogramm um die Mittellinie).
      audioPlayerDjHistoryModel: 'waterfall',

      // Audio-Player: Auflösung für Wasserfall/Spektrogramm im DJ-Overlay
      // ('low' = Default, 'high', 'ultra').
      audioPlayerDjHistoryResolution: 'low',

      // Audio-Player: 3D-Perspektive-Modell
      // ('mono' = Frequenz links→rechts, 'stereo' = links/rechts Kanal,
      // tiefe Frequenzen mittig nach außen gespiegelt).
      audioPlayerDjPerspectiveModel: 'mono',

      // Audio-Player: Farben der 3D-Perspektive
      // ('primary' = Primary-Farbe wie Wasserfall, 'spectrogram' = Heatmap).
      audioPlayerDjPerspectiveColor: 'primary',

      // Audio-Player: DJ-Overlay-Größe/Position (0 = Default/auto, Reset per
      // Doppelklick auf Ecke/Kante setzt alle vier auf 0).
      audioPlayerDjOverlayWidth: 0,
      audioPlayerDjOverlayHeight: 0,
      audioPlayerDjOverlayOffsetX: 0,
      audioPlayerDjOverlayOffsetY: 0,

      // Musikbibliothek/Player: Quelle für Titel und Interpret.
      // 'title'/'artist' = Metadaten, fileName* = Teile des Dateinamens.
      // Gerätespezifische UI-Präferenzen.
      musicTitleSource: DEFAULT_MUSIC_TITLE_SOURCE,
      musicArtistSource: DEFAULT_MUSIC_ARTIST_SOURCE,
      musicThirdLineSource: DEFAULT_MUSIC_THIRD_LINE_SOURCE,
      // Nur relevant, wenn eine Dateiname-Quelle gewählt ist.
      musicFileNameWithExtension: false,

      // Freunde-Chat: Bubble-Design (gerätespezifische UI-Präferenz).
      chatBubbleDesign: DEFAULT_CHAT_BUBBLE_DESIGN,
      chatBubbleOwnColor: getCssVar('primary'),
      chatBubbleFriendColor: DEFAULT_CHAT_BUBBLE_FRIEND_COLOR,

      // Chatfenster halbtransparent, damit die Sterne im Overlay-Modus
      // durchscheinen. false = solide Fläche (Default, weniger ablenkend).
      chatBackgroundTransparent: false,
      chatTransparencyDefaultVersion: 1,

      // Ungelesen-Badges: Chatliste, Freunde-Button, Settings-Button.
      unreadBadgeChat: true,
      unreadBadgeFriends: true,
      unreadBadgeSettings: false,

      // Storyline: RLG-Statusbalken als eigene Karten über der Storyline.
      showStorylineStatusBars: false,

      // Storyline: angepinnte Befehle (erscheinen oben in der Liste).
      storylinePinnedCommands: [],

      // OS-Benachrichtigung bei neuen Chat-Nachrichten (Default aus).
      chatMessageNotifications: false,

      // Questline-Narrator: globale Lautstärke für Next-Sound und
      // Background Music; die Sounds selbst liegen pro Questline.
      questlineSoundVolume: DEFAULT_QUESTLINE_SOUND_VOLUME,

      // Questline-Narrator: true = modaler Vordergrund-Dialog (Seite
      // blockiert), false = schwebender Dialog (Default, Seite bleibt
      // bedienbar).
      questlineDialogModal: false,
      // Einmalige Migration: Der erste Default war modal und wurde bereits
      // gespeichert; 0 = noch nicht auf den neuen Default korrigiert.
      questlineDialogModalMigrated: 0,

      // Anzahl der dynamischen Vorschläge im Narrator (1–5, Default 3).
      questlineSuggestionCount: 3,

      // RLG: zuletzt aktive Seite (0 = links, 1 = Mitte, 2 = rechts).
      // Gerätespezifische UI-Präferenz, bewusst nicht im Sync.
      rlgActivePage: 1,

      // Sleep-Tracker: Anzeige-Zeitraum in Tagen (3/7/14/30), gerätespezifisch.
      sleepRangeDays: 3,

      // Sleep-Modul: zuletzt aktiver Tab (Sleep/Wake), gerätespezifisch.
      sleepActiveTab: 'sleep',

      // Tagesdaten im Sleep-Modul: Expansion-Zustand + Standort (nur lokal,
      // kein Sync/Server). dayDataLocation = {latitude, longitude} | null.
      dayDataOpen: false,
      dayDataLocation: null,

      // Sleep-Statistiken: alte Kachel-Chips zusätzlich oberhalb der
      // aufklappbaren Liste anzeigen (Referenz-UI, Default aus).
      sleepShowStatChips: false,

      // Sleep-Statistiken: Einklapp-Zustand je Tab (Default zu), Gerät.
      sleepStatsSleepOpen: false,
      sleepStatsWakeOpen: false,

      // Sleep-Schnellmenü: Vorschlagszeiten auf 30/15 Minuten runden
      // (0 = frei), gerätespezifisch, kein Sync.
      sleepQuickRoundMinutes: 30,

      // Sleep-Tracker: lokale Präsenz-Statistik (15-Minuten-Slots mit
      // Präsenz-Grad 0/1/2, rollierend 35 Tage). Gerätespezifisch, Default
      // aus, kein Sync; das Ausschalten löscht die gesammelten Tage
      // (services/sleep/sleepPresence.js).
      sleepPresenceEnabled: false,
      sleepPresenceDays: [],

      // Präsenzrhythmus: lokale Schlafphasen-Vorschläge (nur Gerät, kein
      // Sync). Overrides = verschobene Lücken-Vorschläge (`gap:<start>`),
      // CustomPhases = per Doppel-Tap ins Leere erzeugte 1,5-h-Fenster,
      // HiddenPhases = per Rechtsklick gelöschte Vorschlags-IDs.
      sleepPresencePhaseOverrides: {},
      sleepPresenceCustomPhases: [],
      sleepPresenceHiddenPhases: [],

      // Datums-/Zeit-Picker (QDatePickerWrapper/QTimePickerWrapper):
      // zuletzt genutzte Ansicht, gerätespezifisch, kein Sync.
      datePickerView: 'week',
      timePickerView: 'clock',

      // Lifestyle-Menü: Dev-Tools (u. a. Questlines) einblenden.
      // Gerätespezifisch, Default = User-View.
      showDevTools: false,

      // Lifestyle-Menü: Toolbar-Zeile (Musik/Videos/Einstellungen)
      // unten (Footer, Default) oder oben (Header).
      lifestyleToolbarTop: false,

      // Quick-Access-Toolbar: aktive Einträge (Default Musik + Videos) und
      // Labels an/aus (Icon-only).
      quickAccessItems: {...DEFAULT_QUICK_ACCESS_ITEMS},
      quickAccessLabels: true,

      // Bibliothekssuche: Quellen-Toggles (gerätespezifisch).
      librarySearchSources: {
        trees: true,
        skills: true,
        contents: false,
        hidden: false
      },

      // Quellen: Link nur über den Verweis-Button öffnen (Default aus =
      // ganzer Listeneintrag klickbar). Gerätespezifisch, kein Sync.
      sourcesLinkOnlyByButton: false,

      // Bibliotheks-Eintragsdialog (Ansicht): pro Metafeld ein-/ausblenden.
      // Gerätespezifisch, kein Sync. Fehlende/neue Felder sind sichtbar.
      libraryEntryFieldVisibility: {},
    }

    const settings = reactive({...defaults})

    /*
     * Laufzeit-Vollbild (App-Button oder F11). Bewusst NICHT in `settings`:
     * Der Zustand gehört nicht in Config-Backup/-Sync und darf nach einem
     * Neustart nicht als „noch im Vollbild" geladen werden. `useWebsiteFullscreen`
     * setzt ihn; Header, Settings und Player lesen ihn reaktiv.
     */
    const fullscreen = ref(false)

    function setFullscreen(value) {
      fullscreen.value = Boolean(value)
    }

    // Vorerst immer die Light-Primärfarbe als globale Basis.
    // TODO Dark/Light getrennt: wieder nach aktivem Modus unterscheiden.
    const activeColorPrimary = computed(() => (
      settings.colorPrimaryLight
      // settings.darkmodeActive === null
      //   ? Dark.isActive
      //   : settings.darkmodeActive
      //   ? settings.colorPrimaryDark
      //   : settings.colorPrimaryLight
    ))
    // endregion STATE


    // region FUNCTIONS

    async function loadStore() {
      const saved = await storageService.load(STORAGE_KEYS.config)

      if (!saved) {
        applyColors()
        return
      }

      Object.assign(
        settings,
        defaults,
        saved
      )

      // Dark ist der Auslieferungs-Default; nur echte Boolean/null-Werte
      // (Nutzerwahl oder System) dürfen ihn überschreiben.
      if (
        typeof settings.darkmodeActive !== 'boolean' &&
        settings.darkmodeActive !== null
      ) {
        settings.darkmodeActive = defaults.darkmodeActive
      }

      const searchSources = settings.librarySearchSources
      settings.librarySearchSources = {
        trees: searchSources?.trees !== false,
        skills: searchSources?.skills !== false,
        contents: searchSources?.contents === true,
        hidden: searchSources?.hidden === true
      }

      // Quellen: Verweis-Button erzwingen (Default aus).
      settings.sourcesLinkOnlyByButton =
        settings.sourcesLinkOnlyByButton === true

      // Altbestand: eine gemeinsame `colorPrimary` → beide Modi übernehmen,
      // solange dort noch kein eigener Wert liegt. Danach entfällt das Feld.
      const legacyPrimary = typeof saved.colorPrimary === 'string'
        ? saved.colorPrimary.trim()
        : ''

      if (legacyPrimary) {
        if (!saved.colorPrimaryDark) {
          settings.colorPrimaryDark = legacyPrimary
        }

        if (!saved.colorPrimaryLight) {
          settings.colorPrimaryLight = legacyPrimary
        }
      }

      delete settings.colorPrimary

      // Altbestand: `headerGradient` war ein Boolean (true = Verlauf).
      // Jetzt eine Preset-ID – unbekannte Werte fallen auf 'solid'.
      if (
        typeof settings.headerGradient !== 'string' ||
        !headerGradientIds.includes(settings.headerGradient)
      ) {
        settings.headerGradient = settings.headerGradient === true
          ? 'depth'
          : settings.headerGradient === false
            ? 'solid'
            : defaults.headerGradient
      }

      // Vorerst eine gemeinsame Primärfarbe; Dark/Light getrennt ist deaktiviert.
      // TODO Dark/Light: hier nicht auf 'single' zwingen, sondern Modus laden.

      // Altbestand: `revealLayoutHeader` (Boolean) → `headerMode`.
      // Nur wenn noch keine Mode gespeichert ist; `normal` aus früheren
      // Versionen wird auf den neuen Default `auto` abgebildet.
      settings.headerMode = settings.headerMode == null &&
        settings.revealLayoutHeader === true
        ? 'scroll'
        : normalizeHeaderModeId(settings.headerMode)

      // Music-Page: Legacy-Layout-Preset + Karten-Toggle (alte Configs).
      if (!['default', 'no-header', 'fullscreen'].includes(settings.musicPageDesign)) {
        settings.musicPageDesign = 'no-header'
      }

      if (typeof settings.musicPageCard !== 'boolean') {
        settings.musicPageCard = false
      }

      settings.musicPageMediaTabStyle = ['both', 'labels', 'icons'].includes(
        settings.musicPageMediaTabStyle
      )
        ? settings.musicPageMediaTabStyle
        : 'both'

      settings.musicPageMediaTabDisabledStyle = ['strike', 'no-video'].includes(
        settings.musicPageMediaTabDisabledStyle
      )
        ? settings.musicPageMediaTabDisabledStyle
        : 'strike'

      if (!['a', 'b', 'c'].includes(settings.musicCoverSize)) {
        settings.musicCoverSize = 'b'
      }

      // Musikbibliothek: Ordnerbaum-Breite (140–420 px), 0 = automatisch 1/3.
      const folderWidth = Number(settings.musicFolderWidth)
      settings.musicFolderWidth = Number.isFinite(folderWidth) && folderWidth > 0
        ? Math.min(420, Math.max(140, Math.round(folderWidth)))
        : 0

      // Musikbibliothek: breite Seite (Default schmal).
      settings.musicLibraryWide = settings.musicLibraryWide === true
      settings.videoLibraryWide = settings.videoLibraryWide === true
      settings.musicLibraryMultiPlayer = settings.musicLibraryMultiPlayer === true
      settings.videoLibraryMultiPlayer = settings.videoLibraryMultiPlayer === true
      settings.sourcesLibraryWide = settings.sourcesLibraryWide === true
      settings.mapsWide = settings.mapsWide === true
      settings.mapsDisplayMode = ['standard', 'terrain', 'dark'].includes(
        settings.mapsDisplayMode
      )
        ? settings.mapsDisplayMode
        : 'standard'

      const mapsCanvasOpacity = Number(settings.mapsCanvasOpacity)
      settings.mapsCanvasOpacity = Number.isFinite(mapsCanvasOpacity)
        ? Math.min(100, Math.max(0, Math.round(mapsCanvasOpacity)))
        : 100

      const mapsCanvasBrightness = Number(settings.mapsCanvasBrightness)
      settings.mapsCanvasBrightness = Number.isFinite(mapsCanvasBrightness)
        ? Math.min(150, Math.max(20, Math.round(mapsCanvasBrightness)))
        : 100

      settings.mapsCanvasInvert = settings.mapsCanvasInvert === true

      const mapsNodeZoomPercent = Number(settings.mapsNodeZoomPercent)
      settings.mapsNodeZoomPercent = Number.isFinite(mapsNodeZoomPercent)
        ? Math.min(100, Math.max(10, Math.round(mapsNodeZoomPercent)))
        : 100

      // Breit-Modus: gespeicherte Baum-Breite (0 = automatisch ein Drittel).
      const normalizeTreeWidth = value => {
        const width = Number(value)
        return Number.isFinite(width) && width > 0
          ? Math.min(2000, Math.max(200, Math.round(width)))
          : 0
      }

      settings.musicLibraryWideWidth = normalizeTreeWidth(settings.musicLibraryWideWidth)
      settings.videoLibraryFolderWidth = normalizeTreeWidth(settings.videoLibraryFolderWidth)
      settings.videoLibraryWideWidth = normalizeTreeWidth(settings.videoLibraryWideWidth)
      settings.sourcesLibraryFolderWidth = normalizeTreeWidth(settings.sourcesLibraryFolderWidth)
      settings.sourcesLibraryWideWidth = normalizeTreeWidth(settings.sourcesLibraryWideWidth)

      settings.musicLastPlaylistId = typeof settings.musicLastPlaylistId === 'string'
        ? settings.musicLastPlaylistId.trim()
        : ''

      settings.musicLibraryTab =
        settings.musicLibraryTab === 'playlists' ? 'playlists' : 'tracks'

      settings.libraryListView =
        settings.libraryListView === 'standard' ? 'standard' : 'compact'

      settings.quickAccessItems = normalizeQuickAccessItems(settings.quickAccessItems)
      settings.quickAccessLabels = settings.quickAccessLabels !== false

      const rawFieldVisibility = settings.libraryEntryFieldVisibility
      settings.libraryEntryFieldVisibility =
        rawFieldVisibility && typeof rawFieldVisibility === 'object' &&
          !Array.isArray(rawFieldVisibility)
          ? Object.fromEntries(
            Object.entries(rawFieldVisibility)
              .filter(([, value]) => typeof value === 'boolean')
          )
          : {}

      // Musikbibliothek: 2-pro-Zeile + Spiegelung der linken Spalte.
      settings.musicLibraryTwoPerRow = settings.musicLibraryTwoPerRow === true
      settings.musicLibraryMirrorLeftColumn =
        settings.musicLibraryMirrorLeftColumn === true

      // Video-/Sources-Bibliothek: gleiche Optionen, eigene Keys.
      settings.libraryListTwoPerRow = settings.libraryListTwoPerRow === true
      settings.libraryListMirrorLeftColumn =
        settings.libraryListMirrorLeftColumn === true
      settings.libraryListInfoAlign =
        settings.libraryListInfoAlign === 'center' ? 'center' : 'top'
      settings.libraryListAutoJump = settings.libraryListAutoJump === true
      settings.autoWriteRatingToFile = settings.autoWriteRatingToFile === true
      settings.libraryListLocalBadgeIcon = settings.libraryListLocalBadgeIcon === true

      settings.musicPreferredMedia =
        settings.musicPreferredMedia === 'video' ? 'video' : 'cover'

      settings.musicMediaSwitchMode =
        settings.musicMediaSwitchMode === 'restart' ? 'restart' : 'continue'

      settings.videoLibraryAutoJump = settings.videoLibraryAutoJump !== false

      settings.videoLibraryNewVideoMode = [
        'jump',
        'newest-top',
        'off'
      ].includes(settings.videoLibraryNewVideoMode)
        ? settings.videoLibraryNewVideoMode
        : (settings.videoLibraryAutoJump === false ? 'off' : 'jump')

      settings.videoLibraryDefaultCategory = [
        'ALL',
        'auto',
        ...videoCategories
      ].includes(settings.videoLibraryDefaultCategory)
        ? settings.videoLibraryDefaultCategory
        : 'ALL'

      settings.videoPlayerFullscreenBorder = [
        'none',
        'original',
        'default',
        'primary',
        'secondary'
      ].includes(settings.videoPlayerFullscreenBorder)
        ? settings.videoPlayerFullscreenBorder
        : 'none'

      settings.videoPlayerToolbarMode = ['compact', 'full'].includes(
        settings.videoPlayerToolbarMode
      )
        ? settings.videoPlayerToolbarMode
        : 'compact'

      settings.videoPlayerToolbarRows = ['one', 'two'].includes(
        settings.videoPlayerToolbarRows
      )
        ? settings.videoPlayerToolbarRows
        : 'one'

      // Lokales Auto-Backup / Auto-Sync to Local: Defaults aus, Werte prüfen.
      settings.localAutoBackupEnabled = settings.localAutoBackupEnabled === true
      settings.localAutoSyncEnabled = settings.localAutoSyncEnabled === true

      const localIntervals = ['5m', '15m', 'hourly', 'daily', 'weekly']
      settings.localAutoBackupInterval = localIntervals.includes(
        settings.localAutoBackupInterval
      )
        ? settings.localAutoBackupInterval
        : '15m'
      settings.localAutoSyncInterval = localIntervals.includes(
        settings.localAutoSyncInterval
      )
        ? settings.localAutoSyncInterval
        : '15m'

      const localKeep = Number(settings.localAutoBackupKeep)
      settings.localAutoBackupKeep = [3, 5, 10].includes(localKeep)
        ? localKeep
        : 5

      // Storyline: Composer-Höhe; 0 = natürlich, sonst 120–900 px.
      const composerHeight = Number(settings.storylineComposerHeight)
      settings.storylineComposerHeight =
        Number.isFinite(composerHeight) && composerHeight > 0
          ? Math.min(900, Math.max(120, Math.round(composerHeight)))
          : 0

      // Storyline-Header: 0 = Storyline, 1 = Konsole, 2 = Console.
      const storylineTitleIndex = Number(settings.storylineTitleIndex)
      settings.storylineTitleIndex = [0, 1, 2].includes(storylineTitleIndex)
        ? storylineTitleIndex
        : 0

      // Skilltree-Menü: Breite (320–640, 0 = Default) und Drag-Modus.
      const skillMenuWidth = Number(settings.skillTreeMenuWidth)
      settings.skillTreeMenuWidth =
        Number.isFinite(skillMenuWidth) && skillMenuWidth > 0
          ? Math.min(640, Math.max(320, Math.round(skillMenuWidth)))
          : 0
      settings.skillTreeDragUnlocked =
        settings.skillTreeDragUnlocked === true

      settings.menuDesign = ['default', 'dark'].includes(settings.menuDesign)
        ? settings.menuDesign
        : 'default'

      // YouTube-API-Key: nur getrimmter String, leer = kein Import möglich.
      settings.youtubeApiKey = typeof settings.youtubeApiKey === 'string'
        ? settings.youtubeApiKey.trim()
        : ''

      // Design-Test: unbekannte/fehlende Werte fallen auf 'default'.
      if (!['default', 'modern', 'card'].includes(settings.designTestMode)) {
        settings.designTestMode = 'default'
      }

      // Design-Test: 'auto' ist der Design-Default (Karte: Georgia, sonst
      // Roboto). Der alte Startwert 'roboto' wird darauf abgebildet.
      if (!['auto', 'serif', 'sans', 'humanist', 'mono'].includes(settings.designTestFont)) {
        settings.designTestFont = 'auto'
      }

      // Listen-Design (nur Modern): unbekannte/fehlende Werte → 'b'.
      if (!['a', 'b', 'c', 'd', 'e'].includes(settings.designTestList)) {
        settings.designTestList = 'b'
      }

      if (!['fade', 'soft', 'classic'].includes(settings.audioPlayerEdge)) {
        settings.audioPlayerEdge = 'fade'
      }

      if (!['full', 'small', 'mini'].includes(settings.audioPlayerView)) {
        settings.audioPlayerView = 'full'
      }

      if (!['a', 'b', 'c'].includes(settings.audioPlayerAnimation)) {
        settings.audioPlayerAnimation = 'a'
      }

      settings.audioPlayerDjMode = settings.audioPlayerDjMode === true

      if (!['line', 'mirror', 'bars', 'pulse'].includes(settings.audioPlayerDjCanvas)) {
        settings.audioPlayerDjCanvas = 'line'
      }

      if (!['waterfall', 'spectrogram', 'spectrogram-primary'].includes(settings.audioPlayerDjHistoryModel)) {
        settings.audioPlayerDjHistoryModel = 'waterfall'
      }

      if (!['low', 'high', 'ultra'].includes(settings.audioPlayerDjHistoryResolution)) {
        settings.audioPlayerDjHistoryResolution = 'low'
      }

      if (!['mono', 'stereo'].includes(settings.audioPlayerDjPerspectiveModel)) {
        settings.audioPlayerDjPerspectiveModel = 'mono'
      }

      if (!['primary', 'spectrogram'].includes(settings.audioPlayerDjPerspectiveColor)) {
        settings.audioPlayerDjPerspectiveColor = 'primary'
      }

      for (const key of [
        'audioPlayerDjOverlayWidth',
        'audioPlayerDjOverlayHeight',
        'audioPlayerDjOverlayOffsetX',
        'audioPlayerDjOverlayOffsetY'
      ]) {
        const value = Math.round(Number(settings[key]))

        settings[key] = Number.isFinite(value) ? value : 0
      }

      if (settings.audioPlayerDjOverlayWidth > 0) {
        settings.audioPlayerDjOverlayWidth = Math.min(
          900,
          Math.max(220, settings.audioPlayerDjOverlayWidth)
        )
      }

      if (settings.audioPlayerDjOverlayHeight > 0) {
        settings.audioPlayerDjOverlayHeight = Math.min(
          700,
          Math.max(84, settings.audioPlayerDjOverlayHeight)
        )
      }

      // Workout-Builder-UI-Toggles: Altbestand kann null/undefined sein,
      // Default ist jeweils an (nicht nur optisch im Toggle).
      ;[
        'showBuffWindow',
        'animationOverHeader',
        'vignetteEnabled',
        'showPlaylistCheckboxes',
        'showPlaylistTags',
        'showPlaylistDescription',
        'workoutTemplatesExpanded',
        'workoutFiltersExpanded',
        'videoLibraryFiltersExpanded',
        'musicLibraryFiltersExpanded',
        'sourcesFiltersExpanded'
      ].forEach(key => {
        if (typeof settings[key] !== 'boolean') {
          settings[key] = true
        }
      })

      if (!CHAT_BUBBLE_DESIGN_IDS.includes(settings.chatBubbleDesign)) {
        settings.chatBubbleDesign = DEFAULT_CHAT_BUBBLE_DESIGN
      }

      // Altbestand: `musicTrackLabel` (title|fileName) → `musicTitleSource`.
      if (
        saved?.musicTrackLabel &&
        saved.musicTitleSource == null
      ) {
        settings.musicTitleSource = saved.musicTrackLabel === 'fileName'
          ? 'fileName'
          : 'title'
      }
      delete settings.musicTrackLabel
      settings.musicTitleSource = normalizeMusicTitleSource(
        settings.musicTitleSource
      )
      settings.musicArtistSource = normalizeMusicArtistSource(
        settings.musicArtistSource
      )
      settings.musicThirdLineSource = normalizeMusicThirdLineSource(
        settings.musicThirdLineSource
      )

      if (typeof settings.musicFileNameWithExtension !== 'boolean') {
        settings.musicFileNameWithExtension = false
      }

      if (
        typeof settings.chatBubbleOwnColor !== 'string' ||
        !settings.chatBubbleOwnColor
      ) {
        settings.chatBubbleOwnColor = defaults.chatBubbleOwnColor
      }

      if (
        typeof settings.chatBubbleFriendColor !== 'string' ||
        !settings.chatBubbleFriendColor
      ) {
        settings.chatBubbleFriendColor = DEFAULT_CHAT_BUBBLE_FRIEND_COLOR
      }

      if (typeof settings.chatBackgroundTransparent !== 'boolean') {
        settings.chatBackgroundTransparent = false
      }

      /*
       * Einmalige Korrektur: Das Feld wurde kurz mit Default `true`
       * eingeführt und konnte deshalb bereits gespeichert worden sein.
       * Der Marker verhindert, dass eine spätere bewusste Aktivierung
       * beim nächsten Laden wieder überschrieben wird.
       */
      if (Number(saved.chatTransparencyDefaultVersion) < 1) {
        settings.chatBackgroundTransparent = false
      }

      settings.chatTransparencyDefaultVersion = 1

      if (typeof settings.unreadBadgeChat !== 'boolean') {
        settings.unreadBadgeChat = true
      }

      if (typeof settings.unreadBadgeFriends !== 'boolean') {
        settings.unreadBadgeFriends = true
      }

      if (typeof settings.unreadBadgeSettings !== 'boolean') {
        settings.unreadBadgeSettings = false
      }

      if (typeof settings.chatMessageNotifications !== 'boolean') {
        settings.chatMessageNotifications = false
      }

      // Questline-Sounds: Die Lautstärke bleibt im Bereich 0-1.
      const soundVolume = Number(settings.questlineSoundVolume)

      settings.questlineSoundVolume = Number.isFinite(soundVolume)
        ? Math.min(1, Math.max(0, soundVolume))
        : DEFAULT_QUESTLINE_SOUND_VOLUME

      // Altbestand/fehlend: Narrator standardmäßig schwebend.
      if (typeof settings.questlineDialogModal !== 'boolean') {
        settings.questlineDialogModal = false
      }

      // Einmalig: früherer modal-Default wird auf „Seite bedienbar“
      // zurückgesetzt. Danach zählt die bewusste Nutzerwahl.
      if (settings.questlineDialogModalMigrated !== 1) {
        settings.questlineDialogModal = false
        settings.questlineDialogModalMigrated = 1
      }

      const suggestionCount = Number(settings.questlineSuggestionCount)

      settings.questlineSuggestionCount = Number.isFinite(suggestionCount)
        ? Math.min(5, Math.max(1, Math.trunc(suggestionCount)))
        : 3

      // Globale Standard-Lautstärke (0–1) für Video- und Musik-Player.
      const mediaVolume = Number(settings.volume)

      settings.volume = Number.isFinite(mediaVolume)
        ? Math.min(1, Math.max(0, mediaVolume))
        : 0.5

      settings.counterPopupVersion = Number(settings.counterPopupVersion) === 2
        ? 2
        : 1

      // RLG-Seite: 0/1/2; unbekannte/fehlende Werte fallen auf die Mitte.
      const activePage = Number(settings.rlgActivePage)

      settings.rlgActivePage = [0, 1, 2].includes(activePage)
        ? activePage
        : 1

      const sleepRange = Number(settings.sleepRangeDays)

      settings.sleepRangeDays = [3, 7, 14, 30].includes(sleepRange)
        ? sleepRange
        : 3

      settings.sleepShowStatChips = settings.sleepShowStatChips === true
      settings.sleepActiveTab = settings.sleepActiveTab === 'wake'
        ? 'wake'
        : 'sleep'
      settings.dayDataOpen = settings.dayDataOpen === true
      settings.dayDataLocation = normalizeDayDataLocation(
        settings.dayDataLocation
      )
      settings.sleepStatsSleepOpen = settings.sleepStatsSleepOpen === true
      settings.sleepStatsWakeOpen = settings.sleepStatsWakeOpen === true

      const quickRound = Number(settings.sleepQuickRoundMinutes)

      settings.sleepQuickRoundMinutes = [0, 15, 30].includes(quickRound)
        ? quickRound
        : 30

      // Buff-Animationen: Default aus, nur bewusstes true aktiviert.
      settings.buffAnimationsEnabled = settings.buffAnimationsEnabled === true

      // Einmalige Migration: Der frühere Default war aus. Jetzt startet
      // Auto-Follow-Tracking standardmäßig an, bis der Nutzer es selbst
      // ausschaltet (Marker danach 1, explizites false bleibt erhalten).
      if (Number(saved.autoTrackFollowAlongMigrated) < 1) {
        settings.autoTrackFollowAlong = true
        settings.autoTrackFollowAlongMigrated = 1
      }

      // Auto-Time-Tracking für Follow-along-Videos: Default an; nur ein
      // explizit gespeichertes `false` deaktiviert es dauerhaft.
      settings.autoTrackFollowAlong = settings.autoTrackFollowAlong !== false

      // Sleep-Präsenz: Default aus; Samples müssen eine Liste sein
      // (Detail-Normalisierung übernimmt der Presence-Service).
      settings.sleepPresenceEnabled = settings.sleepPresenceEnabled === true
      settings.sleepPresenceDays = Array.isArray(settings.sleepPresenceDays)
        ? settings.sleepPresenceDays
        : []
      settings.sleepPresencePhaseOverrides = normalizeSleepPhaseOverrides(
        settings.sleepPresencePhaseOverrides
      )
      settings.sleepPresenceCustomPhases = normalizeSleepCustomPhases(
        settings.sleepPresenceCustomPhases
      )
      settings.sleepPresenceHiddenPhases = normalizeSleepHiddenPhases(
        settings.sleepPresenceHiddenPhases
      )

      if (!['week', 'three-weeks', 'month'].includes(settings.datePickerView)) {
        settings.datePickerView = 'week'
      }

      if (!['clock', 'scroll'].includes(settings.timePickerView)) {
        settings.timePickerView = 'clock'
      }

      settings.headerDesign = headerDesignIds.includes(settings.headerDesign)
        ? settings.headerDesign
        : 'default'

      delete settings.revealLayoutHeader
      // Altbestand aus der kurzen Config-Lösung: Icons liegen jetzt in
      // `hgc-icons` (eigener, synchronisierter Store).
      delete settings.quickButtonIconFavorites
      delete settings.quickButtonIconRecent

      applyColors()
    }

    async function saveStore() {
      await storageService.save(STORAGE_KEYS.config, settings)
    }

    function resetStore() {
      Object.assign(settings, defaults)
      settings.sleepPresenceDays = []
      settings.sleepPresencePhaseOverrides = {}
      settings.sleepPresenceCustomPhases = []
      settings.sleepPresenceHiddenPhases = []
      fullscreen.value = false
      applyColors()
      saveStore()
    }

    function applyColors() {
      const primary = activeColorPrimary.value
      // Quasar setzt CSS-Variablen standardmäßig nur auf <body>; Menüs und
      // Dialoge können aber an anderen Stellen hängen. Deshalb die Werte
      // zusätzlich auf <html> und #q-app setzen, damit alle q-btn-toggles
      // (Tabs) und Overlays dieselbe dynamische Primärfarbe erben.
      const targets = [
        document.documentElement,
        document.body,
        document.getElementById('q-app')
      ].filter(Boolean)

      for (const element of targets) {
        setCssVar('primary', primary, element)
        setCssVar('secondary', 'color-mix(in srgb, var(--q-primary) 60%, black)', element)
        setCssVar('accent', 'color-mix(in srgb, var(--q-primary) 80%, white)', element)
      }
      // setCssVar('accent', settings.colorBackground)
    }

    /*
     * Derselbe Verlauf wie im Header, global als CSS-Variable. Dadurch können
     * q-btn-toggle & Co. mit einer Regel folgen, ohne den Gradient-String
     * doppelt zu pflegen. Primärfarben werden in den CSS-Tokens dynamisch
     * aufgelöst; bei einem Header-Verlauf-Wechsel wird die Variable neu gesetzt.
     */
    function applyHeaderGradient() {
      if (typeof document === 'undefined') {
        return
      }

      const gradient = resolveHeaderGradient(settings.headerGradient).css
      document.documentElement.style.setProperty('--hgc-header-gradient', gradient)
    }

    // endregion FUNCTIONS


    // region INITIALIZATION

    // Header-Verlauf live auf die globale CSS-Variable spiegeln.
    watch(
      () => settings.headerGradient,
      applyHeaderGradient,
      {immediate: true}
    )

    // Einmaliges Laden; andere Stores (z. B. die RLG-Seiten) können darauf
    // warten, statt parallel ein zweites loadStore() zu starten.
    const ready = loadStore()

    // endregion INITIALIZATION


    // region PUBLIC API
    return {
      settings,
      fullscreen,
      activeColorPrimary,
      applyColors,
      ready,
      loadStore,
      saveStore,
      resetStore,
      setFullscreen
    }
    // endregion PUBLIC API
  }
)
