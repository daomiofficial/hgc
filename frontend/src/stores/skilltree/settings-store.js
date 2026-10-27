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
      coverLayout: false,
      layoutSpacing: 'narrow',
      activeSkillTreeId: 'energysources',
      // Zuletzt beim Skill-Tracking gewählte Kategorie.
      lastTrainingCategory: DEFAULT_TRAINING_CATEGORY
    }

    const masteryShine = ref(defaults.masteryShine)
    const design = ref(defaults.design)
    const coverLayout = ref(defaults.coverLayout)
    const layoutSpacing = ref(defaults.layoutSpacing)
    const activeSkillTreeId = ref(defaults.activeSkillTreeId)
    const lastTrainingCategory = ref(defaults.lastTrainingCategory)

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
      layoutSpacing.value = saved.layoutSpacing ?? defaults.layoutSpacing
      activeSkillTreeId.value =
        saved.activeSkillTreeId ?? defaults.activeSkillTreeId
      lastTrainingCategory.value =
        saved.lastTrainingCategory ?? defaults.lastTrainingCategory
    }

    async function saveStore() {
      await storageService.save(
        STORAGE_KEYS.skilltreeSettings,
        {
          masteryShine: masteryShine.value,
          design: design.value,
          coverLayout: coverLayout.value,
          layoutSpacing: layoutSpacing.value,
          activeSkillTreeId: activeSkillTreeId.value,
          lastTrainingCategory: lastTrainingCategory.value
        }
      )
    }

    function resetStore() {

      masteryShine.value = defaults.masteryShine
      design.value = defaults.design
      coverLayout.value = defaults.coverLayout
      layoutSpacing.value = defaults.layoutSpacing
      activeSkillTreeId.value = defaults.activeSkillTreeId
      lastTrainingCategory.value = defaults.lastTrainingCategory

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
      layoutSpacing,
      activeSkillTreeId,
      lastTrainingCategory,

      loadStore,
      saveStore,
      resetStore
    }

    // endregion PUBLIC API
  }
)
