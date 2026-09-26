<!-- Workout Builder -->

<template>
  <q-page>
    <!-- Builder Section -->
    <wrapper-card>
      <wrapper-header :title="'Workout Builder'"/>

      <!-- TEMPLATES TOOLBAR -->
      <q-card-section class="row items-center q-pb-none">
        <q-input
          v-model="workoutBuilderStore.workoutName"
          label="Workout Name"
          outlined
          dense
          class="col"
        />

        <q-btn
          color="primary"
          label="Save"
          class="q-ml-sm"
          @click="onSaveTemplate"
        />

        <q-btn
          flat
          label="New"
          class="q-ml-sm"
          @click="newWorkout"
        />
      </q-card-section>

      <!-- TEMPLATES LIST -->
      <q-card-section
        v-if="workoutTemplatesStore.templates.length"
        class="q-pt-none"
      >
        <div class="text-caption q-mb-xs">
          Saved Templates
        </div>

        <q-list
          :key="$q.dark.isActive"
          bordered
          separator
        >
          <q-item
            v-for="template in workoutTemplatesStore.templates"
            :key="template.id"
            clickable
            :class="{'active-template': workoutBuilderStore.workoutId === template.id}"
            @click="selectTemplate(template)"
          >
            <q-item-section>
              {{ template.name }}
            </q-item-section>

            <q-item-section side>
              {{ template.playlist.length }} videos
            </q-item-section>

            <q-item-section side>
              <q-btn
                flat
                dense
                round
                style="border: 0 !important;"
                icon="content_copy"
                @click.stop="duplicateTemplate(template)"
              >
                <q-tooltip>
                  Duplicate template
                </q-tooltip>
              </q-btn>
            </q-item-section>

            <q-item-section side>
              <q-btn
                flat
                dense
                round
                style="border: 0 !important;"
                icon="delete"
                @click.stop="deleteTemplate(template.id)"
              >
                <q-tooltip>
                  Delete template
                </q-tooltip>
              </q-btn>
            </q-item-section>
          </q-item>
        </q-list>
      </q-card-section>

      <!-- SORT OPTIONS -->
      <q-card-section class="q-pb-none">
        <div class="filters">
          <q-select
            class="filter"
            dense
            outlined
            v-model="typeSelection"
            :options="typeOptions"
            option-label="label"
            option-value="value"
            emit-value
            map-options
            label="Type"
            behavior="menu"
          />

          <q-select
            class="filter"
            dense
            outlined
            v-model="selection"
            :options="categoryOptions"
            label="Category"
            behavior="menu"
          />

          <q-select
            class="filter"
            dense
            outlined
            v-model="sortSelection"
            :options="sortOptions"
            label="Sort by"
            behavior="menu"
          />
        </div>
      </q-card-section>

      <!-- wrapper -->
      <div class="q-pa-sm row q-gutter-sm">
        <!-- VIDEO PLAYLIST -->
        <div class="col">
          <!-- header -->
          <div class="row items-center">
            <span>Playlist:</span>

            <q-space/>

            <!-- Button: Enable drag -->
            <!-- style="border: none !important; outline: none;" -->
            <q-btn
              flat
              round
              class="q-mr-sm toolbar-btn"
              :icon="enableDrag ? 'mdi-sort-variant-lock-open' : 'mdi-sort-variant-lock'"
              @click="enableDrag = !enableDrag"
            >
              <q-tooltip :delay="300">Lock/Unlock Playlist</q-tooltip>
            </q-btn>
          </div>

          <VueDraggable
            v-model="videoPlaylist"
            group="draggable"
            class="video-list scroll-y q-pr-sm q-mt-xs"
            style="min-height: 30vh; max-height: 40vh"
            :disabled="!enableDrag"
            @start="drag = true"
            @end="drag = false"
            @add="onLibraryVideoAdded"
          >
            <q-card
              v-for="element in videoPlaylist"
              :key="element.id"
              flat
              bordered
              :class="{ 'bg-primary': element.id === activePlaylistItemId }"
              @click.stop="onRowClickEvent(element)"
            >
              <!-- VIDEO HEADER -->
              <div class="row items-center q-px-sm q-pt-xs">
                <q-icon
                  name="mdi-drag-horizontal-variant"
                  size="xs"
                  class="video-drag q-pt-xs"
                />

                <div class="q-ml-sm video-text">
                  <div class="video-title">
                    {{ element.name }}
                  </div>

                  <div class="video-category">
                    {{ element.category }}
                    <span v-if="element.description">
                      · {{ element.description }}
                    </span>
                  </div>
                </div>
              </div>

              <!-- TOOLBAR -->
              <div class="row items-center justify-end">
                <div class="repetition-control" @click.stop>
                  <q-btn
                    v-if="enableDrag"
                    flat
                    dense
                    icon="add"
                    class="list-toolbar-btn"
                    @click.stop="workoutBuilderStore.updateVideo(element.id,
                        { repetitions: (element.repetitions ?? 1) + 1 })"
                  />
                  <div
                    v-else
                    style="width: 26px"
                    class="add-placeholder"
                  />

                  <q-input
                    :model-value="`${completedRepetitions[element.id] ?? 0} / ${element.repetitions ?? 1}`"
                    type="text"
                    inputmode="numeric"
                    maxlength="5"
                    tabindex="-1"
                    borderless
                    dense
                    readonly
                    class="reps-display"
                    :class="{ 'q-ml-xs': !enableDrag }"
                    @click.stop
                  />

                  <span class="reps-separator">
                    /
                  </span>

                  <q-input
                    v-model="element.repetitions"
                    type="text"
                    inputmode="numeric"
                    maxlength="5"
                    dense
                    :readonly="!enableDrag"
                    class="reps-input"
                    :style="{ width: repetitionWidth(element.repetitions) }"
                    :class="{'reps-input-selected': element.youtubeId === activeVideoId && enableDrag}"
                    @click.stop
                    @update:model-value="value => workoutBuilderStore.updateVideo(element.id,
                        { repetitions: normalizeRepetitions(value) })"
                  />

                  <q-btn
                    v-if="enableDrag"
                    flat
                    dense
                    icon="remove"
                    class="list-toolbar-btn"
                    @click.stop="workoutBuilderStore.updateVideo(element.id,
                        { repetitions: Math.max(1, (element.repetitions ?? 1) - 1) })"
                  />
                </div>

                <q-space/>

                <q-btn
                  v-if="enableDrag"
                  flat
                  dense
                  size="sm"
                  icon="delete"
                  class="list-toolbar-btn"
                  style="border-radius: 4px 0 0 0 !important;"
                  @click.stop="deleteEntry(element)"
                >
                  <q-tooltip :delay="500">
                    {{ $t('global.label.delete.all') }}
                  </q-tooltip>
                </q-btn>
              </div>

              <q-tooltip :delay="500">
                {{ element.originalTitle || element.name }}
              </q-tooltip>
            </q-card>
          </VueDraggable>
        </div>

        <!-- VIDEO LIBRARY -->
        <div class="col">
          <div class="row items-center">
            <span>Library:</span>

            <q-space/>

            <q-btn
              flat
              round
              class="q-mr-sm toolbar-btn"
              icon="settings"
              @click="showVideoLibraryDialog = true"
            />
          </div>

          <VueDraggable
            v-model="videoLibrary"
            :group="{ name: 'draggable', pull: 'clone', put: false }"
            :clone="cloneVideo"
            class="video-list scroll-y q-pr-sm q-mt-xs"
            style="min-height: 30vh; max-height: 40vh"
            :disabled="!enableDrag"
            @start="drag = true"
            @end="drag = false"
          >
            <q-card
              v-for="element in videoLibrary"
              :key="element.id"
              flat
              bordered
              @click.stop="onRowClickEvent(element)"
              :class="{ 'bg-primary': element.youtubeId === activeVideoId }"
            >

              <!-- VIDEO HEADER -->
              <div class="row items-center q-px-sm q-py-xs">
                <q-icon
                  name="mdi-drag-horizontal-variant"
                  size="xs"
                  class="video-drag"
                />

                <div class="q-ml-sm library-video-text">
                  <div class="library-video-title">
                    {{ element.name }}
                  </div>

                  <div class="library-video-category">
                    {{ element.category }}
                    <span v-if="element.description">
                      · {{ element.description }}
                    </span>
                  </div>
                </div>
              </div>

              <q-tooltip :delay="500">
                {{ element.originalTitle || element.name }}
              </q-tooltip>
            </q-card>
          </VueDraggable>
        </div>
      </div>
    </wrapper-card>

    <!-- VIDEO PLAYER -->
    <wrapper-card>
      <div
        ref="youtubeContainer"
        class="youtube-container"
      >
        <div id="youtube-player"></div>

        <div class="repetition-overlay">
          <span>{{ currentRepetition }} / {{ activeVideoRepetitions }}</span>

          <q-btn
            flat
            round
            dense
            icon="fullscreen"
            size="lg"
            class="fullscreen-btn"
            @click="toggleFullscreen"
          >
            <q-tooltip>Fullscreen</q-tooltip>
          </q-btn>
        </div>
      </div>
    </wrapper-card>

    <!-- SPEED SLIDER -->
    <div class="q-pa-md">
      <div class="text-caption">
        Speed: {{ playbackRate }}x
      </div>

      <q-slider
        v-model="playbackRate"
        :min="0.25"
        :max="2"
        :step="0.25"
        label
        :label-value="`${playbackRate}x`"
        @update:model-value="setPlaybackRate"
      />
    </div>

    <!-- ------- -->
    <!-- DIALOGS -->
    <!-- ------- -->

    <!-- UNSAVED CHANGES DIALOG -->
    <q-dialog v-model="showUnsavedChangesDialog">
      <q-card style="width: 450px; max-width: 90vw;">
        <q-card-section>
          <div class="text-h6">
            Unsaved Changes
          </div>
        </q-card-section>

        <q-card-section>
          You have unsaved changes in this workout.
          What would you like to do?
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            flat
            label="Cancel"
            @click="cancelSelectTemplate"
          />

          <q-btn
            flat
            label="Discard"
            @click="discardAndSelectTemplate"
          />

          <q-btn
            color="primary"
            label="Save Changes"
            @click="saveAndSelectTemplate"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- VIDEO LIBRARY DIALOG -->
    <VideoLibraryDialog v-model="showVideoLibraryDialog"/>
  </q-page>
</template>

<script setup>
// region IMPORTS
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import {VueDraggable} from 'vue-draggable-plus'

import {useStoreVideoLibrary} from '@/stores/workout/storeVideoLibrary'
import {useStoreWorkoutBuilder} from '@/stores/workout/storeWorkoutBuilder'
import {useStoreWorkoutTemplates} from '@/stores/workout/storeWorkoutTemplates'
import {useStoreWorkoutStatistics} from '@/stores/workout/storeWorkoutStatistics'

import VideoLibraryDialog from '@/components/video-library/VideoLibraryDialog.vue'

// region VARIABLES

// framework
// const hgcBuilderStore = storeWorkoutBuilder

// model
// data
const storeVideoLibrary = useStoreVideoLibrary()
const workoutBuilderStore = useStoreWorkoutBuilder()
const workoutTemplatesStore = useStoreWorkoutTemplates()
const storeWorkoutStatistics = useStoreWorkoutStatistics()

// Indikatoren
const enableDrag = ref(false)
const drag = ref(false)
const showVideoLibraryDialog = ref(false)
const showUnsavedChangesDialog = ref(false)
const pendingTemplate = ref(null)
const lastScrollPosition = ref(0)
const youtubeContainer = ref(null)

// Settings
const playbackRate = ref(1)
const currentRepetition = ref(1)
const completedRepetitions = ref({})
const trackedRepetition = ref(null)

const typeOptions = [
  {label: 'ALL', value: 'ALL'},
  {label: 'Bits', value: 'bit'},
  {label: 'Shorts', value: 'short'},
  {label: 'Videos', value: 'video'}
]
const categoryOptions = [
  'ALL',
  'Mixed',
  'Calisthenics',
  'Yoga',
  'Qi Gong',
  'Dance',
  'Breathwork',
  'Meditation',
  'Music'
]

const sortOptions = [
  'Recently added',
  'Name A–Z',
  'Last used'
]

const typeSelection = computed({
  get: () => storeVideoLibrary.selectedType,
  set: value => storeVideoLibrary.setSelectedType(value)
})

const selection = computed({
  get: () => storeVideoLibrary.selectedCategory,
  set: value => storeVideoLibrary.setSelectedCategory(value)
})

const sortSelection = computed({
  get: () => storeVideoLibrary.selectedSort,
  set: value => storeVideoLibrary.setSelectedSort(value)
})

// UI
let youtubePlayer = null
let videoTrackingInterval = null

const videoPlaylist = computed({
  get: () => workoutBuilderStore.playlist,
  set: (value) => workoutBuilderStore.setPlaylist(value)
})

const activePlaylistItemId = ref(null)
const activeVideoId = ref(null)

const activeVideoRepetitions = computed(() => {
  const video = videoPlaylist.value.find(
    video => video.id === activePlaylistItemId.value
  )

  return video?.repetitions ?? 1
})

const videoLibrary = computed(() => {
  let videos = [...storeVideoLibrary.videos]

  // Type filter
  if (typeSelection.value !== 'ALL') {
    videos = videos.filter(
      video => video.type === typeSelection.value
    )
  }

  // Category filter
  if (selection.value !== 'ALL') {
    videos = videos.filter(
      video => video.category === selection.value
    )
  }

  // Sorting
  if (sortSelection.value === 'Recently added') {
    videos.sort(
      (a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)
    )
  }

  if (sortSelection.value === 'Name A–Z') {
    videos.sort((a, b) =>
      a.name.localeCompare(b.name)
    )
  }

  if (sortSelection.value === 'Last used') {
    videos.sort(
      (a, b) => (b.lastUsedAt ?? 0) - (a.lastUsedAt ?? 0)
    )
  }

  return videos
})

// endregion

// region LIFECYCLE HOOKS

/**
 * Initial setup loading phase
 */
onMounted(async () => {
  window.addEventListener('scroll', rememberScrollPosition)
  document.addEventListener('fullscreenchange', handleFullscreenChange)

  // INITIALIZE SEED TEMPLATES
  workoutTemplatesStore.initializeSeedTemplates()
  if (
    !workoutBuilderStore.workoutId &&
    workoutTemplatesStore.templates.length > 0
  ) {
    editTemplate(workoutTemplatesStore.templates[0])
  }

  // Default playlist if store is empty
  if (workoutBuilderStore.playlist.length === 0) {
    const firstVideo = storeVideoLibrary.videos[0]

    if (firstVideo) {
      workoutBuilderStore.addVideo({
        ...firstVideo,
        playbackRate: 1,
        repetitions: 1
      })
    }
  }

  // Set initial active video
  const firstVideo = videoPlaylist.value[0]

  activePlaylistItemId.value = firstVideo?.id ?? null
  activeVideoId.value = firstVideo?.youtubeId ?? null
  playbackRate.value = firstVideo?.playbackRate ?? 1

  // Initialize YouTube only after activeVideoId exists
  if (activeVideoId.value) {
    await initializeYouTubePlayer()
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', rememberScrollPosition)
  document.removeEventListener('fullscreenchange', handleFullscreenChange)

  stopVideoTracking()

  youtubePlayer?.destroy()
  youtubePlayer = null
})

// endregion

// region FUNCTIONS
async function toggleFullscreen() {
  if (!youtubeContainer.value) {
    return
  }

  if (document.fullscreenElement) {
    await document.exitFullscreen()

    try {
      await screen.orientation.unlock()
    } catch {
      // Orientation Lock wird nicht unterstützt
    }
  } else {
    await youtubeContainer.value.requestFullscreen()

    try {
      await screen.orientation.lock('landscape')
    } catch {
      // Orientation Lock wird nicht unterstützt
    }
  }
}

function handleFullscreenChange() {
  if (document.fullscreenElement) {
    return
  }

  requestAnimationFrame(() => {
    window.scrollTo({
      top: lastScrollPosition.value,
      behavior: 'instant'
    })
  })
}

function rememberScrollPosition() {
  if (!document.fullscreenElement) {
    lastScrollPosition.value = window.scrollY
  }
}

function saveAndSelectTemplate() {
  onSaveTemplate()

  const template = pendingTemplate.value

  pendingTemplate.value = null
  showUnsavedChangesDialog.value = false

  if (template) {
    editTemplate(template)
  }
}

function discardAndSelectTemplate() {
  const template = pendingTemplate.value

  pendingTemplate.value = null
  showUnsavedChangesDialog.value = false

  if (template) {
    editTemplate(template)
  }
}

function cancelSelectTemplate() {
  pendingTemplate.value = null
  showUnsavedChangesDialog.value = false
}

function selectTemplate(template) {
  if (workoutBuilderStore.hasUnsavedChanges) {
    pendingTemplate.value = template
    showUnsavedChangesDialog.value = true
    return
  }

  editTemplate(template)
}

function editTemplate(template) {
  stopVideoTracking()
  trackedRepetition.value = null

  workoutBuilderStore.setWorkoutId(template.id)
  workoutBuilderStore.setWorkoutName(template.name)

  workoutBuilderStore.setPlaylist(
    template.playlist.map(video => ({
      ...video,
      id: crypto.randomUUID()
    }))
  )

  completedRepetitions.value = {}

  workoutBuilderStore.createSnapshot()

  const firstVideo = workoutBuilderStore.playlist[0]

  activePlaylistItemId.value = firstVideo?.id ?? null
  activeVideoId.value = firstVideo?.youtubeId ?? null

  currentRepetition.value = 1

  if (activeVideoId.value && youtubePlayer) {
    const video = workoutBuilderStore.playlist[0]

    playbackRate.value = video.playbackRate ?? 1

    youtubePlayer.cueVideoById(activeVideoId.value)
    youtubePlayer.setPlaybackRate(playbackRate.value)
  }
}

function duplicateTemplate(template) {
  workoutTemplatesStore.duplicateTemplate(template)

  const newTemplate =
    workoutTemplatesStore.templates.at(-1)

  editTemplate(newTemplate)
}

function newWorkout() {
  workoutBuilderStore.newWorkout()

  activePlaylistItemId.value = null
  activeVideoId.value = null
  currentRepetition.value = 1
  completedRepetitions.value = {}
  trackedRepetition.value = null
  playbackRate.value = 1

  youtubePlayer?.stopVideo()
  stopVideoTracking()
}

function deleteTemplate(id) {
  workoutTemplatesStore.deleteTemplate(id)
}

function onSaveTemplate() {
  if (!workoutBuilderStore.workoutName?.trim()) {
    return
  }

  const templateData = {
    name: workoutBuilderStore.workoutName.trim(),
    description: '',
    playlist: videoPlaylist.value.map(video => ({
      id: video.id,
      name: video.name,
      type: video.type,
      category: video.category,
      youtubeId: video.youtubeId,
      playbackRate: video.playbackRate ?? 1,
      repetitions: video.repetitions ?? 1
    }))
  }

  // Existing template → update
  if (workoutBuilderStore.workoutId) {
    workoutTemplatesStore.updateTemplate({
      id: workoutBuilderStore.workoutId,
      ...templateData
    })

    workoutBuilderStore.createSnapshot()

    console.log('Template updated:', workoutBuilderStore.workoutId)
    return
  }

  // New template → create
  workoutTemplatesStore.addTemplate(templateData)

  const newTemplate =
    workoutTemplatesStore.templates.at(-1)

  workoutBuilderStore.setWorkoutId(newTemplate.id)
  workoutBuilderStore.createSnapshot()

  console.log('Template created:', newTemplate.id)
}

function normalizeRepetitions(value) {
  const number = parseInt(String(value).replace(/\D/g, '').slice(0, 5), 10)

  if (isNaN(number) || number < 1) {
    return 1
  }

  return Math.min(number, 99999)
}

function setPlaybackRate(rate) {
  const activePlaylistVideo = videoPlaylist.value.find(
    video => video.id === activePlaylistItemId.value
  )

  if (activePlaylistVideo) {
    workoutBuilderStore.updateVideo(
      activePlaylistVideo.id,
      {playbackRate: rate}
    )
  }

  youtubePlayer?.setPlaybackRate(rate)
}

function loadYouTubeAPI() {
  return new Promise((resolve) => {
    if (window.YT?.Player) {
      resolve()
      return
    }

    const existingScript = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]'
    )

    if (existingScript) {
      window.onYouTubeIframeAPIReady = resolve
      return
    }

    const script = document.createElement('script')
    script.src = 'https://www.youtube.com/iframe_api'

    window.onYouTubeIframeAPIReady = resolve

    document.head.appendChild(script)
  })
}

async function initializeYouTubePlayer() {
  await loadYouTubeAPI()

  youtubePlayer = new window.YT.Player('youtube-player', {
    videoId: activeVideoId.value,
    playerVars: {
      controls: 1,
      fs: 0,
      rel: 0,
      iv_load_policy: 3,
      disablekb: 0
    },
    events: {
      onStateChange: onYouTubePlayerStateChange
    }
  })
}

function onYouTubePlayerStateChange(event) {
  if (event.data === window.YT.PlayerState.PLAYING) {
    trackVideoProgress()
    startVideoTracking()
  }

  if (event.data === window.YT.PlayerState.PAUSED) {
    stopVideoTracking()
  }

  if (event.data === window.YT.PlayerState.ENDED) {
    stopVideoTracking()
    playNextVideo()
  }
}

/**
 * Tracks the active video once 80% of the video has been watched.
 */
function trackVideoProgress() {
  // Gibt es überhaupt einen Player und ein aktives Playlist-Video?
  if (!youtubePlayer || !activePlaylistItemId.value) {
    return
  }

  //
  if (trackedRepetition.value === currentRepetition.value) {
    return
  }

  // Wie lang ist das Video?
  const duration = youtubePlayer.getDuration() // Video Länge

  // Wo sind wir gerade?
  const currentTime = youtubePlayer.getCurrentTime()

  // Ist mindestens 80 % erreicht?
  const progress = currentTime / duration

  console.log(progress, currentTime, duration)

  if (progress >= 0.75) {

    console.log("progress >= 0.75")

    // Finde das aktuell aktive Video in der Playlist
    const video = videoPlaylist.value.find(
      video => video.id === activePlaylistItemId.value
    )

    if (!video) {
      return
    }
    console.log("video track to store !")


    // Tracke dieses Video
    storeWorkoutStatistics.trackVideo(video)
    trackedRepetition.value = currentRepetition.value

    // 7. Stoppe danach das Tracking
    stopVideoTracking()
  }
}

/**
 * Starts tracking the current video's playback progress.
 */
function startVideoTracking() {
  stopVideoTracking()

  console.log('START TRACKING')

  videoTrackingInterval = setInterval(() => {
    trackVideoProgress()
  }, 1000)
}

/**
 * Stops tracking the current video's playback progress.
 */
function stopVideoTracking() {
  console.log('STOP TRACKING')
  if (videoTrackingInterval) {
    clearInterval(videoTrackingInterval)
    videoTrackingInterval = null
  }
}

function cloneVideo(element) {
  return {
    ...element,
    id: crypto.randomUUID(),
    libraryId: element.id
  }
}

function onLibraryVideoAdded(event) {
  const video = videoPlaylist.value[event.newIndex]

  if (video?.libraryId) {
    storeVideoLibrary.markVideoAsUsed(video.libraryId)

    delete video.libraryId
  }
}

/**
 * Delete entry from videoPlaylist
 */
function deleteEntry(element) {
  workoutBuilderStore.removeVideo(element.id)
}

/**
 *  when clicking on a video in the videoPlaylist table, start the video in the player
 **/
function onRowClickEvent(row) {
  stopVideoTracking()
  trackedRepetition.value = null

  activePlaylistItemId.value = row.id
  activeVideoId.value = row.youtubeId
  playbackRate.value = row.playbackRate ?? 1
  currentRepetition.value = 1

  youtubePlayer.loadVideoById(row.youtubeId)
  youtubePlayer.setPlaybackRate(playbackRate.value)
}

function playNextVideo() {
  const currentIndex = videoPlaylist.value.findIndex(
    video => video.id === activePlaylistItemId.value
  )

  if (currentIndex === -1) {
    console.error('Current video not found in playlist')
    return
  }

  const currentVideo = videoPlaylist.value[currentIndex]
  const repetitions = currentVideo.repetitions ?? 1

  // Aktuelle Wiederholung wurde abgeschlossen
  completedRepetitions.value[currentVideo.id] = currentRepetition.value

  // Noch Wiederholungen übrig
  if (currentRepetition.value < repetitions) {
    currentRepetition.value++
    trackedRepetition.value = null

    youtubePlayer.seekTo(0)
    youtubePlayer.playVideo()

    return
  }

  // Wiederholungen abgeschlossen
  currentRepetition.value = 1

  const nextVideo = videoPlaylist.value[currentIndex + 1]

  if (nextVideo) {
    activePlaylistItemId.value = nextVideo.id
    activeVideoId.value = nextVideo.youtubeId
    playbackRate.value = nextVideo.playbackRate ?? 1

    youtubePlayer.loadVideoById(nextVideo.youtubeId)
    youtubePlayer.setPlaybackRate(playbackRate.value)
  } else {
    youtubePlayer.pauseVideo()
    console.log('end of playlist')
  }
}

// region FUNCTIONS

// region HELPER FUNCTIONS
function repetitionWidth(value) {
  return `calc(${String(value ?? 1).length + 1}ch - 1px)`
}

// endregion HELPER FUNCTIONS
</script>

<style lang="scss">
.toolbar-btn {
  border: 0 !important;
  box-shadow: none !important;
}

// SORT OPTIONS / FILTERS
.filters {
  display: flex;
  flex-wrap: nowrap;
  gap: 8px;
  min-width: 0;
  width: 100%;
  overflow-x: auto;
}

.filter {
  flex: 0 0 auto;
}

@media (min-width: 768px) {
  .filters {
    justify-content: flex-end;
  }
}

@media (max-width: 767px) {
  .filters {
    justify-content: flex-start;
    scrollbar-width: none;
  }

  .filters::-webkit-scrollbar {
    display: none;
  }
}

.active-template {
  border-left: 3px solid var(--q-primary);
}

.repetition-control {
  display: flex;
  align-items: center;
  height: 32px;
  border-radius: 4px;
  overflow: hidden;
}

.list-toolbar-btn {
  width: 30px;
  height: 30px;
  min-height: 30px;
  padding: 0;
  border: 0 !important;
  border-radius: 0 !important;
  box-shadow: none !important;
}

.add-placeholder {
  visibility: hidden;
}

@media (max-width: 767px) {
  .add-placeholder {
    display: none;
  }
}

.reps-display {
  width: 14px;
  padding-left: 3px;
  padding-right: 3px;

  //border-radius: 10px;
  //background: rgba(0, 0, 0, 0.2);
  //margin-left: 5px;
  //margin-right: 2px;
  text-align: center;
}

.reps-separator {
  margin-top: 1px;
  padding: 0 2px;
  font-size: 14px;
  //font-weight: 400;
}

.reps-input {
  width: 32px;
  margin-left: 1px;
  padding-left: 3px;
  //margin-right: 2px;
  text-align: center;
  //border: none !important;
  //outline: none !important;
}

.reps-input-selected {
  border-radius: 10px;
  background: rgba(0, 0, 0, 0.2);
}

// SCROLLBAR
.video-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-bottom: 2px;
  padding-top: 2px;
}

// SCROLLBAR – MOBILE AUSBLENDEN
@media (max-width: 767px) {
  .video-list {
    scrollbar-width: none;
  }

  .video-list::-webkit-scrollbar {
    display: none;
  }
}

// SCROLLBAR – DESKTOP
@media (min-width: 768px) {
  .video-list {
    scrollbar-width: auto;
  }

  .video-list::-webkit-scrollbar {
    width: 10px;
  }

  .video-list::-webkit-scrollbar-track {
    background: transparent;
    border-radius: 10px;
  }

  .video-list::-webkit-scrollbar-thumb {
    background: rgba(128, 128, 128, 0.6);
    border-radius: 10px;
    border: 2px solid transparent;
    background-clip: padding-box;
  }

  .video-list::-webkit-scrollbar-thumb:hover {
    background: rgba(128, 128, 128, 0.9);
  }
}

// YOUTUBE CONTAINER
.youtube-container {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  background: black;
}

.youtube-container #youtube-player {
  width: 100%;
  height: 100%;
}

.repetition-overlay {
  position: absolute;
  right: 20px;
  bottom: 55px;

  z-index: 20;

  display: flex;
  align-items: center;
  gap: 8px;

  color: white;
  font-size: 32px;
  font-weight: bold;

  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.9),
  0 0 10px rgba(0, 0, 0, 0.8);

  pointer-events: none;
}

.youtube-container:fullscreen .repetition-overlay {
  font-size: 48px;
  right: 40px;
  bottom: 40px;
}

.fullscreen-btn {
  color: white;
  background: rgba(0, 0, 0, 0.45);

  pointer-events: auto;
}

.youtube-container:fullscreen {
  width: 100vw;
  height: 100vh;
  aspect-ratio: auto;

  display: flex;
  align-items: center;
  justify-content: center;
}

.youtube-container:fullscreen #youtube-player {
  width: 100%;
  height: 100%;
}

// video playlist
.video-text {
  min-width: 0;
  flex: 1;
}

.video-title {
  overflow: hidden;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

@media (max-width: 767px) {
  .video-drag {
    display: none;
  }

  .video-header {
    padding-left: 0 !important;
    padding-right: 0 !important;
  }

  .video-text {
    margin-left: 0 !important;
  }
}

.video-category {
  font-size: 10px;
  opacity: 0.7;
}

// library video list
.library-video-text {
  min-width: 0;
  flex: 1;
}

.library-video-title {
  overflow: hidden;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;
}

@media (max-width: 767px) {
  .library-video-header {
    padding-left: 0 !important;
    padding-right: 0 !important;
  }

  .library-video-text {
    margin-left: 0 !important;
  }
}

.library-video-category {
  font-size: 10px;
  opacity: 0.7;
}
</style>
