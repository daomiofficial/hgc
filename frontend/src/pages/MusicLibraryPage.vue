<template>
  <q-page
    ref="pageRef"
    class="music-library-page"
    :style="pageStyle"
  >
    <wrapper-card
      :width="isWide ? 'full' : 'narrow'"
      mobile-full
      class="music-library-page__card"
      :style="{ '--music-library-card-max': isWide ? `${$q.screen.width}px` : '800px' }"
    >
      <wrapper-header :title="$t('navigation.libraries.music')">
        <template #actions>
          <!-- Ordner-Refresh -->
          <BtnWrapper
            icon="mdi-sync"
            :size="36"
            icon-size="20px"
            :aria-label="$t('musicLibrary.syncWithFolder')"
            :loading="musicStore.isSyncing"
            :disable="musicStore.isSyncing"
            @click="contentRef?.sync?.()"
          >
            <q-tooltip>
              {{ musicStore.isSyncing
                ? $t('musicLibrary.syncing')
                : $t('musicLibrary.syncWithFolder') }}
            </q-tooltip>
          </BtnWrapper>

          <OfflineFilesButton />

          <!-- Seite schmal (800 px) ↔ volle Breite -->
          <q-btn
            dense
            flat
            round
            icon="mdi-arrow-left-right"
            class="q-mr-xs toolbar-btn"
            :aria-label="isWide ? $t('musicLibraryPage.narrowView') : $t('musicLibraryPage.wideView')"
            @click="toggleWidth"
          >
            <q-tooltip>{{ isWide ? $t('musicLibraryPage.narrowView') : $t('musicLibraryPage.wideView') }}</q-tooltip>
          </q-btn>

          <MusicDisplaySettingsButton/>

          <!-- Zur Music-Page (Cover-Ansicht) -->
          <q-btn
            dense
            flat
            round
            icon="mdi-album"
            to="/music"
            class="q-ml-xs toolbar-btn"
            :aria-label="$t('musicLibraryPage.toMusicPage')"
          >
            <q-tooltip>{{ $t('musicLibraryPage.toMusicPage') }}</q-tooltip>
          </q-btn>
        </template>

        <template #info>
          <div class="text-body2 text-left">
            {{ $t('libraryInfo.music') }}
          </div>
        </template>
      </wrapper-header>

      <MusicLibraryContent ref="contentRef" :show-title="false"/>
    </wrapper-card>
  </q-page>
</template>

<script setup>
import {computed, ref} from 'vue'
import {useQuasar} from 'quasar'
import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import BtnWrapper from '@/components/button/BtnWrapper.vue'
import OfflineFilesButton from '@/components/localFiles/OfflineFilesButton.vue'
import MusicDisplaySettingsButton from '@/components/music/MusicDisplaySettingsButton.vue'
import MusicLibraryContent from '@/components/MusicLibraryContent.vue'
import {useStoreConfig} from '@/stores/storeConfig'
import {useStoreMusicLibrary} from '@/stores/music/storeMusicLibrary'
import {useViewportFitPage} from '@/composables/useViewportFitPage'

const $q = useQuasar()
const {pageRef, pageStyle} = useViewportFitPage()
const configStore = useStoreConfig()
const musicStore = useStoreMusicLibrary()
const contentRef = ref(null)

const isWide = computed({
  get: () => configStore.settings.musicLibraryWide === true,
  set: value => {
    configStore.settings.musicLibraryWide = value === true
  }
})

/*
 * Jeder Klick auf den Pfeil setzt den Split zurück: beide Drag-Werte werden
 * auf 0 (automatisch ein Drittel) gestellt. Ein Drag bleibt sonst bestehen,
 * bis der Nutzer wieder expandiert/komprimiert.
 */
function toggleWidth() {
  configStore.settings.musicFolderWidth = 0
  configStore.settings.musicLibraryWideWidth = 0
  isWide.value = !isWide.value
}
</script>

<style scoped lang="scss">
/*
 * Die Bibliothek braucht eine feste Höhe, damit Ordnerbaum und
 * Track-Liste intern scrollen statt die ganze Seite zu verlängern.
 */
.music-library-page :deep(.hgc-fade-separator) {
  display: none;
}

.music-library-page :deep(.music-library-content) {
  height: calc(100vh - 220px);
  min-height: 420px;
}

/*
 * Breiten-Toggle animieren: WrapperCard setzt im Full-Modus `max-width: none`
 * (nicht animierbar). Die Seite gibt deshalb eine px-Grenze als CSS-Variable
 * vor und blendet zwischen 800 px und Viewport-Breite über.
 */
.music-library-page :deep(.wrapper-card .wrapper-card__card) {
  width: 100%;
  max-width: var(--music-library-card-max, 800px);
  transition: max-width 0.38s cubic-bezier(0.4, 0, 0.2, 1);
}

/*
 * Desktop-Viewport-Fit: Seite endet oberhalb des Audio-Players; WrapperCard
 * hält Overlay-/Padding-Platz innerhalb der 100dvh-Höhe frei, die Karte
 * schrumpft mit und Baum/Liste scrollen intern.
 */
@media (min-width: 600px) {
  .music-library-page {
    height: calc(100dvh - var(--viewport-fit-top, 84px));
    min-height: 0 !important;
    overflow: hidden;
  }

  .music-library-page__card {
    display: flex;
    flex-direction: column;
    flex-wrap: nowrap;
    align-items: center;
    justify-content: flex-start;

    height: 100%;
    min-height: 0;
    box-sizing: border-box;
  }

  .music-library-page__card :deep(.wrapper-card__card) {
    display: flex;
    flex: 1 1 0;
    flex-direction: column;
    min-height: 0;
    overflow: hidden;
  }

  .music-library-page :deep(.music-library-content) {
    flex: 1 1 0;
    height: auto;
    min-height: 0;
  }

  .music-library-page :deep(.music-library__body) {
    flex: 1 1 0;
    min-height: 0;
  }
}
</style>
