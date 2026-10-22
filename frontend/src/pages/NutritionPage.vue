<template>
  <q-page>
    <wrapper-card>
      <!-- HEADER -->
      <wrapper-header :title="'Kalorien Tracker'">
        <template #info>
          <p class="q-mb-sm">
            Lebensmitteldaten: BLS 4.0 (Bundeslebensmittelschlüssel),
            <a
              href="https://www.blsdb.de"
              target="_blank"
              rel="noopener"
              class="text-primary"
            >blsdb.de</a>, Lizenz CC BY 4.0.
          </p>

          <p class="q-mb-none">
            Deine Einträge und Zielwerte werden ausschließlich lokal in deinem
            Browser gespeichert.
          </p>
        </template>
      </wrapper-header>

      <!-- DATE NAVIGATION: Tag wechseln -->
      <q-card-section
        class="row items-center justify-center"
        style="height: 60px"
      >
        <DateNavigation v-model="selectedDate" mode="day"/>
      </q-card-section>

      <q-separator/>

      <!-- MAIN VALUE: CALORIES -->
      <q-card-section class="calorie-hero row items-center justify-center q-col-gutter-lg">
        <div class="col-auto">
          <div class="calorie-ring">
            <svg
              class="calorie-ring__svg"
              viewBox="0 0 200 200"
              aria-hidden="true"
            >
              <!-- empty baseline ring -->
              <circle
                class="calorie-ring__track"
                cx="100"
                cy="100"
                :r="CALORIE_RING.radius"
                :stroke-width="CALORIE_RING.stroke"
              />

              <!--
                Continuous progress arc. One single flowing line — the
                full circle is the dash, dashoffset hides the unfilled
                part. rotate(-90) starts the arc at 12 o'clock.
              -->
              <circle
                v-if="caloriePercent > 0"
                class="calorie-ring__arc"
                cx="100"
                cy="100"
                :r="CALORIE_RING.radius"
                :stroke-width="CALORIE_RING.stroke"
                transform="rotate(-90 100 100)"
                :stroke-dasharray="CALORIE_CIRCUMFERENCE"
                :stroke-dashoffset="calorieArcOffset"
              />

              <!--
                Second lap: same lane, primary color, again starting
                at 12 o'clock. It fills up to 200 % and then stays full.
              -->
              <circle
                v-if="calorieOverflowPercent > 0"
                class="calorie-ring__arc calorie-ring__arc--overflow"
                cx="100"
                cy="100"
                :r="CALORIE_RING.radius"
                :stroke-width="CALORIE_RING.stroke"
                transform="rotate(-90 100 100)"
                :stroke-dasharray="CALORIE_CIRCUMFERENCE"
                :stroke-dashoffset="calorieOverflowArcOffset"
              />
            </svg>

            <div class="calorie-center">
              <div class="calorie-number">
                {{ formatNumber(totals.calories) }}
              </div>

              <div class="calorie-unit">
                kcal
              </div>

              <div class="calorie-lap">
                {{ lapLabel }}
              </div>
            </div>
          </div>
        </div>

        <div class="col-12 col-sm-auto text-center text-sm-left">
          <div class="hero-label">
            Tagesziel
          </div>

          <div class="hero-target">
            {{ formatNumber(store.target.calories) }} kcal
          </div>

          <q-chip
            dense
            text-color="white"
            class="hero-status q-mt-sm"
            :color="statusColor"
            :icon="statusIcon"
          >
            {{ statusText }}
          </q-chip>

          <div class="hero-progress text-caption q-mt-sm">
            {{ caloriePercent }} % erreicht
          </div>

          <div class="q-mt-md">
            <q-btn
              flat
              dense
              no-caps
              icon="mdi-tune-variant"
              label="Ziele"
              class="toolbar-btn"
              @click="showSettingsDialog = true"
            />
          </div>
        </div>
      </q-card-section>

      <!-- MACROS -->
      <q-card-section class="q-pt-none">
        <div class="row q-col-gutter-md">
          <div
            v-for="macro in macros"
            :key="macro.key"
            class="col-12 col-sm-4"
          >
            <div
              class="macro-card"
              :style="{ '--macro-color': macro.color }"
            >
              <div class="row items-center no-wrap">
                <q-icon
                  :name="macro.icon"
                  size="17px"
                  class="macro-icon q-mr-xs"
                />

                <div class="macro-name">
                  {{ macro.label }}
                </div>

                <q-space/>

                <div class="macro-percent">
                  {{ macro.percent }} %
                </div>
              </div>

              <div class="macro-values">
                <strong>{{ formatNumber(macro.current) }}</strong>

                <span class="macro-divider">/</span>

                <span class="macro-target">
                  {{ formatNumber(macro.target) }} g
                </span>
              </div>

              <div class="macro-gauge">
                <!-- stage 1: within the daily goal -->
                <div class="macro-gauge__lane">
                  <div
                    class="macro-gauge__fill"
                    :style="{ width: macro.progress + '%' }"
                  />
                </div>

                <!-- stage 2: overflow, starts again from zero -->
                <div class="macro-gauge__lane macro-gauge__lane--overflow">
                  <div
                    class="macro-gauge__fill"
                    :style="{ width: macro.overflow + '%' }"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </q-card-section>

      <q-separator/>

      <!-- FOOD SEARCH -->
      <q-card-section>
        <div class="text-subtitle1 text-weight-medium q-mb-md">
          Lebensmittel hinzufügen
        </div>

        <q-select
          v-model="selectedFood"
          :options="searchResults"
          :loading="searchLoading"
          option-label="nameDe"
          option-value="id"
          emit-value
          map-options
          use-input
          hide-selected
          fill-input
          input-debounce="200"
          outlined
          dense
          hide-bottom-space
          label="Lebensmittel suchen (z. B. Hafer)"
          class="search-field"
          @filter="onFilter"
        >
          <template #no-option>
            <q-item>
              <q-item-section class="text-grey">
                Kein Treffer
              </q-item-section>
            </q-item>
          </template>

          <template #option="scope">
            <q-item v-bind="scope.itemProps">
              <q-item-section>
                <q-item-label>{{ scope.opt.nameDe }}</q-item-label>
                <q-item-label caption>
                  {{ scope.opt.nameEn }}
                </q-item-label>
              </q-item-section>
            </q-item>
          </template>
        </q-select>

        <div class="row q-col-gutter-sm q-mt-sm items-start">
          <div class="col-6 col-sm-4">
            <q-input
              v-model.number="newGrams"
              type="number"
              min="0"
              step="10"
              outlined
              dense
              hide-bottom-space
              suffix="g"
              label="Menge"
            />
          </div>

          <div class="col-auto">
            <q-btn
              unelevated
              no-caps
              color="primary"
              icon="mdi-plus"
              label="Hinzufügen"
              :disable="!selectedFood || newGrams <= 0"
              @click="addSelectedFood"
            />
          </div>
        </div>

        <div
          v-if="store.catalogError"
          class="text-negative text-caption q-mt-sm"
        >
          <q-icon name="mdi-alert-circle-outline" size="14px"/>
          Lebensmitteldaten konnten nicht geladen werden.
        </div>
      </q-card-section>

      <!-- ENTRIES OF THE SELECTED DAY -->
      <q-card-section class="q-pt-none">
        <div class="row items-center q-mb-sm">
          <div class="text-subtitle1 text-weight-medium">
            Einträge
            <span class="text-caption">{{ dayLabel }}</span>
          </div>

          <q-space/>

          <q-btn
            flat
            dense
            no-caps
            icon="mdi-restore"
            label="Tag zurücksetzen"
            class="toolbar-btn"
            :disable="entries.length === 0"
            @click="resetDay"
          />
        </div>

        <div
          v-if="entries.length === 0"
          class="entries-empty text-caption"
        >
          Noch nichts eingetragen.
        </div>

        <q-list
          v-else
          separator
          class="entries-list"
        >
          <q-item
            v-for="(entry, index) in entries"
            :key="entry.id"
          >
            <q-item-section>
              <q-item-label>
                {{ entryName(entry.foodId) }}
              </q-item-label>

              <q-item-label caption>
                {{ formatNumber(entryGrams(index)) }} g ·
                {{ formatNumber(entryCalories(index)) }} kcal
              </q-item-label>
            </q-item-section>

            <q-item-section side>
              <div class="row items-center no-wrap">
                <q-input
                  v-model.number="gramsDraft[index]"
                  type="number"
                  min="0"
                  step="10"
                  outlined
                  dense
                  hide-bottom-space
                  suffix="g"
                  class="entry-grams"
                  @blur="commitGrams(index)"
                  @keyup.enter="commitGrams(index)"
                />

                <q-btn
                  flat
                  round
                  dense
                  icon="mdi-close"
                  class="toolbar-btn q-ml-xs"
                  @click="removeEntry(index)"
                />
              </div>
            </q-item-section>
          </q-item>
        </q-list>
      </q-card-section>
    </wrapper-card>

    <!-- SETTINGS DIALOG: Tagesziele -->
    <q-dialog v-model="showSettingsDialog">
      <q-card style="width: 450px; max-width: 90vw;">
        <q-card-section class="row items-center">
          <div class="text-h6">
            Tagesziele
          </div>

          <q-space/>

          <q-btn
            flat
            round
            dense
            icon="close"
            v-close-popup
          />
        </q-card-section>

        <q-separator/>

        <q-card-section>
          <q-input
            v-for="field in targetFields"
            :key="field.key"
            :model-value="store.target[field.key]"
            class="values-field"
            type="number"
            :min="0"
            :step="field.step"
            outlined
            dense
            hide-bottom-space
            :label="field.label"
            :suffix="field.suffix"
            @update:model-value="value => store.setTarget(field.key, value)"
          >
            <template #prepend>
              <q-icon
                name="circle"
                size="10px"
                :style="{ color: field.color }"
              />
            </template>
          </q-input>

          <div class="values-hint text-caption q-mt-md">
            <q-icon name="mdi-content-save-outline" size="14px"/>
            Änderungen werden automatisch lokal gespeichert.
          </div>
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            color="primary"
            label="Fertig"
            v-close-popup
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
// region IMPORTS
import {computed, onMounted, reactive, ref, watch} from 'vue'
import {useQuasar} from 'quasar'

import {getLocalDateKey} from '@/utils/dateUtils'
import {
  NUTRIENT_CODES,
  useStoreNutrition
} from '@/stores/nutrition/storeNutrition'
import {
  MACRO_SERIES,
  NUTRIENT_SERIES
} from '@/stores/nutrition/nutritionDefinitions'

import DateNavigation from '@/components/general/DateNavigation.vue'
import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
// endregion

// region CONSTANTS
// Anzeige-Metadaten (Label, Farbe, Icon) kommen aus nutritionDefinitions,
// damit Tracker und Statistik dieselben Farben verwenden.
const MACRO_DEFINITIONS = MACRO_SERIES

const CALORIE_RING = {
  radius: 84,
  stroke: 16
}

const CALORIE_CIRCUMFERENCE = 2 * Math.PI * CALORIE_RING.radius
// endregion

// region VARIABLES
const $q = useQuasar()

const store = useStoreNutrition()

// Aktuell angezeigter Tag (über die Datumsnavigation umschaltbar).
const selectedDate = ref(new Date())

// Datums-Schlüssel (YYYY-MM-DD) des angezeigten Tages.
const selectedDateKey = computed(() => getLocalDateKey(selectedDate.value))

// Ist der angezeigte Tag der heutige?
const isToday = computed(() => selectedDateKey.value === getLocalDateKey())

// Kurzbezeichnung des angezeigten Tages für Überschriften.
const dayLabel = computed(() => {
  if (isToday.value) {
    return '· heute'
  }

  return `· ${selectedDate.value.toLocaleDateString('de-DE', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit'
  })}`
})

// Suchfeld
const searchResults = ref([])
const searchLoading = ref(false)
const selectedFood = ref(null)
const newGrams = ref(100)

// Einstellungen (Tagesziele) liegen in einem Dialog, damit die Seite
// schlank bleibt.
const showSettingsDialog = ref(false)

// Gramm-Eingaben der Einträge (entkoppelt vom Store, damit Tippen nicht
// bei jedem Zeichen gespeichert wird; übernommen beim Verlassen/Fertig).
const gramsDraft = reactive({})

// Zwischenspeicher: id -> Nährwerte des Lebensmittels (für die Listenzeile).
const foodCache = reactive({})

const entries = computed(() => store.getEntries(selectedDateKey.value))

const totals = reactive({
  calories: 0,
  carbs: 0,
  protein: 0,
  fat: 0
})

const targetFields = NUTRIENT_SERIES.map(({key, label, suffix, color}) => ({
  key,
  label,
  suffix,
  color,
  step: key === 'calories' ? 10 : 1
}))

const numberFormatter = new Intl.NumberFormat('de-DE', {
  maximumFractionDigits: 1
})
// endregion

// region COMPUTED
const macros = computed(() => MACRO_DEFINITIONS.map(definition => {
  const percent = getPercent(
    totals[definition.key],
    store.target[definition.key]
  )

  return {
    ...definition,
    current: totals[definition.key],
    target: store.target[definition.key],
    percent,
    progress: Math.min(100, percent),
    overflow: Math.min(100, Math.max(0, percent - 100))
  }
}))

const remainingCalories = computed(() => (
  toNumber(store.target.calories) - totals.calories
))

const hasCalorieTarget = computed(() => toNumber(store.target.calories) > 0)

const caloriePercent = computed(() => getPercent(
  totals.calories,
  store.target.calories
))

/**
 * Continuous calorie arc. We draw the full circle as a dash and use
 * the dash offset to hide the part that is not filled yet. That keeps
 * the line unbroken (no gaps between segments) and starts at the top.
 *
 * This arc only covers the first lap (0–100 % of the daily goal);
 * everything beyond that is drawn by the overflow arc below.
 */
const calorieArcOffset = computed(() => (
  CALORIE_CIRCUMFERENCE * (1 - Math.min(100, caloriePercent.value) / 100)
))

/**
 * Second lap: the surplus above the daily goal, starting at 12 o'clock
 * on the same lane. It fills from 0 to 100 % of the goal again, so 200 %
 * of the target is a completely filled second lap.
 *
 * Beyond 200 % the second lap simply stays full – no third lap, no
 * further animation.
 *
 * A surplus is not a warning by itself – some people want to gain
 * weight – so this uses the app's primary color, not an alert color.
 */
const calorieOverflowPercent = computed(() => (
  Math.min(100, Math.max(0, caloriePercent.value - 100))
))

const calorieOverflowArcOffset = computed(() => (
  CALORIE_CIRCUMFERENCE * (1 - calorieOverflowPercent.value / 100)
))

const statusText = computed(() => {
  if (!hasCalorieTarget.value) {
    return 'Kein Tagesziel gesetzt'
  }

  if (remainingCalories.value < 0) {
    return `${formatNumber(Math.abs(remainingCalories.value))} kcal über Ziel`
  }

  if (remainingCalories.value === 0) {
    return 'Tagesziel erreicht'
  }

  return `${formatNumber(remainingCalories.value)} kcal übrig`
})

/**
 * Below the daily goal the chip uses the calmer secondary color. It
 * switches to primary exactly when the goal is reached (current >=
 * target), not when the rounded percentage happens to show 100 %.
 * A surplus is still not a warning (some people want to gain weight),
 * so it never turns red.
 */
const statusColor = computed(() => {
  if (!hasCalorieTarget.value) {
    return 'grey-6'
  }

  return totals.calories >= toNumber(store.target.calories)
    ? 'primary'
    : 'secondary'
})

const statusIcon = computed(() => {
  if (!hasCalorieTarget.value) {
    return 'mdi-flag-outline'
  }

  if (remainingCalories.value < 0) {
    return 'mdi-arrow-up-circle-outline'
  }

  if (remainingCalories.value === 0) {
    return 'mdi-check-circle-outline'
  }

  return 'mdi-food-apple-outline'
})

/**
 * Which lap the ring is showing. The display is capped at 200 %, so
 * there is no third lap – above the cap the label just says so.
 */
const lapLabel = computed(() => {
  if (caloriePercent.value >= 200) {
    return 'Maximum'
  }

  return calorieOverflowPercent.value > 0 ? '2. Lauf' : '1. Lauf'
})
// endregion

// region LIFECYCLE HOOKS
onMounted(async () => {
  // Nutzerdaten zuerst: sie sind sofort verfügbar (lokal).
  await store.loadStore()
  syncGramsDraft()

  // Katalog erst beim Öffnen der Seite laden (lazy).
  await store.loadCatalog()

  await refreshTotals()
})

/**
 * Beim Umschalten des Tages: Gramm-Eingaben auf den neuen Tag setzen und
 * die Summen für diesen Tag neu berechnen.
 */
watch(selectedDateKey, async () => {
  syncGramsDraft()
  await refreshTotals()
})
// endregion

// region FUNCTIONS
/**
 * Sucht im Katalog-Index und befüllt die Auswahlliste.
 */
function onFilter(query, update) {
  if (query.length < 2) {
    searchResults.value = []
    update()

    return
  }

  searchLoading.value = true

  store.searchFoods(query)
    .then(results => {
      searchResults.value = results.slice(0, 30)
    })
    .finally(() => {
      searchLoading.value = false
      update()
    })
}

/**
 * Legt das gewählte Lebensmittel mit der eingegebenen Menge an.
 */
async function addSelectedFood() {
  if (!selectedFood.value || newGrams.value <= 0) {
    return
  }

  store.addEntry(selectedFood.value, newGrams.value, selectedDateKey.value)

  selectedFood.value = null
  newGrams.value = 100

  await refreshTotals()
  syncGramsDraft()

  $q.notify({
    message: 'Lebensmittel hinzugefügt',
    color: 'primary',
    icon: 'mdi-check',
    position: 'top'
  })
}

/**
 * Übernimmt die getippte Grammzahl eines Eintrags in den Store.
 */
async function commitGrams(index) {
  const value = toNumber(gramsDraft[index])

  if (value === entries.value[index]?.grams) {
    return
  }

  store.updateEntry(selectedDateKey.value, index, value)
  await refreshTotals()
}

/**
 * Entfernt einen Eintrag und rechnet neu.
 */
async function removeEntry(index) {
  store.removeEntry(selectedDateKey.value, index)

  await refreshTotals()
  syncGramsDraft()
}

async function resetDay() {
  store.resetDay(selectedDateKey.value)
  syncGramsDraft()
  await refreshTotals()

  $q.notify({
    message: 'Tageswerte zurückgesetzt',
    color: 'primary',
    icon: 'mdi-restore',
    position: 'top'
  })
}
// endregion

// region HELPER FUNCTIONS
/**
 * Summiert die Einträge des angezeigten Tages in die reaktiven `totals`.
 */
async function refreshTotals() {
  const result = await store.getTotals(selectedDateKey.value)

  totals.calories = result.calories
  totals.carbs = result.carbs
  totals.protein = result.protein
  totals.fat = result.fat

  await cacheFoods()
}

/**
 * Lädt die Nährwerte aller eingetragenen Lebensmittel in den Cache,
 * wenn sie noch nicht dort sind. So muss die Listenzeile nicht bei
 * jedem Rendern async nachfragen.
 */
async function cacheFoods() {
  for (const entry of entries.value) {
    if (foodCache[entry.foodId] === undefined) {
      foodCache[entry.foodId] = await store.getFood(entry.foodId) ?? null
    }
  }
}

function syncGramsDraft() {
  Object.keys(gramsDraft).forEach(key => delete gramsDraft[key])

  entries.value.forEach((entry, index) => {
    gramsDraft[index] = entry.grams
  })
}

function entryName(foodId) {
  return foodCache[foodId]?.nameDe ?? foodId
}

function entryGrams(index) {
  return entries.value[index]?.grams ?? 0
}

/**
 * kcal eines Eintrags aus dem Cache (pro 100 g skaliert).
 */
function entryCalories(index) {
  const entry = entries.value[index]
  const food = foodCache[entry?.foodId]

  if (!food) {
    return 0
  }

  const value = food.n[NUTRIENT_CODES.calories]

  return typeof value === 'number'
    ? value * (toNumber(entry.grams) / 100)
    : 0
}

function toNumber(value, fallback = 0) {
  const parsed = Number(value)

  return Number.isFinite(parsed)
    ? Math.max(0, parsed)
    : fallback
}

function getPercent(current, target) {
  const targetValue = toNumber(target)

  if (targetValue <= 0) {
    return 0
  }

  return Math.round((toNumber(current) / targetValue) * 100)
}

function formatNumber(value) {
  return numberFormatter.format(toNumber(value))
}
// endregion
</script>

<style scoped lang="scss">
.calorie-hero {
  padding-top: 28px;
  padding-bottom: 24px;
}

.calorie-ring {
  position: relative;
  width: 200px;
  height: 200px;

  --ring-track: rgba(0, 0, 0, 0.14);

  .body--dark & {
    --ring-track: rgba(255, 255, 255, 0.16);
  }
}

.calorie-ring__svg {
  display: block;
  width: 100%;
  height: 100%;
}

/**
 * Continuous arc instead of separate segments: no gaps, one flowing
 * line. The dash covers the full circle, dashoffset hides the rest.
 */
.calorie-ring__track,
.calorie-ring__arc {
  fill: none;
  stroke-linecap: round;
}

.calorie-ring__track {
  stroke: var(--ring-track);
}

.calorie-ring__arc {
  stroke: var(--q-secondary);
  transition: stroke-dashoffset 400ms ease;
}

.calorie-ring__arc--overflow {
  stroke: var(--q-primary);
}

.calorie-center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  line-height: 1;
  pointer-events: none;
}

.calorie-number {
  font-size: 2.1rem;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.calorie-unit {
  margin-top: 4px;
  font-size: 0.8rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  opacity: 0.55;
}

.calorie-lap {
  margin-top: 6px;
  font-size: 0.65rem;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--q-primary);
  opacity: 0.85;
}

.hero-label {
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  opacity: 0.55;
}

.hero-target {
  font-size: 1.7rem;
  font-weight: 600;
  line-height: 1.2;
}

.hero-status {
  font-weight: 600;
}

.hero-progress {
  opacity: 0.6;
}

.macro-card {
  height: 100%;
  padding: 14px 16px;
  border: 1px solid rgba(0, 0, 0, 0.08);
  border-top: 3px solid var(--macro-color);
  border-radius: 10px;
  background: color-mix(in srgb, var(--macro-color) 7%, transparent);

  .body--dark & {
    border-color: rgba(255, 255, 255, 0.14);
    border-top-color: var(--macro-color);
    background: color-mix(in srgb, var(--macro-color) 12%, transparent);
  }
}

.macro-icon {
  color: var(--macro-color);
}

.macro-name {
  font-size: 0.85rem;
  font-weight: 500;
}

.macro-percent {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--macro-color);
}

.macro-values {
  margin-top: 8px;
  font-size: 0.95rem;
}

.macro-divider {
  margin: 0 4px;
  opacity: 0.4;
}

.macro-target {
  opacity: 0.6;
}

.macro-gauge {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 10px;
}

.macro-gauge__lane {
  height: 6px;
  overflow: hidden;
  border-radius: 999px;
  background: color-mix(in srgb, var(--macro-color) 18%, transparent);
}

.macro-gauge__fill {
  height: 100%;
  border-radius: inherit;
  background: var(--macro-color);
  transition: width 250ms ease;
}

/**
 * Stage 2 ("2. Lauf"): the overflow starts again from zero and is
 * drawn slightly slimmer so both laps stay readable. The slightly
 * lighter hue alone marks it as the second round.
 */
.macro-gauge__lane--overflow {
  height: 4px;
  background: color-mix(in srgb, var(--macro-color) 11%, transparent);
}

.macro-gauge__lane--overflow .macro-gauge__fill {
  opacity: 0.7;
}

.search-field {
  max-width: 480px;
}

.entries-empty {
  padding: 12px 0;
  opacity: 0.55;
}

.entries-list {
  border-radius: 10px;
  background: rgba(0, 0, 0, 0.02);

  .body--dark & {
    background: rgba(255, 255, 255, 0.03);
  }
}

.entry-grams {
  width: 110px;
}

.values-field + .values-field {
  margin-top: 8px;
}

.values-hint {
  display: flex;
  align-items: center;
  gap: 4px;
  opacity: 0.55;
}
</style>
