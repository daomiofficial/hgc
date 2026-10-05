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

const STORAGE_KEY = 'hgc-skilltree-settings'

export const useSkillTreeSettingsStore = defineStore(
  'SkillTreeSettings',
  () => {

    // region STATE

    const defaults = {
      masteryShine: true,
      design: 'arcane',
      layoutSpacing: 'narrow',
      activeSkillTreeId: 'energysources'
    }

    const masteryShine = ref(defaults.masteryShine)
    const design = ref(defaults.design)
    const layoutSpacing = ref(defaults.layoutSpacing)
    const activeSkillTreeId = ref(defaults.activeSkillTreeId)

    // endregion STATE


    // region FUNCTIONS

    function loadStore() {
      const saved =
        localStorage.getItem(STORAGE_KEY)

      if (!saved) {
        return
      }

      try {
        const state = JSON.parse(saved)

        masteryShine.value = state.masteryShine ?? defaults.masteryShine
        design.value = state.design ?? defaults.design
        layoutSpacing.value = state.layoutSpacing ?? defaults.layoutSpacing
        activeSkillTreeId.value = state.activeSkillTreeId ?? defaults.activeSkillTreeId

      } catch (error) {
        console.error(
          'Failed to load SkillTree settings:',
          error
        )
      }
    }

    function saveStore() {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          masteryShine: masteryShine.value,
          design: design.value,
          layoutSpacing: layoutSpacing.value,
          activeSkillTreeId: activeSkillTreeId.value
        })
      )
    }

    function resetStore() {

      masteryShine.value = defaults.masteryShine
      design.value = defaults.design
      layoutSpacing.value = defaults.layoutSpacing
      activeSkillTreeId.value = defaults.activeSkillTreeId

      saveStore()
    }

    // endregion FUNCTIONS


    // region INITIALIZATION

    loadStore()

    // endregion INITIALIZATION


    // region PUBLIC API

    return {
      masteryShine,
      design,
      layoutSpacing,
      activeSkillTreeId,

      loadStore,
      saveStore,
      resetStore
    }

    // endregion PUBLIC API
  }
)
