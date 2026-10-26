/**
 * -------------------------------------------------------------------------
 * Challenge Page Store
 *
 * Beschreibung:
 * Verwaltet die lokal gespeicherten Herausforderungen.
 *
 * Dieser Store enthält:
 * - load, save & reset store
 * - CRUD für Challenges
 * - Einträge (Werte) pro Teilnehmer
 * -------------------------------------------------------------------------
 */

import {defineStore} from 'pinia'
import {ref} from 'vue'

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'
import {
  CHALLENGE_STATUS_ACTIVE,
  CHALLENGE_STATUS_FINISHED,
  createEmptyChallenge,
  normalizeChallenges
} from '@/data/challenges/challengeData'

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
     * Legt eine neue Herausforderung an.
     *
     * @param {Object} payload {title, description, unit, playerOne, playerTwo}
     * @returns {Object} Die neue Challenge
     */
    function createChallenge(payload) {
      const challenge = createEmptyChallenge()

      challenge.title = payload.title.trim()
      challenge.description = payload.description.trim()
      challenge.unit = payload.unit.trim()
      challenge.participants[0].name = payload.playerOne.trim()
      challenge.participants[1].name = payload.playerTwo.trim()

      challenges.value.unshift(challenge)
      void saveStore()

      return challenge
    }

    /**
     * Ändert die Stammdaten einer Herausforderung.
     *
     * @param {string} id Challenge-ID
     * @param {Object} payload {title, description, unit, playerOne, playerTwo}
     */
    function updateChallenge(id, payload) {
      const challenge = challenges.value.find(entry => entry.id === id)

      if (!challenge) {
        return
      }

      challenge.title = payload.title.trim()
      challenge.description = payload.description.trim()
      challenge.unit = payload.unit.trim()
      challenge.participants[0].name = payload.playerOne.trim()
      challenge.participants[1].name = payload.playerTwo.trim()
      challenge.updatedAt = Date.now()

      void saveStore()
    }

    /**
     * Löscht eine Herausforderung samt Einträgen.
     *
     * @param {string} id Challenge-ID
     */
    function removeChallenge(id) {
      challenges.value = challenges.value.filter(challenge => challenge.id !== id)

      void saveStore()
    }

    /**
     * Beendet oder öffnet eine Herausforderung wieder.
     *
     * @param {string} id Challenge-ID
     */
    function toggleStatus(id) {
      const challenge = challenges.value.find(entry => entry.id === id)

      if (!challenge) {
        return
      }

      challenge.status = challenge.status === CHALLENGE_STATUS_ACTIVE
        ? CHALLENGE_STATUS_FINISHED
        : CHALLENGE_STATUS_ACTIVE
      challenge.updatedAt = Date.now()

      void saveStore()
    }

    /**
     * Trägt einen Wert für einen Teilnehmer ein.
     *
     * @param {string} challengeId Challenge-ID
     * @param {string} participantId Teilnehmer-ID
     * @param {number} amount Wert
     * @param {string} [note] Notiz
     */
    function addEntry(challengeId, participantId, amount, note = '') {
      const challenge = challenges.value.find(entry => entry.id === challengeId)
      const numericAmount = Number(amount)

      if (
        !challenge ||
        challenge.status !== CHALLENGE_STATUS_ACTIVE ||
        !Number.isFinite(numericAmount) ||
        numericAmount <= 0 ||
        !challenge.participants.some(participant => participant.id === participantId)
      ) {
        return
      }

      challenge.entries.push({
        id: crypto.randomUUID(),
        participantId,
        amount: numericAmount,
        note: String(note ?? '').trim(),
        createdAt: Date.now()
      })
      challenge.updatedAt = Date.now()

      void saveStore()
    }

    /**
     * Löscht einen einzelnen Eintrag.
     *
     * @param {string} challengeId Challenge-ID
     * @param {string} entryId Eintrags-ID
     */
    function removeEntry(challengeId, entryId) {
      const challenge = challenges.value.find(entry => entry.id === challengeId)

      if (!challenge || challenge.status !== CHALLENGE_STATUS_ACTIVE) {
        return
      }

      challenge.entries = challenge.entries.filter(entry => entry.id !== entryId)
      challenge.updatedAt = Date.now()

      void saveStore()
    }

    /**
     * Löscht alle Herausforderungen (z. B. für einen späteren Reset).
     */
    function resetStore() {
      challenges.value = []

      void saveStore()
    }

    // endregion FUNCTIONS


    // region INITIALIZATION

    void loadStore()

    // endregion INITIALIZATION


    // region PUBLIC API

    return {
      challenges,
      loaded,

      loadStore,
      saveStore,
      createChallenge,
      updateChallenge,
      removeChallenge,
      toggleStatus,
      addEntry,
      removeEntry,
      resetStore
    }

    // endregion PUBLIC API
  }
)
