<template>
  <DialogShell
    :model-value="modelValue"
    :title="$t('keybinds.title')"
    :width="440"
    @update:model-value="value => emit('update:modelValue', value)"
  >
    <q-card-section class="keybind-help">
      <div
        v-if="!groups.length"
        class="keybind-help__empty"
      >
        {{ $t('keybinds.empty') }}
      </div>

      <div
        v-for="group in groups"
        :key="group.name"
        class="keybind-help__group"
      >
        <div class="keybind-help__group-title">{{ group.name }}</div>

        <div
          v-for="entry in group.entries"
          :key="entry.id"
          class="keybind-help__row"
        >
          <span class="keybind-help__label">{{ entry.label }}</span>

          <span class="keybind-help__keys">
            <kbd
              v-for="key in entry.keyLabels"
              :key="key"
              class="keybind-help__key"
            >{{ key }}</kbd>
          </span>
        </div>
      </div>
    </q-card-section>

    <template #actions>
      <q-btn
        class="toolbar-btn"
        flat
        no-caps
        :label="$t('global.label.close')"
        v-close-popup
      />
    </template>
  </DialogShell>
</template>

<script setup>
import {computed, ref, watch} from 'vue'

import DialogShell from '@/components/dialog/DialogShell.vue'
import {listActiveKeybinds} from '@/services/keybinds/keybindService'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:modelValue'])

const entries = ref([])

watch(
  () => props.modelValue,
  isOpen => {
    if (isOpen) {
      entries.value = listActiveKeybinds()
    }
  },
  {immediate: true}
)

const groups = computed(() => {
  const byGroup = new Map()

  for (const entry of entries.value) {
    if (!byGroup.has(entry.group)) {
      byGroup.set(entry.group, [])
    }

    byGroup.get(entry.group).push(entry)
  }

  return [...byGroup.entries()].map(([name, groupEntries]) => ({
    name,
    entries: groupEntries
  }))
})
</script>

<style scoped lang="scss">
.keybind-help {
  max-height: min(60vh, 520px);
  overflow-y: auto;
}

.keybind-help__empty {
  font-size: 0.85rem;
  opacity: 0.65;
}

.keybind-help__group + .keybind-help__group {
  margin-top: 14px;
}

.keybind-help__group-title {
  margin-bottom: 4px;

  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;

  opacity: 0.6;
}

.keybind-help__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;

  padding: 5px 0;

  border-top: 1px solid color-mix(in srgb, currentColor 8%, transparent);
}

.keybind-help__row:first-of-type {
  border-top: 0;
}

.keybind-help__label {
  min-width: 0;

  font-size: 0.82rem;
  line-height: 1.3;
}

.keybind-help__keys {
  display: inline-flex;
  flex: none;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 4px;
}

.keybind-help__key {
  padding: 2px 6px;

  border: 1px solid color-mix(in srgb, currentColor 24%, transparent);
  border-radius: 5px;

  background: color-mix(in srgb, currentColor 6%, transparent);

  font-family: inherit;
  font-size: 0.7rem;
  font-weight: 600;
  line-height: 1.2;
  white-space: nowrap;
}
</style>
