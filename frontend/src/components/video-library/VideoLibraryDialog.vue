<template>
  <q-dialog v-model="dialogVisible">
    <q-card style="width: 700px; max-width: 90vw;">
      <!-- HEADER -->
      <q-card-section class="row items-center">
        <div class="text-h6">
          {{ $t('videoLibrary.dialogTitle') }}
        </div>

        <q-space/>

        <q-btn
          flat
          round
          dense
          icon="close"
          @click="dialogVisible = false"
        />
      </q-card-section>

      <q-separator/>

      <!-- VIDEO LIBRARY -->
      <VideoLibraryContent @select-video="openVideoInMiniPlayer" />
    </q-card>
  </q-dialog>
</template>

<script setup>
import {computed} from 'vue'
import VideoLibraryContent from "@/components/video-library/VideoLibraryContent.vue";
import {useVideoMiniPlayer} from '@/composables/useVideoMiniPlayer'

const {openMiniPlayer} = useVideoMiniPlayer()

function openVideoInMiniPlayer(video) {
  // Im Dialog gibt es keinen großen Seiten-Player; Auswahl/File-Link-Tab
  // startet das Video daher direkt im globalen Mini-Player.
  openMiniPlayer(video, {autoplay: true})
}

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits([
  'update:modelValue'
])

const dialogVisible = computed({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value)
})
</script>
