<template>
  <div class="food-picker">
    <q-select
      ref="selectRef"
      v-model="selected"
      :options="results"
      :loading="loading"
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
      :label="label || $t('nutrition.foodPicker.searchLabel')"
      class="food-picker__search"
      @filter="onFilter"
      @focus="onFocus"
    >
      <template #no-option>
        <q-item>
          <q-item-section class="text-grey">
            {{ emptyText }}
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

              <q-badge
                v-else-if="scope.opt.type === 'custom'"
                color="primary"
                :label="$t('nutrition.page.customBadge')"
              />
            </q-item-label>
          </q-item-section>

          <q-item-section side>
            <div class="row items-center no-wrap">
              <q-chip
                v-if="scope.opt.recent"
                dense
                square
                icon="mdi-history"
                :label="$t('nutrition.page.recently')"
                color="grey-7"
                text-color="white"
                class="option-recent-chip"
              >
                <q-tooltip>{{ $t('nutrition.page.recentlyTooltip') }}</q-tooltip>
              </q-chip>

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
                  {{ scope.opt.pinned ? $t('nutrition.page.removePin') : $t('nutrition.page.pin') }}
                </q-tooltip>
              </q-btn>
            </div>
          </q-item-section>
        </q-item>
      </template>
    </q-select>

    <div class="row items-center q-mt-sm q-gutter-none">
      <span class="text-caption food-picker__filter-label">
        {{ $t('nutrition.foodPicker.stateFilter') }}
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
        {{ stateFilterLabel(filter.value) }}

        <q-tooltip>{{ stateFilterDescription(filter.value) }}</q-tooltip>
      </q-chip>

      <q-btn
        v-if="includedStates.length > 0"
        flat
        dense
        no-caps
        size="sm"
        :label="$t('nutrition.page.showAll')"
        class="toolbar-btn"
        @click="clearStateFilters"
      />
    </div>

    <div class="row q-col-gutter-sm q-mt-sm items-start">
      <div class="col-6 col-sm-4">
        <q-input
          v-model.number="grams"
          type="number"
          min="0"
          step="10"
          outlined
          dense
          hide-bottom-space
          suffix="g"
          :label="gramsLabel || $t('nutrition.page.amountEdible')"
        />
      </div>

      <div class="col-auto">
        <q-btn
          unelevated
          no-caps
          color="primary"
          icon="mdi-plus"
          :label="addLabel || $t('nutrition.page.add')"
          class="food-picker__add-btn"
          :disable="!selected || toNumber(grams) <= 0"
          @click="add"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import {computed, ref} from 'vue'
import {useI18n} from 'vue-i18n'

import {STATE_BUCKET_COLORS} from '@/stores/nutrition/nutritionDefinitions'
import {useStoreNutrition} from '@/stores/nutrition/storeNutrition'
import {STATE_FILTERS} from '@/services/nutrition/nutritionSearch'
import {parseNutritionSearchInput} from '@/services/nutrition/nutritionSearchInput'

const {t} = useI18n()

defineProps({
  label: {
    type: String,
    default: ''
  },
  gramsLabel: {
    type: String,
    default: ''
  },
  addLabel: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['add'])

const store = useStoreNutrition()

const selectRef = ref(null)
const selected = ref(null)
const grams = ref(100)
const searchQuery = ref('')
const results = ref([])
const loading = ref(false)
const includedStates = ref([])

let requestId = 0

const emptyText = computed(() => (
  searchQuery.value.trim() === ''
    ? t('nutrition.page.noResults')
    : t('nutrition.foodPicker.noFoodFound')
))

function stateFilterLabel(value) {
  return t(`nutrition.stateFilters.${value}.label`)
}

function stateFilterDescription(value) {
  return t(`nutrition.stateFilters.${value}.description`)
}

function onFilter(query, update) {
  searchQuery.value = query

  const {amount} = parseNutritionSearchInput(query)

  if (amount !== null) {
    grams.value = amount
  }

  runSearch(query).finally(update)
}

async function runSearch(query) {
  const trimmed = parseNutritionSearchInput(query).query.trim()

  if (trimmed.length === 1) {
    results.value = []
    return
  }

  const currentRequest = ++requestId
  loading.value = true

  try {
    const found = await store.searchFoods(trimmed, {
      includeBuckets: includedStates.value,
      onPartial: partial => {
        if (currentRequest === requestId) {
          results.value = partial.slice(0, 40)
        }
      }
    })

    if (currentRequest === requestId) {
      results.value = found.slice(0, 40)
    }
  } catch {
    if (currentRequest === requestId) {
      results.value = []
    }
  } finally {
    if (currentRequest === requestId) {
      loading.value = false
    }
  }
}

function onFocus() {
  if (searchQuery.value.trim() === '') {
    runSearch('')
  }
}

function add() {
  const foodId = selected.value
  const amount = toNumber(grams.value)

  if (!foodId || amount <= 0) {
    return
  }

  const food = results.value.find(option => option.id === foodId) ?? null

  emit('add', {foodId, grams: amount, food})
  selected.value = null
  searchQuery.value = ''
  grams.value = 100
  selectRef.value?.updateInputValue('', true, true)
  runSearch('')
}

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

function togglePin(food) {
  store.togglePin(food.id)
  runSearch(searchQuery.value)
}

function stateColor(bucket) {
  return STATE_BUCKET_COLORS[bucket] ?? 'grey-7'
}

function toNumber(value, fallback = 0) {
  const parsed = Number(value)

  return Number.isFinite(parsed)
    ? Math.max(0, parsed)
    : fallback
}
</script>

<style scoped lang="scss">
.food-picker {
  width: 100%;
}

.food-picker__search {
  max-width: 480px;
}

.food-picker__filter-label {
  margin-right: 4px;
  opacity: 0.6;
}

.food-picker__add-btn {
  min-height: 40px;
}

.option-recent-chip {
  height: 18px;
  min-height: 18px;
  margin: 0 4px 0 0;
  padding: 0 6px;
  font-size: 0.62rem;
  letter-spacing: 0.02em;
}
</style>
