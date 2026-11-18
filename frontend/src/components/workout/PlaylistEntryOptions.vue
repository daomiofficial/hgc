<template>
  <!-- Trash nur im Edit-Mode (hängt an der Toolbar-Zeile) -->
  <q-btn
    v-if="withDelete"
    flat
    dense
    size="sm"
    icon="delete"
    class="list-toolbar-btn"
    style="border-radius: 4px 4px 0 0 !important;"
    @pointerdown.stop
    @click.stop="emit('delete')"
  >
    <q-tooltip :delay="500">
      {{ $t('global.label.deleteall') }}
    </q-tooltip>
  </q-btn>

  <!-- BUTTON: VIDEO OPTIONS -->
  <q-btn
    flat
    round
    dense
    icon="more_vert"
    class="entry-options-btn toolbar-btn"
    :class="{ 'playlist-check-done': !showCheckboxes && done }"
    style="border-radius: 4px 0 3px 0 !important;"
    @pointerdown.stop
    @click.stop
  >
    <q-menu>
      <q-list dense style="min-width: 180px">
        <!-- Check, wenn die Spalte ausgeblendet ist -->
        <q-item
          v-if="!showCheckboxes"
          clickable
          v-close-popup
          @click.stop="emit('toggle-check')"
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
            {{ checked ? 'Checked' : 'Not checked' }}
          </q-item-section>
        </q-item>

        <!-- Log reps (unabhängig vom Check) -->
        <q-item
          v-if="!isRepsVideo"
          clickable
          v-close-popup
          @click.stop="emit('log-reps')"
        >
          <q-item-section avatar>
            <q-icon name="exposure_plus_1"/>
          </q-item-section>

          <q-item-section>
            Log reps
          </q-item-section>
        </q-item>

        <!-- Löschen, wenn die Toolbar-Zeile keinen Trash-Button hat -->
        <q-item
          v-if="!withDelete"
          clickable
          v-close-popup
          @click.stop="emit('delete')"
        >
          <q-item-section avatar>
            <q-icon name="delete"/>
          </q-item-section>

          <q-item-section>
            Delete video
          </q-item-section>
        </q-item>
      </q-list>
    </q-menu>
  </q-btn>
</template>

<script setup>
import {computed} from 'vue'

const props = defineProps({
  // Playlist-Eintrag (nur trainingType wird gebraucht).
  video: {
    type: Object,
    required: true
  },
  // Edit-Mode: Trash-Button neben den Dots.
  withDelete: {
    type: Boolean,
    default: false
  },
  showCheckboxes: {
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

const emit = defineEmits(['toggle-check', 'log-reps', 'delete'])

// Sets/`reps` nutzt die Satz-Chips statt des Rep-Loggers.
const isRepsVideo = computed(() => props.video?.trainingType === 'reps')
</script>
