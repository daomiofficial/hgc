<!--
  `today-random` – „Überrasch mich“ (read-only Vorschlagspool).

  Konfiguration in `data[0]`:
  - `categories`: `{audio, video, journal, sources}` (Default alle an).
  Die vier Pools werden ohne eigene Persistenz aus den bestehenden Stores
  gelesen (Musikbibliothek lokal + Online über `hgc-sources`, Video Library,
  Journal-Einträge mit Text, Quellen mit http/https-URL). Der Vorschlag
  erscheint im kompakten `DialogShell` mit Prev/Next (sitzungsweite Historie
  in `useTodayRandom`) und Öffnen/Schließen.
-->
<template>
  <q-card class="rlg-module today-card today-random">
    <q-card-section class="today-card__head row items-center no-wrap">
      <q-icon
        name="mdi-shuffle-variant"
        size="18px"
        class="today-card__head-icon"
      />

      <div class="today-card__title">
        {{ moduleData?.title || $t('Dailies.todayRandom.title') }}
      </div>

      <q-space/>

      <BtnWrapper
        icon="mdi-cog-outline"
        :size="32"
        :aria-label="$t('global.label.settings')"
        @click="settingsOpen = !settingsOpen"
      >
        <q-tooltip :delay="500">{{ $t('global.label.settings') }}</q-tooltip>

        <QMenuWrapper
          v-model="settingsOpen"
          no-parent-event
          anchor="bottom right"
          self="top right"
        >
          <div class="today-card__menu q-pa-sm">
            <div class="today-card__menu-title">
              {{ $t('Dailies.todayRandom.settingsTitle') }}
            </div>

            <q-list dense>
              <q-item
                v-for="key in TODAY_RANDOM_CATEGORIES"
                :key="key"
                tag="label"
                class="today-card__menu-row"
                :class="{
                  'today-random__menu-row--empty': !poolCounts[key]
                }"
              >
                <q-item-section side>
                  <q-checkbox
                    dense
                    :model-value="config.categories[key]"
                    :disable="!poolCounts[key]"
                    @update:model-value="toggleCategory(key)"
                  />
                </q-item-section>

                <q-item-section>
                  <q-item-label>
                    {{ $t(`Dailies.todayRandom.categories.${key}`) }}
                  </q-item-label>

                  <q-item-label caption>
                    {{ poolCounts[key]
                      ? $t('Dailies.todayRandom.available', {
                        count: poolCounts[key]
                      })
                      : $t('Dailies.todayRandom.emptyCategory') }}
                  </q-item-label>
                </q-item-section>
              </q-item>
            </q-list>
          </div>
        </QMenuWrapper>
      </BtnWrapper>
    </q-card-section>

    <q-card-section class="q-pt-none today-card__body today-random__body">
      <BtnWrapper
        design="skilltree"
        icon="mdi-shuffle-variant"
        :label="$t('Dailies.todayRandom.surprise')"
        :size="42"
        icon-size="22"
        :disable="!eligiblePool.length"
        background="var(--q-primary)"
        foreground="#fff"
        hover-background="color-mix(in srgb, var(--q-primary) 86%, #000)"
        class="today-random__cta"
        @click="startSurprise"
      />

      <div v-if="allCategoriesOff" class="today-card__empty">
        {{ $t('Dailies.todayRandom.allCategoriesOff') }}
      </div>

      <div v-else-if="!eligiblePool.length" class="today-card__empty">
        {{ $t('Dailies.todayRandom.emptyPool') }}
      </div>

      <div v-else class="today-random__hint">
        {{ $t('Dailies.todayRandom.poolHint', {
          count: eligiblePool.length
        }) }}
      </div>
    </q-card-section>

    <DialogShell
      v-model="dialogOpen"
      :title="$t('Dailies.todayRandom.dialogTitle')"
      :width="420"
    >
      <div v-if="currentItem" class="today-random__preview">
        <div
          class="today-random__preview-media"
          :class="`today-random__preview-media--${currentItem.category}`"
        >
          <img
            v-if="currentItem.imageUrl"
            :src="currentItem.imageUrl"
            :alt="currentItem.title"
            class="today-random__preview-image"
            loading="lazy"
          >

          <q-icon
            v-else
            :name="categoryIcon(currentItem.category)"
            size="40px"
            class="today-random__preview-placeholder-icon"
          />
        </div>

        <div class="today-random__preview-body">
          <div class="today-random__category">
            <q-icon
              :name="categoryIcon(currentItem.category)"
              size="15px"
            />
            <span>{{ categoryLabel(currentItem.category) }}</span>
          </div>

          <div class="today-random__preview-title">
            {{ currentItem.title }}
          </div>

          <div
            v-if="currentItem.subtitle"
            class="today-random__preview-subtitle"
          >
            {{ currentItem.subtitle }}
          </div>

          <div v-if="currentItem.meta" class="today-random__preview-meta">
            {{ currentItem.meta }}
          </div>
        </div>
      </div>

      <template #actions>
        <BtnWrapper
          icon="mdi-chevron-left"
          :size="32"
          :disable="!canGoPrev"
          :aria-label="$t('Dailies.todayRandom.prev')"
          class="q-ml-xs q-py-sm"
          @click="goPrev"
        >
          <q-tooltip :delay="500">{{ $t('Dailies.todayRandom.prev') }}</q-tooltip>
        </BtnWrapper>

        <BtnWrapper
          icon="mdi-chevron-right"
          :size="32"
          :aria-label="$t('Dailies.todayRandom.next')"
          class="q-py-sm"
          @click="goNext"
        >
          <q-tooltip :delay="500">{{ $t('Dailies.todayRandom.next') }}</q-tooltip>
        </BtnWrapper>

        <q-space/>

        <BtnWrapper
          icon="mdi-close"
          :label="$t('global.label.close')"
          :size="32"
          class="q-py-sm"
          @click="dialogOpen = false"
        />

        <BtnWrapper
          icon="mdi-open-in-new"
          :label="$t('Dailies.todayRandom.open')"
          color="primary"
          :size="32"
          class="q-py-sm"
          @click="openCurrent"
        />
      </template>
    </DialogShell>
  </q-card>
</template>

<script setup>
import {computed, ref} from 'vue'
import {useI18n} from 'vue-i18n'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import DialogShell from '@/components/dialog/DialogShell.vue'
import QMenuWrapper from '@/components/general/QMenuWrapper.vue'

import {useModuleInstance} from '@/composables/useModuleInstance'
import {useTodayJump} from '@/composables/useTodayJump'
import {useMusicPlayer} from '@/composables/useMusicPlayer'
import {useTodayRandom} from '@/composables/useTodayRandom'
import {useVideoMiniPlayer} from '@/composables/useVideoMiniPlayer'
import {useStoreMusicLibrary} from '@/stores/music/storeMusicLibrary'
import {useStoreJournal} from '@/stores/journal/storeJournal'
import {useStoreSources} from '@/stores/sources/storeSources'
import {useStoreVideoLibrary} from '@/stores/workout/storeVideoLibrary'

import {
  TODAY_RANDOM_CATEGORIES,
  normalizeTodayRandomData,
  resolveTodayRandomConfig
} from '@/data/dailies/dailiesPageLayout'
import {
  buildTodayRandomPools,
  isSafeHttpUrl
} from '@/data/dailies/todayRandom'

const CATEGORY_ICONS = Object.freeze({
  audio: 'mdi-music-note',
  video: 'mdi-play-circle-outline',
  journal: 'mdi-notebook-outline',
  sources: 'mdi-book-open-variant'
})

const props = defineProps({
  id: {
    type: [String, Number],
    required: true
  }
})

const {t, locale} = useI18n()
const {jumpTo} = useTodayJump()
const instance = useModuleInstance(props.id)

const musicStore = useStoreMusicLibrary()
const videoStore = useStoreVideoLibrary()
const sourcesStore = useStoreSources()
const journalStore = useStoreJournal()

const {
  playQueue,
  loadQueue,
  focusPlayer,
  pausePlayback
} = useMusicPlayer()
const {openMiniPlayer} = useVideoMiniPlayer()
const {
  currentItem,
  surprise,
  next,
  prev,
  canPrev
} = useTodayRandom()

const settingsOpen = ref(false)
const dialogOpen = ref(false)

const moduleData = computed(() => instance.data.value ?? {})
const config = computed(() => resolveTodayRandomConfig(moduleData.value))

const pools = computed(() => buildTodayRandomPools({
  localTracks: musicStore.tracks,
  sources: sourcesStore.sources,
  videos: videoStore.videos,
  journalEntries: journalStore.entries
}, locale.value))

const poolCounts = computed(() => {
  const counts = {}

  for (const key of TODAY_RANDOM_CATEGORIES) {
    counts[key] = (pools.value[key] ?? []).length
  }

  return counts
})

const eligiblePool = computed(() => {
  const categories = config.value.categories
  const result = []

  for (const key of TODAY_RANDOM_CATEGORIES) {
    if (categories[key]) {
      result.push(...(pools.value[key] ?? []))
    }
  }

  return result
})

const allCategoriesOff = computed(() =>
  !TODAY_RANDOM_CATEGORIES.some(key => config.value.categories[key])
)

const canGoPrev = computed(() => canPrev(eligiblePool.value))

function categoryIcon(key) {
  return CATEGORY_ICONS[key] || 'mdi-shuffle-variant'
}

function categoryLabel(key) {
  return t(`Dailies.todayRandom.categories.${key}`)
}

function toggleCategory(key) {
  const data = instance.data.value

  if (!data) {
    return
  }

  const normalized = normalizeTodayRandomData(data)
  normalized.categories[key] = !normalized.categories[key]
  instance.save()
}

function startSurprise() {
  if (!eligiblePool.value.length) {
    return
  }

  if (!surprise(eligiblePool.value)) {
    return
  }

  settingsOpen.value = false
  dialogOpen.value = true
}

function goNext() {
  next(eligiblePool.value)
}

function goPrev() {
  prev(eligiblePool.value)
}

function isOnlineAudioTrack(track) {
  return Boolean(track?.youtubeId) ||
    (!track?.path && Boolean(track?.video))
}

function openSuggestion(item) {
  if (!item) {
    return false
  }

  if (item.category === 'audio') {
    const track = item.payload?.track

    if (!track) {
      return false
    }

    const label = t('Dailies.todayRandom.queueLabel')

    if (isOnlineAudioTrack(track)) {
      // YouTube liefert kein reines Audio: Mini-Player übernimmt, die Queue
      // zeigt den Titel wie in der Online Library.
      pausePlayback()
      loadQueue([track], label, 'tracks')
      return openMiniPlayer(track, {autoplay: true, source: 'music'})
    }

    void playQueue([track], 0, label, 'tracks')
    focusPlayer()
    return true
  }

  if (item.category === 'video') {
    const video = item.payload?.video

    if (!video) {
      return false
    }

    return openMiniPlayer(video, {autoplay: true})
  }

  if (item.category === 'journal') {
    return jumpTo('/journal')
  }

  if (item.category === 'sources') {
    const url = item.payload?.url

    if (!isSafeHttpUrl(url)) {
      return false
    }

    return jumpTo(url)
  }

  return false
}

function openCurrent() {
  if (!currentItem.value) {
    return
  }

  if (openSuggestion(currentItem.value)) {
    dialogOpen.value = false
  }
}
</script>

<style scoped lang="scss">
.today-card {
  overflow: hidden;
}

.today-card__head {
  gap: 8px;
  padding: 8px 12px;
  min-height: 44px;
}

.today-card__head-icon {
  flex: none;
  opacity: 0.75;
  color: var(--q-primary);
}

.today-card__title {
  min-width: 0;
  overflow: hidden;
  font-size: 13px;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.today-card__body {
  padding: 0 12px 12px;
}

.today-card__menu {
  min-width: 230px;
}

.today-card__menu-title {
  margin-bottom: 4px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.65;
}

.today-card__menu-row {
  padding: 2px 0;
  min-height: 30px;
}

.today-random__menu-row--empty {
  opacity: 0.55;
}

.today-card__empty {
  margin-top: 8px;
  font-size: 12px;
  line-height: 1.35;
  text-align: center;
  opacity: 0.65;
}

.today-random__body {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.today-random__cta {
  font-size: 13px;
  font-weight: 600;
}

.today-random__hint {
  font-size: 11px;
  opacity: 0.62;
}

.today-random__preview {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 0 16px 12px;
}

.today-random__preview-media {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: 8px;
  border: 1px solid color-mix(in srgb, currentColor 10%, transparent);
  background: color-mix(in srgb, var(--q-primary) 8%, transparent);
}

.today-random__preview-image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.today-random__preview-placeholder-icon {
  opacity: 0.7;
  color: var(--q-primary);
}

.today-random__preview-body {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.today-random__category {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.65;
}

.today-random__preview-title {
  font-size: 14px;
  font-weight: 600;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.today-random__preview-subtitle {
  font-size: 12px;
  line-height: 1.4;
  opacity: 0.78;
  overflow-wrap: anywhere;
}

.today-random__preview-meta {
  font-size: 12px;
  line-height: 1.4;
  opacity: 0.6;
  overflow-wrap: anywhere;
}

@media (max-width: 600px) {
  .today-card__head {
    padding: 8px 12px;
  }

  .today-card__body {
    padding: 0 12px 12px;
  }

  .today-random__preview {
    padding: 0 12px 12px;
  }
}
</style>
