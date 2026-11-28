<template>
  <!-- BUTTON: VIDEO OPTIONS (standard oder volle Kartenhöhe) -->
  <q-btn
    flat
    round
    dense
    icon="more_vert"
    class="entry-options-btn toolbar-btn"
    :class="{
      'entry-options-btn--full': fullHeight,
      'playlist-check-done': !showCheck && done
    }"
    :aria-label="$t('workoutBuilder.videoOptions')"
    @pointerdown.stop
    @click.stop
  >
    <!-- Offline-Badge oben rechts auf dem Button -->
    <span
      v-if="offline"
      class="entry-options-btn__badge"
    >
      <q-icon
        name="o_offline_pin"
        size="11px"
      />
    </span>

    <q-menu>
      <q-list dense style="min-width: 210px">
        <!-- Status-Sektion: Verfügbarkeit -->
        <q-item class="entry-options-status">
          <q-item-section avatar>
            <q-icon
              :name="offline ? 'o_offline_pin' : 'mdi-cloud-outline'"
              :class="offline ? 'text-primary' : undefined"
              size="18px"
            />
          </q-item-section>

          <q-item-section>
            {{ offline
              ? $t('workoutBuilder.offlineAvailable')
              : $t('workoutBuilder.onlineOnly') }}
          </q-item-section>
        </q-item>

        <q-separator/>

        <!-- Check, wenn die Spalte ausgeblendet ist -->
        <q-item
          v-if="showCheck"
          clickable
          v-close-popup
          @click.stop="emit('toggle-check', $event)"
        >
          <q-item-section avatar>
            <q-icon
              :name="checked
                ? 'mdi-checkbox-marked-outline'
                : 'mdi-checkbox-blank-outline'"
              :color="checked ? 'primary' : undefined"
            />
          </q-item-section>

          <q-item-section>
            {{ checked
              ? $t('workoutBuilder.entryOptions.checked')
              : $t('workoutBuilder.entryOptions.notChecked') }}
          </q-item-section>
        </q-item>

        <!-- Track video (Library-Spalte) -->
        <q-item
          v-if="showTrack"
          clickable
          v-close-popup
          @click.stop="emit('track', $event)"
        >
          <q-item-section avatar>
            <q-icon name="fitness_center"/>
          </q-item-section>

          <q-item-section>
            {{ $t('workoutBuilder.entryOptions.trackVideo') }}
          </q-item-section>
        </q-item>

        <!-- Löschen -->
        <q-item
          v-if="showDelete"
          clickable
          v-close-popup
          @click.stop="emit('delete')"
        >
          <q-item-section avatar>
            <q-icon name="delete"/>
          </q-item-section>

          <q-item-section>
            {{ $t('workoutBuilder.entryOptions.deleteVideo') }}
          </q-item-section>
        </q-item>
      </q-list>
    </q-menu>
  </q-btn>
</template>

<script setup>
defineProps({
  // Volle Kartenhöhe (rechte Kante des Listeneintrags).
  fullHeight: {
    type: Boolean,
    default: false
  },
  // Lokale Datei verfügbar?
  offline: {
    type: Boolean,
    default: false
  },
  showCheck: {
    type: Boolean,
    default: false
  },
  showTrack: {
    type: Boolean,
    default: false
  },
  showDelete: {
    type: Boolean,
    default: true
  },
  checked: {
    type: Boolean,
    default: false
  },
  done: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['toggle-check', 'track', 'delete'])
</script>

<style scoped>
.entry-options-btn__badge {
  position: absolute;
  top: 1px;
  right: 2px;

  z-index: 1;

  display: flex;
  align-items: center;

  color: var(--q-primary);
  pointer-events: none;
}
</style>
