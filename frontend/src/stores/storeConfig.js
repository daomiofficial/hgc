import { defineStore } from 'pinia'

export const storeConfig = defineStore('storeConfig', {

  // STATE
  state: () => ({
    cookiesAccepted: false,
    darkmodeActive: null,
    revealLayoutHeader: false
  })

  // // GETTERS
  // getters: {
  //   // getCookiesAccepted: (state = this.state) => state.cookiesAccepted
  // },
  //
  // // ACTIONS
  // actions: {
  //   // setCookiesAccepted (boolean) { this.cookiesAccepted = boolean },
  // }

})
