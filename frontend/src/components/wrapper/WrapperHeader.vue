<template>
  <div
    class="wrapper-header q-pa-md"
    :class="{
      'wrapper-header--with-reveal': showHeaderReveal,
      'wrapper-header--with-actions': $slots.actions
    }"
  >
    <!-- BACK BUTTON -->
    <div v-if="enableBackButton" class="wrapper-header-action wrapper-header-action-left">
      <q-btn
        flat
        icon="mdi-arrow-left"
        :to="backButtonRouteTo"
      >
        <q-tooltip>{{ $t('global.label.back') }}</q-tooltip>
      </q-btn>
    </div>

    <!-- HEADER TITLE -->
    <div class="wrapper-header-title text-h4 text-weight-bolder text-uppercase text-center">
      {{ title }}
    </div>

    <!-- RIGHT SIDE: ACTIONS + INFO + HEADER REVEAL -->
    <div class="wrapper-header-action wrapper-header-action-right">
      <div v-if="$slots.actions" class="wrapper-header-actions">
        <slot name="actions"/>
      </div>

      <template v-if="$slots.info">
        <q-btn
          flat
          round
          dense
          class="toolbar-btn"
          color="primary"
          icon="mdi-help-circle-outline"
          @click="showInfoDialog = true"
        >
          <q-tooltip>Informationen</q-tooltip>
        </q-btn>

        <q-dialog v-model="showInfoDialog">
          <q-card style="min-width: 300px; max-width: 600px">
            <q-card-section class="row items-center">
              <div class="text-h6">Informationen</div>
              <q-space/>
              <q-btn
                flat
                round
                dense
                icon="close"
                v-close-popup
              />
            </q-card-section>

            <q-separator/>

            <q-card-section>
              <slot name="info"/>
            </q-card-section>
          </q-card>
        </q-dialog>
      </template>

      <!-- Der App-Header ist ausgeblendet – hier zurückholen.
           Auf Tool-Seiten mit Seitenwechsel-Menü, sonst der reine Chevron. -->
      <HeaderRevealMenu
        v-if="isToolPage"
        class="q-ml-sm"
      />

      <q-btn
        v-else-if="showHeaderReveal"
        flat
        round
        dense
        class="q-ml-sm header-reveal-btn toolbar-btn"
        icon="mdi-chevron-down"
        aria-label="Header anzeigen"
        @click="layoutHeaderStore.revealHeader()"
      >
        <q-tooltip>Header anzeigen</q-tooltip>
      </q-btn>
    </div>
  </div>
  <q-separator/>
</template>

<style scoped>
.wrapper-header {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 64px;
}

.wrapper-header-action {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
}

.wrapper-header-action-left {
  left: 16px;
}

.wrapper-header-action-right {
  right: 16px;
}

.wrapper-header-title {
  width: 100%;
  max-width: calc(100% - 128px);
  white-space: normal;
  word-break: break-word;
  padding: 0 8px;
}

/*
 * Rechts sitzen jetzt zwei Buttons (Info + Reveal). Der Titel bleibt
 * zentriert, bekommt aber beidseitig mehr Luft, damit er nicht unter
 * den Buttons verschwindet.
 */
.wrapper-header--with-reveal .wrapper-header-title {
  max-width: calc(100% - 176px);
}

.wrapper-header-actions {
  display: flex;
  align-items: center;
  margin-right: 4px;
}

.wrapper-header--with-actions .wrapper-header-title {
  max-width: calc(100% - 200px);
}

@media (max-width: 599px) {
  .wrapper-header--with-actions .wrapper-header-title {
    font-size: 1.5rem;
    line-height: 1.15;
  }
}
</style>

<script setup>
import {computed, ref} from "vue";
import {useRoute} from 'vue-router'

import {useStoreConfig} from '@/stores/storeConfig'
import {useLayoutHeaderStore} from '@/stores/layoutHeaderStore'
import {lifestyleTools} from '@/data/lifestyleTools'
import HeaderRevealMenu from '@/components/layout/HeaderRevealMenu.vue'

defineProps({
  title: {
    type: String,
    required: true
  },
  enableBackButton: {
    type: Boolean,
    default: false
  },
  backButtonRouteTo: {
    type: String,
    default: ''
  }
})

const $route = useRoute()

const storeConfig = useStoreConfig()
const layoutHeaderStore = useLayoutHeaderStore()

const showInfoDialog = ref(false)

// Header ist weg und ein Ausblend-Modus aktiv → Chevron zum Zurückholen zeigen.
const showHeaderReveal = computed(
  () => storeConfig.settings.headerMode !== 'normal' && !layoutHeaderStore.headerVisible
)

/*
 * Tool-Seiten bekommen statt des reinen Chevrons das Menü mit Seitenwechsel.
 * Die Liste ist dieselbe wie im Header-Dropdown – so ist automatisch jede
 * dort eingetragene Seite "Tool-Seite".
 */
const isToolPage = computed(
  () => lifestyleTools.some(tool => tool.link === $route.path)
)
</script>
