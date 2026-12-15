<template>
  <q-btn
    class="toolbar-btn"
    flat
    round
    dense
    :color="color || undefined"
    :icon="icon"
    :aria-label="resolvedAriaLabel"
    @click="dialogOpen = true"
  >
    <q-tooltip>{{ resolvedTooltip }}</q-tooltip>
  </q-btn>

  <q-dialog v-model="dialogOpen">
    <InputDialog
      :title="$t('trackingPoints.title')"
      @onSave="save"
      @onCancel="dialogOpen = false"
    >
      <q-card-section class="tracking-points-dialog">
        <!-- Paletten-Design (Charakterpunkt-Farben) -->
        <q-select
          v-model="draft.palette"
          :options="paletteOptions"
          emit-value
          map-options
          dense
          outlined
          options-dense
          hide-bottom-space
          :label="$t('trackingPoints.paletteDesign')"
          class="tracking-points-dialog__palette"
        >
          <template #selected>
            <div class="tracking-points-palette-row">
              <div class="tracking-points-dots">
                <span
                  v-for="(dot, index) in paletteDots(draft.palette)"
                  :key="`palette-selected-${index}`"
                  class="tracking-points-dot"
                  :style="{background: dot}"
                />
              </div>

              <span class="tracking-points-palette-label">
                {{ paletteLabel(draft.palette) }}
              </span>
            </div>
          </template>

          <template #option="scope">
            <q-item v-bind="scope.itemProps">
              <q-item-section>
                <div class="tracking-points-palette-row">
                  <div class="tracking-points-dots">
                    <span
                      v-for="(dot, index) in paletteDots(scope.opt.value)"
                      :key="`palette-option-${index}`"
                      class="tracking-points-dot"
                      :style="{background: dot}"
                    />
                  </div>

                  <span class="tracking-points-palette-label">
                    {{ scope.opt.label }}
                  </span>
                </div>
              </q-item-section>
            </q-item>
          </template>
        </q-select>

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
            :label="$t('trackingPoints.xpLow')"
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
            :label="$t('trackingPoints.xpMid')"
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
            :label="$t('trackingPoints.xpHigh')"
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
            :label="$t('trackingPoints.mpLow')"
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
            :label="$t('trackingPoints.mpMid')"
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
            :label="$t('trackingPoints.mpHigh')"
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
            :label="$t('trackingPoints.perRep')"
            class="tracking-points-grid__wide"
            @blur="normalizeField('pointsPerRep')"
          />
        </div>

        <div class="tracking-points-switches">
          <q-checkbox
            v-model="draft.animateIndividually"
            dense
            :label="$t('trackingPoints.animateIndividually')"
          />
          <q-checkbox
            v-model="draft.trackCharacterPoints"
            dense
            :label="$t('trackingPoints.characterPoints')"
          />
          <q-checkbox
            v-model="showStatusBars"
            dense
            :label="$t('trackingPoints.showStatusBars')"
          />
        </div>

        <q-btn
          flat
          dense
          no-caps
          color="primary"
          :label="$t('trackingPoints.reset')"
          class="tracking-points-dialog__reset"
          @click="resetDraft"
        />
      </q-card-section>
    </InputDialog>
  </q-dialog>
</template>

<script setup>
import {computed, ref, watch} from 'vue'
import {storeToRefs} from 'pinia'
import {Notify} from 'quasar'
import {useI18n} from 'vue-i18n'

import InputDialog from '@/components/general/InputDialog.vue'
import {
  CHARACTER_POINT_PALETTES,
  resolveCharacterPointPalette
} from '@/data/profile/characterPoints'
import {useStoreUiSurfaces} from '@/stores/storeUiSurfaces'
import {useStoreConfig} from '@/stores/storeConfig'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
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

const props = defineProps({
  icon: {type: String, default: 'mdi-star-four-points'},
  color: {type: String, default: ''},
  ariaLabel: {type: String, default: ''},
  tooltip: {type: String, default: ''}
})

const {t} = useI18n({useScope: 'global'})

const resolvedAriaLabel = computed(() => props.ariaLabel || t('trackingPoints.aria'))
const resolvedTooltip = computed(() => props.tooltip || t('trackingPoints.title'))

// Dialog-Zustand liegt im gemeinsamen Store, damit eine Questline-Antwort
// (open-ui → profile-tracking) den Dialog direkt öffnen kann.
const {profileTrackingOpen: dialogOpen} = storeToRefs(useStoreUiSurfaces())

const configStore = useStoreConfig()
const skillTreeSettingsStore = useSkillTreeSettingsStore()

// Anzeige-Option (gerätespezifisch, hgc-config) – wirkt sofort.
const showStatusBars = computed({
  get: () => configStore.settings.showStorylineStatusBars === true,
  set: value => {
    configStore.settings.showStorylineStatusBars = value === true
    void configStore.saveStore?.()
  }
})

const paletteOptions = CHARACTER_POINT_PALETTES.map(palette => ({
  label: palette.label,
  value: palette.id
}))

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
  trackCharacterPoints: true,
  palette: 'default'
})

function paletteDots(paletteId) {
  return resolveCharacterPointPalette(paletteId).dots
}

function paletteLabel(paletteId) {
  return resolveCharacterPointPalette(paletteId).label
}

/**
 * Lädt die zentralen Tracking-Raten in den Entwurf. Wird bei jedem
 * Öffnen aufgerufen, damit der Stand frisch ist.
 */
function loadDraft() {
  draft.value = {
    ...getTrackingRates(),
    ...getTrackingDisplay(),
    trackCharacterPoints: getTrackCharacterPoints(),
    palette: skillTreeSettingsStore.characterPointPalette || 'default'
  }
}

watch(dialogOpen, value => {
  if (value) {
    loadDraft()
  }
})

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
    trackCharacterPoints: true,
    palette: 'default'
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

/** Speichert Raten, Anzeige-Schalter und Palette zentral. */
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

    skillTreeSettingsStore.characterPointPalette =
      resolveCharacterPointPalette(draft.value.palette).id
    void skillTreeSettingsStore.saveStore?.()

    draft.value = {
      ...saved,
      animateIndividually: draft.value.animateIndividually,
      trackCharacterPoints: draft.value.trackCharacterPoints,
      palette: skillTreeSettingsStore.characterPointPalette
    }
    dialogOpen.value = false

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
      message: t('trackingPoints.saveFailed'),
      timeout: 3000
    })

    console.error('Tracking-Punkte speichern fehlgeschlagen', error)
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.tracking-points-dialog {
  width: 300px;
  max-width: 88vw;
}

.tracking-points-dialog__palette {
  margin-bottom: 6px;
}

.tracking-points-dialog__reset {
  margin-top: 2px;
}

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

.tracking-points-dots {
  display: flex;
  align-items: center;
  gap: 4px;
}

.tracking-points-palette-row {
  display: flex;
  align-items: center;
  gap: 8px;

  min-width: 0;
}

.tracking-points-palette-label {
  overflow: hidden;

  font-size: 12px;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.tracking-points-dot {
  display: inline-block;

  width: 10px;
  height: 10px;

  border-radius: 50%;

  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.18);
}
</style>
