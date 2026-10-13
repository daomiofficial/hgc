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

const STORAGE_KEY = 'hgc-config'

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

    function loadStore() {
      const saved = localStorage.getItem(STORAGE_KEY)

      if (!saved) {
        applyColors()
        return
      }

      try {
        Object.assign(
          settings,
          defaults,
          JSON.parse(saved)
        )
      } catch (error) {
        console.error('Failed to load config:', error)
      }

      applyColors()
    }

    function saveStore() {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(settings)
      )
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
