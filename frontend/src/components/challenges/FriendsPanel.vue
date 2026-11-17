<template>
  <div class="friends-panel">
    <!-- SECTION: Loading -->
    <div v-if="!store.loaded" class="q-pa-xl text-center">
      <q-spinner color="primary" size="32px"/>

      <div class="text-caption text-grey-7 q-mt-sm">
        {{ $t('ChallengesPage.friends.loading') }}
      </div>
    </div>

    <!-- SECTION: Not logged in -->
    <div v-else-if="!store.isLoggedIn" class="q-pa-lg text-center">
      <q-icon name="mdi-account-lock-outline" size="56px" class="text-grey-5"/>

      <div class="text-h6 q-mt-md">
        {{ $t('ChallengesPage.friends.loginTitle') }}
      </div>

      <div class="text-body2 text-grey-7 q-mt-xs">
        {{ $t('ChallengesPage.friends.loginText') }}
      </div>

      <q-btn
        class="toolbar-btn q-mt-md"
        color="primary"
        icon="mdi-login"
        :label="$t('ChallengesPage.friends.loginButton')"
        @click="loginOpen = true"
      />
    </div>

    <!-- SECTION: Logged in -->
    <template v-else>
      <!-- Profile -->
      <div class="q-pa-md row items-center q-col-gutter-md">
        <div class="col-auto">
          <q-avatar
            size="56px"
            :color="publicAvatar ? undefined : 'primary'"
            :text-color="publicAvatar ? undefined : 'white'"
          >
            <img
              v-if="publicAvatar"
              :src="publicAvatar"
              alt=""
              class="friends-panel__avatar-image"
            />

            <template v-else>{{ initials }}</template>
          </q-avatar>
        </div>

        <div class="col">
          <div class="text-subtitle1">
            {{ publicName || $t('ChallengesPage.friends.noName') }}
          </div>

          <div class="text-caption text-grey-7">
            {{ $t('ChallengesPage.friends.publicName') }}
          </div>
        </div>

        <div class="col-12 col-sm-auto">
          <q-btn class="toolbar-btn"
            outline
            color="primary"
            icon="edit"
            :label="$t('ChallengesPage.friends.editProfile')"
            @click="profileOpen = true"
          />
        </div>
      </div>

      <q-separator/>

      <!-- Friend code + add friend -->
      <div class="q-pa-md row items-center q-col-gutter-md">
        <div class="col-12 col-sm">
          <div class="text-caption text-grey-7">
            {{ $t('ChallengesPage.friends.friendCode') }}
          </div>

          <div class="row items-center q-gutter-xs q-mt-xs">
            <q-chip
              square
              color="grey-3"
              text-color="black"
              class="friend-code"
            >
              {{ store.friendCode || '–' }}
            </q-chip>

            <q-btn class="toolbar-btn"
              flat
              round
              dense
              icon="content_copy"
              :aria-label="$t('ChallengesPage.friends.copyCode')"
              @click="copyCode"
            >
              <q-tooltip>{{ $t('ChallengesPage.friends.copyCode') }}</q-tooltip>
            </q-btn>
          </div>
        </div>

        <div class="col-12 col-sm-auto">
          <q-btn class="toolbar-btn"
            color="primary"
            icon="person_add"
            :label="$t('ChallengesPage.friends.addFriend')"
            @click="addOpen = true"
          />
        </div>
      </div>

      <q-separator/>

      <!-- Error -->
      <div v-if="store.error" class="q-pa-md">
        <q-banner dense rounded class="bg-negative text-white">
          {{ store.error }}
        </q-banner>
      </div>

      <!-- Missing profile -->
      <div v-if="!store.profile" class="q-pa-md">
        <q-banner dense rounded class="bg-warning text-black">
          {{ $t('ChallengesPage.friends.profileMissing') }}

          <template v-slot:action>
            <q-btn class="toolbar-btn"
              flat
              dense
              color="black"
              :label="$t('ChallengesPage.friends.editProfile')"
              @click="profileOpen = true"
            />
          </template>
        </q-banner>
      </div>

      <!-- Incoming requests -->
      <div v-if="store.incoming.length" class="q-pa-md">
        <div class="text-subtitle2 q-mb-sm">
          {{ $t('ChallengesPage.friends.incoming') }}
        </div>

        <q-list separator>
          <q-item
            v-for="request in store.incoming"
            :key="request.friendshipId"
          >
            <q-item-section avatar>
              <q-avatar
                :color="request.avatar ? undefined : 'primary'"
                :text-color="request.avatar ? undefined : 'white'"
              >
                <img
                  v-if="request.avatar"
                  :src="request.avatar"
                  alt=""
                  class="friends-panel__avatar-image"
                />

                <template v-else>{{ initialsFor(request.displayName) }}</template>
              </q-avatar>
            </q-item-section>

            <q-item-section>
              <q-item-label>{{ request.displayName }}</q-item-label>
              <q-item-label caption>
                {{ $t('ChallengesPage.friends.wantsToBeFriends') }}
              </q-item-label>
            </q-item-section>

            <q-item-section side>
              <div class="row q-gutter-xs">
                <q-btn class="toolbar-btn"
                  round
                  dense
                  color="positive"
                  icon="check"
                  :aria-label="$t('ChallengesPage.friends.accept')"
                  :loading="pendingAction === request.friendshipId + ':accept'"
                  :disable="Boolean(pendingAction)"
                  @click="respond(request, true)"
                >
                  <q-tooltip>{{ $t('ChallengesPage.friends.accept') }}</q-tooltip>
                </q-btn>

                <q-btn class="toolbar-btn"
                  round
                  dense
                  flat
                  color="negative"
                  icon="close"
                  :aria-label="$t('ChallengesPage.friends.decline')"
                  :loading="pendingAction === request.friendshipId + ':decline'"
                  :disable="Boolean(pendingAction)"
                  @click="respond(request, false)"
                >
                  <q-tooltip>{{ $t('ChallengesPage.friends.decline') }}</q-tooltip>
                </q-btn>
              </div>
            </q-item-section>
          </q-item>
        </q-list>
      </div>

      <!-- Outgoing requests -->
      <div v-if="store.outgoing.length" class="q-pa-md">
        <div class="text-subtitle2 q-mb-sm">
          {{ $t('ChallengesPage.friends.outgoing') }}
        </div>

        <q-list separator>
          <q-item
            v-for="request in store.outgoing"
            :key="request.friendshipId"
          >
            <q-item-section avatar>
              <q-avatar
                :color="request.avatar ? undefined : 'grey-6'"
                :text-color="request.avatar ? undefined : 'white'"
              >
                <img
                  v-if="request.avatar"
                  :src="request.avatar"
                  alt=""
                  class="friends-panel__avatar-image"
                />

                <template v-else>{{ initialsFor(request.displayName) }}</template>
              </q-avatar>
            </q-item-section>

            <q-item-section>
              <q-item-label>{{ request.displayName }}</q-item-label>
              <q-item-label caption>
                {{ $t('ChallengesPage.friends.requestPending') }}
              </q-item-label>
            </q-item-section>

            <q-item-section side>
              <q-btn class="toolbar-btn"
                flat
                round
                dense
                icon="person_remove"
                :aria-label="$t('ChallengesPage.friends.cancelRequest')"
                @click="cancelRequest(request)"
              >
                <q-tooltip>{{ $t('ChallengesPage.friends.cancelRequest') }}</q-tooltip>
              </q-btn>
            </q-item-section>
          </q-item>
        </q-list>
      </div>

      <!-- Friends -->
      <div class="q-pa-md">
        <div class="row items-center q-mb-sm">
          <div class="col text-subtitle2">
            {{ $t('ChallengesPage.friends.friendsList') }}
          </div>

          <q-btn class="toolbar-btn"
            flat
            round
            dense
            icon="refresh"
            :loading="store.loading"
            :aria-label="$t('ChallengesPage.friends.reload')"
            @click="reload"
          >
            <q-tooltip>{{ $t('ChallengesPage.friends.reload') }}</q-tooltip>
          </q-btn>
        </div>

        <div
          v-if="store.friends.length === 0"
          class="text-center text-grey-7 q-pa-lg"
        >
          <q-icon name="mdi-account-multiple-plus-outline" size="40px"/>

          <div class="q-mt-sm">
            {{ $t('ChallengesPage.friends.noFriends') }}
          </div>

          <div class="text-caption">
            {{ $t('ChallengesPage.friends.noFriendsHint') }}
          </div>
        </div>

        <q-list v-else separator>
          <q-item
            v-for="friend in store.friends"
            :key="friend.friendshipId"
          >
            <q-item-section avatar>
              <q-avatar
                :color="friend.avatar ? undefined : 'primary'"
                :text-color="friend.avatar ? undefined : 'white'"
              >
                <img
                  v-if="friend.avatar"
                  :src="friend.avatar"
                  alt=""
                  class="friends-panel__avatar-image"
                />

                <template v-else>{{ initialsFor(friend.displayName) }}</template>
              </q-avatar>
            </q-item-section>

            <q-item-section>
              <q-item-label>{{ friend.displayName }}</q-item-label>
              <q-item-label caption>
                {{ friendSince(friend.since) }}
              </q-item-label>
            </q-item-section>

            <q-item-section side>
              <div class="row items-center q-gutter-xs">
                <q-btn
                  class="toolbar-btn"
                  round
                  dense
                  outline
                  color="primary"
                  icon="mdi-sword-cross"
                  :aria-label="$t('ChallengesPage.friends.challenge')"
                  @click="emit('challenge', friend)"
                >
                  <q-tooltip>{{ $t('ChallengesPage.friends.challenge') }}</q-tooltip>
                </q-btn>

                <q-btn
                  class="toolbar-btn"
                  round
                  dense
                  outline
                  color="primary"
                  icon="mdi-chat"
                  :aria-label="chatTooltip(friend)"
                  @click="openChat(friend)"
                >
                  <q-tooltip>{{ chatTooltip(friend) }}</q-tooltip>

                  <UnreadCountBadge
                    v-if="showChatUnread"
                    :count="unreadCount(friend)"
                  />
                </q-btn>

                <q-btn
                  class="toolbar-btn"
                  flat
                  round
                  dense
                  icon="more_vert"
                  :aria-label="$t('ChallengesPage.friends.remove')"
                >
                  <q-menu>
                    <q-list style="min-width: 200px">
                      <q-item
                        clickable
                        v-close-popup
                        @click="confirmRemove(friend)"
                      >
                        <q-item-section avatar>
                          <q-icon name="person_remove"/>
                        </q-item-section>

                        <q-item-section>
                          {{ $t('ChallengesPage.friends.remove') }}
                        </q-item-section>
                      </q-item>
                    </q-list>
                  </q-menu>
                </q-btn>
              </div>
            </q-item-section>
          </q-item>
        </q-list>
      </div>
    </template>

    <!-- DIALOGS -->
    <FriendLoginDialog
      v-model="loginOpen"
      @logged-in="reload"
    />

    <FriendProfileDialog v-model="profileOpen"/>

    <FriendAddDialog v-model="addOpen"/>

    <!-- DIALOG: Confirm remove -->
    <q-dialog v-model="removeOpen">
      <q-card style="width: 100%; max-width: 420px">
        <q-card-section class="text-h6">
          {{ $t('ChallengesPage.friends.removeConfirmTitle') }}
        </q-card-section>

        <q-card-section class="q-pt-none">
          {{ $t('ChallengesPage.friends.removeConfirmText', {
            name: friendToRemove?.displayName ?? ''
          }) }}
        </q-card-section>

        <q-card-actions align="right">
          <q-btn class="toolbar-btn" flat :label="$t('global.label.cancel')" v-close-popup/>

          <q-btn class="toolbar-btn"
            flat
            color="negative"
            :loading="removing"
            :label="$t('ChallengesPage.friends.remove')"
            @click="removeConfirmed"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </div>
</template>

<script setup>
import {computed, onMounted, ref} from 'vue'
import {Notify} from 'quasar'
import {useI18n} from 'vue-i18n'

import FriendLoginDialog from '@/components/challenges/FriendLoginDialog.vue'
import FriendProfileDialog from '@/components/challenges/FriendProfileDialog.vue'
import FriendAddDialog from '@/components/challenges/FriendAddDialog.vue'

import {useFriendsStore} from '@/stores/challenges/storeFriends'
import {useCharacterProfileStore} from '@/stores/profile/storeCharacterProfile'
import {useStoreConfig} from '@/stores/storeConfig'
import UnreadCountBadge from '@/components/general/UnreadCountBadge.vue'
import {
  ensureChatIdentity,
  publicKeyMatches,
  publicKeyText
} from '@/services/challenges/chatCrypto'
import {getMyChatKeyBackup, publishChatKey} from '@/services/challenges/chatApi'
import {
  isPlaceholderName,
  syncPublicProfile
} from '@/services/profile/publicProfile'

// region VARIABLES

const {t} = useI18n()
const store = useFriendsStore()
const profileStore = useCharacterProfileStore()
const storeConfig = useStoreConfig()

const emit = defineEmits(['challenge', 'chat'])

const loginOpen = ref(false)
const profileOpen = ref(false)
const addOpen = ref(false)

const removeOpen = ref(false)
const friendToRemove = ref(null)
const removing = ref(false)
const pendingAction = ref('')

const publicName = computed(() => {
  const local = String(profileStore.profile?.name || '').trim()

  if (!isPlaceholderName(local)) {
    return local
  }

  return store.displayName || local
})
const publicAvatar = computed(
  () => String(profileStore.profile?.avatar || '').trim()
)
const initials = computed(() => initialsFor(publicName.value))
const showChatUnread = computed(
  () => storeConfig.settings.unreadBadgeChat !== false
)

// endregion VARIABLES

// region LIFECYCLE HOOKS

onMounted(async () => {
  await store.loadStore()
  await ensureChatKey()
  await ensurePublicProfile()
})

// endregion LIFECYCLE HOOKS

// region FUNCTIONS

/**
 * Veröffentlicht den öffentlichen Chat-Schlüssel, sobald der Nutzer
 * angemeldet ist. So müssen nicht beide Seiten erst den Chat öffnen.
 *
 * Achtung: Hat ein anderes Gerät bereits ein Passphrase-Backup mit einem
 * abweichenden Schlüssel, wird hier NICHTS veröffentlicht. Sonst würde
 * dieses Gerät den gemeinsamen Schlüssel überschreiben; das Entsperren
 * passiert beim Öffnen des Chats.
 */
async function ensureChatKey() {
  const userId = store.session?.userId

  if (!userId) {
    return
  }

  try {
    const identity = await ensureChatIdentity(userId)
    const publicKey = publicKeyText(identity)

    let backup = null

    try {
      backup = await getMyChatKeyBackup()
    } catch (error) {
      // Migration noch nicht eingespielt: ohne Backup normal weiter.
      console.warn('Chat-Backup konnte nicht geprüft werden:', error)
    }

    if (
      backup?.backupPublicKey &&
      !publicKeyMatches(backup.backupPublicKey, identity.publicJwk)
    ) {
      return
    }

    await publishChatKey(publicKey)
  } catch (error) {
    console.warn('Chat-Schlüssel konnte nicht veröffentlicht werden:', error)
  }
}

/**
 * Gleicht den lokalen Profilnamen und das Bild mit dem Cloud-Profil ab.
 * Ein bewusst gesetzter Cloud-Name wird lokal übernommen; ein
 * E-Mail-Platzhalter wird durch den Profilnamen ersetzt.
 */
async function ensurePublicProfile() {
  if (!store.session?.userId) {
    return
  }

  try {
    await profileStore.loadStore()

    const pulledName = await syncPublicProfile({
      name: profileStore.profile?.name,
      avatar: profileStore.profile?.avatar,
      cloudProfile: store.profile
    })

    if (pulledName && pulledName !== profileStore.profile?.name) {
      await profileStore.updateProfile({name: pulledName})
    }
  } catch (error) {
    console.warn('Öffentliches Profil konnte nicht abgeglichen werden:', error)
  }
}

/**
 * Lädt die Freundesdaten neu.
 */
function reload() {
  void (async () => {
    await store.loadStore()
    await ensureChatKey()
    await ensurePublicProfile()
  })()
}

/**
 * Numerischer Ungelesen-Zähler; 0 bei fehlendem/ungültigem Wert.
 *
 * @param {Object} friend Freund
 * @returns {number} Anzahl
 */
function unreadCount(friend) {
  const value = Number(friend?.unreadCount)

  return Number.isFinite(value) && value > 0
    ? Math.floor(value)
    : 0
}

/**
 * Tooltip/aria-label für den Chat-Button inkl. Ungelesen-Zahl.
 *
 * @param {Object} friend Freund
 * @returns {string} Text
 */
function chatTooltip(friend) {
  const count = unreadCount(friend)

  return count > 0
    ? t('ChallengesPage.friends.chatWithUnread', {count})
    : t('ChallengesPage.friends.chat')
}

/**
 * Öffnet den Chat und quittiert den Badge sofort lokal. Der
 * serverseitige Lesestand wird beim Laden der Nachrichten gesetzt.
 *
 * @param {Object} friend Freund
 */
function openChat(friend) {
  store.markFriendRead(friend.userId)
  emit('chat', friend)
}

/**
 * Liefert bis zu zwei Initialen für den Avatar.
 *
 * @param {string} name Anzeigename
 * @returns {string} Initialen
 */
function initialsFor(name) {
  const parts = String(name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  if (parts.length === 0) {
    return '?'
  }

  return parts
    .slice(0, 2)
    .map(part => part[0].toUpperCase())
    .join('')
}

/**
 * Formatiert das Beitrittsdatum.
 *
 * @param {string|null} value ISO-Zeitstempel
 * @returns {string} Anzeigetext
 */
function friendSince(value) {
  if (!value) {
    return ''
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return ''
  }

  return t('ChallengesPage.friends.friendSince', {
    date: date.toLocaleDateString()
  })
}

/**
 * Kopiert den Freundescode.
 */
async function copyCode() {
  if (!store.friendCode) {
    return
  }

  try {
    await navigator.clipboard.writeText(store.friendCode)

    Notify.create({
      type: 'positive',
      message: t('ChallengesPage.friends.copied')
    })
  } catch (error) {
    console.error('Freundescode konnte nicht kopiert werden:', error)

    Notify.create({
      type: 'negative',
      message: t('ChallengesPage.friends.copyFailed')
    })
  }
}

/**
 * Nimmt eine Anfrage an oder lehnt sie ab.
 *
 * @param {Object} request Anfrage
 * @param {boolean} accept true = annehmen
 */
async function respond(request, accept) {
  pendingAction.value = `${request.friendshipId}:${accept ? 'accept' : 'decline'}`

  try {
    await store.respond(request.friendshipId, accept)

    Notify.create({
      type: 'positive',
      message: t(
        accept
          ? 'ChallengesPage.friends.requestAccepted'
          : 'ChallengesPage.friends.requestDeclined'
      )
    })
  } catch (error) {
    Notify.create({
      type: 'negative',
      message: error?.message ?? t('ChallengesPage.friends.unknownError')
    })
  } finally {
    pendingAction.value = ''
  }
}

/**
 * Zieht eine gesendete Anfrage zurück.
 *
 * @param {Object} request Anfrage
 */
async function cancelRequest(request) {
  try {
    await store.remove(request.friendshipId)

    Notify.create({
      type: 'positive',
      message: t('ChallengesPage.friends.requestCancelled')
    })
  } catch (error) {
    Notify.create({
      type: 'negative',
      message: error?.message ?? t('ChallengesPage.friends.unknownError')
    })
  }
}

/**
 * Öffnet den Bestätigungsdialog zum Entfernen.
 *
 * @param {Object} friend Freund
 */
function confirmRemove(friend) {
  friendToRemove.value = friend
  removeOpen.value = true
}

/**
 * Entfernt den ausgewählten Freund.
 */
async function removeConfirmed() {
  if (!friendToRemove.value) {
    return
  }

  removing.value = true

  try {
    await store.remove(friendToRemove.value.friendshipId)

    Notify.create({
      type: 'positive',
      message: t('ChallengesPage.friends.requestRemoved')
    })

    removeOpen.value = false
    friendToRemove.value = null
  } catch (error) {
    Notify.create({
      type: 'negative',
      message: error?.message ?? t('ChallengesPage.friends.unknownError')
    })
  } finally {
    removing.value = false
  }
}

// endregion FUNCTIONS
</script>

<style scoped>
.friend-code {
  font-family: monospace;
  letter-spacing: 0.08em;
}

.friends-panel__avatar-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
