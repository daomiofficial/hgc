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
          ref="searchSelectRef"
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
          @focus="onSearchFocus"
          @blur="onSearchBlur"
        >
          <template #no-option>
            <q-item>
              <q-item-section class="text-grey">
                {{ emptySearchText }}
              </q-item-section>
            </q-item>
          </template>

          <template #option="scope">
            <q-item v-bind="scope.itemProps">
              <q-item-section>
                <q-item-label class="row items-center no-wrap">
                  <q-icon
                    v-if="scope.opt.pinned"
                    name="mdi-pin"
                    size="14px"
                    color="primary"
                    class="q-mr-xs"
                  />

                  <span class="ellipsis">{{ scope.opt.nameDe }}</span>
                </q-item-label>

                <q-item-label caption class="row items-center no-wrap q-gutter-xs">
                  <span class="ellipsis">{{ scope.opt.nameEn }}</span>

                  <q-badge
                    v-if="scope.opt.state"
                    :color="stateColor(scope.opt.stateBucket)"
                    :label="scope.opt.state"
                  />
                </q-item-label>
              </q-item-section>

              <q-item-section side>
                <q-btn
                  flat
                  round
                  dense
                  size="sm"
                  :icon="scope.opt.pinned ? 'mdi-pin' : 'mdi-pin-outline'"
                  :color="scope.opt.pinned ? 'primary' : 'grey-6'"
                  @click.stop.prevent="togglePin(scope.opt)"
                >
                  <q-tooltip>
                    {{ scope.opt.pinned ? 'Pin entfernen' : 'Anpinnen' }}
                  </q-tooltip>
                </q-btn>
              </q-item-section>
            </q-item>
          </template>
        </q-select>

        <div class="row items-center q-mt-sm q-gutter-none">
          <span class="text-caption search-filter-label">
            Nur Zustand anzeigen:
          </span>

          <q-chip
            v-for="filter in STATE_FILTERS"
            :key="filter.value"
            dense
            clickable
            :outline="!isStateIncluded(filter.value)"
            :color="isStateIncluded(filter.value) ? 'primary' : 'grey-7'"
            :text-color="isStateIncluded(filter.value) ? 'white' : undefined"
            :icon="isStateIncluded(filter.value) ? 'mdi-check' : undefined"
            @click="toggleStateFilter(filter.value)"
          >
            {{ filter.label }}

            <q-tooltip>{{ filter.description }}</q-tooltip>
          </q-chip>

          <q-btn
            v-if="hasStateFilter"
            flat
            dense
            no-caps
            size="sm"
            label="Alle anzeigen"
            class="toolbar-btn"
            @click="clearStateFilters"
          />
        </div>

        <div class="row q-col-gutter-sm q-mt-sm items-start">
          <div class="col-6 col-sm-4">
            <q-input
              v-if="!weighedMode"
              v-model.number="newGrams"
              type="number"
              min="0"
              step="10"
              outlined
              dense
              hide-bottom-space
              suffix="g"
              label="Menge (essbar)"
            />

            <q-input
              v-else
              :model-value="effectiveGrams"
              type="number"
              outlined
              dense
              readonly
              hide-bottom-space
              suffix="g"
              label="Menge (essbar)"
            />
          </div>

          <div class="col-auto">
            <q-btn
              unelevated
              no-caps
              color="primary"
              icon="mdi-plus"
              label="Hinzufügen"
              class="add-food-btn"
              :disable="!selectedFood || effectiveGrams <= 0"
              @click="addSelectedFood"
            />
          </div>

          <div class="col-auto">
            <q-btn
              flat
              round
              no-caps
              class="toolbar-btn add-food-settings-btn"
              :color="weighedMode ? 'primary' : 'grey-7'"
              icon="mdi-cog-outline"
              aria-label="Portionsoptionen"
            >
              <q-tooltip>
                Portionsoptionen: mit Knochen/Schale gewogen
              </q-tooltip>

              <q-menu anchor="bottom right" self="top right">
                <q-card flat bordered style="min-width: 300px; max-width: 360px;">
                  <q-card-section class="q-gutter-y-sm">
                    <div class="text-subtitle2">
                      Portion
                    </div>

                    <div class="text-caption text-grey-7">
                      Standard ist die essbare Menge. Optional kannst du das
                      Gewicht mit Knochen/Schale und den essbaren Anteil
                      eingeben.
                    </div>

                    <q-toggle
                      :model-value="weighedMode"
                      dense
                      label="Mit Knochen/Schale gewogen"
                      @update:model-value="setWeighedMode"
                    />

                    <template v-if="weighedMode">
                      <q-input
                        v-model.number="weighedGrams"
                        type="number"
                        min="0"
                        step="10"
                        outlined
                        dense
                        hide-bottom-space
                        suffix="g"
                        label="Gewogen (mit Knochen/Schale)"
                      />

                      <q-input
                        v-model.number="edibleShare"
                        type="number"
                        min="1"
                        max="100"
                        step="1"
                        outlined
                        dense
                        hide-bottom-space
                        suffix="%"
                        label="Essbarer Anteil"
                      />

                      <div class="text-caption search-filter-label">
                        = {{ formatNumber(effectiveGrams) }} g essbar
                      </div>
                    </template>
                  </q-card-section>
                </q-card>
              </q-menu>
            </q-btn>
          </div>
        </div>

        <div class="text-caption search-hint q-mt-xs">
          Nährwerte gelten pro 100 g essbarem Anteil.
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
                <span :style="{ color: NUTRIENT_COLORS.calories }">
                  {{ formatEntryNutrient(index, 'calories') }} kcal
                </span> ·
                <span :style="{ color: NUTRIENT_COLORS.carbs }">
                  KH {{ formatEntryNutrient(index, 'carbs') }} g
                </span> ·
                <span :style="{ color: NUTRIENT_COLORS.protein }">
                  P {{ formatEntryNutrient(index, 'protein') }} g
                </span> ·
                <span :style="{ color: NUTRIENT_COLORS.fat }">
                  F {{ formatEntryNutrient(index, 'fat') }} g
                </span>

                <template v-if="entryWeighedLabel(entry)">
                  · {{ entryWeighedLabel(entry) }}
                </template>
              </q-item-label>
            </q-item-section>

            <q-item-section side>
              <div class="row items-center no-wrap">
                <q-btn
                  flat
                  round
                  dense
                  size="sm"
                  :icon="store.isPinned(entry.foodId) ? 'mdi-pin' : 'mdi-pin-outline'"
                  :color="store.isPinned(entry.foodId) ? 'primary' : 'grey-6'"
                  class="toolbar-btn q-mr-xs"
                  @click="toggleEntryPin(entry)"
                >
                  <q-tooltip>
                    {{ store.isPinned(entry.foodId) ? 'Pin entfernen' : 'Anpinnen' }}
                  </q-tooltip>
                </q-btn>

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
import {STATE_FILTERS} from '@/services/nutrition/nutritionSearch'
import {isNumericNutrient} from '@/services/nutrition/nutritionCatalogService'

import DateNavigation from '@/components/general/DateNavigation.vue'
import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
// endregion

// region CONSTANTS
// Anzeige-Metadaten (Label, Farbe, Icon) kommen aus nutritionDefinitions,
// damit Tracker und Statistik dieselben Farben verwenden.
const MACRO_DEFINITIONS = MACRO_SERIES

// Farben der Nährwerte – dieselben Werte wie in der Statistik.
const NUTRIENT_COLORS = Object.freeze(
  Object.fromEntries(
    NUTRIENT_SERIES.map(series => [series.key, series.color])
  )
)

const CALORIE_RING = {
  radius: 84,
  stroke: 16
}

const CALORIE_CIRCUMFERENCE = 2 * Math.PI * CALORIE_RING.radius

// Farben der Zustands-Badges. Die Gruppen kommen aus nutritionSearch,
// damit Filter und Badge dieselbe Einteilung verwenden.
const STATE_BUCKET_COLORS = Object.freeze({
  roh: 'green-7',
  gegart: 'blue-7',
  gebraten: 'orange-8',
  haltbar: 'brown-6',
  sonstige: 'grey-7'
})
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
const searchSelectRef = ref(null)
const searchResults = ref([])
const searchLoading = ref(false)
const selectedFood = ref(null)
const newGrams = ref(100)
const searchQuery = ref('')

// Zustands-Einschlussfilter (leer = alle anzeigen).
const includedStates = ref([])

// Laufende Suchanfrage: ältere Antworten dürfen neuere nicht überschreiben.
let searchRequestId = 0

// Optionale Eingabe "gewogen mit Knochen/Schale". Gerechnet wird immer
// mit der essbaren Menge; die Rohmenge ist nur eine Herkunftsangabe.
const weighedMode = ref(false)
const weighedGrams = ref(0)
const edibleShare = ref(100)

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
/**
 * Menge, mit der gerechnet wird. Im normalen Modus die eingegebene
 * essbare Menge, im "gewogen"-Modus das Ergebnis aus Rohgewicht und
 * essbarem Anteil.
 */
const effectiveGrams = computed(() => {
  if (!weighedMode.value) {
    return toNumber(newGrams.value)
  }

  const share = Math.min(100, toNumber(edibleShare.value))

  return Math.round(toNumber(weighedGrams.value) * share / 100)
})

const hasStateFilter = computed(() => includedStates.value.length > 0)

const emptySearchText = computed(() => {
  if (searchQuery.value.trim() === '') {
    return 'Noch keine Pins - pinne Lebensmittel mit dem Pin-Symbol.'
  }

  if (hasStateFilter.value) {
    return 'Kein Treffer mit den aktiven Zustandsfiltern.'
  }

  return 'Kein Treffer'
})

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
 * Sucht im Katalog-Index und befüllt die Auswahlliste. Eine leere
 * Eingabe zeigt die Pins; ein einzelnes Zeichen wird ignoriert.
 */
function onFilter(query, update) {
  searchQuery.value = query

  runSearch(query).finally(update)
}

/**
 * Führt eine Suche aus. Ältere Antworten werden verworfen, damit
 * schnelles Tippen keine veralteten Treffer anzeigt.
 */
async function runSearch(query) {
  const trimmed = query.trim()

  if (trimmed.length === 1) {
    searchResults.value = []

    return
  }

  const requestId = ++searchRequestId

  searchLoading.value = true

  try {
    const results = await store.searchFoods(trimmed, {
      includeBuckets: includedStates.value
    })

    if (requestId === searchRequestId) {
      searchResults.value = results.slice(0, 40)
    }
  } catch {
    if (requestId === searchRequestId) {
      searchResults.value = []
    }
  } finally {
    if (requestId === searchRequestId) {
      searchLoading.value = false
    }
  }
}

/**
 * QSelect leert sein Eingabefeld beim Verlassen, wenn noch kein
 * Lebensmittel ausgewählt wurde. Für den Ablauf "Suchbegriff eingeben ->
 * Zustandsfilter anklicken -> Suchbegriff weiterverwenden" setzen wir den
 * Text nach dem Reset wieder ein.
 */
function restoreSearchInput(query) {
  if (!searchSelectRef.value || selectedFood.value || query.trim() === '') {
    return
  }

  searchSelectRef.value.updateInputValue(query, true, true)
}

/**
 * Liest den tatsächlich getippten Text direkt aus dem Feld. QSelect
 * aktualisiert sein `filter`-Event erst nach dem Input-Debounce; beim
 * schnellen Wegklicken wäre `searchQuery` sonst noch veraltet.
 */
function getSearchInputValue() {
  const nativeInput = searchSelectRef.value?.$el?.querySelector('input')

  return typeof nativeInput?.value === 'string'
    ? nativeInput.value
    : searchQuery.value
}

/**
 * Der Reset von QSelect läuft in einem eigenen Focusout-Timer. Ein neuer
 * Timer aus dem Blur-Handler läuft danach und stellt den Suchbegriff wieder
 * her, ohne dass der Nutzer das Feld neu tippen muss.
 */
function onSearchBlur() {
  if (selectedFood.value) {
    return
  }

  const query = getSearchInputValue()

  searchQuery.value = query

  if (query.trim() === '') {
    return
  }

  setTimeout(() => {
    if (!selectedFood.value && searchQuery.value === query) {
      restoreSearchInput(query)
    }
  }, 0)
}

/**
 * Beim Fokussieren den Suchbegriff wiederherstellen und bei leerem Feld
 * die Pins anzeigen.
 */
function onSearchFocus() {
  if (searchQuery.value.trim() === '') {
    runSearch('')

    return
  }

  // QSelect öffnet beim Fokus direkt die Trefferliste. Der Text muss
  // vorher wieder im Feld stehen, damit mit demselben Begriff gefiltert
  // wird (inklusive der aktiven Zustandsfilter).
  restoreSearchInput(searchQuery.value)
}

/**
 * Blendet eine Zustandsgruppe ein/aus und sucht sofort neu.
 *
 * Einschlussfilter: Eine Auswahl zeigt NUR diese Gruppen; keine Auswahl
 * zeigt alle. "ohne Angabe" muss also aktiv sein, damit Lebensmittel
 * ohne Zustand sichtbar bleiben.
 */
function toggleStateFilter(bucket) {
  const index = includedStates.value.indexOf(bucket)

  if (index >= 0) {
    includedStates.value.splice(index, 1)
  } else {
    includedStates.value.push(bucket)
  }

  runSearch(searchQuery.value)
}

function clearStateFilters() {
  includedStates.value = []
  runSearch(searchQuery.value)
}

function isStateIncluded(bucket) {
  return includedStates.value.includes(bucket)
}

function stateColor(bucket) {
  return STATE_BUCKET_COLORS[bucket] ?? 'grey-6'
}

/**
 * Pinnt einen Suchtreffer an/ab und sortiert die Liste neu.
 */
function togglePin(food) {
  store.togglePin(food.id)
  runSearch(searchQuery.value)
}

/**
 * Pin aus einer Tagebuchzeile heraus setzen/entfernen.
 */
function toggleEntryPin(entry) {
  store.togglePin(entry.foodId)
  runSearch(searchQuery.value)
}

/**
 * Schaltet zwischen "essbare Menge" und "gewogen mit Knochen/Schale".
 * Beim Ausschalten wird die zuletzt berechnete essbare Menge übernommen.
 */
function setWeighedMode(value) {
  if (value) {
    weighedGrams.value = toNumber(newGrams.value) || 100
    edibleShare.value = 100
  } else {
    newGrams.value = effectiveGrams.value
  }

  weighedMode.value = value
}

/**
 * Legt das gewählte Lebensmittel mit der eingegebenen Menge an.
 */
async function addSelectedFood() {
  const grams = effectiveGrams.value

  if (!selectedFood.value || grams <= 0) {
    return
  }

  const meta = weighedMode.value
    ? {
        weighedGrams: toNumber(weighedGrams.value),
        edibleShare: toNumber(edibleShare.value)
      }
    : {}

  store.addEntry(
    selectedFood.value,
    grams,
    selectedDateKey.value,
    meta
  )

  selectedFood.value = null
  searchQuery.value = ''
  newGrams.value = 100
  weighedMode.value = false
  weighedGrams.value = 0
  edibleShare.value = 100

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
  syncGramsDraft()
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
 * Herkunftsangabe für gewogene Einträge, z. B.
 * "260 g gewogen · 60 % essbar". Leer, wenn keine Angabe vorliegt.
 */
function entryWeighedLabel(entry) {
  if (!entry?.weighedGrams || !entry?.edibleShare || entry.edibleShare >= 100) {
    return ''
  }

  return `${formatNumber(entry.weighedGrams)} g gewogen · ${
    formatNumber(entry.edibleShare)
  } % essbar`
}

/**
 * Nährwert eines Eintrags aus dem Cache, von 100 g auf die eingetragene
 * Menge skaliert. Fehlt der Wert im Katalog, wird null geliefert – so
 * bleibt "keine Angabe" von einer echten Null unterscheidbar.
 */
function entryNutrient(index, key) {
  const entry = entries.value[index]
  const food = foodCache[entry?.foodId]
  const value = food?.n?.[NUTRIENT_CODES[key]]

  return isNumericNutrient(value)
    ? value * (toNumber(entry.grams) / 100)
    : null
}

function formatEntryNutrient(index, key) {
  const value = entryNutrient(index, key)

  return value === null
    ? '–'
    : formatNumber(value)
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

/*
 * Quasar dimensioniert die Elemente standardmäßig unterschiedlich:
 * dense q-input = 40px, normaler q-btn = 2.572em (36px),
 * runder q-btn = 3em (42px). Für die Add-Zeile gleichen wir beide
 * Buttons bewusst an die 40px der Inputs an.
 */
.q-btn.add-food-btn,
.q-btn.add-food-settings-btn {
  min-height: 40px;
}

.q-btn.add-food-settings-btn {
  min-width: 40px;
}

.search-filter-label {
  opacity: 0.6;
}

.search-hint {
  opacity: 0.55;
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
