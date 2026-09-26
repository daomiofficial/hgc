import {defineStore} from 'pinia'
import {getCssVar, AppFullscreen} from 'quasar'

const LOCAL_STORAGE_KEY = 'rlg.settings'

export const useRLGSettingsStore = defineStore('RLGSettings', {
  state: () => {
    const defaults = {
      localStorageKey: LOCAL_STORAGE_KEY,

      dense: true,
      darkMode: true,

      fullscreen: false,
      backgroundStars: false,

      mainHeaderActive: true,
      titleActive: true,
      subtitleActive: true,

      moduleTitleSize: 22,
      modulesDense: true,
      tickerModuleDense: false,

      colorPrimary: getCssVar('primary'),
      colorSecondary: getCssVar('secondary'),
      colorBackground: getCssVar('accent'),
      colorContainer: getCssVar('dark')
    }

    const saved = localStorage.getItem(LOCAL_STORAGE_KEY)

    if (!saved) {
      return defaults
    }

    try {
      return {
        ...defaults,
        ...JSON.parse(saved)
      }
    } catch (error) {
      console.error(
        'Failed to load RLG settings:',
        error
      )

      return defaults
    }
  },

  actions: {
    // SAVES ALL RLG SETTINGS
    saveSettings() {
      localStorage.setItem(
        LOCAL_STORAGE_KEY,
        JSON.stringify(this.$state)
      )
    },

    // ACTIVATES OR DEACTIVATES FULLSCREEN
    setFullscreen() {
      if (this.fullscreen) {
        AppFullscreen.request()
        .catch(error => {
          setTimeout(() => this.setFullscreen(), 1000)
          console.error(error)
        })

        return
      }

      AppFullscreen.exit()
      .catch(error => {
        console.error(error)
      })
    }
  }
})
