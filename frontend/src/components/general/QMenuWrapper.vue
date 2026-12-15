<template>
  <!--
    Generische QMenu-Hülle: Karte/Design + 3 Sections.
    - Header und Footer sind optional; der jeweilige Trenner erscheint nur,
      wenn der Slot tatsächlich Inhalt hat.
    - Der Default-Slot ist der scrollbare Inhalt.
  -->
  <q-menu
    ref="menuRef"
    :model-value="modelValue"
    :anchor="anchor"
    :self="self"
    :offset="offset"
    :no-focus="noFocus"
    :no-parent-event="noParentEvent"
    :persistent="persistent"
    class="q-menu-wrapper"
    :class="[
      {'q-menu-wrapper--resizable': resizable},
      `q-menu-wrapper--design-${menuDesign}`
    ]"
    :style="resizeStyle"
    @update:model-value="emit('update:modelValue', $event)"
    @show="handleShow"
  >
    <div
      v-if="showHeader && $slots.header"
      class="q-menu-wrapper__header"
      :class="{'q-menu-wrapper__header--padded': headerPadding}"
    >
      <slot name="header" />
    </div>

    <q-separator v-if="showHeader && $slots.header" />

    <div class="q-menu-wrapper__body">
      <div
        ref="bodyRef"
        class="q-menu-wrapper__scroll"
      >
        <slot />
      </div>

      <!-- Griff nur neben der Inhalts-Section, nicht über Header/Footer. -->
      <div
        v-if="resizable"
        class="q-menu-wrapper__resize"
        aria-hidden="true"
        @pointerdown.stop.prevent="startResize"
        @pointermove="moveResize"
        @pointerup="stopResize"
        @pointercancel="stopResize"
        @click.stop.prevent
      >
        <span class="q-menu-wrapper__resize-bar" />
      </div>
    </div>

    <template v-if="$slots.footer">
      <q-separator />

      <div
        class="q-menu-wrapper__footer"
        :class="{'q-menu-wrapper__footer--padded': footerPadding}"
      >
        <slot name="footer" />
      </div>
    </template>
  </q-menu>
</template>

<script setup>
import {computed, ref, watch} from 'vue'

import {useStoreConfig} from '@/stores/storeConfig'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },

  anchor: {
    type: String,
    default: 'bottom left'
  },

  self: {
    type: String,
    default: 'top left'
  },

  offset: {
    type: Array,
    default: () => [0, 0]
  },

  persistent: {
    type: Boolean,
    default: false
  },

  noFocus: {
    type: Boolean,
    default: true
  },

  // Menü nicht schon durch den Klick auf den Auslöser öffnen
  // (kontrolliertes Öffnen über v-model).
  noParentEvent: {
    type: Boolean,
    default: false
  },

  // Section-Padding: Header standardmäßig an, Footer standardmäßig aus.
  headerPadding: {
    type: Boolean,
    default: true
  },

  // Header-Section samt Trenner komplett ausblendbar.
  showHeader: {
    type: Boolean,
    default: true
  },

  footerPadding: {
    type: Boolean,
    default: false
  },

  // Rechte Kante per Drag verbreitern (Desktop > 600 px); Default aus.
  resizable: {
    type: Boolean,
    default: false
  },

  // Startbreite (z. B. persistiert); 0 = aktuelle Breite messen.
  initialWidth: {
    type: Number,
    default: 0
  },

  resizeMin: {
    type: Number,
    default: 320
  },

  resizeMax: {
    type: Number,
    default: 640
  },

  // 'default' | 'dark'; leer = globales Menü-Design (hgc-config).
  design: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['update:modelValue', 'show', 'update:width'])

const configStore = useStoreConfig()

const menuDesign = computed(() => {
  const stored = props.design || configStore.settings.menuDesign

  return ['default', 'dark'].includes(stored) ? stored : 'default'
})

const menuRef = ref(null)
const bodyRef = ref(null)
const resizeWidth = ref(null)
let resizeStart = null

function clampWidth(value) {
  return Math.round(
    Math.min(props.resizeMax, Math.max(props.resizeMin, value))
  )
}

const resizeStyle = computed(() => {
  const stored = resizeWidth.value ??
    (props.initialWidth >= props.resizeMin
      ? clampWidth(props.initialWidth)
      : null)

  if (stored == null) {
    return null
  }

  // Gesamtbreite bleibt stabil; der Griff nimmt sich seine 10 px aus
  // dem Inhalt, damit Lock auf/zu die Menügröße nicht springen lässt.
  return {
    width: `${stored}px`,
    maxWidth: 'calc(100vw - 24px)',
    '--q-menu-wrapper-width': `${stored - (props.resizable ? 10 : 0)}px`
  }
})

function resizeAllowed() {
  return props.resizable &&
    typeof window !== 'undefined' &&
    window.innerWidth > 600
}

function bodyWidth() {
  return bodyRef.value?.getBoundingClientRect?.().width ?? 0
}

function handleShow() {
  if (resizeAllowed()) {
    const stored = props.initialWidth >= props.resizeMin
      ? clampWidth(props.initialWidth)
      : 0
    const measured = bodyWidth()
    const width = stored || (
      measured ? measured + (props.resizable ? 10 : 0) : 0
    )

    if (width) {
      resizeWidth.value = clampWidth(width)
    }
  }

  emit('show')
}

function startResize(event) {
  if (!resizeAllowed()) {
    return
  }

  const width = bodyWidth() || (resizeWidth.value
    ? resizeWidth.value - 10
    : props.resizeMin)

  resizeStart = {x: event.clientX, width}
  event.currentTarget?.setPointerCapture?.(event.pointerId)
  event.preventDefault?.()
}

function moveResize(event) {
  if (!resizeStart || !resizeAllowed()) {
    return
  }

  resizeWidth.value = clampWidth(
    resizeStart.width + event.clientX - resizeStart.x + 10
  )
}

function stopResize(event) {
  if (!resizeStart) {
    return
  }

  resizeStart = null

  if (resizeWidth.value != null) {
    emit('update:width', resizeWidth.value)
  }

  event?.currentTarget?.releasePointerCapture?.(event.pointerId)
}

// Externe Breite (z. B. Chevron 320↔640) auf den Resize-Stand spiegeln.
watch(
  () => props.initialWidth,
  value => {
    if (props.resizable && Number(value) >= props.resizeMin) {
      resizeWidth.value = clampWidth(Number(value))
    }
  }
)
</script>

<!-- Bewusst unscoped: QMenu wird in ein Portal (body) gerendert und trägt
     dort kein Scope-Attribut. Die Klassennamen sind eindeutig. -->
<style lang="scss">
.q-menu-wrapper {
  border: 1px solid #ddd;
  border-radius: 12px;

  background: #f7f7f7;

  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
}

body.body--dark .q-menu-wrapper {
  border-color: #3a3a3a;

  background: #1f1f1f;
  color: #f0f0f0;

  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55);
}

// Design „default“: explizit Karte mit dünnem Rand + leichter Fläche
// (Orientierung: Skilltree-Einstellungs-Menü).
.q-menu-wrapper--design-default {
  border: 1px solid #ddd;

  background: #f7f7f7;

  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
}

body.body--dark .q-menu-wrapper--design-default {
  border-color: #3a3a3a;

  background: #1f1f1f;

  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55);
}

// Design „dark“: wie der frühere Wrapper – ohne Flächen-Tönung, nur
// Erhebung/Schatten als Rand.
.q-menu-wrapper--design-dark {
  border-color: transparent;

  background: #fff;

  box-shadow:
    0 0 0 1px rgba(0, 0, 0, 0.06),
    0 10px 30px rgba(0, 0, 0, 0.3);
}

body.body--dark .q-menu-wrapper--design-dark {
  border-color: transparent;

  background: #24212c;

  box-shadow:
    0 0 0 1px rgba(255, 255, 255, 0.08),
    0 12px 34px rgba(0, 0, 0, 0.65);
}

.q-menu-wrapper__header {
  flex: 0 0 auto;

  padding: 0;
}

// Separatoren randlos: kein Margin/Padding.
.q-menu-wrapper > .q-separator {
  flex: 0 0 auto;

  margin: 0;
}

.q-menu-wrapper__header--padded {
  padding: 8px;
}

.q-menu-wrapper__footer {
  padding: 0;
}

.q-menu-wrapper__footer--padded {
  padding: 8px;
}

// Resize-Modus: Der Body ist eine Flex-Zeile aus Scroll-Inhalt + Griff.
// Nur die Inhalts-Section bekommt den Griff-Streifen; Header/Footer
// bleiben über die volle Breite.
.q-menu-wrapper__body {
  min-height: 0;
}

.q-menu-wrapper--resizable {
  display: flex;
  flex-direction: column;

  overflow: hidden;
}

.q-menu-wrapper--resizable .q-menu-wrapper__body {
  display: flex;
  flex: 1 1 auto;
  align-items: stretch;

  min-height: 0;
}

.q-menu-wrapper--resizable .q-menu-wrapper__scroll {
  flex: 1 1 auto;

  min-width: 0;

  overflow-y: auto;
  overflow-x: hidden;
}

.q-menu-wrapper--resizable .q-menu-wrapper__footer {
  flex: 0 0 auto;
}

// Griff-Spalte nur neben dem Inhalt (nicht über Header/Footer).
.q-menu-wrapper__resize {
  display: flex;
  flex: 0 0 10px;
  align-items: center;
  justify-content: center;

  width: 10px;

  cursor: ew-resize;

  pointer-events: auto;
  touch-action: none;
}

.q-menu-wrapper__resize-bar {
  width: 2px;
  height: 28px;

  border-radius: 2px;

  background: rgba(0, 0, 0, 0.18);
}

body.body--dark .q-menu-wrapper__resize-bar {
  background: rgba(255, 255, 255, 0.28);
}

@media (max-width: 600px) {
  .q-menu-wrapper__resize {
    display: none;
  }
}
</style>
