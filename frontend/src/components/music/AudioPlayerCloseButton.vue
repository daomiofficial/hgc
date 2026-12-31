<template>
  <q-btn
    dense
    round
    flat
    :ripple="false"
    class="btn--no-hover toolbar-btn audio-player__close-btn"
    icon="mdi-close"
    @click="handleCloseClick"
  >
    <q-tooltip>{{ t('audioPlayer.close.tooltip') }}</q-tooltip>
  </q-btn>
</template>

<script setup>
import {useI18n} from 'vue-i18n'
import {useMusicPlayer} from '@/composables/useMusicPlayer'

const props = defineProps({
  // Optional eigener Player-Controller (Layer-Instanzen); sonst Haupt-Player.
  player: {
    type: Object,
    default: null
  }
})

const {t} = useI18n()
const defaultPlayer = props.player ? null : useMusicPlayer()
const playerApi = props.player ?? defaultPlayer
const {stopPlayer} = playerApi

// X beendet den Player immer vollständig (stoppen, UI weg, Layer unmounten).
function handleCloseClick() {
  stopPlayer()
}
</script>
