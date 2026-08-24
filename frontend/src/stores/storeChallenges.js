import { defineStore } from 'pinia'

export const storeChallenges = defineStore('storeChallenges', {
  // STATE
  state: () => ({
    aboutBreath: {
      fiveDeepBreaths: false,
      tenDeepBreaths: false,
      oneRoundWHM: false,
      threeRoundsWHM: false
    }
  })
})
