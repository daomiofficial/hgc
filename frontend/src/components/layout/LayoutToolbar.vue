<template>
  <div class="full-width">
    <div class="row flex-center">
      <!-- button - knowledge base -->
      <ButtonLayoutLink
        v-if="$q.screen.gt.xs"
        to="/blog"
        :label="$t('blog.home.title')"
        class="layout-header-text"
      />

      <q-separator
        v-if="$q.screen.gt.xs"
        vertical inset
        class="q-my-lg"
      />

      <!-- button - about us -->
      <ButtonLayoutLink
        v-if="$q.screen.gt.xs"
        to="/about"
        :label="$t('navigation.aboutus.title')"
        class="layout-header-text"
      />

      <q-separator v-if="$q.screen.gt.xs" vertical inset class="q-my-lg"/>

      <!-- button - HOME -->
      <ButtonHome/>

      <q-separator v-if="$q.screen.gt.xs" vertical inset class="q-my-lg"/>

      <!-- button - workout builder -->
      <ButtonLayoutLink
        to="/builder"
        :label="'Workout Builder'"
        class="layout-header-text"
      />

      <q-separator v-if="$q.screen.gt.xs" vertical inset class="q-my-lg"/>

      <!-- button - banana time -->
      <BananaTime v-if="$q.screen.gt.xs"/>
    </div>
  </div>
</template>

<script setup>
import ButtonLayoutLink from '@/components/button/ButtonLayoutLink.vue'
import BananaTime from '@/components/tools/BananaTime.vue'
import ButtonHome from '@/components/button/ButtonHome.vue'
</script>

<style>
/* region CUSTOM */
@media only screen and (min-width: 1024px) {
  .layout-header-text {
    line-height: 90%;
    font-size: 2.5vmin;
    text-align: left;
    font-weight: 300;
  }
}
@media only screen and (max-width: 1024px) {
  .layout-header-text {
    line-height: 90%;
    font-size: 2vmin;
    text-align: left;
    font-weight: 300;
  }
}
/* endregion */
</style>
