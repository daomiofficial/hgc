<template>
  <q-dialog
    :model-value="modelValue"
    @update:model-value="value => emit('update:modelValue', value)"
  >
    <q-card class="content-node-dialog">
      <q-card-section class="content-node-dialog__header">
        <div class="content-node-dialog__title">
          Inhalt bearbeiten
        </div>

        <q-btn
          class="toolbar-btn"
          flat
          round
          dense
          icon="close"
          aria-label="Schließen"
          @click="close"
        />
      </q-card-section>

      <q-separator />

      <q-card-section class="content-node-dialog__body">
        <div class="content-node-dialog__hint">
          Nur der gewählte Typ wird auf dem Node angezeigt. Die anderen
          Felder bleiben gespeichert.
        </div>

        <!-- BILD -->
        <div
          class="content-node-dialog__section"
          :class="{'content-node-dialog__section--active': form.contentType === 'image'}"
        >
          <div class="content-node-dialog__section-head">
            <q-radio v-model="form.contentType" val="image" dense />
            <q-icon name="mdi-image-outline" size="18px" />
            <span>Bild</span>
          </div>

          <div class="content-node-dialog__section-body">
            <q-input
              v-model="form.imageUrl"
              outlined
              dense
              clearable
              label="Bild-URL"
              placeholder="https://…"
            />

            <div class="row items-center q-gutter-sm q-mt-sm">
              <q-file
                v-model="imageFile"
                class="col"
                outlined
                dense
                clearable
                accept="image/*"
                label="Oder Bild hochladen"
                @update:model-value="handleImageUpload"
              />
            </div>

            <div
              v-if="form.imageUrl"
              class="content-node-dialog__preview"
            >
              <img :src="form.imageUrl" alt="" />
            </div>
          </div>
        </div>

        <!-- MUSIK -->
        <div
          class="content-node-dialog__section"
          :class="{'content-node-dialog__section--active': form.contentType === 'music'}"
        >
          <div class="content-node-dialog__section-head">
            <q-radio v-model="form.contentType" val="music" dense />
            <q-icon name="mdi-music-note" size="18px" />
            <span>Musik</span>
          </div>

          <div class="content-node-dialog__section-body">
            <q-select
              v-model="form.musicTrackId"
              :options="filteredTrackOptions"
              option-label="label"
              option-value="value"
              emit-value
              map-options
              outlined
              dense
              use-input
              input-debounce="0"
              label="Song aus der Musikbibliothek"
              @filter="handleTrackFilter"
            >
              <template #option="scope">
                <q-item v-bind="scope.itemProps">
                  <q-item-section>
                    <q-item-label>{{ scope.opt.label }}</q-item-label>
                    <q-item-label caption>
                      {{ scope.opt.caption }}
                    </q-item-label>
                  </q-item-section>
                </q-item>
              </template>
            </q-select>

            <div
              v-if="trackOptions.length === 0"
              class="content-node-dialog__hint q-mt-sm"
            >
              Noch keine Tracks in der Musikbibliothek. Verbinde dort zuerst
              deinen Musikordner.
            </div>
          </div>
        </div>

        <!-- VIDEO -->
        <div
          class="content-node-dialog__section"
          :class="{'content-node-dialog__section--active': form.contentType === 'video'}"
        >
          <div class="content-node-dialog__section-head">
            <q-radio v-model="form.contentType" val="video" dense />
            <q-icon name="mdi-play-circle-outline" size="18px" />
            <span>Video</span>
          </div>

          <div class="content-node-dialog__section-body">
            <q-btn-toggle
              v-model="form.videoSource"
              :options="videoSourceOptions"
              spread
              no-caps
              unelevated
              toggle-color="primary"
              class="content-node-dialog__toggle"
            />

            <q-input
              v-if="form.videoSource === 'youtube'"
              v-model="form.videoUrl"
              class="q-mt-sm"
              outlined
              dense
              clearable
              label="YouTube-Link oder Video-ID"
              placeholder="https://youtube.com/watch?v=…"
            />

            <q-select
              v-else
              v-model="form.videoId"
              class="q-mt-sm"
              :options="videoOptions"
              option-label="label"
              option-value="value"
              emit-value
              map-options
              outlined
              dense
              label="Video aus der Bibliothek"
            />

            <div class="content-node-dialog__hint q-mt-sm">
              Beide Felder bleiben gespeichert; der Schalter bestimmt, welches
              Video auf dem Node erscheint.
            </div>
          </div>
        </div>

        <!-- LINK -->
        <div
          class="content-node-dialog__section"
          :class="{'content-node-dialog__section--active': form.contentType === 'link'}"
        >
          <div class="content-node-dialog__section-head">
            <q-radio v-model="form.contentType" val="link" dense />
            <q-icon name="mdi-link-variant" size="18px" />
            <span>Link</span>
          </div>

          <div class="content-node-dialog__section-body">
            <q-input
              v-model="form.linkUrl"
              outlined
              dense
              clearable
              label="URL"
              placeholder="https://…"
            />

            <q-input
              v-model="form.linkTitle"
              class="q-mt-sm"
              outlined
              dense
              clearable
              label="Titel (optional)"
            />
          </div>
        </div>
      </q-card-section>

      <q-separator />

      <q-card-actions align="right">
        <q-btn
          class="toolbar-btn"
          flat
          no-caps
          label="Abbrechen"
          @click="close"
        />

        <q-btn
          color="primary"
          no-caps
          label="Fertig"
          @click="save"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {computed, reactive, ref, watch} from 'vue'
import {useStoreMusicLibrary} from '@/stores/music/storeMusicLibrary'
import {useStoreVideoLibrary} from '@/stores/workout/storeVideoLibrary'
import {readImageFileAsDataUrl} from '@/utils/imageUtils'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  data: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['update:modelValue', 'save'])

const musicStore = useStoreMusicLibrary()
const videoStore = useStoreVideoLibrary()

const form = reactive({
  contentType: 'image',
  imageUrl: '',
  musicTrackId: '',
  videoSource: 'youtube',
  videoUrl: '',
  videoId: '',
  linkUrl: '',
  linkTitle: ''
})

const imageFile = ref(null)
const trackFilter = ref('')
const imageError = ref('')

const videoSourceOptions = [
  {label: 'YouTube', value: 'youtube'},
  {label: 'Lokal', value: 'local'}
]

const trackOptions = computed(() =>
  (musicStore.tracks ?? [])
    .filter(track => !track.missing)
    .map(track => ({
      label: track.title || track.fileName || 'Track',
      value: track.id,
      caption: [track.artist, track.album].filter(Boolean).join(' · ')
    }))
    .sort((a, b) => a.label.localeCompare(b.label))
)

const filteredTrackOptions = computed(() => {
  const query = trackFilter.value.trim().toLowerCase()

  if (!query) {
    return trackOptions.value
  }

  return trackOptions.value.filter(option =>
    option.label.toLowerCase().includes(query) ||
    option.caption.toLowerCase().includes(query)
  )
})

const videoOptions = computed(() =>
  (videoStore.videos ?? [])
    .map(video => ({
      label: video.name || video.originalTitle || 'Video',
      value: video.id
    }))
    .sort((a, b) => a.label.localeCompare(b.label))
)

function handleTrackFilter(value, update) {
  trackFilter.value = value
  update()
}

function copyFromData(data) {
  form.contentType = ['image', 'music', 'video', 'link'].includes(data?.contentType)
    ? data.contentType
    : 'image'
  form.imageUrl = String(data?.imageUrl || '')
  form.musicTrackId = String(data?.musicTrackId || '')
  form.videoSource = data?.videoSource === 'local' ? 'local' : 'youtube'
  form.videoUrl = String(data?.videoUrl || '')
  form.videoId = String(data?.videoId || '')
  form.linkUrl = String(data?.linkUrl || '')
  form.linkTitle = String(data?.linkTitle || '')

  imageFile.value = null
  imageError.value = ''
  trackFilter.value = ''
}

watch(
  () => props.modelValue,
  visible => {
    if (visible) {
      copyFromData(props.data)
    }
  },
  {immediate: true}
)

async function handleImageUpload(file) {
  if (!file) {
    return
  }

  imageError.value = ''

  try {
    form.imageUrl = await readImageFileAsDataUrl(file, {
      maxDimension: 640,
      quality: 0.84
    })
  } catch (error) {
    imageError.value = error?.message || 'Bild konnte nicht geladen werden.'
  } finally {
    imageFile.value = null
  }
}

function normalizeUrl(value) {
  const trimmed = String(value || '').trim()

  if (!trimmed) {
    return ''
  }

  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
}

function save() {
  emit('save', {
    contentType: form.contentType,
    imageUrl: form.imageUrl.trim(),
    musicTrackId: form.musicTrackId,
    videoSource: form.videoSource === 'local' ? 'local' : 'youtube',
    videoUrl: form.videoUrl.trim(),
    videoId: form.videoId,
    linkUrl: normalizeUrl(form.linkUrl),
    linkTitle: form.linkTitle.trim()
  })

  emit('update:modelValue', false)
}

function close() {
  emit('update:modelValue', false)
}
</script>

<style scoped lang="scss">
.content-node-dialog {
  width: 100%;
  max-width: 560px;
}

.content-node-dialog__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.content-node-dialog__title {
  font-size: 18px;
  font-weight: 700;
}

.content-node-dialog__body {
  max-height: min(70vh, 640px);
  overflow-y: auto;
}

.content-node-dialog__hint {
  font-size: 11px;
  line-height: 1.4;
  opacity: 0.65;
}

.content-node-dialog__section {
  margin-top: 12px;
  padding: 10px 12px;

  border: 1px solid rgba(0, 0, 0, 0.12);
  border-radius: 12px;

  transition: border-color 0.15s ease, background 0.15s ease;
}

.content-node-dialog__section--active {
  border-color: color-mix(in srgb, var(--q-primary) 55%, transparent);
  background: color-mix(in srgb, var(--q-primary) 6%, transparent);
}

.content-node-dialog__section-head {
  display: flex;
  align-items: center;
  gap: 8px;

  font-weight: 600;
}

.content-node-dialog__section-body {
  margin-top: 8px;
}

.content-node-dialog__toggle {
  border-radius: 8px;
}

.content-node-dialog__preview {
  margin-top: 8px;
  overflow: hidden;

  border-radius: 8px;

  img {
    display: block;

    width: 100%;
    max-height: 160px;
    object-fit: cover;
  }
}

body.body--dark .content-node-dialog__section {
  border-color: rgba(255, 255, 255, 0.14);
}
</style>
