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
    overlay bordered :elevated="!StoreConfig.darkmodeActive"
    :class="StoreConfig.darkmodeActive ? 'text-grey-3' : 'text-black'"
  >
    <q-toolbar
      v-if="$q.screen.lt.md"
      class="bg-primary text-h5"
      :style="$q.screen.lt.sm ? 'height: 50px' : 'height: 70px'"
    >
      LINKS
    </q-toolbar>

    <q-list>
      <!-- header -->
      <q-item-label header>
        {{ $t('global.title.tools')}}
      </q-item-label>

      <q-separator inset/>

      <!-- banana time -->
      <BananaTime class="full-width" :navigation-drawer-specific="true"/>

      <!-- header -->
      <q-item-label header>
        {{ $t('global.title.pages')}}
      </q-item-label>
      <q-separator inset/>

      <!-- list of links -->
      <LinkButton
        v-for="link in navigationLinks"
        :key="link.title"
        v-bind="link"
      />
    </q-list>
  </q-drawer>
</template>

<script setup>
import { ref } from 'vue'

import { storeConfig } from '@/stores/storeConfig'
import { navigationLinks } from '@/assets/navigationLinks'

import LinkButton from '@/components/drawer/LinkButton.vue'
import BananaTime from '@/components/tools/BananaTime.vue'

// VARIABLES
const StoreConfig = storeConfig()

const showDrawer = ref(false)
</script>
