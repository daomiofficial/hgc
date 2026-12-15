<template>
  <div class="layout-toolbar-scroll full-height">
    <div class="layout-toolbar full-height">
      <!-- button - knowledge hub -->
      <ButtonLayoutLink
        v-if="$q.screen.gt.xs"
        to="/knowledge"
        :label="$q.screen.gt.sm ? $t('knowledge.home.title') : ''"
        :icon="$q.screen.gt.xs && $q.screen.lt.md ? 'mdi-telescope' : ''"
        class="layout-header-text"
      />

      <q-separator
        v-if="$q.screen.gt.xs"
        vertical
        inset
        class="q-my-lg"
      />

      <!-- button - about us -->
      <ButtonLayoutLink
        v-if="$q.screen.gt.sm"
        to="/about"
        :label="$t('navigation.aboutus.title')"
        class="layout-header-text"
      />

      <q-separator v-if="$q.screen.gt.sm" vertical inset class="q-my-lg"/>

      <!-- button - HOME -->
      <ButtonHome v-if="$q.screen.gt.xs" />

      <q-separator v-if="$q.screen.gt.xs" vertical inset class="q-my-lg"/>

      <!-- button - lifestyle tools (Desktop: Menü, <600 px: Dialog) -->
      <q-btn-dropdown
        v-if="!isMobileNav"
        flat
        dense
        stretch
        no-caps
        class="row layout-header-text"
        :class="$q.screen.lt.sm ? 'q-px-sm' : 'q-px-md'"
        content-class="lifestyle-tools-menu"
        :label="$t('header.lifestyleTools')"
      >
        <lifestyle-tools-menu/>
      </q-btn-dropdown>

      <q-btn
        v-else
        flat
        dense
        stretch
        no-caps
        class="row layout-header-text q-px-sm"
        :label="$t('header.lifestyleTools')"
        @click="mobileNavOpen = true"
      />

      <q-dialog v-model="mobileNavOpen">
        <q-card class="lifestyle-tools-dialog">
          <lifestyle-tools-menu/>
        </q-card>
      </q-dialog>

      <q-separator v-if="$q.screen.gt.sm" vertical inset class="q-my-lg"/>

      <!-- button - banana time -->
      <BananaTime v-if="$q.screen.gt.sm"/>
    </div>
  </div>
</template>

<script setup>
import {computed, ref} from 'vue'
import {useQuasar} from 'quasar'
import ButtonLayoutLink from '@/components/button/ButtonLayoutLink.vue'
import BananaTime from '@/components/tools/BananaTime.vue'
import ButtonHome from '@/components/button/ButtonHome.vue'
import LifestyleToolsMenu from '@/components/layout/LifestyleToolsMenu.vue'

const $q = useQuasar()

// Unter 600 px Breite öffnet sich statt des q-menus ein Dialog.
const isMobileNav = computed(() => $q.screen.width < 600)
const mobileNavOpen = ref(false)
</script>

<style>
/* region CUSTOM */

.layout-toolbar-scroll {
  min-width: 0;
  max-width: 100%;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
}

.layout-toolbar-scroll::-webkit-scrollbar {
  display: none;
}

.layout-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
  width: max-content;
}

/* Quasars Position-Engine löscht Inline-max-height und liest die Grenze aus
 * dem Stylesheet (dort 65vh). Deshalb hier als Klasse, mit !important, damit
 * das Menü fast die volle Viewporthöhe nutzen darf und intern scrollt. */
.lifestyle-tools-menu {
  min-width: 420px;
  max-height: calc(100vh - 8px) !important;
  overflow-y: auto;
}

.lifestyle-tools-dialog {
  width: min(420px, 92vw);
  max-height: 85vh;
  overflow-y: auto;
}

/* Ab 600 px ist der Dialog mindestens 420 px breit. */
@media (min-width: 600px) {
  .lifestyle-tools-dialog {
    width: 420px;
    min-width: 420px;
  }
}

/* DESKTOP */
@media only screen and (min-width: 1024px) {
  .layout-header-text {
    line-height: 90%;
    /*
     * vmin allein skaliert mit der KLEINEREN Seite – im Hochformat eines
     * Tablets (z. B. iPad 1032×1376) ist das die Breite, dadurch wird die
     * Schrift so groß wie auf einem 1032px-Monitor und der Header läuft über.
     * min(2.5vmin, 1.6vw) deckelt zusätzlich über die Breite; der clamp
     * verhindert Extreme nach oben und unten.
     */
    font-size: clamp(14px, min(2.5vmin, 1.6vw), 28px);
    text-align: left;
    font-weight: 300;
  }
}

/* TABLET / MOBILE */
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
