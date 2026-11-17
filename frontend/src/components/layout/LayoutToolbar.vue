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

      <!-- button - lifestyle tools -->
      <q-btn-dropdown
        flat
        dense
        stretch
        no-caps
        class="row layout-header-text"
        :class="$q.screen.lt.sm ? 'q-px-sm' : 'q-px-md'"
        label="LIFESTYLE TOOLS"
      >
        <q-list style="min-width: 240px">
          <q-item
            v-for="tool in lifestyleTools"
            :key="tool.link"
            clickable
            v-close-popup
            :to="tool.link"
          >
            <q-item-section v-if="tool.icon" side>
              <q-icon
                size="sm"
                :name="tool.icon"
              />
            </q-item-section>
            <q-item-section>
              {{ tool.title }}
            </q-item-section>
          </q-item>
        </q-list>
      </q-btn-dropdown>

      <q-separator v-if="$q.screen.gt.sm" vertical inset class="q-my-lg"/>

      <!-- button - banana time -->
      <BananaTime v-if="$q.screen.gt.sm"/>
    </div>
  </div>
</template>

<script setup>
import {useQuasar} from 'quasar'
import ButtonLayoutLink from '@/components/button/ButtonLayoutLink.vue'
import BananaTime from '@/components/tools/BananaTime.vue'
import ButtonHome from '@/components/button/ButtonHome.vue'
import {lifestyleTools} from '@/data/lifestyleTools'

const $q = useQuasar()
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
