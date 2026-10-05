/**
 * -------------------------------------------------------------------------
 * Challenges Store
 *
 * Beschreibung:
 * Verwaltet den Fortschritt der Challenges.
 *
 * Dieser Store enthält:
 * - challenge state
 * -------------------------------------------------------------------------
 */

import {defineStore} from 'pinia'
import {reactive} from 'vue'

export const storeChallenges = defineStore(
  'storeChallenges',
  () => {

    // region STATE

    const aboutBreath = reactive({
      fiveDeepBreaths: false,
      tenDeepBreaths: false,
      oneRoundWHM: false,
      threeRoundsWHM: false
    })

    // endregion STATE

    // region PUBLIC API

    return {
      aboutBreath
    }

    // endregion PUBLIC API
  }
)
