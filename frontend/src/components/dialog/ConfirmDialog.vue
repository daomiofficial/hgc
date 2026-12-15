<template>
  <DialogShell
    :model-value="visible"
    :title="title"
    :persistent="isPersistent || floating"
    :floating="floating"
    :draggable="draggable"
    :parchment="parchment"
    @update:model-value="value => emit('update:visible', value)"
  >
    <slot/>

    <template #actions>
      <q-btn
        v-if="!disableCloseEvent"
        flat
        square
        class="col toolbar-btn"
        style="min-width: 100px"
        :label="resolvedCloseLabel"
        @click="emit('onCloseEvent')"
      />

      <q-btn
        v-if="!disableOkEvent"
        flat
        square
        class="col toolbar-btn"
        :class="$q.dark.isActive ? 'bg-primary' : 'bg-accent'"
        style="min-width: 100px"
        :label="resolvedOkLabel"
        @click="emit('onOkEvent')"
      />
    </template>
  </DialogShell>
</template>

<script setup>
import {computed} from 'vue'
import {useQuasar} from 'quasar'
import {useI18n} from 'vue-i18n'

import DialogShell from '@/components/dialog/DialogShell.vue'

const props = defineProps({
  visible: {
    type: Boolean,
    required: true
  },
  isPersistent: {
    type: Boolean
  },
  /*
   * Floating/nicht-modal (Default aus): kein Backdrop, Hintergrund bleibt
   * bedienbar, bleibt offen bis X/Schließen-Button geklickt wird.
   */
  floating: {
    type: Boolean,
    default: false
  },
  // Verschiebbar über den Header (Default aus).
  draggable: {
    type: Boolean,
    default: false
  },
  disableCloseEvent: {
    type: Boolean
  },
  disableOkEvent: {
    type: Boolean
  },
  // Optionaler Kopf. Bleibt leer, solange die Aufrufer ihren Titel im Slot haben.
  title: {
    type: String,
    default: ''
  },
  // Kontextabhängige Labels; ohne Angabe greifen die i18n-Defaults.
  closeLabel: {
    type: String,
    default: ''
  },
  okLabel: {
    type: String,
    default: ''
  },
  // Papier-/Karten-Optik (wie WrapperCard `parchment`).
  parchment: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['onCloseEvent', 'onOkEvent', 'update:visible'])

const $q = useQuasar()
const {t} = useI18n()

const resolvedCloseLabel = computed(
  () => props.closeLabel || t('global.label.cancel')
)

const resolvedOkLabel = computed(
  () => props.okLabel || t('global.label.ok')
)
</script>
