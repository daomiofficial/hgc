/**
 * -------------------------------------------------------------------------
 * Cloud Challenge Store
 *
 * Beschreibung:
 * Hält die geteilten Herausforderungen aus Supabase. Die Anzeige läuft
 * über dasselbe Challenge-Modell wie der lokale Altbestand.
 *
 * Es gibt bewusst keinen localStorage-Key: geteilte Challenges dürfen
 * nicht als privates JSON über den Auto-Sync wandern.
 * -------------------------------------------------------------------------
 */

import {defineStore} from 'pinia'
import {computed, ref} from 'vue'

import {supabase} from '@/services/supabase'
import {getSessionInfo} from '@/services/auth/session'
import {useStoreConfig} from '@/stores/storeConfig'
import {normalizeHexColor} from '@/utils/colorUtils'
import {
  addChallengeEntry,
  createChallenge,
  deleteChallenge,
  deleteChallengeEntry,
  finishChallenge,
  getChallenges,
  reopenChallenge,
  respondToChallenge
} from '@/services/challenges/challengeApi'
import {
  startChallengeRealtime,
  stopChallengeRealtime
} from '@/services/challenges/realtimeChallenges'
import {
  sortChallengeViews,
  toCloudChallengeView
} from '@/data/challenges/challengeData'

export const useCloudChallengesStore = defineStore(
  'CloudChallenges',
  () => {

    // region STATE

    const session = ref(null)
    const challenges = ref([])

    const loading = ref(false)
    const loaded = ref(false)
    const error = ref('')

    let authListenerBound = false
    let loadPromise = null
    let realtimeWanted = false

    // endregion STATE


    // region COMPUTED

    const isLoggedIn = computed(() => Boolean(session.value))
    const currentUserId = computed(() => session.value?.userId ?? null)

    const storeConfig = useStoreConfig()

    const views = computed(() => {
      const ownColor = normalizeHexColor(storeConfig.activeColorPrimary)
      const mapped = challenges.value.map(challenge => {
        const view = toCloudChallengeView(challenge, currentUserId.value)

        // Eigene Primärfarbe auch lokal sofort anzeigen, bevor der
        // Profil-Abgleich sie in Supabase aktualisiert hat.
        if (ownColor && currentUserId.value) {
          view.participants = view.participants.map(participant => {
            return participant.id === currentUserId.value
              ? {...participant, primaryColor: ownColor}
              : participant
          })
        }

        return view
      })

      return sortChallengeViews(mapped)
    })

    // endregion COMPUTED


    // region FUNCTIONS

    /**
     * Reagiert auf An-/Abmeldung, wenn der Store bereits geöffnet war.
     */
    function bindAuthListener() {
      if (authListenerBound) {
        return
      }

      authListenerBound = true

      supabase.auth.onAuthStateChange(event => {
        if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') {
          void loadStore()
        }
      })
    }

    /**
     * Lädt Session und alle Challenges des aktuellen Users.
     * Mehrfachaufrufe teilen sich einen laufenden Ladevorgang; nach einer
     * Mutation wird mit force=true anschließend frisch nachgeladen.
     *
     * @param {{force?: boolean}} [options] force = nach laufendem Load neu laden
     */
    async function loadStore({force = false} = {}) {
      bindAuthListener()

      if (loadPromise) {
        await loadPromise

        if (!force) {
          return
        }
      }

      loadPromise = fetchStore()

      try {
        return await loadPromise
      } finally {
        loadPromise = null
      }
    }

    /**
     * Führt den eigentlichen Ladevorgang aus.
     */
    async function fetchStore() {
      loading.value = true
      error.value = ''

      try {
        session.value = await getSessionInfo()

        if (!session.value) {
          challenges.value = []
          stopChallengeRealtime()
          return
        }

        challenges.value = await getChallenges()

        if (realtimeWanted) {
          startChallengeRealtime(handleRealtimeChange)
        }
      } catch (loadError) {
        console.error('Herausforderungen konnten nicht geladen werden:', loadError)

        error.value = loadError?.message ?? 'Unbekannter Fehler.'
      } finally {
        loaded.value = true
        loading.value = false
      }
    }

    /**
     * Realtime-Signal: Übersicht neu laden. Der Service debounced bereits.
     */
    function handleRealtimeChange() {
      void loadStore({force: true})
    }

    /**
     * Startet den Realtime-Kanal, sobald die Seite ihn braucht.
     * Mehrfachaufrufe sind unkritisch.
     */
    function startRealtime() {
      realtimeWanted = true

      if (session.value) {
        startChallengeRealtime(handleRealtimeChange)
      }
    }

    /**
     * Schließt den Realtime-Kanal (z. B. beim Verlassen der Seite).
     */
    function stopRealtime() {
      realtimeWanted = false
      stopChallengeRealtime()
    }

    /**
     * Neue Herausforderung an einen Freund senden.
     *
     * @param {{friendIds: string[], title: string, description: string, unit: string}} payload
     * @returns {Promise<Object>} Ergebnis
     */
    async function create(payload) {
      const result = await createChallenge(payload)

      await loadStore({force: true})

      return result
    }

    /**
     * Einladung annehmen oder ablehnen.
     *
     * @param {string} challengeId Challenge-ID
     * @param {boolean} accept true = annehmen
     * @returns {Promise<Object>} Ergebnis
     */
    async function respond(challengeId, accept) {
      const result = await respondToChallenge(challengeId, accept)

      await loadStore({force: true})

      return result
    }

    /**
     * Eigenen Wert eintragen.
     *
     * @param {string} challengeId Challenge-ID
     * @param {number} amount Wert
     * @param {string} note Notiz
     * @param {string} [clientId] Idempotenz-ID
     * @param {string|null} [periodKey] Datum für Check-ins
     * @returns {Promise<Object>} Eintrag
     */
    async function addEntry(
      challengeId,
      amount,
      note,
      clientId,
      periodKey = null
    ) {
      const result = await addChallengeEntry(
        challengeId,
        amount,
        note,
        clientId ?? crypto.randomUUID(),
        periodKey
      )

      await loadStore({force: true})

      return result
    }

    /**
     * Eigenen Eintrag löschen.
     *
     * @param {string} entryId Eintrags-ID
     * @returns {Promise<boolean>} true = gelöscht
     */
    async function removeEntry(entryId) {
      const removed = await deleteChallengeEntry(entryId)

      await loadStore({force: true})

      return removed
    }

    /**
     * Challenge beenden.
     *
     * @param {string} challengeId Challenge-ID
     * @returns {Promise<Object>} Ergebnis
     */
    async function finish(challengeId) {
      const result = await finishChallenge(challengeId)

      await loadStore({force: true})

      return result
    }

    /**
     * Beendete Challenge wieder öffnen.
     *
     * @param {string} challengeId Challenge-ID
     * @returns {Promise<Object>} Ergebnis
     */
    async function reopen(challengeId) {
      const result = await reopenChallenge(challengeId)

      await loadStore({force: true})

      return result
    }

    /**
     * Challenge löschen (nur Owner, nicht im Status aktiv).
     *
     * @param {string} challengeId Challenge-ID
     * @returns {Promise<boolean>} true = gelöscht
     */
    async function remove(challengeId) {
      const removed = await deleteChallenge(challengeId)

      await loadStore({force: true})

      return removed
    }

    /**
     * Leert den Store (z. B. nach dem Abmelden).
     */
    function clear() {
      stopChallengeRealtime()
      session.value = null
      challenges.value = []
      loaded.value = false
      error.value = ''
    }

    // endregion FUNCTIONS


    // region PUBLIC API

    return {
      session,
      challenges,
      loading,
      loaded,
      error,

      isLoggedIn,
      currentUserId,
      views,

      loadStore,
      startRealtime,
      stopRealtime,
      create,
      respond,
      addEntry,
      removeEntry,
      finish,
      reopen,
      remove,
      clear
    }

    // endregion PUBLIC API
  }
)
