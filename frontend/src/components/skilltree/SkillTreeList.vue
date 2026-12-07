<template>
  <div
    class="skill-tree-list"
    :class="`skill-tree-list--${variant}`"
  >
    <SkillTreeManager
      variant="menu"
      :row-clickable="variant === 'select'"
      :hide-inactive="hideInactive"
      :visibility-controls="visibilityControls"
      @select="emit('select', $event)"
      @created="emit('created', $event)"
    >
      <template v-if="$slots.extra" #extra>
        <slot name="extra" />
      </template>
    </SkillTreeManager>
  </div>
</template>

<script setup>
import SkillTreeManager from '@/components/skilltree/SkillTreeManager.vue'

defineProps({
  // select = kompaktes Toolbar-Menü, library = volle Breite im Menü.
  variant: {
    type: String,
    default: 'select',
    validator: value => ['select', 'library'].includes(value)
  },
  // Inaktive (ausgeblendete) Trees standardmäßig ausblenden.
  hideInactive: {
    type: Boolean,
    default: true
  },
  // Sichtbarkeits-Checkboxen (nur im Edit-Modus sichtbar).
  visibilityControls: {
    type: Boolean,
    default: true
  }
})

const emit = defineEmits(['select', 'created'])
</script>

<style scoped lang="scss">
/* Default = 320 px breites Toolbar-Menü; Rand/Abstände liegen in der
 * Manager-Leiste, damit Trenner über die volle Breite laufen. */
.skill-tree-list {
  width: min(320px, calc(100vw - 32px));
}

.skill-tree-list--library {
  width: 100%;
}

.skill-tree-list--select :deep(.skill-tree-manager__list-card) {
  max-height: min(42vh, 280px);
  padding-right: 0;
  padding-left: 0;
}

// Kompakt: Zeilen bleiben schmal, auch im 320-px-Menü.
.skill-tree-list--select :deep(.skill-tree-manager__row) {
  gap: 4px;

  padding: 3px 4px 3px 8px;
}

.skill-tree-list--select :deep(.skill-tree-manager__name) {
  overflow: hidden;

  max-width: 100%;

  white-space: nowrap;
  text-overflow: ellipsis;
}

.skill-tree-list--select :deep(.skill-tree-manager__row .q-btn) {
  width: 28px;
  min-width: 28px;
  height: 28px;
  min-height: 28px;
}

// „Neuer Skilltree“ wie der Toolbar-Select: randlos, leichte Fläche.
.skill-tree-list--select :deep(.skill-tree-manager__create) {
  padding-top: 2px;
  padding-bottom: 2px;
}

.skill-tree-list--select
  :deep(.skill-tree-manager__create .q-field__control) {
  height: 36px;
  min-height: 36px;

  border-radius: 8px;

  background: color-mix(in srgb, currentColor 6%, transparent);
}

.skill-tree-list--select
  :deep(.skill-tree-manager__create .q-field__control::before),
.skill-tree-list--select
  :deep(.skill-tree-manager__create .q-field__control::after) {
  border: 0 !important;
}

.skill-tree-list--select
  :deep(.skill-tree-manager__create .q-field--focused .q-field__control) {
  box-shadow: inset 0 0 0 1px var(--q-primary);
}
</style>
