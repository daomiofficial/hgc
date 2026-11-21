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
    :persistent="persistent"
    :maximized="maximized"
    :position="position"
    transition-show="scale"
    transition-hide="scale"
    @update:model-value="value => emit('update:modelValue', value)"
  >
    <q-card
      class="dialog-shell"
      :style="{ width: `${width}px`, maxWidth: 'calc(100vw - 32px)' }"
    >
      <div
        v-if="title || $slots.header"
        class="dialog-shell__head"
      >
        <slot name="header">
          <div class="text-subtitle1 text-weight-bold">{{ title }}</div>
        </slot>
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
defineProps({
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
  maximized: {
    type: Boolean,
    default: false
  },
  position: {
    type: String,
    default: 'standard'
  }
})

const emit = defineEmits(['update:modelValue'])
</script>

<style scoped>
/*
 * Der weiße Glow im Dark Mode ist die bisherige ConfirmDialog-Optik und wird
 * von allen Shell-Nutzern geteilt. Im Light Mode bleibt die Karte schattenlos.
 */
body.body--dark .dialog-shell {
  box-shadow: white 0 0 15px 5px;
}

.dialog-shell {
  overflow: hidden;
}

.dialog-shell__head {
  padding: 16px 16px 8px;
}

.dialog-shell__actions {
  flex-wrap: nowrap;
}
</style>
