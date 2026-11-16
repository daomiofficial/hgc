<template>
  <q-card class="skill-content-settings">

    <!-- HEADER -->
    <q-card-section class="skill-content-settings__header">
      <div class="skill-content-settings__title">
        Inhalte bearbeiten
      </div>

      <q-btn
        class="toolbar-btn"
        flat
        round
        dense
        icon="close"
        @click="$emit('close')"
      />
    </q-card-section>

    <!-- CONTENT LIST -->
    <q-card-section>
      <VueDraggable
        v-model="localContent"
        class="skill-content-settings__list"
        handle=".skill-content-settings__drag"
        :animation="150"
        item-key="id"
      >
        <q-card
          v-for="block in localContent"
          :key="block.id"
          class="skill-content-settings__item"
          flat
          bordered
        >
          <!-- DRAG HANDLE -->
          <q-icon
            name="drag_indicator"
            class="skill-content-settings__drag"
            size="24px"
          />

          <!-- BLOCK CONTENT -->
          <div class="skill-content-settings__info">

            <!-- BLOCK TYPE -->
            <div class="skill-content-settings__type">
              {{ getBlockLabel(block.type) }}
            </div>

            <!-- TEXT EDITOR -->
            <q-input
              v-if="block.type === 'text'"
              :ref="el => setBlockInputRef(block.id, el)"
              v-model="block.content"
              outlined
              dense
              type="textarea"
              rows="1"
              autogrow
              placeholder="Text eingeben..."
            />

            <!-- VIDEO / YOUTUBE EDITOR -->
            <div
              v-if="block.type === 'youtube' || block.type === 'video'"
              class="full-width"
            >
              <!-- Ein einziges Feld: hält jede URL/ID. Die Video-Bibliothek
                   erscheint nur als optionale Autocomplete-Liste. -->
              <div class="skill-content-settings__video-field">
                <q-input
                  :ref="el => setBlockInputRef(block.id, el)"
                  :model-value="getVideoInputValue(block)"
                  outlined
                  dense
                  clearable
                  label="YouTube-Link oder Video-ID"
                  placeholder="URL einfügen oder Video suchen…"
                  :hint="getVideoHint(block)"
                  @update:model-value="value => handleVideoInput(block, value)"
                >
                  <template #append>
                    <q-btn
                      class="toolbar-btn"
                      flat
                      round
                      dense
                      icon="video_library"
                      aria-label="Videos aus der Bibliothek anzeigen"
                      @click.stop="openVideoMenu(block)"
                    />
                  </template>
                </q-input>

                <div class="skill-content-settings__video-meta">
                  <q-select
                    :model-value="block.trainingType ?? 'follow'"
                    :options="videoUsageOptions"
                    emit-value
                    map-options
                    dense
                    outlined
                    label="Nutzung"
                    class="skill-content-settings__video-select"
                    @update:model-value="value => block.trainingType = value"
                  >
                    <q-tooltip>
                      Workout = Mastery pro Minute, Wissen = XP pro Minute
                    </q-tooltip>
                  </q-select>

                  <q-select
                    :model-value="block.category ?? DEFAULT_TRAINING_CATEGORY"
                    :options="videoCategories"
                    dense
                    outlined
                    label="Kategorie"
                    class="skill-content-settings__video-select"
                    @update:model-value="value => block.category = value"
                  />
                </div>

                <q-menu
                  :model-value="isVideoMenuOpen(block)"
                  no-parent-event
                  no-focus
                  anchor="bottom left"
                  self="top left"
                  :offset="[0, 4]"
                  class="skill-content-settings__video-menu"
                  @update:model-value="value => setVideoMenuOpen(block, value)"
                >
                  <div class="q-px-sm q-py-xs row items-center">
                    <q-toggle
                      v-model="videoPickerOfflineOnly"
                      dense
                      icon="o_offline_pin"
                      :label="`Nur offline (${offlineVideoCount})`"
                    />

                    <q-space/>

                    <span class="text-caption text-grey-7">
                      {{ getVideoSuggestions(getVideoInputValue(block)).length }}
                      Treffer
                    </span>
                  </div>

                  <q-separator/>

                  <q-list
                    dense
                    class="scroll"
                    style="min-width: 320px; max-width: 480px; max-height: 280px"
                  >
                    <q-item
                      v-for="video in getVideoSuggestions(getVideoInputValue(block))"
                      :key="video.value"
                      clickable
                      :active="isCurrentLibraryVideo(block, video)"
                      v-close-popup
                      @mousedown.prevent
                      @click="selectLibraryVideo(block, video)"
                    >
                      <q-item-section>
                        <q-item-label>{{ video.title }}</q-item-label>
                        <q-item-label caption>
                          {{ video.type }}
                          <template v-if="video.category">
                            · {{ video.category }}
                          </template>
                          <span v-if="video.durationFormatted">
                            · {{ video.durationFormatted }}
                          </span>
                          <span v-if="video.description">
                            · {{ video.description }}
                          </span>
                        </q-item-label>
                      </q-item-section>

                      <q-item-section side>
                        <q-icon
                          v-if="video.offline"
                          name="o_offline_pin"
                          color="primary"
                          size="18px"
                        >
                          <q-tooltip>Offline verfügbar</q-tooltip>
                        </q-icon>

                        <q-icon
                          v-else
                          name="mdi-cloud-outline"
                          color="grey-6"
                          size="18px"
                        >
                          <q-tooltip>
                            Nur online – keine lokale Datei zugeordnet
                          </q-tooltip>
                        </q-icon>
                      </q-item-section>
                    </q-item>

                    <q-item
                      v-if="getVideoSuggestions(getVideoInputValue(block)).length === 0"
                      disable
                    >
                      <q-item-section>
                        <q-item-label caption>
                          <template v-if="videoPickerOfflineOnly">
                            Kein Offline-Treffer – Filter ausschalten oder in
                            der Video Library eine lokale Datei zuordnen.
                          </template>
                          <template v-else>
                            Kein Bibliothekstreffer – die eingegebene URL/ID
                            wird trotzdem übernommen.
                          </template>
                        </q-item-label>
                      </q-item-section>
                    </q-item>
                  </q-list>
                </q-menu>
              </div>
            </div>

          </div>

          <!-- REMOVE -->
          <q-btn
            class="toolbar-btn"
            flat
            round
            dense
            icon="delete"
            color="negative"
            @click="removeBlock(block.id)"
          />
        </q-card>
      </VueDraggable>

      <!-- EMPTY STATE -->
      <div
        v-if="localContent.length === 0"
        class="skill-content-settings__empty"
      >
        Noch keine Inhalte vorhanden.
      </div>
    </q-card-section>

    <!-- ADD CONTENT -->
    <q-card-section>
      <div class="skill-content-settings__add-title">
        Inhalt hinzufügen
      </div>

      <div class="skill-content-settings__add-buttons">
        <q-btn
          outline
          icon="notes"
          label="Text"
          @click="addTextBlock"
        />

        <q-btn
          outline
          icon="smart_display"
          label="Video"
          @click="addVideoBlock"
        />
      </div>
    </q-card-section>

    <!-- SAVE -->
    <q-card-actions align="right">
      <q-btn
        unelevated
        color="primary"
        label="Fertig"
        @click="save"
      />
    </q-card-actions>

  </q-card>
</template>

<script setup>
import {computed, nextTick, ref, watch} from 'vue'
import {VueDraggable} from 'vue-draggable-plus'
import {useStoreVideoLibrary} from '@/stores/workout/storeVideoLibrary'
import {dataVideoLibrary} from '@/data/workout/dataVideoLibrary'
import {
  DEFAULT_TRAINING_CATEGORY,
  videoCategories
} from '@/data/workout/videoCategories'
import {formatDuration, parseDuration} from '@/utils/timeUtils'
import {extractYouTubeId} from '@/utils/youtube'

// PROPS
const props = defineProps({
  content: {
    type: Array,
    default: () => []
  }
})

// EVENTS
const emit = defineEmits([
  'update',
  'close'
])

const storeVideoLibrary = useStoreVideoLibrary()

// LOCAL CONTENT
// Wir bearbeiten zunächst eine lokale Kopie.
// Dadurch verändert Drag & Drop nicht direkt die Parent-Daten.
const localContent = ref(
  props.content.map(block => ({
    ...block,
    videoId: block.videoId || block.youtubeId || ''
  }))
)

// SYNC CONTENT FROM PARENT
// Falls sich der Skill außerhalb dieses Editors ändert,
// übernehmen wir die neuen Inhalte.
watch(
  () => props.content,
  newContent => {
    localContent.value = newContent.map(block => ({
      ...block,
      videoId: block.videoId || block.youtubeId || ''
    }))
  },
  {
    deep: true
  }
)

const videoOptions = computed(() => {
  const allVideos = [...storeVideoLibrary.videos]
  const existingIds = new Set(allVideos.map(v => v.id))
  const existingYoutubeIds = new Set(
    allVideos
      .map(v => extractYouTubeId(v.youtubeId || '') || '')
      .filter(Boolean)
  )

  dataVideoLibrary.forEach(seed => {
    const youtubeId = extractYouTubeId(seed.youtubeId || '') || ''

    // Identität ist die youtubeId – Seeds mit abweichender ID aber
    // gleichem Video dürfen nicht doppelt in der Auswahl landen.
    if (seed.id && !existingIds.has(seed.id) && !(youtubeId && existingYoutubeIds.has(youtubeId))) {
      allVideos.push(seed)
    }
  })

  return allVideos.map(v => {
    const title = v.name && v.name !== '-' ? v.name : (v.originalTitle && v.originalTitle !== '-' ? v.originalTitle : v.description || v.youtubeId || v.id)
    const durationSec = typeof v.duration === 'number' ? v.duration : parseDuration(v.duration)
    const durationFormatted = durationSec > 0 ? formatDuration(durationSec) : ''
    const youtubeId = extractYouTubeId(v.youtubeId || '') || ''

    return {
      label: title,
      title: title,
      value: v.id,
      // Alte IDs zusammengeführter Duplikate bleiben auflösbar.
      legacyIds: Array.isArray(v.legacyIds) ? v.legacyIds : [],
      type: v.type,
      category: v.category,
      trainingType: v.trainingType ?? 'follow',
      duration: durationSec,
      durationFormatted: durationFormatted,
      description: v.description && v.description !== '-' ? v.description : '',
      youtubeId: youtubeId,
      localFilePath: v.localFilePath ?? null,
      // Offline = Library-Video + lokale Datei + verbundener Ordner.
      offline: storeVideoLibrary.isLocalVideoAvailable(v)
    }
  })
})

const offlineVideoCount = computed(
  () => videoOptions.value.filter(video => video.offline).length
)

// Nutzung des Videos: Wissen gibt XP, Workout gibt Mastery.
const videoUsageOptions = [
  {label: 'Workout', value: 'follow'},
  {label: 'Wissen', value: 'knowledge'}
]

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const findLibraryVideoOption = videoId => {
  if (!videoId) return null

  return videoOptions.value.find(v => v.value === videoId) ||
    videoOptions.value.find(v => v.legacyIds.includes(videoId)) ||
    videoOptions.value.find(v => v.youtubeId === videoId) ||
    null
}

/**
 * Anzeige im Feld: Bei Bibliotheksvideos steht dort die lesbare YouTube-ID
 * statt der internen UUID. Der gespeicherte Wert bleibt die UUID, solange
 * das Feld nicht verändert wird.
 */
const getVideoInputValue = block => {
  const libraryVideo = findLibraryVideoOption(block.videoId)

  return libraryVideo?.youtubeId || block.videoId || ''
}

const getVideoHint = block => {
  const libraryVideo = findLibraryVideoOption(block.videoId)

  if (!libraryVideo) {
    return 'Eigene YouTube-URL/ID oder Treffer aus der Bibliothek.'
  }

  return libraryVideo.offline
    ? `Bibliothek: ${libraryVideo.title} · offline verfügbar`
    : `Bibliothek: ${libraryVideo.title} · nur online`
}

// Autocomplete-Menü: pro Block ein eigener Offen-Zustand, damit mehrere
// Video-Blöcke im selben Dialog unabhängig bleiben.
const openVideoMenus = ref({})

// Filter im Bibliotheks-Menü: nur Videos, die auch offline verfügbar sind.
const videoPickerOfflineOnly = ref(false)

const isVideoMenuOpen = block => Boolean(openVideoMenus.value[block.id])

const setVideoMenuOpen = (block, open) => {
  openVideoMenus.value[block.id] = open
}

const openVideoMenu = block => {
  setVideoMenuOpen(block, true)
}

const handleVideoInput = (block, value) => {
  // Jede Eingabe bleibt unverändert im Modell – auch URLs und fremde IDs.
  block.videoId = value ?? ''

  if (looksLikeVideoReference(block.videoId)) {
    setVideoMenuOpen(block, false)
  } else {
    openVideoMenu(block)
  }
}

/**
 * URLs und IDs werden nicht als Suchtext missbraucht: Steht bereits ein
 * Video-Verweis im Feld, zeigt das Menü die ersten Bibliothekstreffer.
 * Titel-Suchen filtern dagegen normal.
 */
const looksLikeVideoReference = value => {
  const text = String(value || '').trim()

  return Boolean(extractYouTubeId(text)) || UUID_PATTERN.test(text)
}

const MAX_VIDEO_SUGGESTIONS = 8

const getVideoSuggestions = value => {
  const text = String(value || '').trim()
  const needle = looksLikeVideoReference(text)
    ? ''
    : text.toLowerCase()

  const base = needle
    ? videoOptions.value.filter(video => {
      const title = (video.title || '').toLowerCase()
      const category = (video.category || '').toLowerCase()
      const type = (video.type || '').toLowerCase()
      const description = (video.description || '').toLowerCase()
      const youtubeId = (video.youtubeId || '').toLowerCase()
      const duration = (video.durationFormatted || '').toLowerCase()
      const id = (video.value || '').toLowerCase()

      return (
        title.includes(needle) ||
        category.includes(needle) ||
        type.includes(needle) ||
        description.includes(needle) ||
        youtubeId.includes(needle) ||
        duration.includes(needle) ||
        id.includes(needle)
      )
    })
    : videoOptions.value

  const matches = videoPickerOfflineOnly.value
    ? base.filter(video => video.offline)
    : base

  // Beim Offline-Filter bewusst alle Treffer zeigen (die Liste scrollt).
  // Sonst bleibt die kurze Vorschlagsliste für die normale Suche.
  if (videoPickerOfflineOnly.value) {
    return matches
  }

  return matches.slice(0, MAX_VIDEO_SUGGESTIONS)
}

const selectLibraryVideo = (block, video) => {
  // UUID behalten: Damit bleibt die Zuordnung zur Library (inkl. lokaler
  // Datei) erhalten. Das Feld zeigt über getVideoInputValue() die YouTube-ID.
  block.videoId = video.value
  setVideoMenuOpen(block, false)
}

const isCurrentLibraryVideo = (block, video) =>
  block.videoId === video.value ||
  block.videoId === video.youtubeId

// GET BLOCK LABEL
const getBlockLabel = type => {
  if (type === 'text') {
    return 'Text'
  }

  if (type === 'youtube' || type === 'video') {
    return 'Video'
  }

  return 'Unbekannter Inhalt'
}

// Fokus nach dem Anlegen: QInput-Instanzen je Block-ID sammeln, damit
// der Cursor direkt im neuen Feld landet (Text markiert = direkt tippen).
const blockInputRefs = new Map()

const setBlockInputRef = (blockId, el) => {
  if (el) {
    blockInputRefs.set(blockId, el)
  } else {
    blockInputRefs.delete(blockId)
  }
}

const focusBlockInput = async blockId => {
  await nextTick()
  await nextTick()

  const input = blockInputRefs.get(blockId)

  if (!input) {
    return
  }

  input.focus?.()
  input.select?.()
}

// ADD TEXT BLOCK
const addTextBlock = async () => {
  const block = {
    id: crypto.randomUUID(),
    type: 'text',
    content: 'Neuer Text'
  }

  localContent.value.push(block)
  await focusBlockInput(block.id)
}

// ADD VIDEO BLOCK
const addVideoBlock = async () => {
  const block = {
    id: crypto.randomUUID(),
    type: 'youtube',
    videoId: '',
    category: DEFAULT_TRAINING_CATEGORY,
    trainingType: 'follow'
  }

  localContent.value.push(block)
  await focusBlockInput(block.id)
}

// REMOVE BLOCK
const removeBlock = id => {
  localContent.value = localContent.value.filter(
    block => block.id !== id
  )
}

// SAVE CONTENT
const save = () => {
  emit(
    'update',
    localContent.value.map(block => {
      const result = { ...block }

      if (result.type === 'youtube' || result.type === 'video') {
        // Eingaben unverändert übernehmen: URL bleibt URL, ID bleibt ID.
        // resolveSkillVideo() löst beides auf.
        result.videoId = String(
          result.videoId || result.youtubeId || ''
        ).trim()
      }

      return result
    })
  )

  emit('close')
}
</script>

<style scoped lang="scss">
.skill-content-settings {
  width: 100%;
  max-width: 600px;
}

// HEADER
.skill-content-settings__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.skill-content-settings__title {
  font-size: 20px;
  font-weight: 700;
}

// CONTENT LIST
.skill-content-settings__list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.skill-content-settings__item {
  display: flex;
  align-items: flex-start;
  gap: 8px;

  padding: 12px;
}

.skill-content-settings__drag {
  margin-top: 8px;

  cursor: grab;
  user-select: none;
}

.skill-content-settings__info {
  flex: 1;
  min-width: 0;
}

.skill-content-settings__video-field {
  width: 100%;
}

.skill-content-settings__video-meta {
  display: flex;
  gap: 8px;
  margin-top: 6px;
}

.skill-content-settings__video-select {
  flex: 1 1 0;
  min-width: 0;
}

.skill-content-settings__video-menu {
  max-width: 90vw;
}

.skill-content-settings__type {
  margin-bottom: 6px;

  font-weight: 600;
}

// EMPTY STATE
.skill-content-settings__empty {
  padding: 20px 0;

  text-align: center;
}

// ADD CONTENT
.skill-content-settings__add-title {
  margin-bottom: 8px;

  font-weight: 600;
}

.skill-content-settings__add-buttons {
  display: flex;
  gap: 8px;
}
</style>
