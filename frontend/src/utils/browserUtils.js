import { computed } from 'vue'
import { storeConfig } from 'stores/storeConfig'
import { storeChallenges } from 'stores/storeChallenges'
import { storeBuilder } from 'stores/storeBuilder'

// region VARIABLES

const StoreConfig = computed(() => storeConfig())
const StoreChallenges = computed(() => storeChallenges())
// const StoreBuilder = computed(() => storeBuilder())

// endregion

// region EXPORT FUNCTIONS

/**
 * Set global config in browser storage
 */
export function setLocalDataToBrowser () {
  if (StoreConfig.value.cookiesAccepted) {
    setLocalStorage({
      StoreConfig: StoreConfig.value.$state,
      StoreChallenges: StoreChallenges.value.$state,
      // StoreBuilder: StoreBuilder.value.$state
    })
  }
}

/**
 * Get global config from browser storage
 */
export function setBrowserDataToLocal () {
  // get local storage from browser
  const data = getLocalStorage()

  if (data) {
    setLocalStores(data)
  }

  setLocalStoresDefaultValues()
}

/**
 * Get the global language as string
 * @returns {string} 'de' or 'en' depending on browser language
 */
export function getGlobalLanguage () {
  if (navigator.language.slice(0, 2) === 'de') {
    return 'de'
  } else {
    return 'en'
  }
}

// endregion

// region HELPER FUNCTIONS
export function getLocalStorage () {
  return JSON.parse(localStorage.getItem('hgc.data'))
}

function setLocalStorage (data) {
  localStorage.setItem('hgc.data', JSON.stringify(data))
}

/**
 * Set the global stores data to the given data
 * @param data data for stores
 */
function setLocalStores (data) {
  // set config store
  StoreConfig.value.$state = data.StoreConfig
  // set challenges store
  StoreChallenges.value.$state = data.StoreChallenges
  // set builder store
  // StoreBuilder.value.$state = data.StoreBuilder
}

/**
 * Set the global stores default data, if not set by browser data
 */
function setLocalStoresDefaultValues () {
  // set color theme
  if (StoreConfig.value.darkmodeActive === null) {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      // dark mode
      StoreConfig.value.darkmodeActive = true
    } else {
      // light mode
      StoreConfig.value.darkmodeActive = false
    }
  }
}

// endregion
