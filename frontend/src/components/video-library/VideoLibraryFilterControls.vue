<template>
  <!-- COMBINED FILTER: DURATION + TYPE -->
  <LibraryFilterField
    class="filter filter-duration-type-input"
    :measure="[$t('videoLibraryFilter.durationType'), filterSummary]"
    :reserve-right="48"
  >
    <q-input
      :model-value="filterSummary"
      dense
      outlined
      readonly
      :label="$t('videoLibraryFilter.durationType')"
      class="combined-filter-input cursor-pointer"
    >
      <template #append>
        <q-icon
          name="arrow_drop_down"
          class="cursor-pointer dropdown-icon"
          :class="{'rotate-180': filterMenu}"
        />
      </template>

      <q-menu
        v-model="filterMenu"
        anchor="bottom left"
        self="top left"
        fit
      >
        <q-card style="min-width: 280px; max-width: 90vw">
          <!-- TYPE CHECKBOXES: eine Zeile, gleichmäßig verteilt -->
          <q-card-section class="q-py-sm">
            <div class="video-filter-types-row q-mb-xs">
              <q-checkbox
                v-for="option in typeOptions"
                :key="option.value"
                :model-value="typeSelection.includes(option.value)"
                :label="$t(option.labelKey)"
                dense
                class="video-filter-type-checkbox"
                @update:model-value="checked => toggleType(option.value, checked)"
              />
            </div>
          </q-card-section>

          <q-separator/>

          <!-- DURATION RANGE -->
          <q-card-section class="q-py-sm">
            <div class="row items-center justify-between q-mb-xs">
              <div class="text-subtitle2">
                {{ $t('videoLibraryFilter.duration') }}
              </div>

              <div class="text-body2">
                {{ durationRange.min }}–{{
                  durationRange.max === 180 ? '180+' : durationRange.max
                }} min
              </div>
            </div>

            <q-range
              v-model="durationRange"
              :min="0"
              :max="180"
              :step="5"
              class="video-filter-range"
            />

            <div class="row justify-between text-caption text-grey q-mt-xs">
              <span>0 min</span>
              <span>180+ min</span>
            </div>
          </q-card-section>

          <q-separator/>

          <q-card-actions align="right">
            <q-btn
              flat
              :label="$t('videoLibraryFilter.reset')"
              @click="resetCombinedFilter"
            />
            <q-btn
              flat
              color="primary"
              :label="$t('videoLibraryFilter.done')"
              v-close-popup
            />
          </q-card-actions>
        </q-card>
      </q-menu>
    </q-input>
  </LibraryFilterField>

  <!-- FILTER: CATEGORY -->
  <LibraryFilterField
    class="filter library-filter-category"
    :measure="[$t('videoLibraryFilter.category'), selection || '']"
  >
    <q-select
      v-model="selection"
      class="filter library-filter-category"
      dense
      outlined
      :options="filterCategoryOptions"
      option-label="label"
      option-value="value"
      emit-value
      map-options
      :label="$t('videoLibraryFilter.category')"
      options-dense
      behavior="menu"
    >
      <template #option="scope">
        <q-item v-bind="scope.itemProps">
          <q-item-section>
            <div class="row items-center no-wrap q-gutter-xs">
              <span>{{ scope.opt.label }}</span>
              <q-badge
                v-if="scope.opt.value === defaultCategoryOption"
                outline
                color="primary"
                class="video-filter-default-badge"
                :label="$t('libraryFilter.default')"
              />
            </div>
          </q-item-section>
        </q-item>
      </template>
    </q-select>
  </LibraryFilterField>

  <!-- FILTER: RATING (Stern-Menü) -->
  <LibraryRatingFilterButton
    :model-value="ratingFilter"
    @update:model-value="emit('update:ratingFilter', $event)"
  />
</template>

<script setup>
import {computed, ref} from 'vue'
import {i18n} from '@/boot/i18n'

import LibraryFilterField from '@/components/library/LibraryFilterField.vue'
import LibraryRatingFilterButton from '@/components/library/LibraryRatingFilterButton.vue'
import {useStoreVideoLibrary} from '@/stores/workout/storeVideoLibrary'
import {useStoreConfig} from '@/stores/storeConfig'
import {videoCategories} from '@/data/workout/videoCategories'
import {
  VIDEO_FILTER_DEFAULTS,
  normalizeConfiguredDefaultCategory
} from '@/utils/videoLibraryFilters'

defineProps({
  ratingFilter: {
    type: [Number, String],
    default: 0
  }
})

const emit = defineEmits(['update:ratingFilter'])

const storeVideoLibrary = useStoreVideoLibrary()
const configStore = useStoreConfig()
const t = i18n.global.t

const filterMenu = ref(false)

const durationRange = computed({
  get: () => storeVideoLibrary.durationRange,
  set: value => storeVideoLibrary.setDurationRange(value)
})

const typeSelection = computed({
  get: () => storeVideoLibrary.selectedType,
  set: value => storeVideoLibrary.setSelectedType(value)
})

const typeOptions = [
  {labelKey: 'videoLibraryFilter.typeBit', value: 'bit'},
  {labelKey: 'videoLibraryFilter.typeShort', value: 'short'},
  {labelKey: 'videoLibraryFilter.typeVideo', value: 'video'}
]

// Kompakte Kürzel im aktiven Filter-Label (B/S/V statt Bits/Shorts/Videos).
const TYPE_SHORT_LABELS = {
  bit: 'B',
  short: 'S',
  video: 'V'
}

const selectedTypeLabel = computed(() => {
  const selected = typeSelection.value

  if (!selected || selected.length === 0) {
    return t('videoLibraryFilter.all')
  }

  const labels = typeOptions
    .filter(option => selected.includes(option.value))
    .map(option => TYPE_SHORT_LABELS[option.value])
    .join('/')

  return labels || t('videoLibraryFilter.all')
})

const filterSummary = computed(() => {
  const {min, max} = durationRange.value
  const maxLabel = max === 180 ? '180+' : max

  return `${selectedTypeLabel.value} · ${min}–${maxLabel} min`
})

const selection = computed({
  get: () => storeVideoLibrary.selectedCategory,
  set: value => storeVideoLibrary.setSelectedCategory(value)
})

const filterCategoryOptions = [
  {label: 'ALL', value: 'ALL'},
  ...videoCategories.map(category => ({
    label: category,
    value: category
  }))
]

const defaultCategoryOption = computed(() =>
  normalizeConfiguredDefaultCategory(
    configStore.settings.videoLibraryDefaultCategory
  )
)

function toggleType(value, checked) {
  if (checked) {
    if (!typeSelection.value.includes(value)) {
      typeSelection.value = [...typeSelection.value, value]
    }
    return
  }

  typeSelection.value = typeSelection.value.filter(type => type !== value)
}

function resetCombinedFilter() {
  typeSelection.value = [...VIDEO_FILTER_DEFAULTS.types]
  durationRange.value = {...VIDEO_FILTER_DEFAULTS.durationRange}
}
</script>

<style scoped lang="scss">
.combined-filter-input {
  :deep(input) {
    cursor: pointer !important;
  }

  &.q-field--outlined.q-field--readonly {
    :deep(.q-field__control:before) {
      border-style: solid !important;
    }
  }
}

.video-filter-types-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
}

.video-filter-type-checkbox {
  margin: 0;
  padding: 0;
  font-size: 12px;
}

.video-filter-type-checkbox :deep(.q-checkbox__label) {
  white-space: nowrap;
  font-size: 12px;
}

.video-filter-range {
  margin: 0;
}

.dropdown-icon {
  transition: transform 0.28s;
}

.rotate-180 {
  transform: rotate(180deg);
}

.video-filter-default-badge {
  padding: 1px 5px;
  font-size: 9px;
  line-height: 1.2;
}
</style>
