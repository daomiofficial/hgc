import { defineStore } from 'pinia'

const LOCAL_STORAGE_KEY = 'hgc-config'

export const storeConfig = defineStore('storeConfig', {

  state: () => {
    const defaults = {
      cookiesAccepted: false,
      darkmodeActive: null,
      revealLayoutHeader: false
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
      console.error('Failed to load config:', error)

      return defaults
    }
  },

  actions: {

    saveSettings () {
      localStorage.setItem(
        LOCAL_STORAGE_KEY,
        JSON.stringify(this.$state)
      )
    }

  }
})
