<template>
  <q-btn
    class="toolbar-btn"
    flat
    round
    dense
    :color="color || undefined"
    :icon="icon"
    :aria-label="ariaLabel"
  >
    <q-tooltip>{{ tooltip }}</q-tooltip>

    <q-menu
      v-model="menuOpen"
      :anchor="anchor"
      :self="self"
      class="tracking-points-menu"
      @before-show="loadDraft"
    >
      <div
        class="q-pa-sm"
        style="width: 300px; max-width: 88vw"
      >
        <div class="tracking-points-grid">
          <q-input
            v-model="draft.pointsPerMinuteLow"
            type="number"
            dense
            outlined
            hide-bottom-space
            min="0"
            max="999"
            step="1"
            label="XP L"
            @blur="normalizeField('pointsPerMinuteLow')"
          />
          <q-input
            v-model="draft.pointsPerMinute"
            type="number"
            dense
            outlined
            hide-bottom-space
            min="0"
            max="999"
            step="1"
            label="XP M"
            @blur="normalizeField('pointsPerMinute')"
          />
          <q-input
            v-model="draft.pointsPerMinuteHigh"
            type="number"
            dense
            outlined
            hide-bottom-space
            min="0"
            max="999"
            step="1"
            label="XP H"
            @blur="normalizeField('pointsPerMinuteHigh')"
          />
          <q-input
            v-model="draft.masteryPerMinuteLow"
            type="number"
            dense
            outlined
            hide-bottom-space
            min="0"
            max="999"
            step="1"
            label="MP L"
            @blur="normalizeField('masteryPerMinuteLow')"
          />
          <q-input
            v-model="draft.masteryPerMinute"
            type="number"
            dense
            outlined
            hide-bottom-space
            min="0"
            max="999"
            step="1"
            label="MP M"
            @blur="normalizeField('masteryPerMinute')"
          />
          <q-input
            v-model="draft.masteryPerMinuteHigh"
            type="number"
            dense
            outlined
            hide-bottom-space
            min="0"
            max="999"
            step="1"
            label="MP H"
            @blur="normalizeField('masteryPerMinuteHigh')"
          />
          <q-input
            v-model="draft.pointsPerRep"
            type="number"
            dense
            outlined
            hide-bottom-space
            min="0"
            max="999"
            step="1"
            label="Pro Rep"
            class="tracking-points-grid__wide"
            @blur="normalizeField('pointsPerRep')"
          />
        </div>

        <div class="tracking-points-switches">
          <q-checkbox
            v-model="draft.animateIndividually"
            dense
            label="Einzeln animieren"
          />
          <q-checkbox
            v-model="draft.trackCharacterPoints"
            dense
            label="Charakterpunkte"
          />
          <q-checkbox
            v-model="showStatusBars"
            dense
            label="Status bars anzeigen"
          />
        </div>

        <div class="row items-center q-mt-xs">
          <q-btn
            flat
            dense
            no-caps
            color="primary"
            label="Standard"
            @click="resetDraft"
          />

          <q-space/>

          <q-btn
            flat
            dense
            no-caps
            label="Abbrechen"
            @click="menuOpen = false"
          />

          <q-btn
            unelevated
            dense
            no-caps
            color="primary"
            label="Speichern"
            :loading="saving"
            @click="save"
          />
        </div>
      </div>
    </q-menu>
  </q-btn>
</template>

<script setup>
import {computed, ref} from 'vue'
import {storeToRefs} from 'pinia'
import {Notify} from 'quasar'

import {useStoreUiSurfaces} from '@/stores/storeUiSurfaces'
import {useStoreConfig} from '@/stores/storeConfig'
import {
  DEFAULT_MASTERY_PER_MINUTE,
  DEFAULT_MASTERY_PER_MINUTE_HIGH,
  DEFAULT_MASTERY_PER_MINUTE_LOW,
  DEFAULT_POINTS_PER_MINUTE,
  DEFAULT_POINTS_PER_MINUTE_HIGH,
  DEFAULT_POINTS_PER_MINUTE_LOW,
  DEFAULT_POINTS_PER_REP,
  getTrackCharacterPoints,
  getTrackingDisplay,
  getTrackingRates,
  normalizeTrackingPoints,
  setTrackCharacterPoints,
  setTrackingDisplay,
  setTrackingRates
} from '@/services/skilltree/trackingRewardSettings'

defineProps({
  icon: {type: String, default: 'mdi-star-four-points'},
  color: {type: String, default: ''},
  ariaLabel: {type: String, default: 'Tracking-Punkte einstellen'},
  tooltip: {type: String, default: 'Tracking-Punkte'},
  anchor: {type: String, default: 'bottom right'},
  self: {type: String, default: 'top right'}
})

// Menü-Zustand liegt im gemeinsamen Store, damit eine Questline-Antwort
// (open-ui → profile-tracking) das Menü direkt aufklappen kann.
const {profileTrackingOpen: menuOpen} = storeToRefs(useStoreUiSurfaces())

const configStore = useStoreConfig()

// Anzeige-Option (gerätespezifisch, hgc-config) – wirkt sofort.
const showStatusBars = computed({
  get: () => configStore.settings.showStorylineStatusBars === true,
  set: value => {
    configStore.settings.showStorylineStatusBars = value === true
    void configStore.saveStore?.()
  }
})

const saving = ref(false)

const draft = ref({
  pointsPerMinute: DEFAULT_POINTS_PER_MINUTE,
  pointsPerMinuteLow: DEFAULT_POINTS_PER_MINUTE_LOW,
  pointsPerMinuteHigh: DEFAULT_POINTS_PER_MINUTE_HIGH,
  masteryPerMinute: DEFAULT_MASTERY_PER_MINUTE,
  masteryPerMinuteLow: DEFAULT_MASTERY_PER_MINUTE_LOW,
  masteryPerMinuteHigh: DEFAULT_MASTERY_PER_MINUTE_HIGH,
  pointsPerRep: DEFAULT_POINTS_PER_REP,
  animateIndividually: false,
  trackCharacterPoints: true
})

/**
 * Lädt die zentralen Tracking-Raten in den Entwurf. Wird bei jedem
 * Öffnen aufgerufen, damit der Stand frisch ist.
 */
function loadDraft() {
  draft.value = {
    ...getTrackingRates(),
    ...getTrackingDisplay(),
    trackCharacterPoints: getTrackCharacterPoints()
  }
}

/** Setzt den Entwurf auf die Standardwerte zurück (nicht gespeichert). */
function resetDraft() {
  draft.value = {
    pointsPerMinute: DEFAULT_POINTS_PER_MINUTE,
    pointsPerMinuteLow: DEFAULT_POINTS_PER_MINUTE_LOW,
    pointsPerMinuteHigh: DEFAULT_POINTS_PER_MINUTE_HIGH,
    masteryPerMinute: DEFAULT_MASTERY_PER_MINUTE,
    masteryPerMinuteLow: DEFAULT_MASTERY_PER_MINUTE_LOW,
    masteryPerMinuteHigh: DEFAULT_MASTERY_PER_MINUTE_HIGH,
    pointsPerRep: DEFAULT_POINTS_PER_REP,
    animateIndividually: false,
    trackCharacterPoints: true
  }
}

/**
 * Erzwingt eine ganze Zahl im Entwurf (0–999).
 *
 * @param {string} field
 */
function normalizeField(field) {
  const fallbacks = {
    pointsPerMinute: DEFAULT_POINTS_PER_MINUTE,
    pointsPerMinuteLow: DEFAULT_POINTS_PER_MINUTE_LOW,
    pointsPerMinuteHigh: DEFAULT_POINTS_PER_MINUTE_HIGH,
    masteryPerMinute: DEFAULT_MASTERY_PER_MINUTE,
    masteryPerMinuteLow: DEFAULT_MASTERY_PER_MINUTE_LOW,
    masteryPerMinuteHigh: DEFAULT_MASTERY_PER_MINUTE_HIGH,
    pointsPerRep: DEFAULT_POINTS_PER_REP
  }

  draft.value[field] = normalizeTrackingPoints(
    draft.value[field],
    fallbacks[field] ?? 0
  )
}

/** Speichert Raten und Anzeige-Schalter zentral im Settings-Store. */
async function save() {
  if (saving.value) {
    return
  }

  saving.value = true

  try {
    const saved = await setTrackingRates(draft.value)

    await setTrackingDisplay({
      animateIndividually: draft.value.animateIndividually
    })

    await setTrackCharacterPoints(draft.value.trackCharacterPoints)

    draft.value = {
      ...saved,
      animateIndividually: draft.value.animateIndividually,
      trackCharacterPoints: draft.value.trackCharacterPoints
    }
    menuOpen.value = false

    Notify.create({
      type: 'positive',
      message: `Tracking: XP ${saved.pointsPerMinuteLow}/${saved.pointsPerMinute}/${saved.pointsPerMinuteHigh} · ` +
        `MP ${saved.masteryPerMinuteLow}/${saved.masteryPerMinute}/${saved.masteryPerMinuteHigh} · ` +
        `${saved.pointsPerRep}/Rep.`,
      timeout: 2600
    })
  } catch (error) {
    Notify.create({
      type: 'negative',
      message: 'Tracking-Einstellungen konnten nicht gespeichert werden.',
      timeout: 3000
    })

    console.error('Tracking-Punkte speichern fehlgeschlagen', error)
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
/* Kompaktes Raster: drei Impact-Stufen je Zeile, Rep darunter. */
.tracking-points-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 4px;
}

.tracking-points-grid__wide {
  grid-column: 1 / -1;
}

.tracking-points-switches {
  display: flex;
  flex-wrap: wrap;
  gap: 2px 10px;

  margin-top: 6px;
}
</style>
