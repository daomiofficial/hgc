<template>
  <q-card flat bordered class="challenge-card">
    <!-- SECTION: Header -->
    <q-card-section class="q-pb-sm">
      <div class="row items-start no-wrap">
        <div class="col">
          <div class="row items-center challenge-title-row">
            <div
              class="challenge-mode-icon"
              :aria-label="modeLabel"
              role="img"
            >
              <q-icon
                :name="modeIcon"
                :color="modeColor"
                size="20px"
              />

              <q-tooltip>{{ modeLabel }}</q-tooltip>
            </div>

            <div class="text-h6 ellipsis challenge-title">
              {{ challenge.title }}
            </div>

            <q-badge
              class="challenge-header-badge"
              :color="statusColor"
              :label="statusLabel"
            />

            <q-badge
              v-if="isExpired && !isFinished && !isDeclined"
              class="challenge-header-badge"
              color="negative"
              :label="$t('ChallengesPage.challenge.expired')"
            />

            <q-badge
              v-if="challenge.readonly"
              class="challenge-header-badge"
              color="grey-6"
              :label="$t('ChallengesPage.challenge.localOnly')"
            />
          </div>

          <div class="text-caption text-grey-7 q-mt-xs">
            <template
              v-for="(part, index) in metaParts"
              :key="`meta-${index}`"
            >
              <span v-if="index > 0"> · </span>

              <span :class="{'text-weight-bold': part.strong}">
                {{ part.text }}
              </span>
            </template>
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

    <!-- SECTION: Progress -->
    <q-card-section>
      <!-- Co-op: gemeinsames Ziel -->
      <template v-if="isCoop && challenge.rule === 'team_target'">
        <div class="row items-end justify-between challenge-team-head">
          <div class="row items-center q-gutter-sm">
            <div class="text-subtitle2">
              {{ $t('ChallengesPage.challenge.teamProgress') }}
            </div>

            <!-- Gruppen bis 8: Vergleich (gefüllt) / Fortschritt (Segmente) -->
            <div
              v-if="showTeamViews"
              class="challenge-view-toggle"
              role="group"
              :aria-label="$t('ChallengesPage.challenge.viewToggle')"
            >
              <q-btn
                v-for="option in viewOptions"
                :key="option.value"
                class="toolbar-btn challenge-view-toggle__btn"
                :class="{
                  'challenge-view-toggle__btn--active': teamView === option.value
                }"
                flat
                dense
                no-caps
                :icon="option.icon"
                :label="option.label"
                :aria-pressed="teamView === option.value"
                @click="teamView = option.value"
              />
            </div>
          </div>

          <div class="text-h5 challenge-team-head__score">
            {{ formatScore(teamScore) }}
            <span class="text-caption text-grey-7">
              / {{ targetText }}
            </span>
          </div>
        </div>

        <!-- Fortschritt-Ansicht: Main-Bar als farbige Eintrags-Segmente -->
        <div
          v-if="showsSegmentedBar"
          class="challenge-segment-bar q-mt-sm"
          role="img"
          :aria-label="segmentBarLabel"
        >
          <div
            v-for="entry in segmentEntries"
            :key="`segment-${entry.id}`"
            class="challenge-segment-bar__part"
            :style="{
              width: segmentWidth(entry.amount),
              backgroundColor: userColor(entry.participantId)
            }"
          />
        </div>

        <q-linear-progress
          v-else
          :value="teamProgress / 100"
          color="primary"
          track-color="grey-3"
          rounded
          size="14px"
          class="q-mt-sm"
        />

        <!-- Gruppen bis 8: eine dünne Bar je Person -->
        <div v-if="showTeamViews" class="challenge-user-list q-mt-sm">
          <div
            v-for="entry in scores"
            :key="`team-row-${entry.participant.id}`"
            class="challenge-user-row"
            :class="{
              'challenge-participant--muted': isInactiveParticipant(entry.participant)
            }"
          >
            <PlayerName
              class="challenge-user-row__name"
              :name="entry.participant.name"
              :avatar="participantAvatar(entry.participant)"
              :size="14"
            />

            <div
              class="challenge-user-row__bar"
              :style="{
                '--challenge-user-color': userColor(entry.participant.id)
              }"
            >
              <template v-if="isProgressView">
                <span
                  v-for="segment in userSegments(entry.participant.id)"
                  :key="segment.id"
                  class="challenge-user-row__segment"
                  :style="{left: segment.left, width: segment.width}"
                />
              </template>

              <div
                v-else
                class="challenge-user-row__fill"
                :style="{width: `${targetProgress(entry.score)}%`}"
              />
            </div>

            <span class="challenge-user-row__amount">
              {{ formatScore(entry.score) }}
            </span>
          </div>
        </div>

        <div
          v-else
          class="text-caption text-grey-7 q-mt-xs"
          :class="isMulti ? 'column q-gutter-y-xs' : 'row justify-between'"
        >
          <span
            v-for="entry in scores"
            :key="`team-score-${entry.participant.id}`"
            class="row items-center no-wrap"
            :class="{
              'challenge-participant--muted': isInactiveParticipant(entry.participant)
            }"
          >
            <PlayerName
              :name="entry.participant.name"
              :avatar="participantAvatar(entry.participant)"
              :size="14"
            />

            <span class="q-ml-xs">
              : {{ formatScore(entry.score) }}
            </span>
          </span>
        </div>
      </template>

      <!-- Co-op: jeder für sich -->
      <template v-else-if="isCoop && challenge.rule === 'each_target'">
        <div
          v-for="entry in scores"
          :key="entry.participant.id"
          class="q-mb-md"
          :class="{
            'challenge-participant--muted': isInactiveParticipant(entry.participant)
          }"
        >
          <div class="row items-center justify-between">
            <div class="text-subtitle2">
              <PlayerName
                :name="entry.participant.name"
                :avatar="participantAvatar(entry.participant)"
                :size="14"
              />
            </div>

            <div class="row items-center q-gutter-xs">
              <span class="text-caption text-grey-7">
                {{ formatScore(entry.score) }} / {{ targetText }}
              </span>

              <q-icon
                v-if="isParticipantTargetReached(entry.score)"
                name="check_circle"
                color="positive"
                size="sm"
              />
            </div>
          </div>

          <q-linear-progress
            :value="targetProgress(entry.score) / 100"
            :color="entry.participant.color"
            track-color="grey-3"
            rounded
            size="10px"
            class="q-mt-xs"
          />
        </div>
      </template>

      <!-- Versus -->
      <template v-else>
        <template v-if="usesVersusList">
          <div class="q-gutter-y-sm">
            <div
              v-for="entry in scores"
              :key="entry.participant.id"
              :class="{
                'challenge-participant--muted': isInactiveParticipant(entry.participant)
              }"
            >
              <div class="row items-center justify-between">
                <div class="row items-center q-gutter-xs">
                  <q-icon
                    v-if="isLeader(entry)"
                    name="emoji_events"
                    color="warning"
                    size="sm"
                  />

                  <PlayerName
                    class="text-subtitle2 text-weight-medium"
                    :name="entry.participant.name"
                    :avatar="participantAvatar(entry.participant)"
                    :size="14"
                  />
                </div>

                <span
                  class="text-h6"
                  :class="`text-${entry.participant.color}`"
                >
                  {{ formatScore(entry.score) }}
                </span>
              </div>

              <q-linear-progress
                v-if="hasTarget"
                :value="targetProgress(entry.score) / 100"
                :color="entry.participant.color"
                track-color="grey-3"
                rounded
                size="10px"
                class="q-mt-xs"
              />
            </div>
          </div>
        </template>

        <template v-else>
          <div class="row items-end q-col-gutter-sm">
            <div
              class="col-5 text-right"
              :class="{
                'challenge-participant--muted': isInactiveParticipant(participantOne)
              }"
            >
              <div class="text-subtitle2 text-weight-medium">
                <PlayerName
                  :name="participantOne.name"
                  :avatar="participantAvatar(participantOne)"
                  :size="14"
                  reverse
                />
              </div>
              <div class="text-h5 text-positive">
                {{ formatScore(scoreOne) }}
              </div>
            </div>

            <div class="col-2 text-center text-caption text-grey-7 q-pb-sm">
              {{ $t('ChallengesPage.challenge.vs') }}
            </div>

            <div
              class="col-5 text-left"
              :class="{
                'challenge-participant--muted': isInactiveParticipant(participantTwo)
              }"
            >
              <div class="text-subtitle2 text-weight-medium">
                <PlayerName
                  :name="participantTwo.name"
                  :avatar="participantAvatar(participantTwo)"
                  :size="14"
                />
              </div>
              <div class="text-h5 text-negative">
                {{ formatScore(scoreTwo) }}
              </div>
            </div>
          </div>

          <!-- Ziel-Fortschritt pro Person -->
          <div v-if="hasTarget" class="q-mt-md q-gutter-y-sm">
            <div
              v-for="entry in scores"
              :key="entry.participant.id"
              :class="{
                'challenge-participant--muted': isInactiveParticipant(entry.participant)
              }"
            >
              <div class="row justify-between text-caption text-grey-7">
                <span>{{ entry.participant.name }}</span>
                <span>
                  {{ formatScore(entry.score) }} / {{ targetText }}
                </span>
              </div>

              <q-linear-progress
                :value="targetProgress(entry.score) / 100"
                :color="entry.participant.color"
                track-color="grey-3"
                rounded
                size="10px"
                class="q-mt-xs"
              />
            </div>
          </div>

          <!-- Ohne Ziel: relativer Vergleich (nur bei Summe/Tage sinnvoll) -->
          <div
            v-else-if="challenge.aggregation !== 'max' &&
              challenge.aggregation !== 'min'"
            class="challenge-progress q-mt-md"
          >
            <div
              class="challenge-progress__part challenge-progress__part--one"
              :style="{width: percentages[0] + '%'}"
            />
            <div
              class="challenge-progress__part challenge-progress__part--two"
              :style="{width: percentages[1] + '%'}"
            />
          </div>
        </template>
      </template>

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

      <!-- Check-in -->
      <div v-else-if="isActive && isCheckin" class="q-mt-md">
        <q-btn
          v-if="!todayChecked"
          class="toolbar-btn full-width"
          color="positive"
          icon="check"
          :disable="isExpired"
          :label="$t('ChallengesPage.challenge.checkinToday')"
          @click="$emit('check-in', challenge)"
        />
        <div v-else class="row items-center justify-center">
          <q-badge color="positive" class="q-pa-sm">
            <q-icon name="check_circle" class="q-mr-xs"/>
            {{ $t('ChallengesPage.challenge.checkedInToday') }}
          </q-badge>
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
    <q-separator v-if="entries.length"/>

    <q-expansion-item
      v-if="entries.length"
      dense
      icon="history"
      :label="$t('ChallengesPage.challenge.history')"
    >
      <q-list separator>
        <q-item v-for="entry in entries" :key="entry.id">
          <q-item-section>
            <q-item-label class="row items-center no-wrap">
              <PlayerName
                :name="participantName(entry.participantId)"
                :avatar="participantAvatar(participantById(entry.participantId))"
                :size="14"
              />

              <span class="q-ml-xs">·</span>

              <span class="q-ml-xs">
                <template v-if="isCheckin">
                  {{ $t('ChallengesPage.challenge.checkinEntry') }}
                </template>

                <template v-else>
                  {{ formatScore(entry.amount) }}
                </template>
              </span>
            </q-item-label>

            <q-item-label caption>
              {{ entryCaption(entry) }}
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
import {computed, ref} from 'vue'
import {useI18n} from 'vue-i18n'

import {
  CHALLENGE_AGGREGATION_MAX,
  CHALLENGE_AGGREGATION_MIN,
  CHALLENGE_METRIC_CHECKIN,
  CHALLENGE_MODE_COOP,
  CHALLENGE_RULE_EACH_TARGET,
  CHALLENGE_RULE_TEAM_TARGET,
  CHALLENGE_STATUS_ACTIVE,
  CHALLENGE_STATUS_DECLINED,
  CHALLENGE_STATUS_FINISHED,
  CHALLENGE_STATUS_PENDING,
  CHALLENGE_TYPE_QUANTITY,
  CHALLENGE_USER_COLORS,
  formatChallengeDate,
  formatChallengeDay,
  formatChallengeDuration,
  formatChallengeScore,
  formatChallengeTarget,
  getChallengeColorMap,
  getChallengeLeader,
  getChallengePercentages,
  getChallengeScores,
  getChallengeTypeI18nKey,
  getLocalDateKey,
  getTargetProgress,
  getTeamScore,
  hasCheckedInToday,
  isChallengeExpired,
  isTargetReached
} from '@/data/challenges/challengeData'

import PlayerName from '@/components/challenges/PlayerName.vue'

const props = defineProps({
  challenge: {
    type: Object,
    required: true
  },
  allowDelete: {
    type: Boolean,
    default: false
  },
  avatars: {
    type: Object,
    default: () => ({})
  }
})

defineEmits([
  'respond',
  'finish',
  'reopen',
  'delete',
  'add-entry',
  'remove-entry',
  'check-in'
])

// region VARIABLES

const {t} = useI18n()

// Gruppen-Ansicht: Vergleich (gefüllte Bars) oder Fortschritt (Segmente).
// Bewusst nur lokal, nicht persistiert — die Karte startet im Vergleich.
const teamView = ref('comparison')

const participantOne = computed(() => props.challenge.participants[0])
const participantTwo = computed(() => props.challenge.participants[1])

const scores = computed(() => getChallengeScores(props.challenge))
const scoreOne = computed(() => scores.value[0]?.score ?? null)
const scoreTwo = computed(() => scores.value[1]?.score ?? null)
const teamScore = computed(() => getTeamScore(props.challenge))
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
const isCoop = computed(
  () => props.challenge.mode === CHALLENGE_MODE_COOP
)
const isCheckin = computed(
  () => props.challenge.metric === CHALLENGE_METRIC_CHECKIN
)
const isMulti = computed(
  () => props.challenge.participants.length > 2
)
const usesVersusList = computed(
  () => props.challenge.participants.length !== 2
)
const isExpired = computed(() => isChallengeExpired(props.challenge))

const hasTarget = computed(() => {
  return Number.isFinite(Number(props.challenge.targetValue)) &&
    Number(props.challenge.targetValue) > 0
})

const targetText = computed(() => formatChallengeTarget(props.challenge))

const teamProgress = computed(() => {
  return hasTarget.value
    ? getTargetProgress(props.challenge, teamScore.value)
    : 0
})

/*
 * Gruppen-Ansichten (nur Co-op + Mengen-Ziel + Gemeinsames Ziel + mehr als
 * zwei Personen). Der 1:1-Fall und Versus behalten ihre bisherige Darstellung.
 */
const showTeamViews = computed(() => {
  return isCoop.value &&
    props.challenge.type === CHALLENGE_TYPE_QUANTITY &&
    props.challenge.rule === CHALLENGE_RULE_TEAM_TARGET &&
    isMulti.value
})

const isProgressView = computed(() => teamView.value === 'progress')

const showsSegmentedBar = computed(() => {
  return showTeamViews.value && isProgressView.value && hasTarget.value
})

const colorMap = computed(() => {
  return getChallengeColorMap(props.challenge.participants)
})

const viewOptions = computed(() => [
  {
    value: 'comparison',
    icon: 'mdi-chart-bar',
    label: t('ChallengesPage.challenge.viewComparison')
  },
  {
    value: 'progress',
    icon: 'mdi-chart-timeline-variant',
    label: t('ChallengesPage.challenge.viewProgress')
  }
])

const segmentEntries = computed(() => {
  return [...props.challenge.entries]
    .filter(entry => Number(entry.amount) > 0)
    .sort((a, b) => a.createdAt - b.createdAt)
})

const segmentBarLabel = computed(() => {
  return `${t('ChallengesPage.challenge.teamProgress')}: ` +
    `${formatScore(teamScore.value)} / ${targetText.value}`
})

const myParticipant = computed(() => {
  return props.challenge.participants.find(participant => {
    return participant.id === props.challenge.currentUserId
  }) ?? null
})

const todayChecked = computed(() => {
  return hasCheckedInToday(
    props.challenge,
    props.challenge.currentUserId
  )
})

const canRespond = computed(() => {
  return !isReadonly.value &&
    (isPending.value || isActive.value) &&
    props.challenge.myRole === 'opponent' &&
    !myParticipant.value?.acceptedAt
})

const canAddEntry = computed(() => {
  return !isReadonly.value &&
    isActive.value &&
    !isCheckin.value &&
    !isExpired.value &&
    Boolean(myParticipant.value?.acceptedAt)
})

const canFinish = computed(() => {
  return !isReadonly.value &&
    isActive.value &&
    (!isMulti.value || props.challenge.myRole === 'owner')
})

const canReopen = computed(() => {
  return !isReadonly.value &&
    isFinished.value &&
    (!isMulti.value || props.challenge.myRole === 'owner')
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

const modeLabel = computed(() => {
  return isCoop.value
    ? t('ChallengesPage.modes.coop')
    : t('ChallengesPage.modes.versus')
})

const modeIcon = computed(
  () => isCoop.value ? 'mdi-account-group' : 'mdi-sword-cross'
)

const modeColor = computed(
  () => isCoop.value ? 'primary' : 'deep-orange'
)

const typeLabel = computed(() => {
  return t(getChallengeTypeI18nKey(props.challenge.type))
})

const deadlineText = computed(() => {
  if (!props.challenge.endsAt) {
    return ''
  }

  const date = new Date(props.challenge.endsAt)

  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleDateString()
})

const metaParts = computed(() => {
  const parts = [{text: typeLabel.value}]

  if (props.challenge.timeWindowSeconds) {
    parts.push({
      text: `${t('ChallengesPage.challenge.timeWindow')} ` +
        formatChallengeDuration(props.challenge.timeWindowSeconds)
    })
  }

  if (props.challenge.metric === 'duration') {
    parts.push({
      text: props.challenge.aggregation === CHALLENGE_AGGREGATION_MIN
        ? t('ChallengesPage.challenge.fasterIsBetter')
        : t('ChallengesPage.challenge.longerIsBetter')
    })
  }

  if (
    props.challenge.unit &&
    !hasTarget.value &&
    props.challenge.metric !== CHALLENGE_METRIC_CHECKIN &&
    props.challenge.aggregation !== CHALLENGE_AGGREGATION_MIN &&
    props.challenge.aggregation !== CHALLENGE_AGGREGATION_MAX
  ) {
    parts.push({text: props.challenge.unit})
  }

  if (hasTarget.value) {
    parts.push({
      text: `${t('ChallengesPage.challenge.target')}: ${targetText.value}`,
      strong: true
    })
  }

  if (deadlineText.value) {
    parts.push({
      text: `${t('ChallengesPage.challenge.until')} ${deadlineText.value}`
    })
  }

  if (entries.value.length) {
    parts.push({
      text: `${entries.value.length} ${t('ChallengesPage.challenge.entries')}`
    })
  }

  return parts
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

  if (leader.value.firstTarget) {
    return t('ChallengesPage.challenge.firstTargetLeading', {
      name: leader.value.participant.name
    })
  }

  const diff = formatScore(leader.value.diff)

  return leader.value.direction === 'lower'
    ? t('ChallengesPage.challenge.leadingFaster', {
      name: leader.value.participant.name,
      diff
    })
    : t('ChallengesPage.challenge.leading', {
      name: leader.value.participant.name,
      diff
    })
})

const statusHint = computed(() => {
  if (isPending.value) {
    return canRespond.value
      ? t('ChallengesPage.challenge.incomingHint')
      : (isMulti.value
          ? t('ChallengesPage.challenge.waitingForPlayers')
          : t('ChallengesPage.challenge.waitingForOpponent'))
  }

  if (isDeclined.value) {
    return t('ChallengesPage.challenge.declinedHint')
  }

  if (isActive.value && isExpired.value) {
    return t('ChallengesPage.challenge.deadlinePassed')
  }

  if (isCoop.value) {
    if (props.challenge.rule === CHALLENGE_RULE_TEAM_TARGET) {
      if (isTargetReached(props.challenge, teamScore.value)) {
        return isFinished.value
          ? t('ChallengesPage.challenge.teamTargetReached')
          : t('ChallengesPage.challenge.teamTargetReached')
      }

      if (isFinished.value) {
        return t('ChallengesPage.challenge.finishedTargetMissed')
      }

      return t('ChallengesPage.challenge.remaining', {
        value: formatScore(
          Math.max(
            0,
            Number(props.challenge.targetValue) - teamScore.value
          )
        )
      })
    }

    if (props.challenge.rule === CHALLENGE_RULE_EACH_TARGET) {
      const allReached = scores.value.every(entry => {
        return isParticipantTargetReached(entry.score)
      })

      if (allReached) {
        return t('ChallengesPage.challenge.eachTargetReached')
      }

      return isFinished.value
        ? t('ChallengesPage.challenge.finishedTargetMissed')
        : t('ChallengesPage.challenge.eachTargetOpen')
    }
  }

  return leaderText.value
})

const showEmptyEntries = computed(() => {
  return isActive.value || isFinished.value
})

// endregion VARIABLES

// region FUNCTIONS

/**
 * Formatiert einen Score passend zur Challenge.
 *
 * @param {number|null} value Score
 * @returns {string} Formatierter Score
 */
function formatScore(value) {
  return formatChallengeScore(value, props.challenge)
}

/**
 * Ziel-Fortschritt eines Scores in Prozent.
 *
 * @param {number|null} score Score
 * @returns {number} Prozent
 */
function targetProgress(score) {
  return getTargetProgress(props.challenge, score)
}

/**
 * Ist das persönliche Ziel erreicht?
 *
 * @param {number|null} score Score
 * @returns {boolean} true = erreicht
 */
function isParticipantTargetReached(score) {
  return isTargetReached(props.challenge, score)
}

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
 * Avatar eines Teilnehmers: bevorzugt aus den Challenge-Daten, sonst aus
 * der Freundesliste (die Avatare kommen aus dem öffentlichen Profil).
 *
 * @param {Object|null} participant Teilnehmer
 * @returns {string} Data-URL oder ''
 */
function participantAvatar(participant) {
  if (!participant) {
    return ''
  }

  return participant.avatar || props.avatars[participant.id] || ''
}

/**
 * Teilnehmer anhand der ID.
 *
 * @param {string} participantId Teilnehmer-ID
 * @returns {Object|null} Teilnehmer
 */
function participantById(participantId) {
  return props.challenge.participants.find(participant => {
    return participant.id === participantId
  }) ?? null
}

/**
 * Teilnehmer ohne Zusage (offene Einladung oder abgelehnt) erscheinen in
 * den Fortschritts-Listen ausgegraut, ohne eigenes Label. Lokale
 * Altbestände kennen kein `acceptedAt` und bleiben normal dargestellt.
 *
 * @param {Object|null} participant Teilnehmer
 * @returns {boolean} true = ausgegraut
 */
function isInactiveParticipant(participant) {
  return Boolean(participant) &&
    participant.acceptedAt !== undefined &&
    !participant.acceptedAt
}

/**
 * Ist dieser Teilnehmer aktuell vorne (für die Krone in Multi-Versus)?
 *
 * @param {Object} entry Score-Eintrag
 * @returns {boolean} true = Führender
 */
function isLeader(entry) {
  return !leader.value.tie &&
    leader.value.participant?.id === entry.participant.id
}

/**
 * Caption eines Eintrags (Datum + Notiz).
 *
 * @param {Object} entry Eintrag
 * @returns {string} Anzeigetext
 */
function entryCaption(entry) {
  const date = isCheckin.value
    ? formatChallengeDay(entry.periodKey || getLocalDateKey(entry.createdAt))
    : formatChallengeDate(entry.createdAt)

  return entry.note ? `${date} – ${entry.note}` : date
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

/**
 * Farbe einer Person in den Gruppen-Ansichten (siehe colorMap).
 *
 * @param {string} participantId User-ID
 * @returns {string} Hex-Farbe
 */
function userColor(participantId) {
  return colorMap.value[participantId] ?? CHALLENGE_USER_COLORS[0]
}

/**
 * Breite eines Eintrags-Segments in Prozent des Ziels. Summen über dem Ziel
 * werden nicht gekappt: Die Leiste selbst schneidet den Überlauf ab.
 *
 * @param {number} amount Eintragswert
 * @returns {string} CSS-Breite
 */
function segmentWidth(amount) {
  const target = Number(props.challenge.targetValue)
  const numeric = Number(amount)

  if (!Number.isFinite(target) || target <= 0 || !Number.isFinite(numeric)) {
    return '0%'
  }

  return `${(Math.max(0, numeric) / target * 100).toFixed(3)}%`
}

/**
 * Segmente eines Users für die Fortschritt-Ansicht: ein Segment pro eigenem
 * Eintrag, an der kumulierten X-Position (Start = Summe aller früheren
 * Einträge). Andere User hinterlassen sichtbare Lücken — so entsteht pro
 * Leiste dasselbe Bild wie in der segmentierten Main-Bar, nur gefiltert.
 *
 * @param {string} participantId User-ID
 * @returns {Array<{id: string, left: string, width: string}>} Segmente
 */
function userSegments(participantId) {
  const target = Number(props.challenge.targetValue)

  if (!Number.isFinite(target) || target <= 0) {
    return []
  }

  const entries = props.challenge.entries
    .filter(entry => {
      return entry.participantId === participantId &&
        Number(entry.amount) > 0
    })
    .sort((a, b) => a.createdAt - b.createdAt)

  let cursor = 0

  return entries.map(entry => {
    const amount = Number(entry.amount)
    const segment = {
      id: entry.id,
      left: `${(cursor / target * 100).toFixed(3)}%`,
      width: `${(amount / target * 100).toFixed(3)}%`
    }

    cursor += amount

    return segment
  })
}

// endregion FUNCTIONS
</script>

<style scoped lang="scss">
.challenge-mode-icon {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
}

.challenge-title-row {
  column-gap: 8px;
  row-gap: 4px;
}

/* Offene Einladung oder abgelehnt: sichtbar, aber ausgegraut. */
.challenge-participant--muted {
  opacity: 0.4;
  filter: grayscale(1);
}

.challenge-title {
  flex: 1 1 auto;
  min-width: 0;
}

.challenge-header-badge {
  flex: 0 0 auto;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 10px;
  line-height: 1.2;
}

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

/* Gruppen-Ansichten: Toggle, Segment-Leiste und Bars je Person */
.challenge-team-head {
  flex-wrap: wrap;
  row-gap: 4px;
}

.challenge-team-head__score {
  margin-left: auto;
}

.challenge-view-toggle {
  display: inline-flex;
  gap: 2px;
  padding: 2px;
  border-radius: 999px;
  background-color: rgba(128, 128, 128, 0.16);
}

.challenge-view-toggle__btn {
  min-height: 24px;
  padding: 0 8px;
  border-radius: 999px;
  font-size: 11px;
  line-height: 1;
  opacity: 0.7;
}

.challenge-view-toggle__btn :deep(.q-icon) {
  font-size: 15px;
}

.challenge-view-toggle__btn :deep(.q-btn__content) {
  gap: 4px;
}

.challenge-view-toggle__btn--active {
  background-color: color-mix(in srgb, var(--q-primary) 18%, transparent);
  color: var(--q-primary);
  opacity: 1;
}

.challenge-segment-bar {
  display: flex;
  width: 100%;
  height: 14px;
  overflow: hidden;
  border-radius: 999px;
  background-color: rgba(128, 128, 128, 0.18);
}

.challenge-segment-bar__part {
  flex: 0 0 auto;
  height: 100%;
  box-shadow: inset -1px 0 0 rgba(0, 0, 0, 0.22);
  transition: width 0.3s ease;
}

.challenge-segment-bar__part:last-child {
  box-shadow: none;
}

.challenge-user-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.challenge-user-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(96px, 50%) minmax(0, 1fr);
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.challenge-user-row__name {
  min-width: 0;
  max-width: 100%;
  justify-self: start;
}

.challenge-user-row__bar {
  position: relative;
  width: 100%;
  height: 6px;
  overflow: hidden;
  border-radius: 999px;
  background-color: rgba(128, 128, 128, 0.18);
}

.challenge-user-row__fill {
  height: 100%;
  border-radius: 999px;
  background-color: var(--challenge-user-color);
  transition: width 0.3s ease;
}

.challenge-user-row__segment {
  position: absolute;
  top: 0;
  bottom: 0;
  background-color: var(--challenge-user-color);
  box-shadow: inset -1px 0 0 rgba(0, 0, 0, 0.22);
  transition: left 0.3s ease, width 0.3s ease;
}

.challenge-user-row__segment:last-child {
  box-shadow: none;
}

.challenge-user-row__amount {
  justify-self: end;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: rgba(128, 128, 128, 0.95);
}

</style>
