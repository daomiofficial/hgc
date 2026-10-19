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

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'

export const useRLGPagesStore = defineStore(
  'RLGPages',
  () => {

    // region STATE

    const moduleLayout = ref([])

    // endregion STATE


    // region FUNCTIONS

    async function loadStore() {
      const saved = await storageService.load(STORAGE_KEYS.rlgPage)

      if (!saved) {
        return
      }

      moduleLayout.value = saved
    }

    async function saveStore() {
      await storageService.save(STORAGE_KEYS.rlgPage, moduleLayout.value)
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
