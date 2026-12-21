<!--
  Kleiner Mini-Dialog für ein einzelnes Metafeld aus der View-Liste.
  Baut auf `DialogShell` (420 px), liefert nur Rahmen, Fehler-/Saving-Zustand
  und Abbrechen/Speichern; das Feld selbst kommt per Default-Slot.
-->
<template>
  <DialogShell
    :model-value="modelValue"
    :title="title"
    :width="420"
    :persistent="saving"
    @update:model-value="value => handleOpen(value)"
  >
    <q-card-section
      class="library-entry-field-dialog__body"
      @keydown.enter="handleEnter"
    >
      <slot />

      <div
        v-if="error"
        class="library-entry-field-dialog__error text-caption text-negative"
        role="alert"
      >
        {{ error }}
      </div>
    </q-card-section>

    <template #actions>
      <div class="library-entry-field-dialog__actions">
        <BtnWrapper
          class="library-entry-field-dialog__action"
          :label="$t('global.label.cancel')"
          :disable="saving"
          @click="close"
        />

        <BtnWrapper
          class="library-entry-field-dialog__action library-entry-field-dialog__action--save"
          color="primary"
          background="var(--q-secondary)"
          foreground="var(--q-primary)"
          :label="$t('global.label.save')"
          :disable="saveDisabled"
          :loading="saving"
          @click="emit('save')"
        />
      </div>
    </template>
  </DialogShell>
</template>

<script setup>
import BtnWrapper from '@/components/button/BtnWrapper.vue'
import DialogShell from '@/components/dialog/DialogShell.vue'
import {submitOnEnter} from '@/utils/enterSubmit'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  title: {
    type: String,
    default: ''
  },
  error: {
    type: String,
    default: ''
  },
  saving: {
    type: Boolean,
    default: false
  },
  saveDisabled: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:modelValue', 'save', 'close'])

function handleOpen(value) {
  if (props.saving) {
    return
  }

  emit('update:modelValue', value)

  if (!value) {
    emit('close')
  }
}

function close() {
  if (props.saving) {
    return
  }

  emit('update:modelValue', false)
  emit('close')
}

function handleEnter(event) {
  if (props.saving || props.saveDisabled) {
    return
  }

  submitOnEnter(event, () => emit('save'))
}
</script>

<style scoped lang="scss">
.library-entry-field-dialog__body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: min(60vh, 420px);
  padding: 12px 16px;
  overflow-y: auto;
}

.library-entry-field-dialog__error {
  line-height: 1.35;
}

.library-entry-field-dialog__actions {
  display: flex;
  width: 100%;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 8px 16px;
}

.library-entry-field-dialog__action {
  flex: 0 0 auto;
  min-width: 96px;
}

.library-entry-field-dialog__action .btn-wrapper__label {
  font-size: 13px;
}

.library-entry-field-dialog__action--save:hover {
  background: color-mix(in srgb, var(--q-secondary) 86%, currentColor) !important;
}

@media (max-width: 599px) {
  .library-entry-field-dialog__actions {
    padding: 8px 12px;
  }

  .library-entry-field-dialog__action {
    flex: 1 1 0;
  }
}
</style>
