<template>
  <q-btn
    dense
    round
    flat
    :ripple="false"
    class="btn--no-hover toolbar-btn audio-player__close-btn"
    :class="{'audio-player__btn-menu-open': menuOpen}"
    icon="mdi-close"
  >
    <q-tooltip>{{ t('audioPlayer.close.tooltip') }}</q-tooltip>

    <q-menu v-model="menuOpen" anchor="top right" self="bottom right">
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
import {ref} from 'vue'
import {useI18n} from 'vue-i18n'
import {useMusicPlayer} from '@/composables/useMusicPlayer'

const {t} = useI18n()
const {closePlayer, stopPlayer} = useMusicPlayer()

const menuOpen = ref(false)
</script>
