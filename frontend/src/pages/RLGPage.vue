<template>
  <q-page>
    <div class="rlg-page">
      <BackgroundStars v-if="rlgSettingsStore.backgroundStars"/>
      <div class="rlg-settings">
        <SettingsButton/>
      </div>
      <PageBuilder/>
    </div>
  </q-page>
</template>

<script setup>
import SettingsButton from "@/components/RLG/SettingsButton.vue";
import PageBuilder from "@/components/RLG/PageBuilder.vue";
import BackgroundStars from "@/data/RLG/BackgroundStars.vue";
import {useRLGSettingsStore} from '@/stores/RLG/settings-store'

const rlgSettingsStore = useRLGSettingsStore()

</script>

<style lang="scss">
.rlg-page {
  width: 100%;
  max-width: var(--content-max-width);
  margin: 0 auto 16px;
}

.rlg-settings {
  display: flex;
  justify-content: space-around;
  padding: 16px;
}

.stars {
  position: fixed;
  background: #f1f1f1;
  z-index: 1;
  border-radius: 100%;
  overflow: hidden;
}

@keyframes blinker {
  50% {
    opacity: 0.25;
  }
}

@keyframes slider {
  0% {
    transform: translateY(-200px);
    filter: opacity(0%);
  }

  10% {
    transform: translateY(-160px);
    filter: opacity(100%);
  }

  90% {
    transform: translateY(160px);
    filter: opacity(100%);
  }

  100% {
    transform: translateY(200px);
    filter: opacity(0%);
  }
}

:deep(.q-table th),
:deep(.q-table td) {
  padding: 0 !important;
}

:deep(.q-table--dense .q-table th),
:deep(.q-table--dense .q-table td) {
  padding: 0 !important;
}

:deep(.inputFieldContainer) {
  min-width: 30px;
}

:deep(.inputField) {
  max-width: 24px;
  display: inline-block;
}

:deep(input[type="number"]::-webkit-outer-spin-button),
:deep(input[type="number"]::-webkit-inner-spin-button) {
  -webkit-appearance: none;
  margin: 0;
}

:deep(input[type="number"]) {
  -moz-appearance: textfield;
}

:deep(.q-checkbox__inner) {
  font-size: 30px;
}

:deep(.q-checkbox__bg) {
  top: 12.5%;
  left: 12.5%;
  width: 75%;
  height: 75%;
}

:deep(.q-checkbox--dense .q-checkbox__inner) {
  font-size: 60px;
}

:deep(.q-checkbox--dense .q-checkbox__bg) {
  top: 12.5%;
  left: 12.5%;
  width: 75%;
  height: 75%;
}
</style>
