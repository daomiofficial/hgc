<template>
  <ButtonLayoutLink to="/" class="q-pr-lg">
    <span class="layout-header-text q-my-auto q-mr-sm">{{ $t('global.title.the') }}</span>
    <img
      src="/hgc_logo_cut_leaf.png"
      :alt="$t('global.error.imageNotFound')"
      class="q-my-auto q-mr-sm"
      style="width: 8vmin; height: auto;"
    />
    <span class="layout-header-text q-my-auto">Human<br>Growth<br>Club</span>
  </ButtonLayoutLink>
</template>

<script setup>
import ButtonLayoutLink from '@/components/button/ButtonLayoutLink.vue'
</script>
