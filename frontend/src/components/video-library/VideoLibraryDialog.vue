<template>
  <q-dialog v-model="dialogVisible">
    <q-card style="width: 700px; max-width: 90vw;">
      <!-- HEADER -->
      <q-card-section class="row items-center">
        <div class="text-h6">
          Manage Video Library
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
      <VideoLibraryContent/>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {computed} from 'vue'
import VideoLibraryContent from "@/components/video-library/VideoLibraryContent.vue";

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
