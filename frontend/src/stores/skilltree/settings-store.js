/**
 * -------------------------------------------------------------------------
 * SkillTree Settings Store
 *
 * Beschreibung:
 * Verwaltet die Einstellungen des SkillTrees.
 *
 * Dieser Store enthält:
 * - load, save & reset store
 * - SkillTree settings
 *
 * -------------------------------------------------------------------------
 */

import {defineStore} from 'pinia'
import {ref, watch} from 'vue'

import {DEFAULT_TRAINING_CATEGORY} from '@/data/workout/videoCategories'
import {CHARACTER_POINT_STAT_IDS} from '@/data/profile/characterPoints'
import {
  DEFAULT_NODE_BADGE_PLACEMENT,
  DEFAULT_NODE_PROGRESS_MODES,
  normalizeNodeBadgePlacement,
  normalizeNodeProgressModes
} from '@/data/skilltree/progressStyles'
import {
  DEFAULT_LEVEL_NAMING_STYLE,
  LEVEL_NAMING_STYLES,
  MASTERY_DISPLAY_MODES,
  XP_DISPLAY_MODES
} from '@/utils/skilltree/skillProgress'
import {
  DEFAULT_OVERLAY_BUTTON_DESIGN,
  normalizeOverlayButtonDesign
} from '@/data/skilltree/buttonStyles'
import {
  DEFAULT_LAYOUT_STRATEGY,
  normalizeLayoutStrategy
} from '@/data/skilltree/layoutStrategies'
import {
  DEFAULT_MASTERY_PER_MINUTE,
  DEFAULT_MASTERY_PER_MINUTE_HIGH,
  DEFAULT_MASTERY_PER_MINUTE_LOW,
  DEFAULT_POINTS_PER_MINUTE,
  DEFAULT_POINTS_PER_MINUTE_HIGH,
  DEFAULT_POINTS_PER_MINUTE_LOW,
  DEFAULT_POINTS_PER_REP,
  normalizeTrackingPoints
} from '@/utils/skilltree/trackingRewards'
import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'

// Verlauf für Strg+Z / Strg+Y (Skilltree + Storyline-Chat): 1–100 Schritte.
export const EDITOR_HISTORY_LIMIT_DEFAULT = 10
export const EDITOR_HISTORY_LIMIT_MAX = 100

export function normalizeEditorHistoryLimit(value, fallback = EDITOR_HISTORY_LIMIT_DEFAULT) {
  const number = Math.floor(Number(value))

  if (!Number.isFinite(number) || number < 1) {
    return fallback
  }

  return Math.min(EDITOR_HISTORY_LIMIT_MAX, number)
}

/**
 * Alte Stände hatten `layoutMode` ('compact'|'strict') und ein Preset
 * ('standard'|'focus'|'spine'). Beides läuft jetzt in der Layout-Strategie
 * zusammen: „Strikt“ wird zur reparierten Hierarchie, ein bewusst gewähltes
 * Fokus-/Spine-Preset bleibt erhalten, alles andere startet im Baum-Layout.
 */
function resolveLayoutStrategy(saved) {
  const preset = saved?.skillLayoutPreset

  if (preset === 'focus' || preset === 'spine') {
    return preset
  }

  if (saved?.layoutMode === 'strict') {
    return 'hierarchy'
  }

  return normalizeLayoutStrategy(preset)
}

export const useSkillTreeSettingsStore = defineStore(
  'SkillTreeSettings',
  () => {

    // region STATE

    const defaults = {
      masteryShine: true,
      // Node zoomt bei Maus-Hover oder Einzelauswahl auf 2x (rein visuell).
      nodeHoverZoom: false,
      // Strg+Z/Strg+Y-Verlauf (Skilltree + Storyline-Chat), 1–100 Schritte.
      editorHistoryLimit: EDITOR_HISTORY_LIMIT_DEFAULT,
      design: 'neon-full-body-borderless',
      // Farbsatz der Rarity-Farben (Default, Neon, Nico Air/Earth, Pastel,
      // Inferno, Heatmap) – Standard für neue Nutzer: Nico Extras (Earth).
      colorDesign: 'nico-earth',
      // Design für alle Nicht-Skill-Nodes (Header, Text, Inhalt, …).
      otherNodeDesign: 'default',
      // Farbe der Other-Node-Ränder/Glows: grey (Default) oder primary.
      otherNodeColor: 'grey',
      // Glow-/Farbsystem: 'rarity' (Default), 'little-light', 'heaven-hell'.
      defaultGlowSystem: 'rarity',
      // Pro Tree: {glowSystem: 'default'|'rarity'|'little-light'|'heaven-hell'}
      treeAppearance: {},
      // Titel der Skill-Nodes über dem Node anzeigen.
      nodeTitleVisible: true,
      // Dämpfung inaktiver/gesperrter Nodes: off/soft/normal/strong.
      dimLevel: 'normal',
      // Fokus-Hervorhebung (Phase 2): 'off' = bisheriges Verhalten,
      // 'focus' = reine Fokus-Staffel, 'focus-default' = State-Dämpfung
      // plus Fokus-Glow.
      focusMode: 'off',
      // Kombinierbare Fortschritts-Bausteine am Node (Kreise/Balken/Striche/Rahmen).
      nodeProgressModes: [...DEFAULT_NODE_PROGRESS_MODES],
      // Kreise: inline in der Node oder am Rand (halb außen).
      nodeBadgePlacement: DEFAULT_NODE_BADGE_PLACEMENT,
      coverLayout: true,
      // Standard: noch nicht erreichte Skills treten in den Hintergrund.
      // Eigener Key, damit ein alter gespeicherter Wert (früher Standard
      // false) nicht fälschlich übernommen wird.
      transparentMode: true,
      // Pfeilspitzen an Verbindungen sind eine reine Design-Option und
      // standardmäßig aus.
      connectionArrows: false,
      // Verlauf der Verbindungen: default (Bézier), game (90°),
      // futuristic (45°-Schrägen), direct (Luftlinie).
      connectionStyle: 'default',
      // Hover-Hervorhebung: überfahrene und geöffnete Skills voll sichtbar.
      hoverHighlight: true,
      // Typ, mit dem neue Verbindungen angelegt werden.
      defaultEdgeType: 'related',
      layoutSpacing: 'narrow',
      // Auto-Layout: 'off' = nur manuell über ✨ Layout; 'auto' = nach dem
      // Ausklappen und nach neuen Verbindungen automatisch neu anordnen.
      layoutAuto: 'off',
      // Wie der Hauptpfad (Fokus-Stufe Q) das Auto-Layout ordnet:
      // 'center' = Hauptpfad mittig, Rest drumherum · 'first' = zuerst/links · 'off'.
      hauptpfadLayout: 'center',
      // Verbindungstyp im Layout: an = Kantentyp bevorzugen (Voraussetzung
      // vor Empfohlen vor Möglichkeit vor Verwandt), aus = alle gleich stark.
      layoutEdgeStrength: true,
      activeSkillTreeId: 'example',
      // Zuletzt beim Skill-Tracking gewählte Kategorie.
      lastTrainingCategory: DEFAULT_TRAINING_CATEGORY,
      // Zentrale Tracking-Raten: Punkte pro Minute (Wissen/Workout)
      // und pro Rep. Drei Impact-Stufen für XP und Mastery.
      trackingPointsPerMinute: DEFAULT_POINTS_PER_MINUTE,
      trackingPointsPerMinuteLow: DEFAULT_POINTS_PER_MINUTE_LOW,
      trackingPointsPerMinuteHigh: DEFAULT_POINTS_PER_MINUTE_HIGH,
      trackingMasteryPerMinute: DEFAULT_MASTERY_PER_MINUTE,
      trackingMasteryPerMinuteLow: DEFAULT_MASTERY_PER_MINUTE_LOW,
      trackingMasteryPerMinuteHigh: DEFAULT_MASTERY_PER_MINUTE_HIGH,
      trackingPointsPerRep: DEFAULT_POINTS_PER_REP,
      // Belohnungs-Zahl einzeln (20 × "+1 XP") oder gesammelt ("+20 XP").
      trackingAnimateIndividually: false,
      // Charakterpunkte tracken: Videos öffnen das volle Log-Menü
      // (Duration, Video-Dauer vorbelegt). Aus = einfacher Video-Track.
      trackCharacterPoints: true,
      // Stil der kleinen Overlay-Buttons am Node-/Kantenrand:
      // 'primary' (Primär-Rand) oder 'soft' (randlos, translucent).
      buttonDesign: DEFAULT_OVERLAY_BUTTON_DESIGN,
      // Hintergrund der Skilltree-Toolbar: 'default' | 'opacity' |
      // 'opacity-borderless' | 'transparent' | 'transparent-borderless'.
      toolbarDesign: 'default',
      // UI-Feinschliff für Toolbar/Detail: äußeres Padding, Button-Gap und
      // Rahmen (Toolbar, Buttons, Tree-Select separat).
      uiToolbarPadding: true,
      uiToolbarGap: 'normal',
      uiToolbarBorder: true,
      uiButtonBorder: true,
      uiTreeSelectBorder: 'none',
      uiToolbarBackground: 'default',
      uiToolbarBlur: 0,
      // Optionales Alt-Design für den Subtree-Drag-Button (grau statt Primary).
      subtreeLegacyDesign: false,
      // Vom Nutzer erstellte Skilltrees (nur Metadaten, Inhalte liegen
      // im Skilltree-Store unter hgc-skilltrees).
      customSkillTrees: {},
      // Rein visuelle Unterordnung der Skilltree-Liste:
      // { [childTreeId]: parentTreeId } – keine Composition, keine Daten.
      skillTreeVisualParents: {},
      // Tombstones für gelöschte Seed-Skilltrees (Seed bleibt im Code,
      // wird aber nicht mehr in Katalog/Listen angeboten).
      removedSeedTrees: [],
      // Vom Nutzer gespeicherte Tree-Vorlagen (Phase B der Templates):
      // { [templateId]: {id, title, createdAt, masteryMax, nodes, edges} }
      customTemplates: {},
      // Staging-Playlist für den Workout Builder (Video-Snapshots aus
      // Skill-Inhalten). Bewusst noch in den Settings; bei Ausbau
      // (mehrere Listen, Referenzen) eigener Store.
      workoutSkillPlaylist: [],
      // Ausgeblendete Skilltrees (Seed- und eigene).
      hiddenSkillTrees: [],
      // Farbpalette der Charakterpunkte (Anzeige, synchronisiert).
      characterPointPalette: 'default',
      // Community-Hub: Anzahl Downloads je Community-Tree-ID (Versionierung).
      communityDownloads: {},
      // Anzeigereihenfolge der Skilltrees (Select + Verwaltungsmenü).
      skillTreeOrder: [],
      // Sortiermodus der Skilltree-Liste (Phase 2): manual | name |
      // recent | size. `skillTreeOrder` bleibt die manuelle Basis.
      skillTreeSort: 'manual',
      // Favoriten/Pins (immer oben) und zuletzt geöffnete Trees.
      skillTreePins: [],
      skillTreeLastUsed: {},
      // Hervorhebungssystem: Metrik + Darstellung + Zeitfenster für
      // Nutzungs-Hervorhebungen (siehe Toolbar-Filtermenü).
      skillHighlightMode: 'off',
      skillHighlightStyle: 'glow',
      skillHighlightRange: 30,
      // Freischalt-Animation: neue verfügbare Skills nach einer
      // Aktivierung nacheinander kurz in den Fokus rücken.
      skillUnlockAnimation: false,
      // Lern-Tour-Autoplay: standardmäßig aus; wenn an, wechselt die Tour
      // nach `learningTourAutoMs` Millisekunden zum nächsten Skill.
      learningTourAuto: false,
      learningTourAutoMs: 7000,
      // Toolbar-Auswahlmodus (Mehrfachauswahl) bleibt über Reloads,
      // Auto-Sync und Fullbackup erhalten.
      skillSelectionMode: false,
      // Drei gewählte Trees für die Fokus-Ansicht (3-Spalten-Vergleich).
      focusViewTreeIds: [],
      // Optionale Header-Scopes pro Slot (parallel zu focusViewTreeIds).
      focusViewScopeRoots: [],
      // Mastery-Anzeige: 'bar' = aktueller 0-1000-Balken,
      // 'levels' = XP-Stufen 1-5 (5 = gemeistert).
      masteryDisplayMode: 'bar',
      // Standard-Anzeige für Skills ohne eigenen Override.
      skillProgressDefaultDisplay: 'bar',
      // Standard-Anzeige der XP-Achse (Wissen). 'off' hält Nodes ruhig.
      skillXpDefaultDisplay: 'off',
      // Namensstil der 5 Level (Dreyfus oder Gaming).
      levelNamingStyle: DEFAULT_LEVEL_NAMING_STYLE,
      // Leitwert je Tree für Charakterpunkte: {treeId: statId}.
      // Leerer Eintrag = Tree trägt keine Punkte bei.
      skillTreePointStats: {},
      // Zuletzt gewählte Layout-Strategie (Dialog „✨ Layout“ und Filtermenü).
      skillLayoutPreset: DEFAULT_LAYOUT_STRATEGY,
      // Nutzerdefinierte Anzeigenamen pro Tree (Seed- und eigene Trees).
      // Getrennt von `customSkillTrees`, damit auch Seeds umbenannt werden
      // können, ohne die Seed-Daten zu verändern.
      skillTreeTitles: {},
      // Kategorie je Tree (aktuell nur 'class' für Klassen-Trees).
      skillTreeCategories: {},
      // Expand/Collapse-Zustand eingebetteter Sub-Trees:
      // { 'mainId:subTreeId': {expanded: boolean} }
      subtreeViewState: {}
    }

    const masteryShine = ref(defaults.masteryShine)
    const nodeHoverZoom = ref(defaults.nodeHoverZoom)
    const editorHistoryLimit = ref(defaults.editorHistoryLimit)
    const design = ref(defaults.design)
    const colorDesign = ref(defaults.colorDesign)
    const otherNodeDesign = ref(defaults.otherNodeDesign)
    const otherNodeColor = ref(defaults.otherNodeColor)
    const defaultGlowSystem = ref(defaults.defaultGlowSystem)
    const treeAppearance = ref({...defaults.treeAppearance})
    const focusMode = ref(defaults.focusMode)
    const dimLevel = ref(defaults.dimLevel)
    const nodeTitleVisible = ref(defaults.nodeTitleVisible)
    const nodeProgressModes = ref([...defaults.nodeProgressModes])
    const nodeBadgePlacement = ref(defaults.nodeBadgePlacement)
    const coverLayout = ref(defaults.coverLayout)
    const transparentMode = ref(defaults.transparentMode)
    const connectionArrows = ref(defaults.connectionArrows)
    const connectionStyle = ref(defaults.connectionStyle)
    const hoverHighlight = ref(defaults.hoverHighlight)
    const defaultEdgeType = ref(defaults.defaultEdgeType)
    const layoutSpacing = ref(defaults.layoutSpacing)
    const layoutAuto = ref(defaults.layoutAuto)
    const hauptpfadLayout = ref(defaults.hauptpfadLayout)
    const layoutEdgeStrength = ref(defaults.layoutEdgeStrength)
    const activeSkillTreeId = ref(defaults.activeSkillTreeId)
    const lastTrainingCategory = ref(defaults.lastTrainingCategory)
    const trackingPointsPerMinute = ref(defaults.trackingPointsPerMinute)
    const trackingPointsPerMinuteLow = ref(defaults.trackingPointsPerMinuteLow)
    const trackingPointsPerMinuteHigh = ref(defaults.trackingPointsPerMinuteHigh)
    const trackingMasteryPerMinute = ref(defaults.trackingMasteryPerMinute)
    const trackingMasteryPerMinuteLow = ref(defaults.trackingMasteryPerMinuteLow)
    const trackingMasteryPerMinuteHigh = ref(defaults.trackingMasteryPerMinuteHigh)
    const trackingPointsPerRep = ref(defaults.trackingPointsPerRep)
    const trackingAnimateIndividually = ref(defaults.trackingAnimateIndividually)
    const trackCharacterPoints = ref(defaults.trackCharacterPoints)
    const buttonDesign = ref(defaults.buttonDesign)
    const toolbarDesign = ref(defaults.toolbarDesign)
    const uiToolbarPadding = ref(defaults.uiToolbarPadding)
    const uiToolbarGap = ref(defaults.uiToolbarGap)
    const uiToolbarBorder = ref(defaults.uiToolbarBorder)
    const uiButtonBorder = ref(defaults.uiButtonBorder)
    const uiTreeSelectBorder = ref(defaults.uiTreeSelectBorder)
    const uiToolbarBackground = ref(defaults.uiToolbarBackground)
    const uiToolbarBlur = ref(defaults.uiToolbarBlur)
    const subtreeLegacyDesign = ref(defaults.subtreeLegacyDesign)
    const customSkillTrees = ref({...defaults.customSkillTrees})
    const skillTreeVisualParents = ref({...defaults.skillTreeVisualParents})
    const removedSeedTrees = ref([...defaults.removedSeedTrees])
    const customTemplates = ref({...defaults.customTemplates})
    const workoutSkillPlaylist = ref([...defaults.workoutSkillPlaylist])
    const hiddenSkillTrees = ref([...defaults.hiddenSkillTrees])
    const skillTreeOrder = ref([...defaults.skillTreeOrder])
    const communityDownloads = ref({...defaults.communityDownloads})
    const characterPointPalette = ref(defaults.characterPointPalette)
    const skillTreeSort = ref(defaults.skillTreeSort)
    const skillTreePins = ref([...defaults.skillTreePins])
    const skillTreeLastUsed = ref({...defaults.skillTreeLastUsed})
    const skillTreeTitles = ref({...defaults.skillTreeTitles})
    const skillTreeCategories = ref({...defaults.skillTreeCategories})
    const skillHighlightMode = ref(defaults.skillHighlightMode)
    const skillHighlightStyle = ref(defaults.skillHighlightStyle)
    const skillHighlightRange = ref(defaults.skillHighlightRange)
    const skillUnlockAnimation = ref(defaults.skillUnlockAnimation)
    const learningTourAuto = ref(defaults.learningTourAuto)
    const learningTourAutoMs = ref(defaults.learningTourAutoMs)
    const skillSelectionMode = ref(defaults.skillSelectionMode)
    const focusViewTreeIds = ref([...defaults.focusViewTreeIds])
    const focusViewScopeRoots = ref([...defaults.focusViewScopeRoots])
    const masteryDisplayMode = ref(defaults.masteryDisplayMode)
    const skillProgressDefaultDisplay = ref(defaults.skillProgressDefaultDisplay)
    const skillXpDefaultDisplay = ref(defaults.skillXpDefaultDisplay)
    const levelNamingStyle = ref(defaults.levelNamingStyle)
    const skillTreePointStats = ref({...defaults.skillTreePointStats})
    const skillLayoutPreset = ref(defaults.skillLayoutPreset)
    const subtreeViewState = ref({...defaults.subtreeViewState})

    // endregion STATE


    // region FUNCTIONS

    function normalizeTreePointStats(value) {
      if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return {}
      }

      const result = {}

      for (const [treeId, stat] of Object.entries(value)) {
        if (
          typeof treeId === 'string' &&
          treeId &&
          CHARACTER_POINT_STAT_IDS.includes(stat)
        ) {
          result[treeId] = stat
        }
      }

      return result
    }

    async function loadStore() {
      // Während des Ladens nicht zurückschreiben (Watcher unten).
      persistEnabled = false

      const saved = await storageService.load(
        STORAGE_KEYS.skilltreeSettings
      )

      if (!saved) {
        persistEnabled = true
        loadedOnce = true
        return
      }

      masteryShine.value = saved.masteryShine ?? defaults.masteryShine
      nodeHoverZoom.value = saved.nodeHoverZoom ?? defaults.nodeHoverZoom
      editorHistoryLimit.value = normalizeEditorHistoryLimit(
        saved.editorHistoryLimit
      )

      // Migration: Der frühere Border-Stil "Arcane Glow" war in Wahrheit
      // Arcane + Fortschritts-Ring. Beim Laden sauber trennen.
      const legacyArcaneGlow = saved.design === 'arcaneglow'
      // Das frühere "Neon Shadow Inside" heißt jetzt "Neon Shadow Inset".
      const legacyNeonShadowInside = saved.design === 'neon-shadow-inside'

      const validDesignIds = [
        'modern',
        'fantasy',
        'arcane',
        'neon-shadow',
        'neon',
        'neon-shadow-inset',
        'neon-full-body',
        'neon-full-body-borderless'
      ]
      const validColorDesignIds = [
        'default',
        'neon',
        'nico',
        'nico-earth',
        'pastel',
        'inferno',
        'heatmap'
      ]

      design.value = legacyArcaneGlow
        ? 'arcane'
        : legacyNeonShadowInside
          ? 'neon-shadow-inset'
          : (validDesignIds.includes(saved.design)
            ? saved.design
            : defaults.design)

      colorDesign.value = validColorDesignIds.includes(saved.colorDesign)
        ? saved.colorDesign
        : defaults.colorDesign

      otherNodeDesign.value = [
        'default',
        'modern',
        'arcane',
        'neon-outline',
        'neon-full',
        'neon-full-borderless',
        'neon-full-no-glow',
        'background',
        'background-dark',
        'soft',
        'gradient-glow',
        'soft-dark',
        'soft-borderless'
      ].includes(saved.otherNodeDesign)
        ? saved.otherNodeDesign
        : defaults.otherNodeDesign

      otherNodeColor.value = ['grey', 'primary'].includes(saved.otherNodeColor)
        ? saved.otherNodeColor
        : defaults.otherNodeColor

      focusMode.value = ['off', 'focus', 'focus-default'].includes(saved.focusMode)
        ? saved.focusMode
        : defaults.focusMode

      dimLevel.value = ['off', 'soft', 'normal', 'strong'].includes(saved.dimLevel)
        ? saved.dimLevel
        : defaults.dimLevel

      nodeTitleVisible.value = saved.nodeTitleVisible !== false

      const glowSystems = ['rarity', 'little-light', 'heaven-hell']
      defaultGlowSystem.value = glowSystems.includes(saved.defaultGlowSystem)
        ? saved.defaultGlowSystem
        : defaults.defaultGlowSystem

      const savedAppearance =
        saved.treeAppearance &&
        typeof saved.treeAppearance === 'object' &&
        !Array.isArray(saved.treeAppearance)
          ? saved.treeAppearance
          : {}
      const appearance = {}

      for (const [treeId, entry] of Object.entries(savedAppearance)) {
        if (!treeId || !entry || typeof entry !== 'object') {
          continue
        }

        const system = entry.glowSystem === 'default' ||
          glowSystems.includes(entry.glowSystem)
          ? entry.glowSystem
          : 'default'

        appearance[treeId] = {
          glowSystem: system,
          design: entry.design === 'default' ||
            validDesignIds.includes(entry.design)
            ? entry.design
            : 'default',
          colorDesign: entry.colorDesign === 'default' ||
            validColorDesignIds.includes(entry.colorDesign)
            ? entry.colorDesign
            : 'default',
          nodeShape: entry.treeMode === 'universe' || entry.nodeShape === 'round'
            ? 'round'
            : 'default',
          ...(entry.treeMode === 'default' ||
          ['compass', 'universe'].includes(entry.treeMode)
            ? {treeMode: entry.treeMode}
            : {}),
          universeNodeBackground: [
            'transparent',
            'blur-2',
            'blur-4',
            'blur-10'
          ].includes(entry.universeNodeBackground)
            ? entry.universeNodeBackground
            : 'blur-4',
          nodeGrowth: entry.nodeGrowth === 'on' ? 'on' : 'off',
          defaultView: entry.defaultView === 'first-skill'
            ? 'first-skill'
            : 'full',
          nodeGrowthStartZoom: Number.isFinite(Number(entry.nodeGrowthStartZoom))
            ? Math.min(5, Math.max(0, Number(entry.nodeGrowthStartZoom)))
            : 0,
          nodeGrowthMax: Number.isFinite(Number(entry.nodeGrowthMax))
            ? Math.min(400, Math.max(100, Number(entry.nodeGrowthMax)))
            : 200,
          otherNodeDesign: [
            'default',
            'modern',
            'arcane',
            'neon-outline',
            'neon-full',
            'neon-full-borderless',
            'neon-full-no-glow',
            'background',
            'background-dark',
            'soft',
            'gradient-glow',
            'soft-dark',
            'soft-borderless'
          ].includes(entry.otherNodeDesign)
            ? entry.otherNodeDesign
            : 'default',
          otherNodeColor: entry.otherNodeColor === 'primary'
            ? 'primary'
            : 'grey',
          // Pro-Tree-Bild-Einstellungen: ohne diese Felder würde der Load
          // die per Settings-UI gespeicherten Werte still verwerfen.
          imageEditMode: ['auto', 'menu-auto', 'menu-confirm'].includes(entry.imageEditMode)
            ? entry.imageEditMode
            : 'auto',
          showNodeZoomButton: entry.showNodeZoomButton === true,
          imageUploadSize: [512, 1024, 2048, 4096].includes(Number(entry.imageUploadSize))
            ? Number(entry.imageUploadSize)
            : 1024,
          ...(typeof entry.imageCompression === 'string' && entry.imageCompression
            ? {imageCompression: entry.imageCompression}
            : {})
        }
      }

      treeAppearance.value = appearance

      // Migration des früheren Einzel-Stils auf die kombinierbaren Bausteine.
      const legacyProgressStyle = saved.nodeProgressStyle
      const legacyProgressModes =
        legacyProgressStyle === 'focus'
          ? ['badges', 'bars']
          : legacyProgressStyle === 'badges'
            ? ['badges']
            : legacyProgressStyle === 'milestones'
              ? ['milestones']
              : legacyProgressStyle === 'frame'
                ? ['frame']
                : null

      nodeProgressModes.value = normalizeNodeProgressModes(
        saved.nodeProgressModes ??
        legacyProgressModes ??
        (legacyArcaneGlow ? ['frame'] : undefined)
      )
      nodeBadgePlacement.value = normalizeNodeBadgePlacement(
        saved.nodeBadgePlacement
      )
      coverLayout.value = saved.coverLayout ?? defaults.coverLayout
      transparentMode.value =
        saved.transparentMode ?? defaults.transparentMode
      connectionArrows.value =
        saved.connectionArrows ?? defaults.connectionArrows
      connectionStyle.value =
        ['default', 'game', 'futuristic', 'direct'].includes(saved.connectionStyle)
          ? saved.connectionStyle
          : defaults.connectionStyle
      hoverHighlight.value =
        saved.hoverHighlight ?? defaults.hoverHighlight
      defaultEdgeType.value =
        ['prerequisite', 'recommended', 'possibility', 'related'].includes(saved.defaultEdgeType)
          ? saved.defaultEdgeType
          : defaults.defaultEdgeType
      layoutSpacing.value = ['max', 'dense', 'narrow', 'wide', 'xwide']
        .includes(saved.layoutSpacing)
        ? saved.layoutSpacing
        : defaults.layoutSpacing
      layoutAuto.value = ['off', 'auto'].includes(saved.layoutAuto)
        ? saved.layoutAuto
        : defaults.layoutAuto
      hauptpfadLayout.value = ['center', 'first', 'off'].includes(saved.hauptpfadLayout)
        ? saved.hauptpfadLayout
        : defaults.hauptpfadLayout
      // Nur ein ausdrückliches false schaltet ab; fehlend/null = priorisieren.
      layoutEdgeStrength.value = saved.layoutEdgeStrength !== false
      activeSkillTreeId.value =
        saved.activeSkillTreeId ?? defaults.activeSkillTreeId
      lastTrainingCategory.value =
        saved.lastTrainingCategory ?? defaults.lastTrainingCategory
      trackingPointsPerMinute.value = normalizeTrackingPoints(
        saved.trackingPointsPerMinute,
        defaults.trackingPointsPerMinute
      )
      trackingPointsPerMinuteLow.value = normalizeTrackingPoints(
        saved.trackingPointsPerMinuteLow,
        defaults.trackingPointsPerMinuteLow
      )
      trackingPointsPerMinuteHigh.value = normalizeTrackingPoints(
        saved.trackingPointsPerMinuteHigh,
        defaults.trackingPointsPerMinuteHigh
      )
      trackingMasteryPerMinute.value = normalizeTrackingPoints(
        saved.trackingMasteryPerMinute,
        defaults.trackingMasteryPerMinute
      )
      trackingMasteryPerMinuteLow.value = normalizeTrackingPoints(
        saved.trackingMasteryPerMinuteLow,
        defaults.trackingMasteryPerMinuteLow
      )
      trackingMasteryPerMinuteHigh.value = normalizeTrackingPoints(
        saved.trackingMasteryPerMinuteHigh,
        defaults.trackingMasteryPerMinuteHigh
      )
      trackingPointsPerRep.value = normalizeTrackingPoints(
        saved.trackingPointsPerRep,
        defaults.trackingPointsPerRep
      )
      trackingAnimateIndividually.value =
        saved.trackingAnimateIndividually === true
      // Default an: nur ein ausdrückliches `false` schaltet ab.
      trackCharacterPoints.value = saved.trackCharacterPoints !== false
      buttonDesign.value = normalizeOverlayButtonDesign(saved.buttonDesign)
      toolbarDesign.value = [
        'default',
        'opacity',
        'opacity-borderless',
        'transparent',
        'transparent-borderless'
      ].includes(saved.toolbarDesign)
        ? saved.toolbarDesign
        : defaults.toolbarDesign

      uiToolbarPadding.value = saved.uiToolbarPadding !== false
      uiToolbarGap.value = ['normal', 'small', 'off'].includes(saved.uiToolbarGap)
        ? saved.uiToolbarGap
        : defaults.uiToolbarGap
      uiToolbarBorder.value = saved.uiToolbarBorder !== false
      uiButtonBorder.value = saved.uiButtonBorder !== false
      uiTreeSelectBorder.value = ['none', 'subtle', 'primary'].includes(
        saved.uiTreeSelectBorder
      )
        ? saved.uiTreeSelectBorder
        : defaults.uiTreeSelectBorder
      const legacyTransparent = ['transparent', 'transparent-borderless']
        .includes(saved.toolbarDesign)
      const legacyOpacity = ['opacity', 'opacity-borderless']
        .includes(saved.toolbarDesign)

      uiToolbarBackground.value = ['default', 'half', 'transparent'].includes(
        saved.uiToolbarBackground
      )
        ? saved.uiToolbarBackground
        : (legacyTransparent
          ? 'transparent'
          : (legacyOpacity ? 'half' : defaults.uiToolbarBackground))
      uiToolbarBlur.value = [0, 2, 4, 6].includes(Number(saved.uiToolbarBlur))
        ? Number(saved.uiToolbarBlur)
        : (legacyOpacity && !Number.isFinite(Number(saved.uiToolbarBlur))
          ? 6
          : defaults.uiToolbarBlur)
      subtreeLegacyDesign.value = saved.subtreeLegacyDesign === true

      // Defensiv: Nur ein echtes Objekt mit brauchbaren Einträgen übernehmen.
      // Eine kaputte Struktur darf die Tree-Auswahl nicht unbrauchbar machen.
      const savedCustomTrees = saved.customSkillTrees

      customSkillTrees.value =
        savedCustomTrees &&
        typeof savedCustomTrees === 'object' &&
        !Array.isArray(savedCustomTrees)
          ? Object.fromEntries(
            Object.entries(savedCustomTrees).filter(
              ([, tree]) => tree && typeof tree === 'object'
            )
          )
          : {...defaults.customSkillTrees}

      // Visuelle Listen-Hierarchie + Seed-Tombstones defensiv lesen:
      // Altbestände ohne Feld starten leer; kaputte Werte werden verworfen.
      const savedVisualParents = saved.skillTreeVisualParents
      skillTreeVisualParents.value =
        savedVisualParents &&
        typeof savedVisualParents === 'object' &&
        !Array.isArray(savedVisualParents)
          ? Object.fromEntries(
            Object.entries(savedVisualParents)
              .filter(([childId, parentId]) =>
                typeof childId === 'string' &&
                childId &&
                typeof parentId === 'string' &&
                parentId &&
                childId !== parentId
              )
              .map(([childId, parentId]) => [childId, parentId])
          )
          : {...defaults.skillTreeVisualParents}

      removedSeedTrees.value = Array.isArray(saved.removedSeedTrees)
        ? [...new Set(
          saved.removedSeedTrees.filter(id =>
            typeof id === 'string' && id
          )
        )]
        : [...defaults.removedSeedTrees]

      const savedTemplates = saved.customTemplates

      customTemplates.value =
        savedTemplates &&
        typeof savedTemplates === 'object' &&
        !Array.isArray(savedTemplates)
          ? Object.fromEntries(
            Object.entries(savedTemplates)
              .filter(([, template]) =>
                template &&
                typeof template === 'object' &&
                Array.isArray(template.nodes) &&
                template.nodes.length > 0
              )
              .map(([id, template]) => [
                id,
                {
                  ...template,
                  id,
                  title: String(template.title ?? 'Vorlage'),
                  nodes: template.nodes,
                  edges: Array.isArray(template.edges) ? template.edges : []
                }
              ])
          )
          : {...defaults.customTemplates}

      hiddenSkillTrees.value = Array.isArray(saved.hiddenSkillTrees)
        ? saved.hiddenSkillTrees.filter(id => typeof id === 'string')
        : [...defaults.hiddenSkillTrees]

      workoutSkillPlaylist.value = Array.isArray(saved.workoutSkillPlaylist)
        ? saved.workoutSkillPlaylist.filter(
          item =>
            item &&
            typeof item === 'object' &&
            typeof item.key === 'string' &&
            item.key
        )
        : []

      skillTreeOrder.value = Array.isArray(saved.skillTreeOrder)
        ? saved.skillTreeOrder.filter(id => typeof id === 'string')
        : [...defaults.skillTreeOrder]

      skillTreeSort.value = ['manual', 'name', 'recent', 'size']
        .includes(saved.skillTreeSort)
        ? saved.skillTreeSort
        : defaults.skillTreeSort

      characterPointPalette.value = ['default', 'soft', 'vivid']
        .includes(saved.characterPointPalette)
        ? saved.characterPointPalette
        : defaults.characterPointPalette

      communityDownloads.value = saved.communityDownloads &&
        typeof saved.communityDownloads === 'object' &&
        !Array.isArray(saved.communityDownloads)
        ? Object.fromEntries(
          Object.entries(saved.communityDownloads).filter(
            ([id, count]) => typeof id === 'string' &&
              Number.isFinite(Number(count)) &&
              Number(count) > 0
          ).map(([id, count]) => [id, Math.round(Number(count))])
        )
        : {...defaults.communityDownloads}

      skillTreePins.value = Array.isArray(saved.skillTreePins)
        ? saved.skillTreePins.filter(id => typeof id === 'string')
        : [...defaults.skillTreePins]

      skillTreeLastUsed.value = saved.skillTreeLastUsed &&
        typeof saved.skillTreeLastUsed === 'object' &&
        !Array.isArray(saved.skillTreeLastUsed)
        ? Object.fromEntries(
          Object.entries(saved.skillTreeLastUsed).filter(
            ([id, stamp]) => typeof id === 'string' &&
              Number.isFinite(Number(stamp))
          ).map(([id, stamp]) => [id, Number(stamp)])
        )
        : {...defaults.skillTreeLastUsed}

      const savedTitles = saved.skillTreeTitles
      skillTreeTitles.value =
        savedTitles &&
        typeof savedTitles === 'object' &&
        !Array.isArray(savedTitles)
          ? Object.fromEntries(
            Object.entries(savedTitles).filter(
              ([id, title]) => typeof id === 'string' && typeof title === 'string'
            )
          )
          : {...defaults.skillTreeTitles}

      const savedCategories = saved.skillTreeCategories
      skillTreeCategories.value =
        savedCategories &&
        typeof savedCategories === 'object' &&
        !Array.isArray(savedCategories)
          ? Object.fromEntries(
            Object.entries(savedCategories).filter(
              ([id, category]) =>
                typeof id === 'string' &&
                ['class', 'general'].includes(category)
            )
          )
          : {...defaults.skillTreeCategories}

      skillHighlightMode.value =
        [
          'off',
          'focus',
          'focusUsage',
          'usage',
          'recency',
          'neglect',
          'mastery',
          'state'
        ].includes(saved.skillHighlightMode)
          ? saved.skillHighlightMode
          : defaults.skillHighlightMode
      skillHighlightStyle.value =
        ['glow', 'fade', 'ring'].includes(saved.skillHighlightStyle)
          ? saved.skillHighlightStyle
          : defaults.skillHighlightStyle
      skillHighlightRange.value =
        [7, 30, 90].includes(Number(saved.skillHighlightRange))
          ? Number(saved.skillHighlightRange)
          : defaults.skillHighlightRange
      skillUnlockAnimation.value =
        typeof saved.skillUnlockAnimation === 'boolean'
          ? saved.skillUnlockAnimation
          : defaults.skillUnlockAnimation
      learningTourAuto.value =
        typeof saved.learningTourAuto === 'boolean'
          ? saved.learningTourAuto
          : defaults.learningTourAuto
      learningTourAutoMs.value = Number.isFinite(Number(saved.learningTourAutoMs))
        ? Math.min(60000, Math.max(2000, Number(saved.learningTourAutoMs)))
        : defaults.learningTourAutoMs
      skillLayoutPreset.value = resolveLayoutStrategy(saved)
      skillSelectionMode.value =
        typeof saved.skillSelectionMode === 'boolean'
          ? saved.skillSelectionMode
          : defaults.skillSelectionMode

      // Fokus-Ansicht: genau die gespeicherten IDs übernehmen, Duplikate
      // und Nicht-Strings verwerfen. Die UI füllt leere Slots selbst auf.
      focusViewTreeIds.value = Array.isArray(saved.focusViewTreeIds)
        ? [...new Set(
          saved.focusViewTreeIds.filter(id => typeof id === 'string' && id)
        )].slice(0, 3)
        : [...defaults.focusViewTreeIds]

      focusViewScopeRoots.value = Array.isArray(saved.focusViewScopeRoots)
        ? saved.focusViewScopeRoots.slice(0, 3).map(
          id => (typeof id === 'string' && id ? id : null)
        )
        : [...defaults.focusViewScopeRoots]

      masteryDisplayMode.value =
        ['bar', 'levels'].includes(saved.masteryDisplayMode)
          ? saved.masteryDisplayMode
          : defaults.masteryDisplayMode

      skillProgressDefaultDisplay.value =
        MASTERY_DISPLAY_MODES.includes(saved.skillProgressDefaultDisplay)
          ? saved.skillProgressDefaultDisplay
          : (saved.masteryDisplayMode === 'levels'
            ? 'levels'
            : defaults.skillProgressDefaultDisplay)

      skillXpDefaultDisplay.value =
        XP_DISPLAY_MODES.includes(saved.skillXpDefaultDisplay)
          ? saved.skillXpDefaultDisplay
          : defaults.skillXpDefaultDisplay

      levelNamingStyle.value =
        LEVEL_NAMING_STYLES[saved.levelNamingStyle]
          ? saved.levelNamingStyle
          : defaults.levelNamingStyle

      skillTreePointStats.value = normalizeTreePointStats(
        saved.skillTreePointStats
      )

      subtreeViewState.value =
        saved.subtreeViewState &&
        typeof saved.subtreeViewState === 'object' &&
        !Array.isArray(saved.subtreeViewState)
          ? {...saved.subtreeViewState}
          : {...defaults.subtreeViewState}

      // Erst nach dem Laden darf automatisch gespeichert werden – sonst
      // würden die Defaults den gespeicherten Stand überschreiben.
      persistEnabled = true
      loadedOnce = true
    }

    /** Lädt die Settings nur, wenn der Store in dieser Sitzung noch leer ist. */
    async function ensureLoaded() {
      if (loadedOnce) {
        return
      }

      await loadStore()
    }

    // Einzige Quelle für gespeicherte Settings – wird auch vom Watcher
    // genutzt, damit Änderungen auf jeder Seite persistiert werden.
    function persistedState() {
      return {
        masteryShine: masteryShine.value,
        nodeHoverZoom: nodeHoverZoom.value,
        editorHistoryLimit: editorHistoryLimit.value,
        design: design.value,
        colorDesign: colorDesign.value,
        otherNodeDesign: otherNodeDesign.value,
        otherNodeColor: otherNodeColor.value,
        focusMode: focusMode.value,
        dimLevel: dimLevel.value,
        nodeTitleVisible: nodeTitleVisible.value,
        defaultGlowSystem: defaultGlowSystem.value,
        treeAppearance: treeAppearance.value,
        nodeProgressModes: nodeProgressModes.value,
        nodeBadgePlacement: nodeBadgePlacement.value,
        coverLayout: coverLayout.value,
        transparentMode: transparentMode.value,
        connectionArrows: connectionArrows.value,
        connectionStyle: connectionStyle.value,
        hoverHighlight: hoverHighlight.value,
        defaultEdgeType: defaultEdgeType.value,
        layoutSpacing: layoutSpacing.value,
        layoutAuto: layoutAuto.value,
        hauptpfadLayout: hauptpfadLayout.value,
        layoutEdgeStrength: layoutEdgeStrength.value !== false,
        activeSkillTreeId: activeSkillTreeId.value,
        lastTrainingCategory: lastTrainingCategory.value,
        trackingPointsPerMinute: trackingPointsPerMinute.value,
        trackingPointsPerMinuteLow: trackingPointsPerMinuteLow.value,
        trackingPointsPerMinuteHigh: trackingPointsPerMinuteHigh.value,
        trackingMasteryPerMinute: trackingMasteryPerMinute.value,
        trackingMasteryPerMinuteLow: trackingMasteryPerMinuteLow.value,
        trackingMasteryPerMinuteHigh: trackingMasteryPerMinuteHigh.value,
        trackingPointsPerRep: trackingPointsPerRep.value,
        trackingAnimateIndividually: trackingAnimateIndividually.value,
        trackCharacterPoints: trackCharacterPoints.value,
        buttonDesign: buttonDesign.value,
        toolbarDesign: toolbarDesign.value,
        uiToolbarPadding: uiToolbarPadding.value,
        uiToolbarGap: uiToolbarGap.value,
        uiToolbarBorder: uiToolbarBorder.value,
        uiButtonBorder: uiButtonBorder.value,
        uiTreeSelectBorder: uiTreeSelectBorder.value,
        uiToolbarBackground: uiToolbarBackground.value,
        uiToolbarBlur: uiToolbarBlur.value,
        subtreeLegacyDesign: subtreeLegacyDesign.value,
        customSkillTrees: customSkillTrees.value,
        skillTreeVisualParents: skillTreeVisualParents.value,
        removedSeedTrees: removedSeedTrees.value,
        customTemplates: customTemplates.value,
        workoutSkillPlaylist: workoutSkillPlaylist.value,
        hiddenSkillTrees: hiddenSkillTrees.value,
        skillTreeOrder: skillTreeOrder.value,
        characterPointPalette: characterPointPalette.value,
        communityDownloads: communityDownloads.value,
        skillTreeSort: skillTreeSort.value,
        skillTreePins: skillTreePins.value,
        skillTreeLastUsed: skillTreeLastUsed.value,
        skillTreeTitles: skillTreeTitles.value,
        skillTreeCategories: skillTreeCategories.value,
        skillHighlightMode: skillHighlightMode.value,
        skillHighlightStyle: skillHighlightStyle.value,
        skillHighlightRange: skillHighlightRange.value,
        skillUnlockAnimation: skillUnlockAnimation.value,
        learningTourAuto: learningTourAuto.value,
        learningTourAutoMs: learningTourAutoMs.value,
        skillLayoutPreset: skillLayoutPreset.value,
        skillSelectionMode: skillSelectionMode.value,
        focusViewTreeIds: focusViewTreeIds.value,
        focusViewScopeRoots: focusViewScopeRoots.value,
        masteryDisplayMode: masteryDisplayMode.value,
        skillProgressDefaultDisplay: skillProgressDefaultDisplay.value,
        skillXpDefaultDisplay: skillXpDefaultDisplay.value,
        levelNamingStyle: levelNamingStyle.value,
        skillTreePointStats: skillTreePointStats.value,
        subtreeViewState: subtreeViewState.value
      }
    }

    async function saveStore() {
      await storageService.save(
        STORAGE_KEYS.skilltreeSettings,
        persistedState()
      )
    }

    /** Merkt den zuletzt geöffneten Tree (Sortiermodus „Zuletzt benutzt“). */
    function markSkillTreeUsed(treeId) {
      if (!treeId) {
        return
      }

      skillTreeLastUsed.value = {
        ...skillTreeLastUsed.value,
        [treeId]: Date.now()
      }
    }

    /*
     * Persistenz zentral im Store: Änderungen an Design/Color Design und
     * allen übrigen Settings landen so auch dann im Storage (und damit im
     * Auto-Sync zum Nutzerkonto), wenn die Settings-UI nicht montiert war.
     * Kurz entprellt, damit Slider/Toggles nicht jeden Zwischenwert schreiben.
     */
    let persistEnabled = false
    let loadedOnce = false
    let persistTimer = null

    watch(
      persistedState,
      () => {
        if (!persistEnabled) {
          return
        }

        if (persistTimer !== null) {
          clearTimeout(persistTimer)
        }

        persistTimer = setTimeout(() => {
          persistTimer = null
          saveStore()
        }, 250)
      },
      {deep: true}
    )

    function resetStore() {

      masteryShine.value = defaults.masteryShine
      nodeHoverZoom.value = defaults.nodeHoverZoom
      design.value = defaults.design
      colorDesign.value = defaults.colorDesign
      otherNodeDesign.value = defaults.otherNodeDesign
      otherNodeColor.value = defaults.otherNodeColor
      focusMode.value = defaults.focusMode
      dimLevel.value = defaults.dimLevel
      nodeTitleVisible.value = defaults.nodeTitleVisible
      defaultGlowSystem.value = defaults.defaultGlowSystem
      treeAppearance.value = {...defaults.treeAppearance}
      nodeProgressModes.value = [...defaults.nodeProgressModes]
      nodeBadgePlacement.value = defaults.nodeBadgePlacement
      coverLayout.value = defaults.coverLayout
      transparentMode.value = defaults.transparentMode
      connectionArrows.value = defaults.connectionArrows
      connectionStyle.value = defaults.connectionStyle
      hoverHighlight.value = defaults.hoverHighlight
      defaultEdgeType.value = defaults.defaultEdgeType
      layoutSpacing.value = defaults.layoutSpacing
      layoutAuto.value = defaults.layoutAuto
      hauptpfadLayout.value = defaults.hauptpfadLayout
      layoutEdgeStrength.value = defaults.layoutEdgeStrength
      activeSkillTreeId.value = defaults.activeSkillTreeId
      lastTrainingCategory.value = defaults.lastTrainingCategory
      trackingPointsPerMinute.value = defaults.trackingPointsPerMinute
      trackingPointsPerMinuteLow.value = defaults.trackingPointsPerMinuteLow
      trackingPointsPerMinuteHigh.value = defaults.trackingPointsPerMinuteHigh
      trackingMasteryPerMinute.value = defaults.trackingMasteryPerMinute
      trackingMasteryPerMinuteLow.value = defaults.trackingMasteryPerMinuteLow
      trackingMasteryPerMinuteHigh.value = defaults.trackingMasteryPerMinuteHigh
      trackingPointsPerRep.value = defaults.trackingPointsPerRep
      trackingAnimateIndividually.value = defaults.trackingAnimateIndividually
      editorHistoryLimit.value = defaults.editorHistoryLimit
      trackCharacterPoints.value = defaults.trackCharacterPoints
      buttonDesign.value = defaults.buttonDesign
      toolbarDesign.value = defaults.toolbarDesign
      uiToolbarPadding.value = defaults.uiToolbarPadding
      uiToolbarGap.value = defaults.uiToolbarGap
      uiToolbarBorder.value = defaults.uiToolbarBorder
      uiButtonBorder.value = defaults.uiButtonBorder
      uiTreeSelectBorder.value = defaults.uiTreeSelectBorder
      uiToolbarBackground.value = defaults.uiToolbarBackground
      uiToolbarBlur.value = defaults.uiToolbarBlur
      subtreeLegacyDesign.value = defaults.subtreeLegacyDesign
      customSkillTrees.value = {...defaults.customSkillTrees}
      skillTreeVisualParents.value = {...defaults.skillTreeVisualParents}
      removedSeedTrees.value = [...defaults.removedSeedTrees]
      customTemplates.value = {...defaults.customTemplates}
      workoutSkillPlaylist.value = [...defaults.workoutSkillPlaylist]
      hiddenSkillTrees.value = [...defaults.hiddenSkillTrees]
      skillTreeOrder.value = [...defaults.skillTreeOrder]
      characterPointPalette.value = defaults.characterPointPalette
      communityDownloads.value = {...defaults.communityDownloads}
      skillTreeSort.value = defaults.skillTreeSort
      skillTreePins.value = [...defaults.skillTreePins]
      skillTreeLastUsed.value = {...defaults.skillTreeLastUsed}
      skillTreeTitles.value = {...defaults.skillTreeTitles}
      skillTreeCategories.value = {...defaults.skillTreeCategories}
      skillHighlightMode.value = defaults.skillHighlightMode
      skillHighlightStyle.value = defaults.skillHighlightStyle
      skillHighlightRange.value = defaults.skillHighlightRange
      skillUnlockAnimation.value = defaults.skillUnlockAnimation
      learningTourAuto.value = defaults.learningTourAuto
      learningTourAutoMs.value = defaults.learningTourAutoMs
      skillLayoutPreset.value = defaults.skillLayoutPreset
      skillSelectionMode.value = defaults.skillSelectionMode
      focusViewTreeIds.value = [...defaults.focusViewTreeIds]
      focusViewScopeRoots.value = [...defaults.focusViewScopeRoots]
      masteryDisplayMode.value = defaults.masteryDisplayMode
      skillProgressDefaultDisplay.value = defaults.skillProgressDefaultDisplay
      skillXpDefaultDisplay.value = defaults.skillXpDefaultDisplay
      levelNamingStyle.value = defaults.levelNamingStyle
      skillTreePointStats.value = {...defaults.skillTreePointStats}
      subtreeViewState.value = {...defaults.subtreeViewState}

      saveStore()
    }

    // endregion FUNCTIONS


    // region INITIALIZATION

    // Kein automatisches Laden hier: Der SkillTree ruft loadStore()
    // in onMounted explizit awaitend auf. Sonst würden asynchrone
    // Storage-Daten und der erste Render gegeneinander laufen.

    // endregion INITIALIZATION


    // region PUBLIC API

    return {
      masteryShine,
      nodeHoverZoom,
      editorHistoryLimit,
      design,
      colorDesign,
      otherNodeDesign,
      otherNodeColor,
      focusMode,
      dimLevel,
      nodeTitleVisible,
      defaultGlowSystem,
      treeAppearance,
      nodeProgressModes,
      nodeBadgePlacement,
      coverLayout,
      transparentMode,
      connectionArrows,
      connectionStyle,
      hoverHighlight,
      defaultEdgeType,
      layoutSpacing,
      layoutAuto,
      hauptpfadLayout,
      layoutEdgeStrength,
      activeSkillTreeId,
      lastTrainingCategory,
      trackingPointsPerMinute,
      trackingPointsPerMinuteLow,
      trackingPointsPerMinuteHigh,
      trackingMasteryPerMinute,
      trackingMasteryPerMinuteLow,
      trackingMasteryPerMinuteHigh,
      trackingPointsPerRep,
      trackingAnimateIndividually,
      trackCharacterPoints,
      buttonDesign,
      toolbarDesign,
      uiToolbarPadding,
      uiToolbarGap,
      uiToolbarBorder,
      uiButtonBorder,
      uiTreeSelectBorder,
      uiToolbarBackground,
      uiToolbarBlur,
      subtreeLegacyDesign,
      customSkillTrees,
      skillTreeVisualParents,
      removedSeedTrees,
      customTemplates,
      workoutSkillPlaylist,
      hiddenSkillTrees,
      skillTreeOrder,
      skillTreeSort,
      characterPointPalette,
      communityDownloads,
      skillTreePins,
      skillTreeLastUsed,
      skillTreeTitles,
      skillTreeCategories,
      skillHighlightMode,
      skillHighlightStyle,
      skillHighlightRange,
      skillUnlockAnimation,
      learningTourAuto,
      learningTourAutoMs,
      skillLayoutPreset,
      skillSelectionMode,
      focusViewTreeIds,
      focusViewScopeRoots,
      masteryDisplayMode,
      skillProgressDefaultDisplay,
      skillXpDefaultDisplay,
      levelNamingStyle,
      skillTreePointStats,
      subtreeViewState,

      loadStore,
      ensureLoaded,
      saveStore,
      markSkillTreeUsed,
      resetStore
    }

    // endregion PUBLIC API
  }
)
