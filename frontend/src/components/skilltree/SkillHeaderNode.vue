<template>
  <div
    class="skill-header-node"
    :class="{'skill-header-node--disabled': isDisabled}"
  >
    <Handle
      type="target"
      :position="Position.Top"
    />

    <div class="skill-header-node__bubble">
      {{ data.title }}
    </div>

    <Handle
      type="source"
      :position="Position.Bottom"
    />
  </div>
</template>

<script setup>
import {computed} from 'vue'
import {Handle, Position} from '@vue-flow/core'

const props = defineProps({
  data: {
    type: Object,
    required: true
  }
})

/*
 * Header sind nie "aktiv". Solange ihre Voraussetzungen nicht erfüllt sind,
 * erscheinen sie ausgegraut – analog zu gesperrten Skill-Nodes.
 */
const isDisabled = computed(() => props.data.state === 'locked')
</script>

<style scoped lang="scss">
/*
 * HEADER NODE
 *
 * Reiner Abschnitts-Header ohne Orb oder Mastery.
 * Er ist in der Skill-Progression "transparent":
 * Die Availability-Logik schaut durch ihn hindurch
 * auf seine eigenen Prerequisites.
 *
 * Sein data.state ('available' | 'locked') steuert lediglich die
 * Darstellung: Ohne erfüllte Voraussetzungen erscheint er ausgegraut.
 */
.skill-header-node {
  position: relative;

  padding: 10px 24px;

  border: 2px solid color-mix(in srgb, #7C3AED 55%, transparent);
  border-radius: 999px;

  background: var(--skill-node-background, #ffffff);

  box-shadow: var(--skill-node-shadow, 0 4px 14px rgba(0, 0, 0, 0.16));

  color: #222;

  text-align: center;

  cursor: default;

  transition: border-color 0.2s ease,
  box-shadow 0.2s ease;

  &__bubble {
    font-size: 15px;
    font-weight: 700;

    text-transform: uppercase;
    letter-spacing: 0.06em;

    white-space: nowrap;
  }

  &:hover {
    border-color: #7C3AED;
    box-shadow: var(--skill-node-shadow, 0 4px 14px rgba(0, 0, 0, 0.16)),
    0 0 12px rgba(124, 58, 237, 0.35);
  }

  /*
   * DISABLED
   *
   * Solange die Voraussetzungen des Abschnitts nicht erfüllt sind,
   * erscheint der Header ausgegraut – analog zu gesperrten Skill-Nodes.
   */
  &--disabled {
    opacity: 0.45;
    filter: grayscale(0.8);

    &:hover {
      border-color: color-mix(in srgb, #7C3AED 55%, transparent);

      box-shadow: var(--skill-node-shadow, 0 4px 14px rgba(0, 0, 0, 0.16));
    }
  }
}
</style>
