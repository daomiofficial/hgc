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
import {ref} from 'vue'

import {DEFAULT_TRAINING_CATEGORY} from '@/data/workout/videoCategories'
import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'

export const useSkillTreeSettingsStore = defineStore(
  'SkillTreeSettings',
  () => {

    // region STATE

    const defaults = {
      masteryShine: true,
      design: 'arcane',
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
      // Layout-Modus: 'compact' (bisher) oder 'strict' (nur Prerequisite).
      layoutMode: 'compact',
      // Typ, mit dem neue Verbindungen angelegt werden.
      defaultEdgeType: 'related',
      layoutSpacing: 'narrow',
      activeSkillTreeId: 'example',
      // Zuletzt beim Skill-Tracking gewählte Kategorie.
      lastTrainingCategory: DEFAULT_TRAINING_CATEGORY,
      // Vom Nutzer erstellte Skilltrees (nur Metadaten, Inhalte liegen
      // im Skilltree-Store unter hgc-skilltrees).
      customSkillTrees: {},
      // Staging-Playlist für den Workout Builder (Video-Snapshots aus
      // Skill-Inhalten). Bewusst noch in den Settings; bei Ausbau
      // (mehrere Listen, Referenzen) eigener Store.
      workoutSkillPlaylist: [],
      // Ausgeblendete Skilltrees (Seed- und eigene).
      hiddenSkillTrees: [],
      // Anzeigereihenfolge der Skilltrees (Select + Verwaltungsmenü).
      skillTreeOrder: [],
      // Expand/Collapse-Zustand eingebetteter Sub-Trees:
      // { 'mainId:subTreeId': {expanded: boolean} }
      subtreeViewState: {}
    }

    const masteryShine = ref(defaults.masteryShine)
    const design = ref(defaults.design)
    const coverLayout = ref(defaults.coverLayout)
    const transparentMode = ref(defaults.transparentMode)
    const connectionArrows = ref(defaults.connectionArrows)
    const connectionStyle = ref(defaults.connectionStyle)
    const hoverHighlight = ref(defaults.hoverHighlight)
    const layoutMode = ref(defaults.layoutMode)
    const defaultEdgeType = ref(defaults.defaultEdgeType)
    const layoutSpacing = ref(defaults.layoutSpacing)
    const activeSkillTreeId = ref(defaults.activeSkillTreeId)
    const lastTrainingCategory = ref(defaults.lastTrainingCategory)
    const customSkillTrees = ref({...defaults.customSkillTrees})
    const workoutSkillPlaylist = ref([...defaults.workoutSkillPlaylist])
    const hiddenSkillTrees = ref([...defaults.hiddenSkillTrees])
    const skillTreeOrder = ref([...defaults.skillTreeOrder])
    const subtreeViewState = ref({...defaults.subtreeViewState})

    // endregion STATE


    // region FUNCTIONS

    async function loadStore() {
      const saved = await storageService.load(
        STORAGE_KEYS.skilltreeSettings
      )

      if (!saved) {
        return
      }

      masteryShine.value = saved.masteryShine ?? defaults.masteryShine
      design.value = saved.design ?? defaults.design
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
      layoutMode.value =
        saved.layoutMode === 'strict' || saved.layoutMode === 'compact'
          ? saved.layoutMode
          : defaults.layoutMode
      defaultEdgeType.value =
        ['prerequisite', 'recommended', 'possibility', 'related'].includes(saved.defaultEdgeType)
          ? saved.defaultEdgeType
          : defaults.defaultEdgeType
      layoutSpacing.value = saved.layoutSpacing ?? defaults.layoutSpacing
      activeSkillTreeId.value =
        saved.activeSkillTreeId ?? defaults.activeSkillTreeId
      lastTrainingCategory.value =
        saved.lastTrainingCategory ?? defaults.lastTrainingCategory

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

      subtreeViewState.value =
        saved.subtreeViewState &&
        typeof saved.subtreeViewState === 'object' &&
        !Array.isArray(saved.subtreeViewState)
          ? {...saved.subtreeViewState}
          : {...defaults.subtreeViewState}
    }

    async function saveStore() {
      await storageService.save(
        STORAGE_KEYS.skilltreeSettings,
        {
          masteryShine: masteryShine.value,
          design: design.value,
          coverLayout: coverLayout.value,
          transparentMode: transparentMode.value,
          connectionArrows: connectionArrows.value,
          connectionStyle: connectionStyle.value,
          hoverHighlight: hoverHighlight.value,
          layoutMode: layoutMode.value,
          defaultEdgeType: defaultEdgeType.value,
          layoutSpacing: layoutSpacing.value,
          activeSkillTreeId: activeSkillTreeId.value,
          lastTrainingCategory: lastTrainingCategory.value,
          customSkillTrees: customSkillTrees.value,
          workoutSkillPlaylist: workoutSkillPlaylist.value,
          hiddenSkillTrees: hiddenSkillTrees.value,
          skillTreeOrder: skillTreeOrder.value,
          subtreeViewState: subtreeViewState.value
        }
      )
    }

    function resetStore() {

      masteryShine.value = defaults.masteryShine
      design.value = defaults.design
      coverLayout.value = defaults.coverLayout
      transparentMode.value = defaults.transparentMode
      connectionArrows.value = defaults.connectionArrows
      connectionStyle.value = defaults.connectionStyle
      hoverHighlight.value = defaults.hoverHighlight
      layoutMode.value = defaults.layoutMode
      defaultEdgeType.value = defaults.defaultEdgeType
      layoutSpacing.value = defaults.layoutSpacing
      activeSkillTreeId.value = defaults.activeSkillTreeId
      lastTrainingCategory.value = defaults.lastTrainingCategory
      customSkillTrees.value = {...defaults.customSkillTrees}
      workoutSkillPlaylist.value = [...defaults.workoutSkillPlaylist]
      hiddenSkillTrees.value = [...defaults.hiddenSkillTrees]
      skillTreeOrder.value = [...defaults.skillTreeOrder]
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
      design,
      coverLayout,
      transparentMode,
      connectionArrows,
      connectionStyle,
      hoverHighlight,
      layoutMode,
      defaultEdgeType,
      layoutSpacing,
      activeSkillTreeId,
      lastTrainingCategory,
      customSkillTrees,
      workoutSkillPlaylist,
      hiddenSkillTrees,
      skillTreeOrder,
      subtreeViewState,

      loadStore,
      saveStore,
      resetStore
    }

    // endregion PUBLIC API
  }
)
