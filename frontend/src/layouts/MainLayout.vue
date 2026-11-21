<!-- MAIN LAYOUT -->
<!-- Everything starts here. Holds header, footer, menu, navigation and routes to content. -->

<template>
  <q-layout view="hHh lpR fFf">
    <!-- header -->
    <LayoutHeader/>

    <!-- BACKGROUND STARS -->
    <BackgroundStars
      v-if="storeConfig.settings.backgroundStars !== 'off'"
      :class="{
        'background-stars--overlay':
        storeConfig.settings.backgroundStars === 'overlay'
      }"
    />

    <!-- GLOBAL NARRATOR: führt aktive Questlines aus (App-Trigger) -->
    <QuestlineNarrator/>

    <!-- GLOBALER RLG-MODUL-DIALOG: Basis für Questline-/Storyline-Aufrufe -->
    <RLGModuleDialog
      v-model="moduleDialog.open"
      :module-id="moduleDialog.moduleId"
      :module-type="moduleDialog.moduleType"
      :title="moduleDialog.title"
      :persistent="moduleDialog.persistent"
      @hide="questlineRunner.resumeQueue()"
    />

    <!-- GLOBALE BELOHNUNGS-ANIMATION (XP/Mastery/Level), rein visuell -->
    <FloatingRewardLayer/>

    <!-- TODO: Cookies Dialog für später aufheben -->
    <!--<ConfirmCookiesDialog/>-->

    <!-- page container -->
    <q-page-container>
      <PwaUpdateBanner/>

      <!-- RLG bleibt im Speicher: sonst würde bei jedem Seitenwechsel der
           laufende Timer (Web Worker, Benachrichtigungen) beendet. -->
      <router-view v-slot="{ Component }">
        <keep-alive :include="cachedPages">
          <component :is="Component"/>
        </keep-alive>
      </router-view>
    </q-page-container>
  </q-layout>
</template>

<script setup>
import {watch} from 'vue'
import {Dark} from 'quasar'

import {useStoreConfig} from '@/stores/storeConfig'
import {useRLGModuleDialogStore} from '@/stores/RLG/module-dialog-store'
import {useStoreQuestlineRunner} from '@/stores/questlines/storeQuestlineRunner'
import {updateFavicon} from '@/utils/dynamicFavicon'
import {useProfileLevelUp} from '@/composables/useProfileLevelUp'

import LayoutHeader from '@/components/layout/LayoutHeader.vue'
import PwaUpdateBanner from '@/components/layout/PwaUpdateBanner.vue'
import QuestlineNarrator from '@/components/questlines/QuestlineNarrator.vue'
import RLGModuleDialog from '@/components/RLG/RLGModuleDialog.vue'
import FloatingRewardLayer from '@/components/rewards/FloatingRewardLayer.vue'
import BackgroundStars from "@/data/RLG/BackgroundStars.vue";

// region VARIABLES

// Seiten, die im Speicher bleiben (laufende Timer überleben den Seitenwechsel).
// Bewusst nur die RLG-Seite, nicht alle Routen.
const cachedPages = ['RLGPage']

const storeConfig = useStoreConfig()
const moduleDialog = useRLGModuleDialogStore()
const questlineRunner = useStoreQuestlineRunner()

// Apply saved darkmode preference immediately
if (storeConfig.settings.darkmodeActive !== null) {
  Dark.set(storeConfig.settings.darkmodeActive)
} else {
  Dark.set('auto')
}

// endregion

// Profil-Level-Up global feiern – egal, auf welcher Seite die XP dazukommen.
useProfileLevelUp()

// region LIFECYCLE HOOKS

watch(
  () => storeConfig.settings,
  () => {
    storeConfig.saveStore()
  },
  {
    deep: true
  }
)

// endregion

// region WATCHERS

/**
 * Watch darkmode preference and update Quasar
 */
watch(
  () => storeConfig.settings.darkmodeActive,
  (value) => {
    if (value === null) {
      Dark.set('auto')
      return
    }

    Dark.set(value)
  }
)

/**
 * Favicon an die Akzentfarbe des Nutzers anpassen.
 * CSS kommt dafür nicht in Frage – das Icon wird im Canvas gezeichnet
 * und als Data-URL in den <link rel="icon"> geschrieben.
 */
watch(
  () => storeConfig.settings.colorPrimary,
  color => updateFavicon(color),
  {immediate: true}
)

// endregion
</script>

<style lang="scss">
// region OVERWRITE

body.body--light {
  background: lightgray;
}

body.body--dark .q-page {
  button {
    border: gray solid 2px;
  }
}

.q-dialog__backdrop {
  backdrop-filter: blur(1px);
}

// endregion
</style>
