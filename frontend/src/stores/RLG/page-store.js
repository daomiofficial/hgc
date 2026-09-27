import { defineStore } from 'pinia'

const LOCAL_STORAGE_KEY = 'rlg.page'

export const useRLGPagesStore = defineStore('RLGPages', {
  /**
   * Holds the RLG module layout and data objects.
   */
  state: () => ({
    moduleLayout: []
  }),

  actions: {
    setLocalStorage () {
      localStorage.setItem(
        LOCAL_STORAGE_KEY,
        JSON.stringify(this.moduleLayout)
      )
    },

    getLocalStorage () {
      this.moduleLayout = JSON.parse(
        localStorage.getItem(LOCAL_STORAGE_KEY)
      )
    }
  }
})
