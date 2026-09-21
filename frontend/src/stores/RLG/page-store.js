import { defineStore } from 'pinia'

export const useRLGPagesStore = defineStore('RLGPages', {
  /**
   * holds data entity with internal objects
   * @returns {{page1: *[]}} Array of page1
   */
  state: () => ({
    localStorageKey: 'rlg.page',
    page1: Array // holds page structure and data objects
  }),

  /**
   * actions (like functions) (incl. setters)
   */
  actions: {
    setLocalStorage () {
      localStorage.setItem(this.localStorageKey, JSON.stringify(this.page1))
    },
    getLocalStorage () {
      this.page1 = JSON.parse(localStorage.getItem(this.localStorageKey))
    }
  }
})
