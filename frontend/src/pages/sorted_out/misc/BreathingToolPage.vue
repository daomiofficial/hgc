<template>
  <q-page>
    <!-- Page Wrapper -->
    <div class="row q-pa-md flex-center">
      <q-card
        :flat="$q.dark.isActive"
        :bordered="$q.dark.isActive"
        class="full-width"
        style="max-width: 800px"
      >
        <q-card-section>

          <!-- AUDIO PLAYER: BREATH IN -->
          <div>
            <!-- HEADER -->
            <div class="text-h6 text-primary q-ml-xs">
              Breath In:
            </div>

            <!-- AUDIO PLAYER -->
            <div class="q-mt-xs">
              <audio
                ref="refAudioBreathIn"
                controls
                class="full-width rounded-borders audioPlayer"
              >
                <source
                  src="../../../assets/breathing/breath_in_3.wav"
                  type="audio/wav"
                >
                Your browser does not support the audio element.
              </audio>
            </div>

            <!-- CONTROLS -->
            <div class="q-mb-xs row q-gutter-x-sm">
              <!-- BUTTON: LOOP -->
              <q-checkbox
                v-model="audioBreathInControls.loop"
                checked-icon="loop"
                unchecked-icon="loop"
              />

              <!-- SLIDER: PLAYBACK RATE -->
              <div class="q-my-auto">
                Playback Rate:
              </div>

              <q-slider
                v-model="audioBreathInControls.playbackRate"
                class="col q-mx-md q-my-auto"
                label-always
                :min="0.5"
                :max="3"
                :step="0.1"
                :label-value="audioBreathInControls.playbackRate"
              />
            </div>
          </div>

          <q-separator />

          <!-- AUDIO PLAYER: BREATH OUT -->
          <div>
            <!-- HEADER -->
            <div class="text-h6 text-primary q-ml-xs q-mt-sm">
              Breath Out:
            </div>

            <!-- AUDIO PLAYER -->
            <div class="q-mt-xs">
              <audio
                ref="refAudioBreathOut"
                controls
                class="full-width rounded-borders audioPlayer"
              >
                <source
                  src="../../../assets/breathing/breath_out_3.wav"
                  type="audio/wav"
                >
                Your browser does not support the audio element.
              </audio>
            </div>

            <!-- CONTROLS -->
            <div class="q-mb-xs row q-gutter-x-sm">
              <!-- BUTTON: LOOP -->
              <q-checkbox
                v-model="audioBreathOutControls.loop"
                checked-icon="loop"
                unchecked-icon="loop"
              />

              <!-- SLIDER: PLAYBACK RATE -->
              <div class="q-my-auto">
                Playback Rate:
              </div>

              <q-slider
                v-model="audioBreathOutControls.playbackRate"
                class="col q-mx-md q-my-auto"
                label-always
                :min="0.5"
                :max="3"
                :step="0.1"
                :label-value="audioBreathOutControls.playbackRate"
              />
            </div>
          </div>

        </q-card-section>
      </q-card>
    </div>
  </q-page>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useQuasar } from 'quasar'

// region VARIABLES

const $q = useQuasar()

const refAudioBreathIn = ref(null)
const refAudioBreathOut = ref(null)

const audioBreathInControls = ref({
  playbackRate: 1,
  loop: true
})

const audioBreathOutControls = ref({
  playbackRate: 1,
  loop: true
})

// endregion

// region WATCHERS

/**
 * Apply Breath In audio controls to the audio element
 */
watch(
  audioBreathInControls,
  (controls) => {
    const audio = refAudioBreathIn.value

    if (!audio) return

    audio.playbackRate = controls.playbackRate
    audio.loop = controls.loop
  },
  { deep: true, immediate: true }
)

/**
 * Apply Breath Out audio controls to the audio element
 */
watch(
  audioBreathOutControls,
  (controls) => {
    const audio = refAudioBreathOut.value

    if (!audio) return

    audio.playbackRate = controls.playbackRate
    audio.loop = controls.loop
  },
  { deep: true, immediate: true }
)

// endregion
</script>

<style scoped>
.audioPlayer {
  background-color: white;
  color: red;
}
</style>
