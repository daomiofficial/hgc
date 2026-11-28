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
        class="q-pa-md"
        style="width: 340px; max-width: 88vw"
      >
        <div class="row items-center q-mb-xs">
          <q-icon
            name="mdi-star-four-points"
            color="primary"
            size="20px"
            class="q-mr-sm"
          />

          <div class="text-subtitle1">
            Tracking-Punkte
          </div>
        </div>

        <div class="text-caption text-grey-7 q-mb-md">
          Gilt für neue Buchungen. Bereits geloggte Einträge
          behalten ihren Wert.
        </div>

        <q-input
          v-model="draft.pointsPerMinute"
          type="number"
          dense
          outlined
          min="0"
          max="999"
          step="1"
          label="Punkte pro Minute"
          hint="Wissen = XP · Workout = Mastery · Rezept = 1 Minute"
          class="q-mb-sm"
          @blur="normalizeField('pointsPerMinute')"
        />

        <q-input
          v-model="draft.pointsPerMinuteLow"
          type="number"
          dense
          outlined
          min="0"
          max="999"
          step="1"
          label="Punkte pro Minute (Low Impact)"
          hint="Autofahren, Zug/Training – Standard halbiert (2)"
          class="q-mb-sm"
          @blur="normalizeField('pointsPerMinuteLow')"
        />

        <q-input
          v-model="draft.pointsPerRep"
          type="number"
          dense
          outlined
          min="0"
          max="999"
          step="1"
          label="Punkte pro Rep"
          hint="Reps = Mastery · Food-Eintrag = 1 Rep"
          @blur="normalizeField('pointsPerRep')"
        />

        <div class="text-caption text-grey-7 q-mt-xs">
          Nutrition: ein Lebensmittel-Eintrag zählt wie 1 Rep, ein
          Rezept wie 1 Minute.
        </div>

        <div class="text-caption text-grey-7">
          Nur ganze Zahlen (0–999).
        </div>

        <q-checkbox
          v-model="draft.animateIndividually"
          dense
          class="q-mt-md"
          label="Skillpunkte einzeln animieren"
        />

        <div class="text-caption text-grey-7">
          Aktiv: 20 XP erscheinen als 20 × „+1 XP“. Aus: eine
          gesammelte Zahl „+20 XP“.
        </div>

        <q-toggle
          v-model="draft.trackCharacterPoints"
          dense
          class="q-mt-md"
          label="Charakterpunkte tracken"
        />

        <div class="text-caption text-grey-7">
          An: Videos öffnen „Fortschritt loggen“ (Duration, Video-
          Dauer vorbelegt). Aus: einfacher Video-Track mit
          Nutzung/Kategorie.
        </div>

        <div class="row items-center q-mt-md">
          <q-btn
            flat
            dense
            no-caps
            color="primary"
            :label="`Standard (${DEFAULT_POINTS_PER_MINUTE} / ${DEFAULT_POINTS_PER_REP})`"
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
import {ref} from 'vue'
import {storeToRefs} from 'pinia'
import {Notify} from 'quasar'

import {useStoreUiSurfaces} from '@/stores/storeUiSurfaces'
import {
  DEFAULT_POINTS_PER_MINUTE,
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

const saving = ref(false)

const draft = ref({
  pointsPerMinute: DEFAULT_POINTS_PER_MINUTE,
  pointsPerMinuteLow: DEFAULT_POINTS_PER_MINUTE_LOW,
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
    pointsPerRep: DEFAULT_POINTS_PER_REP,
    animateIndividually: false,
    trackCharacterPoints: true
  }
}

/**
 * Erzwingt eine ganze Zahl im Entwurf (0–999).
 *
 * @param {'pointsPerMinute'|'pointsPerMinuteLow'|'pointsPerRep'} field
 */
function normalizeField(field) {
  const fallback = field === 'pointsPerMinute'
    ? DEFAULT_POINTS_PER_MINUTE
    : field === 'pointsPerMinuteLow'
      ? DEFAULT_POINTS_PER_MINUTE_LOW
      : DEFAULT_POINTS_PER_REP

  draft.value[field] = normalizeTrackingPoints(
    draft.value[field],
    fallback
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
      message: `Tracking: ${saved.pointsPerMinute} Punkte/Minute, ` +
        `${saved.pointsPerMinuteLow} low impact, ` +
        `${saved.pointsPerRep} pro Rep.`,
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
