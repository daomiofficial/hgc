<template>
  <!-- button burger menu -->
  <q-btn
    flat round
    class="float-left"
    :aria-label="$t('header.mainMenu')"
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
        {{ $t('navigation.title') }}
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
            :key="link.link"
            :title="$t(link.titleKey)"
            :caption="$t(link.captionKey)"
            :link="link.link"
            :icon="link.icon"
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
            :key="link.link"
            :title="$t(link.titleKey)"
            :caption="$t(link.captionKey)"
            :link="link.link"
            :icon="link.icon"
          />
        </q-expansion-item>

        <q-separator color="primary"/>
      </q-list>

      <!-- Fußzeile: klein, immer erreichbar, klappt den Drawer beim Wechsel zu.
           Credits, Impressum und Datenschutz – gleiche kompakte Zeile, nur
           unterschiedliche Icons. -->
      <div class="drawer-footer">
        <q-separator color="primary"/>

        <q-list dense>
          <q-item
            v-for="link in navigationFooterLinks"
            :key="link.to"
            clickable
            dense
            :to="link.to"
            class="drawer-footer__item"
            :aria-label="$t(link.labelKey)"
            @click="showDrawer = false"
          >
            <q-item-section avatar>
              <q-icon
                :name="link.icon"
                size="16px"
              />
            </q-item-section>

            <q-item-section class="text-caption">
              {{ $t(link.labelKey) }}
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

import {
  navigationFooterLinks,
  navigationPageLinks,
  navigationToolLinks
} from '@/data/navigationLinks'

import LinkButton from '@/components/drawer/LinkButton.vue'
import BananaTime from '@/components/tools/BananaTime.vue'

// VARIABLES
const $q = useQuasar()

const showDrawer = ref(false)

/*
 * Fußzeilen-Links: bewusst klein und ohne Caption. Credits bündelt Herkunft,
 * Systemkarte erklärt die Zusammenhänge (Punkte/Flüsse), Impressum ist die
 * Anbieterkennzeichnung, Datenschutz die DSGVO-Information. Inhalte/Icons
 * liegen zentral in `data/navigationLinks.js` (auch Icon-Quelle für den
 * globalen Icon-Service).
 */
</script>

<style scoped>
/*
 * Drawer als Spalte: Navigation scrollt, Fußzeile bleibt unten stehen.
 * So bleiben Credits, Impressum und Datenschutz ohne Scrollen erreichbar.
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

/*
 * Fußzeilen-Links bleiben bewusst klein: eine Zeile, Caption-Größe, wenig
 * Innenabstand. Sie sollen erreichbar sein, nicht mit der Navigation
 * konkurrieren.
 */
.drawer-footer__item {
  min-height: 32px;
  padding-top: 0;
  padding-bottom: 0;
}

.drawer-footer__item :deep(.q-item__section--avatar) {
  min-width: 28px;
}
</style>
