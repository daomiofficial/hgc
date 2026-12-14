<template>
  <BtnWrapper
    icon="mdi-cog-outline"
    :size="36"
    aria-label="Video-Bibliothek-Einstellungen"
    @click="menuOpen = !menuOpen"
  >
    <q-tooltip>Einstellungen</q-tooltip>

    <QMenuWrapper
      v-model="menuOpen"
      no-parent-event
      anchor="bottom right"
      self="top right"
    >
      <div class="q-pa-sm" style="min-width: 300px; max-width: 90vw">
        <QSelectWrapper
          v-model="newVideoMode"
          :options="newVideoModeOptions"
          emit-value
          map-options
          label="Neues Video anzeigen"
        />

        <div class="text-caption text-grey-6 q-mt-xs q-mb-sm">
          Springen: Tree-Auswahl + Scroll zur Zeile. Neueste oben:
          Sortierung nach neuestem Datum + Listenanfang. Aus: nichts tun.
        </div>

        <q-separator class="q-mb-sm" />

        <QSelectWrapper
          v-model="defaultCategory"
          :options="defaultCategoryOptions"
          emit-value
          map-options
          label="Kategorie-Filter Standard"
        />

        <div class="text-caption text-grey-6 q-mt-xs">
          Startwert beim Laden. Auto startet mit ALL und merkt sich danach
          deine letzte Kategorie.
        </div>

        <q-separator class="q-my-sm" />

        <QSelectWrapper
          v-model="fullscreenBorder"
          :options="fullscreenBorderOptions"
          emit-value
          map-options
          label="Vollbild-Rahmen"
        />

        <div class="text-caption text-grey-6 q-mt-xs">
          Rahmen des Video-Players im Vollbild. Default = Borderless.
          Original = bisheriger Button-Rahmen (grau im Dark Mode).
        </div>
      </div>
    </QMenuWrapper>
  </BtnWrapper>
</template>

<script setup>
import {computed, ref} from 'vue'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import QMenuWrapper from '@/components/general/QMenuWrapper.vue'
import QSelectWrapper from '@/components/general/QSelectWrapper.vue'
import {useStoreConfig} from '@/stores/storeConfig'
import {videoCategories} from '@/data/workout/videoCategories'

const configStore = useStoreConfig()
const menuOpen = ref(false)

const newVideoModeOptions = [
  {label: 'Zum neuen Video springen', value: 'jump'},
  {label: 'Neueste oben, Liste nach oben', value: 'newest-top'},
  {label: 'Nichts tun', value: 'off'}
]

const newVideoMode = computed({
  get: () => configStore.settings.videoLibraryNewVideoMode || 'jump',
  set: value => {
    configStore.settings.videoLibraryNewVideoMode =
      ['jump', 'newest-top', 'off'].includes(value) ? value : 'jump'
    configStore.saveStore?.()
  }
})

const fullscreenBorderOptions = [
  {label: 'Borderless', value: 'none'},
  {label: 'Original', value: 'original'},
  {label: 'Default (Weiß/Schwarz)', value: 'default'},
  {label: 'Primary', value: 'primary'},
  {label: 'Secondary', value: 'secondary'}
]

const fullscreenBorder = computed({
  get: () => configStore.settings.videoPlayerFullscreenBorder || 'none',
  set: value => {
    configStore.settings.videoPlayerFullscreenBorder = [
      'none',
      'original',
      'default',
      'primary',
      'secondary'
    ].includes(value)
      ? value
      : 'none'
    configStore.saveStore?.()
  }
})

const defaultCategoryOptions = [
  {label: 'ALL', value: 'ALL'},
  {label: 'Auto', value: 'auto'},
  ...videoCategories.map(category => ({
    label: category,
    value: category
  }))
]

const defaultCategory = computed({
  get: () => configStore.settings.videoLibraryDefaultCategory || 'ALL',
  set: value => {
    configStore.settings.videoLibraryDefaultCategory = [
      'ALL',
      'auto',
      ...videoCategories
    ].includes(value)
      ? value
      : 'ALL'
    configStore.saveStore?.()
  }
})
</script>
