/**
 * -------------------------------------------------------------------------
 * Friends Store
 *
 * Beschreibung:
 * Hält Profil, Freundesliste sowie ein- und ausgehende Anfragen.
 *
 * Die Daten kommen aus Supabase (friendService). Es gibt bewusst keinen
 * lokalen Storage-Key: Freundschaften sind geteilte Cloud-Daten und
 * dürfen nicht als privates JSON über den Auto-Sync wandern.
 * -------------------------------------------------------------------------
 */

import {defineStore} from 'pinia'
import {computed, ref} from 'vue'

import {supabase} from '@/services/supabase'
import {
  getFriendOverview,
  getMyProfile,
  regenerateFriendCode,
  removeFriend,
  respondToFriendRequest,
  saveMyProfile,
  sendFriendRequest
} from '@/services/challenges/friendService'
import {getSessionInfo} from '@/services/auth/session'
import {syncPublicPrimaryColor} from '@/services/profile/publicProfile'

export const useFriendsStore = defineStore(
  'Friends',
  () => {

    // region STATE

    const session = ref(null)
    const profile = ref(null)
    const friends = ref([])
    const incoming = ref([])
    const outgoing = ref([])

    const loading = ref(false)
    const loaded = ref(false)
    const error = ref('')

    let authListenerBound = false

    // endregion STATE


    // region COMPUTED

    const isLoggedIn = computed(() => Boolean(session.value))
    const displayName = computed(() => profile.value?.display_name ?? '')
    const friendCode = computed(() => profile.value?.friend_code ?? '')

    // endregion COMPUTED


    // region FUNCTIONS

    /**
     * Reagiert auf An-/Abmeldung, wenn der Store bereits geöffnet war
     * (z. B. Anmeldung über die Einstellungen).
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
     * Lädt Session, Profil und Freundesübersicht.
     */
    async function loadStore() {
      if (loading.value) {
        return
      }

      bindAuthListener()

      loading.value = true
      error.value = ''

      try {
        session.value = await getSessionInfo()

        if (!session.value) {
          profile.value = null
          friends.value = []
          incoming.value = []
          outgoing.value = []
          return
        }

        const [profileData, overview] = await Promise.all([
          getMyProfile(),
          getFriendOverview()
        ])

        let nextProfile = profileData ?? null

        if (nextProfile) {
          try {
            const syncedColor = await syncPublicPrimaryColor({
              cloudProfile: nextProfile
            })

            if (syncedColor && !nextProfile.primary_color) {
              nextProfile = {...nextProfile, primary_color: syncedColor}
            }
          } catch (colorError) {
            console.warn('Primärfarbe konnte nicht abgeglichen werden:', colorError)
          }
        }

        profile.value = nextProfile
        friends.value = overview.friends
        incoming.value = overview.incoming
        outgoing.value = overview.outgoing
      } catch (loadError) {
        console.error('Freundesdaten konnten nicht geladen werden:', loadError)

        error.value = loadError?.message ?? 'Unbekannter Fehler.'
      } finally {
        loaded.value = true
        loading.value = false
      }
    }

    /**
     * Speichert den eigenen Anzeigenamen.
     *
     * @param {string} name Neuer Name
     * @returns {Promise<void>}
     */
    async function saveName(name) {
      profile.value = await saveMyProfile(name)
    }

    /**
     * Erzeugt einen neuen Freundescode.
     *
     * @returns {Promise<string>} Neuer Code
     */
    async function createNewFriendCode() {
      const code = await regenerateFriendCode()

      if (profile.value) {
        profile.value = {...profile.value, friend_code: code}
      }

      return code
    }

    /**
     * Sendet eine Freundschaftsanfrage.
     *
     * @param {string} code Freundescode
     * @returns {Promise<Object>} Ergebnis mit status
     */
    async function addFriend(code) {
      const result = await sendFriendRequest(code)
      const status = result?.status ?? ''

      if (status !== 'not_found' && status !== 'self') {
        await loadStore()
      }

      return result
    }

    /**
     * Nimmt eine eingehende Anfrage an oder lehnt sie ab.
     *
     * @param {string} friendshipId ID der Freundschaft
     * @param {boolean} accept true = annehmen
     * @returns {Promise<Object>} Ergebnis mit status
     */
    async function respond(friendshipId, accept) {
      const result = await respondToFriendRequest(friendshipId, accept)

      await loadStore()

      return result
    }

    /**
     * Entfernt einen Freund bzw. zieht eine offene Anfrage zurück.
     *
     * @param {string} friendshipId ID der Freundschaft
     * @returns {Promise<boolean>} true = entfernt
     */
    async function remove(friendshipId) {
      const removed = await removeFriend(friendshipId)

      await loadStore()

      return removed
    }

    /**
     * Leert den Store (z. B. nach dem Abmelden).
     */
    function clear() {
      session.value = null
      profile.value = null
      friends.value = []
      incoming.value = []
      outgoing.value = []
      loaded.value = false
      error.value = ''
    }

    /**
     * Setzt den Ungelesen-Zähler eines Freundes lokal auf 0. Der
     * serverseitige Lesestand wird beim Öffnen des Chats gesetzt.
     *
     * @param {string} userId Freund-ID
     */
    function markFriendRead(userId) {
      if (!userId) {
        return
      }

      friends.value = friends.value.map(friend =>
        friend.userId === userId
          ? {...friend, unreadCount: 0}
          : friend
      )
    }

    // endregion FUNCTIONS


    // region PUBLIC API

    return {
      session,
      profile,
      friends,
      incoming,
      outgoing,
      loading,
      loaded,
      error,

      isLoggedIn,
      displayName,
      friendCode,

      loadStore,
      saveName,
      markFriendRead,
      createNewFriendCode,
      addFriend,
      respond,
      remove,
      clear
    }

    // endregion PUBLIC API
  }
)
