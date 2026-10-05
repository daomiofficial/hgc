/**
 * -------------------------------------------------------------------------
 * RLG Pages Store
 *
 * Beschreibung:
 * Verwaltet das Layout und die Datenobjekte der RLG-Seite.
 *
 * Dieser Store enthält:
 * - load, save & reset store
 * - module layout
 * -------------------------------------------------------------------------
 */

import {defineStore} from 'pinia'
import {ref} from 'vue'

const STORAGE_KEY = 'rlg.page'

export const useRLGPagesStore = defineStore(
  'RLGPages',
  () => {

    // region STATE

    const moduleLayout = ref([])

    // endregion STATE


    // region FUNCTIONS

    function loadStore() {
      const saved = localStorage.getItem(STORAGE_KEY)

      if (!saved) {
        return
      }

      try {
        moduleLayout.value = JSON.parse(saved)
      } catch (error) {
        console.error(
          'Failed to load RLG page layout:',
          error
        )
      }
    }

    function saveStore() {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(moduleLayout.value)
      )
    }

    function resetStore() {
      moduleLayout.value = []
      saveStore()
    }

    // endregion FUNCTIONS


    // region INITIALIZATION

    loadStore()

    // endregion INITIALIZATION


    // region PUBLIC API

    return {
      moduleLayout,
      loadStore,
      saveStore,
      resetStore
    }

    // endregion PUBLIC API
  }
)
