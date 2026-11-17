<template>
  <!-- button burger menu -->
  <q-btn
    flat round
    class="float-left"
    aria-label="Menu Home"
    icon="menu"
    size="md"
    @click="showDrawer = !showDrawer"
  />

  <!-- drawer navigation on left -->
  <q-drawer
    v-model="showDrawer"
    side="left"
    overlay bordered :elevated="!$q.dark.isActive"
    :class="$q.dark.isActive ? 'text-grey-3' : 'text-black'"
  >
    <div class="drawer-column">
      <q-toolbar
        v-if="$q.screen.lt.md"
        class="bg-primary text-h5"
        :style="$q.screen.lt.sm ? 'height: 50px' : 'height: 70px'"
      >
        LINKS
      </q-toolbar>

      <!-- Navigation (scrollt bei Bedarf) -->
      <q-list class="drawer-nav">

        <!-- TOOLS -->
        <q-expansion-item
          group="global-drawer"
          class="h-4"
          header-class="text-primary"
          expand-icon-class="text-primary"
          :label="$t('global.title.tools')"
          :aria-label="$t('global.title.tools')"
        >
          <q-separator inset color="primary"/>

          <!-- banana time -->
          <BananaTime class="full-width" :navigation-drawer-specific="true"/>

          <q-separator inset color="primary"/>

          <!-- list of links -->
          <LinkButton
            v-for="link in navigationToolLinks"
            :key="link.title"
            :title="link.title"
            v-bind="link"
          />
        </q-expansion-item>

        <q-separator color="primary"/>

        <!-- PAGES -->
        <q-expansion-item
          group="global-drawer"
          default-opened
          class="h-4"
          header-class="text-primary"
          expand-icon-class="text-primary"
          :label="$t('global.title.pages')"
          :aria-label="$t('global.title.pages')"
        >
          <q-separator inset color="primary"/>

          <!-- list of links -->
          <LinkButton
            v-for="link in navigationPageLinks"
            :key="link.title"
            :title="link.title"
            v-bind="link"
          />
        </q-expansion-item>

        <q-separator color="primary"/>
      </q-list>

      <!-- Fußzeile: klein, immer erreichbar, klappt den Drawer beim Wechsel zu.
           Das Impressum kommt später hier dazu (gleiche Zeile, gleiches Muster). -->
      <div class="drawer-footer">
        <q-separator color="primary"/>

        <q-list dense>
          <q-item
            clickable
            to="/credits"
            aria-label="Credits"
            @click="showDrawer = false"
          >
            <q-item-section avatar>
              <q-icon name="mdi-license"/>
            </q-item-section>

            <q-item-section>
              <q-item-label>Credits</q-item-label>
              <q-item-label caption>
                Bilder, Schriften &amp; Daten
              </q-item-label>
            </q-item-section>
          </q-item>
        </q-list>
      </div>
    </div>
  </q-drawer>
</template>

<script setup>
import {ref} from 'vue'
import {useQuasar} from "quasar";

import {navigationToolLinks, navigationPageLinks} from '@/data/navigationLinks'

import LinkButton from '@/components/drawer/LinkButton.vue'
import BananaTime from '@/components/tools/BananaTime.vue'

// VARIABLES
const $q = useQuasar()

const showDrawer = ref(false)
</script>

<style scoped>
/*
 * Drawer als Spalte: Navigation scrollt, Fußzeile bleibt unten stehen.
 * So bleibt Credits (später auch Impressum) ohne Scrollen erreichbar.
 */
.drawer-column {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}

.drawer-nav {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
}

.drawer-footer {
  flex: 0 0 auto;
}
</style>
