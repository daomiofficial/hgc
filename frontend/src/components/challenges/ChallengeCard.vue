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
              {{ challengeTitle }}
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

          <div
            v-if="challenge.title"
            class="text-caption ellipsis challenge-title-sub"
          >
            {{ challenge.title }}
          </div>

          <div class="text-caption text-grey-7 q-mt-xs">
            <template
              v-for="(part, index) in metaParts"
              :key="`meta-${index}`"
            >
              <span v-if="index > 0"> · </span>

              <span>{{ part.text }}</span>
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
        <!-- Haupt-Bar: Titel/Typ links zweizeilig, Wert rechts; Klick wechselt Ansicht -->
        <ChallengeBar
          large
          :progress="showsSegmentedBar ? null : teamProgress"
          :clickable="showTeamViews"
          :aria-label="showTeamViews ? mainBarAriaLabel : ''"
          :tooltip="showTeamViews ? $t('ChallengesPage.challenge.viewCycleHint') : ''"
          @click="cycleTeamView"
        >
          <template v-if="showsSegmentedBar" #background>
            <div class="challenge-bar__segments">
              <div
                v-for="part in mainBarParts"
                :key="part.key"
                class="challenge-segment-bar__part"
                :class="{
                  'challenge-segment-bar__part--phase': isPhasesView
                }"
                :style="{
                  width: segmentWidth(part.amount),
                  '--challenge-part-color': userColor(part.participantId)
                }"
              />
            </div>
          </template>

          <span class="challenge-main-bar__icon-badge">
            <q-icon
              name="mdi-account-group-outline"
              size="20px"
              class="challenge-bar__icon"
            />
          </span>
          <div class="challenge-main-bar__text">
            <span class="challenge-main-bar__title">
              {{ $t('ChallengesPage.challenge.teamProgress') }}
            </span>
            <span class="challenge-main-bar__type" aria-live="polite">
              {{ mainBarTypeLabel }}
            </span>
          </div>

          <template #value>
            {{ progressText(teamScore) }}
          </template>
        </ChallengeBar>

        <!-- Mitspieler-Bars: aufklappbar, standardmäßig zugeklappt -->
        <q-expansion-item
          dense
          class="challenge-users-expansion q-mt-sm"
          :label="$t('ChallengesPage.challenge.participants')"
        >
          <template #header>
            <q-item-section>
              <div class="challenge-users-expansion__toggle">
                <span class="challenge-users-expansion__label">
                  <q-icon
                    name="mdi-account-multiple-outline"
                    size="16px"
                    class="challenge-users-expansion__icon"
                  />
                  {{ $t('ChallengesPage.challenge.participants') }}
                </span>

                <span class="challenge-users-expansion__count">
                  {{ scores.length }}
                </span>
              </div>
            </q-item-section>
          </template>

          <div class="challenge-bar-stack challenge-users-expansion__body">
            <ChallengeBar
              v-for="entry in scores"
              :key="`team-row-${entry.participant.id}`"
              :progress="userBarProgress(entry)"
              :color="userColor(entry.participant.id)"
              :clickable="showTeamViews"
              :aria-label="showTeamViews ? userBarAriaLabel(entry) : ''"
              :tooltip="showTeamViews ? $t('ChallengesPage.challenge.viewCycleHint') : ''"
              :class="{
                'challenge-participant--muted': isInactiveParticipant(entry.participant)
              }"
              @click="cycleTeamView"
            >
              <template v-if="isSegmentedView" #background>
                <span
                  v-for="segment in userBarSegments(entry.participant.id)"
                  :key="segment.id"
                  class="challenge-user-row__segment"
                  :class="{
                    'challenge-user-row__segment--phase': isPhasesView
                  }"
                  :style="{left: segment.left, width: segment.width}"
                />
              </template>

              <PlayerName
                class="challenge-user-bar__name"
                :name="entry.participant.name"
                :avatar="participantAvatar(entry.participant)"
                :size="16"
              />

              <template #value>
                {{ userBarValueLabel(entry) }}
              </template>
            </ChallengeBar>
          </div>
        </q-expansion-item>
      </template>

      <!-- Co-op: jeder für sich -->
      <template v-else-if="isCoop && challenge.rule === 'each_target'">
        <div class="challenge-bar-stack">
          <ChallengeBar
            v-for="entry in scores"
            :key="entry.participant.id"
            :progress="targetProgress(entry.score)"
            :color="userColor(entry.participant.id)"
            :class="{
              'challenge-participant--muted': isInactiveParticipant(entry.participant)
            }"
          >
            <PlayerName
              class="challenge-user-bar__name"
              :name="entry.participant.name"
              :avatar="participantAvatar(entry.participant)"
              :size="16"
            />

            <template #value>
              <q-icon
                v-if="isParticipantTargetReached(entry.score)"
                name="check_circle"
                color="positive"
                size="16px"
              />
              {{ progressText(entry.score) }}
            </template>
          </ChallengeBar>
        </div>
      </template>

      <!-- Versus -->
      <template v-else>
        <div class="challenge-bar-stack">
          <ChallengeBar
            v-for="entry in scores"
            :key="entry.participant.id"
            :progress="comparisonProgress(entry)"
            :color="userColor(entry.participant.id)"
            :class="{
              'challenge-participant--muted': isInactiveParticipant(entry.participant)
            }"
          >
            <q-icon
              v-if="isLeader(entry)"
              name="emoji_events"
              color="warning"
              size="16px"
            />

            <PlayerName
              class="challenge-user-bar__name"
              :name="entry.participant.name"
              :avatar="participantAvatar(entry.participant)"
              :size="16"
            />

            <template #value>
              {{ formatScore(entry.score) }}
            </template>
          </ChallengeBar>
        </div>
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

      <!-- Eigener Wert (unter Status-Hinweis und Mitspieler-Bereich) -->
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
      <q-separator inset/>

      <q-list separator class="challenge-history-list">
        <q-item
          v-for="entry in entries"
          :key="entry.id"
          dense
          class="challenge-history-row"
        >
          <q-item-section class="challenge-history-row__main">
            <div class="challenge-history-row__line">
              <span class="challenge-history-row__left">
                <q-icon
                  :name="entryIcon()"
                  size="15px"
                  class="challenge-history-row__icon"
                />

                <PlayerName
                  class="challenge-history-row__player"
                  :name="participantName(entry.participantId)"
                  :avatar="participantAvatar(participantById(entry.participantId))"
                  :size="14"
                />

                <span class="challenge-history-row__value">
                  · {{ entryValueLabel(entry) }}
                </span>

                <span
                  v-if="entry.note"
                  class="challenge-history-row__note"
                >
                  {{ entry.note }}
                </span>
              </span>

              <span class="challenge-history-row__date">
                {{ formatChallengeDate(entry.createdAt) }}
              </span>
            </div>
          </q-item-section>

          <q-item-section
            v-if="canDeleteEntry(entry)"
            side
            class="challenge-history-row__action"
          >
            <q-btn
              class="toolbar-btn"
              flat
              round
              dense
              size="sm"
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
  CHALLENGE_METRIC_DURATION,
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
  formatChallengeDuration,
  formatChallengeScore,
  formatChallengeTarget,
  formatChallengeValue,
  getChallengeColorMap,
  getChallengeLeader,
  getChallengePhaseBlocks,
  getChallengeScores,
  getChallengeTypeI18nKey,
  getTargetProgress,
  getTeamScore,
  hasCheckedInToday,
  isChallengeExpired,
  isTargetReached
} from '@/data/challenges/challengeData'

import PlayerName from '@/components/challenges/PlayerName.vue'
import ChallengeBar from '@/components/challenges/ChallengeBar.vue'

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

// Gruppen-Ansicht: drei Darstellungen, Wechsel per Klick auf die Main-Bar.
// Bewusst nur lokal, nicht persistiert — die Karte startet im Vergleich.
const TEAM_VIEW_ORDER = ['comparison', 'phases', 'entries']
const teamView = ref('comparison')

const scores = computed(() => getChallengeScores(props.challenge))
const teamScore = computed(() => getTeamScore(props.challenge))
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

const isComparisonView = computed(() => teamView.value === 'comparison')
const isPhasesView = computed(() => teamView.value === 'phases')
const isEntriesView = computed(() => teamView.value === 'entries')
const isSegmentedView = computed(() => !isComparisonView.value)

const showsSegmentedBar = computed(() => {
  return showTeamViews.value && isSegmentedView.value && hasTarget.value
})

const colorMap = computed(() => {
  return getChallengeColorMap(props.challenge.participants)
})

const currentViewLabel = computed(() => {
  if (isPhasesView.value) {
    return t('ChallengesPage.challenge.viewPhases')
  }

  if (isEntriesView.value) {
    return t('ChallengesPage.challenge.viewEntries')
  }

  return t('ChallengesPage.challenge.viewComparison')
})

const segmentEntries = computed(() => {
  return [...props.challenge.entries]
    .filter(entry => Number(entry.amount) > 0)
    .sort((a, b) => a.createdAt - b.createdAt)
})

const phaseBlocks = computed(() => {
  return getChallengePhaseBlocks(segmentEntries.value)
})

const mainBarParts = computed(() => {
  if (isPhasesView.value) {
    return phaseBlocks.value.map(block => ({
      key: `phase-${block.id}`,
      participantId: block.participantId,
      amount: block.amount
    }))
  }

  return segmentEntries.value.map(entry => ({
    key: `entry-${entry.id}`,
    participantId: entry.participantId,
    amount: entry.amount
  }))
})

const mainBarAriaLabel = computed(() => {
  return `${t('ChallengesPage.challenge.teamProgress')}: ` +
    `${progressText(teamScore.value)}. ${currentViewLabel.value}. ` +
    `${t('ChallengesPage.challenge.viewCycleHint')}`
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

/*
 * Kopftitel = Ziel + Einheit (z. B. „300 · Push-ups“); der frühere
 * Challenge-Titel steht klein darunter. Ohne Ziel dient die Einheit bzw.
 * der Typ als Titel; Dauer-Ziele bleiben als Zeit (mm:ss) ohne Einheit.
 */
const challengeTitle = computed(() => {
  const unit = String(props.challenge.unit ?? '').trim()
  const isDuration = props.challenge.metric === CHALLENGE_METRIC_DURATION

  if (hasTarget.value) {
    if (isDuration) {
      return targetText.value
    }

    const value = formatChallengeValue(
      Number(props.challenge.targetValue),
      ''
    )

    return unit ? `${value} · ${unit}` : value
  }

  if (isDuration) {
    return typeLabel.value
  }

  return unit || typeLabel.value
})

/* Zweite Zeile der großen Haupt-Bar: Ansicht (Gruppe) bzw. Challenge-Typ. */
const mainBarTypeLabel = computed(() => {
  if (!showTeamViews.value) {
    return typeLabel.value
  }

  const viewLabel = currentViewLabel.value

  return viewLabel === t('ChallengesPage.challenge.teamProgress')
    ? typeLabel.value
    : viewLabel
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
  const parts = []

  if (challengeTitle.value !== typeLabel.value) {
    parts.push({text: typeLabel.value})
  }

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
 * Icon eines Verlaufs-Eintrags.
 *
 * @returns {string} MDI-Iconname
 */
function entryIcon() {
  return isCheckin.value
    ? 'mdi-calendar-check-outline'
    : 'mdi-plus-circle-outline'
}

/**
 * Wert-Text eines Verlaufs-Eintrags.
 *
 * @param {Object} entry Eintrag
 * @returns {string} Anzeigetext
 */
function entryValueLabel(entry) {
  return isCheckin.value
    ? t('ChallengesPage.challenge.checkinEntry')
    : formatScore(entry.amount)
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
 * Wert für die rechte Seite einer Bar: mit Ziel als „x / Ziel“ (Einheit nur
 * am Ziel, Dauer mm:ss), ohne Ziel der bisherige Score-Text.
 *
 * @param {number|null} score Score
 * @returns {string} Anzeigetext
 */
function progressText(score) {
  if (!hasTarget.value) {
    return formatScore(score)
  }

  const target = targetText.value

  if (score === null || score === undefined || score === '') {
    return `– / ${target}`
  }

  const numeric = Number(score)

  if (!Number.isFinite(numeric)) {
    return `– / ${target}`
  }

  const value = props.challenge.metric === CHALLENGE_METRIC_DURATION
    ? formatChallengeDuration(numeric)
    : formatChallengeValue(numeric, '')

  return `${value} / ${target}`
}

/**
 * Fortschritt einer Versus-Bar. Mit Ziel zählt der Ziel-Fortschritt; ohne
 * Ziel bei Summe/Tage der Anteil am Gesamtwert, bei Bestleistung relativ zum
 * besten Wert (Richtung min/max beachtet).
 *
 * @param {Object} entry Score-Eintrag
 * @returns {number} Prozent (0–100)
 */
function comparisonProgress(entry) {
  if (hasTarget.value) {
    return targetProgress(entry.score)
  }

  const score = Number(entry.score)

  if (!Number.isFinite(score) || score <= 0) {
    return 0
  }

  const values = scores.value
    .map(item => Number(item.score))
    .filter(value => Number.isFinite(value) && value > 0)

  if (!values.length) {
    return 0
  }

  if (props.challenge.aggregation === CHALLENGE_AGGREGATION_MIN) {
    return Math.min(100, (Math.min(...values) / score) * 100)
  }

  if (props.challenge.aggregation === CHALLENGE_AGGREGATION_MAX) {
    return Math.min(100, (score / Math.max(...values)) * 100)
  }

  const total = values.reduce((sum, value) => sum + value, 0)

  return total > 0 ? Math.min(100, (score / total) * 100) : 0
}

/**
 * Wechselt die Gruppen-Ansicht: Vergleich → Phasen → Einträge → Vergleich.
 * Ausgelöst durch Klick/Enter/Leertaste auf der Main-Bar.
 */
function cycleTeamView() {
  if (!showTeamViews.value) {
    return
  }

  const index = TEAM_VIEW_ORDER.indexOf(teamView.value)
  const nextIndex = (index + 1) % TEAM_VIEW_ORDER.length

  teamView.value = TEAM_VIEW_ORDER[nextIndex]
}

/**
 * Aria-Label einer klickbaren User-Bar (Ansichtswechsel).
 *
 * @param {Object} entry Score-Eintrag
 * @returns {string} Label
 */
function userBarAriaLabel(entry) {
  return `${entry.participant.name}: ${userBarValueLabel(entry)}. ` +
    `${currentViewLabel.value}. ${t('ChallengesPage.challenge.viewCycleHint')}`
}

/**
 * Fortschritt einer Mitspieler-Bar. In der Gruppen-Ansicht „Gemeinsam“
 * zeigen alle Bars denselben Team-Füllstand wie die Main-Bar.
 *
 * @param {Object} entry Score-Eintrag
 * @returns {number|null} Prozent (0–100) oder null für Segment-Bars
 */
function userBarProgress(entry) {
  if (isSegmentedView.value) {
    return null
  }

  if (showTeamViews.value && isComparisonView.value) {
    return teamProgress.value
  }

  return targetProgress(entry.score)
}

/**
 * Wert-Text einer Mitspieler-Bar. In „Gemeinsam“ werden die Einzelwerte
 * nicht gezeigt („X“ statt Zahl, Einheit bleibt).
 *
 * @param {Object} entry Score-Eintrag
 * @returns {string} Anzeigetext
 */
function userBarValueLabel(entry) {
  if (showTeamViews.value && isComparisonView.value) {
    const unit = String(props.challenge.unit ?? '').trim()

    return unit ? `X ${unit}` : 'X'
  }

  return formatScore(entry.score)
}

/**
 * Segmente einer Person für die aktive Gruppen-Ansicht:
 * Phasen (zusammenhängende Einträge) oder einzelne Einträge.
 *
 * @param {string} participantId User-ID
 * @returns {Array<{id: string, left: string, width: string}>} Segmente
 */
function userBarSegments(participantId) {
  return isPhasesView.value
    ? userPhaseBlocks(participantId)
    : userSegments(participantId)
}

/**
 * Phasen-Blöcke eines Users: zusammenhängende eigene Einträge sind ein
 * Block, an der kumulierten X-Position wie in der Main-Bar. Lücken anderer
 * User bleiben leer.
 *
 * @param {string} participantId User-ID
 * @returns {Array<{id: string, left: string, width: string}>} Phasen
 */
function userPhaseBlocks(participantId) {
  const target = Number(props.challenge.targetValue)

  if (!Number.isFinite(target) || target <= 0) {
    return []
  }

  return phaseBlocks.value
    .filter(block => block.participantId === participantId)
    .map(block => ({
      id: block.id,
      left: `${(block.start / target * 100).toFixed(3)}%`,
      width: `${(block.amount / target * 100).toFixed(3)}%`
    }))
}

/**
 * Eintrags-Segmente eines Users für die Einträge-Ansicht: ein Segment pro
 * eigenem Eintrag, an der kumulierten X-Position (Start = Summe aller
 * früheren Einträge). Andere User hinterlassen sichtbare Lücken.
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

.challenge-title-sub {
  margin-top: 2px;
  opacity: 0.55;
}

.challenge-header-badge {
  flex: 0 0 auto;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 10px;
  line-height: 1.2;
}

/* Inline-Bars: Segment-Hintergründe, User-Stack, Mitspieler-Expansion */
.challenge-bar__segments {
  position: absolute;
  inset: 0;
  display: flex;
}

.challenge-segment-bar__part {
  flex: 0 0 auto;
  height: 100%;
  background-color: color-mix(
    in srgb,
    var(--challenge-part-color) 42%,
    transparent
  );
  box-shadow: inset -1px 0 0 color-mix(in srgb, currentColor 22%, transparent);
  transition: width 0.3s ease;
}

.challenge-segment-bar__part--phase {
  box-shadow: inset -2px 0 0 color-mix(in srgb, currentColor 45%, transparent);
}

.challenge-segment-bar__part:last-child {
  box-shadow: none;
}

.challenge-bar__icon {
  flex: none;
  color: var(--challenge-bar-color);
}

.challenge-main-bar__icon-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 36px;
  height: 36px;
  border: 1px solid color-mix(in srgb, var(--challenge-bar-color) 26%, transparent);
  border-radius: 10px;
  background: color-mix(in srgb, var(--challenge-bar-color) 12%, transparent);
  color: var(--challenge-bar-color);
  box-shadow: inset 0 1px 0 color-mix(in srgb, #fff 14%, transparent);
}

.challenge-main-bar__text {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.challenge-main-bar__title {
  overflow: hidden;
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.01em;
  line-height: 1.12;
  text-overflow: ellipsis;
}

.challenge-main-bar__type {
  overflow: hidden;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.07em;
  line-height: 1.2;
  opacity: 0.65;
  text-overflow: ellipsis;
  text-transform: uppercase;
}

.challenge-user-bar__name {
  color: var(--challenge-bar-color);
  font-weight: 500;
}

.challenge-user-row__segment {
  position: absolute;
  top: 0;
  bottom: 0;
  background-color: color-mix(
    in srgb,
    var(--challenge-bar-color) 42%,
    transparent
  );
  box-shadow: inset -1px 0 0 color-mix(in srgb, currentColor 22%, transparent);
  transition: left 0.3s ease, width 0.3s ease;
}

/* Phasen-Block: zusammenhängende Einträge eines Users, ohne Binnentrenner. */
.challenge-user-row__segment--phase {
  box-shadow: none;
}

.challenge-bar-stack {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.challenge-users-expansion :deep(.q-item) {
  min-height: 34px;
  padding: 0 10px;
  border: 1px solid color-mix(in srgb, currentColor 10%, transparent);
  border-radius: 999px;
  background-color: color-mix(in srgb, currentColor 6%, transparent);
}

.challenge-users-expansion__toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  min-width: 0;
}

.challenge-users-expansion__label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
}

.challenge-users-expansion__icon {
  flex: none;
  color: var(--q-primary);
  opacity: 0.75;
}

.challenge-users-expansion__count {
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  opacity: 0.6;
}

.challenge-users-expansion__body {
  padding-top: 8px;
}

/* Verlauf: dichte Einzeilen-Liste mit Datum/Uhrzeit rechts */
.challenge-history-row {
  min-height: 30px;
  padding: 0 8px;
}

.challenge-history-row__main {
  min-width: 0;
  padding: 0;
}

.challenge-history-row__action {
  padding: 0 0 0 4px;
}

.challenge-history-row__line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  min-width: 0;
  font-size: 12px;
  line-height: 1.2;
  white-space: nowrap;
}

.challenge-history-row__left {
  display: flex;
  align-items: center;
  gap: 5px;
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
}

.challenge-history-row__icon {
  flex: none;
  color: var(--q-primary);
  opacity: 0.65;
}

.challenge-history-row__player {
  flex: 0 1 auto;
  min-width: 0;
}

.challenge-history-row__value {
  flex: none;
  font-variant-numeric: tabular-nums;
  opacity: 0.8;
}

.challenge-history-row__note {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  opacity: 0.55;
}

.challenge-history-row__date {
  flex: none;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  opacity: 0.6;
}

</style>
