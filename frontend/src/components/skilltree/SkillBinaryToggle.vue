<template>
  <!--
    Binär-Anzeige (An/Aus) für eine Fortschritts-Achse.
    Ersetzt den Balken, wenn der Anzeige-Modus „binär“ gewählt ist:
    aus = leerer Rahmen, an = gefüllter Button. Beim Umschalten füllt
    sich die Fläche wie ein Wasserpegel von unten nach oben (und läuft
    beim Ausschalten wieder ab).
  -->
  <!--
    Default-Klasse `toolbar-btn` (verbindlich). Sie setzt global
    `border: 0 !important`/`box-shadow: none`; Rahmen und Glow liegen
    deshalb auf der inneren `__frame`-Ebene.
  -->
  <q-btn
    class="toolbar-btn skill-binary-toggle"
    :class="[
      `skill-binary-toggle--${tone}`,
      {
        'skill-binary-toggle--on': on,
        'skill-binary-toggle--editable': editable
      }
    ]"
    :style="{'--binary-color': binaryColor}"
    :aria-pressed="on ? 'true' : 'false'"
    :aria-disabled="editable ? undefined : 'true'"
    :tabindex="editable ? 0 : -1"
    :aria-label="ariaText"
    no-caps
    unelevated
    @click.stop="toggle"
  >
    <span
      class="skill-binary-toggle__frame"
      aria-hidden="true"
    />
    <span
      class="skill-binary-toggle__fill"
      aria-hidden="true"
    />
    <span class="skill-binary-toggle__content">
      <span class="skill-binary-toggle__label">{{ label }}</span>
      <span class="skill-binary-toggle__state">{{ on ? onLabel : offLabel }}</span>
    </span>
  </q-btn>
</template>

<script setup>
import {computed} from 'vue'

const props = defineProps({
  // An/Aus – der einzige Zustand, den diese Anzeige kennt.
  on: {
    type: Boolean,
    default: false
  },

  // Farbe: Mastery folgt der Rarity, XP hat festes Blau.
  tone: {
    type: String,
    default: 'mastery',
    validator: value => ['mastery', 'xp'].includes(value)
  },

  label: {
    type: String,
    default: ''
  },

  onLabel: {
    type: String,
    default: 'An'
  },

  offLabel: {
    type: String,
    default: 'Aus'
  },

  // Nur im Edit-Modus klickbar; sonst reine Anzeige.
  editable: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:on'])

const binaryColor = computed(() => (
  props.tone === 'xp'
    ? 'var(--skill-stat-xp-color, #38bdf8)'
    : 'var(--skill-stat-mastery-color, var(--skill-detail-rarity-color, var(--skill-node-color-common, #9ca3af)))'
))

const ariaText = computed(() => {
  const state = props.on ? props.onLabel : props.offLabel

  return props.label ? `${props.label}: ${state}` : state
})

function toggle() {
  if (!props.editable) {
    return
  }

  emit('update:on', !props.on)
}
</script>

<style scoped lang="scss">
.skill-binary-toggle {
  --binary-color: var(
    --skill-stat-mastery-color,
    var(--skill-detail-rarity-color, var(--skill-node-color-common, #9ca3af))
  );

  position: relative;

  width: 100%;
  min-height: 34px;
  padding: 0 12px;

  overflow: hidden;

  border-radius: 8px;

  background: color-mix(in srgb, var(--binary-color) 6%, transparent);

  color: color-mix(in srgb, var(--binary-color) 70%, #9ca3af);

  transition: color 0.35s ease;

  :deep(.q-btn__content) {
    width: 100%;
  }

  &--xp {
    --binary-color: var(--skill-stat-xp-color, #38bdf8);
  }

  &--editable {
    cursor: pointer;
  }

  &--on {
    color: #fff;
  }

  // Rahmen/Glow als innere Ebene: `toolbar-btn` setzt am Root
  // `border: 0 !important` und `box-shadow: none !important`.
  &__frame {
    position: absolute;
    inset: 0;

    border: 1px solid color-mix(in srgb, var(--binary-color) 35%, transparent);
    border-radius: inherit;

    transition:
      border-color 0.35s ease,
      box-shadow 0.35s ease;

    pointer-events: none;
  }

  &--on &__frame {
    border-color: var(--binary-color);

    box-shadow: 0 0 12px
      color-mix(in srgb, var(--binary-color) 45%, transparent);
  }

  &--on &__fill {
    transform: scaleY(1);
  }

  &__fill {
    position: absolute;
    inset: 0;

    background: linear-gradient(
      180deg,
      color-mix(in srgb, var(--binary-color) 82%, white) 0%,
      var(--binary-color) 100%
    );

    transform: scaleY(0);
    transform-origin: bottom;

    transition: transform 520ms cubic-bezier(0.22, 1, 0.36, 1);

    pointer-events: none;

    // Heller Pegel-Rand, der beim Füllen oben „aufschwimmt“.
    &::after {
      content: '';

      position: absolute;
      top: 0;
      right: 0;
      left: 0;

      height: 2px;

      background: rgba(255, 255, 255, 0.55);

      filter: blur(1px);

      opacity: 0;

      transition: opacity 0.3s ease;
    }
  }

  &--on &__fill::after {
    opacity: 1;

    transition-delay: 0.25s;
  }

  &__content {
    position: relative;
    z-index: 1;

    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;

    width: 100%;
  }

  &__label {
    font-size: 12px;
    font-weight: 600;
    line-height: 1.2;
  }

  &__state {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;

    opacity: 0.85;
  }
}

@media (prefers-reduced-motion: reduce) {
  .skill-binary-toggle__fill {
    transition: none;
  }
}
</style>
