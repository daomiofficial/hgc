<template>
  <router-view />
</template>

<script>
import { defineComponent } from 'vue'
import { preloadEmojiPickerOnIdle } from '@/composables/useEmojiPicker'
import { useStoreFileLinks } from '@/stores/files/storeFileLinks'

export default defineComponent({
  name: 'App',
  mounted() {
    // Emoji-Picker-Bundle in einer ruhigen Sekunde vorladen, damit das erste
    // Öffnen im Skill-Detail-Panel nicht wartet.
    preloadEmojiPickerOnIdle()

    // File-Link-Registry früh laden; Phase A hat noch keine UI, aber
    // Resolver/Adapter sollen ab dem ersten Aufruf gefüllt sein.
    void useStoreFileLinks().loadStore()
  }
})
</script>
