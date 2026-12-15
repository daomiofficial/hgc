<!--
  DIALOG-SHELL

  Nur der Rahmen für Overlays: q-dialog + Karte, Breite, optionaler Kopf,
  Body-Slot und eine Aktionszeile. Keine Fachlogik, keine Events außer dem
  v-model.

  Verwendung:
    <DialogShell v-model="open" title="…">
      Inhalt
      <template #actions>
        <q-btn …/>
      </template>
    </DialogShell>

  `width` ist die Testbreite (420 px); unter 480 px greift der Viewport-Deckel.
-->
<template>
  <q-dialog
    :model-value="modelValue"
    :persistent="persistent || floating"
    :seamless="floating"
    :maximized="maximized"
    :position="position"
    transition-show="scale"
    transition-hide="scale"
    @update:model-value="value => emit('update:modelValue', value)"
  >
    <q-card
      class="dialog-shell"
      :class="{'dialog-shell--parchment': parchment}"
      :style="cardStyle"
    >
      <div
        v-if="title || $slots.header"
        class="dialog-shell__head"
        :class="{
          'dialog-shell__head--floating': floating,
          'dialog-shell__head--draggable': draggable
        }"
        @pointerdown="startDrag"
      >
        <slot name="header">
          <div class="text-subtitle1 text-weight-bold">{{ title }}</div>
        </slot>

        <q-btn
          v-if="floating"
          flat
          round
          dense
          icon="close"
          class="dialog-shell__close toolbar-btn"
          :aria-label="$t('global.label.close')"
          @pointerdown.stop
          @click="emit('update:modelValue', false)"
        />
      </div>

      <slot/>

      <template v-if="$slots.actions">
        <q-separator/>

        <q-card-actions class="dialog-shell__actions q-pa-none q-gutter-x-xs row">
          <slot name="actions"/>
        </q-card-actions>
      </template>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {computed, onBeforeUnmount, ref, watch} from 'vue'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  // Optionaler Kopf; ohne Titel und ohne #header entfällt er ganz.
  title: {
    type: String,
    default: ''
  },
  width: {
    type: Number,
    default: 420
  },
  persistent: {
    type: Boolean,
    default: false
  },
  /*
   * Floating/nicht-modal: kein Backdrop, Hintergrund bleibt bedienbar,
   * Dialog bleibt bis zum expliziten Schließen (X/Button) offen.
   */
  floating: {
    type: Boolean,
    default: false
  },
  // Verschiebbar über den Header (nur Header zieht; Buttons/Inputs nicht).
  draggable: {
    type: Boolean,
    default: false
  },
  maximized: {
    type: Boolean,
    default: false
  },
  position: {
    type: String,
    default: 'standard'
  },
  /*
   * Opt-in Papier-/Karten-Optik wie `WrapperCard appearance="parchment"`:
   * beige Fläche, braune Kante, Serif, gestrichelte Innenkante.
   * Bestehende Dialoge bleiben unverändert (Default false).
   */
  parchment: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:modelValue'])

const dragOffset = ref({x: 0, y: 0})
let dragState = null

function startDrag(event) {
  if (!props.draggable) {
    return
  }

  if (event.pointerType === 'mouse' && event.button !== 0) {
    return
  }

  if (event.target?.closest?.('button, a, input, select, textarea, [data-no-drag]')) {
    return
  }

  dragState = {
    startX: event.clientX,
    startY: event.clientY,
    baseX: dragOffset.value.x,
    baseY: dragOffset.value.y
  }

  window.addEventListener('pointermove', handleDrag)
  window.addEventListener('pointerup', stopDrag, {once: true})
  window.addEventListener('pointercancel', stopDrag, {once: true})
  event.preventDefault()
}

function handleDrag(event) {
  if (!dragState) {
    return
  }

  dragOffset.value = {
    x: dragState.baseX + event.clientX - dragState.startX,
    y: dragState.baseY + event.clientY - dragState.startY
  }
}

function stopDrag() {
  dragState = null
  window.removeEventListener('pointermove', handleDrag)
  window.removeEventListener('pointerup', stopDrag)
  window.removeEventListener('pointercancel', stopDrag)
}

watch(
  () => props.modelValue,
  value => {
    if (!value) {
      stopDrag()
      dragOffset.value = {x: 0, y: 0}
    }
  }
)

onBeforeUnmount(stopDrag)

const cardStyle = computed(() => ({
  width: `${props.width}px`,
  maxWidth: 'calc(100vw - 32px)',
  ...(props.draggable
    ? {
      transform: `translate(${dragOffset.value.x}px, ${dragOffset.value.y}px)`,
      willChange: 'transform'
    }
    : {})
}))
</script>

<style scoped>
/*
 * TESTWERTE (bewusst deutlich): weißer Glow außen + Innenkante, damit die
 * 3D-Tiefe sicher sichtbar ist. Nach der Abnahme wieder auf feinere Werte.
 */
body.body--dark .dialog-shell {
  background-image: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.07),
    transparent 42%
  );
  box-shadow:
    white 0 0 15px 5px,
    inset 0 2px 0 rgba(255, 255, 255, 0.22),
    inset 0 -2px 0 rgba(0, 0, 0, 0.85),
    inset 0 14px 26px -14px rgba(255, 255, 255, 0.20),
    inset 0 -14px 26px -14px rgba(0, 0, 0, 0.70);
}

body.body--light .dialog-shell {
  background-image: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.9),
    transparent 42%
  );
  box-shadow:
    0 12px 32px rgba(0, 0, 0, 0.18),
    inset 0 2px 0 rgba(255, 255, 255, 1),
    inset 0 -2px 0 rgba(0, 0, 0, 0.10),
    inset 0 14px 26px -14px rgba(0, 0, 0, 0.08);
}

.dialog-shell {
  overflow: hidden;
}

/*
 * `parchment` = Papier-Optik (wie WrapperCard). Der Verlauf liegt in einer
 * eigenen Variable, weil `.q-dark` (Quasar setzt es auf jeder Karte im Dark
 * Mode) sonst `background` überschreibt und der Dialog farblos bliebe.
 */
.dialog-shell--parchment {
  --hgc-parchment-background:
    radial-gradient(
      circle at 18% 12%,
      rgba(255, 255, 255, 0.35),
      transparent 38%
    ),
    radial-gradient(
      ellipse at 82% 24%,
      rgba(150, 100, 35, 0.14),
      transparent 52%
    ),
    radial-gradient(
      ellipse at center,
      #f4dfaa 0%,
      #e8c987 70%,
      #d5b36c 100%
    );

  position: relative;

  color: #3d2a16;

  font-family: Georgia, 'Times New Roman', serif;
  line-height: 1.5;

  background: var(--hgc-parchment-background);
  background-color: #e8c987;

  border: 2px solid #76552d;
  border-radius: 2px;

  outline: 1px solid rgba(90, 55, 20, 0.35);
  outline-offset: 3px;

  box-shadow:
    3px 4px 12px rgba(40, 25, 10, 0.45),
    inset 0 0 16px rgba(90, 55, 20, 0.18);
}

/* Dark Mode: weißen Test-Glow ersetzen, Papier aber behalten. */
body.body--dark .dialog-shell--parchment {
  color: #3d2a16;

  background: var(--hgc-parchment-background);
  background-color: #e8c987;

  box-shadow:
    3px 4px 12px rgba(0, 0, 0, 0.55),
    inset 0 0 16px rgba(90, 55, 20, 0.18);
}

.dialog-shell--parchment::before {
  content: '';

  position: absolute;
  inset: 5px;

  border: 1px dashed rgba(90, 55, 20, 0.3);
  border-radius: 1px;

  pointer-events: none;
}

.dialog-shell--parchment .q-separator {
  background: rgba(90, 55, 20, 0.35);
}

.dialog-shell--parchment .text-primary {
  color: #76552d;
}

.dialog-shell__head {
  padding: 16px 16px 8px;
}

.dialog-shell__head--floating {
  display: flex;
  align-items: center;
  gap: 8px;
}

.dialog-shell__head--floating > :first-child {
  flex: 1 1 auto;
  min-width: 0;
}

.dialog-shell__close {
  flex: 0 0 auto;
}

.dialog-shell__head--draggable {
  cursor: grab;
  touch-action: none;
  user-select: none;
}

.dialog-shell__head--draggable:active {
  cursor: grabbing;
}

.dialog-shell__actions {
  flex-wrap: nowrap;
}
</style>
