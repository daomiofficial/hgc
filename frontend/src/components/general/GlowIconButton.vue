<template>
  <q-btn
    class="glow-icon-btn"
    flat
    round
    dense
    color="primary"
    :icon="icon"
    :aria-label="label"
    @click="$emit('click', $event)"
  >
    <span
      v-if="star"
      class="glow-icon-btn__star"
      aria-hidden="true"
    >✦</span>

    <slot/>
  </q-btn>
</template>

<script setup>
/**
 * Runder Icon-Button mit „atmendem" Glow (Design J): Beim Hover wächst der
 * Button 1,15 ⇄ 1,65 im 4-s-Loop, Innen- und Außen-Glow atmen synchron mit
 * (inkl. Brightness-Puls), das Sternchen skaliert mit. Ausgelagert aus der
 * Storyline (Journal-Knopf), identisch auf der Design-Test-Seite.
 *
 * `to` (Router-Link), `class` und weitere Attribute fallen über die
 * Attribut-Vererbung an den QBtn-Root; der Default-Slot nimmt z. B. einen
 * `q-tooltip` auf.
 */
defineProps({
  icon: {
    type: String,
    required: true
  },
  label: {
    type: String,
    default: ''
  },
  star: {
    type: Boolean,
    default: true
  }
})

defineEmits(['click'])
</script>

<style scoped>
.glow-icon-btn {
  padding: 0;
  border: 0 !important;

  transition: background-color 0.3s ease;

  transform-origin: center center;
  will-change: transform;
}

.glow-icon-btn:hover {
  background: color-mix(in srgb, var(--q-primary) 22%, transparent);
  transform: scale(1.15);
  animation: glow-icon-btn-breath 4s ease-in-out infinite;
}

/* Kleines Sternchen oben rechts (skaliert beim Atmen mit). */
.glow-icon-btn__star {
  position: absolute;
  top: 2px;
  right: 2px;

  font-size: 9px;
  line-height: 1;

  color: var(--q-primary);

  pointer-events: none;
}

@keyframes glow-icon-btn-breath {
  0%,
  100% {
    transform: scale(1.15);
    box-shadow:
      inset 0 0 3px color-mix(in srgb, var(--q-primary) 40%, white),
      inset 0 0 6px color-mix(in srgb, var(--q-primary) 30%, transparent),
      inset 0 0 10px color-mix(in srgb, var(--q-primary) 18%, transparent),
      0 0 4px color-mix(in srgb, var(--q-primary) 40%, white),
      0 0 10px color-mix(in srgb, var(--q-primary) 35%, transparent),
      0 0 16px color-mix(in srgb, var(--q-primary) 20%, transparent);
    filter: brightness(1.15) saturate(1.1);
  }

  50% {
    transform: scale(1.65);
    box-shadow:
      inset 0 0 8px color-mix(in srgb, var(--q-primary) 55%, white),
      inset 0 0 18px color-mix(in srgb, var(--q-primary) 45%, transparent),
      inset 0 0 30px color-mix(in srgb, var(--q-primary) 30%, transparent),
      0 0 12px color-mix(in srgb, var(--q-primary) 65%, white),
      0 0 34px color-mix(in srgb, var(--q-primary) 75%, transparent),
      0 0 64px color-mix(in srgb, var(--q-primary) 45%, transparent);
    filter: brightness(1.2) saturate(1.1);
  }
}
</style>
