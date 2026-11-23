<!--
  - GlowWrapper.vue
  -
  - Globaler Wrapper für hervorgehobene Bereiche. Der Inhalt kommt
  - ausschließlich über den Default-Slot; die Optik über CSS-Varianten.
  -
  - Varianten (aktuell):
  - - none: unsichtbar (nur Struktur/Padding)
  - - glow: leichte Aufhellung (10 % Weiß) + weicher Schein
  -
  - Optional: mittiges Wasserzeichen-Icon (20 % Weiß, hinter dem Inhalt)
  - und klickbar (Maus + Enter/Space, `click`-Event).
  -
  - Beispiel:
  -   <GlowWrapper variant="glow" icon="mdi-weather-night" clickable @click="open">
  -     ... Inhalt ...
  -   </GlowWrapper>
  -->

<template>
  <div
    ref="rootEl"
    class="glow-wrapper"
    :class="[
      `glow-wrapper--${stateVariant}`,
      {
        'glow-wrapper--clickable': clickable
      }
    ]"
    :role="clickable ? 'button' : undefined"
    :tabindex="clickable ? 0 : undefined"
    :style="{ borderRadius: borderRadiusValue }"
    @click="onClick"
    @keydown.enter="onKeyActivate"
    @keydown.space.prevent="onKeyActivate"
    @pointerenter="onPointerEnter"
    @pointerleave="onPointerLeave"
    @pointerdown="onPointerDown"
    @pointerup="onPointerUp"
    @pointercancel="onPointerCancel"
  >
    <!-- Wasserzeichen: hinter dem Inhalt, nicht interaktiv -->
    <div
      v-if="icon"
      class="glow-wrapper__watermark"
      aria-hidden="true"
    >
      <q-icon
        :name="icon"
        :style="{fontSize: iconSize}"
      />
    </div>

    <div class="glow-wrapper__content">
      <slot/>
    </div>
  </div>
</template>

<script setup>
import {computed, onBeforeUnmount, ref} from 'vue'

defineOptions({name: 'GlowWrapper'})

const props = defineProps({
  // Basis-Variante: 'none' | 'glow'
  variant: {
    type: String,
    default: 'none'
  },
  // Variante bei Maus-Hover: 'none' | 'glow'
  hover: {
    type: String,
    default: 'none'
  },
  // Variante bei Touch-/Pen-Druck: 'none' | 'glow'
  touch: {
    type: String,
    default: 'none'
  },
  // Touch-Verhalten: 'press' = nur beim Drücken (+180 ms), 'sticky' = Tap
  // aktiviert, Tap außerhalb deaktiviert.
  touchMode: {
    type: String,
    default: 'press'
  },
  // MDI-Icon als mittiges Wasserzeichen, z. B. 'mdi-weather-night'
  icon: {
    type: String,
    default: ''
  },
  iconSize: {
    type: String,
    default: '2.5rem'
  },
  // Design: Radius der Fläche (Zahl = px oder CSS-String, z. B. '999px')
  borderRadius: {
    type: [String, Number],
    default: '12px'
  },
  // Klickbar: Cursor, Fokus, Enter/Space und `click`-Event
  clickable: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['click'])

const rootEl = ref(null)
const isHovered = ref(false)
const isTouched = ref(false)
let touchEndTimer = null
let stickyStart = null
let outsideListenerBound = false

const borderRadiusValue = computed(() =>
  typeof props.borderRadius === 'number'
    ? `${props.borderRadius}px`
    : props.borderRadius
)

// Touch/Pen gewinnt vor Hover, Hover vor der Basis.
const stateVariant = computed(() => {
  if (isTouched.value && props.touch !== 'none') {
    return props.touch
  }

  if (isHovered.value && props.hover !== 'none') {
    return props.hover
  }

  return props.variant
})

function onPointerEnter(event) {
  if (event.pointerType === 'touch') {
    return
  }

  isHovered.value = true
}

function onPointerLeave(event) {
  if (event.pointerType !== 'touch') {
    isHovered.value = false
  }

  if (props.touchMode !== 'sticky') {
    endTouch()
  }
}

function onPointerDown(event) {
  if (event.pointerType !== 'touch' && event.pointerType !== 'pen') {
    return
  }

  if (props.touchMode === 'sticky') {
    stickyStart = {
      x: event.clientX,
      y: event.clientY,
      at: Date.now()
    }

    return
  }

  window.clearTimeout(touchEndTimer)
  isTouched.value = true
}

function onPointerUp(event) {
  if (event.pointerType !== 'touch' && event.pointerType !== 'pen') {
    return
  }

  if (props.touchMode === 'sticky') {
    const start = stickyStart
    stickyStart = null

    if (!start) {
      return
    }

    const moved = Math.hypot(
      event.clientX - start.x,
      event.clientY - start.y
    )

    // Nur echte Taps aktivieren (kein Scroll/Drag)
    if (moved > 12 || Date.now() - start.at > 600) {
      return
    }

    isTouched.value = true
    bindOutsideListener()

    return
  }

  endTouch()
}

function onPointerCancel(event) {
  if (props.touchMode !== 'sticky') {
    window.clearTimeout(touchEndTimer)
    isTouched.value = false
  }

  stickyStart = null

  if (event.pointerType !== 'touch') {
    isHovered.value = false
  }
}

// Kurz nachleuchten, damit ein Tap nicht nur einen Frame sichtbar ist.
function endTouch() {
  window.clearTimeout(touchEndTimer)
  touchEndTimer = window.setTimeout(() => {
    isTouched.value = false
  }, 180)
}

// Sticky: Ein Tap außerhalb der Box setzt den Glow zurück.
function bindOutsideListener() {
  if (outsideListenerBound) {
    return
  }

  outsideListenerBound = true
  document.addEventListener('pointerdown', onDocumentPointerDown, true)
}

function unbindOutsideListener() {
  if (!outsideListenerBound) {
    return
  }

  outsideListenerBound = false
  document.removeEventListener('pointerdown', onDocumentPointerDown, true)
}

function onDocumentPointerDown(event) {
  if (rootEl.value?.contains(event.target)) {
    return
  }

  isTouched.value = false
  unbindOutsideListener()
}

onBeforeUnmount(() => {
  window.clearTimeout(touchEndTimer)
  unbindOutsideListener()
})

function onClick(event) {
  if (!props.clickable) {
    return
  }

  emit('click', event)
}

function onKeyActivate(event) {
  if (!props.clickable) {
    return
  }

  event.preventDefault()
  emit('click', event)
}
</script>

<style lang="scss">
.glow-wrapper {
  // Dark-Defaults: 10 % Weiß für die Fläche, 20 % für das Icon.
  --glow-wrapper-bg: rgba(255, 255, 255, 0.10);
  --glow-wrapper-shadow: rgba(255, 255, 255, 0.06);
  --glow-wrapper-icon: rgba(255, 255, 255, 0.20);

  position: relative;
  padding: 10px;
  border-radius: 12px;
  isolation: isolate;
  transition: background 0.15s ease, box-shadow 0.15s ease;
}

.glow-wrapper--glow {
  background: var(--glow-wrapper-bg);
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.04),
    0 0 24px var(--glow-wrapper-shadow);
}

.glow-wrapper--clickable {
  cursor: pointer;
}

.glow-wrapper--clickable:focus-visible {
  outline: 2px solid var(--q-primary);
  outline-offset: 2px;
}

.glow-wrapper__watermark {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--glow-wrapper-icon);
  pointer-events: none;
  z-index: 0;
}

.glow-wrapper__content {
  position: relative;
  z-index: 1;
}

// Light-Mode: gleiche Wirkung mit dunklem Tint statt Weiß.
body.body--light .glow-wrapper {
  --glow-wrapper-bg: rgba(0, 0, 0, 0.05);
  --glow-wrapper-shadow: rgba(0, 0, 0, 0.05);
  --glow-wrapper-icon: rgba(0, 0, 0, 0.15);
}

body.body--light .glow-wrapper--glow {
  box-shadow:
    inset 0 0 0 1px rgba(0, 0, 0, 0.03),
    0 0 20px var(--glow-wrapper-shadow);
}
</style>
