<template>
  <!--
    Generischer Button-Wrapper: die EINE Hülle für Quasar-`q-btn`.
    Designs:
      default  = globaler Standard (flach, randlos, rund bei Icon-Only) –
                 wie der Sync-/Refresh-Button in Musik-/Video-Bibliothek
      skilltree = Skilltree-Toolbar-Design (Fläche, Rahmen, Varianten)
    Farben/Overrides kommen als Props oder CSS-Variablen
    (`--btn-bg`, `--btn-fg`, `--btn-border`, `--btn-hover-bg`).
  -->
  <q-btn
    class="toolbar-btn btn-wrapper"
    :class="[
      `btn-wrapper--design-${design}`,
      {
        'btn-wrapper--round': isRound,
        'btn-wrapper--bordered': design === 'skilltree' && bordered
      }
    ]"
    :style="wrapperStyle"
    :flat="design === 'default'"
    :round="isRound"
    dense
    unelevated
    no-caps
    padding="none"
    v-bind="$attrs"
  >
    <span
      v-if="design === 'skilltree' && bordered"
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
  // 'default' = globaler Standard (wie Sync-/Refresh-Button)
  // 'skilltree' = Skilltree-Toolbar-Design (Fläche + Rahmen)
  design: {
    type: String,
    default: 'default',
    validator: value => ['default', 'skilltree'].includes(value)
  },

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
  // Im Default-Design sind Icon-Only-Buttons automatisch rund,
  // außer bei `square` (quadratisch mit `radius`, z. B. wie ein QSelect).
  round: {
    type: Boolean,
    default: false
  },

  // Icon-Only-Button eckig mit `radius` statt automatisch rund.
  square: {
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

const isRound = computed(
  () => props.round ||
    (!props.square && props.design === 'default' && !hasLabel.value)
)

const wrapperStyle = computed(() => {
  const box = cssLength(props.size)
  const corner = isRound.value ? '50%' : cssLength(props.radius)
  const base = {
    width: hasLabel.value ? 'auto' : box,
    minWidth: box,
    height: box,
    minHeight: box,
    padding: hasLabel.value ? '0 10px' : '0',
    borderRadius: corner,
    '--btn-radius': corner
  }

  if (props.design === 'default') {
    return {
      ...base,
      ...(props.background ? {background: props.background} : {}),
      ...(props.foreground ? {color: props.foreground} : {}),
      ...(props.borderColor ? {border: `1px solid ${props.borderColor}`} : {})
    }
  }

  return {
    ...base,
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

  border-radius: var(--btn-radius, 8px);

  transition:
    background-color 0.15s ease,
    border-color 0.15s ease,
    color 0.15s ease,
    filter 0.15s ease;

  :deep(.q-btn__content) {
    width: 100%;
  }

  &--round {
    border-radius: 50%;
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

/* Design 1: globaler Standard – flach/randlos, Quasar-Farben & Ripple bleiben. */
.btn-wrapper--design-default {
  background: transparent;

  &:hover {
    background: transparent;
  }
}

/* Design 2: Skilltree-Toolbar – eigene Fläche, Rahmen und Varianten. */
.btn-wrapper--design-skilltree {
  background: var(--btn-bg, #f5f5f5);
  color: var(--btn-fg, #222);

  font-size: 14px;

  &:hover {
    background: var(--btn-hover-bg, var(--btn-bg, #f5f5f5));
  }
}
</style>
