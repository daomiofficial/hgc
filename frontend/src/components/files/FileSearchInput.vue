<template>
  <q-input
    ref="inputRef"
    :model-value="modelValue"
    outlined
    dense
    clearable
    clear-icon="mdi-close"
    :hide-bottom-space="hideBottomSpace"
    :placeholder="placeholder"
    :label="label || undefined"
    @update:model-value="updateQuery"
  >
    <template #prepend>
      <q-icon :name="icon" />
    </template>

    <q-menu
      v-model="menuOpen"
      no-parent-event
      no-focus
      anchor="bottom left"
      self="top left"
      class="file-search-menu"
    >
      <q-list
        v-if="results.length"
        dense
        class="file-search-menu__list"
      >
        <q-item
          v-for="result in results"
          :key="`${result.kind}:${result.store}:${result.id}`"
          clickable
          v-close-popup
          @click="selectResult(result)"
        >
          <q-item-section avatar>
            <q-icon :name="resultIcon(result)" size="18px" />
          </q-item-section>

          <q-item-section>
            <q-item-label>{{ result.title }}</q-item-label>
            <q-item-label
              v-if="result.subtitle"
              caption
              lines="1"
            >
              {{ result.subtitle }}
            </q-item-label>
          </q-item-section>

          <q-item-section side>
            <div class="row items-center no-wrap q-gutter-xs">
              <q-badge
                v-if="result.store"
                outline
                color="grey-6"
                :label="result.store"
              />
              <q-icon
                v-if="result.fileLinkId"
                name="mdi-link-variant"
                size="14px"
                color="primary"
              >
                <q-tooltip>{{ result.fileLinkTitle || $t('fileLinkDialog.fallbackTitle') }}</q-tooltip>
              </q-icon>
            </div>
          </q-item-section>
        </q-item>
      </q-list>

      <div
        v-else-if="String(modelValue || '').trim()"
        class="file-search-menu__empty"
      >
        {{ $t('assetPicker.noResults') }}
      </div>
    </q-menu>
  </q-input>
</template>

<script setup>
import {computed, onBeforeUnmount, ref, watch} from 'vue'
import {searchFiles} from '@/services/files/fileSearchService'

const props = defineProps({
  modelValue: {
    type: String,
    default: ''
  },
  types: {
    type: Array,
    default: null
  },
  includeLinks: {
    type: Boolean,
    default: true
  },
  includeContent: {
    type: Boolean,
    default: false
  },
  filters: {
    type: Object,
    default: () => ({})
  },
  excludeRefs: {
    type: Array,
    default: () => []
  },
  limit: {
    type: Number,
    default: 20
  },
  placeholder: {
    type: String,
    default: 'Dateien suchen…'
  },
  // Leer lassen statt '', sonst setzt Quasar q-field--labeled (Text rutscht nach unten).
  label: {
    type: String,
    default: ''
  },
  icon: {
    type: String,
    default: 'search'
  },
  hideBottomSpace: {
    type: Boolean,
    default: false
  },
  debounceMs: {
    type: Number,
    default: 160
  }
})

const emit = defineEmits(['update:modelValue', 'select'])

const inputRef = ref(null)
const menuOpen = ref(false)
const debouncedQuery = ref(props.modelValue)
let timer = null

const results = computed(() => searchFiles(debouncedQuery.value, {
  types: props.types,
  includeLinks: props.includeLinks,
  includeContent: props.includeContent,
  filters: props.filters,
  excludeRefs: props.excludeRefs,
  limit: props.limit
}))

function updateQuery(value) {
  emit('update:modelValue', value ?? '')
  debouncedQuery.value = value ?? ''
  menuOpen.value = Boolean(String(value ?? '').trim())

  if (timer) {
    clearTimeout(timer)
  }

  timer = setTimeout(() => {
    debouncedQuery.value = value ?? ''
    menuOpen.value = Boolean(String(value ?? '').trim())
  }, props.debounceMs)
}

function selectResult(result) {
  emit('select', result)
  emit('update:modelValue', result.title || '')
  debouncedQuery.value = ''
  menuOpen.value = false
}

function resultIcon(result) {
  if (result.kind === 'content') {
    return 'mdi-text-box-search-outline'
  }

  if (result.store === 'audio') {
    return 'mdi-music-note'
  }

  if (result.store === 'source') {
    return 'mdi-link-variant'
  }

  return 'mdi-play-circle-outline'
}

watch(
  () => props.modelValue,
  value => {
    if (!menuOpen.value) {
      debouncedQuery.value = value ?? ''
    }

    if (!String(value || '').trim()) {
      menuOpen.value = false
    }
  }
)

onBeforeUnmount(() => {
  if (timer) {
    clearTimeout(timer)
  }
})

defineExpose({
  focus: () => inputRef.value?.focus?.(),
  scrollIntoView: () => inputRef.value?.$el?.scrollIntoView?.({
    block: 'nearest',
    inline: 'nearest'
  })
})
</script>

<style scoped lang="scss">
.file-search-menu__list {
  min-width: 320px;
  max-width: min(520px, 92vw);
  max-height: 320px;

  overflow-y: auto;
}

.file-search-menu__empty {
  padding: 12px 14px;

  font-size: 12px;

  opacity: 0.65;
}
</style>
