<template>
  <q-card style="min-width: 300px" @keydown.enter="onEnter">
    <!-- HEADER -->
    <div class="h-3 q-mx-md q-my-sm">{{ title }}</div>

    <q-separator/>

    <!-- CONTENT -->
    <slot/>

    <q-separator v-if="$slots.default"/>

    <!-- FOOTER -->
    <div class="row">
      <q-btn
        flat dense
        v-close-popup
        class="q-pa-md col"
        type="submit"
        @click="$emit('onSave')"
        color="primary"
        icon="fas fa-check"
        :aria-label="$t('global.label.save')"
        :label="$t('global.label.save')"
      />

      <q-separator vertical/>

      <q-btn
        flat dense
        v-close-popup
        class="q-pa-md col"
        @click="$emit('onCancel')"
        icon="fas fa-close"
        :aria-label="$t('global.label.cancel')"
        :label="$t('global.label.cancel')"
      />
    </div>
  </q-card>
</template>

<script setup>
const props = defineProps({
  title: {
    required: true,
    type: String
  },
  // Enter im Dialog soll standardmäßig speichern. Für Dialoge, in denen
  // Enter nur den Fokus weiterbewegen soll, gezielt abschalten.
  submitOnEnter: {
    type: Boolean,
    default: true
  }
})

const emit = defineEmits(['onSave', 'onCancel'])

function onEnter() {
  if (props.submitOnEnter) {
    emit('onSave')
  }
}
</script>
