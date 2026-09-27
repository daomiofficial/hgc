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
      <!-- header -->
      <q-item-label header>
        {{ $t('global.title.tools') }}
      </q-item-label>

      <q-separator inset/>

      <!-- banana time -->
      <BananaTime class="full-width" :navigation-drawer-specific="true"/>

      <!-- header -->
      <q-item-label header>
        {{ $t('global.title.pages') }}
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
import {ref} from 'vue'
import {useQuasar} from "quasar";

import {navigationLinks} from '@/data/navigationLinks'

import LinkButton from '@/components/drawer/LinkButton.vue'
import BananaTime from '@/components/tools/BananaTime.vue'

// VARIABLES
const $q = useQuasar()

const showDrawer = ref(false)
</script>
