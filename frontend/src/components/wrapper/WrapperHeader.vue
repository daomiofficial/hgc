<template>
  <div class="q-pa-md row">
    <!-- BACK BUTTON -->
    <div v-if="enableBackButton" class="col-auto q-my-auto">
      <q-btn
        flat
        icon="mdi-arrow-left"
        :to="backButtonRouteTo"
      >
        <q-tooltip>{{ $t('global.label.back') }}</q-tooltip>
      </q-btn>
    </div>

    <!-- HEADER TITLE -->
    <div class="col text-h4 text-weight-bolder text-uppercase text-center full-width">
      {{ title }}
    </div>

    <!-- INFO BUTTON WITH SLOT -->
    <div v-if="$slots.info" class="col-auto q-my-auto">
      <q-btn
        flat
        round
        dense
        class="toolbar-btn"
        color="primary"
        icon="mdi-help-circle-outline"
        @click="showInfoDialog = true"
      >
        <q-tooltip>Informationen</q-tooltip>
      </q-btn>

      <q-dialog v-model="showInfoDialog">
        <q-card style="min-width: 300px; max-width: 600px">
          <q-card-section class="row items-center">
            <div class="text-h6">Informationen</div>
            <q-space/>
            <q-btn
              flat
              round
              dense
              icon="close"
              v-close-popup
            />
          </q-card-section>

          <q-separator/>

          <q-card-section>
            <slot name="info"/>
          </q-card-section>
        </q-card>
      </q-dialog>
    </div>
  </div>
  <q-separator/>
</template>

<script setup>
import {ref} from "vue";

defineProps({
  title: {
    type: String,
    required: true
  },
  enableBackButton: {
    type: Boolean,
    default: false
  },
  backButtonRouteTo: {
    type: String,
    default: ''
  }
})

const showInfoDialog = ref(false)
</script>
