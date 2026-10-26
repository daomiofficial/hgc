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
          <q-item clickable v-close-popup to="/rlg">
            <q-item-section side>
              <q-icon
                size="sm"
                name="mdi-checkbox-marked-circle-auto-outline"
              />
            </q-item-section>
            <q-item-section>
              The Real Life Game (Task Manager)
            </q-item-section>
          </q-item>

          <q-item clickable v-close-popup to="/builder">
            <q-item-section side>
              <q-icon
                size="sm"
                name="mdi-dumbbell"
              />
            </q-item-section>
            <q-item-section>
              Workout Builder
            </q-item-section>
          </q-item>

          <q-item clickable v-close-popup to="/video-library">
            <q-item-section side>
              <q-icon
                size="sm"
                name="mdi-bookshelf"
              />
            </q-item-section>
            <q-item-section>
              Video Library
            </q-item-section>
          </q-item>

          <q-item clickable v-close-popup to="/statistics">
            <q-item-section side>
              <q-icon
                size="sm"
                name="mdi-chart-areaspline"
              />
            </q-item-section>
            <q-item-section>
              Statistics
            </q-item-section>
          </q-item>

          <q-item clickable v-close-popup to="/skill-tree">
            <q-item-section side>
              <q-icon
                size="sm"
                name="mdi-sitemap-outline"
              />
            </q-item-section>
            <q-item-section>
              Skill-Tree
            </q-item-section>
          </q-item>

          <q-item clickable v-close-popup to="/nutrition">
            <q-item-section side>
              <q-icon
                size="sm"
                name="mdi-food-apple"
              />
            </q-item-section>
            <q-item-section>
              Nutrient-Tracker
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
    font-size: 2.5vmin;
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
