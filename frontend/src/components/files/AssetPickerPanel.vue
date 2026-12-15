<template>
  <div class="asset-picker">
    <div class="asset-picker__header">
      <div class="asset-picker__title">
        {{ title || $t('assetPicker.title') }}
      </div>

      <q-btn
        class="toolbar-btn"
        flat
        dense
        round
        icon="close"
        :aria-label="$t('global.label.close')"
        @click="emit('cancel')"
      />
    </div>

    <q-separator />

    <div class="asset-picker__body">
      <FileSearchInput
        v-model="query"
        :types="types"
        :include-content="includeContent"
        :filters="filters"
        :exclude-refs="allExcludedRefs"
        :placeholder="$t('assetPicker.searchPlaceholder')"
        @select="addResult"
      />

      <div
        v-if="selection.length"
        class="asset-picker__selection"
      >
        <q-chip
          v-for="item in selection"
          :key="`${item.store}:${item.id}`"
          removable
          dense
          @remove="removeResult(item)"
        >
          {{ item.title || item.id }}
        </q-chip>
      </div>

      <div
        v-else
        class="asset-picker__hint"
      >
        {{ multiple
          ? $t('assetPicker.multipleHint')
          : $t('assetPicker.singleHint') }}
      </div>
    </div>

    <q-separator />

    <div class="asset-picker__actions row justify-end">
      <q-btn
        class="toolbar-btn"
        flat
        no-caps
        :label="$t('global.label.cancel')"
        @click="emit('cancel')"
      />

      <q-btn
        class="toolbar-btn"
        color="primary"
        no-caps
        :label="confirmLabel || $t('assetPicker.confirm')"
        :disable="selection.length === 0"
        @click="confirm"
      />
    </div>
  </div>
</template>

<script setup>
import {computed, ref, watch} from 'vue'
import FileSearchInput from '@/components/files/FileSearchInput.vue'

const props = defineProps({
  open: {
    type: Boolean,
    default: false
  },
  title: {
    type: String,
    default: ''
  },
  types: {
    type: Array,
    default: null
  },
  multiple: {
    type: Boolean,
    default: false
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
  confirmLabel: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['confirm', 'cancel'])

const query = ref('')
const selection = ref([])

const allExcludedRefs = computed(() => [
  ...(props.excludeRefs ?? []),
  ...selection.value.map(item => ({
    store: item.store,
    id: item.id,
    assetKey: item.assetKey
  }))
])

watch(
  () => props.open,
  visible => {
    if (visible) {
      query.value = ''
      selection.value = []
    }
  }
)

function addResult(result) {
  if (!result?.store || !result?.id) {
    return
  }

  const exists = selection.value.some(item =>
    item.store === result.store &&
    item.id === result.id &&
    (item.assetKey || '') === (result.assetKey || '')
  )

  if (exists) {
    return
  }

  if (props.multiple) {
    selection.value = [...selection.value, result]
  } else {
    selection.value = [result]
  }

  query.value = ''
}

function removeResult(result) {
  selection.value = selection.value.filter(item =>
    !(item.store === result.store && item.id === result.id)
  )
}

function confirm() {
  if (selection.value.length === 0) {
    return
  }

  emit('confirm', props.multiple ? selection.value : selection.value[0])
}
</script>

<style scoped lang="scss">
.asset-picker {
  width: min(560px, 96vw);
  max-width: 96vw;
}

.asset-picker__header {
  display: flex;
  align-items: center;
  justify-content: space-between;

  padding: 12px 16px;
}

.asset-picker__title {
  font-size: 16px;
  font-weight: 700;
}

.asset-picker__body {
  min-height: 140px;
  padding: 12px 16px;
}

.asset-picker__selection {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;

  margin-top: 10px;
}

.asset-picker__hint {
  margin-top: 10px;

  font-size: 11px;

  opacity: 0.6;
}

.asset-picker__actions {
  padding: 8px 16px;
}
</style>
