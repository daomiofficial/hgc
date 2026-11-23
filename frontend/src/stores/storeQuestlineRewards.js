/**
 * -------------------------------------------------------------------------
 * Questline-Rewards (Memory)
 *
 * Merkt sich den Punktestand beim Start eines Questline-Laufs. Alles, was
 * danach in Tools (Skilltree, Builder, RLG …) dazukommt, erscheint als
 * Mini-Zusammenfassung im Narrator und im Storyline-Verlauf.
 * Kein Storage, kein Sync.
 * -------------------------------------------------------------------------
 */

import {ref} from 'vue'
import {defineStore} from 'pinia'

export const useStoreQuestlineRewards = defineStore(
  'storeQuestlineRewards',
  () => {
    const runId = ref('')
    const baseline = ref(null)
    const summarizedRunId = ref('')

    function start(nextRunId, snapshot) {
      runId.value = String(nextRunId || '')
      baseline.value = snapshot ? {...snapshot} : null
    }

    function clear() {
      runId.value = ''
      baseline.value = null
    }

    function markSummarized(id) {
      summarizedRunId.value = String(id || '')
    }

    return {
      runId,
      baseline,
      summarizedRunId,

      start,
      clear,
      markSummarized
    }
  }
)
