<template>
  <q-page>
    <div
      class="rlg-page"
      @touchstart.passive="onTouchStart"
      @touchend.passive="onTouchEnd"
      @touchcancel.passive="cancelSwipe"
    >
      <div class="rlg-settings">
        <!-- Feste Seitenslots: der Settings-Button bleibt mittig, auch wenn
             an einem Rand kein Chevron existiert. -->
        <div class="rlg-page-nav-slot">
          <q-btn
            v-if="canGoLeft"
            class="toolbar-btn rlg-page-nav"
            round
            unelevated
            size="12px"
            icon="mdi-chevron-left"
            :aria-label="$t('RLG.pages.previous')"
            @click="rlgPagesStore.previousPage()"
          >
            <q-tooltip :delay="500">{{ $t('RLG.pages.previous') }}</q-tooltip>
          </q-btn>
        </div>

        <SettingsButton/>

        <div class="rlg-page-nav-slot">
          <q-btn
            v-if="canGoRight"
            class="toolbar-btn rlg-page-nav"
            round
            unelevated
            size="12px"
            icon="mdi-chevron-right"
            :aria-label="$t('RLG.pages.next')"
            @click="rlgPagesStore.nextPage()"
          >
            <q-tooltip :delay="500">{{ $t('RLG.pages.next') }}</q-tooltip>
          </q-btn>
        </div>
      </div>

      <q-banner
        v-if="dataProtected"
        class="rlg-data-warning"
        rounded
      >
        {{ $t('RLG.pages.dataProtected') }}
      </q-banner>

      <PageBuilder/>
    </div>
  </q-page>
</template>

<script setup>
import {computed, watch} from 'vue'

import SettingsButton from "@/components/RLG/SettingsButton.vue";
import PageBuilder from "@/components/RLG/PageBuilder.vue";
import {useRLGPagesStore} from "@/stores/RLG/page-store";
import {useStoreConfig} from "@/stores/storeConfig";

// Name ist nötig für <keep-alive :include> in MainLayout: die RLG-Seite bleibt
// im Speicher, damit laufende Module (z. B. der Timer) weiterarbeiten.
defineOptions({name: 'RLGPage'})

const rlgPagesStore = useRLGPagesStore()
const storeConfig = useStoreConfig()

const canGoLeft = computed(() => rlgPagesStore.activePage > 0)
const canGoRight = computed(() =>
  rlgPagesStore.activePage < rlgPagesStore.pageLayouts.length - 1
)

// Schreibgeschützte Altbestände (unlesbare/andersartige RLG-Seiten-Keys).
const dataProtected = computed(() =>
  rlgPagesStore.dataProtection.mainLocked ||
  rlgPagesStore.dataProtection.auxLocked
)

// Aktive Seite gerätebezogen merken (hgc-config, nicht im Sync)
watch(
  () => rlgPagesStore.activePage,
  (page) => {
    storeConfig.settings.rlgActivePage = page
    storeConfig.saveStore()
  }
)

// region SWIPE

// Interaktive Elemente bleiben unberührt; Listen/Tabellen dürfen gewischt
// werden, AUSSER sie scrollen horizontal (siehe hasHorizontalScroll).
const SWIPE_BLOCK_SELECTOR = [
  'button',
  'a',
  'input',
  'textarea',
  'select',
  '[contenteditable="true"]',
  '.q-slider',
  '.q-checkbox',
  '.q-toggle',
  '.q-select',
  '.quest-list--drag',
  '.quest-children',
  '.sleep-timeline'
].join(', ')

const SWIPE_MIN_DISTANCE = 70
const SWIPE_MAX_DURATION = 700
const SWIPE_EDGE_GUARD = 24

let touchStart = null

function onTouchStart(event) {
  if (event.touches.length !== 1) {
    touchStart = null
    return
  }

  const touch = event.touches[0]

  touchStart = {
    x: touch.clientX,
    y: touch.clientY,
    at: Date.now(),
    target: event.target,
    // Edge-Gesten des Systems (Zurück/Vor) nicht kapern
    edgeOk:
      touch.clientX > SWIPE_EDGE_GUARD &&
      touch.clientX < window.innerWidth - SWIPE_EDGE_GUARD
  }
}

function onTouchEnd(event) {
  const start = touchStart
  touchStart = null

  if (!start || !start.edgeOk) {
    return
  }

  const touch = event.changedTouches[0]

  if (!touch || Date.now() - start.at > SWIPE_MAX_DURATION) {
    return
  }

  const dx = touch.clientX - start.x
  const dy = touch.clientY - start.y

  // Horizontal, deutlich genug und nicht (überwiegend) vertikal
  if (
    Math.abs(dx) < SWIPE_MIN_DISTANCE ||
    Math.abs(dx) < Math.abs(dy) * 1.6
  ) {
    return
  }

  if (isSwipeBlocked(start.target)) {
    return
  }

  if (dx < 0) {
    rlgPagesStore.nextPage()
    return
  }

  rlgPagesStore.previousPage()
}

function cancelSwipe() {
  touchStart = null
}

function isSwipeBlocked(target) {
  if (target?.closest?.(SWIPE_BLOCK_SELECTOR)) {
    return true
  }

  return hasHorizontalScroll(target)
}

/**
 * Prüft, ob das Ziel in einem horizontal scrollbaren Container liegt.
 * Dort gehört die Geste dem Inhalt, nicht dem Seitenwechsel.
 * @param {EventTarget|null} target
 * @returns {boolean}
 */
function hasHorizontalScroll(target) {
  let element = target instanceof Element ? target : null
  const boundary = element?.closest('.rlg-page')

  while (element && element !== boundary) {
    if (element.scrollWidth > element.clientWidth + 1) {
      const overflowX = window.getComputedStyle(element).overflowX

      if (overflowX === 'auto' || overflowX === 'scroll') {
        return true
      }
    }

    element = element.parentElement
  }

  return false
}

// endregion
</script>

<style lang="scss">
.rlg-page {
  width: 100%;
  max-width: var(--content-max-width);
  margin: 0 auto 16px;
}

.rlg-settings {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  padding: 16px;
}

.rlg-page-nav-slot {
  flex: none;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
}

// Seitennavigation: gleiche Fläche wie der Settings-Button, aber kleiner
// und halbtransparent – bewusst nicht so präsent wie der Settings-Button.
.rlg-page-nav {
  opacity: 0.55;
  transition: opacity 0.2s ease;
}

.rlg-page-nav:hover,
.rlg-page-nav:focus-visible {
  opacity: 1;
}

:deep(.q-table th),
:deep(.q-table td) {
  padding: 0 !important;
}

:deep(.q-table--dense .q-table th),
:deep(.q-table--dense .q-table td) {
  padding: 0 !important;
}

:deep(.inputFieldContainer) {
  min-width: 30px;
}

:deep(.inputField) {
  max-width: 24px;
  display: inline-block;
}

:deep(input[type="number"]::-webkit-outer-spin-button),
:deep(input[type="number"]::-webkit-inner-spin-button) {
  -webkit-appearance: none;
  margin: 0;
}

:deep(input[type="number"]) {
  -moz-appearance: textfield;
}

:deep(.q-checkbox__inner) {
  font-size: 30px;
}

:deep(.q-checkbox__bg) {
  top: 12.5%;
  left: 12.5%;
  width: 75%;
  height: 75%;
}

:deep(.q-checkbox--dense .q-checkbox__inner) {
  font-size: 60px;
}

:deep(.q-checkbox--dense .q-checkbox__bg) {
  top: 12.5%;
  left: 12.5%;
  width: 75%;
  height: 75%;
}

.rlg-data-warning {
  margin: 0 16px 12px;
  padding: 8px 12px;
  border: 1px solid color-mix(in srgb, var(--q-warning) 40%, transparent);
  background: color-mix(in srgb, var(--q-warning) 10%, transparent);
  font-size: 12px;
}
</style>
