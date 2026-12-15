<template>
  <q-page class="challenges-page">
    <div class="challenges-stack">
    <WrapperCard>
      <WrapperHeader :title="$t('ChallengesPage.title')">
        <template #actions>
          <q-btn
            class="toolbar-btn"
            flat
            round
            dense
            color="primary"
            icon="mdi-account-group-outline"
            :aria-label="$t('ChallengesPage.friends.title')"
            @click="friendsOpen = true"
          >
            <q-tooltip>{{ $t('ChallengesPage.friends.title') }}</q-tooltip>
          </q-btn>
        </template>

        <template #info>
          <div class="challenges-info">
            <p class="challenges-info__lead">
              {{ $t('ChallengesPage.info.lead') }}
            </p>

            <section class="challenges-info__section">
              <q-icon
                name="mdi-format-list-numbered"
                size="20px"
                class="challenges-info__icon"
              />

              <div>
                <div class="challenges-info__title">
                  {{ $t('ChallengesPage.info.howTitle') }}
                </div>

                <ol class="challenges-info__steps">
                  <li>{{ $t('ChallengesPage.info.step1') }}</li>
                  <li>{{ $t('ChallengesPage.info.step2') }}</li>
                  <li>{{ $t('ChallengesPage.info.step3') }}</li>
                  <li>{{ $t('ChallengesPage.info.step4') }}</li>
                </ol>
              </div>
            </section>

            <section class="challenges-info__section">
              <q-icon
                name="mdi-sword-cross"
                size="20px"
                class="challenges-info__icon"
              />

              <div>
                <div class="challenges-info__title">
                  {{ $t('ChallengesPage.info.modesTitle') }}
                </div>

                <p class="challenges-info__line">
                  {{ $t('ChallengesPage.info.versus') }}
                </p>

                <p class="challenges-info__line">
                  {{ $t('ChallengesPage.info.coop') }}
                </p>
              </div>
            </section>

            <section class="challenges-info__section">
              <q-icon
                name="mdi-ruler"
                size="20px"
                class="challenges-info__icon"
              />

              <div>
                <div class="challenges-info__title">
                  {{ $t('ChallengesPage.info.typesTitle') }}
                </div>

                <p class="challenges-info__line">
                  {{ $t('ChallengesPage.info.typeQuantity') }}
                </p>

                <p class="challenges-info__line">
                  {{ $t('ChallengesPage.info.typeBest') }}
                </p>

                <p class="challenges-info__line">
                  {{ $t('ChallengesPage.info.typeCheckin') }}
                </p>
              </div>
            </section>

            <p class="challenges-info__note text-caption text-grey-6">
              {{ $t('ChallengesPage.info.rules') }}
            </p>

            <p class="challenges-info__note text-caption text-grey-6 q-mb-none">
              {{ $t('ChallengesPage.cloud.loginText') }}
            </p>
          </div>
        </template>
      </WrapperHeader>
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
                @click="friendsOpen = true"
              />
            </div>

            <template v-else>
              <!-- SECTION: Create (Info ausschließlich über den Info-Button im Header) -->
              <div class="challenges-page__create row items-center justify-end q-pa-md">
                <q-btn
                  class="toolbar-btn"
                  color="primary"
                  icon="add"
                  :label="$t('ChallengesPage.newChallenge')"
                  @click="openCreate"
                />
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
                class="q-pa-md"
              >
                <div class="challenges-page__list-head row items-center justify-end q-mb-sm">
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

                <div class="q-gutter-y-md">
                  <ChallengeCard
                    v-for="challenge in activeViews"
                    :key="challenge.id"
                    :challenge="challenge"
                    :avatars="avatarMap"
                    :data-challenge-id="challenge.id"
                    :class="{ 'challenge-card--highlight': highlightChallengeId === challenge.id }"
                    @respond="respond"
                    @add-entry="openEntry"
                    @remove-entry="removeEntry"
                    @check-in="checkIn"
                    @finish="finish"
                    @reopen="reopen"
                    @delete="confirmDelete"
                  />
                </div>
              </div>
            </template>
          </template>
    </WrapperCard>

    <!-- ARCHIV: eigene Karte unterhalb der aktiven Challenges -->
    <WrapperCard v-if="archivedViews.length || legacyViews.length">
      <q-expansion-item
        v-if="archivedViews.length"
        v-model="archiveOpen"
        icon="archive"
        :label="archiveLabel"
        :caption="$t('ChallengesPage.archive.caption')"
      >
        <div class="q-pa-md q-gutter-y-md">
          <ChallengeCard
            v-for="challenge in archivedViews"
            :key="challenge.id"
            :challenge="challenge"
            :avatars="avatarMap"
            :data-challenge-id="challenge.id"
            :class="{ 'challenge-card--highlight': highlightChallengeId === challenge.id }"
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

      <q-separator v-if="archivedViews.length && legacyViews.length"/>

      <q-expansion-item
        v-if="legacyViews.length"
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
              :avatars="avatarMap"
              :allow-delete="true"
              @delete="confirmLegacyDelete"
            />
          </div>
        </div>
      </q-expansion-item>
    </WrapperCard>
    </div>

    <!-- DIALOG: Create challenge -->
    <CloudChallengeDialog
      v-model="createOpen"
      :friend="createFriend"
      @go-friends="friendsOpen = true"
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

    <!-- DIALOG: Freunde -->
    <FriendsDialog
      v-model="friendsOpen"
      @challenge="openCreateForFriend"
      @chat="openChat"
    />

    <!-- FENSTER: Demo-Chat mit einem Freund -->
    <FriendChatWindow
      v-model="chatOpen"
      :friend="chatFriend"
    />
  </q-page>
</template>

<script setup>
import {computed, nextTick, onMounted, onUnmounted, ref, watch} from 'vue'
import {useRoute, useRouter} from 'vue-router'
import {Notify} from 'quasar'
import {useI18n} from 'vue-i18n'

import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import ChallengeCard from '@/components/challenges/ChallengeCard.vue'
import ChallengeEntryDialog from '@/components/challenges/ChallengeEntryDialog.vue'
import CloudChallengeDialog from '@/components/challenges/CloudChallengeDialog.vue'
import FriendChatWindow from '@/components/challenges/FriendChatWindow.vue'
import FriendsDialog from '@/components/challenges/FriendsDialog.vue'

import {useChallengePageStore} from '@/stores/challenges/storeChallengePage'
import {useCloudChallengesStore} from '@/stores/challenges/storeCloudChallenges'
import {useFriendsStore} from '@/stores/challenges/storeFriends'
import {useSkillTrackingFeedback} from '@/composables/useSkillTrackingFeedback'
import {
  revertChallengeEntryTracking,
  trackChallengeEntry
} from '@/services/tracking/trackChallengeEntry'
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

const challengeStore = useChallengePageStore()
const cloudStore = useCloudChallengesStore()
const friendsStore = useFriendsStore()
const {announce} = useSkillTrackingFeedback()

const friendsOpen = ref(false)
const route = useRoute()
const router = useRouter()

// Archiv-Bereich (per Deep-Link gezielt aufklappen).
const archiveOpen = ref(false)

// Karte nach einem Chat-Sprung kurz hervorheben.
const highlightChallengeId = ref('')
let highlightTimer = null

const createOpen = ref(false)
const createFriend = ref(null)

const chatOpen = ref(false)
const chatFriend = ref(null)

// Nach dem Schließen des Chats die Ungelesen-Zähler aktualisieren.
watch(chatOpen, isOpen => {
  if (!isOpen && friendsStore.isLoggedIn) {
    void friendsStore.loadStore()
  }
})

const entryOpen = ref(false)
const entryChallenge = ref(null)
const entryParticipant = ref(null)
const entryClientId = ref(null)

const deleteOpen = ref(false)
const deleteTarget = ref(null)
const deleting = ref(false)

const cloudViews = computed(() => cloudStore.views)

const avatarMap = computed(() => {
  const map = {}
  const ownProfile = friendsStore.profile

  if (ownProfile?.id && ownProfile.avatar) {
    map[ownProfile.id] = ownProfile.avatar
  }

  for (const friend of friendsStore.friends) {
    if (friend.userId && friend.avatar) {
      map[friend.userId] = friend.avatar
    }
  }

  return map
})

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
  void friendsStore.loadStore()

  if (route.query.friends === '1') {
    friendsOpen.value = true
  }

  if (route.query.challenge) {
    void focusChallengeFromQuery()
  }

  document.addEventListener('visibilitychange', handleVisibilityChange)
})

watch(
  () => route.query.friends,
  value => {
    if (value === '1') {
      friendsOpen.value = true
    }
  }
)

// Chat-Blase kann auch bei bereits geöffneter Seite zuspringen.
watch(
  () => route.query.challenge,
  value => {
    if (value) {
      void focusChallengeFromQuery()
    }
  }
)

onUnmounted(() => {
  cloudStore.stopRealtime()
  document.removeEventListener('visibilitychange', handleVisibilityChange)

  if (highlightTimer) {
    clearTimeout(highlightTimer)
    highlightTimer = null
  }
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
 * Hebt eine Challenge-Karte hervor und scrollt sie in den Blick.
 *
 * @param {string} id Challenge-ID
 * @returns {boolean} true, wenn die Karte im DOM gefunden wurde
 */
function highlightCard(id) {
  const element = document.querySelector(
    `[data-challenge-id="${String(id).replace(/"/g, '')}"]`
  )

  if (!element) {
    return false
  }

  element.scrollIntoView({behavior: 'smooth', block: 'center'})

  highlightChallengeId.value = id

  if (highlightTimer) {
    clearTimeout(highlightTimer)
  }

  highlightTimer = setTimeout(() => {
    highlightChallengeId.value = ''
    highlightTimer = null
  }, 2600)

  return true
}

/**
 * Öffnet eine per Chat-Blase angesprungene Challenge (`?challenge=<id>`).
 * Die Karte liegt entweder in den aktiven oder im (aufgeklappten) Archiv.
 */
async function focusChallengeFromQuery() {
  const id = String(route.query.challenge ?? '').trim()

  if (!id) {
    return
  }

  await cloudStore.loadStore()

  const view = cloudViews.value.find(challenge => challenge.id === id)

  // Query aufräumen, damit derselbe Sprung erneut auslösen kann.
  const query = {...route.query}

  delete query.challenge

  void router.replace({query})

  if (!view) {
    Notify.create({
      type: 'info',
      message: t('ChallengesPage.chatAttachment.missing')
    })

    return
  }

  if (archivedViews.value.some(challenge => challenge.id === id)) {
    archiveOpen.value = true
  }

  await nextTick()

  if (highlightCard(id)) {
    return
  }

  // Aufklapp-Animation: nach dem Öffnen erneut versuchen.
  setTimeout(() => {
    highlightCard(id)
  }, 400)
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
  friendsOpen.value = false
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
  const challenge = entryChallenge.value

  if (!challenge) {
    return
  }

  const cloudEntry = await cloudStore.addEntry(
    challenge.id,
    amount,
    note,
    entryClientId.value
  )

  entryChallenge.value = null
  entryParticipant.value = null
  entryClientId.value = null

  if (!cloudEntry?.id) {
    return
  }

  try {
    const result = trackChallengeEntry({
      challenge,
      entryId: cloudEntry.id,
      amount
    })

    announceChallengeRewards(result)
  } catch (error) {
    console.warn('Challenge-Wert konnte nicht in die Statistik gebucht werden:', error)

    Notify.create({
      type: 'warning',
      message: t('ChallengesPage.challenge.statFailed'),
      timeout: 3000
    })
  }
}

/**
 * Spielt die Belohnungs-Animationen für einen Challenge-Eintrag ab:
 * Skill-Mastery/-XP und (wenn kein Skill-XP gebucht wurde) die
 * Charakter-XP aus dem Statistik-Eintrag.
 *
 * @param {Object} result Ergebnis aus `trackChallengeEntry`
 */
function announceChallengeRewards(result) {
  const rewards = result?.rewards ?? {}

  if (rewards.mastery > 0 || rewards.xp > 0) {
    announce({result})
  }

  if ((result?.characterXp ?? 0) > 0 && !(rewards.xp > 0)) {
    announce({
      result: {
        ...result,
        rewards: {mastery: 0, xp: result.characterXp}
      }
    })
  }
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

    try {
      revertChallengeEntryTracking(entry.id)
    } catch (error) {
      console.warn('Challenge-Statistik konnte nicht zurückgebucht werden:', error)
    }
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

<style scoped>
.challenges-page {
  padding-bottom: 16px;
}

.challenges-stack {
  display: flex;
  flex-direction: column;
}

/* Info-Dialog (WrapperHeader-#info): kurze Funktionsbeschreibung + Anwendung */
.challenges-info {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.challenges-info__lead {
  margin: 0;
}

.challenges-info__section {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.challenges-info__icon {
  flex: none;
  margin-top: 2px;
  color: var(--q-primary);
}

.challenges-info__title {
  margin-bottom: 2px;
  font-weight: 600;
}

.challenges-info__steps {
  margin: 0;
  padding-left: 18px;
}

.challenges-info__steps li + li {
  margin-top: 2px;
}

.challenges-info__line {
  margin: 2px 0 0;
}

.challenges-info__note {
  margin-top: 2px;
}

@media (max-width: 799px) {
  .challenges-stack > * + * {
    margin-top: 16px;
  }
}

/*
 * Chat-Sprung (`?challenge=<id>`): Karte kurz hervorheben, damit der
 * Zielort nach dem Scrollen sofort erkennbar ist.
 */
.challenge-card--highlight {
  outline: 2px solid var(--q-primary);
  outline-offset: 3px;

  box-shadow: 0 0 0 6px color-mix(in srgb, var(--q-primary) 18%, transparent);

  transition: outline-color 0.6s ease, box-shadow 0.6s ease;
}
</style>
