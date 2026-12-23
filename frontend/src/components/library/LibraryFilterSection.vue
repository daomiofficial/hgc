<template>
  <q-card-section
    class="library-filter-section"
    :class="{
      'q-py-none': !expanded,
      'library-filter-section--flush': flush
    }"
  >
    <div
      class="library-filter-row"
      :class="{'library-filter-row--collapsed': !expanded}"
    >
      <BtnWrapper
        class="library-filter-head-toggle toolbar-btn"
        :icon="expanded ? 'mdi-chevron-left' : 'mdi-chevron-right'"
        icon-size="24px"
        :aria-expanded="expanded"
        :aria-label="expanded
          ? $t('libraryFilter.collapse')
          : $t('libraryFilter.expand')"
        @click="emit('update:expanded', !expanded)"
      >
        <template #label>
          <span class="q-ml-xs">{{ $t('libraryFilter.label') }}</span>
          <span
            v-if="!expanded && summary"
            class="library-filter-active-summary q-ml-xs"
          >
            {{ summary }}
          </span>
        </template>

        <q-tooltip :delay="300">
          {{ expanded
            ? $t('libraryFilter.collapse')
            : $t('libraryFilter.expand') }}
        </q-tooltip>
      </BtnWrapper>

      <div
        v-show="expanded"
        ref="controlsRef"
        class="library-filter-row__controls"
      >
        <!-- Suche + Cloud direkt vor den Filter-Inputs, gesamte Zeile rechtsbündig. -->
        <div
          v-if="searchable || showLocalOnly"
          class="library-filter-row__head-actions"
        >
          <BtnWrapper
            v-if="searchable"
            class="library-filter-head-action toolbar-btn"
            :class="{'library-filter-head-action--active-search': searchActive}"
            :icon="searchActive ? 'mdi-text-search' : 'search'"
            icon-size="24px"
            :color="searchActive || searchOpen ? 'primary' : 'grey-7'"
            :aria-label="$t('libraryFilter.search')"
            @click="toggleSearch"
          >
            <q-tooltip>
              {{ searchOpen
                ? $t('libraryFilter.closeSearch')
                : $t('libraryFilter.openSearch') }}
            </q-tooltip>

            <QMenuWrapper
              v-model="searchMenuOpen"
              no-parent-event
              :show-header="false"
              anchor="bottom left"
              self="top left"
              @show="focusSearchInput"
            >
              <div class="library-filter-search-popup">
                <FileSearchInput
                  ref="searchInputRef"
                  v-model="searchValue"
                  :types="searchTypes"
                  class="library-filter-search-input"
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
            </QMenuWrapper>
          </BtnWrapper>

          <BtnWrapper
            v-if="showLocalOnly"
            class="library-filter-head-action toolbar-btn"
            :icon="localOnly ? 'mdi-cloud-off-outline' : 'mdi-cloud-outline'"
            icon-size="24px"
            :color="localOnly ? 'primary' : 'grey-7'"
            :aria-label="$t('libraryFilter.onlyLocal')"
            @click="emit('update:localOnly', !localOnly)"
          >
            <q-tooltip>
              {{
                localOnly
                  ? $t('libraryFilter.showAll')
                  : $t('libraryFilter.onlyLocal')
              }}
            </q-tooltip>
          </BtnWrapper>
        </div>

        <slot/>
      </div>

      <div
        v-if="expanded && $slots.actions"
        class="library-filter-row__actions"
      >
        <slot name="actions"/>
      </div>
    </div>
  </q-card-section>
</template>

<script setup>
import {computed, nextTick, ref, watch} from 'vue'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import FileSearchInput from '@/components/files/FileSearchInput.vue'
import QMenuWrapper from '@/components/general/QMenuWrapper.vue'

const props = defineProps({
  expanded: {
    type: Boolean,
    default: true
  },
  summary: {
    type: String,
    default: ''
  },
  showLocalOnly: {
    type: Boolean,
    default: false
  },
  localOnly: {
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
  },
  flush: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits([
  'update:expanded',
  'update:localOnly',
  'update:search',
  'update:searchOpen',
  'search-select',
  'search-enter'
])

const controlsRef = ref(null)
const searchInputRef = ref(null)

const searchActive = computed(
  () => Boolean(String(props.search || '').trim())
)

const searchValue = computed({
  get: () => props.search ?? '',
  set: value => emit('update:search', value ?? '')
})

const searchMenuOpen = computed({
  get: () => props.searchOpen,
  set: open => {
    if (open) {
      emit('update:searchOpen', true)
      return
    }

    closeSearch()
  }
})

/*
 * Popup schließen nur ausblenden – die Eingabe bleibt erhalten und filtert
 * weiter. Geleert wird ausschließlich über das native `clearable`-X im Input
 * oder den Filter-Reset.
 */
function closeSearch() {
  emit('update:searchOpen', false)
}

function toggleSearch() {
  if (props.searchOpen) {
    closeSearch()
    return
  }

  emit('update:searchOpen', true)
}

async function focusSearchInput() {
  await nextTick()
  searchInputRef.value?.focus?.()
}

watch(
  () => props.searchOpen,
  async open => {
    if (!open) {
      return
    }

    await nextTick()
    await focusSearchInput()
  }
)

// Beim Einklappen oder Schließen der Suche wieder an den Zeilenanfang.
watch(
  [() => props.expanded, () => props.searchOpen],
  ([expanded, searchOpen]) => {
    if ((!expanded || !searchOpen) && controlsRef.value) {
      controlsRef.value.scrollLeft = 0
    }
  }
)
</script>

<style scoped lang="scss">
.library-filter-section {
  padding-top: 8px;
  padding-right: 16px;
  padding-bottom: 8px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
}

body.body--dark .library-filter-section {
  border-bottom-color: rgba(255, 255, 255, 0.14);
}

.library-filter-section.q-py-none {
  padding-top: 0;
  padding-bottom: 0;
}

.library-filter-row {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;

  min-width: 0;
  min-height: 40px;
}

.library-filter-head-toggle {
  flex: 0 0 auto;

  height: 36px !important;
  min-height: 36px !important;
  justify-content: flex-start;
  padding: 0 12px 0 8px !important;

  border-radius: 6px !important;

  :deep(.btn-wrapper__content),
  :deep(.q-btn__content) {
    flex-wrap: nowrap;
    justify-content: flex-start;
    gap: 2px;

    min-width: 0;
  }
}

.library-filter-head-toggle:hover {
  background: color-mix(in srgb, currentColor 5%, transparent);
}

.library-filter-row--collapsed {
  margin-left: -16px;
  margin-right: -16px;
}

.library-filter-row--collapsed .library-filter-head-toggle {
  flex: 1 1 auto;

  height: 40px !important;
  min-height: 40px !important;
  padding-left: 16px !important;
  padding-right: 16px !important;

  border-radius: 0 !important;
}

.library-filter-row__actions,
.library-filter-row__head-actions {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 8px;
  flex: 0 0 auto;
}

.library-filter-row__head-actions {
  gap: 0;
}

.library-filter-row__controls {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  flex: 1 1 auto;
  min-width: 0;

  overflow-x: auto;
  scrollbar-width: none;
}

.library-filter-row__controls::-webkit-scrollbar {
  display: none;
}

.library-filter-row__controls > :deep(*),
.library-filter-row__actions > :deep(*) {
  flex: 0 0 auto;
}

.library-filter-head-action {
  flex: 0 0 auto;

  width: 36px !important;
  min-width: 36px !important;
  height: 36px !important;
  min-height: 36px !important;
  padding: 0 !important;

  border: 0 !important;
  border-radius: 6px !important;
}

.library-filter-head-action :deep(.q-icon) {
  font-size: 24px;
}

/* Aktive Suche (Text filtert gerade): Primary-Tint hinter dem Such-Icon. */
.library-filter-head-action--active-search {
  background: color-mix(in srgb, var(--q-primary) 14%, transparent) !important;
}

.library-filter-active-summary {
  flex: 0 1 auto;
  min-width: 0;

  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;

  opacity: 0.7;
}

.library-filter-search-popup {
  padding: 8px;
}

.library-filter-search-input {
  width: 240px;
  max-width: calc(100vw - 24px);
}

@media (max-width: 599px) {
  .library-filter-search-input {
    width: 200px;
  }
}

.library-filter-section--flush {
  padding: 4px 0 !important;
}

.library-filter-section--flush .library-filter-head-toggle,
.library-filter-section--flush .library-filter-row--collapsed .library-filter-head-toggle {
  padding-left: 0 !important;
  padding-right: 0 !important;
}

.library-filter-section--flush .library-filter-row--collapsed {
  margin-left: 0;
  margin-right: 0;
}
</style>
