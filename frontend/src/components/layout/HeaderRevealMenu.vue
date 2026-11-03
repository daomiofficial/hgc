<template>
  <!--
    HEADER- & SEITEN-MENÜ

    Ersetzt den reinen Chevron dort, wo zusätzlich ein Seitenwechsel sinnvoll
    ist (Tool-Seiten, RLG). Inhalt 1:1 wie in der Skilltree-Toolbar:
    1. Header anzeigen
    2. Vollbild umschalten
    3. Werkzeug-Auswahl

    Button-Design wie der Chevron im WrapperHeader: flat, round, dense –
    kein eigener Hintergrund. Sichtbar nur im App-Modus bei verstecktem Header.
  -->
  <q-btn
    v-if="show"
    flat
    round
    dense
    class="toolbar-btn"
    icon="mdi-dots-vertical"
    aria-label="Header anzeigen und Seite wechseln"
  >
    <q-tooltip>Header anzeigen / Seite wechseln</q-tooltip>

    <q-menu
      anchor="bottom right"
      self="top right"
    >
      <q-list dense style="min-width: 260px">
        <q-item
          clickable
          v-close-popup
          @click="layoutHeaderStore.revealHeader()"
        >
          <q-item-section avatar>
            <q-icon
              name="mdi-chevron-down"
              size="18px"
            />
          </q-item-section>

          <q-item-section>Header anzeigen</q-item-section>
        </q-item>

        <q-item
          v-if="AppFullscreen.isCapable"
          clickable
          v-close-popup
          @click="onToggleFullscreen"
        >
          <q-item-section avatar>
            <q-icon
              :name="isFullscreen ? 'mdi-fullscreen-exit' : 'mdi-fullscreen'"
              size="18px"
            />
          </q-item-section>

          <q-item-section>
            {{ isFullscreen ? $t('settings.fullscreen.off') : $t('settings.fullscreen.on') }}
          </q-item-section>
        </q-item>

        <q-separator/>

        <div class="q-px-md q-py-sm">
          <ToolSwitcherSelect class="full-width"/>
        </div>
      </q-list>
    </q-menu>
  </q-btn>
</template>

<script setup>
import {computed} from 'vue'
import {AppFullscreen} from 'quasar'

import {useStoreConfig} from '@/stores/storeConfig'
import {useLayoutHeaderStore} from '@/stores/layoutHeaderStore'
import ToolSwitcherSelect from '@/components/layout/ToolSwitcherSelect.vue'

const storeConfig = useStoreConfig()
const layoutHeaderStore = useLayoutHeaderStore()

// Nur zeigen, wenn ein Ausblend-Modus aktiv ist und der Header wirklich weg ist.
const show = computed(
  () => storeConfig.settings.headerMode !== 'normal' && !layoutHeaderStore.headerVisible
)

// AppFullscreen.isActive ist reaktiv (Quasar-Plugin) – kein eigener Listener nötig.
const isFullscreen = computed(() => AppFullscreen.isActive)

function onToggleFullscreen() {
  // iPhone Safari kann kein Fullscreen – der Button wird dort gar nicht gerendert.
  AppFullscreen.toggle().catch(() => {
    // Browser hat die Anfrage abgelehnt (z. B. kein User-Gesture-Kontext).
  })
}
</script>
