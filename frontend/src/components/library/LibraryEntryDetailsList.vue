<!--
  Bibliotheks-Eintrag: kompakte read-only Metadaten-Zeilen (Label: Wert).
  Wird im View-Mode von `LibraryEntryDialog` genutzt. Werte kommen als
  Text oder über die Slots `value-<key>` (z. B. Rating-Sterne/Tag-Chips).
  Bearbeitbare Zeilen tragen dezent einen Stift (Hover/Fokus/Touch).
-->
<template>
  <div class="library-entry-meta">
    <div
      v-for="row in rows"
      :key="row.key"
      class="library-entry-meta__row"
      :class="{'library-entry-meta__row--editable': row.editable}"
    >
      <div class="library-entry-meta__label">
        {{ row.label }}
      </div>

      <div
        class="library-entry-meta__value"
        :class="{
          'library-entry-meta__value--mono': row.mono,
          'library-entry-meta__value--multiline': row.multiline
        }"
      >
        <slot
          :name="`value-${row.key}`"
          :row="row"
        >
          {{ row.value }}
        </slot>
      </div>

      <BtnWrapper
        v-if="row.editable"
        class="library-entry-meta__edit"
        icon="mdi-pencil-outline"
        icon-size="15px"
        :size="32"
        :aria-label="$t('libraryEntryDialog.editField', {field: row.label})"
        @click="emit('edit', row.key)"
      >
        <q-tooltip :delay="350">
          {{ $t('libraryEntryDialog.editField', {field: row.label}) }}
        </q-tooltip>
      </BtnWrapper>

      <span
        v-else
        class="library-entry-meta__spacer"
        aria-hidden="true"
      />
    </div>
  </div>
</template>

<script setup>
import BtnWrapper from '@/components/button/BtnWrapper.vue'

defineProps({
  rows: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['edit'])
</script>

<style scoped lang="scss">
.library-entry-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.library-entry-meta__row {
  display: grid;
  grid-template-columns: minmax(92px, 36%) minmax(0, 1fr) 32px;
  align-items: start;
  gap: 8px;
  min-height: 30px;
  padding: 4px 0;
  border-bottom: 1px solid color-mix(in srgb, currentColor 8%, transparent);
}

.library-entry-meta__row:last-child {
  border-bottom: 0;
}

.library-entry-meta__label {
  padding-top: 3px;
  color: color-mix(in srgb, currentColor 58%, transparent);
  font-size: 12px;
  line-height: 1.35;
}

.library-entry-meta__value {
  min-width: 0;
  padding-top: 3px;
  font-size: 13px;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.library-entry-meta__value--mono {
  font-family: monospace;
  font-size: 12px;
}

.library-entry-meta__value--multiline {
  white-space: pre-wrap;
}

.library-entry-meta__spacer {
  width: 32px;
  height: 1px;
}

.library-entry-meta__edit {
  opacity: 0;
  transition: opacity 0.15s ease;
}

.library-entry-meta__row:hover .library-entry-meta__edit,
.library-entry-meta__row:focus-within .library-entry-meta__edit,
.library-entry-meta__edit:focus-visible {
  opacity: 0.72;
}

@media (hover: none), (pointer: coarse) {
  .library-entry-meta__edit {
    opacity: 0.55;
  }
}

@media (prefers-reduced-motion: reduce) {
  .library-entry-meta__edit {
    transition: none;
  }
}
</style>
