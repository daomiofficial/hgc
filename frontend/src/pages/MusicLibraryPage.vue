<template>
  <q-page class="music-library-page">
    <wrapper-card>
      <wrapper-header :title="$t('navigation.libraries.music')">
        <template #actions>
          <MusicDisplaySettingsButton/>

          <!-- Zur Music-Page (Cover-Ansicht) -->
          <q-btn
            dense
            flat
            round
            icon="mdi-album"
            to="/music"
            class="q-ml-xs toolbar-btn"
            aria-label="Zur Music-Page"
          >
            <q-tooltip>Zur Music-Page</q-tooltip>
          </q-btn>
        </template>
      </wrapper-header>

      <MusicLibraryContent :show-title="false"/>
    </wrapper-card>
  </q-page>
</template>

<script setup>
import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import MusicDisplaySettingsButton from '@/components/music/MusicDisplaySettingsButton.vue'
import MusicLibraryContent from '@/components/MusicLibraryContent.vue'
</script>

<style scoped lang="scss">
/*
 * Die Bibliothek braucht eine feste Höhe, damit Ordnerbaum und
 * Track-Liste intern scrollen statt die ganze Seite zu verlängern.
 */
.music-library-page :deep(.music-library-content) {
  height: calc(100vh - 220px);
  min-height: 420px;
}
</style>
