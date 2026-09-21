import { defineStore } from 'pinia'
import { getCssVar, AppFullscreen } from 'quasar'

export const useRLGSettingsStore = defineStore('RLGSettings', {
  /**
   * holds entity with data objects
   * @returns {{colorPrimary: string, localStorageKey: string, colorBackground: string, titleActive: boolean, mainHeaderActive: boolean, backgroundStars: boolean, colorContainer: string, colorSecondary: string, darkMode: boolean, subtitleActive: boolean, dense: boolean}}
   */
  state: () => ({
    localStorageKey: 'rlg.settings',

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
    colorBackground: getCssVar('accent'), // quasar workaround
    colorContainer: getCssVar('dark') // quasar workaround
  }),

  /**
   * actions (like functions) (incl. setters)
   */
  actions: {
    /**
     * Activates/deactivates fullscreen
     */
    setFullscreen () {
      if (this.fullscreen) {
        AppFullscreen.request()
          .then(() => {
          // success!
          // console.log('suc')
          })
          .catch(err => {
          // oh, no!!!
            setTimeout(() => this.setFullscreen(), 1000)
            console.log(err)
          })
      } else {
        AppFullscreen.exit()
          .then(() => {
          // success!
          })
          .catch(err => {
          // oh, no!!!
            console.log(err)
          })
      }
    }
  }
})
