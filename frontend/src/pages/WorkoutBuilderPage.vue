<!-- Workout Builder -->

<template>
  <q-page>
    <!-- Builder Section -->
    <wrapper-card>
      <wrapper-header
        :title="'Workout Builder'"
      >
        <template #info>
          <WorkoutBuilderPageInfo/>
        </template>
      </wrapper-header>

      <!-- WORKOUTS TOOLBAR -->
      <q-card-section class="row items-center q-pb-none">
        <q-input
          v-model="storeWorkoutBuilder.workoutName"
          label="Workout Name"
          outlined
          dense
          class="col"
        />

        <q-btn
          color="primary"
          label="Save"
          class="q-ml-sm"
          @click="onSaveWorkout"
        />

        <q-btn
          flat
          label="New"
          class="q-ml-sm"
          @click="newWorkout"
        />
      </q-card-section>

      <!-- WORKOUTS LIST -->
      <q-card-section
        v-if="storeWorkouts.workouts.length"
        class="q-pt-none"
      >
        <div class="text-caption q-mb-xs">
          Saved Workouts
        </div>

        <q-list
          :key="$q.dark.isActive"
          bordered
          separator
        >
          <q-item
            v-for="workout in storeWorkouts.workouts"
            :key="workout.id"
            clickable
            :class="{'active-workout': storeWorkoutBuilder.workoutId === workout.id}"
            @click="selectWorkout(workout)"
          >
            <q-item-section>
              {{ workout.name }}
            </q-item-section>

            <q-item-section side>
              {{ workout.playlist.length }} videos
            </q-item-section>

            <q-item-section side>
              <q-btn
                flat
                dense
                round
                style="border: 0 !important;"
                icon="content_copy"
                @click.stop="duplicateWorkout(workout)"
              >
                <q-tooltip>
                  Duplicate workout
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
                @pointerdown.stop
                @click.stop="deleteWorkout(workout.id)"
              >
                <q-tooltip>
                  Delete workout
                </q-tooltip>
              </q-btn>
            </q-item-section>
          </q-item>
        </q-list>
      </q-card-section>

      <!-- FILTERS -->
      <q-card-section class="q-pb-none">
        <VideoLibraryFilterToolbar
          searchable
          v-model:search="librarySearch"
        />
      </q-card-section>

      <!-- LISTS WRAPPER -->
      <div class="q-pa-sm row q-gutter-sm">
        <!-- VIDEO PLAYLIST -->
        <div class="col">
          <!-- PLAYLIST TOOLBAR -->
          <div class="row items-center">
            <span>Playlist:</span>

            <q-space/>

            <!-- Button: track workout -->
            <q-btn
              flat
              round
              class="toolbar-btn"
              icon="fitness_center"
              @click="trackWorkout"
            >
              <q-tooltip :delay="300">Track workout</q-tooltip>
            </q-btn>

            <!-- Button: Enable drag -->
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
            @add="onLibraryVideoAdded"
          >
            <q-card
              v-for="element in videoPlaylist"
              :key="element.id"
              flat
              bordered
              :class="{ 'bg-primary': element.id === activePlaylistItemId }"
              @click.stop="onWorkoutVideoClick(element)"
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

                    <q-icon
                      v-if="storeVideoLibrary.isLocalVideoAvailable(element)"
                      :class="element.id === activePlaylistItemId ? 'offline-icon-active' : 'text-primary'"
                      name="o_offline_pin"
                      size="12px"
                    >
                      <q-tooltip>Offline verfügbar</q-tooltip>
                    </q-icon>
                  </div>

                  <div class="video-category">
                    {{ element.category }}

                    <span v-if="element.duration">
                      · {{ formatDuration(element.duration) }}
                    </span>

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
                    style="border-radius: 4px 0 0 3px !important;"
                    @pointerdown.stop
                    @click.stop="storeWorkoutBuilder.updateVideo(element.id,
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
                    :model-value="element.repetitions"
                    type="text"
                    inputmode="numeric"
                    maxlength="5"
                    dense
                    :readonly="!enableDrag"
                    class="reps-input"
                    :style="{ width: repetitionWidth(element.repetitions) }"
                    :class="{'reps-input-selected': element.id === activePlaylistItemId && enableDrag}"
                    @click.stop
                    @update:model-value="value => storeWorkoutBuilder.updateVideo(element.id,
                        { repetitions: normalizeRepetitions(value) })"
                  />

                  <q-btn
                    v-if="enableDrag"
                    flat
                    dense
                    icon="remove"
                    class="list-toolbar-btn"
                    style="border-radius: 0 4px 0 0 !important;"
                    @pointerdown.stop
                    @click.stop="storeWorkoutBuilder.updateVideo(element.id,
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
                  style="border-radius: 4px 4px 0 0 !important;"
                  @pointerdown.stop
                  @click.stop="deleteEntry(element)"
                >
                  <q-tooltip :delay="500">
                    {{ $t('global.label.deleteall') }}
                  </q-tooltip>
                </q-btn>

                <!-- BUTTON: TRACK VIDEO -->
                <q-btn
                  flat
                  dense
                  round
                  size="sm"
                  icon="more_vert"
                  class="list-toolbar-btn"
                  style="border-radius: 4px 0 3px 0 !important;"
                  @pointerdown.stop
                  @click.stop
                >
                  <q-menu>
                    <q-list dense style="min-width: 160px">
                      <q-item
                        clickable
                        v-close-popup
                        @click.stop="trackVideo(element, element.repetitions ?? 1)"
                      >
                        <q-item-section avatar>
                          <q-icon name="fitness_center"/>
                        </q-item-section>

                        <q-item-section>
                          Track video
                        </q-item-section>
                      </q-item>

                      <q-item
                        v-if="!enableDrag"
                        clickable
                        v-close-popup
                        @click.stop="deleteEntry(element)"
                      >
                        <q-item-section avatar>
                          <q-icon name="delete"/>
                        </q-item-section>

                        <q-item-section>
                          Delete video
                        </q-item-section>
                      </q-item>
                    </q-list>
                  </q-menu>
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
          >
            <q-card
              v-for="element in videoLibrary"
              :key="element.id"
              flat
              bordered
              @click.stop="onLibraryVideoClick(element)"
              :class="{ 'bg-primary': activeVideoSource === 'library' && element.id === activeVideo?.id }"
            >

              <!-- VIDEO HEADER -->
              <div class="row items-center q-pl-sm">
                <q-icon
                  name="mdi-drag-horizontal-variant"
                  size="xs"
                  class="video-drag"
                />

                <div class="q-ml-sm q-py-xs library-video-text col">
                  <div class="library-video-title">
                    {{ element.name }}

                    <q-icon
                      v-if="storeVideoLibrary.isLocalVideoAvailable(element)"
                      :class="['text-primary', {
                        'offline-icon-active': activeVideoSource === 'library'
                        && element.id === activeVideo?.id}]"
                      name="o_offline_pin"
                      size="12px"
                    >
                      <q-tooltip>Offline verfügbar</q-tooltip>
                    </q-icon>
                  </div>

                  <div class="library-video-category">
                    {{ element.category }}

                    <span v-if="element.duration">
                      · {{ formatDuration(element.duration) }}
                    </span>

                    <span v-if="element.description">
                      · {{ element.description }}
                    </span>
                  </div>

                  <VideoTagChips
                    :tags="element.tags"
                    class="q-mt-xs"
                  />
                </div>

                <!-- BUTTON: TRACK VIDEO -->
                <div class="column self-stretch justify-end items-end">
                  <q-btn
                    flat
                    dense
                    round
                    size="sm"
                    icon="more_vert"
                    class="list-toolbar-btn"
                    style="border-radius: 4px 0 3px 0 !important;"
                    @pointerdown.stop
                    @click.stop
                  >
                    <q-menu>
                      <q-list dense style="min-width: 160px">
                        <q-item
                          clickable
                          v-close-popup
                          @click.stop="trackVideo(element, element.repetitions ?? 1)"
                        >
                          <q-item-section avatar>
                            <q-icon name="fitness_center"/>
                          </q-item-section>

                          <q-item-section>
                            Track video
                          </q-item-section>
                        </q-item>
                      </q-list>
                    </q-menu>
                  </q-btn>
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
      <VideoPlayer
        ref="videoPlayer"
        :video="activeVideo"
        :playback-rate="playbackRate"
        :autoplay="false"
        @ended="playNextVideo"
        @previous="playPreviousVideo"
        @next="playNextVideo"
      >
        <template #overlay>
          <span
            v-if="
              activeVideoSource === 'workout' &&
              activeVideoRepetitions > 1
            "
          >
            {{ currentRepetition }} / {{ activeVideoRepetitions }}
          </span>
        </template>
      </VideoPlayer>
    </wrapper-card>

    <!-- SPEED SLIDER -->
    <div class="row q-pa-md flex-center">
      <div class="full-width" style="max-width: 800px">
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
            @click="cancelSelectWorkout"
          />

          <q-btn
            flat
            label="Discard"
            @click="discardAndSelectWorkout"
          />

          <q-btn
            color="primary"
            label="Save Changes"
            @click="saveAndSelectWorkout"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- SAVE WORKOUT DIALOG -->
    <q-dialog v-model="showSaveWorkoutDialog">
      <q-card style="width: 450px; max-width: 90vw;">
        <q-card-section>
          <div class="text-h6">
            Save Workout
          </div>
        </q-card-section>

        <q-card-section>
          This workout is based on an existing workout.
          How would you like to save it?
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            flat
            label="Cancel"
            @click="cancelSaveWorkout"
          />

          <q-btn
            flat
            label="Save as New"
            @click="saveWorkoutAsNew"
          />

          <q-btn
            color="primary"
            label="Save"
            @click="overwriteWorkout"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- DELETE WORKOUT DIALOG -->
    <q-dialog v-model="showDeleteWorkoutDialog">
      <q-card style="width: 450px; max-width: 90vw;">
        <q-card-section>
          <div class="text-h6">Workout löschen?</div>
        </q-card-section>

        <q-card-section>
          Dieses Workout ist aktuell geöffnet.
          Beim Löschen werden auch deine aktuellen Änderungen verworfen.
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            flat
            label="Abbrechen"
            @click="cancelDeleteWorkout"
          />

          <q-btn
            color="negative"
            label="Löschen"
            @click="confirmDeleteWorkout"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- NEW WORKOUT DIALOG -->
    <q-dialog v-model="showNewWorkoutDialog">
      <q-card style="width: 450px; max-width: 90vw;">
        <q-card-section>
          <div class="text-h6">
            New Workout
          </div>
        </q-card-section>

        <q-card-section>
          You have unsaved changes in this workout.
          Start a new workout and discard them?
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            flat
            label="Cancel"
            @click="showNewWorkoutDialog = false"
          />

          <q-btn
            color="primary"
            label="Discard & New"
            @click="confirmNewWorkout"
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
import {computed, onMounted, ref} from 'vue'
import {Notify} from "quasar";
import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import {VueDraggable} from 'vue-draggable-plus'

import {useStoreVideoLibrary} from '@/stores/workout/storeVideoLibrary'
import {useStoreWorkoutBuilder} from '@/stores/workout/storeWorkoutBuilder'
import {useStoreWorkoutStatistics} from '@/stores/workout/storeWorkoutStatistics'
import {useStoreWorkouts} from "@/stores/workout/storeWorkouts";

import {formatDuration} from "@/utils/timeUtils";
import {extractYouTubeId} from "@/utils/youtube";

import VideoLibraryDialog from '@/components/video-library/VideoLibraryDialog.vue'
import VideoTagChips from '@/components/video-library/VideoTagChips.vue'
import VideoPlayer from "@/components/VideoPlayer.vue";
import WorkoutBuilderPageInfo from "@/components/page-info/WorkoutBuilderPageInfo.vue";
import VideoLibraryFilterToolbar from "@/components/video-library/VideoLibraryFilterToolbar.vue";

// region VARIABLES

// framework
// const hgcBuilderStore = storeWorkoutBuilder

// model
// data
const storeVideoLibrary = useStoreVideoLibrary()
const storeWorkoutBuilder = useStoreWorkoutBuilder() // current builder state saving
const storeWorkouts = useStoreWorkouts() // workouts list saving
const storeWorkoutStatistics = useStoreWorkoutStatistics()

// objects
const videoPlayer = ref(null)

// Indikatoren
const enableDrag = ref(false)

const showVideoLibraryDialog = ref(false)
const showUnsavedChangesDialog = ref(false)
const showSaveWorkoutDialog = ref(false)
const showNewWorkoutDialog = ref(false)
const showDeleteWorkoutDialog = ref(false)

const pendingWorkout = ref(null)
const pendingDuplicateWorkout = ref(null)
const pendingDeleteWorkoutId = ref(null)

// Settings
const playbackRate = ref(1)
const currentRepetition = ref(1)
const completedRepetitions = ref({})

// UI
const librarySearch = ref('')

const videoPlaylist = computed({
  get: () => storeWorkoutBuilder.playlist,
  set: (value) => storeWorkoutBuilder.setPlaylist(value)
})

const activePlaylistItemId = ref(null)
const activeVideo = ref(null)
const activeVideoSource = ref(null)

const activeVideoRepetitions = computed(() => {
  const video = videoPlaylist.value.find(
    video => video.id === activePlaylistItemId.value
  )

  return video?.repetitions ?? 1
})

/**
 * videoLibrary object computed to change based on filters
 * @type {ComputedRef<*[]>}
 */
const videoLibrary = computed(() => {
  const rawQuery = String(librarySearch.value ?? '')
  const query = rawQuery.trim().toLowerCase()

  let videos = [...storeVideoLibrary.videos]

  // SEARCH
  if (query) {
    const youtubeId = extractYouTubeId(rawQuery)?.toLowerCase()

    videos = videos.filter(video => {
      const name = video.name?.toLowerCase() ?? ''
      const category = video.category?.toLowerCase() ?? ''
      const id = video.youtubeId?.toLowerCase() ?? ''
      const tags = Array.isArray(video.tags)
        ? video.tags.map(tag => String(tag ?? '').toLowerCase())
        : []

      return (
        name.includes(query) ||
        category.includes(query) ||
        id.includes(query) ||
        tags.some(tag => tag.includes(query)) ||
        (youtubeId != null && id === youtubeId)
      )
    })
  }

  // LOCAL VIDEOS ONLY
  if (storeVideoLibrary.localVideosOnly) {
    videos = videos.filter(video =>
      Boolean(video.localFilePath)
    )
  }

  // TYPE
  const selectedTypes = storeVideoLibrary.selectedType

  if (selectedTypes.length > 0) {
    videos = videos.filter(video =>
      selectedTypes.includes(video.type)
    )
  }

  // CATEGORY
  const selectedCategory = storeVideoLibrary.selectedCategory

  if (selectedCategory !== 'ALL') {
    videos = videos.filter(
      video => video.category === selectedCategory
    )
  }

  // DURATION
  const {min, max} = storeVideoLibrary.durationRange

  videos = videos.filter(video => {
    // Keep videos with unknown duration visible.
    if (video.duration == null) {
      return true
    }

    // Stored duration is in seconds.
    const durationInMinutes = video.duration / 60

    return (
      durationInMinutes >= min &&
      (max === 180 || durationInMinutes <= max)
    )
  })

  // SORT
  const direction = storeVideoLibrary.sortDirection === 'asc' ? 1 : -1
  const sortSelection = storeVideoLibrary.selectedSort

  // Helper: duration ascending, then name A-Z
  const sortByDuration = (a, b) =>
    (a.duration ?? 0) - (b.duration ?? 0) ||
    (a.name ?? '').localeCompare(b.name ?? '') ||
    (a.id ?? '').localeCompare(b.id ?? '')

  const sortByName = (a, b) =>
    (a.name ?? '').localeCompare(b.name ?? '') ||
    sortByDuration(a, b) ||
    (a.id ?? '').localeCompare(b.id ?? '')

  const videoArray = Array.isArray(videos) ? videos.slice() : []
  let sortedVideos
  if (sortSelection === 'Recently added') {
    sortedVideos = [...videoArray].sort((a, b) => {
      const primary = direction * ((a.createdAt ?? 0) - (b.createdAt ?? 0))
      if (primary !== 0) return primary
      return sortByDuration(a, b)
    })
  } else if (sortSelection === 'Name') {
    sortedVideos = [...videoArray].sort((a, b) => {
      const primary = direction * (a.name ?? '').localeCompare(b.name ?? '')
      if (primary !== 0) return primary
      return sortByDuration(a, b)
    })
  } else if (sortSelection === 'Last used') {
    sortedVideos = [...videoArray].sort((a, b) => {
      const primary = direction * ((a.lastUsedAt ?? 0) - (b.lastUsedAt ?? 0))
      if (primary !== 0) return primary
      return sortByDuration(a, b)
    })
  } else if (sortSelection === 'Category') {
    sortedVideos = [...videoArray].sort((a, b) => {
      const primary = direction * (a.category ?? '').localeCompare(b.category ?? '')
      if (primary !== 0) return primary
      return (a.duration ?? 0) - (b.duration ?? 0) || sortByName(a, b)
    })
  } else if (sortSelection === 'Type') {
    sortedVideos = [...videoArray].sort((a, b) => {
      const primary = direction * (a.type ?? '').localeCompare(b.type ?? '')
      if (primary !== 0) return primary
      return (a.duration ?? 0) - (b.duration ?? 0) || sortByName(a, b)
    })
  } else if (sortSelection === 'Duration') {
    sortedVideos = [...videoArray].sort((a, b) => {
      const primary = direction * ((a.duration ?? 0) - (b.duration ?? 0))
      if (primary !== 0) return primary
      return sortByName(a, b)
    })
  } else {
    sortedVideos = [...videoArray].sort((a, b) => sortByDuration(a, b))
  }
  videos = sortedVideos

  const uniqueVideos = []
  const seenKeys = new Set()
  for (const video of videos) {
    const key = video.id || video.youtubeId || (video.name + (video.duration ?? '') + (video.category ?? ''))
    if (key && seenKeys.has(key)) {
      continue
    }
    if (key) {
      seenKeys.add(key)
    }
    uniqueVideos.push(video)
  }

  return uniqueVideos
})

// endregion

// region LIFECYCLE HOOKS

/**
 * Initial setup loading phase
 */
onMounted(async () => {
  await storeWorkouts.initializeSeedWorkouts()

  // Bestehenden Builder wiederherstellen
  if (
    storeWorkoutBuilder.workoutId &&
    storeWorkoutBuilder.playlist.length > 0
  ) {
    const firstVideo = storeWorkoutBuilder.playlist[0]

    activePlaylistItemId.value = firstVideo.id
    activeVideo.value = firstVideo
    activeVideoSource.value = 'workout'

    playbackRate.value = firstVideo.playbackRate ?? 1
    currentRepetition.value = 1

    await refreshLocalAvailability()

    const matchedVideo =
      storeWorkoutBuilder.playlist.find(
        video => video.id === activePlaylistItemId.value
      ) ?? null

    activeVideo.value = matchedVideo
      ? {...matchedVideo}
      : null

    return
  }

  // Noch kein Workout geöffnet → erstes Workout laden
  if (storeWorkouts.workouts.length > 0) {
    editWorkout(storeWorkouts.workouts[0])
  }
})

// endregion

// region FUNCTIONS
/**
 * Save current changes and continue with the pending action.
 */
function saveAndSelectWorkout() {
  const workout = pendingWorkout.value
  const duplicateTarget = pendingDuplicateWorkout.value

  if (storeWorkoutBuilder.workoutId) {
    const workoutData = getWorkoutData()

    storeWorkouts.updateWorkout({
      id: storeWorkoutBuilder.workoutId,
      ...workoutData
    })
  } else {
    saveWorkoutAsNew()
  }

  pendingWorkout.value = null
  pendingDuplicateWorkout.value = null
  showUnsavedChangesDialog.value = false

  if (workout) {
    editWorkout(workout)
    return
  }

  if (duplicateTarget) {
    duplicateAndEditWorkout(duplicateTarget)
  }
}

/**
 * Discard current changes and continue with the pending action.
 */
function discardAndSelectWorkout() {
  const workout = pendingWorkout.value
  const duplicateTarget = pendingDuplicateWorkout.value

  pendingWorkout.value = null
  pendingDuplicateWorkout.value = null
  showUnsavedChangesDialog.value = false

  if (workout) {
    editWorkout(workout)
    return
  }

  if (duplicateTarget) {
    duplicateAndEditWorkout(duplicateTarget)
  }
}

/**
 * Cancel the pending workout action.
 */
function cancelSelectWorkout() {
  pendingWorkout.value = null
  pendingDuplicateWorkout.value = null
  showUnsavedChangesDialog.value = false
}

/**
 * Select a workout.
 */
function selectWorkout(workout) {
  if (workout.id === storeWorkoutBuilder.workoutId) {
    return
  }

  if (storeWorkoutBuilder.hasUnsavedChanges) {
    pendingWorkout.value = workout
    showUnsavedChangesDialog.value = true
    return
  }

  editWorkout(workout)
}

async function editWorkout(workout) {
  storeWorkoutBuilder.setWorkoutId(workout.id)
  storeWorkoutBuilder.setWorkoutName(workout.name)

  storeWorkoutBuilder.setPlaylist(
    workout.playlist.map(video => {
      const libMatch = storeVideoLibrary.videos.find(
        v => (video.youtubeId && v.youtubeId === video.youtubeId) || v.id === video.id || v.name === video.name
      )
      return {
        ...video,
        id: crypto.randomUUID(),
        localFilePath: video.localFilePath || libMatch?.localFilePath || null,
        localFileMatchType: video.localFileMatchType || libMatch?.localFileMatchType || null
      }
    })
  )

  completedRepetitions.value = {}

  const firstVideo = storeWorkoutBuilder.playlist[0]

  activePlaylistItemId.value = firstVideo?.id ?? null
  activeVideo.value = firstVideo ?? null
  activeVideoSource.value = firstVideo ? 'workout' : null

  playbackRate.value = firstVideo?.playbackRate ?? 1
  currentRepetition.value = 1

  // Aktualisiertes Video mit localFilePath übernehmen
  const matchedVideo =
    storeWorkoutBuilder.playlist.find(
      video => video.id === activePlaylistItemId.value
    ) ?? null

  activeVideo.value = matchedVideo
    ? {...matchedVideo}
    : null

  storeWorkoutBuilder.createSnapshot()
}

/**
 * Duplicate a workout.
 */
function duplicateWorkout(workout) {
  if (storeWorkoutBuilder.hasUnsavedChanges) {
    pendingDuplicateWorkout.value = workout
    showUnsavedChangesDialog.value = true
    return
  }

  duplicateAndEditWorkout(workout)
}

/**
 * Duplicate a workout and open the created copy.
 */
function duplicateAndEditWorkout(workout) {
  storeWorkouts.duplicateWorkout(workout)

  const newWorkout =
    storeWorkouts.workouts.at(-1)

  editWorkout(newWorkout)
}

/**
 * Start a new workout.
 *
 * Ask for confirmation when the current workout contains unsaved changes.
 */
function newWorkout() {
  if (storeWorkoutBuilder.hasUnsavedChanges) {
    showNewWorkoutDialog.value = true
    return
  }

  resetBuilder()
}

/**
 * Discard current changes and start a new workout.
 */
function confirmNewWorkout() {
  showNewWorkoutDialog.value = false
  resetBuilder()
}

/**
 * Reset the current workout builder state.
 */
function resetBuilder() {
  storeWorkoutBuilder.newWorkout()

  activePlaylistItemId.value = null
  activeVideo.value = null
  activeVideoSource.value = null

  currentRepetition.value = 1
  completedRepetitions.value = {}
  playbackRate.value = 1

  videoPlayer.value?.pause()
}

/**
 * region DELETE WORKOUT
 */

/**
 * Delete a workout.
 * The currently active workout requires confirmation.
 */
function deleteWorkout(id) {
  if (id === storeWorkoutBuilder.workoutId) {
    pendingDeleteWorkoutId.value = id
    showDeleteWorkoutDialog.value = true
    return
  }

  storeWorkouts.deleteWorkout(id)
}

/**
 * Confirm deletion of the currently active workout.
 */
function confirmDeleteWorkout() {
  const id = pendingDeleteWorkoutId.value

  if (!id) {
    return
  }

  storeWorkouts.deleteWorkout(id)

  pendingDeleteWorkoutId.value = null
  showDeleteWorkoutDialog.value = false

  resetBuilder()
}

/**
 * Cancel deletion of the currently active workout.
 */
function cancelDeleteWorkout() {
  pendingDeleteWorkoutId.value = null
  showDeleteWorkoutDialog.value = false
}

/**
 * endregion
 */

/**
 * Open the save dialog or save a new workout directly.
 */
function onSaveWorkout() {
  if (!storeWorkoutBuilder.workoutName?.trim()) {
    return
  }

  // Existing workout → ask how to save
  if (storeWorkoutBuilder.workoutId) {
    showSaveWorkoutDialog.value = true
    return
  }

  // New workout → create workout directly
  saveWorkoutAsNew()
}

/**
 * Create the data object used for saving a workout.
 */
function getWorkoutData() {
  return {
    name: storeWorkoutBuilder.workoutName.trim(),
    description: '',
    playlist: videoPlaylist.value.map(video => ({
      id: video.id,
      name: video.name,
      type: video.type,
      category: video.category,
      youtubeId: video.youtubeId,
      duration: video.duration,
      description: video.description,
      playbackRate: video.playbackRate ?? 1,
      repetitions: video.repetitions ?? 1
    }))
  }
}

/**
 * Save the current workout as a new workout.
 */
function saveWorkoutAsNew() {
  showSaveWorkoutDialog.value = false

  const workoutData = getWorkoutData()

  storeWorkouts.addWorkout(workoutData)

  const newWorkout =
    storeWorkouts.workouts.at(-1)

  storeWorkoutBuilder.setWorkoutId(newWorkout.id)
  storeWorkoutBuilder.createSnapshot()
}

/**
 * Overwrite the currently selected workout.
 */
function overwriteWorkout() {
  showSaveWorkoutDialog.value = false

  const workoutData = getWorkoutData()

  storeWorkouts.updateWorkout({
    id: storeWorkoutBuilder.workoutId,
    ...workoutData
  })

  storeWorkoutBuilder.createSnapshot()
}

/**
 * Cancel the save operation.
 */
function cancelSaveWorkout() {
  showSaveWorkoutDialog.value = false
}

// region TRACKING

/**
 * Track a single video manually.
 * Playlist videos use their configured repetitions.
 * Library videos are tracked once.
 */
function trackVideo(video, repetitions = 1) {
  const count = Math.max(1, Number(repetitions) || 1)

  for (let i = 0; i < count; i++) {
    storeWorkoutStatistics.trackVideo(video)
  }

  Notify.create({
    type: 'positive',
    message: `${video.name} tracked ${count} time${count === 1 ? '' : 's'}.`
  })
}

/**
 * Track every playlist video according to its repetitions.
 */
function trackWorkout() {
  if (videoPlaylist.value.length === 0) {
    Notify.create({
      type: 'warning',
      message: 'The playlist is empty.'
    })
    return
  }

  let totalRepetitions = 0

  videoPlaylist.value.forEach(video => {
    const repetitions = Math.max(
      1,
      Number(video.repetitions) || 1
    )

    for (let i = 0; i < repetitions; i++) {
      storeWorkoutStatistics.trackVideo(video)
    }

    totalRepetitions += repetitions
  })

  Notify.create({
    type: 'positive',
    message: `Workout tracked: ${totalRepetitions} repetitions.`
  })
}

// endregion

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
    storeWorkoutBuilder.updateVideo(
      activePlaylistVideo.id,
      {playbackRate: rate}
    )
  }
}

function cloneVideo(element) {
  return {
    ...element,
    id: crypto.randomUUID()
  }
}

function onLibraryVideoAdded(event) {
  const video = videoPlaylist.value[event.newIndex]

  if (!video) {
    return
  }

  // for "last used" sort option
  storeVideoLibrary.markVideoAsUsed(video.id)
}

/**
 * Delete entry from videoPlaylist
 */
function deleteEntry(element) {
  storeWorkoutBuilder.removeVideo(element.id)
}

/**
 *  when clicking on a video in the videoPlaylist table, start the video in the player
 **/
function onWorkoutVideoClick(video) {

  activePlaylistItemId.value = video.id
  activeVideo.value = video
  activeVideoSource.value = 'workout'

  playbackRate.value = video.playbackRate ?? 1
  currentRepetition.value = 1

  videoPlayer.value?.play()
}

function onLibraryVideoClick(video) {

  console.log('LIBRARY VIDEO CLICK', {
    name: video.name,
    localFilePath: video.localFilePath,
    localFileMatchType: video.localFileMatchType,
    youtubeId: video.youtubeId
  })

  activePlaylistItemId.value = null
  activeVideo.value = video
  activeVideoSource.value = 'library'

  playbackRate.value = video.playbackRate ?? 1

  videoPlayer.value?.play()
}

function playPreviousVideo() {
  const currentIndex = videoPlaylist.value.findIndex(
    video => video.id === activePlaylistItemId.value
  )

  if (currentIndex === -1) {
    console.error('Current video not found in playlist')
    return
  }

  // Wenn wir nicht beim ersten Video sind:
  // direkt zum vorherigen Video springen.
  const previousVideo = videoPlaylist.value[currentIndex - 1]

  if (!previousVideo) {
    return
  }

  currentRepetition.value = 1

  activePlaylistItemId.value = previousVideo.id
  activeVideo.value = previousVideo
  activeVideoSource.value = 'workout'

  playbackRate.value = previousVideo.playbackRate ?? 1

  videoPlayer.value?.play()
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

  completedRepetitions.value[currentVideo.id] =
    currentRepetition.value

  if (currentRepetition.value < repetitions) {
    currentRepetition.value++

    videoPlayer.value?.restart()

    return
  }

  currentRepetition.value = 1

  const nextVideo = videoPlaylist.value[currentIndex + 1]

  if (nextVideo) {
    activePlaylistItemId.value = nextVideo.id
    activeVideo.value = nextVideo
    activeVideoSource.value = 'workout'

    playbackRate.value = nextVideo.playbackRate ?? 1

    videoPlayer.value?.play()
  } else {
    videoPlayer.value?.pause()

    console.log('end of playlist')
  }
}

async function refreshLocalAvailability() {
  await storeVideoLibrary.refreshLocalAvailability()
}

// endregion FUNCTIONS

// region HELPER FUNCTIONS

function repetitionWidth(value) {
  return `calc(${String(value ?? 1).length + 1}ch - 1px)`
}

// endregion HELPER FUNCTIONS
</script>

<style lang="scss">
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

.filter-type {
  min-width: 150px;
  max-width: 220px;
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

.active-workout {
  border-left: 3px solid var(--q-primary);
}

.repetition-control {
  display: flex;
  align-items: center;
  height: 30px;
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
  .library-video-text {
    margin-left: 0 !important;
  }
}

.library-video-category {
  font-size: 10px;
  opacity: 0.7;
}

.offline-icon-active {
  color: var(--q-primary);
  filter: brightness(0.7);
}

body.body--dark .offline-icon-active {
  filter: brightness(1.4);
}
</style>
