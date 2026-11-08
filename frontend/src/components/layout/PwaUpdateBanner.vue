<!-- PWA-Update-Banner -->
<!-- Erscheint, sobald ein neuer Service Worker bereitliegt. -->
<!-- Der Reload passiert erst nach dem Klick (kontrolliertes Update). -->

<template>
  <q-banner
    v-if="visible"
    dense
    class="pwa-update-banner bg-primary text-white"
  >
    <template #avatar>
      <q-icon name="system_update" />
    </template>

    <div class="text-body2">
      Neue Version verfügbar – jetzt neu laden, um sie zu verwenden.
    </div>

    <template #action>
      <q-btn
        flat
        dense
        no-caps
        label="Später"
        @click="dismiss"
      />
      <q-btn
        flat
        dense
        no-caps
        :label="syncActivity ? 'Sync läuft …' : 'Jetzt neu laden'"
        :disable="syncActivity"
        @click="reload"
      />
    </template>
  </q-banner>
</template>

<script setup>
import {onMounted, onUnmounted, ref} from 'vue'

import {
  PWA_UPDATE_AVAILABLE_EVENT,
  activatePwaUpdate
} from '@/services/pwaUpdate'
import {syncActivity} from '@/services/sync/syncActivity'

// region STATE

const visible = ref(false)

// endregion STATE


// region FUNCTIONS

function handleAvailable() {
  visible.value = true
}

function dismiss() {
  visible.value = false
}

function reload() {
  // Nie mitten in einem Sync/Merge neu laden – das Pending-Journal
  // würde den Merge sonst als "unterbrochen" markieren.
  if (syncActivity.value) {
    return
  }

  visible.value = false
  activatePwaUpdate()
}

// endregion FUNCTIONS


// region LIFECYCLE

onMounted(() => {
  window.addEventListener(PWA_UPDATE_AVAILABLE_EVENT, handleAvailable)
})

onUnmounted(() => {
  window.removeEventListener(PWA_UPDATE_AVAILABLE_EVENT, handleAvailable)
})

// endregion LIFECYCLE
</script>

<style scoped>
.pwa-update-banner {
  position: sticky;
  top: 0;
  z-index: 2000;
}
</style>
