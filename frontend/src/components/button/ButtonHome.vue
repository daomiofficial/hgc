<template>
    <ButtonLayoutLink
    to="/"
    :class="[$q.screen.lt.sm ? 'q-px-sm' : 'q-pr-lg']"
  >
    <span
      v-if="$q.screen.gt.xs"
      class="layout-header-text q-my-auto q-mr-sm"
    >
      {{ $t('global.title.the') }}
    </span>

    <img
      src="/hgc_logo_cut_leaf.png"
      :alt="$t('global.error.imageNotFound')"
      class="q-my-auto"
      :class="[$q.screen.gt.xs ? 'q-mr-sm' : '']"
      :style="$q.screen.lt.sm
        ? 'width: 32px; height: auto;'
        : 'width: clamp(40px, min(8vmin, 5vw), 90px); height: auto;'"
    />

    <span
      v-if="$q.screen.gt.xs"
      class="layout-header-text q-my-auto"
    >
      Human<br>Growth<br>Club
    </span>
  </ButtonLayoutLink>
</template>

<script setup>
import {useQuasar} from 'quasar'
import ButtonLayoutLink from '@/components/button/ButtonLayoutLink.vue'

const $q = useQuasar()
</script>
