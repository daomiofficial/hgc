<template>
  <q-toggle
    class="library-player-mode-toggle"
    :model-value="modelValue"
    dense
    color="primary"
    keep-color
    :checked-icon="modelValue ? 'mdi-play-box-multiple' : 'mdi-play-box-outline'"
    :unchecked-icon="modelValue ? 'mdi-play-box-multiple' : 'mdi-play-box-outline'"
    :aria-label="$t('libraryPlayerMode.aria')"
    @update:model-value="value => emit('update:modelValue', value === true)"
  >
    <q-tooltip :delay="300">
      {{ modelValue
        ? $t(mode === 'video' ? 'libraryPlayerMode.videoMode' : 'libraryPlayerMode.multiAudio')
        : $t('libraryPlayerMode.single') }}
    </q-tooltip>
  </q-toggle>
</template>

<script setup>
defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },

  // Bestimmt das aktive Tooltip-Label (Audio: Multi Audio-Player Modus,
  // Video: Video-Player-Modus).
  mode: {
    type: String,
    default: 'audio',
    validator: value => ['audio', 'video'].includes(value)
  }
})

const emit = defineEmits(['update:modelValue'])
</script>

<style scoped>
.library-player-mode-toggle {
  flex: 0 0 auto;
}
</style>
