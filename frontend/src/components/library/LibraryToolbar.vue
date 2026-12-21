<template>
  <!--
    Einheitliche Library-Toolbar-Zeile (Tabs links, Aktionen rechts):
    Musik: Titel/Playlists + Ansicht/Play/Shuffle
    Video: Videos/Playlists + 3-Punkte/Ansicht
    Separatoren liegen außerhalb dieser Komponente.
  -->
  <div class="library-toolbar">
    <slot name="tabs">
      <q-tabs
        v-if="tabs.length"
        :model-value="modelValue"
        dense
        no-caps
        align="left"
        class="text-primary library-toolbar__tabs"
        @update:model-value="value => emit('update:modelValue', value)"
      >
        <q-tab
          v-for="tab in tabs"
          :key="String(tab.name)"
          :name="tab.name"
          :icon="tab.icon"
          :label="tab.label"
        />
      </q-tabs>
    </slot>

    <div
      v-if="$slots.actions"
      class="library-toolbar__actions"
    >
      <slot name="actions" />
    </div>
  </div>
</template>

<script setup>
defineProps({
  // [{name, icon, label}]
  tabs: {
    type: Array,
    default: () => []
  },
  modelValue: {
    type: [String, Number],
    default: ''
  }
})

const emit = defineEmits(['update:modelValue'])
</script>

<style scoped>
.library-toolbar {
  display: flex;
  flex: 0 0 auto;
  flex-wrap: nowrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  min-width: 0;
  min-height: 40px;
  padding: 0 8px;
}

.library-toolbar__tabs {
  flex: 1 1 auto;
  min-width: 0;
}

.library-toolbar__actions {
  display: flex;
  flex: 0 0 auto;
  flex-wrap: nowrap;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  margin-left: auto;
}
</style>
