<template>
  <q-dialog
    :model-value="modelValue"
    @update:model-value="updateVisible"
    @show="dontAsk = false"
  >
    <q-card class="confirm-delete-dialog">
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
</style>
