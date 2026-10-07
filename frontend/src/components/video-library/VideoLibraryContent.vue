<template>
  <!-- TOOLBAR -->
  <q-card-section class="q-gutter-sm q-pb-none">
    <div class="row items-center q-gutter-x-sm">
      <!-- INPUT: SEARCH VIDEO -->
      <q-input
        v-model="search"
        outlined
        dense
        clearable
        placeholder="Search videos..."
        class="col"
      >
        <template #prepend>
          <q-icon name="search"/>
        </template>
      </q-input>

      <!-- BUTTON: ADD VIDEO -->
      <q-btn
        color="primary"
        icon="add"
        label="Add Video"
        @click="openAddDialog"
      />

      <!-- BUTTON: RECONNECT FOLDER -->
      <q-btn
        v-if="needsDirectoryPermission"
        color="warning"
        icon="folder_open"
        label="Reconnect Folder"
        @click="reconnectLocalFolder"
      >
        <q-tooltip>
          Allow HGC to access the previously connected folder again
        </q-tooltip>
      </q-btn>

      <!-- BUTTON: CONNECT FOLDER -->
      <q-btn
        color="secondary"
        icon="folder_open"
        label="Connect Folder"
        @click="connectLocalFolder"
        :disable="!supportsFileSystemAccess"
      >
        <q-tooltip>
          <template v-if="supportsFileSystemAccess">
            Connect a local folder containing videos
          </template>

          <template v-else>
            Local folder access is not supported in this browser.
            Enable the File System Access API or use session upload.
          </template>
        </q-tooltip>
      </q-btn>

      <!-- BUTTON: GET MISSING LOCAL VIDEOS YOUTUBEIDS -->
      <q-btn
        v-if="savedDirectoryHandle && !needsDirectoryPermission"
        flat
        color="primary"
        icon="download"
        label="Missing YouTube IDs"
        @click="findMissingYouTubeIds"
      />
    </div>
  </q-card-section>

  <!-- ROW 2: Filters -->
  <q-card-section>
    <div class="filters">
      <!-- TYPE FILTER -->
      <q-select
        class="filter filter-type"
        dense
        outlined
        v-model="typeSelection"
        :options="typeOptions"
        option-label="label"
        option-value="value"
        emit-value
        map-options
        multiple
        label="Type"
        behavior="menu"
      >
        <!-- DROPDOWN OPTIONS -->
        <template #option="scope">
          <q-item
            v-bind="scope.itemProps"
            dense
            clickable
          >
            <q-item-section avatar>
              <q-checkbox
                :model-value="scope.selected"
                dense
                @click.stop="scope.toggleOption(scope.opt)"
              />
            </q-item-section>

            <q-item-section>
              <q-item-label>
                {{ scope.opt.label }}
              </q-item-label>
            </q-item-section>
          </q-item>
        </template>

        <!-- COMPACT SELECTED VALUE -->
        <template #selected>
            <span class="filter-selected-types">
              {{ selectedTypeLabel }}
            </span>
        </template>
      </q-select>

      <!-- CATEGORY FILTER -->
      <q-select
        class="filter"
        dense
        outlined
        v-model="selection"
        :options="filterCategoryOptions"
        label="Category"
        behavior="menu"
      />

      <!-- SORT OPTIONS -->
      <q-select
        class="filter"
        dense
        outlined
        v-model="sortSelection"
        :options="sortOptions"
        label="Sort by"
        behavior="menu"
      />

      <!-- SORT DIRECTION -->
      <q-btn
        flat
        round
        class="toolbar-btn"
        :icon="sortDirection === 'asc' ? 'mdi-sort-ascending' : 'mdi-sort-descending'"
        @click="toggleSortDirection"
      >
        <q-tooltip>
          {{ sortDirection === 'asc' ? 'Ascending' : 'Descending' }}
        </q-tooltip>
      </q-btn>
    </div>
  </q-card-section>

  <!-- VIDEOS (LIST) -->
  <div>
    <q-separator/>
    <q-list
      :key="$q.dark.isActive"
      separator
      style="max-height: 50vh"
      class="scroll"
    >
      <q-item
        v-for="video in filteredVideos"
        :key="video.id"
        clickable
        :active="video.youtubeId === activeVideoId"
        active-class="video-item-active"
        @click="selectVideo(video)"
      >
        <q-item-section>
          <q-item-label class="row items-center q-gutter-sm">
            <span>{{ video.name }}</span>

            <q-badge
              v-if="video.localFilePath"
              color="primary"
              label="Local"
            />
          </q-item-label>

          <q-item-label caption>
            {{ video.type }}
            ·
            {{ video.category }}

            <span v-if="video.duration">
              · {{ formatDuration(video.duration) }}
            </span>

            <span v-if="video.description">
              · {{ video.description }}
            </span>
          </q-item-label>
        </q-item-section>

        <q-item-section side>
          <div class="row q-gutter-xs">
            <!-- TRACK -->
            <q-btn
              flat
              round
              dense
              class="library-btn"
              icon="fitness_center"
              @click.stop="trackVideo(video)"
            >
              <q-tooltip>
                Track workout
              </q-tooltip>
            </q-btn>

            <!-- EDIT -->
            <q-btn
              flat
              round
              dense
              class="library-btn"
              icon="edit"
              @click.stop="openEditDialog(video)"
            >
              <q-tooltip>
                Edit video
              </q-tooltip>
            </q-btn>

            <!-- DELETE -->
            <q-btn
              flat
              round
              dense
              class="library-btn"
              icon="delete"
              @click.stop="confirmDeleteVideo(video)"
            >
              <q-tooltip>
                Delete video
              </q-tooltip>
            </q-btn>
          </div>
        </q-item-section>
      </q-item>

      <q-item v-if="filteredVideos.length === 0">
        <q-item-section class="text-center text-grey">
          No videos found.
        </q-item-section>
      </q-item>
    </q-list>
  </div>

  <!-- ------- -->
  <!-- DIALOGS -->
  <!-- ------- -->

  <!-- DIALOG: ADD / EDIT VIDEO -->
  <q-dialog v-model="videoDialogVisible">
    <q-card style="width: 500px; max-width: 90vw;">
      <!-- header -->
      <q-card-section class="row items-center">
        <div class="text-h6">
          {{ editingVideoId ? 'Edit Video' : 'Add Video' }}
        </div>

        <q-space/>

        <q-btn
          flat round dense
          icon="close"
          @click="closeVideoDialog"
        />
      </q-card-section>

      <q-separator/>

      <!-- content -->
      <q-card-section class="q-gutter-md">
        <q-input
          v-model="videoForm.name"
          outlined
          dense
          label="Title"
        />

        <q-input
          v-model="videoForm.originalTitle"
          outlined
          dense
          label="Original Title"
          hint="Optional · used for local video matching"
        />

        <q-input
          v-model="videoForm.youtubeId"
          outlined
          dense
          label="YouTube URL or ID"
        />

        <q-input
          v-model="videoForm.description"
          outlined
          dense
          label="Description"
          hint="z. B. Yin Yoga, Grounding Practice, HIIT, cat cow usw."
        />

        <q-input
          v-model="videoForm.duration"
          outlined
          dense
          label="Duration"
          hint="z. B. 10m, 45m oder 1h 15m"
        />

        <q-select
          v-model="videoForm.category"
          outlined
          dense
          label="Category"
          :options="categoryOptions"
        />

        <q-select
          v-model="videoForm.type"
          outlined
          dense
          label="Type"
          :options="typeOptions"
          option-label="label"
          option-value="value"
          emit-value
          map-options
        />
      </q-card-section>

      <!-- footer -->
      <q-card-actions align="right">
        <q-btn
          flat
          label="Cancel"
          @click="closeVideoDialog"
        />

        <q-btn
          color="primary"
          label="Save"
          @click="saveVideo"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- DIALOG: DELETE CONFIRMATION -->
  <q-dialog v-model="deleteDialogVisible">
    <q-card style="width: 450px; max-width: 90vw;">
      <q-card-section>
        <div class="text-h6">
          Delete Video?
        </div>
      </q-card-section>

      <q-card-section>
        <div>
          Are you sure you want to delete
          <strong>{{ videoToDelete?.name }}</strong>
          from the video library?
        </div>

        <div
          v-if="deleteUsageCount > 0"
          class="q-mt-md text-warning"
        >
          <q-icon name="warning" class="q-mr-sm"/>

          This video is currently used in
          {{ deleteUsageCount }}
          {{ deleteUsageCount === 1 ? 'workout' : 'workouts' }}.
          Existing workouts will not be changed.
        </div>
      </q-card-section>

      <q-card-actions align="right">
        <q-btn
          flat
          label="Cancel"
          @click="cancelDeleteVideo"
        />

        <q-btn
          color="negative"
          label="Delete"
          @click="executeDeleteVideo"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- DIALOG: MISSING YOUTUBE IDS -->
  <q-dialog v-model="missingIdsDialogVisible">
    <q-card style="width: 500px; max-width: 90vw;">
      <q-card-section class="row items-center">
        <div class="text-h6">
          Missing YouTube IDs
        </div>

        <q-space/>

        <q-btn
          flat
          round
          dense
          icon="close"
          v-close-popup
        />
      </q-card-section>

      <q-card-section>
        <div class="text-caption q-mb-sm">
          {{ missingYouTubeIds.length }} videos are missing locally
        </div>

        <q-input
          v-model="missingIdsText"
          type="textarea"
          outlined
          readonly
          autogrow
          input-style="font-family: monospace; min-height: 160px;"
        />
      </q-card-section>

      <q-card-actions align="right">
        <q-btn
          flat
          label="Close"
          v-close-popup
        />

        <q-btn
          color="primary"
          icon="content_copy"
          label="Copy IDs"
          :disable="!missingIdsText"
          @click="copyMissingIds"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
// region IMPORTS
import {computed, onMounted, reactive, ref} from 'vue'
import {Notify} from 'quasar'

import {useStoreVideoLibrary} from '@/stores/workout/storeVideoLibrary'
import {useStoreWorkouts} from '@/stores/workout/storeWorkouts'
import {useStoreWorkoutStatistics} from '@/stores/workout/storeWorkoutStatistics'

import {extractYouTubeId} from '@/utils/youtube'
import {
  saveDirectoryHandle,
  loadDirectoryHandle,
  verifyDirectoryPermission,
  getVideoFiles,
  requestDirectoryPermission,
  createVideoFileIndex,
  findMatchingVideoFile,
} from '@/utils/localFileSystem'
import {matchVideoToLocalFile} from '@/utils/videoMatching'
import {formatDuration, formatDurationInput, parseDuration} from '@/utils/timeUtils'
// endregion

const {activeVideoId} = defineProps({
  activeVideoId: {
    type: String,
    default: null
  }
})

const emit = defineEmits(['select-video'])

// region VARIABLES
// stores
const storeVideoLibrary = useStoreVideoLibrary()
const storeWorkouts = useStoreWorkouts()
const storeWorkoutStatistics = useStoreWorkoutStatistics()

// ref
const search = ref('')

// active filter selection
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
const sortDirection = ref('asc')
// filter options
const typeOptions = [
  {label: 'Bits', value: 'bit'},
  {label: 'Shorts', value: 'short'},
  {label: 'Videos', value: 'video'}
]
const categoryOptions = [
  'Mixed',
  'Calisthenics',
  'Yoga',
  'Qi Gong',
  'Dance',
  'Breathwork',
  'Meditation',
  'Music'
]
const filterCategoryOptions = [
  'ALL',
  ...categoryOptions
]
const sortOptions = [
  'Recently added',
  'Name',
  'Last used',
  'Category',
  'Type',
  'Duration'
]
// type label mapping
const selectedTypeLabel = computed(() => {
  const selected = typeSelection.value

  if (!selected || selected.length === 0) {
    return 'All'
  }

  return typeOptions
  .filter(option => selected.includes(option.value))
  .map(option => option.label)
  .join(', ')
})
// videos object computed to change based on search input field
const filteredVideos = computed(() => {
  const query = search.value.trim().toLowerCase()

  let videos = [...storeVideoLibrary.videos]

  // SEARCH
  if (query) {
    const youtubeId = extractYouTubeId(search.value)?.toLowerCase()

    videos = videos.filter(video => {
      const name = video.name?.toLowerCase() ?? ''
      const category = video.category?.toLowerCase() ?? ''
      const id = video.youtubeId?.toLowerCase() ?? ''

      return (
        name.includes(query) ||
        category.includes(query) ||
        id.includes(query) ||
        id === youtubeId
      )
    })
  }

  // TYPE
  if (typeSelection.value.length > 0) {
    videos = videos.filter(
      video => typeSelection.value.includes(video.type)
    )
  }

  // CATEGORY
  if (selection.value !== 'ALL') {
    videos = videos.filter(
      video => video.category === selection.value
    )
  }

// SORT

  const direction =
    sortDirection.value === 'asc'
      ? 1
      : -1

  if (sortSelection.value === 'Recently added') {
    videos.sort((a, b) =>
      direction *
      ((a.createdAt ?? 0) - (b.createdAt ?? 0))
    )
  }

  if (sortSelection.value === 'Name') {
    videos.sort((a, b) =>
      direction *
      a.name.localeCompare(b.name)
    )
  }

  if (sortSelection.value === 'Last used') {
    videos.sort((a, b) =>
      direction *
      ((a.lastUsedAt ?? 0) - (b.lastUsedAt ?? 0))
    )
  }

  if (sortSelection.value === 'Category') {
    videos.sort((a, b) =>
      direction *
      (
        a.category.localeCompare(b.category) ||
        a.name.localeCompare(b.name)
      )
    )
  }

  if (sortSelection.value === 'Type') {
    videos.sort((a, b) =>
      direction *
      (
        a.type.localeCompare(b.type) ||
        a.name.localeCompare(b.name)
      )
    )
  }

  if (sortSelection.value === 'Duration') {
    videos.sort((a, b) =>
      direction *
      (
        (a.duration ?? 0) - (b.duration ?? 0) ||
        a.name.localeCompare(b.name)
      )
    )
  }

  return videos
})
// missing youtubeIDs (for local dl)
const missingIdsDialogVisible = ref(false)
const missingYouTubeIds = ref([])
const missingIdsText = computed(() =>
  missingYouTubeIds.value
  .map(video => `${video.id} (${video.name})`)
  .join('\n')
)

const missingIdsCopyText = computed(() =>
  missingYouTubeIds.value
  .map(video => video.id)
  .join('\n')
)

// indicators
const videoDialogVisible = ref(false)
const editingVideoId = ref(null)
const deleteDialogVisible = ref(false)
const videoToDelete = ref(null)
const supportsFileSystemAccess = 'showDirectoryPicker' in window
const savedDirectoryHandle = ref(null)
const needsDirectoryPermission = ref(false)

// input object for adding video to library
const videoForm = reactive({
  name: '',
  originalTitle: '',
  youtubeId: '',
  description: '',
  duration: '',
  category: 'Mixed',
  type: 'short',
})

const deleteUsageCount = computed(() => {
  if (!videoToDelete.value) {
    return 0
  }

  const youtubeId = videoToDelete.value.youtubeId

  return storeWorkouts.workouts.filter(workout =>
    workout.playlist?.some(video =>
      video.youtubeId === youtubeId
    )
  ).length
})
// endregion

// region LIFECYCLE HOOKS
// Loads the saved video folder and prepares the first local video for playback.
onMounted(async () => {
  if (!supportsFileSystemAccess) {
    return
  }

  const directoryHandle = await loadDirectoryHandle()

  if (!directoryHandle) {
    return
  }

  savedDirectoryHandle.value = directoryHandle

  const hasPermission =
    await verifyDirectoryPermission(directoryHandle)

  if (hasPermission) {
    needsDirectoryPermission.value = false
    await scanLocalVideos(directoryHandle)
    return
  }

  // Permission is not currently granted.
  // Try requesting it automatically.
  try {
    const requested =
      await requestDirectoryPermission(directoryHandle)

    if (requested) {
      needsDirectoryPermission.value = false
      await scanLocalVideos(directoryHandle)
      return
    }
  } catch (error) {
    console.log(
      'PERMISSION: Automatic request unavailable',
      error
    )
  }

  // Android / other user-activation-restricted context
  needsDirectoryPermission.value = true
})
// endregion

// region FUNCTIONS
function toggleSortDirection() {
  sortDirection.value =
    sortDirection.value === 'asc'
      ? 'desc'
      : 'asc'
}

// Scans the connected folder and updates automatic local video matches.
async function scanLocalVideos(directoryHandle) {
  const videoFiles = await getVideoFiles(directoryHandle)

  for (const video of storeVideoLibrary.videos) {
    if (video.localFileMatchType === 'manual') {
      continue
    }

    const match = videoFiles
    .map(localFile =>
      matchVideoToLocalFile(video, localFile)
    )
    .filter(Boolean)
    .reduce(
      (best, current) =>
        !best || current.score > best.score
          ? current
          : best,
      null
    )

    if (!match || match.score < 80) {
      continue
    }

    storeVideoLibrary.setLocalFile(
      video.id,
      match.file.path,
      'automatic'
    )
  }
}

function selectVideo(video) {
  emit('select-video', video)
}

function trackVideo(video) {
  storeWorkoutStatistics.trackVideo(video)

  Notify.create({
    type: 'positive',
    message: `${video.name} tracked.`
  })
}

function confirmDeleteVideo(video) {
  videoToDelete.value = video
  deleteDialogVisible.value = true
}

function cancelDeleteVideo() {
  deleteDialogVisible.value = false
  videoToDelete.value = null
}

function executeDeleteVideo() {
  if (!videoToDelete.value) {
    return
  }

  storeVideoLibrary.deleteVideo(
    videoToDelete.value.id
  )

  cancelDeleteVideo()
}

async function connectLocalFolder() {
  if (!supportsFileSystemAccess) {
    Notify.create({
      type: 'negative',
      message: 'Your browser does not support local folder access.'
    })
    return
  }

  try {
    const directoryHandle = await window.showDirectoryPicker({
      mode: 'read'
    })

    await saveDirectoryHandle(directoryHandle)

    savedDirectoryHandle.value = directoryHandle
    needsDirectoryPermission.value = false

    await scanLocalVideos(directoryHandle)

    Notify.create({
      type: 'positive',
      message: `Connected: ${directoryHandle.name}`
    })
  } catch (error) {
    if (error.name === 'AbortError') {
      return
    }

    console.error(error)

    Notify.create({
      type: 'negative',
      message: 'Could not access the selected folder.'
    })
  }
}

// Requests access to the previously connected local video folder.
async function reconnectLocalFolder() {
  if (!savedDirectoryHandle.value) {
    return
  }

  try {
    const permission =
      await requestDirectoryPermission(
        savedDirectoryHandle.value
      )

    if (!permission) {
      return
    }

    needsDirectoryPermission.value = false

    await scanLocalVideos(
      savedDirectoryHandle.value
    )

    Notify.create({
      type: 'positive',
      message: `Folder connected: ${savedDirectoryHandle.value.name}`
    })
  } catch (error) {
    console.error(error)

    Notify.create({
      type: 'negative',
      message: 'Could not reconnect the selected folder.'
    })
  }
}

// Compares all library videos with the currently connected local folder.
async function findMissingYouTubeIds() {
  if (!savedDirectoryHandle.value) {
    return
  }

  try {
    const hasPermission = await verifyDirectoryPermission(
      savedDirectoryHandle.value
    )

    if (!hasPermission) {
      needsDirectoryPermission.value = true

      Notify.create({
        type: 'warning',
        message: 'Please reconnect your local folder first.'
      })

      return
    }

    const videoFiles = await getVideoFiles(
      savedDirectoryHandle.value
    )

    const videoFileIndex = createVideoFileIndex(videoFiles)

    missingYouTubeIds.value = storeVideoLibrary.videos
    .filter(video => {
      if (!video.youtubeId) {
        return false
      }

      return !findMatchingVideoFile(
        video,
        videoFileIndex
      )
    })
    .filter((video, index, videos) =>
      videos.findIndex(
        item => item.youtubeId === video.youtubeId
      ) === index
    )
    .map(video => ({
      id: video.youtubeId,
      name: video.name
    }))

    missingIdsDialogVisible.value = true
  } catch (error) {
    console.error(
      'Could not find missing YouTube IDs:',
      error
    )

    Notify.create({
      type: 'negative',
      message: 'Could not scan the local video folder.'
    })
  }
}

// Copies the newline-separated IDs for the download script.
async function copyMissingIds() {
  try {
    await navigator.clipboard.writeText(
      missingIdsCopyText.value
    )

    Notify.create({
      type: 'positive',
      message: 'YouTube IDs copied.'
    })
  } catch (error) {
    console.error(error)

    Notify.create({
      type: 'negative',
      message: 'Could not copy the IDs.'
    })
  }
}

function openAddDialog() {
  editingVideoId.value = null
  resetVideoForm()
  videoDialogVisible.value = true
}

function openEditDialog(video) {
  editingVideoId.value = video.id

  videoForm.name = video.name
  videoForm.originalTitle = video.originalTitle ?? ''
  videoForm.youtubeId = video.youtubeId
  videoForm.description = video.description ?? ''
  videoForm.duration = formatDurationInput(video.duration)
  videoForm.category = video.category
  videoForm.type = video.type

  videoDialogVisible.value = true
}

function closeVideoDialog() {
  videoDialogVisible.value = false
  editingVideoId.value = null
  resetVideoForm()
}

function resetVideoForm() {
  videoForm.name = ''
  videoForm.originalTitle = ''
  videoForm.youtubeId = ''
  videoForm.description = ''
  videoForm.duration = ''
  videoForm.category = 'Mixed'
  videoForm.type = 'short'
}

function saveVideo() {
  const youtubeId = extractYouTubeId(videoForm.youtubeId)

  if (!videoForm.name.trim()) {
    Notify.create({
      type: 'negative',
      message: 'Please enter a video name.'
    })
    return
  }

  if (!youtubeId) {
    Notify.create({
      type: 'negative',
      message: 'Please enter a valid YouTube URL or video ID.'
    })
    return
  }

  // Prevent duplicate YouTube videos
  const existingVideo = storeVideoLibrary.videos.find(
    video =>
      video.youtubeId === youtubeId &&
      video.id !== editingVideoId.value
  )

  if (existingVideo) {
    Notify.create({
      type: 'warning',
      message: 'This video is already in your library.'
    })
    return
  }

  if (editingVideoId.value) {
    storeVideoLibrary.updateVideo({
      id: editingVideoId.value,
      name: videoForm.name.trim(),
      originalTitle: videoForm.originalTitle.trim() || undefined,
      youtubeId,
      description: videoForm.description.trim(),
      duration: parseDuration(videoForm.duration),
      category: videoForm.category,
      type: videoForm.type
    })

    Notify.create({
      type: 'positive',
      message: 'Video updated successfully.'
    })
  } else {
    storeVideoLibrary.addVideo({
      name: videoForm.name.trim(),
      originalTitle: videoForm.originalTitle.trim() || undefined,
      youtubeId,
      category: videoForm.category,
      type: videoForm.type,
      duration: parseDuration(videoForm.duration),
      description: videoForm.description.trim(),
      playbackRate: 1,
      repetitions: 1
    })

    Notify.create({
      type: 'positive',
      message: 'Video added to library.'
    })
  }

  closeVideoDialog()
}

// endregion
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

// ...
.library-btn {
  border: 0 !important;
}

// VIDEO ITEM
.video-item-active {
  background: var(--q-primary);
  color: white;
}

.video-item-active .q-item__label {
  color: white;
}

.video-item-active .q-item__label--caption {
  color: rgba(255, 255, 255, 0.7) !important;
}

.body--dark .video-item-active .q-item__label--caption {
  color: rgba(255, 255, 255, 0.7) !important;
}

.q-item:not(.video-item-active) .q-item__label--caption {
  color: rgba(0, 0, 0, 0.54) !important;
}

.body--dark .q-item:not(.video-item-active) .q-item__label--caption {
  color: rgba(255, 255, 255, 0.7) !important;
}

.video-item-active .library-btn {
  color: white;
}

// FILTER "TYPE" CSS
.filter-type {
  min-width: 150px;
  max-width: 220px;
}

.filter-selected-types {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
