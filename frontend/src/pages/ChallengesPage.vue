<template>
  <q-page class="challenges-page">
    <WrapperCard>
      <WrapperHeader :title="$t('ChallengesPage.title')" />

      <!-- SECTION: Tabs -->
      <q-tabs
        v-model="tab"
        dense
        align="left"
        active-color="primary"
        indicator-color="primary"
      >
        <q-tab
          name="challenges"
          icon="mdi-flag-checkered"
          :label="$t('ChallengesPage.tabs.challenges')"
        />

        <q-tab
          name="friends"
          icon="mdi-account-group"
          :label="$t('ChallengesPage.tabs.friends')"
        />
      </q-tabs>

      <q-separator/>

      <q-tab-panels v-model="tab" animated class="bg-transparent">
        <!-- TAB: Challenges -->
        <q-tab-panel name="challenges" class="q-pa-none">
          <div v-if="!cloudStore.loaded" class="q-pa-xl text-center">
            <q-spinner color="primary" size="32px"/>

            <div class="text-caption text-grey-7 q-mt-sm">
              {{ $t('ChallengesPage.friends.loading') }}
            </div>
          </div>

          <template v-else>
            <!-- Not logged in -->
            <div v-if="!cloudStore.isLoggedIn" class="q-pa-lg text-center">
              <q-icon
                name="mdi-account-lock-outline"
                size="56px"
                class="text-grey-5"
              />

              <div class="text-h6 q-mt-md">
                {{ $t('ChallengesPage.friends.loginTitle') }}
              </div>

              <div class="text-body2 text-grey-7 q-mt-xs">
                {{ $t('ChallengesPage.cloud.loginText') }}
              </div>

              <q-btn
                class="toolbar-btn q-mt-md"
                color="primary"
                icon="mdi-login"
                :label="$t('ChallengesPage.cloud.goFriends')"
                @click="tab = 'friends'"
              />
            </div>

            <template v-else>
              <!-- SECTION: Intro & Create -->
              <div class="row items-center q-pa-md q-col-gutter-sm">
                <div class="col-12 col-sm">
                  <div class="text-subtitle1">
                    {{ $t('ChallengesPage.subtitle') }}
                  </div>

                  <div class="text-caption text-grey-7 q-mt-xs">
                    {{ $t('ChallengesPage.intro') }}
                  </div>
                </div>

                <div class="col-12 col-sm-auto">
                  <div class="row items-center q-gutter-sm">
                    <q-btn
                      class="toolbar-btn"
                      color="primary"
                      icon="add"
                      :label="$t('ChallengesPage.newChallenge')"
                      @click="openCreate"
                    />

                    <q-btn
                      class="toolbar-btn"
                      flat
                      round
                      dense
                      icon="refresh"
                      :loading="cloudStore.loading"
                      :aria-label="$t('ChallengesPage.friends.reload')"
                      @click="reload"
                    >
                      <q-tooltip>{{ $t('ChallengesPage.friends.reload') }}</q-tooltip>
                    </q-btn>
                  </div>
                </div>
              </div>

              <q-separator/>

              <div v-if="cloudStore.error" class="q-pa-md">
                <q-banner dense rounded class="bg-negative text-white">
                  {{ cloudStore.error }}
                </q-banner>
              </div>

              <!-- Empty state (no cloud challenges at all) -->
              <div
                v-if="cloudViews.length === 0 && !cloudStore.loading && !cloudStore.error"
                class="q-pa-xl text-center"
              >
                <q-icon
                  name="mdi-flag-checkered"
                  size="56px"
                  class="text-grey-5"
                />

                <div class="text-h6 q-mt-md">
                  {{ $t('ChallengesPage.empty.title') }}
                </div>

                <div class="text-body2 text-grey-7 q-mt-xs">
                  {{ $t('ChallengesPage.empty.text') }}
                </div>

                <q-btn
                  class="toolbar-btn q-mt-md"
                  outline
                  color="primary"
                  icon="add"
                  :label="$t('ChallengesPage.newChallenge')"
                  @click="openCreate"
                />
              </div>

              <!-- Nur Archiv vorhanden -->
              <div
                v-else-if="!cloudStore.loading && activeViews.length === 0"
                class="q-pa-lg text-center text-grey-7"
              >
                {{ $t('ChallengesPage.empty.noActive') }}
              </div>

              <!-- Aktive Challenge-Liste -->
              <div
                v-else-if="activeViews.length > 0"
                class="q-pa-md q-gutter-y-md"
              >
                <ChallengeCard
                  v-for="challenge in activeViews"
                  :key="challenge.id"
                  :challenge="challenge"
                  @respond="respond"
                  @add-entry="openEntry"
                  @remove-entry="removeEntry"
                  @check-in="checkIn"
                  @finish="finish"
                  @reopen="reopen"
                  @delete="confirmDelete"
                />
              </div>

              <!-- Archiv: beendete und abgelehnte Challenges -->
              <template v-if="archivedViews.length">
                <q-separator/>

                <q-expansion-item
                  icon="archive"
                  :label="archiveLabel"
                  :caption="$t('ChallengesPage.archive.caption')"
                >
                  <div class="q-pa-md q-gutter-y-md">
                    <ChallengeCard
                      v-for="challenge in archivedViews"
                      :key="challenge.id"
                      :challenge="challenge"
                      @respond="respond"
                      @add-entry="openEntry"
                      @remove-entry="removeEntry"
                      @check-in="checkIn"
                      @finish="finish"
                      @reopen="reopen"
                      @delete="confirmDelete"
                    />
                  </div>
                </q-expansion-item>
              </template>
            </template>

            <!-- Legacy local challenges -->
            <template v-if="legacyViews.length">
              <q-separator/>

              <q-expansion-item
                icon="history"
                :label="$t('ChallengesPage.legacy.title')"
                :caption="$t('ChallengesPage.legacy.caption')"
              >
                <div class="q-pa-md">
                  <div class="text-caption text-grey-7 q-mb-md">
                    {{ $t('ChallengesPage.legacy.text') }}
                  </div>

                  <div class="q-gutter-y-md">
                    <ChallengeCard
                      v-for="challenge in legacyViews"
                      :key="challenge.id"
                      :challenge="challenge"
                      :allow-delete="true"
                      @delete="confirmLegacyDelete"
                    />
                  </div>
                </div>
              </q-expansion-item>
            </template>
          </template>
        </q-tab-panel>

        <!-- TAB: Friends -->
        <q-tab-panel name="friends" class="q-pa-none">
          <FriendsPanel
            @challenge="openCreateForFriend"
            @chat="openChat"
          />
        </q-tab-panel>
      </q-tab-panels>
    </WrapperCard>

    <!-- DIALOG: Create challenge -->
    <CloudChallengeDialog
      v-model="createOpen"
      :friend="createFriend"
      @saved="handleChallengeSaved"
      @go-friends="tab = 'friends'"
    />

    <!-- DIALOG: Add value -->
    <ChallengeEntryDialog
      v-model="entryOpen"
      :challenge="entryChallenge"
      :participant="entryParticipant"
      :metric="entryChallenge?.metric ?? 'quantity'"
      :save-handler="saveEntry"
    />

    <!-- DIALOG: Confirm delete -->
    <q-dialog v-model="deleteOpen">
      <q-card style="width: 100%; max-width: 420px">
        <q-card-section class="text-h6">
          {{ deleteDialogTitle }}
        </q-card-section>

        <q-card-section class="q-pt-none">
          {{ deleteDialogText }}
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            class="toolbar-btn"
            flat
            :label="$t('global.label.cancel')"
            v-close-popup
          />

          <q-btn
            class="toolbar-btn"
            flat
            color="negative"
            :loading="deleting"
            :label="deleteActionLabel"
            @click="deleteConfirmed"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- FENSTER: Demo-Chat mit einem Freund -->
    <FriendChatWindow
      v-model="chatOpen"
      :friend="chatFriend"
    />
  </q-page>
</template>

<script setup>
import {computed, onMounted, onUnmounted, ref, watch} from 'vue'
import {Notify} from 'quasar'
import {useI18n} from 'vue-i18n'
import {useRoute, useRouter} from 'vue-router'

import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import ChallengeCard from '@/components/challenges/ChallengeCard.vue'
import ChallengeEntryDialog from '@/components/challenges/ChallengeEntryDialog.vue'
import CloudChallengeDialog from '@/components/challenges/CloudChallengeDialog.vue'
import FriendChatWindow from '@/components/challenges/FriendChatWindow.vue'
import FriendsPanel from '@/components/challenges/FriendsPanel.vue'

import {useChallengePageStore} from '@/stores/challenges/storeChallengePage'
import {useCloudChallengesStore} from '@/stores/challenges/storeCloudChallenges'
import {
  CHALLENGE_STATUS_ACTIVE,
  CHALLENGE_STATUS_DECLINED,
  CHALLENGE_STATUS_FINISHED,
  CHALLENGE_STATUS_PENDING,
  getLocalDateKey,
  sortChallengeViews,
  toLegacyChallengeView
} from '@/data/challenges/challengeData'

// region VARIABLES

const {t} = useI18n()
const route = useRoute()
const router = useRouter()

const challengeStore = useChallengePageStore()
const cloudStore = useCloudChallengesStore()

function tabFromQuery(value) {
  return value === 'friends' ? 'friends' : 'challenges'
}

const tab = ref(tabFromQuery(route.query.tab))

watch(
  () => route.query.tab,
  value => {
    tab.value = tabFromQuery(value)
  }
)

// Tab-Wechsel in der URL halten, damit der Settings-Button erneut
// zuverlässig auf "Freunde" springen kann.
watch(tab, value => {
  if (tabFromQuery(route.query.tab) === value) {
    return
  }

  void router.replace({
    query: {...route.query, tab: value}
  })
})

const createOpen = ref(false)
const createFriend = ref(null)

const chatOpen = ref(false)
const chatFriend = ref(null)

const entryOpen = ref(false)
const entryChallenge = ref(null)
const entryParticipant = ref(null)
const entryClientId = ref(null)

const deleteOpen = ref(false)
const deleteTarget = ref(null)
const deleting = ref(false)

const cloudViews = computed(() => cloudStore.views)

const activeViews = computed(() => {
  return cloudViews.value.filter(view =>
    view.status === CHALLENGE_STATUS_PENDING ||
    view.status === CHALLENGE_STATUS_ACTIVE
  )
})

const archivedViews = computed(() => {
  return cloudViews.value.filter(view =>
    view.status === CHALLENGE_STATUS_FINISHED ||
    view.status === CHALLENGE_STATUS_DECLINED
  )
})

const archiveLabel = computed(() => {
  return `${t('ChallengesPage.archive.title')} (${archivedViews.value.length})`
})

const legacyViews = computed(() => {
  const views = challengeStore.challenges.map(toLegacyChallengeView)

  return sortChallengeViews(views)
})

const isWithdrawing = computed(() => {
  return deleteTarget.value?.challenge?.status === 'pending'
})

const deleteDialogTitle = computed(() => {
  return t(
    isWithdrawing.value
      ? 'ChallengesPage.confirmDelete.withdrawTitle'
      : 'ChallengesPage.confirmDelete.title'
  )
})

const deleteDialogText = computed(() => {
  return t(
    isWithdrawing.value
      ? 'ChallengesPage.confirmDelete.withdrawText'
      : 'ChallengesPage.confirmDelete.text',
    {title: deleteTarget.value?.challenge?.title ?? ''}
  )
})

const deleteActionLabel = computed(() => {
  return t(
    isWithdrawing.value
      ? 'ChallengesPage.confirmDelete.withdraw'
      : 'ChallengesPage.confirmDelete.delete'
  )
})

// endregion VARIABLES

// region LIFECYCLE HOOKS

onMounted(() => {
  cloudStore.startRealtime()
  void cloudStore.loadStore()
  void challengeStore.loadStore()

  document.addEventListener('visibilitychange', handleVisibilityChange)
})

onUnmounted(() => {
  cloudStore.stopRealtime()
  document.removeEventListener('visibilitychange', handleVisibilityChange)
})

// endregion LIFECYCLE HOOKS

// region FUNCTIONS

/**
 * Fallback, wenn die App aus dem Hintergrund zurückkommt und der
 * Realtime-Kanal zwischenzeitlich geschlossen wurde.
 */
function handleVisibilityChange() {
  if (document.visibilityState !== 'visible') {
    return
  }

  cloudStore.startRealtime()
  void cloudStore.loadStore({force: true})
}

/**
 * Lädt die Cloud-Challenges neu.
 */
function reload() {
  void cloudStore.loadStore()
}

/**
 * Öffnet den Editor ohne vorausgewählten Freund.
 */
function openCreate() {
  createFriend.value = null
  createOpen.value = true
}

/**
 * Öffnet den Editor mit einem Freund aus der Freundesliste.
 *
 * @param {Object} friend Freund
 */
function openCreateForFriend(friend) {
  createFriend.value = friend
  createOpen.value = true
}

/**
 * Öffnet das Demo-Chatfenster für einen Freund.
 *
 * @param {Object} friend Freund
 */
function openChat(friend) {
  chatFriend.value = friend
  chatOpen.value = true
}

/**
 * Nach dem Anlegen zur Herausforderungsliste wechseln.
 */
function handleChallengeSaved() {
  tab.value = 'challenges'
}

/**
 * Nimmt eine Einladung an oder lehnt sie ab.
 *
 * @param {Object} challenge Challenge
 * @param {boolean} accept true = annehmen
 */
async function respond(challenge, accept) {
  try {
    await cloudStore.respond(challenge.id, accept)

    Notify.create({
      type: 'positive',
      message: t(
        accept
          ? 'ChallengesPage.cloud.accepted'
          : 'ChallengesPage.cloud.declined'
      )
    })
  } catch (error) {
    Notify.create({
      type: 'negative',
      message: error?.message ?? t('ChallengesPage.friends.unknownError')
    })
  }
}

/**
 * Öffnet den Werte-Dialog für die eigene Seite.
 *
 * @param {Object} challenge Challenge
 * @param {Object} participant Eigener Teilnehmer
 */
function openEntry(challenge, participant) {
  entryChallenge.value = challenge
  entryParticipant.value = participant
  entryClientId.value = crypto.randomUUID()
  entryOpen.value = true
}

/**
 * Speichert einen eigenen Wert.
 *
 * @param {{amount: number, note: string}} payload Wert und Notiz
 */
async function saveEntry({amount, note}) {
  if (!entryChallenge.value) {
    return
  }

  await cloudStore.addEntry(
    entryChallenge.value.id,
    amount,
    note,
    entryClientId.value
  )

  entryChallenge.value = null
  entryParticipant.value = null
  entryClientId.value = null
}

/**
 * Setzt den heutigen Check-in für die eigene Seite.
 *
 * @param {Object} challenge Challenge
 */
async function checkIn(challenge) {
  try {
    await cloudStore.addEntry(
      challenge.id,
      1,
      '',
      crypto.randomUUID(),
      getLocalDateKey()
    )

    Notify.create({
      type: 'positive',
      message: t('ChallengesPage.challenge.checkinSaved')
    })
  } catch (error) {
    Notify.create({
      type: 'negative',
      message: error?.message ?? t('ChallengesPage.friends.unknownError')
    })
  }
}

/**
 * Löscht einen eigenen Eintrag.
 *
 * @param {Object} challenge Challenge
 * @param {Object} entry Eintrag
 */
async function removeEntry(challenge, entry) {
  try {
    await cloudStore.removeEntry(entry.id)
  } catch (error) {
    Notify.create({
      type: 'negative',
      message: error?.message ?? t('ChallengesPage.friends.unknownError')
    })
  }
}

/**
 * Beendet eine Challenge.
 *
 * @param {Object} challenge Challenge
 */
async function finish(challenge) {
  try {
    await cloudStore.finish(challenge.id)

    Notify.create({
      type: 'positive',
      message: t('ChallengesPage.cloud.finished')
    })
  } catch (error) {
    Notify.create({
      type: 'negative',
      message: error?.message ?? t('ChallengesPage.friends.unknownError')
    })
  }
}

/**
 * Öffnet eine beendete Challenge wieder.
 *
 * @param {Object} challenge Challenge
 */
async function reopen(challenge) {
  try {
    await cloudStore.reopen(challenge.id)

    Notify.create({
      type: 'positive',
      message: t('ChallengesPage.cloud.reopened')
    })
  } catch (error) {
    Notify.create({
      type: 'negative',
      message: error?.message ?? t('ChallengesPage.friends.unknownError')
    })
  }
}

/**
 * Öffnet die Löschbestätigung für eine Cloud-Challenge.
 *
 * @param {Object} challenge Challenge
 */
function confirmDelete(challenge) {
  deleteTarget.value = {kind: 'cloud', challenge}
  deleteOpen.value = true
}

/**
 * Öffnet die Löschbestätigung für eine lokale Alt-Challenge.
 *
 * @param {Object} challenge Challenge
 */
function confirmLegacyDelete(challenge) {
  deleteTarget.value = {kind: 'legacy', challenge}
  deleteOpen.value = true
}

/**
 * Löscht die ausgewählte Challenge (Cloud oder lokal).
 */
async function deleteConfirmed() {
  if (!deleteTarget.value) {
    return
  }

  deleting.value = true

  const withdrawing = isWithdrawing.value

  try {
    if (deleteTarget.value.kind === 'cloud') {
      await cloudStore.remove(deleteTarget.value.challenge.id)
    } else {
      challengeStore.removeChallenge(deleteTarget.value.challenge.id)
    }

    Notify.create({
      type: 'positive',
      message: t(
        withdrawing
          ? 'ChallengesPage.cloud.withdrawn'
          : 'ChallengesPage.cloud.deleted'
      )
    })

    deleteOpen.value = false
    deleteTarget.value = null
  } catch (error) {
    Notify.create({
      type: 'negative',
      message: error?.message ?? t('ChallengesPage.friends.unknownError')
    })
  } finally {
    deleting.value = false
  }
}

// endregion FUNCTIONS
</script>

<style scoped lang="scss">
.challenges-page {
  padding-bottom: 16px;
}
</style>
