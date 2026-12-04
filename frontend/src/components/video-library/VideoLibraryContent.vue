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
        :label="$q.screen.lt.sm ? undefined : 'Add Video'"
        :aria-label="$q.screen.lt.sm ? 'Add Video' : undefined"
        @click="openAddDialog"
      />

      <!-- BUTTON: RECONNECT FOLDER -->
      <q-btn
        v-if="needsDirectoryPermission"
        color="accent"
        icon="folder_open"
        :label="$q.screen.lt.sm ? undefined : 'Reconnect Folder'"
        :aria-label="$q.screen.lt.sm ? 'Reconnect Folder' : undefined"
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
        :label="$q.screen.lt.sm ? undefined : 'Connect Folder'"
        :aria-label="$q.screen.lt.sm ? 'Connect Folder' : undefined"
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


      <!-- MENU: ADDITIONAL ACTIONS -->
      <q-btn
        v-if="savedDirectoryHandle && !needsDirectoryPermission"
        flat
        round
        dense
        class="toolbar-btn"
        icon="mdi-dots-vertical"
        aria-label="More video library actions"
      >
        <q-tooltip>More actions</q-tooltip>

        <q-menu anchor="bottom right" self="top right">
          <q-list style="min-width: 200px">
            <q-item
              v-if="savedDirectoryHandle && !needsDirectoryPermission"
              clickable
              v-close-popup
              @click="findMissingYouTubeIds"
            >
              <q-item-section avatar>
                <q-icon name="download" />
              </q-item-section>

              <q-item-section>
                Missing YouTube IDs
              </q-item-section>
            </q-item>
          </q-list>
        </q-menu>
      </q-btn>
    </div>
  </q-card-section>

  <!-- FILTERS -->
  <q-card-section>
    <VideoLibraryFilterToolbar/>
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
        v-for="video in videoLibrary"
        :key="video.id"
        clickable
        :active="video.youtubeId === activeVideoId"
        active-class="video-item-active-secondary"
        @click="selectVideo(video)"
      >
        <q-item-section>
          <div
            class="video-meta-overline"
            :class="{ 'video-meta-overline--active': video.youtubeId === activeVideoId }"
          >
            <ImpactDot
              :impact="video.impact || 'medium'"
              @cycle="cycleVideoImpact(video)"
            />

            <span class="video-meta-overline__category">{{ video.category }}</span>
            <span v-if="video.duration">• {{ formatVideoDuration(video.duration) }}</span>
          </div>
          <q-item-label class="row items-center q-gutter-sm">
            <span>
              <!-- VIDEO TITLE -->
              {{ video.name }}

              <!-- OFFLINE BADGE / ICON -->
              <q-badge
                v-if="isLocalVideoAvailable(video) && !$q.screen.lt.sm"
                :class="video.youtubeId === activeVideoId ? 'background-blue' : 'background-red'"
                label="Local"
              />
              <q-icon
                v-if="isLocalVideoAvailable(video) && $q.screen.lt.sm"
                :class="video.youtubeId === activeVideoId ? 'offline-icon-active' : 'text-primary'"
                name="o_offline_pin"
                size="12px"
              >
                <q-tooltip>Offline verfügbar</q-tooltip>
              </q-icon>
            </span>
          </q-item-label>

          <q-item-label
            v-if="video.description"
            caption
            style="font-size: 11px;"
          >
            {{ video.description }}
          </q-item-label>

          <VideoTagChips
            :tags="video.tags"
            style="margin-top: 6px"
          />
        </q-item-section>

        <q-item-section side>
          <q-btn
            flat
            round
            dense
            icon="more_vert"
            class="library-btn toolbar-btn"
            aria-label="Video-Menü"
            @click.stop
          >
            <q-menu
              anchor="bottom right"
              self="top right"
            >
              <q-list dense style="min-width: 220px">
                <q-item
                  clickable
                  v-close-popup
                  @click.stop="openEditDialog(video)"
                >
                  <q-item-section avatar>
                    <q-icon name="mdi-pencil-outline" />
                  </q-item-section>
                  <q-item-section>Eintrag bearbeiten</q-item-section>
                </q-item>

                <q-separator />

                <q-item
                  clickable
                  v-close-popup
                  @click.stop="trackVideo(video)"
                >
                  <q-item-section avatar>
                    <q-icon name="fitness_center" />
                  </q-item-section>
                  <q-item-section>Training tracken</q-item-section>
                </q-item>

                <q-item
                  clickable
                  v-close-popup
                  @click.stop="confirmDeleteVideo(video)"
                >
                  <q-item-section avatar>
                    <q-icon name="delete" />
                  </q-item-section>
                  <q-item-section>Video löschen</q-item-section>
                </q-item>
              </q-list>
            </q-menu>
          </q-btn>
        </q-item-section>
      </q-item>

      <q-item v-if="videoLibrary.length === 0">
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
          v-if="editingVideo?.localFilePath"
          :model-value="editingVideo.localFilePath"
          outlined
          dense
          readonly
          label="Lokaler Dateipfad"
          hint="Datei im verbundenen Videoordner – wird hier nicht verändert."
        >
          <template #prepend>
            <q-icon name="mdi-folder-play-outline" />
          </template>
        </q-input>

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
          clearable
          label="YouTube URL or ID"
        >
          <template #prepend>
            <q-icon name="mdi-youtube" />
          </template>
        </q-input>

        <q-input
          v-if="dialogYoutubeId"
          :model-value="`https://www.youtube.com/watch?v=${dialogYoutubeId}`"
          outlined
          dense
          readonly
          label="Online-Pfad"
        >
          <template #prepend>
            <q-icon name="mdi-link-variant" />
          </template>
        </q-input>

        <div
          v-if="dialogYoutubeId"
          class="edit-video__preview"
        >
          <img
            :src="`https://i.ytimg.com/vi/${dialogYoutubeId}/hqdefault.jpg`"
            alt="YouTube-Vorschau"
          >
        </div>

        <q-input
          v-model="videoForm.description"
          outlined
          dense
          label="Description"
          hint="z. B. Yin Yoga, Grounding Practice, HIIT, cat cow usw."
        />

        <div class="row q-gutter-md items-start">
          <q-input
            v-model="videoForm.duration"
            outlined
            dense
            label="Duration"
            hint="z. B. 10m, 45m oder 1h 15m"
            class="col"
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
            class="col"
          />
        </div>

        <q-select
          v-model="videoForm.category"
          outlined
          dense
          label="Category"
          :options="categoryOptions"
        />

        <q-select
          v-model="videoForm.tags"
          outlined
          dense
          multiple
          use-input
          use-chips
          new-value-mode="add-unique"
          input-debounce="0"
          label="Tags"
          hint="Select existing tags or type a new one and press Enter"
          :options="tagOptions"
          @filter="filterTagOptions"
          @update:model-value="resetTagOptions"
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

  <!-- Gemeinsames Fortschritts-Menü (nur Dialog, Trigger sind die Zeilen) -->
  <SkillProgressDialog
    ref="skillProgressDialog"
    hide-trigger
  />
</template>

<script setup>
// region IMPORTS

import {computed, onMounted, reactive, ref, watch} from 'vue'
import {Notify, useQuasar} from 'quasar'

import {useStoreVideoLibrary} from '@/stores/workout/storeVideoLibrary'
import {useStoreWorkouts} from '@/stores/workout/storeWorkouts'
import {useStoreWorkoutStatistics} from '@/stores/workout/storeWorkoutStatistics'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'

import {extractYouTubeId} from '@/utils/youtube'
import {fileSystemService} from '@/services/files/fileSystemService'
import {videoCategories} from '@/data/workout/videoCategories'
import {
  getVideoFiles,
  createVideoFileIndex,
  findMatchingVideoFile
} from '@/utils/localFileSystem'
import {useLocalFileAccessStore} from '@/stores/localFiles/localFileAccessStore'
import {formatVideoDuration, formatDurationInput, parseDuration} from '@/utils/timeUtils'

import VideoLibraryFilterToolbar from "@/components/video-library/VideoLibraryFilterToolbar.vue";
import VideoTagChips from "@/components/video-library/VideoTagChips.vue";
import ImpactDot from '@/components/workout/ImpactDot.vue'
import SkillProgressDialog from '@/components/skilltree/SkillProgressDialog.vue'
import {videoMinutes} from '@/utils/skilltree/trackingRewards'

// endregion

const {activeVideoId} = defineProps({
  activeVideoId: {
    type: String,
    default: null
  }
})

const emit = defineEmits(['select-video'])

// region VARIABLES
// framework
const $q = useQuasar()

// stores
const storeVideoLibrary = useStoreVideoLibrary()

// Workout-Impact pro Video: Klick zykelt low → medium → high.
const IMPACT_CYCLE = ['low', 'medium', 'high']

function cycleVideoImpact(video) {
  if (!video?.id) {
    return
  }

  const current = IMPACT_CYCLE.includes(video.impact) ? video.impact : 'medium'
  const next = IMPACT_CYCLE[
    (IMPACT_CYCLE.indexOf(current) + 1) % IMPACT_CYCLE.length
  ]

  storeVideoLibrary.updateVideo({id: video.id, impact: next})
}
const storeWorkouts = useStoreWorkouts()
const storeWorkoutStatistics = useStoreWorkoutStatistics()
const skillTreeSettingsStore = useSkillTreeSettingsStore()

const skillProgressDialog = ref(null)
const trackCharacterPoints = computed(
  () => skillTreeSettingsStore.trackCharacterPoints !== false
)
const localFiles = useLocalFileAccessStore()

// ref
const search = ref('')

/**
 * videoLibrary object computed to change based on filters
 * @type {ComputedRef<*[]>}
 */
const videoLibrary = computed(() => {
  // Quasar's clearable input emits null when cleared.
  const rawQuery = String(search.value ?? '')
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
  const { min, max } = storeVideoLibrary.durationRange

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

  // Safety net: der Store räumt Duplikate bereits auf, hier wird
  // zusätzlich über die youtubeId (stabile Video-Identität) entdoppelt.
  const uniqueVideos = []
  const seenKeys = new Set()
  for (const video of videos) {
    const youtubeId = String(video.youtubeId ?? '').trim().toLowerCase()
    const key = youtubeId
      ? `yt:${youtubeId}`
      : video.id || (video.name + (video.duration ?? '') + (video.category ?? ''))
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
const supportsFileSystemAccess = fileSystemService.isSupported()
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
  tags: []
})

const categoryOptions = videoCategories

// Eintrag, der gerade bearbeitet wird (für Pfad-Anzeige im Dialog).
const editingVideo = computed(
  () => storeVideoLibrary.videos.find(
    video => video.id === editingVideoId.value
  ) || null
)

const dialogYoutubeId = computed(
  () => extractYouTubeId(videoForm.youtubeId)
)

const typeOptions = [
  { label: 'Bits', value: 'bit' },
  { label: 'Shorts', value: 'short' },
  { label: 'Videos', value: 'video' }
]

// Tags already used anywhere in the library (case-insensitive, sorted).
const existingTags = computed(() => {
  const tags = new Map()

  for (const video of storeVideoLibrary.videos) {
    for (const tag of video.tags ?? []) {
      const label = String(tag ?? '').trim()

      if (!label) {
        continue
      }

      const key = label.toLowerCase()

      if (!tags.has(key)) {
        tags.set(key, label)
      }
    }
  }

  return [...tags.values()].sort(
    (a, b) => a.localeCompare(b)
  )
})

const tagOptions = ref([...existingTags.value])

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
/**
 * Loads the saved video folder and prepares the first local video for playback.
 */
onMounted(async () => {
  await localFiles.init()

  if (!localFiles.supported) {
    return
  }

  const directoryHandle = localFiles.videoHandle

  if (!directoryHandle) {
    return
  }

  savedDirectoryHandle.value = directoryHandle

  const hasPermission = await localFiles.refreshPermission('video')

  needsDirectoryPermission.value = !hasPermission

  await refreshLocalAvailability()
})

// Der zentrale Offline-Hub kann den Ordner auch außerhalb dieser Seite
// verbinden/trennen. Dann Status nachziehen; das Auto-Matching macht
// der Video-Library-Store zentral.
watch(
  () => localFiles.revision,
  () => {
    savedDirectoryHandle.value = localFiles.videoHandle
    needsDirectoryPermission.value =
      Boolean(localFiles.videoHandle) && !localFiles.videoConnected

    if (localFiles.videoConnected) {
      void refreshLocalAvailability()
    }
  }
)
// endregion

// region FUNCTIONS
function selectVideo(video) {
  emit('select-video', video)
}

function trackVideo(video) {
  // Charakterpunkte an: gemeinsames Fortschritts-Menü (Duration vorbelegt).
  if (trackCharacterPoints.value && skillProgressDialog.value) {
    skillProgressDialog.value.openWithPreset({
      kind: 'duration',
      domain: video?.trainingType === 'knowledge' ? 'knowledge' : 'workout',
      minutes: videoMinutes(video?.duration),
      estimatedMinutes: !(Number(video?.duration) > 0),
      category: videoCategories.includes(video?.category)
        ? video.category
        : undefined
    })

    return
  }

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
  if (!localFiles.supported) {
    Notify.create({
      type: 'negative',
      message: 'Your browser does not support local folder access.'
    })
    return
  }

  try {
    const connected = await localFiles.connect('video', {forcePick: true})

    if (!connected) {
      return
    }

    const directoryHandle = localFiles.videoHandle

    savedDirectoryHandle.value = directoryHandle
    needsDirectoryPermission.value = false

    await refreshLocalAvailability()

    Notify.create({
      type: 'positive',
      message: `Connected: ${directoryHandle.name}`
    })
  } catch (error) {
    console.error(error)

    Notify.create({
      type: 'negative',
      message: 'Could not access the selected folder.'
    })
  }
}

// Requests access to the previously connected local video folder.
async function reconnectLocalFolder() {
  if (!localFiles.videoHandle) {
    return
  }

  try {
    const connected = await localFiles.connect('video')

    if (!connected) {
      return
    }

    savedDirectoryHandle.value = localFiles.videoHandle
    needsDirectoryPermission.value = false

    await refreshLocalAvailability()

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
    const hasPermission = await localFiles.refreshPermission('video')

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
  resetTagOptions()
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
  videoForm.tags = Array.isArray(video.tags)
    ? [...video.tags]
    : []

  resetTagOptions()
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
  videoForm.tags = []
}

function resetTagOptions() {
  const selectedTags = new Set(
    videoForm.tags.map(tag => String(tag).toLowerCase())
  )

  tagOptions.value = existingTags.value.filter(
    tag => !selectedTags.has(tag.toLowerCase())
  )
}

function filterTagOptions(value, update) {
  const query = String(value ?? '').trim().toLowerCase()
  const selectedTags = new Set(
    videoForm.tags.map(tag => String(tag).toLowerCase())
  )

  update(() => {
    tagOptions.value = existingTags.value.filter(tag => {
      const label = tag.toLowerCase()

      return (
        !selectedTags.has(label) &&
        (!query || label.includes(query))
      )
    })
  })
}

function normalizeTags(tags) {
  const seen = new Set()

  return (Array.isArray(tags) ? tags : [])
    .map(tag => String(tag ?? '').trim())
    .filter(tag => {
      if (!tag) {
        return false
      }

      const key = tag.toLowerCase()

      if (seen.has(key)) {
        return false
      }

      seen.add(key)
      return true
    })
}

function saveVideo() {
  const youtubeId = extractYouTubeId(videoForm.youtubeId)
  const tags = normalizeTags(videoForm.tags)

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
      type: videoForm.type,
      tags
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
      repetitions: 1,
      tags
    })

    Notify.create({
      type: 'positive',
      message: 'Video added to library.'
    })
  }

  closeVideoDialog()
}

function isLocalVideoAvailable(video) {
  return storeVideoLibrary.isLocalVideoAvailable(video)
}

async function refreshLocalAvailability() {
  await storeVideoLibrary.refreshLocalAvailability(savedDirectoryHandle.value || null)
}

// endregion
</script>

<style lang="scss">
.video-meta-overline {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 9px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  opacity: 0.6;
  line-height: 1.1;
  margin-bottom: 2px;
}

.video-meta-overline__category {
  font-weight: 400;
}

.video-meta-overline--active {
  opacity: 1;
}

.video-meta-overline--active .video-meta-overline__category {
  color: var(--q-primary);
}

.video-item-active-secondary .video-meta-overline {
  opacity: 0.9;
}

.video-item-active-secondary .video-meta-overline--active {
  opacity: 1;
}

// ...
.library-btn {
  border: 0 !important;
}

// Vorschau im Edit-Dialog (YouTube-Thumbnail).
.edit-video__preview {
  overflow: hidden;
  aspect-ratio: 16 / 9;
  border-radius: 12px;
  background: #000;
}

.edit-video__preview img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

// VIDEO ITEM
// Aktiver Eintrag: dunkler Farbverlauf wie im AudioPlayer, aber deutlich
// abgedunkelt, damit weiße Schrift gut lesbar bleibt.
.video-item-active-secondary {
  background: linear-gradient(
    355deg,
    color-mix(in srgb, var(--q-primary) 60%, black),
    color-mix(in srgb, var(--q-primary) 30%, black)
  );
  color: white;
}

.video-item-active-secondary .q-item__label {
  color: white;
}

.video-item-active-secondary .q-item__label--caption {
  color: rgba(255, 255, 255, 0.7) !important;
}

.body--dark .video-item-active-secondary .q-item__label--caption {
  color: rgba(255, 255, 255, 0.7) !important;
}

.q-item:not(.video-item-active-secondary) .q-item__label--caption {
  color: rgba(0, 0, 0, 0.54) !important;
}

.body--dark .q-item:not(.video-item-active-secondary) .q-item__label--caption {
  color: rgba(255, 255, 255, 0.7) !important;
}

.video-item-active-secondary .library-btn {
  color: white;
}

.offline-icon-active {
  color: var(--q-primary);
  filter: brightness(0.7);
}

body.body--dark .offline-icon-active {
  filter: brightness(1.4);
}
</style>
