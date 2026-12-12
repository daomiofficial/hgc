<template>
  <!--
    Generischer Button-Wrapper: nur Hülle (Fläche, Rahmen, Form, Icon/Label).
    Keine fachlichen Designs – Farben kommen als Props oder CSS-Variablen
    (`--btn-bg`, `--btn-fg`, `--btn-border`, `--btn-hover-bg`).
  -->
  <q-btn
    class="toolbar-btn btn-wrapper"
    :class="{
      'btn-wrapper--round': round,
      'btn-wrapper--bordered': bordered
    }"
    :style="wrapperStyle"
    dense
    unelevated
    no-caps
    padding="none"
    v-bind="$attrs"
  >
    <span
      v-if="bordered"
      class="btn-wrapper__frame"
      aria-hidden="true"
    />

    <span class="btn-wrapper__content">
      <slot name="icon">
        <q-icon
          v-if="icon"
          :name="icon"
          :size="iconSize || '1.715em'"
        />
      </slot>

      <slot name="label">
        <span
          v-if="label"
          class="btn-wrapper__label"
        >{{ label }}</span>
      </slot>

      <slot />
    </span>
  </q-btn>
</template>

<script setup>
import {computed, useSlots} from 'vue'

defineOptions({inheritAttrs: false})

const props = defineProps({
  icon: {
    type: String,
    default: ''
  },

  label: {
    type: String,
    default: ''
  },

  // Kantenlänge (quadratisch) bzw. Mindestbreite mit Label.
  size: {
    type: [Number, String],
    default: 36
  },

  iconSize: {
    type: [Number, String],
    default: ''
  },

  radius: {
    type: [Number, String],
    default: 8
  },

  // true = Kreis; false = Rechteck mit `radius`.
  round: {
    type: Boolean,
    default: false
  },

  // false = randlos, true = Rahmen auf der inneren Frame-Ebene.
  bordered: {
    type: Boolean,
    default: false
  },

  background: {
    type: String,
    default: ''
  },

  foreground: {
    type: String,
    default: ''
  },

  borderColor: {
    type: String,
    default: ''
  },

  hoverBackground: {
    type: String,
    default: ''
  },

  // Zusätzlicher Schatten (z. B. Inset-Ring) auf der Frame-Ebene.
  shadow: {
    type: String,
    default: ''
  }
})

const slots = useSlots()

function cssLength(value) {
  if (value === '' || value == null) {
    return ''
  }

  return String(value).includes('px') || String(value).includes('%')
    ? String(value)
    : `${value}px`
}

const hasLabel = computed(
  () => Boolean(props.label) || Boolean(slots.label)
)

const wrapperStyle = computed(() => {
  const box = cssLength(props.size)
  const corner = props.round ? '50%' : cssLength(props.radius)

  return {
    width: hasLabel.value ? 'auto' : box,
    minWidth: box,
    height: box,
    minHeight: box,
    padding: hasLabel.value ? '0 10px' : '0',
    borderRadius: corner,
    '--btn-radius': corner,
    ...(props.background ? {'--btn-bg': props.background} : {}),
    ...(props.foreground ? {'--btn-fg': props.foreground} : {}),
    ...(props.borderColor ? {'--btn-border': props.borderColor} : {}),
    ...(props.hoverBackground
      ? {'--btn-hover-bg': props.hoverBackground}
      : {}),
    ...(props.shadow ? {'--btn-shadow': props.shadow} : {})
  }
})
</script>

<style scoped lang="scss">
.btn-wrapper {
  position: relative;

  background: var(--btn-bg, #f5f5f5);
  color: var(--btn-fg, #222);

  border-radius: var(--btn-radius, 8px);

  font-size: 14px;

  transition:
    background-color 0.15s ease,
    border-color 0.15s ease,
    color 0.15s ease,
    filter 0.15s ease;

  &:hover {
    background: var(--btn-hover-bg, var(--btn-bg, #f5f5f5));
  }

  &--round {
    border-radius: 50%;
  }

  :deep(.q-btn__content) {
    width: 100%;
  }

  &__frame {
    position: absolute;
    inset: 0;
    z-index: 0;

    border: 1px solid var(--btn-border, transparent);
    border-radius: var(--btn-radius, 8px);

    box-shadow: var(--btn-shadow, none);

    pointer-events: none;
  }

  &__content {
    position: relative;
    z-index: 1;

    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px;

    width: 100%;

    white-space: nowrap;
  }

  &__label {
    overflow: hidden;

    font-size: 12px;
    text-overflow: ellipsis;
  }
}
</style>
