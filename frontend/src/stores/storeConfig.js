import { defineStore } from 'pinia'

export const storeConfig = defineStore('storeConfig', {

  // STATE
  state: () => ({
    cookiesAccepted: false,
    darkmodeActive: null, //save dark mode state over sessions
    revealLayoutHeader: false //save header layout setting over sessions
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
