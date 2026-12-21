<template>
  <BtnWrapper
    icon="mdi-cog-outline"
    :size="36"
    :aria-label="$t('videoLibrarySettings.aria')"
    @click="menuOpen = !menuOpen"
  >
    <q-tooltip>{{ $t('global.label.settings') }}</q-tooltip>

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
          :label="$t('videoLibrarySettings.newVideoMode')"
        />

        <div class="text-caption text-grey-6 q-mt-xs q-mb-sm">
          {{ $t('videoLibrarySettings.newVideoModeHint') }}
        </div>

        <q-separator class="q-mb-sm" />

        <QSelectWrapper
          v-model="defaultCategory"
          :options="defaultCategoryOptions"
          emit-value
          map-options
          :label="$t('videoLibrarySettings.defaultCategory')"
        />

        <div class="text-caption text-grey-6 q-mt-xs">
          {{ $t('videoLibrarySettings.defaultCategoryHint') }}
        </div>

        <q-separator class="q-my-sm" />

        <QSelectWrapper
          v-model="fullscreenBorder"
          :options="fullscreenBorderOptions"
          emit-value
          map-options
          :label="$t('videoLibrarySettings.fullscreenBorder')"
        />

        <div class="text-caption text-grey-6 q-mt-xs">
          {{ $t('videoLibrarySettings.fullscreenBorderHint') }}
        </div>

        <q-separator class="q-my-sm" />

        <q-toggle
          v-model="autoWriteRatingToFile"
          :label="$t('videoLibrarySettings.writeRatingToFile')"
          dense
          color="primary"
        />

        <div class="text-caption text-grey-6">
          {{ $t('videoLibrarySettings.writeRatingToFileHint') }}
        </div>

        <RatingFileBatchButton kind="video" />
      </div>
    </QMenuWrapper>
  </BtnWrapper>
</template>

<script setup>
import {computed, ref} from 'vue'
import {useI18n} from 'vue-i18n'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import QMenuWrapper from '@/components/general/QMenuWrapper.vue'
import QSelectWrapper from '@/components/general/QSelectWrapper.vue'
import RatingFileBatchButton from '@/components/library/RatingFileBatchButton.vue'
import {useStoreConfig} from '@/stores/storeConfig'
import {videoCategories} from '@/data/workout/videoCategories'

const {t} = useI18n({useScope: 'global'})
const configStore = useStoreConfig()
const menuOpen = ref(false)

const newVideoModeOptions = computed(() => [
  {label: t('videoLibrarySettings.modeJump'), value: 'jump'},
  {label: t('videoLibrarySettings.modeNewestTop'), value: 'newest-top'},
  {label: t('videoLibrarySettings.modeOff'), value: 'off'}
])

const newVideoMode = computed({
  get: () => configStore.settings.videoLibraryNewVideoMode || 'jump',
  set: value => {
    configStore.settings.videoLibraryNewVideoMode =
      ['jump', 'newest-top', 'off'].includes(value) ? value : 'jump'
    configStore.saveStore?.()
  }
})

const fullscreenBorderOptions = computed(() => [
  {label: t('videoLibrarySettings.borderless'), value: 'none'},
  {label: t('videoLibrarySettings.borderOriginal'), value: 'original'},
  {label: t('videoLibrarySettings.borderDefault'), value: 'default'},
  {label: t('videoLibrarySettings.borderPrimary'), value: 'primary'},
  {label: t('videoLibrarySettings.borderSecondary'), value: 'secondary'}
])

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

const defaultCategoryOptions = computed(() => [
  {label: t('videoLibraryFilter.all'), value: 'ALL'},
  {label: t('videoLibrarySettings.categoryAuto'), value: 'auto'},
  ...videoCategories.map(category => ({
    label: category,
    value: category
  }))
])

const autoWriteRatingToFile = computed({
  get: () => configStore.settings.autoWriteRatingToFile === true,
  set: value => {
    configStore.settings.autoWriteRatingToFile = value === true
    configStore.saveStore?.()
  }
})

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
