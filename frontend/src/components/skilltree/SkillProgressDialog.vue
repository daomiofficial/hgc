<!--
  Skill-Fortschritt loggen (wiederverwendbar)

  Ein Menü für alle Skill-Buchungen:
  - Reps  → Sätze × Reps (Mastery), Gewicht je Satz
  - Duration → Wissen (XP) oder Workout (Mastery)

  Genutzt vom Skill-Detail-Panel (Trigger-Button) und von Skill-Inhalten
  (Video-Menü → „Fortschritt loggen“, mit vorbelegter Dauer).

  Buchung läuft über `trackSkillProgress`; das Ergebnis wird als `logged`
  nach oben gegeben, damit die Seite lokale Node-Kopien/Animationen
  nachziehen kann.
-->
<template>
  <div class="skill-track-menu__wrapper">
    <q-btn
      v-if="!hideTrigger"
      ref="triggerRef"
      class="skill-detail-panel__training-log skill-track-menu__trigger"
      icon="fitness_center"
      :label="buttonLabel"
      no-caps
      unelevated
      @click="openMenu"
    />

    <q-dialog v-model="openModel">
      <q-card class="skill-track-menu">
        <div class="skill-track-menu__body">
        <div class="skill-track-menu__header">
          <div class="skill-track-menu__title">
            Fortschritt loggen
          </div>

          <div
            v-if="displayTitle"
            class="skill-track-menu__subtitle"
          >
            {{ displayTitle }}
          </div>
        </div>

        <q-separator class="skill-track-menu__separator" />

        <!-- Nur dieser Bereich scrollt; Kopf und Aktionsleiste bleiben fest. -->
        <div class="skill-track-menu__scroll">
          <template v-if="!hasFixedSkill">
            <div class="skill-track-menu__label">
              Skill
            </div>

            <q-select
              v-model="pickedSkillKey"
              :options="filteredSkillOptions"
              emit-value
              map-options
              use-input
              dense
              outlined
              label="Skill wählen"
              class="skill-track-menu__field"
              @filter="filterSkills"
            />

            <q-separator class="skill-track-menu__separator" />
          </template>

          <q-btn-toggle
            v-model="kind"
            :options="kindOptions"
            dense
            no-caps
            unelevated
            toggle-color="primary"
            class="skill-track-menu__modes"
          />

          <q-separator class="skill-track-menu__separator" />

          <!-- REPS: Sätze (Chips wie Playlist), Reps je Satz, Gewicht pro Satz -->
          <template v-if="kind === 'reps'">
            <div class="skill-track-menu__label">
              Sätze
            </div>

            <div class="skill-track-menu__sets">
              <q-btn
                round
                dense
                unelevated
                icon="remove"
                class="skill-track-menu__set-chip skill-track-menu__set-chip--count"
                aria-label="Satz entfernen"
                :disable="sets <= 1"
                @click="removeSet"
              />

              <q-btn
                v-for="index in sets"
                :key="`track-set-${index}`"
                round
                dense
                unelevated
                class="skill-track-menu__set-chip"
                :class="{ 'skill-track-menu__set-chip--active': index - 1 === form.activeSetIndex }"
                :aria-label="`Satz ${index} bearbeiten`"
                @click="selectSet(index - 1)"
              >
                {{ index }}
              </q-btn>

              <q-btn
                round
                dense
                unelevated
                icon="add"
                class="skill-track-menu__set-chip skill-track-menu__set-chip--count"
                aria-label="Satz hinzufügen"
                :disable="sets >= 50"
                @click="addSet"
              />
            </div>

            <div class="skill-track-menu__label">
              Wiederholungen je Satz
            </div>

            <div class="skill-track-menu__chips">
              <q-btn
                v-for="value in REP_CHIPS"
                :key="`rep-chip-${value}`"
                dense
                flat
                no-caps
                class="track-chip"
                :label="value"
                :aria-label="`${value} Reps eintragen`"
                @click="setReps(value)"
              />
            </div>

            <div class="skill-track-menu__stepper">
              <q-btn
                dense
                flat
                no-caps
                label="−5"
                class="toolbar-btn track-stepper-btn"
                aria-label="Fünf Reps weniger"
                :disable="reps <= 0"
                @click="stepReps(-5)"
              />

              <q-btn
                dense
                flat
                round
                icon="remove"
                class="toolbar-btn"
                aria-label="Ein Rep weniger"
                :disable="reps <= 0"
                @click="stepReps(-1)"
              />

              <q-input
                v-model="form.reps"
                type="number"
                placeholder="0"
                dense
                borderless
                hide-bottom-space
                input-class="text-center"
                class="skill-track-menu__stepper-input"
                :min="1"
                :max="999"
              />

              <q-btn
                dense
                flat
                round
                icon="add"
                class="toolbar-btn"
                aria-label="Ein Rep mehr"
                @click="stepReps(1)"
              />

              <q-btn
                dense
                flat
                no-caps
                label="+5"
                class="toolbar-btn track-stepper-btn"
                aria-label="Fünf Reps mehr"
                @click="stepReps(5)"
              />
            </div>

            <div class="skill-track-menu__row">
              <q-input
                v-model="form.setWeights[form.activeSetIndex]"
                :label="`Gewicht · Satz ${form.activeSetIndex + 1}`"
                :placeholder="inheritedWeight != null
                  ? String(inheritedWeight)
                  : ''"
                type="number"
                suffix="kg"
                dense
                outlined
                :min="0"
                :max="2000"
                step="0.5"
                class="skill-track-menu__field"
              />

              <q-input
                v-model="form.secondsPerRep"
                label="Sek. / Rep"
                type="number"
                dense
                outlined
                :min="1"
                :max="60"
                :disable="Boolean(todayEntry)"
                class="skill-track-menu__field"
              />
            </div>

            <q-select
              v-model="form.category"
              :options="videoCategories"
              label="Kategorie"
              dense
              outlined
              :disable="Boolean(todayEntry)"
              class="skill-track-menu__field"
            />

            <div
              v-if="todayEntry"
              class="skill-track-menu__hint"
            >
              Kategorie und Rep-Länge gelten für den heutigen Eintrag.
            </div>

            <div
              v-if="inheritedWeight != null"
              class="skill-track-menu__hint"
            >
              Leer übernimmt {{ formatWeight(inheritedWeight) }} kg vom
              vorherigen Satz. Eigene Werte gelten für diesen und alle
              folgenden Sätze.
            </div>

            <div
              v-if="sets > 1"
              class="skill-track-menu__hint"
            >
              Die Reps gelten für alle Sätze.
            </div>

            <div
              class="skill-track-menu__summary skill-track-menu__summary--reward-first"
              :class="{'skill-track-menu__summary--invalid': !valid}"
            >
              <span
                v-if="valid"
                class="skill-track-menu__reward skill-track-menu__reward--mastery"
              >
                +{{ totalReps * rates.pointsPerRep }} Mastery
              </span>

              <span
                v-if="valid"
                class="skill-track-menu__summary-detail"
              >
                {{ sets }} × {{ reps }} = {{ totalReps }} Reps ·
                {{ formatDuration(totalSeconds) }}
                <template v-if="weight != null">
                  · Ø {{ formatWeight(weight) }} kg
                </template>
              </span>

              <span v-else>
                {{
                  effectiveSkillRef
                    ? 'Reps (1–999), s/Rep (1–60) und Kategorie erforderlich.'
                    : 'Bitte einen Skill wählen.'
                }}
              </span>

              <q-icon
                :name="valid
                  ? 'mdi-check-circle-outline'
                  : 'mdi-alert-circle-outline'"
                size="15px"
                class="skill-track-menu__summary-icon"
              />
            </div>
          </template>

          <!-- DURATION: Wissen/Workout als Segment, Buchung auf XP bzw. Mastery -->
          <template v-else>
            <div class="skill-track-menu__label">
              Bereich
            </div>

            <q-btn-toggle
              v-model="domain"
              :options="domainOptions"
              dense
              no-caps
              unelevated
              toggle-color="primary"
              class="skill-track-menu__domains"
            />

            <div class="skill-track-menu__label q-mt-sm">
              Minuten
            </div>

            <div class="skill-track-menu__chips">
              <q-btn
                v-for="value in MINUTE_CHIPS"
                :key="`minute-chip-${value}`"
                dense
                flat
                no-caps
                class="track-chip"
                :label="`${value} min`"
                :aria-label="`${value} Minuten eintragen`"
                @click="setMinutes(value)"
              />
            </div>

            <div class="skill-track-menu__stepper">
              <q-btn
                dense
                flat
                no-caps
                label="−5"
                class="toolbar-btn track-stepper-btn"
                aria-label="Fünf Minuten weniger"
                :disable="minutes <= 1"
                @click="stepMinutes(-5)"
              />

              <q-btn
                dense
                flat
                round
                icon="remove"
                class="toolbar-btn"
                aria-label="Eine Minute weniger"
                :disable="minutes <= 1"
                @click="stepMinutes(-1)"
              />

              <q-input
                v-model="form.minutes"
                type="number"
                placeholder="0"
                dense
                borderless
                hide-bottom-space
                input-class="text-center"
                class="skill-track-menu__stepper-input"
                :min="1"
                :max="600"
              />

              <q-btn
                dense
                flat
                round
                icon="add"
                class="toolbar-btn"
                aria-label="Eine Minute mehr"
                @click="stepMinutes(1)"
              />

              <q-btn
                dense
                flat
                no-caps
                label="+5"
                class="toolbar-btn track-stepper-btn"
                aria-label="Fünf Minuten mehr"
                @click="stepMinutes(5)"
              />
            </div>

            <div
              v-if="minutesEstimated && minutes === VIDEO_MINUTES_FALLBACK"
              class="skill-track-menu__hint"
            >
              {{ minutes }} min ist ein Standardwert – die Videolänge ist
              noch nicht geladen. Bitte anpassen oder das Video einmal
              abspielen.
            </div>

            <q-select
              v-if="domain === 'workout'"
              v-model="form.category"
              :options="videoCategories"
              label="Kategorie"
              dense
              outlined
              :disable="Boolean(todayEntry)"
              class="skill-track-menu__field"
            />

            <div
              class="skill-track-menu__summary skill-track-menu__summary--reward-first"
              :class="{'skill-track-menu__summary--invalid': !valid}"
            >
              <span
                v-if="valid"
                class="skill-track-menu__reward"
                :class="domain === 'workout'
                  ? 'skill-track-menu__reward--mastery'
                  : 'skill-track-menu__reward--xp'"
              >
                +{{ minutes * rates.pointsPerMinute }}
                {{ domain === 'workout' ? 'Mastery' : 'XP' }}
              </span>

              <span
                v-if="valid"
                class="skill-track-menu__summary-detail"
              >
                {{ minutes }} min
              </span>

              <span v-else>
                {{
                  effectiveSkillRef
                    ? 'Minuten erforderlich (1–600).'
                    : 'Bitte einen Skill wählen.'
                }}
              </span>

              <q-icon
                :name="valid
                  ? 'mdi-check-circle-outline'
                  : 'mdi-alert-circle-outline'"
                size="15px"
                class="skill-track-menu__summary-icon"
              />
            </div>
          </template>

          <div
            v-if="displayState === 'locked'"
            class="skill-track-menu__hint"
          >
            Gesperrter Skill: zählt nur in der Statistik, keine
            XP oder Mastery.
          </div>
        </div>

        <q-separator class="skill-track-menu__separator" />

        <div class="skill-track-menu__actions">
          <q-btn
            class="toolbar-btn"
            flat
            no-caps
            label="Abbrechen"
            @click="cancel"
          />

          <q-btn
            unelevated
            no-caps
            color="primary"
            label="Loggen"
            class="skill-track-menu__submit"
            :class="{'skill-track-menu__submit--inactive': !valid}"
            :disable="!valid"
            @click="submit($event)"
          />
        </div>
      </div>
      </q-card>
    </q-dialog>

    <!-- CONFIRM: Schließen mit eingetragenen Werten -->
    <q-dialog v-model="discardConfirmOpen" persistent>
      <q-card style="width: 400px; max-width: 92vw;">
        <q-card-section class="text-h6">
          Fortschritt verwerfen?
        </q-card-section>

        <q-card-section>
          Du hast bereits Werte eingetragen. Beim Schließen gehen sie
          verloren.
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            flat
            no-caps
            class="toolbar-btn"
            label="Weiter bearbeiten"
            v-close-popup
          />

          <q-btn
            flat
            no-caps
            color="negative"
            class="toolbar-btn"
            label="Verwerfen"
            @click="confirmDiscard"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </div>
</template>

<script setup>
import {computed, nextTick, onMounted, ref} from 'vue'
import {Notify} from 'quasar'

import {videoCategories} from '@/data/workout/videoCategories'
import {useStoreWorkoutStatistics} from '@/stores/workout/storeWorkoutStatistics'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {trackSkillProgress} from '@/services/tracking/trackSkillProgress'
import {useSkillTrackingFeedback} from '@/composables/useSkillTrackingFeedback'
import {getLocalDateKey} from '@/utils/dateUtils'
import {
  DEFAULT_POINTS_PER_MINUTE,
  DEFAULT_POINTS_PER_REP,
  VIDEO_MINUTES_FALLBACK,
  normalizeTrackingPoints
} from '@/utils/skilltree/trackingRewards'

const props = defineProps({
  // {treeId, nodeId} des Skills – null bei Nicht-Skill-Nodes.
  skillRef: {
    type: Object,
    default: null
  },
  skillTitle: {
    type: String,
    default: ''
  },
  // State des Skills ('locked' | 'available' | 'active' | 'mastered').
  skillState: {
    type: String,
    default: null
  },
  // Anzeige-Modi für Stufen-Animationen (Skill-Panel); leer = nur Zahlen.
  displays: {
    type: Object,
    default: () => ({})
  },
  // Nur Dialog, kein sichtbarer Trigger (Video Library / Builder).
  hideTrigger: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['logged'])

const statisticsStore = useStoreWorkoutStatistics()
const settingsStore = useSkillTreeSettingsStore()
const skillStore = useSkillTreeStore()
const {pointFromEvent, announce} = useSkillTrackingFeedback()

const REP_CHIPS = [5, 10, 15, 20]
const MINUTE_CHIPS = [5, 10, 15, 30]

const open = ref(false)
const triggerRef = ref(null)

// Schließen per Esc/Backdrop mit Eingaben erst nachfragen.
const discardConfirmOpen = ref(false)
const initialSnapshot = ref('')

const openModel = computed({
  get: () => open.value,
  set: value => {
    if (value) {
      open.value = true
      return
    }

    if (isDirty.value) {
      discardConfirmOpen.value = true
      return
    }

    open.value = false
  }
})

// Duration kam aus einem Video ohne bekannte Länge (5-min-Fallback).
const minutesEstimated = ref(false)

// Ohne festen Skill (Video Library / Builder) muss der Nutzer einen wählen.
const pickedSkillKey = ref('')
const skillFilter = ref('')

const hasFixedSkill = computed(() =>
  Boolean(props.skillRef?.treeId && props.skillRef?.nodeId)
)

const skillOptions = computed(() => {
  const trees = skillStore.savedTrees?.trees ?? {}
  const options = []

  for (const [treeId, tree] of Object.entries(trees)) {
    const treeTitle = settingsStore.skillTreeTitles?.[treeId] || treeId

    for (const node of tree?.nodes ?? []) {
      if (!node?.id) {
        continue
      }

      if (['header', 'externalLink', 'subtreeCard', 'subtreeFrame'].includes(node.type)) {
        continue
      }

      const data = node.data ?? node

      if (data?.embeddedTreeId) {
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

const filteredSkillOptions = computed(() => {
  const query = skillFilter.value.trim().toLowerCase()

  if (!query) {
    return skillOptions.value
  }

  return skillOptions.value.filter(option =>
    option.label.toLowerCase().includes(query)
  )
})

/** Gewählter Skill: fester Prop-Ref gewinnt, sonst die Auswahl. */
const effectiveSkillRef = computed(() => {
  if (hasFixedSkill.value) {
    return {
      treeId: props.skillRef.treeId,
      nodeId: props.skillRef.nodeId
    }
  }

  const option = skillOptions.value.find(
    entry => entry.value === pickedSkillKey.value
  )

  return option
    ? {treeId: option.treeId, nodeId: option.nodeId}
    : null
})

const selectedSkillNode = computed(() =>
  effectiveSkillRef.value
    ? skillStore.getSkillNode(effectiveSkillRef.value)
    : null
)

const displayTitle = computed(() =>
  props.skillTitle ||
  selectedSkillNode.value?.data?.title ||
  selectedSkillNode.value?.title ||
  ''
)

const displayState = computed(() =>
  props.skillState ??
  selectedSkillNode.value?.data?.state ??
  null
)

function filterSkills(value) {
  skillFilter.value = value ?? ''
}

onMounted(() => {
  // Skill-Liste steht bereit, wenn die Seite den Store noch nicht geladen hat.
  skillStore.ensureLoaded?.()
})

const kind = ref('reps')
const kindOptions = [
  {label: 'Reps', value: 'reps'},
  {label: 'Duration', value: 'duration'}
]

const domain = ref('workout')
const domainOptions = [
  {label: 'Wissen', value: 'knowledge'},
  {label: 'Workout', value: 'workout'}
]

const form = ref({
  title: '',
  reps: '',
  minutes: 5,
  // Ein Eintrag pro Satz; die Reps gelten für alle Sätze.
  setWeights: ['', '', ''],
  activeSetIndex: 0,
  secondsPerRep: 5,
  category: ''
})

/** Vergleichsstand für „wurde etwas eingetragen?“. */
function snapshot() {
  const values = {...form.value}

  delete values.activeSetIndex

  return JSON.stringify({
    skill: pickedSkillKey.value,
    form: values
  })
}

const isDirty = computed(() => snapshot() !== initialSnapshot.value)

// Zentrale Raten: Vorschau und Buchung nutzen dieselben Werte.
const rates = computed(() => ({
  pointsPerMinute: normalizeTrackingPoints(
    settingsStore.trackingPointsPerMinute,
    DEFAULT_POINTS_PER_MINUTE
  ),
  pointsPerRep: normalizeTrackingPoints(
    settingsStore.trackingPointsPerRep,
    DEFAULT_POINTS_PER_REP
  )
}))

/** Heutiger Statistik-Eintrag des Skills (ein Eintrag pro Tag/Skill). */
const todayEntry = computed(() => {
  const ref = effectiveSkillRef.value

  if (!ref?.nodeId) {
    return null
  }

  const entries = statisticsStore.statistics[getLocalDateKey()] ?? []

  return entries.find(entry =>
    entry.type === 'skill' &&
    entry.skillRef?.treeId === ref.treeId &&
    entry.skillRef?.nodeId === ref.nodeId
  ) ?? null
})

const buttonLabel = computed(() =>
  todayEntry.value
    ? 'Weiteren Fortschritt loggen'
    : 'Fortschritt loggen'
)

const reps = computed(() => Number(form.value.reps))
const sets = computed(() => form.value.setWeights.length)
const totalReps = computed(
  () => sets.value * (Number(reps.value) || 0)
)
const minutes = computed(
  () => Math.floor(Number(form.value.minutes) || 0)
)

/** Gewicht je Satz: leeres Feld = ohne Zusatzgewicht. */
const setWeights = computed(() =>
  form.value.setWeights.map(raw => {
    const text = String(raw ?? '').trim()

    return text === '' ? null : Number(text)
  })
)

const weightsValid = computed(() =>
  setWeights.value.every(value =>
    value == null ||
    (Number.isFinite(value) && value >= 0 && value <= 2000)
  )
)

/**
 * Effektives Gewicht je Satz: leere Sätze übernehmen das Gewicht des
 * vorherigen Satzes (Kette ab Satz 1). Eigene Werte brechen die Kette
 * für die folgenden Sätze.
 */
const effectiveSetWeights = computed(() => {
  const result = []
  let previous = null

  setWeights.value.forEach((value, index) => {
    const own = value != null &&
      Number.isFinite(value) &&
      value >= 0 &&
      value <= 2000
      ? value
      : null
    const effective = own ?? (index > 0 ? previous : null)

    result.push(effective)
    previous = effective
  })

  return result
})

/** Ein Gewicht für den Statistik-Eintrag: Mittel der effektiven Sätze. */
const weight = computed(() => {
  const values = effectiveSetWeights.value.filter(
    value => value != null && Number.isFinite(value) && value >= 0
  )

  if (!values.length) {
    return null
  }

  const sum = values.reduce((total, value) => total + value, 0)

  return Math.round((sum / values.length) * 100) / 100
})

/** Hinweis am Gewichtsfeld: leerer Satz übernimmt den vorherigen Satz. */
const inheritedWeight = computed(() => {
  const index = form.value.activeSetIndex

  if (index <= 0) {
    return null
  }

  return effectiveSetWeights.value[index - 1] ?? null
})

const totalSeconds = computed(
  () => totalReps.value * (Number(form.value.secondsPerRep) || 0)
)

const valid = computed(() => {
  if (!effectiveSkillRef.value) {
    return false
  }

  if (kind.value === 'duration') {
    const categoryValid = domain.value !== 'workout' ||
      Boolean(form.value.category)

    return minutes.value >= 1 && minutes.value <= 600 && categoryValid
  }

  const secondsPerRep = Number(form.value.secondsPerRep)

  return (
    Number.isInteger(reps.value) && reps.value >= 1 && reps.value <= 999 &&
    sets.value >= 1 && sets.value <= 50 &&
    Number.isInteger(secondsPerRep) &&
    secondsPerRep >= 1 && secondsPerRep <= 60 &&
    weightsValid.value &&
    Boolean(form.value.category)
  )
})

function setReps(value) {
  form.value.reps = Math.max(1, Math.min(999, Math.round(Number(value) || 1)))
}

function stepReps(delta) {
  const current = Number(form.value.reps) || 0

  setReps(current + delta)
}

function setMinutes(value) {
  form.value.minutes = Math.max(
    1,
    Math.min(600, Math.round(Number(value) || 1))
  )
}

function stepMinutes(delta) {
  const current = Number(form.value.minutes) || 0

  setMinutes(current + delta)
}

function selectSet(index) {
  form.value.activeSetIndex = index
}

function addSet() {
  const weights = form.value.setWeights

  if (weights.length >= 50) {
    return
  }

  // Leerer Satz übernimmt das Gewicht des vorherigen Satzes.
  weights.push('')
  form.value.activeSetIndex = weights.length - 1
}

function removeSet() {
  const weights = form.value.setWeights

  if (weights.length <= 1) {
    return
  }

  weights.pop()

  if (form.value.activeSetIndex >= weights.length) {
    form.value.activeSetIndex = weights.length - 1
  }
}

function formatDuration(seconds) {
  const total = Math.max(0, Math.round(Number(seconds) || 0))
  const mins = Math.floor(total / 60)
  const rest = total % 60

  return `${mins}:${String(rest).padStart(2, '0')}`
}

function formatWeight(value) {
  const number = Number(value)

  if (!Number.isFinite(number)) {
    return ''
  }

  return number.toLocaleString('de-DE', {
    maximumFractionDigits: 2
  })
}

/**
 * Füllt das Formular vor. Ohne `preset` aus dem heutigen Eintrag
 * abgeleitet (Workout-Minuten → Workout, nur Wissen → Wissen, sonst Reps).
 *
 * @param {{kind?: string, domain?: string, minutes?: number, category?: string, estimatedMinutes?: boolean}} [preset]
 */
function prepareMenu(preset = {}) {
  minutesEstimated.value = preset.estimatedMinutes === true

  // Ohne festen Skill: gemerkte Auswahl nur behalten, wenn sie noch existiert.
  if (
    !hasFixedSkill.value &&
    !skillOptions.value.some(option => option.value === pickedSkillKey.value)
  ) {
    pickedSkillKey.value = ''
  }

  const entry = todayEntry.value
  const defaultWeight = entry?.weight != null
    ? Math.round(Number(entry.weight) * 100) / 100
    : ''

  form.value = {
    title: entry?.name ?? displayTitle.value ?? '',
    reps: '',
    minutes: 5,
    setWeights: [defaultWeight, '', ''],
    activeSetIndex: 0,
    secondsPerRep: Math.max(1, Number(entry?.duration) || 5),
    category:
      entry?.category ??
      settingsStore.lastTrainingCategory ??
      videoCategories[0]
  }

  const workoutMinutes = Math.max(
    0,
    Math.floor(Number(entry?.workoutMinutes) || 0)
  )
  const knowledgeMinutes = Math.max(
    0,
    Math.floor(Number(entry?.minutes) || 0)
  )
  const entryReps = Math.max(0, Math.floor(Number(entry?.count) || 0))

  if (preset.kind) {
    kind.value = preset.kind === 'duration' ? 'duration' : 'reps'
  } else if (workoutMinutes > 0) {
    kind.value = 'duration'
    domain.value = 'workout'
  } else if (knowledgeMinutes > 0 && entryReps === 0) {
    kind.value = 'duration'
    domain.value = 'knowledge'
  } else {
    kind.value = 'reps'
  }

  if (preset.domain) {
    domain.value = preset.domain === 'knowledge' ? 'knowledge' : 'workout'
  }

  if (preset.minutes != null) {
    form.value.minutes = Math.max(
      1,
      Math.min(600, Math.floor(Number(preset.minutes) || 5))
    )
  }

  if (preset.category) {
    form.value.category = preset.category
  }

  initialSnapshot.value = snapshot()
}

/**
 * Trigger-Klick: Formular vorbereiten und Dialog öffnen.
 */
function openMenu() {
  prepareMenu()
  open.value = true
}

/**
 * Öffnet den Dialog mit einer Vorbelegung (z. B. Video-Dauer aus dem
 * Skill-Inhalt). Der Nutzer bestätigt weiterhin selbst mit „Loggen“.
 *
 * @param {{kind?: string, domain?: string, minutes?: number, category?: string, estimatedMinutes?: boolean}} preset
 */
async function openWithPreset(preset = {}) {
  prepareMenu(preset)

  // Trigger ggf. in den sichtbaren Bereich holen (Video-Menü sitzt weiter
  // unten im Panel), damit das Menü nicht außerhalb des Viewports öffnet.
  triggerRef.value?.$el?.scrollIntoView({block: 'nearest'})
  await nextTick()

  open.value = true
}

defineExpose({openWithPreset})

/** Abbrechen-Button: bewusst ohne Rückfrage. */
function cancel() {
  open.value = false
}

function confirmDiscard() {
  discardConfirmOpen.value = false
  open.value = false
}

function submit(event) {
  const skillRef = effectiveSkillRef.value

  if (!valid.value || !skillRef?.nodeId) {
    return
  }

  const category = form.value.category
  const title = form.value.title.trim() || displayTitle.value
  const point = pointFromEvent(event)
  let result

  if (kind.value === 'duration') {
    const axis = domain.value === 'workout' ? 'workout' : 'knowledge'

    result = trackSkillProgress({
      kind: 'minutes',
      name: title,
      // Wissen hat keine Workout-Kategorie.
      category: axis === 'workout' ? category : null,
      minutes: minutes.value,
      axis,
      skillRef
    })

    if (axis === 'workout') {
      settingsStore.lastTrainingCategory = category
    }

    const gained = axis === 'workout'
      ? result.rewards.mastery
      : result.rewards.xp
    const reward = gained > 0
      ? ` · +${gained} ${axis === 'workout' ? 'Mastery' : 'XP'}`
      : ''
    const label = axis === 'workout' ? 'Workout' : 'Wissen'

    Notify.create({
      type: 'positive',
      message: `${title}: ${minutes.value} min getrackt (${label}${reward}).`
    })
  } else {
    result = trackSkillProgress({
      kind: 'reps',
      name: title,
      category,
      reps: totalReps.value,
      weight: weight.value,
      secondsPerRep: Number(form.value.secondsPerRep),
      skillRef
    })

    settingsStore.lastTrainingCategory = category

    const weightLabel = weight.value != null
      ? ` @ Ø ${formatWeight(weight.value)} kg`
      : ''

    Notify.create({
      type: 'positive',
      message:
        `${title}: ${totalReps.value} Reps` +
        `${sets.value > 1 ? ` (${sets.value} Sätze)` : ''}` +
        `${weightLabel} getrackt ` +
        `(${formatDuration(totalSeconds.value)}).`
    })
  }

  open.value = false

  emit('logged', {result, point, skillRef})

  // Belohnungen/Stufen zentral hier: gilt für Skill-Panel, Library und
  // Builder gleichermaßen.
  announce({result, point, displays: props.displays})

  if (displayState.value === 'locked') {
    Notify.create({
      type: 'info',
      message:
        'Gesperrter Skill: Der Eintrag zählt nur in der Statistik, ' +
        'es gibt noch keine XP oder Mastery.',
      timeout: 2600
    })
  }
}
</script>

<style scoped lang="scss">
.skill-track-menu__wrapper {
  width: 100%;
}

// Trigger am Panel-Ende: Geometrie wie der Beschreibungs-Block (10 px
// Radius, 1 px Rand), Rand/Glow in der Rarity-Farbe des Detail-Panels.
.skill-track-menu__trigger {
  width: 100%;

  box-sizing: border-box;

  border: 1px solid var(--skill-detail-rarity-color, #7c3aed);
  border-radius: 10px;

  box-shadow: var(--skill-detail-glow, 0 0 10px rgba(124, 58, 237, 0.3));
}

// Dialog-Karte: eigene Breite/Höhe, nur der Inhalt scrollt.
.skill-track-menu {
  display: flex;
  flex-direction: column;

  width: 360px;
  max-width: 92vw;
  max-height: 90vh;

  overflow: hidden;
  border-radius: 12px;
}

.skill-track-menu__body {
  width: 100%;
  flex: 1 1 auto;
  min-height: 0;

  display: flex;
  flex-direction: column;
}

.skill-track-menu__header {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex-shrink: 0;

  padding: 16px 16px 0;
}

.skill-track-menu__title {
  font-size: 15px;
  font-weight: 600;
  line-height: 1.25;
}

.skill-track-menu__subtitle {
  font-size: 12px;
  line-height: 1.3;
  opacity: 0.6;

  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

// Reps | Duration
.skill-track-menu__modes {
  width: 100%;
  border-radius: 9px;
  overflow: hidden;

  :deep(.q-btn) {
    flex: 1;
    min-height: 34px;
    padding: 0 8px;

    font-size: 12px;
    font-weight: 600;
  }
}

// Trennlinie über die volle Menübreite (Body hat 16px Innenabstand).
.skill-track-menu__separator {
  width: 100%;
  margin: 12px 0;
  flex-shrink: 0;

  opacity: 0.55;
}

// Einziger scrollbarer Bereich: alles zwischen Kopf- und Aktions-Trennlinie.
.skill-track-menu__scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;

  padding: 0 16px;

  // Trennlinien im Scrollbereich bis an den Rand ziehen.
  .skill-track-menu__separator {
    width: calc(100% + 32px);
    margin-left: -16px;
  }
}

.skill-track-menu__label {
  margin-bottom: 6px;

  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  opacity: 0.55;
}

// Chips sind reine Schnelleingabe: klein, kompakt, ohne Buchung.
.skill-track-menu__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 10px;
}

.track-chip {
  min-width: 38px;
  height: 26px;
  padding: 0 10px;

  border: 1px solid rgba(127, 127, 127, 0.3);
  border-radius: 999px;
  background: rgba(127, 127, 127, 0.07);

  font-size: 11.5px;
  font-weight: 600;

  &:hover {
    border-color: currentColor;
    background: rgba(127, 127, 127, 0.14);
  }
}

// Sätze: Chips wie in der Builder-Playlist. Klick wählt den Satz aus,
// dessen Gewicht in den Feldern darunter bearbeitet wird.
.skill-track-menu__sets {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-bottom: 12px;
}

.skill-track-menu__set-chip {
  width: 26px;
  min-width: 26px;
  height: 26px;
  min-height: 26px;
  padding: 0;

  border: 1px solid rgba(127, 127, 127, 0.3);
  background: rgba(127, 127, 127, 0.07);

  font-size: 11.5px;
  font-weight: 600;

  &--active {
    border-color: var(--q-primary);
    background: color-mix(in srgb, var(--q-primary) 18%, transparent);
    color: var(--q-primary);
  }

  &--count {
    border-color: transparent;
    background: transparent;
    opacity: 0.5;

    &:hover {
      opacity: 1;
    }
  }
}

// Bereichs-Umschalter (Wissen / Workout) innerhalb von Duration.
.skill-track-menu__domains {
  display: flex;
  width: 100%;
  margin-bottom: 10px;

  :deep(.q-btn) {
    flex: 1 1 0;
  }
}

// Ein zusammenhängendes Stepper-Feld statt einzelner Rahmen.
.skill-track-menu__stepper {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-bottom: 12px;
  padding: 3px;

  border: 1px solid rgba(127, 127, 127, 0.28);
  border-radius: 10px;
  background: rgba(127, 127, 127, 0.06);
}

.skill-track-menu__stepper-input {
  flex: 0 1 96px;
  min-width: 0;

  :deep(.q-field__control) {
    height: 28px;
    min-height: 28px;
    padding: 0;
  }

  :deep(.q-field__native) {
    padding: 0;

    font-size: 15px;
    font-weight: 600;
  }

  :deep(input::placeholder) {
    opacity: 0.35;
  }
}

.track-stepper-btn {
  min-width: 34px;
  height: 28px;
  padding: 0 4px;

  font-size: 11px;
  font-weight: 600;
}

// Gewicht + Sekunden nebeneinander.
.skill-track-menu__row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-bottom: 12px;
}

.skill-track-menu__field {
  margin-bottom: 12px;
}

.skill-track-menu__row .skill-track-menu__field {
  margin-bottom: 0;
}

.skill-track-menu__hint {
  margin-bottom: 10px;

  font-size: 11px;
  line-height: 1.35;
  opacity: 0.6;
}

// Ergebnis-Panel: zeigt Buchung oder was noch fehlt.
.skill-track-menu__summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;

  padding: 8px 10px;
  margin-bottom: 4px;

  border-radius: 8px;
  background: rgba(127, 127, 127, 0.1);

  font-size: 12px;
  font-weight: 600;
  line-height: 1.35;

  &--invalid {
    color: #f59e0b;
    background: rgba(245, 158, 11, 0.1);
    font-weight: 500;
  }

  body.body--light &--invalid {
    color: #b45309;
  }
}

.skill-track-menu__summary-detail {
  flex: 1 1 auto;
  min-width: 0;
}

// Summary-Zeilen: Punkte-Chip links, Rechnung rechts.
.skill-track-menu__summary--reward-first {
  .skill-track-menu__reward {
    margin-left: 0;
  }

  .skill-track-menu__summary-detail {
    text-align: right;
  }
}

// Gebuchte Punkte als farbiger Chip (Mastery = Gold, XP = Blau).
.skill-track-menu__reward {
  flex-shrink: 0;
  margin-left: auto;
  padding: 1px 8px;

  border: 1px solid currentColor;
  border-radius: 999px;

  font-size: 11.5px;
  font-weight: 700;

  &--mastery {
    color: rgba(245, 158, 11, 0.95);
  }

  &--xp {
    color: rgba(96, 165, 250, 0.95);
  }
}

.skill-track-menu__summary-icon {
  flex-shrink: 0;
  margin-top: 1px;
  margin-left: auto;
}

.skill-track-menu__actions {
  display: flex;
  align-items: center;
  gap: 8px;

  padding: 0 16px 16px;
  flex-shrink: 0;
}

.skill-track-menu__submit {
  flex: 1;

  &--inactive {
    opacity: 0.45;
  }
}
</style>
