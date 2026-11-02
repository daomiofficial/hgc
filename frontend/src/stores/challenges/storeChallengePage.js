/**
 * -------------------------------------------------------------------------
 * Challenge Page Store (Legacy)
 *
 * Beschreibung:
 * Verwaltet die alten lokalen Herausforderungen aus der MVP-Version.
 *
 * Seit Phase 2 laufen neue Herausforderungen über Supabase
 * (storeCloudChallenges). Dieser Store hält den lokalen Altbestand
 * nur noch lesbar, damit keine Nutzerdaten verschwinden. Löschen ist
 * weiterhin möglich; Anlegen/Bearbeiten/Eintragen nicht mehr.
 * -------------------------------------------------------------------------
 */

import {defineStore} from 'pinia'
import {ref} from 'vue'

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'
import {normalizeChallenges} from '@/data/challenges/challengeData'

export const useChallengePageStore = defineStore(
  'ChallengePage',
  () => {

    // region STATE

    const challenges = ref([])
    const loaded = ref(false)

    // endregion STATE


    // region FUNCTIONS

    async function loadStore() {
      const saved = await storageService.load(STORAGE_KEYS.challenges)

      challenges.value = normalizeChallenges(saved)
      loaded.value = true
    }

    async function saveStore() {
      await storageService.save(STORAGE_KEYS.challenges, challenges.value)
    }

    /**
     * Löscht eine lokale Alt-Challenge samt Einträgen.
     *
     * @param {string} id Challenge-ID
     */
    function removeChallenge(id) {
      challenges.value = challenges.value.filter(challenge => challenge.id !== id)

      void saveStore()
    }

    /**
     * Löscht alle lokalen Alt-Challenges.
     */
    function resetStore() {
      challenges.value = []

      void saveStore()
    }

    // endregion FUNCTIONS


    // region PUBLIC API

    return {
      challenges,
      loaded,
      loadStore,
      removeChallenge,
      resetStore
    }

    // endregion PUBLIC API
  }
)
