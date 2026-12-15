<template>
  <div class="library-filter-toolbar">
    <!-- Bibliotheksspezifische Filter (Dauer/Typ, Kategorie, Genre, Tag ...) -->
    <slot name="filters"/>

    <!-- Sortierung -->
    <q-select
      v-if="sortOptions.length"
      class="filter library-filter-sort"
      dense
      outlined
      :model-value="sortModel"
      :options="sortOptions"
      option-label="label"
      option-value="value"
      emit-value
      map-options
      :label="$t('libraryFilter.sortBy')"
      options-dense
      behavior="menu"
      @update:model-value="value => emit('update:sort', value)"
    >
      <template #option="scope">
        <q-item v-bind="scope.itemProps">
          <q-item-section>
            <div class="row items-center no-wrap q-gutter-xs">
              <span>{{ scope.opt.label }}</span>
              <q-badge
                v-if="defaultSort && scope.opt.value === defaultSort"
                outline
                color="primary"
                class="library-filter-default-badge"
                :label="$t('libraryFilter.default')"
              />
            </div>
          </q-item-section>
        </q-item>
      </template>
    </q-select>

    <BtnWrapper
      v-if="sortOptions.length"
      class="filter-icon-btn adjacent-filter-btn"
      color="grey-7"
      :icon="sortDirection === 'asc' ? 'mdi-sort-ascending' : 'mdi-sort-descending'"
      :disable="sortDirectionDisabled"
      :aria-label="sortDirection === 'asc'
        ? $t('libraryFilter.ascending')
        : $t('libraryFilter.descending')"
      @click="toggleSortDirection"
    >
      <q-tooltip>
        {{ sortDirection === 'asc'
          ? $t('libraryFilter.ascending')
          : $t('libraryFilter.descending') }}
      </q-tooltip>
    </BtnWrapper>

    <!-- Filter zurücksetzen -->
    <BtnWrapper
      icon="mdi-filter-remove-outline"
      color="grey-7"
      :size="$q.screen.lt.sm ? 32 : 36"
      class="filter-icon-btn adjacent-filter-btn"
      :aria-label="$t('libraryFilter.resetAll')"
      @click="emit('reset')"
    >
      <q-tooltip>{{ $t('libraryFilter.resetAll') }}</q-tooltip>
    </BtnWrapper>

    <!-- Suche -->
    <FileSearchInput
      v-if="searchable && searchOpen"
      ref="searchInputRef"
      v-model="searchValue"
      :types="searchTypes"
      class="filter search-input"
      :icon="searchIcon"
      :debounce-ms="searchDebounceMs"
      hide-bottom-space
      :placeholder="searchPlaceholder"
      :aria-label="searchPlaceholder"
      @select="result => emit('search-select', result)"
      @keyup.enter="emit('search-enter')"
      @keyup.esc="closeSearch"
    />
  </div>
</template>

<script setup>
import {computed, nextTick, ref, watch} from 'vue'
import {useQuasar} from 'quasar'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import FileSearchInput from '@/components/files/FileSearchInput.vue'

const props = defineProps({
  sortOptions: {
    type: Array,
    default: () => []
  },
  sort: {
    type: String,
    default: ''
  },
  defaultSort: {
    type: String,
    default: ''
  },
  sortDirection: {
    type: String,
    default: 'desc'
  },
  sortDirectionDisabled: {
    type: Boolean,
    default: false
  },
  searchable: {
    type: Boolean,
    default: false
  },
  search: {
    type: String,
    default: ''
  },
  searchOpen: {
    type: Boolean,
    default: false
  },
  searchTypes: {
    type: Array,
    default: null
  },
  searchIcon: {
    type: String,
    default: 'search'
  },
  searchPlaceholder: {
    type: String,
    default: ''
  },
  searchDebounceMs: {
    type: Number,
    default: 160
  }
})

const emit = defineEmits([
  'update:sort',
  'update:sortDirection',
  'update:search',
  'update:searchOpen',
  'search-select',
  'search-enter',
  'reset'
])

const $q = useQuasar()
const searchInputRef = ref(null)

const sortModel = computed(() => props.sort)
const sortDirection = computed(() => props.sortDirection)

const searchValue = computed({
  get: () => props.search ?? '',
  set: value => emit('update:search', value ?? '')
})

function toggleSortDirection() {
  if (sortDirection.value === 'asc') {
    emit('update:sortDirection', 'desc')
    return
  }

  emit('update:sortDirection', 'asc')
}

function closeSearch() {
  emit('update:search', '')
  emit('update:searchOpen', false)
}

watch(
  () => props.searchOpen,
  async open => {
    if (!open) {
      return
    }

    await nextTick()
    searchInputRef.value?.focus?.()
    await nextTick()
    searchInputRef.value?.scrollIntoView?.()
  }
)
</script>

<style scoped lang="scss">
.library-filter-toolbar {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 8px;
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

@media (max-width: 599px) {
  .search-input {
    width: 150px;
  }
}

.adjacent-filter-btn + .adjacent-filter-btn {
  margin-left: -8px;
}

.library-filter-default-badge {
  padding: 1px 5px;
  font-size: 9px;
  line-height: 1.2;
}

@media (max-width: 599px) {
  .filter-icon-btn {
    width: 32px !important;
    height: 32px !important;
    min-width: 32px !important;
    min-height: 32px !important;
    padding: 0 !important;
  }
}
</style>

<style>
/* Slot-Inhalte der Filter-Toolbar bleiben einzeilig und fix breit. */
.library-filter-toolbar > * {
  flex: 0 0 auto;
}
</style>
