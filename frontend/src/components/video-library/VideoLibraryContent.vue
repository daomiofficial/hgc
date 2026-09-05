<template>
  <!-- TOOLBAR -->
  <q-card-section class="row items-center q-gutter-sm">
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

    <q-btn
      color="primary"
      icon="add"
      label="Add Video"
      @click="openAddDialog"
    />
  </q-card-section>

  <!-- VIDEOS (LIST) -->
  <q-card-section class="q-pt-none">
    <q-list
      :key="$q.dark.isActive"
      bordered
      separator
      style="max-height: 50vh"
      class="scroll"
    >
      <q-item
        v-for="video in filteredVideos"
        :key="video.id"
        clickable
        :active="video.youtubeId === activeVideoId"
        active-class="bg-primary"
        @click="selectVideo(video)"
      >
        <q-item-section>
          <q-item-label>
            {{ video.name }}
          </q-item-label>

          <q-item-label caption>
            {{ video.category }}
            ·
            {{ video.youtubeId }}
          </q-item-label>
        </q-item-section>

        <q-item-section side>
          <div class="row q-gutter-xs">
            <q-btn
              flat
              round
              dense
              class="library-btn"
              icon="edit"
              @click="openEditDialog(video)"
            >
              <q-tooltip>
                Edit video
              </q-tooltip>
            </q-btn>

            <q-btn
              flat
              round
              dense
              class="library-btn"
              icon="delete"
              @click="confirmDeleteVideo(video)"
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
  </q-card-section>

  <!-- ------- -->
  <!-- DIALOGS -->
  <!-- ------- -->

  <!-- ADD / EDIT VIDEO -->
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
          label="Name"
        />

        <q-input
          v-model="videoForm.youtubeId"
          outlined
          label="YouTube URL or ID"
          hint="Paste a YouTube link or video ID"
        />

        <q-select
          v-model="videoForm.category"
          outlined
          label="Category"
          :options="categoryOptions"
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

  <!-- DELETE CONFIRMATION -->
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
          {{ deleteUsageCount === 1 ? 'template' : 'templates' }}.
          Existing templates will not be changed.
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
</template>

<script setup>
// region IMPORTS
import {computed, reactive, ref} from 'vue'
import {Notify} from 'quasar'
import {useStoreVideoLibrary} from '@/stores/workout/storeVideoLibrary'
import {useStoreWorkoutTemplates} from '@/stores/workout/storeWorkoutTemplates'
import {extractYouTubeId} from '@/utils/youtube'
// endregion

const props = defineProps({
  activeVideoId: {
    type: String,
    default: null
  }
})

const emit = defineEmits(['select-video'])

function selectVideo(video) {
  emit('select-video', video)
}

// region VARIABLES
// stores
const storeVideoLibrary = useStoreVideoLibrary()
const storeWorkoutTemplates = useStoreWorkoutTemplates()

// ref
const search = ref('')

// indicators
const videoDialogVisible = ref(false)
const editingVideoId = ref(null)
const deleteDialogVisible = ref(false)
const videoToDelete = ref(null)

const categoryOptions = [
  'Mixed',
  'Calisthenics',
  'Yoga',
  'Breathwork',
  'Meditation',
  'Music'
]

// input object for adding video to library
const videoForm = reactive({
  name: '',
  youtubeId: '',
  category: 'Mixed'
})

// videos object computed to change based on search input field
const filteredVideos = computed(() => {
  const query = search.value.trim().toLowerCase()

  if (!query) {
    return storeVideoLibrary.videos
  }

  const youtubeId = extractYouTubeId(search.value)?.toLowerCase()

  return storeVideoLibrary.videos.filter(video => {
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
})

const deleteUsageCount = computed(() => {
  if (!videoToDelete.value) {
    return 0
  }

  const youtubeId = videoToDelete.value.youtubeId

  return storeWorkoutTemplates.templates.filter(template =>
    template.playlist?.some(video =>
      video.youtubeId === youtubeId
    )
  ).length
})
// endregion

// region FUNCTIONS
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

function openAddDialog() {
  editingVideoId.value = null
  resetVideoForm()
  videoDialogVisible.value = true
}

function openEditDialog(video) {
  editingVideoId.value = video.id

  videoForm.name = video.name
  videoForm.youtubeId = video.youtubeId
  videoForm.category = video.category

  videoDialogVisible.value = true
}

function closeVideoDialog() {
  videoDialogVisible.value = false
  editingVideoId.value = null
  resetVideoForm()
}

function resetVideoForm() {
  videoForm.name = ''
  videoForm.youtubeId = ''
  videoForm.category = 'Mixed'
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
      youtubeId,
      category: videoForm.category
    })

    Notify.create({
      type: 'positive',
      message: 'Video updated successfully.'
    })
  } else {
    storeVideoLibrary.addVideo({
      name: videoForm.name.trim(),
      youtubeId,
      category: videoForm.category,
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
.library-btn {
  border: 0 !important;
}
</style>
