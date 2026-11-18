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
      </div>
    </q-menu>
  </q-btn>
</template>

<script setup>
import {useMusicDisplay} from '@/composables/useMusicDisplay'

const {
  titleSource,
  artistSource,
  thirdLineSource,
  fileNameWithExtension
} = useMusicDisplay()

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
