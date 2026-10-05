/**
 * -------------------------------------------------------------------------
 * RLG Settings Store
 *
 * Beschreibung:
 * Verwaltet die Einstellungen des RLG-Moduls.
 *
 * Dieser Store enthält:
 * - load, save & reset store
 * - layout & display settings
 * - fullscreen handling
 * -------------------------------------------------------------------------
 */

import {defineStore} from 'pinia'
import {reactive} from 'vue'
import {getCssVar, AppFullscreen} from 'quasar'

const STORAGE_KEY = 'rlg.settings'

export const useRLGSettingsStore = defineStore(
  'RLGSettings',
  () => {

    // region STATE
    const defaults = {
      // objects & titles
      mainHeaderActive: true,
      titleActive: true,
      subtitleActive: true,

      // layout
      dense: true,
      moduleTitleSize: 22,
      modulesDense: true,
      tickerModuleDense: false,
      fullscreen: false,

      colorPrimary: getCssVar('primary'),
      colorSecondary: getCssVar('secondary'),
      colorBackground: getCssVar('accent'),
      colorContainer: getCssVar('dark')
    }

    const settings = reactive({...defaults})

    // endregion STATE


    // region FUNCTIONS

    function loadStore() {
      const saved = localStorage.getItem(STORAGE_KEY)

      if (!saved) {
        return
      }

      try {
        Object.assign(
          settings,
          defaults,
          JSON.parse(saved)
        )
      } catch (error) {
        console.error(
          'Failed to load RLG settings:',
          error
        )
      }
    }

    // SAVES ALL RLG SETTINGS
    function saveStore() {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(settings)
      )
    }

    function resetStore() {
      Object.assign(settings, defaults)
      saveStore()
    }

    // endregion FUNCTIONS


    // region FULLSCREEN

    // ACTIVATES OR DEACTIVATES FULLSCREEN
    function setFullscreen() {
      if (settings.fullscreen) {
        AppFullscreen.request()
        .catch(error => {
          setTimeout(() => setFullscreen(), 1000)
          console.error(error)
        })

        return
      }

      AppFullscreen.exit()
      .catch(error => {
        console.error(error)
      })
    }

    // endregion FULLSCREEN


    // region INITIALIZATION

    loadStore()

    // endregion INITIALIZATION


    // region PUBLIC API

    return {
      settings,

      loadStore,
      saveStore,
      resetStore,
      setFullscreen
    }

    // endregion PUBLIC API
  }
)
