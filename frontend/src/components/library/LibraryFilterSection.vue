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

      <!-- Beide Schalter links vor den Filter-Inputs: Suche, dann Cloud.
           Fest links, damit sie beim horizontalen Scrollen der Inputs
           erreichbar bleiben. -->
      <div
        v-if="expanded && (searchable || showLocalOnly)"
        class="library-filter-row__actions"
      >
        <BtnWrapper
          v-if="searchable"
          class="library-filter-head-action toolbar-btn"
          :icon="searchOpen ? 'close' : 'search'"
          icon-size="24px"
          :color="searchOpen || search ? 'primary' : 'grey-7'"
          :aria-label="$t('libraryFilter.search')"
          @click="toggleSearch"
        >
          <q-tooltip>
            {{ searchOpen
              ? $t('libraryFilter.closeSearch')
              : $t('libraryFilter.openSearch') }}
          </q-tooltip>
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

      <div
        v-show="expanded"
        ref="controlsRef"
        class="library-filter-row__controls"
      >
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
import {ref, watch} from 'vue'

import BtnWrapper from '@/components/button/BtnWrapper.vue'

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
  flush: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits([
  'update:expanded',
  'update:localOnly',
  'update:search',
  'update:searchOpen'
])

const controlsRef = ref(null)

function toggleSearch() {
  if (props.searchOpen) {
    emit('update:search', '')
    emit('update:searchOpen', false)
    return
  }

  emit('update:searchOpen', true)
}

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
  padding-bottom: 8px;
}

.library-filter-section.q-py-none {
  padding-top: 0;
  padding-bottom: 0;
}

.library-filter-row {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 8px;

  min-width: 0;
  min-height: 40px;
}

.library-filter-head-toggle {
  flex: 0 0 auto;

  height: 36px !important;
  min-height: 36px !important;
  justify-content: flex-start;
  padding: 0 8px !important;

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

.library-filter-row__actions {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 8px;
  flex: 0 0 auto;
}

.library-filter-row__controls {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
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

.library-filter-active-summary {
  flex: 0 1 auto;
  min-width: 0;

  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;

  opacity: 0.7;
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
