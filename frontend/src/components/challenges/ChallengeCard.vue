<template>
  <q-card flat bordered class="challenge-card">
    <!-- SECTION: Header -->
    <q-card-section class="q-pb-sm">
      <div class="row items-start no-wrap">
        <div class="col">
          <div class="row items-center q-gutter-xs">
            <div class="text-h6 ellipsis">{{ challenge.title }}</div>

            <q-badge
              :color="statusColor"
              :label="statusLabel"
            />

            <q-badge
              v-if="challenge.readonly"
              color="grey-6"
              :label="$t('ChallengesPage.challenge.localOnly')"
            />
          </div>

          <div class="text-caption text-grey-7 q-mt-xs">
            {{ $t('ChallengesPage.challenge.quantity') }}

            <span v-if="challenge.unit">· {{ challenge.unit }}</span>

            <span v-if="entries.length">
              · {{ entries.length }} {{ $t('ChallengesPage.challenge.entries') }}
            </span>
          </div>

          <div v-if="challenge.description" class="text-body2 q-mt-sm">
            {{ challenge.description }}
          </div>
        </div>

        <q-btn
          v-if="hasMenu"
          flat
          round
          dense
          icon="more_vert"
          class="toolbar-btn q-ml-sm"
        >
          <q-menu>
            <q-list style="min-width: 240px">
              <q-item
                v-if="canFinish"
                clickable
                v-close-popup
                @click="$emit('finish', challenge)"
              >
                <q-item-section avatar>
                  <q-icon name="flag"/>
                </q-item-section>

                <q-item-section>
                  {{ $t('ChallengesPage.challenge.finish') }}
                </q-item-section>
              </q-item>

              <q-item
                v-if="canReopen"
                clickable
                v-close-popup
                @click="$emit('reopen', challenge)"
              >
                <q-item-section avatar>
                  <q-icon name="replay"/>
                </q-item-section>

                <q-item-section>
                  {{ $t('ChallengesPage.challenge.reopen') }}
                </q-item-section>
              </q-item>

              <q-separator v-if="canDelete && (canFinish || canReopen)"/>

              <q-item
                v-if="canDelete"
                clickable
                v-close-popup
                @click="$emit('delete', challenge)"
              >
                <q-item-section avatar>
                  <q-icon name="delete" color="negative"/>
                </q-item-section>

                <q-item-section class="text-negative">
                  {{ deleteLabel }}
                </q-item-section>
              </q-item>
            </q-list>
          </q-menu>
        </q-btn>
      </div>
    </q-card-section>

    <q-separator/>

    <!-- SECTION: Score -->
    <q-card-section>
      <div class="row items-end q-col-gutter-sm">
        <div class="col-5 text-right">
          <div class="text-subtitle2 text-weight-medium ellipsis">
            {{ participantOne.name }}
          </div>
          <div class="text-h5 text-positive">
            {{ formatChallengeValue(totals[0].total, challenge.unit) }}
          </div>
        </div>

        <div class="col-2 text-center text-caption text-grey-7 q-pb-sm">
          {{ $t('ChallengesPage.challenge.vs') }}
        </div>

        <div class="col-5 text-left">
          <div class="text-subtitle2 text-weight-medium ellipsis">
            {{ participantTwo.name }}
          </div>
          <div class="text-h5 text-negative">
            {{ formatChallengeValue(totals[1].total, challenge.unit) }}
          </div>
        </div>
      </div>

      <div class="challenge-progress q-mt-md">
        <div
          class="challenge-progress__part challenge-progress__part--one"
          :style="{width: percentages[0] + '%'}"
        />
        <div
          class="challenge-progress__part challenge-progress__part--two"
          :style="{width: percentages[1] + '%'}"
        />
      </div>

      <div class="row items-center justify-center q-gutter-xs q-mt-sm text-grey-8">
        <q-icon v-if="isFinished" name="emoji_events" size="sm"/>
        <span class="text-center">{{ statusHint }}</span>
      </div>

      <!-- Eingehende Einladung: annehmen oder ablehnen -->
      <div v-if="canRespond" class="row q-col-gutter-sm q-mt-md">
        <div class="col-12 col-sm-6">
          <q-btn
            class="toolbar-btn full-width"
            color="positive"
            icon="check"
            :label="$t('ChallengesPage.friends.accept')"
            @click="$emit('respond', challenge, true)"
          />
        </div>

        <div class="col-12 col-sm-6">
          <q-btn
            class="toolbar-btn full-width"
            outline
            color="negative"
            icon="close"
            :label="$t('ChallengesPage.friends.decline')"
            @click="$emit('respond', challenge, false)"
          />
        </div>
      </div>

      <!-- Eigener Wert -->
      <div v-else-if="canAddEntry" class="q-mt-md">
        <q-btn
          class="toolbar-btn full-width"
          outline
          :color="myParticipant.color"
          icon="add"
          :label="$t('ChallengesPage.challenge.addValue')"
          @click="$emit('add-entry', challenge, myParticipant)"
        >
          <q-tooltip>
            {{ $t('ChallengesPage.challenge.addValueHint', {
              name: myParticipant.name
            }) }}
          </q-tooltip>
        </q-btn>
      </div>
    </q-card-section>

    <!-- SECTION: History -->
    <q-expansion-item
      v-if="entries.length"
      dense
      icon="history"
      :label="$t('ChallengesPage.challenge.history')"
    >
      <q-list separator>
        <q-item v-for="entry in entries" :key="entry.id">
          <q-item-section avatar>
            <q-icon
              name="circle"
              size="12px"
              :color="entryColor(entry)"
            />
          </q-item-section>

          <q-item-section>
            <q-item-label>
              {{ participantName(entry.participantId) }} ·
              {{ formatChallengeValue(entry.amount, challenge.unit) }}
            </q-item-label>

            <q-item-label caption>
              {{ formatChallengeDate(entry.createdAt) }}
              <span v-if="entry.note"> – {{ entry.note }}</span>
            </q-item-label>
          </q-item-section>

          <q-item-section v-if="canDeleteEntry(entry)" side>
            <q-btn
              class="toolbar-btn"
              flat
              round
              dense
              icon="delete"
              @click="$emit('remove-entry', challenge, entry)"
            >
              <q-tooltip>{{ $t('ChallengesPage.challenge.removeEntry') }}</q-tooltip>
            </q-btn>
          </q-item-section>
        </q-item>
      </q-list>
    </q-expansion-item>

    <q-card-section
      v-else-if="showEmptyEntries"
      class="text-caption text-grey-7 text-center q-pt-none"
    >
      {{ $t('ChallengesPage.challenge.noEntries') }}
    </q-card-section>
  </q-card>
</template>

<script setup>
import {computed} from 'vue'
import {useI18n} from 'vue-i18n'

import {
  CHALLENGE_STATUS_ACTIVE,
  CHALLENGE_STATUS_DECLINED,
  CHALLENGE_STATUS_FINISHED,
  CHALLENGE_STATUS_PENDING,
  formatChallengeDate,
  formatChallengeValue,
  getChallengeLeader,
  getChallengePercentages,
  getChallengeTotals
} from '@/data/challenges/challengeData'

const props = defineProps({
  challenge: {
    type: Object,
    required: true
  },
  allowDelete: {
    type: Boolean,
    default: false
  }
})

defineEmits([
  'respond',
  'finish',
  'reopen',
  'delete',
  'add-entry',
  'remove-entry'
])

// region VARIABLES

const {t} = useI18n()

const participantOne = computed(() => props.challenge.participants[0])
const participantTwo = computed(() => props.challenge.participants[1])

const totals = computed(() => getChallengeTotals(props.challenge))
const percentages = computed(() => getChallengePercentages(props.challenge))
const leader = computed(() => getChallengeLeader(props.challenge))

const isPending = computed(
  () => props.challenge.status === CHALLENGE_STATUS_PENDING
)
const isActive = computed(
  () => props.challenge.status === CHALLENGE_STATUS_ACTIVE
)
const isDeclined = computed(
  () => props.challenge.status === CHALLENGE_STATUS_DECLINED
)
const isFinished = computed(
  () => props.challenge.status === CHALLENGE_STATUS_FINISHED
)
const isReadonly = computed(() => Boolean(props.challenge.readonly))

const myParticipant = computed(() => {
  return props.challenge.participants.find(participant => {
    return participant.id === props.challenge.currentUserId
  }) ?? null
})

const canRespond = computed(() => {
  return !isReadonly.value &&
    isPending.value &&
    props.challenge.myRole === 'opponent'
})

const canAddEntry = computed(() => {
  return !isReadonly.value &&
    isActive.value &&
    Boolean(myParticipant.value)
})

const canFinish = computed(() => {
  return !isReadonly.value && isActive.value
})

const canReopen = computed(() => {
  return !isReadonly.value && isFinished.value
})

const canDelete = computed(() => {
  if (isReadonly.value) {
    return props.allowDelete
  }

  return props.challenge.myRole === 'owner' &&
    (isPending.value || isDeclined.value || isFinished.value)
})

const hasMenu = computed(() => {
  return canFinish.value || canReopen.value || canDelete.value
})

const statusLabel = computed(() => {
  const labels = {
    [CHALLENGE_STATUS_PENDING]: t('ChallengesPage.challenge.pending'),
    [CHALLENGE_STATUS_ACTIVE]: t('ChallengesPage.challenge.active'),
    [CHALLENGE_STATUS_DECLINED]: t('ChallengesPage.challenge.declined'),
    [CHALLENGE_STATUS_FINISHED]: t('ChallengesPage.challenge.finished')
  }

  return labels[props.challenge.status] ??
    t('ChallengesPage.challenge.active')
})

const statusColor = computed(() => {
  const colors = {
    [CHALLENGE_STATUS_PENDING]: 'warning',
    [CHALLENGE_STATUS_ACTIVE]: 'positive',
    [CHALLENGE_STATUS_DECLINED]: 'negative',
    [CHALLENGE_STATUS_FINISHED]: 'grey-7'
  }

  return colors[props.challenge.status] ?? 'positive'
})

const deleteLabel = computed(() => {
  return isPending.value
    ? t('ChallengesPage.challenge.withdraw')
    : t('ChallengesPage.challenge.delete')
})

const entries = computed(() => {
  return [...props.challenge.entries].sort((a, b) => b.createdAt - a.createdAt)
})

const leaderText = computed(() => {
  if (leader.value.tie) {
    return isFinished.value
      ? t('ChallengesPage.challenge.finishedTie')
      : t('ChallengesPage.challenge.tied')
  }

  if (isFinished.value) {
    return t('ChallengesPage.challenge.winner', {
      name: leader.value.participant.name
    })
  }

  return t('ChallengesPage.challenge.leading', {
    name: leader.value.participant.name,
    diff: formatChallengeValue(leader.value.diff, props.challenge.unit)
  })
})

const statusHint = computed(() => {
  if (isPending.value) {
    return canRespond.value
      ? t('ChallengesPage.challenge.incomingHint')
      : t('ChallengesPage.challenge.waitingForOpponent')
  }

  if (isDeclined.value) {
    return t('ChallengesPage.challenge.declinedHint')
  }

  return leaderText.value
})

const showEmptyEntries = computed(() => {
  return isActive.value || isFinished.value
})

// endregion VARIABLES

// region FUNCTIONS

/**
 * Liefert den Namen eines Teilnehmers anhand der ID.
 *
 * @param {string} participantId Teilnehmer-ID
 * @returns {string} Anzeigename
 */
function participantName(participantId) {
  return props.challenge.participants
    .find(participant => participant.id === participantId)
    ?.name ?? ''
}

/**
 * Farbe des Eintrags anhand des Teilnehmers.
 *
 * @param {Object} entry Eintrag
 * @returns {string} Quasar-Farbe
 */
function entryColor(entry) {
  return entry.participantId === participantOne.value.id
    ? 'positive'
    : 'negative'
}

/**
 * Darf der aktuelle User diesen Eintrag löschen?
 *
 * @param {Object} entry Eintrag
 * @returns {boolean} true = löschbar
 */
function canDeleteEntry(entry) {
  return !isReadonly.value &&
    isActive.value &&
    entry.participantId === props.challenge.currentUserId
}

// endregion FUNCTIONS
</script>

<style scoped lang="scss">
.challenge-progress {
  display: flex;
  width: 100%;
  height: 14px;
  overflow: hidden;
  border-radius: 999px;
  background-color: rgba(128, 128, 128, 0.18);
}

.challenge-progress__part {
  height: 100%;
  transition: width 0.3s ease;
}

.challenge-progress__part--one {
  background-color: var(--q-positive);
}

.challenge-progress__part--two {
  background-color: var(--q-negative);
}
</style>
