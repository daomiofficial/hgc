<template>
  <q-dialog
    v-model="open"
    transition-show="scale"
    transition-hide="scale"
    :maximized="$q.screen.lt.sm"
  >
    <q-card class="challenge-dialog-card" style="width: 100%; max-width: 620px">
      <!-- SECTION: Header -->
      <q-card-section class="row items-center q-pb-sm">
        <div class="text-h6">
          {{
            draftOnly
              ? 'Challenge anhängen'
              : $t('ChallengesPage.editor.createTitle')
          }}
        </div>

        <q-space/>

        <q-btn
          class="toolbar-btn"
          flat
          round
          dense
          icon="close"
          @click="open = false"
        />
      </q-card-section>

      <q-separator/>

      <q-form ref="formRef" class="challenge-form" @submit.prevent="submit">
        <div class="challenge-form__scroll">
          <q-card-section class="challenge-form-fields">
            <div
              v-if="friendsStore.loading && !friendsStore.loaded"
              class="text-center q-pa-sm"
            >
              <q-spinner color="primary" size="24px"/>

              <div class="text-caption text-grey-7 q-mt-xs">
                {{ $t('ChallengesPage.friends.loading') }}
              </div>
            </div>

            <q-banner
              v-else-if="friendsStore.error"
              dense
              rounded
              class="bg-negative text-white"
            >
              {{ friendsStore.error }}
            </q-banner>

            <q-banner
              v-else-if="!hasFriends"
              dense
              rounded
              class="bg-warning text-black"
            >
              {{ $t('ChallengesPage.editor.noFriends') }}

              <template v-slot:action>
                <q-btn
                  class="toolbar-btn"
                  flat
                  dense
                  color="black"
                  :label="$t('ChallengesPage.editor.goFriends')"
                  @click="goToFriends"
                />
              </template>
            </q-banner>

            <!-- Mitspieler -->
            <div v-if="hasFriends" class="challenge-field">
              <q-select
                v-model="form.friendIds"
                :options="filteredFriendOptions"
                emit-value
                map-options
                multiple
                use-chips
                use-input
                input-debounce="0"
                :max-values="7"
                hide-bottom-space
                outlined
                dense
                :disable="draftOnly"
                :label="$t('ChallengesPage.editor.player')"
                :placeholder="$t('ChallengesPage.editor.playerPlaceholder')"
                :rules="friendRules"
                @filter="filterFriends"
              >
                <template v-slot:prepend>
                  <q-icon name="search"/>
                </template>

                <template v-slot:no-option>
                  <q-item>
                    <q-item-section class="text-grey-7">
                      {{ $t('ChallengesPage.editor.friendNoMatch') }}
                    </q-item-section>
                  </q-item>
                </template>
              </q-select>

              <div v-if="!draftOnly" class="challenge-field-hint">
                {{ $t('ChallengesPage.editor.playersHint') }}
              </div>
            </div>

            <!-- Modus -->
            <div class="challenge-field challenge-group-start">
              <div class="challenge-field-label">
                {{ $t('ChallengesPage.editor.mode') }}
              </div>

              <div class="challenge-tiles challenge-tiles--mode">
                <q-btn
                  v-for="option in modeOptions"
                  :key="option.value"
                  class="challenge-tile toolbar-btn"
                  :class="{
                    'challenge-tile--active': form.mode === option.value
                  }"
                  flat
                  no-caps
                  :aria-pressed="form.mode === option.value"
                  @click="form.mode = option.value"
                >
                  <div class="challenge-tile__content">
                    <q-icon :name="option.icon" size="22px"/>

                    <div class="challenge-tile__label">
                      {{ option.label }}
                    </div>

                    <div class="challenge-tile__hint">
                      {{ option.hint }}
                    </div>
                  </div>
                </q-btn>
              </div>
            </div>

            <!-- Typ -->
            <div class="challenge-field">
              <div class="challenge-field-label">
                {{ $t('ChallengesPage.editor.type') }}
              </div>

              <div class="challenge-tiles">
                <q-btn
                  v-for="option in typeOptions"
                  :key="option.value"
                  class="challenge-tile toolbar-btn"
                  :class="{
                    'challenge-tile--active': form.type === option.value
                  }"
                  flat
                  no-caps
                  :aria-pressed="form.type === option.value"
                  @click="form.type = option.value"
                >
                  <div class="challenge-tile__content">
                    <q-icon :name="option.icon" size="22px"/>

                    <div class="challenge-tile__label">
                      {{ option.label }}
                    </div>

                    <div class="challenge-tile__hint">
                      {{ option.hint }}
                    </div>
                  </div>
                </q-btn>
              </div>
            </div>

            <!-- Abschlussregel (nur wo mehrere sinnvoll sind) -->
            <div v-if="showRule" class="challenge-field">
              <div class="challenge-field-label">
                {{ $t('ChallengesPage.editor.rule') }}
              </div>

              <div class="challenge-tiles challenge-tiles--pair">
                <q-btn
                  v-for="option in ruleOptions"
                  :key="option.value"
                  class="challenge-tile toolbar-btn"
                  :class="{
                    'challenge-tile--active': form.rule === option.value
                  }"
                  flat
                  no-caps
                  :aria-pressed="form.rule === option.value"
                  @click="form.rule = option.value"
                >
                  <div class="challenge-tile__content">
                    <q-icon :name="option.icon" size="22px"/>

                    <div class="challenge-tile__label">
                      {{ option.label }}
                    </div>

                    <div class="challenge-tile__hint">
                      {{ option.hint }}
                    </div>
                  </div>
                </q-btn>
              </div>
            </div>

            <!-- Bestleistung: Metrik + Richtung -->
            <div v-if="form.type === 'best'" class="row q-col-gutter-sm">
              <div
                :class="form.metric === 'duration'
                  ? 'col-12 col-sm-6'
                  : 'col-12'"
              >
                <q-select
                  v-model="form.metric"
                  :options="bestMetricOptions"
                  emit-value
                  map-options
                  outlined
                  dense
                  :label="$t('ChallengesPage.editor.measure')"
                />
              </div>

              <div v-if="form.metric === 'duration'" class="col-12 col-sm-6">
                <q-select
                  v-model="form.durationDirection"
                  :options="durationDirectionOptions"
                  emit-value
                  map-options
                  outlined
                  dense
                  :label="$t('ChallengesPage.editor.direction')"
                />
              </div>
            </div>

            <q-input
              v-if="showTimeWindow"
              v-model.number="form.timeWindowMinutes"
              type="number"
              inputmode="numeric"
              min="1"
              outlined
              dense
              hide-bottom-space
              :suffix="$t('ChallengesPage.units.minutesShort')"
              :label="$t('ChallengesPage.editor.timeWindow')"
              :rules="[positiveNumber]"
            />

            <!-- Titel -->
            <div class="challenge-field challenge-group-start">
              <q-input
                v-model="form.title"
                outlined
                dense
                hide-bottom-space
                maxlength="80"
                :label="$t('ChallengesPage.editor.challengeTitle')"
                :placeholder="$t('ChallengesPage.editor.challengeTitlePlaceholder')"
                :rules="titleRules"
              />
            </div>

            <!-- Ziel + Einheit -->
            <div v-if="showTarget" class="challenge-field">
              <div class="row q-col-gutter-sm">
                <div :class="showUnit ? 'col-12 col-sm-7' : 'col-12'">
                  <ChallengeDurationInput
                    v-if="form.metric === 'duration'"
                    v-model="form.targetValue"
                    :label="targetLabel"
                    :hint="targetHint"
                    minutes-placeholder="02"
                    seconds-placeholder="00"
                  />

                  <q-input
                    v-else
                    v-model.number="form.targetValue"
                    type="number"
                    inputmode="decimal"
                    min="0"
                    step="any"
                    outlined
                    dense
                    :label="targetLabel"
                    :placeholder="targetPlaceholder"
                    :hint="targetHint"
                    :rules="targetRules"
                  />
                </div>

                <div v-if="showUnit" class="col-12 col-sm-5">
                  <q-input
                    v-model="form.unit"
                    outlined
                    dense
                    maxlength="20"
                    :label="$t('ChallengesPage.editor.unit')"
                    :placeholder="$t('ChallengesPage.editor.unitPlaceholder')"
                  />
                </div>
              </div>
            </div>

            <!-- Deadline -->
            <div class="challenge-field">
              <div class="row items-center q-gutter-xs">
                <q-btn
                  v-for="days in deadlinePresetDays"
                  :key="days"
                  class="toolbar-btn"
                  color="primary"
                  dense
                  no-caps
                  :outline="form.endsAtDate !== deadlineDate(days)"
                  :unelevated="form.endsAtDate === deadlineDate(days)"
                  :label="$t('ChallengesPage.editor.deadlineInDays', {days})"
                  @click="form.endsAtDate = deadlineDate(days)"
                />

                <q-space/>

                <q-btn
                  v-if="form.endsAtDate"
                  class="toolbar-btn"
                  flat
                  round
                  dense
                  icon="event_busy"
                  :aria-label="$t('ChallengesPage.editor.clearDeadline')"
                  @click="form.endsAtDate = ''"
                >
                  <q-tooltip>
                    {{ $t('ChallengesPage.editor.clearDeadline') }}
                  </q-tooltip>
                </q-btn>
              </div>

              <q-input
                v-model="form.endsAtDate"
                type="date"
                outlined
                dense
                hide-bottom-space
                :min="today"
                :label="$t('ChallengesPage.editor.deadline')"
                :rules="deadlineRules"
              />
            </div>

            <!-- Statistik & Belohnung -->
            <div
              v-if="showTrackingSection"
              class="challenge-field challenge-group-start"
            >
              <div class="challenge-field-label">
                {{ $t('ChallengesPage.editor.trackingTitle') }}
              </div>

              <div class="row q-col-gutter-sm">
                <div class="col-12 col-sm-6">
                  <QSelectWrapper
                    v-model="form.tracking.mode"
                    :options="trackingModeOptions"
                    emit-value
                    map-options
                    hide-bottom-space
                    :label="$t('ChallengesPage.editor.trackingMode')"
                  />
                </div>

                <div class="col-12 col-sm-6">
                  <QSelectWrapper
                    v-model="form.tracking.category"
                    :options="trackingCategoryOptions"
                    hide-bottom-space
                    :disable="form.tracking.mode === 'none'"
                    :label="$t('ChallengesPage.editor.trackingCategory')"
                  />
                </div>
              </div>

              <template v-if="showTrackingFields">
                <QSelectWrapper
                  v-model="form.tracking.skillKey"
                  :options="skillSelectOptions"
                  emit-value
                  map-options
                  hide-bottom-space
                  :label="$t('ChallengesPage.editor.trackingSkill')"
                />

                <div class="row q-col-gutter-sm">
                  <div
                    v-if="form.tracking.mode === 'reps'"
                    class="col-6"
                  >
                    <q-input
                      v-model.number="form.tracking.secondsPerRep"
                      type="number"
                      inputmode="numeric"
                      :min="1"
                      :max="60"
                      outlined
                      dense
                      hide-bottom-space
                      :label="$t('ChallengesPage.editor.trackingSecondsPerRep')"
                    />
                  </div>

                  <div v-else class="col-12 col-sm-6">
                    <QSelectWrapper
                      v-model="form.tracking.axis"
                      :options="trackingAxisOptions"
                      emit-value
                      map-options
                      hide-bottom-space
                      :label="$t('ChallengesPage.editor.trackingAxis')"
                    />
                  </div>

                  <div
                    :class="form.tracking.mode === 'reps'
                      ? 'col-6'
                      : 'col-12 col-sm-6'"
                  >
                    <q-input
                      v-model.number="form.tracking.rewardPerUnit"
                      type="number"
                      inputmode="numeric"
                      :min="0"
                      :max="999"
                      clearable
                      outlined
                      dense
                      hide-bottom-space
                      :disable="!form.tracking.skillKey"
                      :placeholder="$t('ChallengesPage.editor.trackingRewardPlaceholder')"
                      :label="trackingRewardLabel"
                    />
                  </div>
                </div>
              </template>

              <div class="challenge-field-hint">
                {{ trackingHint }}
              </div>
            </div>

            <q-banner
              v-if="errorMessage"
              dense
              rounded
              class="bg-negative text-white"
            >
              {{ errorMessage }}
            </q-banner>
          </q-card-section>
        </div>

        <q-separator/>

        <q-card-actions class="challenge-actions">
          <div v-if="summaryText" class="challenge-summary">
            {{ summaryText }}
          </div>

          <q-btn
            class="toolbar-btn"
            flat
            :label="$t('global.label.cancel')"
            v-close-popup
          />

          <q-btn
            class="toolbar-btn"
            type="submit"
            color="primary"
            :icon="submitIcon"
            :loading="busy"
            :disable="!hasFriends"
            :label="submitLabel"
          />
        </q-card-actions>
      </q-form>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {computed, nextTick, reactive, ref, watch} from 'vue'
import {Notify, useQuasar} from 'quasar'
import {useI18n} from 'vue-i18n'

import ChallengeDurationInput from '@/components/challenges/ChallengeDurationInput.vue'
import QSelectWrapper from '@/components/general/QSelectWrapper.vue'
import {useCloudChallengesStore} from '@/stores/challenges/storeCloudChallenges'
import {useFriendsStore} from '@/stores/challenges/storeFriends'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {
  DEFAULT_TRAINING_CATEGORY,
  videoCategories
} from '@/data/workout/videoCategories'
import {buildSkillTreeCatalog} from '@/data/skilltree/catalog'
import {
  CHALLENGE_SECONDS_PER_REP_DEFAULT,
  CHALLENGE_SECONDS_PER_REP_MAX,
  CHALLENGE_SECONDS_PER_REP_MIN,
  CHALLENGE_TRACKING_AXIS_KNOWLEDGE,
  CHALLENGE_TRACKING_AXIS_WORKOUT,
  CHALLENGE_TRACKING_MODE_DURATION,
  CHALLENGE_TRACKING_MODE_NONE,
  CHALLENGE_TRACKING_MODE_REPS,
  defaultChallengeTrackingMode,
  normalizeChallengeRewardPerUnit,
  normalizeChallengeSkillRef
} from '@/data/challenges/challengeTracking'
import {
  CHALLENGE_AGGREGATION_DISTINCT_DAYS,
  CHALLENGE_AGGREGATION_MAX,
  CHALLENGE_AGGREGATION_MIN,
  CHALLENGE_AGGREGATION_SUM,
  CHALLENGE_METRIC_CHECKIN,
  CHALLENGE_METRIC_COUNT,
  CHALLENGE_METRIC_DURATION,
  CHALLENGE_METRIC_QUANTITY,
  CHALLENGE_MODE_COOP,
  CHALLENGE_MODE_VERSUS,
  CHALLENGE_RULE_BEST,
  CHALLENGE_RULE_EACH_TARGET,
  CHALLENGE_RULE_FIRST_TARGET,
  CHALLENGE_RULE_TEAM_TARGET,
  CHALLENGE_TYPE_BEST,
  CHALLENGE_TYPE_CHECKIN,
  CHALLENGE_TYPE_QUANTITY,
  getLocalDateKey
} from '@/data/challenges/challengeData'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  friend: {
    type: Object,
    default: null
  },
  draftOnly: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:modelValue', 'saved', 'draft', 'go-friends'])

// region VARIABLES

const {t, locale} = useI18n()
const $q = useQuasar()

const cloudStore = useCloudChallengesStore()
const friendsStore = useFriendsStore()
const skillStore = useSkillTreeStore()
const skillSettingsStore = useSkillTreeSettingsStore()

const formRef = ref(null)
const busy = ref(false)
const errorMessage = ref('')
const filteredFriendOptions = ref([])

const today = getLocalDateKey()
const deadlinePresetDays = [7, 14, 30]

const RULE_OPTION_META = {
  [CHALLENGE_RULE_TEAM_TARGET]: {
    icon: 'mdi-call-merge',
    labelKey: 'ChallengesPage.rules.teamTarget',
    hintKey: 'ChallengesPage.editor.ruleHintTeamTarget'
  },
  [CHALLENGE_RULE_EACH_TARGET]: {
    icon: 'mdi-call-split',
    labelKey: 'ChallengesPage.rules.eachTarget',
    hintKey: 'ChallengesPage.editor.ruleHintEachTarget'
  },
  [CHALLENGE_RULE_FIRST_TARGET]: {
    icon: 'mdi-flag-checkered',
    labelKey: 'ChallengesPage.rules.firstTarget',
    hintKey: 'ChallengesPage.editor.ruleHintFirstTarget'
  },
  [CHALLENGE_RULE_BEST]: {
    icon: 'mdi-podium',
    labelKey: 'ChallengesPage.rules.best',
    hintKey: 'ChallengesPage.editor.ruleHintBest'
  }
}

const form = reactive({
  type: CHALLENGE_TYPE_QUANTITY,
  mode: CHALLENGE_MODE_COOP,
  rule: CHALLENGE_RULE_TEAM_TARGET,
  metric: CHALLENGE_METRIC_QUANTITY,
  friendIds: [],
  title: '',
  description: '',
  unit: '',
  targetValue: null,
  timeWindowMinutes: 2,
  durationDirection: 'lower',
  endsAtDate: '',
  tracking: {
    mode: CHALLENGE_TRACKING_MODE_REPS,
    category: DEFAULT_TRAINING_CATEGORY,
    skillKey: '',
    secondsPerRep: CHALLENGE_SECONDS_PER_REP_DEFAULT,
    axis: CHALLENGE_TRACKING_AXIS_WORKOUT,
    rewardPerUnit: null
  }
})

const trackingCategoryOptions = videoCategories

const showTrackingSection = computed(
  () => form.type !== CHALLENGE_TYPE_CHECKIN
)

const showTrackingFields = computed(() => {
  return showTrackingSection.value &&
    form.tracking.mode !== CHALLENGE_TRACKING_MODE_NONE
})

const trackingModeOptions = computed(() => {
  const options = []

  if (form.metric !== CHALLENGE_METRIC_DURATION) {
    options.push({
      label: t('ChallengesPage.editor.trackingModeReps'),
      value: CHALLENGE_TRACKING_MODE_REPS
    })
  }

  options.push({
    label: t('ChallengesPage.editor.trackingModeDuration'),
    value: CHALLENGE_TRACKING_MODE_DURATION
  })
  options.push({
    label: t('ChallengesPage.editor.trackingModeNone'),
    value: CHALLENGE_TRACKING_MODE_NONE
  })

  return options
})

const trackingAxisOptions = computed(() => [
  {
    label: t('ChallengesPage.editor.trackingAxisWorkout'),
    value: CHALLENGE_TRACKING_AXIS_WORKOUT
  },
  {
    label: t('ChallengesPage.editor.trackingAxisKnowledge'),
    value: CHALLENGE_TRACKING_AXIS_KNOWLEDGE
  }
])

const trackingRewardLabel = computed(() => {
  if (form.tracking.mode === CHALLENGE_TRACKING_MODE_REPS) {
    return t('ChallengesPage.editor.trackingRewardPerRep')
  }

  return form.tracking.axis === CHALLENGE_TRACKING_AXIS_KNOWLEDGE
    ? t('ChallengesPage.editor.trackingRewardPerMinuteXp')
    : t('ChallengesPage.editor.trackingRewardPerMinuteMastery')
})

const trackingHint = computed(() => {
  if (form.tracking.mode === CHALLENGE_TRACKING_MODE_NONE) {
    return t('ChallengesPage.editor.trackingNoneHint')
  }

  const parts = [t('ChallengesPage.editor.trackingHint')]

  if (form.tracking.mode === CHALLENGE_TRACKING_MODE_DURATION) {
    parts.push(t(
      form.metric === CHALLENGE_METRIC_DURATION
        ? 'ChallengesPage.editor.trackingDurationSecondsHint'
        : 'ChallengesPage.editor.trackingDurationMinutesHint'
    ))
  }

  return parts.join(' ')
})

const skillOptions = computed(() => {
  const trees = skillStore.savedTrees?.trees ?? {}
  const catalog = buildSkillTreeCatalog({
    customSkillTrees: skillSettingsStore.customSkillTrees ?? {},
    skillTreeTitles: skillSettingsStore.skillTreeTitles ?? {},
    skillTreeOrder: skillSettingsStore.skillTreeOrder ?? [],
    removedSeedTrees: skillSettingsStore.removedSeedTrees ?? [],
  })
  const treeIds = new Set([
    ...Object.keys(catalog),
    ...Object.keys(trees)
  ])
  const excluded = new Set([
    'header',
    'externalLink',
    'text',
    'content',
    'class',
    'subtreeCard',
    'subtreeFrame'
  ])
  const options = []

  for (const treeId of treeIds) {
    const storedTree = trees[treeId]
    const catalogTree = catalog[treeId]
    const nodes = storedTree?.nodes ?? catalogTree?.skills ?? []
    const treeTitle = skillSettingsStore.skillTreeTitles?.[treeId] ||
      storedTree?.title ||
      catalogTree?.title ||
      treeId

    for (const node of nodes) {
      const data = node?.data ?? node
      const type = node?.type ?? 'skill'

      if (!node?.id || excluded.has(type) || data?.embeddedTreeId) {
        continue
      }

      options.push({
        label: `${treeTitle} · ${data?.title || node.title || 'Skill'}`,
        value: `${treeId}:${node.id}`,
        treeId,
        nodeId: node.id
      })
    }
  }

  return options.sort((a, b) => a.label.localeCompare(b.label))
})

const skillSelectOptions = computed(() => [
  {
    label: t('ChallengesPage.editor.trackingNoSkill'),
    value: ''
  },
  ...skillOptions.value
])

const open = computed({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value)
})

const submitLabel = computed(
  () => props.draftOnly
    ? 'Übernehmen'
    : t('ChallengesPage.editor.send')
)

const submitIcon = computed(
  () => props.draftOnly ? 'mdi-paperclip-plus' : 'send'
)

const hasFriends = computed(() => friendsStore.friends.length > 0)

const friendOptions = computed(() => {
  return [...friendsStore.friends]
    .sort((a, b) =>
      normalizeName(a.displayName).localeCompare(normalizeName(b.displayName))
    )
    .map(friend => ({
      label: friend.displayName,
      value: friend.userId
    }))
})

const selectedFriends = computed(() => {
  return form.friendIds
    .map(friendId => {
      return friendsStore.friends.find(
        friend => friend.userId === friendId
      ) ?? (props.friend?.userId === friendId ? props.friend : null)
    })
    .filter(Boolean)
})

const friendRules = [
  value => (Array.isArray(value) && value.length > 0) ||
    t('ChallengesPage.editor.friendRequired'),
  value => !Array.isArray(value) || value.length <= 7 ||
    t('ChallengesPage.editor.maxPlayers')
]

const typeOptions = computed(() => [
  {
    label: t('ChallengesPage.types.quantity'),
    value: CHALLENGE_TYPE_QUANTITY,
    icon: 'mdi-chart-line',
    hint: t('ChallengesPage.editor.typeHintQuantity')
  },
  {
    label: t('ChallengesPage.types.best'),
    value: CHALLENGE_TYPE_BEST,
    icon: 'mdi-trophy-outline',
    hint: t('ChallengesPage.editor.typeHintBest')
  },
  {
    label: t('ChallengesPage.types.checkin'),
    value: CHALLENGE_TYPE_CHECKIN,
    icon: 'mdi-calendar-check-outline',
    hint: t('ChallengesPage.editor.typeHintCheckin')
  }
])

const modeOptions = computed(() => [
  {
    label: t('ChallengesPage.modes.coopLong'),
    value: CHALLENGE_MODE_COOP,
    icon: 'mdi-account-group',
    hint: t('ChallengesPage.editor.modeHintCoop')
  },
  {
    label: t('ChallengesPage.modes.versusLong'),
    value: CHALLENGE_MODE_VERSUS,
    icon: 'mdi-sword-cross',
    hint: t('ChallengesPage.editor.modeHintVersus')
  }
])

const bestMetricOptions = computed(() => [
  {
    label: t('ChallengesPage.editor.measureCount'),
    value: CHALLENGE_METRIC_COUNT
  },
  {
    label: t('ChallengesPage.editor.measureDuration'),
    value: CHALLENGE_METRIC_DURATION
  }
])

const durationDirectionOptions = computed(() => [
  {
    label: t('ChallengesPage.editor.directionLower'),
    value: 'lower'
  },
  {
    label: t('ChallengesPage.editor.directionHigher'),
    value: 'higher'
  }
])

const ruleOptions = computed(() => {
  if (form.type === CHALLENGE_TYPE_QUANTITY) {
    return form.mode === CHALLENGE_MODE_COOP
      ? ruleGroup(CHALLENGE_RULE_TEAM_TARGET, CHALLENGE_RULE_EACH_TARGET)
      : ruleGroup(CHALLENGE_RULE_BEST, CHALLENGE_RULE_FIRST_TARGET)
  }

  if (form.type === CHALLENGE_TYPE_CHECKIN &&
      form.mode === CHALLENGE_MODE_COOP) {
    return ruleGroup(CHALLENGE_RULE_TEAM_TARGET, CHALLENGE_RULE_EACH_TARGET)
  }

  return []
})

const showRule = computed(() => {
  return form.type === CHALLENGE_TYPE_QUANTITY ||
    (form.type === CHALLENGE_TYPE_CHECKIN &&
      form.mode === CHALLENGE_MODE_COOP)
})

const showUnit = computed(
  () => form.type === CHALLENGE_TYPE_QUANTITY
)

const showTimeWindow = computed(() => {
  return form.type === CHALLENGE_TYPE_BEST &&
    form.metric === CHALLENGE_METRIC_COUNT
})

const showTarget = computed(() => {
  if (form.type === CHALLENGE_TYPE_CHECKIN) {
    return form.mode === CHALLENGE_MODE_COOP
  }

  return true
})

const targetRequired = computed(() => {
  if (!showTarget.value) {
    return false
  }

  if (form.type === CHALLENGE_TYPE_QUANTITY) {
    return form.mode === CHALLENGE_MODE_COOP ||
      form.rule === CHALLENGE_RULE_FIRST_TARGET
  }

  if (form.type === CHALLENGE_TYPE_BEST) {
    return form.mode === CHALLENGE_MODE_COOP
  }

  return form.mode === CHALLENGE_MODE_COOP
})

const deadlineRequired = computed(() => {
  return form.type === CHALLENGE_TYPE_CHECKIN &&
    form.mode === CHALLENGE_MODE_VERSUS
})

const targetLabel = computed(() => {
  if (form.type === CHALLENGE_TYPE_CHECKIN) {
    return t('ChallengesPage.editor.targetDays')
  }

  if (form.metric === CHALLENGE_METRIC_DURATION) {
    return t('ChallengesPage.editor.targetTime')
  }

  if (form.type === CHALLENGE_TYPE_BEST) {
    return t('ChallengesPage.editor.targetReps')
  }

  return t('ChallengesPage.editor.target')
})

const targetPlaceholder = computed(() => {
  if (form.type === CHALLENGE_TYPE_CHECKIN) {
    return t('ChallengesPage.editor.targetPlaceholderDays')
  }

  if (form.type === CHALLENGE_TYPE_BEST) {
    return t('ChallengesPage.editor.targetPlaceholderReps')
  }

  return t('ChallengesPage.editor.targetPlaceholder')
})

const unitLabel = computed(() => {
  if (form.type === CHALLENGE_TYPE_BEST) {
    return form.metric === CHALLENGE_METRIC_COUNT
      ? t('ChallengesPage.units.reps')
      : t('ChallengesPage.units.secondsShort')
  }

  if (form.type === CHALLENGE_TYPE_CHECKIN) {
    return t('ChallengesPage.units.days')
  }

  return form.unit.trim()
})

const summaryText = computed(() => {
  const parts = []

  if (selectedFriends.value.length > 0) {
    parts.push(t(
      form.mode === CHALLENGE_MODE_COOP
        ? 'ChallengesPage.editor.summaryCoop'
        : 'ChallengesPage.editor.summaryVersus',
      {
        name: selectedFriends.value
          .map(friend => friend.displayName)
          .join(', ')
      }
    ))
  }

  const numericTarget = Number(form.targetValue)

  if (showTarget.value && Number.isFinite(numericTarget) && numericTarget > 0) {
    if (form.metric === CHALLENGE_METRIC_DURATION) {
      parts.push(
        `${formatDuration(numericTarget)} ` +
        t('ChallengesPage.units.minutesShort')
      )
    } else {
      parts.push(`${formatNumber(numericTarget)} ${unitLabel.value}`.trim())
    }
  }

  if (form.endsAtDate) {
    parts.push(t('ChallengesPage.editor.summaryDeadline', {
      date: formatShortDate(form.endsAtDate)
    }))
  }

  return parts.join(' · ')
})

const targetHint = computed(() => {
  if (!showTarget.value) {
    return ''
  }

  if (form.type === CHALLENGE_TYPE_CHECKIN) {
    return t('ChallengesPage.editor.targetHintCheckin')
  }

  if (form.type === CHALLENGE_TYPE_BEST) {
    return form.mode === CHALLENGE_MODE_COOP
      ? t('ChallengesPage.editor.targetHintEach')
      : t('ChallengesPage.editor.targetHintBest')
  }

  if (form.mode === CHALLENGE_MODE_COOP) {
    return form.rule === CHALLENGE_RULE_EACH_TARGET
      ? t('ChallengesPage.editor.targetHintEach')
      : t('ChallengesPage.editor.targetHintTeam')
  }

  return form.rule === CHALLENGE_RULE_FIRST_TARGET
    ? t('ChallengesPage.editor.targetHintFirst')
    : t('ChallengesPage.editor.targetHintBest')
})

const titleRules = [
  value => {
    const text = String(value ?? '').trim()

    return (text.length >= 1 && text.length <= 80) ||
      t('ChallengesPage.editor.titleRequired')
  }
]

const positiveNumber = value => {
  const numeric = Number(value)

  return (Number.isFinite(numeric) && numeric > 0) ||
    t('ChallengesPage.editor.positiveRequired')
}

const targetRules = computed(() => {
  if (!targetRequired.value) {
    return []
  }

  return [value => {
    const numeric = Number(value)

    return (Number.isFinite(numeric) && numeric > 0) ||
      t('ChallengesPage.editor.targetRequired')
  }]
})

const deadlineRules = computed(() => {
  return [value => {
    if (deadlineRequired.value && !value) {
      return t('ChallengesPage.editor.deadlineRequired')
    }

    if (value && value < today) {
      return t('ChallengesPage.editor.deadlinePast')
    }

    return true
  }]
})

// endregion VARIABLES

// region LIFECYCLE HOOKS

watch(
  () => props.modelValue,
  async isOpen => {
    if (!isOpen) {
      return
    }

    if (!friendsStore.loaded) {
      await friendsStore.loadStore()
    } else {
      // Bereits geladene Freunde sofort nutzen; im Hintergrund aktualisieren.
      void friendsStore.loadStore()
    }

    try {
      await Promise.all([
        skillStore.loadStore(),
        skillSettingsStore.loadStore()
      ])
    } catch (skillError) {
      console.warn('Skill-Optionen konnten nicht geladen werden:', skillError)
    }

    resetForm()
    busy.value = false
    errorMessage.value = ''

    nextTick(() => {
      formRef.value?.resetValidation()
    })
  }
)

watch(
  () => form.type,
  () => {
    applyTypeDefaults()
    nextTick(() => formRef.value?.resetValidation())
  }
)

watch(
  () => form.mode,
  () => {
    applyModeDefaults()
    nextTick(() => formRef.value?.resetValidation())
  }
)

watch(
  () => form.metric,
  () => {
    applyMetricDefaults()
    nextTick(() => formRef.value?.resetValidation())
  }
)

watch(
  () => form.durationDirection,
  () => {
    if (form.type === CHALLENGE_TYPE_BEST &&
        form.metric === CHALLENGE_METRIC_DURATION) {
      form.aggregation = form.durationDirection === 'lower'
        ? CHALLENGE_AGGREGATION_MIN
        : CHALLENGE_AGGREGATION_MAX
    }
  }
)

watch(friendOptions, options => {
  filteredFriendOptions.value = options
})

// endregion LIFECYCLE HOOKS

// region FUNCTIONS

/**
 * Baut eine Regel-Option für die Kacheln.
 *
 * @param {String} value Regel
 * @returns {Object} Option mit Icon, Label und Hint
 */
function makeRuleOption(value) {
  const meta = RULE_OPTION_META[value]

  return {
    value,
    icon: meta.icon,
    label: t(meta.labelKey),
    hint: t(meta.hintKey)
  }
}

/**
 * Baut die beiden Regel-Optionen einer Gruppe.
 *
 * @param {String} first Erste Regel
 * @param {String} second Zweite Regel
 * @returns {Array} Optionen
 */
function ruleGroup(first, second) {
  return [makeRuleOption(first), makeRuleOption(second)]
}

/**
 * Liefert den lokalen Datums-Key in X Tagen.
 *
 * @param {Number} days Tage ab heute
 * @returns {String} YYYY-MM-DD
 */
function deadlineDate(days) {
  const date = new Date()
  date.setDate(date.getDate() + Number(days))

  return getLocalDateKey(date)
}

/**
 * Formatiert eine Zahl für die Zusammenfassung.
 *
 * @param {Number} value Zahl
 * @returns {String} formatierter Text
 */
function formatNumber(value) {
  const numeric = Number(value)

  if (!Number.isFinite(numeric)) {
    return ''
  }

  return numeric.toLocaleString(locale.value, {maximumFractionDigits: 2})
}

/**
 * Formatiert Sekunden als mm:ss.
 *
 * @param {Number} value Sekunden
 * @returns {String} mm:ss
 */
function formatDuration(value) {
  const total = Math.max(0, Math.round(Number(value) || 0))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60

  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

/**
 * Formatiert einen Datums-Key kurz (Tag/Monat).
 *
 * @param {String} dateKey YYYY-MM-DD
 * @returns {String} kurzes Datum
 */
function formatShortDate(dateKey) {
  const date = new Date(`${dateKey}T00:00:00`)

  if (Number.isNaN(date.getTime())) {
    return ''
  }

  return date.toLocaleDateString(locale.value, {
    day: '2-digit',
    month: '2-digit'
  })
}

/**
 * Normalisiert Namen für die Suche (klein, ohne Akzente).
 *
 * @param {String} value Name
 * @returns {String} normalisierter Name
 */
function normalizeName(value) {
  return String(value ?? '')
    .toLocaleLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
}

/**
 * Filtert die Freundesliste im Select.
 *
 * @param {String} value Suchtext
 * @param {Function} update Callback von QSelect
 */
function filterFriends(value, update) {
  update(() => {
    const query = normalizeName(value)

    filteredFriendOptions.value = query
      ? friendOptions.value.filter(
        option => normalizeName(option.label).includes(query)
      )
      : friendOptions.value
  })
}

/**
 * Setzt das Formular auf die Startwerte zurück.
 */
function resetForm() {
  form.type = CHALLENGE_TYPE_QUANTITY
  form.mode = CHALLENGE_MODE_COOP
  form.rule = CHALLENGE_RULE_TEAM_TARGET
  form.metric = CHALLENGE_METRIC_QUANTITY
  form.aggregation = CHALLENGE_AGGREGATION_SUM
  form.friendIds = props.friend ? [props.friend.userId] : []
  filteredFriendOptions.value = friendOptions.value
  form.title = ''
  form.description = ''
  form.unit = ''
  form.targetValue = null
  form.timeWindowMinutes = 2
  form.durationDirection = 'lower'
  form.endsAtDate = ''
  form.tracking.mode = CHALLENGE_TRACKING_MODE_REPS
  form.tracking.category = DEFAULT_TRAINING_CATEGORY
  form.tracking.skillKey = ''
  form.tracking.secondsPerRep = CHALLENGE_SECONDS_PER_REP_DEFAULT
  form.tracking.axis = CHALLENGE_TRACKING_AXIS_WORKOUT
  form.tracking.rewardPerUnit = null
}

/**
 * Typ-Wechsel: sinnvolle Defaults setzen.
 */
function applyTypeDefaults() {
  form.targetValue = null
  form.aggregation = CHALLENGE_AGGREGATION_SUM

  if (form.type === CHALLENGE_TYPE_QUANTITY) {
    form.metric = CHALLENGE_METRIC_QUANTITY
    form.tracking.mode = defaultChallengeTrackingMode(CHALLENGE_METRIC_QUANTITY)
    form.unit = ''
    form.timeWindowMinutes = 2
    form.rule = form.mode === CHALLENGE_MODE_COOP
      ? CHALLENGE_RULE_TEAM_TARGET
      : CHALLENGE_RULE_BEST
    return
  }

  if (form.type === CHALLENGE_TYPE_BEST) {
    form.metric = CHALLENGE_METRIC_COUNT
    form.tracking.mode = defaultChallengeTrackingMode(CHALLENGE_METRIC_COUNT)
    form.timeWindowMinutes = 2
    form.durationDirection = 'lower'
    form.aggregation = CHALLENGE_AGGREGATION_MAX
    form.rule = form.mode === CHALLENGE_MODE_COOP
      ? CHALLENGE_RULE_EACH_TARGET
      : CHALLENGE_RULE_BEST
    return
  }

  form.metric = CHALLENGE_METRIC_CHECKIN
  form.tracking.mode = CHALLENGE_TRACKING_MODE_NONE
  form.aggregation = CHALLENGE_AGGREGATION_DISTINCT_DAYS
  form.timeWindowMinutes = 2
  form.rule = form.mode === CHALLENGE_MODE_COOP
    ? CHALLENGE_RULE_TEAM_TARGET
    : CHALLENGE_RULE_BEST
}

/**
 * Modus-Wechsel: Regel anpassen.
 */
function applyModeDefaults() {
  if (form.type === CHALLENGE_TYPE_BEST) {
    form.rule = form.mode === CHALLENGE_MODE_COOP
      ? CHALLENGE_RULE_EACH_TARGET
      : CHALLENGE_RULE_BEST
    return
  }

  if (form.type === CHALLENGE_TYPE_CHECKIN) {
    form.rule = form.mode === CHALLENGE_MODE_COOP
      ? CHALLENGE_RULE_TEAM_TARGET
      : CHALLENGE_RULE_BEST

    if (form.mode === CHALLENGE_MODE_VERSUS) {
      form.targetValue = null
    }

    return
  }

  form.rule = form.mode === CHALLENGE_MODE_COOP
    ? CHALLENGE_RULE_TEAM_TARGET
    : CHALLENGE_RULE_BEST
}

/**
 * Metrik-Wechsel bei Bestleistung.
 */
function applyMetricDefaults() {
  if (form.type !== CHALLENGE_TYPE_BEST) {
    return
  }

  form.targetValue = null
  form.tracking.mode = defaultChallengeTrackingMode(form.metric)

  if (form.metric === CHALLENGE_METRIC_COUNT) {
    form.aggregation = CHALLENGE_AGGREGATION_MAX
    return
  }

  form.aggregation = form.durationDirection === 'lower'
    ? CHALLENGE_AGGREGATION_MIN
    : CHALLENGE_AGGREGATION_MAX
}

/**
 * Baut die Tracking-Konfiguration (`config.tracking`) für die Challenge.
 *
 * @returns {Object} Config-Objekt
 */
function buildTrackingConfig() {
  if (!showTrackingSection.value) {
    return {}
  }

  const skill = skillOptions.value.find(
    option => option.value === form.tracking.skillKey
  )
  const secondsRaw = Number(form.tracking.secondsPerRep)
  const secondsPerRep = form.tracking.secondsPerRep === '' ||
    form.tracking.secondsPerRep === null ||
    form.tracking.secondsPerRep === undefined ||
    !Number.isFinite(secondsRaw)
    ? CHALLENGE_SECONDS_PER_REP_DEFAULT
    : Math.max(
      CHALLENGE_SECONDS_PER_REP_MIN,
      Math.min(CHALLENGE_SECONDS_PER_REP_MAX, Math.trunc(secondsRaw))
    )
  const category = String(form.tracking.category ?? '').trim() ||
    DEFAULT_TRAINING_CATEGORY

  return {
    tracking: {
      mode: form.tracking.mode,
      category: category.slice(0, 40),
      skillRef: form.tracking.mode === CHALLENGE_TRACKING_MODE_NONE
        ? null
        : normalizeChallengeSkillRef(skill),
      secondsPerRep,
      axis: form.tracking.axis === CHALLENGE_TRACKING_AXIS_KNOWLEDGE
        ? CHALLENGE_TRACKING_AXIS_KNOWLEDGE
        : CHALLENGE_TRACKING_AXIS_WORKOUT,
      rewardPerUnit: normalizeChallengeRewardPerUnit(
        form.tracking.rewardPerUnit
      )
    }
  }
}

/**
 * Baut die vollständige Challenge-Konfiguration für den Store.
 *
 * @returns {Object} Payload
 */
function buildPayload() {
  const numericTarget = Number(form.targetValue)
  const targetValue = Number.isFinite(numericTarget) && numericTarget > 0
    ? numericTarget
    : null

  let metric = CHALLENGE_METRIC_QUANTITY
  let aggregation = CHALLENGE_AGGREGATION_SUM
  let unit = form.unit.trim()
  let timeWindowSeconds = null

  if (form.type === CHALLENGE_TYPE_BEST) {
    metric = form.metric

    if (form.metric === CHALLENGE_METRIC_COUNT) {
      aggregation = CHALLENGE_AGGREGATION_MAX
      unit = t('ChallengesPage.units.reps')
      timeWindowSeconds = Math.round(Number(form.timeWindowMinutes) * 60)
    } else {
      aggregation = form.durationDirection === 'lower'
        ? CHALLENGE_AGGREGATION_MIN
        : CHALLENGE_AGGREGATION_MAX
      unit = t('ChallengesPage.units.secondsShort')
    }
  } else if (form.type === CHALLENGE_TYPE_CHECKIN) {
    metric = CHALLENGE_METRIC_CHECKIN
    aggregation = CHALLENGE_AGGREGATION_DISTINCT_DAYS
    unit = t('ChallengesPage.units.days')
  }

  return {
    friendIds: [...form.friendIds],
    type: form.type,
    mode: form.mode,
    rule: form.rule,
    metric,
    aggregation,
    title: form.title.trim(),
    description: form.description.trim(),
    unit,
    targetValue,
    timeWindowSeconds,
    endsAt: form.endsAtDate
      ? new Date(`${form.endsAtDate}T23:59:59`).toISOString()
      : null,
    config: buildTrackingConfig()
  }
}

/**
 * Scrollt zum ersten ungültigen Feld, fokussiert es und zeigt einen Hinweis.
 * Wichtig nach dem Validieren: erst `nextTick`, damit die Fehlermeldung
 * (und ggf. das dynamische Bottom-Padding) bereits gerendert ist.
 */
async function revealFirstInvalidField() {
  await nextTick()

  const root = formRef.value?.$el
  const field = root?.querySelector('.q-field--error')

  Notify.create({
    type: 'warning',
    message: t('ChallengesPage.editor.validationFailed'),
    timeout: 2500
  })

  if (!field) {
    return
  }

  field.scrollIntoView({behavior: 'smooth', block: 'center'})

  const control = field.querySelector(
    'input, textarea, .q-field__native'
  )

  control?.focus({preventScroll: true})
}

/**
 * Sendet die Herausforderung an den ausgewählten Freund.
 */
async function submit() {
  const valid = await formRef.value?.validate()

  if (!valid) {
    await revealFirstInvalidField()
    return
  }

  if (!form.friendIds.length) {
    await revealFirstInvalidField()
    return
  }

  if (
    showTarget.value &&
    form.metric === CHALLENGE_METRIC_DURATION &&
    targetRequired.value &&
    Number(form.targetValue) <= 0
  ) {
    errorMessage.value = t('ChallengesPage.editor.targetRequired')
    return
  }

  const payload = buildPayload()

  if (props.draftOnly) {
    emit('draft', payload)
    open.value = false
    return
  }

  busy.value = true
  errorMessage.value = ''

  try {
    await cloudStore.create(payload)

    Notify.create({
      type: 'positive',
      message: t('ChallengesPage.editor.sent')
    })

    emit('saved')
    open.value = false
  } catch (error) {
    errorMessage.value = error?.message ??
      t('ChallengesPage.friends.unknownError')
  } finally {
    busy.value = false
  }
}

/**
 * Wechselt zum Freunde-Tab, wenn noch keine Freunde existieren.
 */
function goToFriends() {
  emit('go-friends')
  open.value = false
}

// endregion FUNCTIONS
</script>

<style scoped>
.challenge-dialog-card {
  display: flex;
  flex-direction: column;
}

@media (min-width: 600px) {
  .challenge-dialog-card {
    max-height: 90vh;
  }
}

.challenge-form {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-height: 0;
}

.challenge-form__scroll {
  overflow-y: auto;
  min-height: 0;
}

.challenge-form > .q-card__actions {
  flex: 0 0 auto;
}

.challenge-form-fields {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.challenge-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.challenge-field-label {
  font-size: 12px;
  line-height: 1.3;
  opacity: 0.78;
}

.challenge-field-hint {
  font-size: 12px;
  line-height: 1.35;
  opacity: 0.7;
}

.challenge-group-start {
  padding-top: 14px;
  border-top: 1px solid rgba(0, 0, 0, 0.12);
}

.body--dark .challenge-group-start {
  border-top-color: rgba(255, 255, 255, 0.18);
}

.challenge-tiles {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.challenge-tiles--mode {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.challenge-tiles--pair {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.challenge-tile {
  position: relative;
  align-items: stretch;
  justify-content: flex-start;
  min-height: 84px;
  padding: 8px 10px;
  border-radius: 6px;
  text-align: left;
  white-space: normal;
}

.challenge-tile::before {
  content: '';
  position: absolute;
  inset: 0;
  border: 1px solid rgba(0, 0, 0, 0.14);
  border-radius: 6px;
  pointer-events: none;
}

.challenge-tile :deep(.q-btn__content) {
  display: flex;
  justify-content: flex-start;
  width: 100%;
  text-align: left;
}

.challenge-tile--active {
  background: color-mix(in srgb, var(--q-primary) 10%, transparent);
}

.challenge-tile--active::before {
  border-color: var(--q-primary);
  border-width: 2px;
}

.challenge-tile--active .challenge-tile__label,
.challenge-tile--active .q-icon {
  color: var(--q-primary);
}

.challenge-tile__content {
  display: flex;
  flex-direction: column;
  gap: 2px;
  width: 100%;
}

.challenge-tile__label {
  font-size: 13px;
  font-weight: 600;
  line-height: 1.2;
}

.challenge-tile__hint {
  font-size: 11px;
  line-height: 1.3;
  opacity: 0.7;
}

.body--dark .challenge-tile::before {
  border-color: rgba(255, 255, 255, 0.24);
}

.body--dark .challenge-tile--active::before {
  border-color: var(--q-primary);
}

.challenge-actions {
  flex-wrap: wrap;
  justify-content: flex-end;
  column-gap: 8px;
  row-gap: 4px;
  padding: 12px 16px;
}

.challenge-summary {
  flex: 1 1 100%;
  margin-right: auto;
  font-size: 12px;
  line-height: 1.35;
  opacity: 0.75;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

@media (max-width: 599px) {
  .challenge-tiles {
    grid-template-columns: 1fr;
  }

  .challenge-tiles--mode {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .challenge-tiles--pair {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 600px) {
  .challenge-summary {
    flex: 0 1 auto;
  }
}
</style>
