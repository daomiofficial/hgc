import {defineStore} from 'pinia'

const LOCAL_STORAGE_KEY = 'hgc-skilltree-settings'

export const useSkillTreeSettingsStore = defineStore('SkillTreeSettings', {
  state: () => {
    const defaults = {
      masteryShine: true,
      design: 'arcane',
      layoutSpacing: 'narrow',
      activeSkillTreeId: 'energysources'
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
        'Failed to load SkillTree settings:',
        error
      )

      return defaults
    }
  },

  actions: {

    // SAVES SKILLTREE SETTINGS
    saveSettings() {
      localStorage.setItem(
        LOCAL_STORAGE_KEY,
        JSON.stringify(this.$state)
      )
    }

  }
})
