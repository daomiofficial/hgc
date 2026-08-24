import { defineStore } from 'pinia'

export const storeBuilder = defineStore('storeBuilder', {
  /**
   * holds data entity with internal objects
   * @returns {{builderData: ArrayConstructor}} Array of page1
   */
  state: () => ({
    builderData: Array // holds page structure and data objects
  })
})
