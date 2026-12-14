<template>
  <q-btn
    flat
    round
    dense
    class="toolbar-btn"
    icon="mdi-cog-outline"
    aria-label="Musik-Anzeige-Einstellungen"
  >
    <q-tooltip>Anzeige-Einstellungen</q-tooltip>

    <q-menu anchor="bottom right" self="top right">
      <div class="q-pa-sm" style="min-width: 280px">
        <q-select
          v-model="titleSource"
          :options="titleOptions"
          option-label="label"
          option-value="value"
          emit-value
          map-options
          dense
          outlined
          options-dense
          label="Titel"
          class="q-mb-sm"
        />

        <q-select
          v-model="artistSource"
          :options="artistOptions"
          option-label="label"
          option-value="value"
          emit-value
          map-options
          dense
          outlined
          options-dense
          label="Interpret"
          class="q-mb-sm"
        />

        <q-select
          v-model="thirdLineSource"
          :options="thirdLineOptions"
          option-label="label"
          option-value="value"
          emit-value
          map-options
          dense
          outlined
          options-dense
          label="Dritte Zeile"
          class="q-mb-sm"
        />

        <q-toggle
          v-model="fileNameWithExtension"
          label="Dateiendung anzeigen"
          dense
          color="primary"
        />

        <div class="text-caption text-grey-6">
          Nur bei Dateiname-Quellen (.mp3, .flac usw.)
        </div>

        <q-separator class="q-my-sm" />

        <q-toggle
          v-model="preferVideo"
          label="Video statt Cover starten"
          dense
          color="primary"
        />

        <div class="text-caption text-grey-6">
          Gilt für die Music-Seite; Titel ohne Videoquelle zeigen weiter das Cover.
        </div>

        <q-select
          v-model="mediaSwitchMode"
          :options="switchModeOptions"
          emit-value
          map-options
          dense
          outlined
          options-dense
          label="Beim Wechsel Audio ↔ Video"
          class="q-mt-sm"
        />
      </div>
    </q-menu>
  </q-btn>
</template>

<script setup>
import {computed} from 'vue'

import {useMusicDisplay} from '@/composables/useMusicDisplay'
import {useStoreConfig} from '@/stores/storeConfig'

const {
  titleSource,
  artistSource,
  thirdLineSource,
  fileNameWithExtension
} = useMusicDisplay()

const configStore = useStoreConfig()

// 'video' = Music-Seite startet mit der Video-Bühne, wenn der Titel eins hat.
const preferVideo = computed({
  get: () => configStore.settings.musicPreferredMedia === 'video',
  set: value => {
    configStore.settings.musicPreferredMedia = value ? 'video' : 'cover'
    configStore.saveStore?.()
  }
})

const mediaSwitchMode = computed({
  get: () => configStore.settings.musicMediaSwitchMode,
  set: value => {
    configStore.settings.musicMediaSwitchMode =
      value === 'restart' ? 'restart' : 'continue'
    configStore.saveStore?.()
  }
})

const switchModeOptions = [
  {label: 'An derselben Stelle weiter', value: 'continue'},
  {label: 'Beide von vorn starten', value: 'restart'}
]

const titleOptions = [
  {label: 'Titel (Metadaten)', value: 'title'},
  {label: 'Dateiname', value: 'fileName'},
  {label: 'Dateiname vor „-“', value: 'fileNameBeforeDash'},
  {label: 'Dateiname nach „-“', value: 'fileNameAfterDash'}
]

const artistOptions = [
  {label: 'Interpret (Metadaten)', value: 'artist'},
  {label: 'Dateiname vor „-“', value: 'fileNameBeforeDash'},
  {label: 'Dateiname nach „-“', value: 'fileNameAfterDash'},
  {label: 'Nichts anzeigen', value: 'none'}
]

const thirdLineOptions = [
  {label: 'Keine', value: 'none'},
  {label: 'Album', value: 'album'},
  {label: 'Genre', value: 'genre'},
  {label: 'Jahr', value: 'year'},
  {label: 'Genre + Jahr', value: 'genreYear'},
  {label: 'Tags', value: 'tags'},
  {label: 'Ordner', value: 'folder'},
  {label: 'Dateiname', value: 'fileName'},
  {label: 'Pfad', value: 'path'}
]
</script>
