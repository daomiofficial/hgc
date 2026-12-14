<template>
  <q-dialog
    v-if="mode === 'dialog'"
    :model-value="modelValue"
    @update:model-value="value => emit('update:modelValue', value)"
  >
    <q-card class="asset-picker-dialog">
      <AssetPickerPanel
        :open="modelValue"
        :title="title"
        :types="types"
        :multiple="multiple"
        :include-content="includeContent"
        :filters="filters"
        :exclude-refs="excludeRefs"
        :confirm-label="confirmLabel"
        @confirm="confirm"
        @cancel="close"
      />
    </q-card>
  </q-dialog>

  <q-menu
    v-else
    :model-value="modelValue"
    class="asset-picker-menu"
    @update:model-value="value => emit('update:modelValue', value)"
  >
    <AssetPickerPanel
      :open="modelValue"
      :title="title"
      :types="types"
      :multiple="multiple"
      :include-content="includeContent"
      :filters="filters"
      :exclude-refs="excludeRefs"
      :confirm-label="confirmLabel"
      @confirm="confirm"
      @cancel="close"
    />
  </q-menu>
</template>

<script setup>
import AssetPickerPanel from '@/components/files/AssetPickerPanel.vue'

defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  // 'dialog' = zentrierter Dialog, 'menu' = QMenu (z. B. als Kind eines Buttons).
  mode: {
    type: String,
    default: 'dialog',
    validator: value => ['dialog', 'menu'].includes(value)
  },
  title: {
    type: String,
    default: 'Asset auswählen'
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
    default: 'Übernehmen'
  }
})

const emit = defineEmits(['update:modelValue', 'confirm'])

function confirm(value) {
  emit('confirm', value)
  emit('update:modelValue', false)
}

function close() {
  emit('update:modelValue', false)
}
</script>

<style scoped lang="scss">
.asset-picker-dialog {
  width: 100%;
  max-width: 96vw;
}
</style>
