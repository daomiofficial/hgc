<template>
  <q-dialog v-model="dialogVisible">
    <q-card style="width: 700px; max-width: 90vw;">
      <!-- HEADER -->
      <q-card-section class="row items-center">
        <div class="text-h6">
          Manage Video Library
        </div>

        <q-space />

        <q-btn
          flat
          round
          dense
          icon="close"
          @click="dialogVisible = false"
        />
      </q-card-section>

      <q-separator />

      <!-- TOOLBAR -->
      <q-card-section class="row items-center q-gutter-sm">
        <q-input
          v-model="search"
          outlined
          dense
          clearable
          placeholder="Search videos..."
          class="col"
          @clear="search = ''"
        >
          <template #prepend>
            <q-icon name="search" />
          </template>
        </q-input>

        <q-btn
          color="primary"
          icon="add"
          label="Add Video"
          @click="openAddDialog"
        />
      </q-card-section>

      <!-- VIDEO LIST -->
      <q-card-section class="q-pt-none">
        <q-list
          bordered
          separator
          style="max-height: 50vh"
          class="scroll"
        >
          <q-item
            v-for="video in filteredVideos"
            :key="video.id"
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
    </q-card>
  </q-dialog>

  <!-- ADD / EDIT VIDEO -->
  <q-dialog v-model="videoDialogVisible">
    <q-card style="width: 500px; max-width: 90vw;">
      <q-card-section class="row items-center">
        <div class="text-h6">
          {{ editingVideo ? 'Edit Video' : 'Add Video' }}
        </div>

        <q-space />

        <q-btn
          flat
          round
          dense
          icon="close"
          @click="closeVideoDialog"
        />
      </q-card-section>

      <q-separator />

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
          <q-icon name="warning" class="q-mr-sm" />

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
import { computed, reactive, ref } from 'vue'
import { Notify } from 'quasar'
import { useStoreVideoLibrary } from '@/stores/workout/storeVideoLibrary'
import { useStoreWorkoutTemplates } from '@/stores/workout/storeWorkoutTemplates'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits([
  'update:modelValue'
])

const storeVideoLibrary = useStoreVideoLibrary()
const storeWorkoutTemplates = useStoreWorkoutTemplates()

const search = ref('')

const videoDialogVisible = ref(false)
const editingVideo = ref(null)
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

const videoForm = reactive({
  name: '',
  youtubeId: '',
  category: 'Mixed'
})

const dialogVisible = computed({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value)
})

const filteredVideos = computed(() => {
  const query = search.value.trim().toLowerCase()

  if (!query) {
    return storeVideoLibrary.videos
  }

  const youtubeId = extractYouTubeId(search.value)

  // Fallback: find an 11-character YouTube ID anywhere in the search text
  const partialYoutubeId =
    search.value.match(/[a-zA-Z0-9_-]{11}/)?.[0] ?? null

  return storeVideoLibrary.videos.filter(video =>
    video.name.toLowerCase().includes(query) ||
    video.category.toLowerCase().includes(query) ||
    video.youtubeId.toLowerCase().includes(query) ||
    (
      youtubeId &&
      video.youtubeId.toLowerCase() === youtubeId.toLowerCase()
    ) ||
    (
      partialYoutubeId &&
      video.youtubeId.toLowerCase() === partialYoutubeId.toLowerCase()
    )
  )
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
  editingVideo.value = null

  videoForm.name = ''
  videoForm.youtubeId = ''
  videoForm.category = 'Mixed'

  videoDialogVisible.value = true
}

function openEditDialog(video) {
  // Create a copy so the original library entry
  // is not changed while editing.
  editingVideo.value = {
    ...video
  }

  videoForm.name = video.name
  videoForm.youtubeId = video.youtubeId
  videoForm.category = video.category

  videoDialogVisible.value = true
}

function closeVideoDialog() {
  videoDialogVisible.value = false
  editingVideo.value = null
}

function extractYouTubeId(value) {
  const input = value.trim()

  // Direct YouTube ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(input)) {
    return input
  }

  try {
    const url = new URL(
      input.startsWith('http')
        ? input
        : `https://${input}`
    )

    const hostname = url.hostname.toLowerCase()

    // youtu.be/VIDEO_ID
    if (hostname === 'youtu.be') {
      return url.pathname
      .split('/')
      .filter(Boolean)[0] || null
    }

    // youtube.com/...
    if (
      hostname === 'youtube.com' ||
      hostname === 'www.youtube.com' ||
      hostname === 'm.youtube.com'
    ) {
      // ?v=VIDEO_ID
      const videoId = url.searchParams.get('v')

      if (videoId) {
        return videoId
      }

      // /shorts/VIDEO_ID
      // /embed/VIDEO_ID
      // /live/VIDEO_ID
      const pathParts = url.pathname
      .split('/')
      .filter(Boolean)

      const supportedPaths = [
        'shorts',
        'embed',
        'live'
      ]

      if (
        supportedPaths.includes(pathParts[0])
      ) {
        return pathParts[1] || null
      }
    }
  } catch {
    return null
  }

  return null
}

function saveVideo() {
  const youtubeId = extractYouTubeId(
    videoForm.youtubeId
  )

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
      video.id !== editingVideo.value?.id
  )

  if (existingVideo) {
    Notify.create({
      type: 'warning',
      message: 'This video is already in your library.'
    })
    return
  }

  if (editingVideo.value) {
    storeVideoLibrary.updateVideo({
      ...editingVideo.value,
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
</script>
