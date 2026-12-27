<template>
  <q-btn
    dense
    round
    flat
    :ripple="false"
    class="btn--no-hover toolbar-btn audio-player__close-btn"
    :class="{'audio-player__btn-menu-open': menuOpen}"
    icon="mdi-close"
    @click="handleCloseClick"
  >
    <q-tooltip>{{ t('audioPlayer.close.tooltip') }}</q-tooltip>

    <!-- Rückfrage nur bei laufender Wiedergabe; gestoppt/pausiert schließt X direkt. -->
    <q-menu
      v-if="isPlaying"
      v-model="menuOpen"
      anchor="top right"
      self="bottom right"
    >
      <q-list dense style="min-width: 240px">
        <q-item clickable dense v-close-popup @click="stopPlayer">
          <q-item-section avatar>
            <q-icon name="mdi-stop-circle-outline" />
          </q-item-section>
          <q-item-section>
            <q-item-label>{{ t('audioPlayer.close.stop') }}</q-item-label>
          </q-item-section>
        </q-item>

        <q-item clickable dense v-close-popup @click="closePlayer">
          <q-item-section avatar>
            <q-icon name="mdi-close-box-outline" />
          </q-item-section>
          <q-item-section>
            <q-item-label>{{ t('audioPlayer.close.closeOnly') }}</q-item-label>
          </q-item-section>
        </q-item>
      </q-list>
    </q-menu>
  </q-btn>
</template>

<script setup>
import {ref, watch} from 'vue'
import {useI18n} from 'vue-i18n'
import {useMusicPlayer} from '@/composables/useMusicPlayer'

const {t} = useI18n()
const {closePlayer, stopPlayer, isPlaying} = useMusicPlayer()

const menuOpen = ref(false)

function handleCloseClick() {
  if (!isPlaying.value) {
    closePlayer()
  }
}

watch(isPlaying, playing => {
  if (!playing) {
    menuOpen.value = false
  }
})
</script>
