<template>
  <div
    v-if="!isHiddenByWrapper"
    class="wrapper-header q-pa-md"
    :style="{
      '--wrapper-header-left': `${leftWidth}px`,
      '--wrapper-header-right': `${rightWidth}px`
    }"
  >
    <!-- BACK BUTTON -->
    <div
      v-if="enableBackButton"
      ref="leftActions"
      class="wrapper-header-action wrapper-header-action-left"
    >
      <slot name="back">
        <q-btn
          flat
          icon="mdi-arrow-left"
          :to="backButtonRouteTo"
        >
          <q-tooltip>{{ $t('global.label.back') }}</q-tooltip>
        </q-btn>
      </slot>
    </div>

    <!-- HEADER TITLE (oder eigener Inhalt, z. B. ein Icon-Button) -->
    <div class="wrapper-header-title text-h4 text-weight-bolder text-uppercase text-center">
      <span class="wrapper-header-title-content">
        <slot name="title-icon"/>

        <span class="wrapper-header-title-text">
          <slot name="title">{{ resolvedTitle }}</slot>
        </span>
      </span>
    </div>

    <!-- RIGHT SIDE: ACTIONS + INFO + HEADER REVEAL -->
    <div
      ref="rightActions"
      class="wrapper-header-action wrapper-header-action-right"
    >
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
          <q-tooltip>
            {{ $t('header.info') }}
            <KeyHint :id="pageInfoKeybindId"/>
          </q-tooltip>
        </q-btn>

        <q-dialog v-model="showInfoDialog">
          <q-card style="min-width: 300px; max-width: 600px">
            <q-card-section class="row items-center">
              <div class="text-h6">{{ $t('header.info') }}</div>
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

      <!-- Zusätzliche Aktion direkt rechts neben dem Info-Button. -->
      <slot name="info-actions"/>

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
        :aria-label="$t('header.show')"
        @click="layoutHeaderStore.revealHeader(true)"
      >
        <q-tooltip>{{ $t('header.show') }}</q-tooltip>
      </q-btn>
    </div>
  </div>
  <q-separator
    v-if="!isHiddenByWrapper"
    class="hgc-fade-separator"
  />
</template>

<style scoped>
.wrapper-header {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 64px;

  /*
   * Der Titel bekommt genau den Platz zwischen den beiden Button-Clustern.
   * Die Breiten werden gemessen (ResizeObserver) statt geschätzt – so passt
   * es auch, wenn rechts ein Info-Button, das Reveal-Menü oder ein
   * Actions-Slot mit beliebigem Inhalt sitzt.
   *
   * 16px = Grundrand, 8px = kleiner Abstand zur Button-Kante.
   */
  padding-left: calc(16px + var(--wrapper-header-left, 0px) + 8px);
  padding-right: calc(16px + var(--wrapper-header-right, 0px) + 8px);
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

/*
 * Nur Breiten-/Umbruchlogik – Schriftgröße und Zeilenhöhe kommen weiterhin
 * aus `.text-h4` (global in `css/app.scss`: 20px mobil, 24px ab 600px).
 * Hier bewusst NICHT überschreiben.
 */
.wrapper-header-title {
  width: 100%;
  max-width: 100%;
  padding: 0;

  white-space: normal;
  overflow-wrap: anywhere;
  word-break: normal;
}

/* Optionales Icon links direkt neben dem Titel; ohne Slot ändert sich nichts. */
.wrapper-header-title-content {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;

  max-width: 100%;

  vertical-align: top;
}

.wrapper-header-title-text {
  min-width: 0;

  overflow-wrap: anywhere;
}

.wrapper-header-actions {
  display: flex;
  align-items: center;
  margin-right: 4px;
}
</style>

<script setup>
import {computed, inject, onBeforeUnmount, onMounted, ref, useSlots} from "vue";
import {useQuasar} from 'quasar'
import {useRoute} from 'vue-router'

import {registerKeybind} from '@/services/keybinds/keybindService'
import {useLayoutHeaderStore} from '@/stores/layoutHeaderStore'
import {lifestyleTools} from '@/data/lifestyleTools'
import HeaderRevealMenu from '@/components/layout/HeaderRevealMenu.vue'
import KeyHint from '@/components/general/KeyHint.vue'

const props = defineProps({
  title: {
    type: String,
    required: true
  },
  /*
   * Optionaler Kurztitel für schmale Screens (< 600 px). Bleibt leer,
   * wenn der Titel nicht gekürzt werden soll.
   */
  titleShort: {
    type: String,
    default: ''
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

const $q = useQuasar()

const resolvedTitle = computed(
  () => ($q.screen.lt.sm && props.titleShort) ? props.titleShort : props.title
)

const $route = useRoute()

/*
 * `WrapperCard no-header`: Der Wrapper kann den Header nicht aus dem Slot
 * entfernen – deshalb entscheidet der Header selbst. Ohne Wrapper (Dialog,
 * eigene Seite) ist `null` und er rendert normal.
 */
const hiddenByWrapper = inject('wrapperCardNoHeader', null)
const isHiddenByWrapper = computed(() => Boolean(hiddenByWrapper?.value))

const layoutHeaderStore = useLayoutHeaderStore()

const showInfoDialog = ref(false)
const slots = useSlots()
const pageInfoKeybindId = computed(() => `page-info:${$route.fullPath}`)
let disposePageInfoKeybind = null

/*
 * Gemessene Breiten der beiden Button-Cluster. Der Titel bekommt genau den
 * Rest – so bleibt möglichst viel Platz für eine Zeile, ohne dass Text unter
 * Buttons läuft.
 */
const leftActions = ref(null)
const rightActions = ref(null)
const leftWidth = ref(0)
const rightWidth = ref(0)

let resizeObserver = null

onMounted(() => {
  // `?` öffnet nur dann die Seiten-Info, wenn dieser Header wirklich einen
  // `#info`-Slot hat (sonst passiert nichts).
  if (slots.info && !isHiddenByWrapper.value) {
    disposePageInfoKeybind = registerKeybind({
      id: pageInfoKeybindId.value,
      keys: ['?'],
      label: 'Seiteninfo anzeigen',
      group: 'Allgemein',
      scope: 'page',
      priority: 10,
      handler: () => {
        showInfoDialog.value = true
      }
    })
  }

  if (typeof ResizeObserver === 'undefined') {
    return
  }

  resizeObserver = new ResizeObserver(() => {
    leftWidth.value = leftActions.value?.offsetWidth ?? 0
    rightWidth.value = rightActions.value?.offsetWidth ?? 0
  })

  if (leftActions.value) {
    resizeObserver.observe(leftActions.value)
  }

  if (rightActions.value) {
    resizeObserver.observe(rightActions.value)
  }
})

onBeforeUnmount(() => {
  disposePageInfoKeybind?.()
  disposePageInfoKeybind = null
  resizeObserver?.disconnect()
  resizeObserver = null
})

// Header ist weg → Chevron zum Zurückholen zeigen (auch im Modus `hidden`:
// er ist der einzige Weg zurück, weil das Settings-Menü im Header sitzt).
const showHeaderReveal = computed(() => !layoutHeaderStore.headerVisible)

/*
 * Tool-Seiten bekommen statt des reinen Chevrons das Menü mit Seitenwechsel.
 * Die Liste ist dieselbe wie im Header-Dropdown – so ist automatisch jede
 * dort eingetragene Seite "Tool-Seite".
 */
const isToolPage = computed(
  () => lifestyleTools.some(tool => tool.link === $route.path)
)
</script>
