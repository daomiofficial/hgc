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
import {reactive} from 'vue'
import {getCssVar, setCssVar} from "quasar";

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'

export const useStoreConfig = defineStore(
  'storeConfig',
  () => {

    // region STATE
    const defaults = {
      cookiesAccepted: false,
      darkmodeActive: true, // true = dark, false = light, null = system
      revealLayoutHeader: false,
      backgroundStars: 'overlay',

      // colouring
      colorPrimary: getCssVar('primary'),
      // colorBackground: getCssVar('accent'),
    }

    const settings = reactive({...defaults})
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

      applyColors()
    }

    async function saveStore() {
      await storageService.save(STORAGE_KEYS.config, settings)
    }

    function resetStore() {
      Object.assign(settings, defaults)
      applyColors()
      saveStore()
    }

    function applyColors() {
      setCssVar('primary', settings.colorPrimary)
      setCssVar('secondary', 'color-mix(in srgb, var(--q-primary) 60%, black)')
      setCssVar('accent', 'color-mix(in srgb, var(--q-primary) 80%, white)')
      // setCssVar('accent', settings.colorBackground)
    }

    // endregion FUNCTIONS


    // region INITIALIZATION

    loadStore()

    // endregion INITIALIZATION


    // region PUBLIC API
    return {
      settings,
      loadStore,
      saveStore,
      resetStore
    }
    // endregion PUBLIC API
  }
)
