<template>
  <div class="filters">

    <!-- COMBINED FILTER: DURATION + TYPE -->
    <div class="filter filter-duration-type-input">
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
            :class="{ 'rotate-180': filterMenu }"
          />
        </template>

        <q-menu
          v-model="filterMenu"
          anchor="bottom left"
          self="top left"
          fit
        >
          <q-card style="min-width: 280px; max-width: 90vw">
            <!-- TYPE CHECKBOXES -->
            <q-card-section class="q-pb-sm">
              <div class="text-subtitle2 q-mb-sm">
                {{ $t('videoLibraryFilter.typesTitle') }}
              </div>

              <q-checkbox
                v-for="option in typeOptions"
                :key="option.value"
                :model-value="typeSelection.includes(option.value)"
                :label="$t(option.labelKey)"
                dense
                class="full-width"
                @update:model-value="
              checked => toggleType(option.value, checked)
            "
              />
            </q-card-section>

            <q-separator/>

            <!-- DURATION RANGE -->
            <q-card-section>
              <div class="row items-center justify-between q-mb-md">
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
              />

              <div class="row justify-between text-caption text-grey q-mt-sm">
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
    </div>

    <!-- FILTER: CATEGORY -->
    <q-select
      class="filter"
      dense
      outlined
      v-model="selection"
      :options="filterCategoryOptions"
      option-label="label"
      option-value="value"
      emit-value
      map-options
      :label="$t('videoLibraryFilter.category')"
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
                label="Default"
              />
            </div>
          </q-item-section>
        </q-item>
      </template>
    </q-select>

    <!-- FILTER: SORT OPTIONS -->
    <q-select
      class="filter"
      dense
      outlined
      v-model="sortSelection"
      :options="sortOptions"
      option-label="label"
      option-value="value"
      emit-value
      map-options
      :label="$t('videoLibraryFilter.sortBy')"
      behavior="menu"
    >
      <template #option="scope">
        <q-item v-bind="scope.itemProps">
          <q-item-section>
            <div class="row items-center no-wrap q-gutter-xs">
              <span>{{ scope.opt.label }}</span>
              <q-badge
                v-if="scope.opt.value === defaultSortOption"
                outline
                color="primary"
                class="video-filter-default-badge"
                label="Default"
              />
            </div>
          </q-item-section>
        </q-item>
      </template>
    </q-select>

    <!-- SORT DIRECTION direkt am Sort-select (statt in der Aktionsgruppe) -->
    <q-btn
      v-if="inlineSortDirection"
      flat
      round
      class="toolbar-btn filter-icon-btn"
      :icon="sortDirection === 'asc' ? 'mdi-sort-ascending' : 'mdi-sort-descending'"
      @click="toggleSortDirection"
    >
        <q-tooltip>
          {{ sortDirection === 'asc'
            ? $t('videoLibraryFilter.ascending')
            : $t('videoLibraryFilter.descending') }}
        </q-tooltip>
    </q-btn>

    <!-- FILTER: LOCAL VIDEOS ONLY -->
    <template v-if="!hideActions">
      <q-btn
        flat
        round
        class="toolbar-btn adjacent-filter-btn filter-icon-btn"
        :icon="localVideosOnly ? 'mdi-cloud-off-outline' : 'mdi-cloud-outline'"
        :color="localVideosOnly ? 'primary' : 'grey-7'"
        @click="toggleLocalVideosOnly"
      >
        <q-tooltip>
          {{
            localVideosOnly
              ? $t('videoLibraryFilter.showAll')
              : $t('videoLibraryFilter.onlyLocal')
          }}
        </q-tooltip>
      </q-btn>

      <!-- FILTER: SORT DIRECTION (nicht doppelt, wenn inline gerendert) -->
      <q-btn
        v-if="!inlineSortDirection"
        flat
        round
        class="toolbar-btn adjacent-filter-btn filter-icon-btn"
        :icon="sortDirection === 'asc' ? 'mdi-sort-ascending' : 'mdi-sort-descending'"
        @click="toggleSortDirection"
      >
        <q-tooltip>
          {{ sortDirection === 'asc' ? 'Ascending' : 'Descending' }}
        </q-tooltip>
      </q-btn>

      <!-- FILTER: RESET ALL -->
      <BtnWrapper
        icon="mdi-filter-remove-outline"
        :size="$q.screen.lt.sm ? 32 : 36"
        class="filter-icon-btn adjacent-filter-btn"
        :aria-label="$t('videoLibraryFilter.resetAll')"
        @click="resetAllFilters"
      >
        <q-tooltip>{{ $t('videoLibraryFilter.resetAll') }}</q-tooltip>
      </BtnWrapper>
    </template>

    <!-- SEARCH -->
    <template v-if="searchable">
      <FileSearchInput
        v-if="searchOpen"
        ref="searchInputRef"
        v-model="searchValue"
        :types="['video']"
        class="filter search-input"
        :placeholder="$t('videoLibraryFilter.searchPlaceholder')"
        @keyup.esc="closeSearch"
      />

      <q-btn
        v-if="!hideActions"
        flat
        round
        class="toolbar-btn adjacent-filter-btn filter-icon-btn"
        :icon="searchOpen ? 'close' : 'search'"
        :color="searchOpen || searchValue ? 'primary' : 'grey-7'"
        @click="toggleSearch"
      >
        <q-tooltip>
          {{ searchOpen
            ? $t('videoLibraryFilter.closeSearch')
            : $t('videoLibraryFilter.search') }}
        </q-tooltip>
      </q-btn>
    </template>

  </div>
</template>

<script setup>
import {computed, nextTick, ref} from "vue";
import {useQuasar} from 'quasar'
import BtnWrapper from '@/components/button/BtnWrapper.vue'
import FileSearchInput from '@/components/files/FileSearchInput.vue'
import {i18n} from '@/boot/i18n'
import {useStoreVideoLibrary} from "@/stores/workout/storeVideoLibrary";
import {useStoreConfig} from '@/stores/storeConfig'
import {videoCategories} from '@/data/workout/videoCategories';

// region PROPS / EMITS
const props = defineProps({
  searchable: {
    type: Boolean,
    default: false
  },
  search: {
    type: String,
    default: ''
  },
  // Aktionen (lokal/Sortierung/Suche) sitzen außerhalb (z. B. Section-Header).
  hideActions: {
    type: Boolean,
    default: false
  },
  // Sortierrichtung direkt rechts am „Sort by“-Select statt in der
  // Aktionsgruppe (Workout Builder).
  inlineSortDirection: {
    type: Boolean,
    default: false
  },
  // Kontrolle des Suchfelds von außen (null = intern).
  searchOpen: {
    type: Boolean,
    default: null
  }
})

const emit = defineEmits(['update:search', 'update:searchOpen', 'reset'])

// endregion

// region VARIABLES

// stores
const $q = useQuasar()
const storeVideoLibrary = useStoreVideoLibrary()
const configStore = useStoreConfig()

// script translations
const t = i18n.global.t

// search
const localSearchOpen = ref(false)
const searchInputRef = ref(null)

const searchOpen = computed({
  get: () => props.searchOpen ?? localSearchOpen.value,
  set: value => {
    localSearchOpen.value = value
    emit('update:searchOpen', value)
  }
})

const searchValue = computed({
  get: () => props.search ?? '',
  set: value => emit('update:search', value ?? '')
})

// Combined filter: duration + type
const filterMenu = ref(false) // Open / close the combined filter menu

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

// type label mapping
const selectedTypeLabel = computed(() => {
  const selected = typeSelection.value

  if (!selected || selected.length === 0) {
    return t('videoLibraryFilter.all')
  }

  const allSelected = typeOptions.every(
    option => selected.includes(option.value)
  )

  if (allSelected) {
    return t('videoLibraryFilter.all')
  }

  return typeOptions
  .filter(option => selected.includes(option.value))
  .map(option => t(option.labelKey))
  .join(', ')
})

// Summary duration + type
const filterSummary = computed(() => {
  const {min, max} = durationRange.value
  const maxLabel = max === 180 ? '180+' : max

  return `${min}–${maxLabel} min · ${selectedTypeLabel.value}`
})

// Filter: category
const selection = computed({
  get: () => storeVideoLibrary.selectedCategory,
  set: value => storeVideoLibrary.setSelectedCategory(value)
})

const categoryOptions = videoCategories

const filterCategoryOptions = [
  {label: 'ALL', value: 'ALL'},
  ...categoryOptions.map(category => ({
    label: category,
    value: category
  }))
]

const defaultCategoryOption = computed(() => {
  const configured = configStore.settings.videoLibraryDefaultCategory

  if (
    !configured ||
    configured === 'auto' ||
    configured === 'ALL'
  ) {
    return 'ALL'
  }

  return videoCategories.includes(configured) ? configured : 'ALL'
})

// Filter: sort options
const sortSelection = computed({
  get: () => storeVideoLibrary.selectedSort,
  set: value => storeVideoLibrary.setSelectedSort(value)
})

const defaultSortOption = 'Category'

const sortOptions = [
  {label: 'Name', value: 'Name'},
  {label: 'Duration', value: 'Duration'},
  {label: 'Recently added', value: 'Recently added'},
  {label: 'Last used', value: 'Last used'},
  {label: 'Category', value: 'Category'},
  {label: 'Type', value: 'Type'}
]

// Filter: local videos only
const localVideosOnly = computed({
  get: () => storeVideoLibrary.localVideosOnly,
  set: value => storeVideoLibrary.setLocalVideosOnly(value)
})

function toggleLocalVideosOnly() {
  localVideosOnly.value = !localVideosOnly.value
}

// Filter: sort direction
const sortDirection = computed({
  get: () => storeVideoLibrary.sortDirection,
  set: value => storeVideoLibrary.setSortDirection(value)
})

// endregion

// region LIFECYCLE HOOKS
//
//
//
// endregion

// region FUNCTIONS
/**
 * Toggle one type without replacing the other selections
 */
function toggleType(value, checked) {
  if (checked) {
    if (!typeSelection.value.includes(value)) {
      typeSelection.value = [...typeSelection.value, value]
    }
  } else {
    typeSelection.value = typeSelection.value.filter(
      type => type !== value
    )
  }
}

/**
 * Reset both parts of the filter
 */
function resetCombinedFilter() {
  typeSelection.value = ['short', 'video']

  durationRange.value = {
    min: 0,
    max: 180
  }
}

function resetAllFilters() {
  typeSelection.value = ['short', 'video']
  durationRange.value = {
    min: 0,
    max: 180
  }
  selection.value = defaultCategoryOption.value
  sortSelection.value = defaultSortOption
  sortDirection.value = 'desc'
  localVideosOnly.value = false
  emit('reset')
}

/**
 * Switch sort direction of videos list
 */
function toggleSortDirection() {
  sortDirection.value =
    sortDirection.value === 'asc'
      ? 'desc'
      : 'asc'
}

/**
 * Open the search input and focus it.
 * Closing also clears the query so the list resets.
 */
async function toggleSearch() {
  if (searchOpen.value) {
    closeSearch()
    return
  }

  searchOpen.value = true
  await nextTick()
  searchInputRef.value?.focus()
}

function closeSearch() {
  searchValue.value = ''
  searchOpen.value = false
}
</script>

<style scoped lang="scss">
// SORT OPTIONS / FILTERS
.filters {
  display: flex;
  flex-wrap: nowrap;
  gap: 8px;
  min-width: 0;
  width: 100%;
  overflow-x: auto;
}

.filter {
  flex: 0 0 auto;
}

.search-input {
  width: 220px;
}

@media (max-width: 767px) {
  .search-input {
    width: 170px;
  }
}

@media (min-width: 768px) {
  .filters {
    justify-content: flex-end;
  }
}

@media (max-width: 767px) {
  .filters {
    justify-content: flex-start;
    scrollbar-width: none;
  }

  .filters::-webkit-scrollbar {
    display: none;
  }
}

.adjacent-filter-btn + .adjacent-filter-btn {
  margin-left: -8px;
}

.video-filter-default-badge {
  padding: 1px 5px;
  font-size: 9px;
  line-height: 1.2;
}

// Kompakt nur auf schmalen Screens (Android/Handy), Desktop normal.
@media (max-width: 599px) {
  .filter-icon-btn {
    width: 32px;
    height: 32px;
    min-width: 32px;
    min-height: 32px;
    padding: 0;
  }
}

// TYPE / DURATION FILTER
.filter-duration-type-input {
  min-width: 150px;
  max-width: 220px;
}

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

.dropdown-icon {
  transition: transform 0.28s;
}

.rotate-180 {
  transform: rotate(180deg);
}
</style>
