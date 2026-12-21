<template>
  <div class="library-filter-toolbar">
    <!-- Bibliotheksspezifische Filter (Dauer/Typ, Kategorie, Genre, Tag ...) -->
    <slot name="filters"/>

    <!-- Sortierung -->
    <LibraryFilterField
      v-if="sortOptions.length"
      :measure="[$t('libraryFilter.sortBy'), selectedSortLabel]"
      :min-width="fieldMinWidth"
      :max-width="fieldMaxWidth"
    >
      <q-select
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
    </LibraryFilterField>

    <BtnWrapper
      v-if="sortOptions.length"
      class="filter-icon-btn adjacent-filter-btn"
      color="grey-7"
      :icon="sortDirection === 'asc' ? 'mdi-sort-ascending' : 'mdi-sort-descending'"
      :disable="sortDirectionDisabled"
      square
      radius="6"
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
      square
      radius="6"
      :aria-label="$t('libraryFilter.resetAll')"
      @click="emit('reset')"
    >
      <q-tooltip>{{ $t('libraryFilter.resetAll') }}</q-tooltip>
    </BtnWrapper>
  </div>
</template>

<script setup>
import {computed} from 'vue'
import {useQuasar} from 'quasar'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import LibraryFilterField from '@/components/library/LibraryFilterField.vue'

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
  fieldMinWidth: {
    type: Number,
    default: 120
  },
  fieldMaxWidth: {
    type: Number,
    default: 320
  }
})

const emit = defineEmits([
  'update:sort',
  'update:sortDirection',
  'reset'
])

const $q = useQuasar()

const sortModel = computed(() => props.sort)
const sortDirection = computed(() => props.sortDirection)

const selectedSortLabel = computed(() => {
  const match = props.sortOptions.find(option => (
    typeof option === 'object'
      ? option.value === sortModel.value
      : option === sortModel.value
  ))

  if (match == null) {
    return sortModel.value || ''
  }

  return typeof match === 'object'
    ? String(match.label ?? match.value ?? '')
    : String(match)
})

function toggleSortDirection() {
  if (sortDirection.value === 'asc') {
    emit('update:sortDirection', 'desc')
    return
  }

  emit('update:sortDirection', 'asc')
}
</script>

<style scoped lang="scss">
.library-filter-toolbar {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 8px;
  flex: 0 0 auto;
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
