<template>
  <!-- Toolbar-Zeile des Lifestyle-Menüs: globale QuickAccessToolbar
       (Musik/Videos/... per Einstellungen) + Zahnrad mit Menü-Optionen. -->
  <QuickAccessToolbar
    class="lifestyle-menu-libraries row items-center justify-start"
    plain-buttons
    padded
    show-settings
    :aria-label="$t('navigation.devTools.aria')"
  >
    <template #settings>
      <q-item
        tag="label"
        clickable
      >
        <q-item-section>
          <q-item-label>{{ $t('navigation.devTools.toolbarTop') }}</q-item-label>
          <q-item-label caption>
            {{ toolbarAtTop
              ? $t('navigation.devTools.toolbarTopOn')
              : $t('navigation.devTools.toolbarTopOff') }}
          </q-item-label>
        </q-item-section>

        <q-item-section side>
          <q-toggle
            :model-value="toolbarAtTop"
            dense
            @update:model-value="setToolbarAtTop"
            @click.stop
          />
        </q-item-section>
      </q-item>

      <q-separator/>

      <q-item
        clickable
        role="switch"
        :aria-checked="storeConfig.settings.showDevTools"
        @click="toggleShowDevTools"
      >
        <q-item-section>
          <q-item-label>{{ $t('navigation.devTools.title') }}</q-item-label>
          <q-item-label caption>{{ $t('navigation.devTools.caption') }}</q-item-label>
        </q-item-section>

        <q-item-section side>
          <q-toggle
            v-model="storeConfig.settings.showDevTools"
            dense
            @click.stop
            @update:model-value="storeConfig.saveStore()"
          />
        </q-item-section>
      </q-item>
    </template>
  </QuickAccessToolbar>
</template>

<script setup>
import {computed} from 'vue'

import QuickAccessToolbar from '@/components/button/QuickAccessToolbar.vue'
import {useStoreConfig} from '@/stores/storeConfig'

const storeConfig = useStoreConfig()

const toolbarAtTop = computed({
  get: () => storeConfig.settings.lifestyleToolbarTop === true,
  set: value => {
    storeConfig.settings.lifestyleToolbarTop = value === true
    storeConfig.saveStore()
  }
})

function setToolbarAtTop(value) {
  toolbarAtTop.value = value === true
}

/**
 * Ganze Menüzeile schaltet die Dev-Tools (Header und Homepage teilen den Wert).
 */
function toggleShowDevTools() {
  storeConfig.settings.showDevTools = !storeConfig.settings.showDevTools
  storeConfig.saveStore()
}
</script>
