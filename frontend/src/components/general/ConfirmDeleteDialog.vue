<template>
  <q-dialog
    :model-value="modelValue"
    @update:model-value="updateVisible"
    @show="dontAsk = false"
  >
    <q-card
      class="confirm-delete-dialog"
      :class="{'confirm-delete-dialog--parchment': parchment}"
    >
      <q-card-section class="text-h6">
        {{ title }}
      </q-card-section>

      <q-card-section>
        <slot>{{ message }}</slot>
      </q-card-section>

      <q-card-section class="q-pt-none">
        <q-checkbox
          v-model="dontAsk"
          dense
          :label="dontAskLabel"
        />
      </q-card-section>

      <q-card-actions align="right">
        <q-btn
          class="toolbar-btn"
          flat
          no-caps
          :label="cancelLabel"
          v-close-popup
        />

        <q-btn
          class="toolbar-btn"
          color="negative"
          no-caps
          :label="confirmLabel"
          @click="confirmDelete"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {ref} from 'vue'

/**
 * Bestätigungsdialog für Löschvorgänge.
 *
 * `dont-ask` gilt nur für die aufrufende Liste/Dialog-Session: Der Aufrufer
 * merkt sich den Wert und setzt ihn beim Schließen seines Dialogs zurück.
 * Beim erneuten Öffnen ist die Checkbox wieder aus.
 */
defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  title: {
    type: String,
    default: 'Löschen'
  },
  message: {
    type: String,
    default: ''
  },
  confirmLabel: {
    type: String,
    default: 'Löschen'
  },
  cancelLabel: {
    type: String,
    default: 'Abbrechen'
  },
  dontAskLabel: {
    type: String,
    default: 'Nicht mehr fragen'
  },
  /*
   * Opt-in Papier-/Karten-Optik (wie WrapperCard `parchment`).
   * Bestehende Dialoge bleiben unverändert (Default false).
   */
  parchment: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits([
  'update:modelValue',
  'confirm'
])

const dontAsk = ref(false)

function updateVisible(value) {
  emit('update:modelValue', value)
}

function confirmDelete() {
  emit('confirm', dontAsk.value)
  emit('update:modelValue', false)
}
</script>

<style scoped>
.confirm-delete-dialog {
  width: 100%;
  max-width: 460px;
}

/* Papier-/Karten-Optik (wie WrapperCard `parchment`). */
.confirm-delete-dialog--parchment {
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

/* Dark Mode: `.q-dark` überschreibt sonst Hintergrund und Textfarbe. */
body.body--dark .confirm-delete-dialog--parchment {
  color: #3d2a16;

  background: var(--hgc-parchment-background);
  background-color: #e8c987;

  box-shadow:
    3px 4px 12px rgba(0, 0, 0, 0.55),
    inset 0 0 16px rgba(90, 55, 20, 0.18);
}

.confirm-delete-dialog--parchment::before {
  content: '';

  position: absolute;
  inset: 5px;

  border: 1px dashed rgba(90, 55, 20, 0.3);
  border-radius: 1px;

  pointer-events: none;
}

.confirm-delete-dialog--parchment .text-primary {
  color: #76552d;
}

.confirm-delete-dialog--parchment :deep(.q-checkbox__inner--truthy) {
  color: #76552d;
}
</style>
