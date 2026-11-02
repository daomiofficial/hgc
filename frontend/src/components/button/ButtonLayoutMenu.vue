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
    <q-toolbar
      v-if="$q.screen.lt.md"
      class="bg-primary text-h5"
      :style="$q.screen.lt.sm ? 'height: 50px' : 'height: 70px'"
    >
      LINKS
    </q-toolbar>

    <q-list>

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
