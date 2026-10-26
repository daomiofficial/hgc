<template>
  <q-card flat bordered class="challenge-card">
    <!-- SECTION: Header -->
    <q-card-section class="q-pb-sm">
      <div class="row items-start no-wrap">
        <div class="col">
          <div class="row items-center q-gutter-xs">
            <div class="text-h6 ellipsis">{{ challenge.title }}</div>

            <q-badge
              :color="isFinished ? 'grey-7' : 'positive'"
              :label="isFinished
                ? $t('ChallengesPage.challenge.finished')
                : $t('ChallengesPage.challenge.active')"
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

        <q-btn flat round dense icon="more_vert" class="q-ml-sm">
          <q-menu>
            <q-list style="min-width: 220px">
              <q-item clickable v-close-popup @click="$emit('edit', challenge)">
                <q-item-section avatar>
                  <q-icon name="edit"/>
                </q-item-section>
                <q-item-section>{{ $t('ChallengesPage.challenge.edit') }}</q-item-section>
              </q-item>

              <q-item clickable v-close-popup @click="$emit('toggle-status', challenge)">
                <q-item-section avatar>
                  <q-icon :name="isFinished ? 'play_arrow' : 'flag'"/>
                </q-item-section>
                <q-item-section>
                  {{ isFinished
                    ? $t('ChallengesPage.challenge.reopen')
                    : $t('ChallengesPage.challenge.finish') }}
                </q-item-section>
              </q-item>

              <q-separator/>

              <q-item clickable v-close-popup @click="$emit('delete', challenge)">
                <q-item-section avatar>
                  <q-icon name="delete" color="negative"/>
                </q-item-section>
                <q-item-section class="text-negative">
                  {{ $t('ChallengesPage.challenge.delete') }}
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

      <div class="text-center text-caption text-grey-8 q-mt-sm">
        {{ leaderText }}
      </div>

      <div v-if="!isFinished" class="row q-col-gutter-sm q-mt-md">
        <div class="col-12 col-sm-6">
          <q-btn
            outline
            class="full-width"
            color="positive"
            icon="add"
            :label="$t('ChallengesPage.challenge.addValueFor', {name: participantOne.name})"
            @click="$emit('add-entry', challenge, participantOne)"
          />
        </div>

        <div class="col-12 col-sm-6">
          <q-btn
            outline
            class="full-width"
            color="negative"
            icon="add"
            :label="$t('ChallengesPage.challenge.addValueFor', {name: participantTwo.name})"
            @click="$emit('add-entry', challenge, participantTwo)"
          />
        </div>
      </div>

      <div v-else class="row items-center justify-center q-gutter-sm q-mt-md text-grey-8">
        <q-icon name="emoji_events" size="sm"/>
        <span>{{ leaderText }}</span>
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
              :color="entry.participantId === participantOne.id ? 'positive' : 'negative'"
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

          <q-item-section v-if="!isFinished" side>
            <q-btn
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

    <q-card-section v-else class="text-caption text-grey-7 text-center q-pt-none">
      {{ $t('ChallengesPage.challenge.noEntries') }}
    </q-card-section>
  </q-card>
</template>

<script setup>
import {computed} from 'vue'
import {useI18n} from 'vue-i18n'

import {
  CHALLENGE_STATUS_FINISHED,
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
  }
})

defineEmits(['edit', 'delete', 'add-entry', 'remove-entry', 'toggle-status'])

// region VARIABLES

const {t} = useI18n()

const participantOne = computed(() => props.challenge.participants[0])
const participantTwo = computed(() => props.challenge.participants[1])

const totals = computed(() => getChallengeTotals(props.challenge))
const percentages = computed(() => getChallengePercentages(props.challenge))
const leader = computed(() => getChallengeLeader(props.challenge))
const isFinished = computed(
  () => props.challenge.status === CHALLENGE_STATUS_FINISHED
)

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

// endregion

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

// endregion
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
