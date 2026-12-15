<!--
  `today-quote` – Impuls des Tages (gemischte Inhalte).

  Konfiguration in `data[0]`:
  - `items[]`: Sprüche (`quote`), Videos (`video`, Video-Library-ID),
    Bilder (`image`, URL), Quellen (`source`, `hgc-sources`-ID).
    Alte Formen (`mode`, `quotes`, `videoId`) werden in der Normalisierung
    verlustfrei auf `items` abgebildet (siehe `data/dailies/dailiesPageLayout.js`).
  - `display`: `cards` (Default) | `list` | `chips` für den Content-Renderer.
  Täglich wird deterministisch ein Item nach lokalem Datum gewählt.
  Die Video Library und Sources werden nur gelesen; der Player läuft im
  bestehenden `DialogShell`/`VideoPlayer`.
-->
<template>
  <q-card class="rlg-module today-card">
    <q-card-section class="today-card__head row items-center no-wrap">
      <q-icon
        name="mdi-format-quote-open"
        size="18px"
        class="today-card__head-icon"
      />

      <div class="today-card__title">
        {{ moduleData?.title || $t('Dailies.todayQuote.title') }}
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
              {{ $t('Dailies.todayQuote.settingsMode') }}
            </div>

            <BtnTabs
              :model-value="config.display"
              :options="displayOptions"
              spread
              @update:model-value="setDisplay"
            />

            <div class="today-card__menu-hint">
              {{ $t('Dailies.todayQuote.itemsCount', {count: activeItems.length}) }}
            </div>

            <BtnWrapper
              class="q-mt-sm"
              icon="mdi-pencil-outline"
              :label="$t('Dailies.todayQuote.editItems')"
              color="primary"
              :size="32"
              @click="openItemsEditor"
            />
          </div>
        </QMenuWrapper>
      </BtnWrapper>
    </q-card-section>

    <q-card-section class="q-pt-none today-card__body">
      <ContentItemsView
        :items="visibleItems"
        :display="config.display"
        :empty-text="$t('Dailies.todayQuote.chooseContent')"
        @open="openItem"
      />
    </q-card-section>

    <!-- Inhalte bearbeiten (gemeinsamer Editor) -->
    <ContentItemsEditor
      v-model="itemsEditorOpen"
      :title="$t('Dailies.todayQuote.editItems')"
      :items="config.items"
      @save="saveItems"
    />

    <!-- Video im bestehenden Player-Dialog abspielen -->
    <DialogShell
      v-model="playerOpen"
      :title="playingVideo?.name || $t('Dailies.todayQuote.videoTitle')"
      :width="720"
    >
      <div
        v-if="playerOpen && playingVideo"
        class="today-quote__player"
      >
        <VideoPlayer
          :key="`${playingVideo.id}:${playerKey}`"
          :video="playingVideo"
          :start-playing="true"
        />
      </div>
    </DialogShell>
  </q-card>
</template>

<script setup>
import {computed, ref} from 'vue'
import {useI18n} from 'vue-i18n'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import BtnTabs from '@/components/button/BtnTabs.vue'
import DialogShell from '@/components/dialog/DialogShell.vue'
import QMenuWrapper from '@/components/general/QMenuWrapper.vue'
import VideoPlayer from '@/components/VideoPlayer.vue'
import ContentItemsView from '@/components/content/ContentItemsView.vue'
import ContentItemsEditor from '@/components/content/ContentItemsEditor.vue'

import {useModuleInstance} from '@/composables/useModuleInstance'
import {useTodayJump} from '@/composables/useTodayJump'
import {useStoreVideoLibrary} from '@/stores/workout/storeVideoLibrary'
import {useStoreSources} from '@/stores/sources/storeSources'

import {
  normalizeTodayQuoteData,
  resolveTodayQuoteConfig
} from '@/data/dailies/dailiesPageLayout'
import {
  dailyIndexForKey,
  getDefaultTodayQuotes
} from '@/data/dailies/todayQuote'

import {getLocalDateKey} from '@/utils/dateUtils'

const props = defineProps({
  id: {
    type: [String, Number],
    required: true
  }
})

const {t, locale} = useI18n()

const {jumpTo} = useTodayJump()
const instance = useModuleInstance(props.id)
const videoLibraryStore = useStoreVideoLibrary()
const sourcesStore = useStoreSources()
const todayKey = getLocalDateKey()

const settingsOpen = ref(false)
const itemsEditorOpen = ref(false)
const playerOpen = ref(false)
const playerKey = ref(0)
const playingVideo = ref(null)

const moduleData = computed(() => instance.data.value ?? {})
const config = computed(() => resolveTodayQuoteConfig(moduleData.value))

const displayOptions = computed(() => [
  {label: t('Dailies.todayQuote.displayCards'), value: 'cards'},
  {label: t('Dailies.todayQuote.displayList'), value: 'list'},
  {label: t('Dailies.todayQuote.displayChips'), value: 'chips'}
])

const defaultItems = computed(() => {
  const quotes = getDefaultTodayQuotes(locale.value)

  return quotes.map((text, index) => ({
    id: `default-quote-${index}`,
    kind: 'quote',
    title: text,
    subtitle: '',
    mediaRef: '',
    url: ''
  }))
})

const activeItems = computed(() =>
  config.value.items.length ? config.value.items : defaultItems.value
)

const dailyItem = computed(() => {
  const list = activeItems.value

  if (!list.length) {
    return null
  }

  return list[dailyIndexForKey(todayKey, list.length)] ?? null
})

function findVideo(item) {
  const mediaRef = item?.mediaRef

  if (!mediaRef) {
    return null
  }

  const videos = videoLibraryStore.videos ?? []

  return videos.find(entry => entry.id === mediaRef) ||
    videos.find(entry => entry.legacyIds?.includes(mediaRef)) ||
    null
}

function findSource(item) {
  const mediaRef = item?.mediaRef

  if (!mediaRef) {
    return null
  }

  const sources = sourcesStore.sources ?? []

  return sources.find(entry => entry.id === mediaRef) || null
}

const visibleItems = computed(() => {
  const item = dailyItem.value

  if (!item) {
    return []
  }

  if (item.kind === 'video') {
    const video = findVideo(item)

    return [{
      ...item,
      title: video?.name || item.title || t('Dailies.todayQuote.videoMissing'),
      subtitle: video?.category || item.subtitle,
      video
    }]
  }

  if (item.kind === 'source') {
    const source = findSource(item)

    return [{
      ...item,
      title: source?.name || item.title || item.url,
      subtitle: source?.category || item.subtitle,
      url: source?.url || item.url
    }]
  }

  return [item]
})

function withConfig() {
  const data = instance.data.value

  if (!data) {
    return null
  }

  return normalizeTodayQuoteData(data)
}

function setDisplay(display) {
  const normalized = withConfig()

  if (!normalized) {
    return
  }

  normalized.display = display
  instance.save()
}

function saveItems(items) {
  const normalized = withConfig()

  if (!normalized) {
    return
  }

  normalized.items = items
  instance.save()
}

function openItemsEditor() {
  settingsOpen.value = false
  itemsEditorOpen.value = true
}

function openPlayer(video) {
  if (!video) {
    return
  }

  playingVideo.value = video
  playerKey.value += 1
  playerOpen.value = true
}

function openItem(item) {
  settingsOpen.value = false

  if (item?.kind === 'video') {
    openPlayer(item.video)
    return
  }

  if (item?.kind === 'source' && item.url) {
    if (item.mediaRef) {
      sourcesStore.markSourceUsed?.(item.mediaRef)
    }

    jumpTo(item.url)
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
  margin-bottom: 6px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.65;
}

.today-card__menu-hint {
  margin-top: 8px;
  font-size: 12px;
  line-height: 1.35;
  opacity: 0.7;
}

.today-quote__player {
  width: 100%;
  aspect-ratio: 16 / 9;
  background: #000;
}
</style>
