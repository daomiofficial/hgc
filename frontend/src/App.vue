<template>
  <router-view />
</template>

<script>
import { defineComponent } from 'vue'
import { preloadEmojiPickerOnIdle } from '@/composables/useEmojiPicker'

export default defineComponent({
  name: 'App',
  mounted() {
    // Emoji-Picker-Bundle in einer ruhigen Sekunde vorladen, damit das erste
    // Öffnen im Skill-Detail-Panel nicht wartet.
    preloadEmojiPickerOnIdle()
  }
})
</script>
