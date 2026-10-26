<template>
  <div class="wrapper-header q-pa-md">
    <!-- BACK BUTTON -->
    <div v-if="enableBackButton" class="wrapper-header-action wrapper-header-action-left">
      <q-btn
        flat
        icon="mdi-arrow-left"
        :to="backButtonRouteTo"
      >
        <q-tooltip>{{ $t('global.label.back') }}</q-tooltip>
      </q-btn>
    </div>

    <!-- HEADER TITLE -->
    <div class="wrapper-header-title text-h4 text-weight-bolder text-uppercase text-center">
      {{ title }}
    </div>

    <!-- INFO BUTTON WITH SLOT -->
    <div v-if="$slots.info" class="wrapper-header-action wrapper-header-action-right">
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

<style scoped>
.wrapper-header {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 64px;
}

.wrapper-header-action {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
}

.wrapper-header-action-left {
  left: 16px;
}

.wrapper-header-action-right {
  right: 16px;
}

.wrapper-header-title {
  width: 100%;
  max-width: calc(100% - 128px);
  white-space: normal;
  word-break: break-word;
  padding: 0 8px;
}
</style>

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
