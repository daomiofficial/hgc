<template>
  <q-card style="min-width: 300px" @keydown.enter="$emit('onSave')">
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
        class="q-pa-md q-pr-lg col"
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
        class="q-pa-md q-pr-lg col"
        @click="$emit('onCancel')"
        icon="fas fa-close"
        :aria-label="$t('global.label.cancel')"
        :label="$t('global.label.cancel')"
      />
    </div>
  </q-card>
</template>

<script setup>
defineProps({
  title: {
    required: true,
    type: String
  }
})
</script>
