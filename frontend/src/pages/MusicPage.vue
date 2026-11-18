<template>
  <q-page class="music-page">
    <wrapper-card>
      <wrapper-header title="Music" />

      <!-- Now playing: Cover in Originalformat, zentriert -->
      <div v-if="currentTrack" class="music-page__content">
        <div class="music-page__cover">
          <MusicCover
            v-model:aspect="coverAspect"
            :track="currentTrack"
            :cover-url="coverUrl"
          />
        </div>

        <div class="music-page__title">
          {{ trackTitle(currentTrack) }}
        </div>

        <div
          v-if="trackArtist(currentTrack)"
          class="music-page__artist"
        >
          {{ trackArtist(currentTrack) }}
        </div>

        <div
          v-if="!titleUsesFileName"
          class="music-page__filename text-caption text-grey-6"
        >
          {{ currentTrack.fileName }}
        </div>
      </div>

      <!-- Empty state -->
      <div v-else class="music-page__empty">
        <q-icon
          name="mdi-music-note-off-outline"
          size="56px"
          class="text-grey-6"
        />

        <div class="text-h6 q-mt-md">
          Kein Track aktiv
        </div>

        <div class="text-body2 text-grey-6 q-mt-xs">
          Verbinde einen Musikordner und starte einen Titel aus der Bibliothek.
        </div>

        <q-btn
          class="q-mt-lg"
          color="primary"
          icon="mdi-playlist-music"
          label="Bibliothek öffnen"
          @click="openLibrary"
        />
      </div>
    </wrapper-card>

    <!-- Queue -->
    <wrapper-card v-if="queue.length > 1">
      <wrapper-header :title="queueLabel || 'Queue'" />

      <q-list separator>
        <q-item
          v-for="(track, index) in queue"
          :key="track.id"
          clickable
          :active="index === queueIndex"
          active-class="music-page__queue-item--active"
          @click="playQueue(queue, index, queueLabel)"
        >
          <q-item-section avatar>
            <q-icon
              :name="index === queueIndex && isPlaying ? 'mdi-volume-high' : 'mdi-music-note'"
            />
          </q-item-section>

          <q-item-section>
            <q-item-label>{{ trackTitle(track) }}</q-item-label>
            <q-item-label
              v-if="trackMetaLine(track)"
              caption
              lines="1"
            >
              {{ trackMetaLine(track) }}
            </q-item-label>
            <q-item-label
              v-if="trackThirdLine(track)"
              caption
              lines="1"
            >
              {{ trackThirdLine(track) }}
            </q-item-label>
          </q-item-section>

          <q-item-section v-if="index === queueIndex" side>
            <q-badge color="primary" label="läuft" />
          </q-item-section>
        </q-item>
      </q-list>
    </wrapper-card>
  </q-page>
</template>

<script setup>
import {computed} from 'vue'

import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import MusicCover from '@/components/MusicCover.vue'

import {useMusicPlayer} from '@/composables/useMusicPlayer'
import {useMusicCover} from '@/composables/useMusicCover'
import {useMusicDisplay} from '@/composables/useMusicDisplay'
import {useStoreConfig} from '@/stores/storeConfig'
import {
  DEFAULT_MUSIC_COVER_ASPECT,
  musicCoverAspectValues
} from '@/data/musicCoverAspects'

const {
  currentTrack,
  queue,
  queueIndex,
  queueLabel,
  isPlaying,
  playQueue,
  openLibrary
} = useMusicPlayer()

const {coverUrl} = useMusicCover()
const {
  trackTitle,
  trackArtist,
  trackMetaLine,
  trackThirdLine,
  titleUsesFileName
} = useMusicDisplay()

const storeConfig = useStoreConfig()

const coverAspect = computed({
  get: () => musicCoverAspectValues.includes(storeConfig.settings.musicCoverAspect)
    ? storeConfig.settings.musicCoverAspect
    : DEFAULT_MUSIC_COVER_ASPECT,
  set: value => {
    if (musicCoverAspectValues.includes(value)) {
      storeConfig.settings.musicCoverAspect = value
    }
  }
})
</script>

<style scoped lang="scss">
.music-page {
  /* Platz für die fixierte Overlay-Leiste am unteren Rand. */
  padding-bottom: 96px;
}

.music-page__content {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 16px 16px 32px;
  text-align: center;
}

.music-page__cover {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  margin-bottom: 20px;
}

.music-page__title {
  max-width: 90%;
  font-size: clamp(1.4rem, 3vw, 2.2rem);
  font-weight: 700;
  line-height: 1.2;
  word-break: break-word;
}

.music-page__artist {
  max-width: 90%;
  margin-top: 4px;
  font-size: 1rem;
  opacity: 0.75;
  word-break: break-word;
}

.music-page__filename {
  max-width: 90%;
  margin-top: 4px;
  word-break: break-word;
}

.music-page__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 48px 16px 64px;
}

.music-page__queue-item--active {
  background: rgba(124, 58, 237, 0.12);
}
</style>
