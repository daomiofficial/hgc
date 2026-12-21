<template>
  <q-btn
    flat
    round
    dense
    class="toolbar-btn"
    icon="mdi-cog-outline"
    :aria-label="$t('musicDisplay.aria')"
  >
    <q-tooltip>{{ $t('musicDisplay.tooltip') }}</q-tooltip>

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
          :label="$t('musicDisplay.title')"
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
          :label="$t('musicDisplay.artist')"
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
          :label="$t('musicDisplay.thirdLine')"
          class="q-mb-sm"
        />

        <q-toggle
          v-model="fileNameWithExtension"
          :label="$t('musicDisplay.fileNameExt')"
          dense
          color="primary"
        />

        <div class="text-caption text-grey-6">
          {{ $t('musicDisplay.fileNameExtHint') }}
        </div>

        <q-separator class="q-my-sm" />

        <q-toggle
          v-model="preferVideo"
          :label="$t('musicDisplay.preferVideo')"
          dense
          color="primary"
        />

        <div class="text-caption text-grey-6">
          {{ $t('musicDisplay.preferVideoHint') }}
        </div>

        <q-select
          v-model="mediaSwitchMode"
          :options="switchModeOptions"
          emit-value
          map-options
          dense
          outlined
          options-dense
          :label="$t('musicDisplay.switchMode')"
          class="q-mt-sm"
        />

        <q-separator class="q-my-sm" />

        <q-toggle
          v-model="autoWriteRatingToFile"
          :label="$t('musicDisplay.writeRatingToFile')"
          dense
          color="primary"
        />

        <div class="text-caption text-grey-6">
          {{ $t('musicDisplay.writeRatingToFileHint') }}
        </div>

        <RatingFileBatchButton kind="audio" />
      </div>
    </q-menu>
  </q-btn>
</template>

<script setup>
import {computed} from 'vue'
import {useI18n} from 'vue-i18n'

import {useMusicDisplay} from '@/composables/useMusicDisplay'
import {useStoreConfig} from '@/stores/storeConfig'
import RatingFileBatchButton from '@/components/library/RatingFileBatchButton.vue'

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

const autoWriteRatingToFile = computed({
  get: () => configStore.settings.autoWriteRatingToFile === true,
  set: value => {
    configStore.settings.autoWriteRatingToFile = value === true
    configStore.saveStore?.()
  }
})

const {t} = useI18n()

const switchModeOptions = computed(() => [
  {label: t('musicDisplay.options.continueAtSame'), value: 'continue'},
  {label: t('musicDisplay.options.restartBoth'), value: 'restart'}
])

const titleOptions = computed(() => [
  {label: t('musicDisplay.options.titleMeta'), value: 'title'},
  {label: t('musicDisplay.options.fileName'), value: 'fileName'},
  {label: t('musicDisplay.options.fileNameBeforeDash'), value: 'fileNameBeforeDash'},
  {label: t('musicDisplay.options.fileNameAfterDash'), value: 'fileNameAfterDash'}
])

const artistOptions = computed(() => [
  {label: t('musicDisplay.options.artistMeta'), value: 'artist'},
  {label: t('musicDisplay.options.fileNameBeforeDash'), value: 'fileNameBeforeDash'},
  {label: t('musicDisplay.options.fileNameAfterDash'), value: 'fileNameAfterDash'},
  {label: t('musicDisplay.options.none'), value: 'none'}
])

const thirdLineOptions = computed(() => [
  {label: t('musicDisplay.options.noneThird'), value: 'none'},
  {label: t('musicDisplay.options.album'), value: 'album'},
  {label: t('musicDisplay.options.genre'), value: 'genre'},
  {label: t('musicDisplay.options.year'), value: 'year'},
  {label: t('musicDisplay.options.genreYear'), value: 'genreYear'},
  {label: t('musicDisplay.options.tags'), value: 'tags'},
  {label: t('musicDisplay.options.folder'), value: 'folder'},
  {label: t('musicDisplay.options.fileName'), value: 'fileName'},
  {label: t('musicDisplay.options.path'), value: 'path'}
])
</script>
