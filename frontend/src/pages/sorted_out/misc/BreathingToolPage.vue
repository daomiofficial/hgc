<template>
  <q-page>
    <!-- Page Wrapper  -->
    <div class="row q-pa-md flex-center">
      <q-card
        :flat="StoreConfig.darkmodeActive"
        :bordered="StoreConfig.darkmodeActive"
        class="full-width"
        style="max-width: 800px"
      >
        <q-card-section>

        <!-- AUDIO PLAYER: BREATH IN -->
        <div>
          <!-- HEADER -->
          <div class="text-h6 text-primary q-ml-xs">Breath In:</div>

          <!-- Audio Player -->
          <div class="q-mt-xs">
            <audio ref="refAudioBreathIn" controls class="full-width rounded-borders audioPlayer">
              <source src="../../../assets/breathing/breath_in_3.wav" type="audio/wav">
              Your browser does not support the audio element.
            </audio>
          </div>

          <!-- Controls -->
          <div class="q-mb-xs row q-gutter-x-sm">
            <!-- BUTTON: Loop -->
            <q-checkbox
              checked-icon="loop"
              unchecked-icon="loop"
              v-model="audioBreathInControls.loop"
            />
            <!-- SLIDER: Playback Rate -->
            <div class="q-my-auto">
              Playback Rate:
            </div>
            <q-slider
              class="col q-mx-md q-my-auto"
              label-always
              :min="0.5" :max="3" :step="0.1"
              v-model="audioBreathInControls.playbackRate"
              :label-value="audioBreathInControls.playbackRate"
            />
          </div>
        </div>

        <q-separator />

        <!-- AUDIO PLAYER: BREATH OUT -->
        <div>
          <!-- HEADER -->
          <div class="text-h6 text-primary q-ml-xs q-mt-sm">Breath Out:</div>

          <!-- AUDIO PLAYER -->
          <div class="q-mt-xs">
            <audio ref="refAudioBreathOut" controls class="full-width rounded-borders audioPlayer">
              <source src="../../../assets/breathing/breath_out_3.wav" type="audio/wav">
              Your browser does not support the audio element.
            </audio>
          </div>

          <!-- CONTROLS -->
          <div class="q-mb-xs row q-gutter-x-sm">
            <!-- BUTTON: LOOP -->
            <q-checkbox
              checked-icon="loop"
              unchecked-icon="loop"
              v-model="audioBreathOutControls.loop"
            />
            <!-- SLIDER: PLAYBACK RATE -->
            <div class="q-my-auto">
              Playback Rate:
            </div>
            <q-slider
              class="col q-mx-md q-my-auto"
              label-always
              :min="0.5" :max="3" :step="0.1"
              v-model="audioBreathOutControls.playbackRate"
              :label-value="audioBreathOutControls.playbackRate"
            />
          </div>
        </div>

        </q-card-section>
      </q-card>
    </div>
  </q-page>
</template>

<script>
import { defineComponent, ref, watch } from 'vue'

import { storeConfig } from '@/stores/storeConfig'

export default defineComponent({
  name: 'BreathingTool',

  setup () {
    // VARIABLES
    // global
    const StoreConfig = storeConfig()
    // local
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

    // LIFECYCLE HOOKS
    watch([audioBreathInControls.value], () => {
      const audio = refAudioBreathIn.value
      const controls = audioBreathInControls.value

      audio.playbackRate = controls.playbackRate
      audio.loop = controls.loop
    }, { deep: true })

    watch([audioBreathOutControls.value], () => {
      const audio = refAudioBreathOut.value
      const controls = audioBreathOutControls.value

      audio.playbackRate = controls.playbackRate
      audio.loop = controls.loop
    }, { deep: true })

    // FUNCTIONS
    // function func () {
    //   console.log(audio)
    // }

    return {
      StoreConfig,
      refAudioBreathIn,
      refAudioBreathOut,
      audioBreathInControls,
      audioBreathOutControls
    }
  }
})
</script>

<style scoped>
.audioPlayer {
  background-color: white;
  color: red;
}
</style>
