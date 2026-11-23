<template>
  <q-btn
    flat
    round
    dense
    icon="mdi-music"
    :size="$q.screen.lt.xs ? 'sm' : 'md'"
    :aria-label="$t('header.musicPlayer')"
    @click="togglePlayer"
  >
    <q-tooltip>{{ $t('header.musicPlayer') }}</q-tooltip>
  </q-btn>
</template>

<script setup>
import {useQuasar} from "quasar";
import {useMusicPlayer} from "@/composables/useMusicPlayer";

const $q = useQuasar()
const {togglePlayer} = useMusicPlayer()
</script>
