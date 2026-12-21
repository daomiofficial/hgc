<template>
  <q-dialog
    :model-value="modelValue"
    @update:model-value="setOpen"
  >
    <q-card
      class="edit-track"
      @keydown.enter="handleDialogEnter"
    >
      <q-card-section class="row items-center q-pb-none">
        <div class="text-h6">
          {{ isAdd ? $t('musicEdit.addTitle') : $t('musicEdit.title') }}
        </div>

        <q-space />

        <q-btn
          flat
          round
          dense
          icon="close"
          class="toolbar-btn"
          :aria-label="$t('global.label.close')"
          v-close-popup
        />
      </q-card-section>

      <q-separator class="q-mt-sm" />

      <q-card-section class="edit-track__body">
        <div class="edit-track__top">
          <div>
            <div class="edit-track__url-row">
              <div class="edit-track__thumb-row">
                <img
                  v-if="thumbnailUrl"
                  :src="thumbnailUrl"
                  :alt="$t('musicEdit.youtubeThumbAlt')"
                >
                <q-icon
                  v-else
                  name="mdi-youtube"
                  size="16px"
                  class="edit-track__thumb-placeholder"
                />
                <q-icon
                  v-if="youtubeId"
                  name="mdi-check-circle"
                  size="12px"
                  color="positive"
                  class="edit-track__thumb-status"
                />
                <q-icon
                  v-else-if="urlValue.trim()"
                  name="mdi-close-circle"
                  size="12px"
                  color="negative"
                  class="edit-track__thumb-status"
                />
              </div>

              <q-input
                v-model="form.youtube"
                outlined
                dense
                hide-bottom-space
                clearable
                class="col"
                :label="$t('musicLibrary.youtubeVideoUrl')"
                placeholder="https://www.youtube.com/watch?v=…"
              >
                <template #prepend>
                  <q-icon name="mdi-youtube" />
                </template>
              </q-input>

              <q-btn
                v-if="isAdd"
                round
                dense
                unelevated
                color="primary"
                icon="mdi-plus"
                :aria-label="$t('musicLibrary.addVideoAria')"
                :disable="!youtubeId"
                @click="submitAdd"
              />
            </div>

            <div
              v-if="playlistDetected"
              class="text-caption text-orange-8 q-mt-xs"
            >
              {{ $t('musicLibrary.playlistInVideoField') }}
            </div>
            <div
              v-else-if="urlInvalid"
              class="text-caption text-negative q-mt-xs"
            >
              {{ isAdd ? $t('musicLibrary.invalidVideoUrl') : $t('musicEdit.invalidYoutube') }}
            </div>
            <div
              v-else-if="isAdd && youtubeId"
              class="text-caption text-positive q-mt-xs"
            >
              {{ $t('musicLibrary.videoRecognized', {id: youtubeId}) }}
            </div>
          </div>
        </div>

        <!-- Rest des Eintrags: standardmäßig eingeklappt. -->
        <q-expansion-item
          v-model="detailsOpen"
          dense
          class="edit-track__details"
          :label="$t('musicEdit.details')"
        >
          <div class="edit-track__details-body">
            <q-input
              v-if="isEdit && fileWriteCapable"
              v-model="form.fileName"
              outlined
              dense
              hide-bottom-space
              :label="$t('musicEdit.fileName')"
              :disable="!form.writeFile"
              :error="Boolean(fileNameError)"
              :error-message="fileNameError"
            />

            <div
              v-else-if="isEdit && localPath"
              class="edit-track__path edit-track__path--readonly"
            >
              <q-icon name="mdi-folder-music-outline" />
              <span class="ellipsis">{{ track?.fileName }}</span>
            </div>

            <q-input
              v-model="form.title"
              outlined
              dense
              hide-bottom-space
              :label="$t('musicEdit.titleLabel')"
              maxlength="160"
            />

            <q-input
              v-model="form.artist"
              outlined
              dense
              hide-bottom-space
              :label="$t('musicEdit.artist')"
              maxlength="160"
            />

            <div
              v-if="isEdit"
              class="edit-track__section"
            >
              <div class="edit-track__caption">{{ $t('musicEdit.sources') }}</div>

              <div class="edit-track__source-group">
                <div class="edit-track__source-label">MP3</div>

                <div class="edit-track__source-body">
                  <q-input
                    :model-value="localPath"
                    outlined
                    dense
                    hide-bottom-space
                    readonly
                    :label="$t('musicEdit.local')"
                    :placeholder="$t('musicEdit.noLocalPath')"
                    class="edit-track__path edit-track__path--readonly"
                  >
                    <template #prepend>
                      <q-icon name="mdi-folder-music-outline" />
                    </template>
                  </q-input>
                </div>
              </div>

              <div class="edit-track__source-group">
                <div class="edit-track__source-label">Video</div>

                <div class="edit-track__source-body">
                  <!-- TODO: eigene lokale Videoquelle verknüpfen (FSA-Handle). -->
                  <q-input
                    model-value=""
                    outlined
                    dense
                    hide-bottom-space
                    readonly
                    disable
                    :label="$t('musicEdit.local')"
                    :placeholder="$t('musicEdit.notLinked')"
                    class="edit-track__path edit-track__path--readonly"
                  >
                    <template #prepend>
                      <q-icon name="mdi-file-video-outline" />
                    </template>
                  </q-input>
                </div>
              </div>
            </div>

            <div class="edit-track__section">
              <div class="edit-track__caption">{{ $t('musicEdit.rating') }}</div>

              <div class="row items-center no-wrap">
                <q-btn
                  v-for="star in 5"
                  :key="star"
                  dense
                  flat
                  round
                  size="sm"
                  class="toolbar-btn"
                  :icon="star <= form.rating ? 'mdi-star' : 'mdi-star-outline'"
                  :color="star <= form.rating ? 'primary' : 'grey-6'"
                  :aria-label="$t('musicEdit.starsAria', {star})"
                  @click="setRating(star)"
                />
              </div>
            </div>

            <div class="edit-track__section">
              <div class="edit-track__caption">{{ $t('musicEdit.file') }}</div>

              <template v-if="isEdit">
                <div
                  v-if="localPath"
                  class="edit-track__path edit-track__path--readonly"
                >
                  <q-icon name="mdi-folder-music-outline" />
                  <span class="ellipsis">{{ localPath }}</span>
                </div>

                <div
                  v-else
                  class="edit-track__path edit-track__path--readonly"
                >
                  <q-icon name="mdi-cloud-outline" />
                  <span class="ellipsis">{{ $t('musicEdit.noLocalEntry') }}</span>
                </div>
              </template>

              <q-select
                v-model="form.tags"
                :options="tagOptions"
                multiple
                use-chips
                use-input
                new-value-mode="add-unique"
                input-debounce="0"
                :label="$t('musicEdit.tags')"
                dense
                hide-bottom-space
                outlined
                options-dense
              />

              <q-select
                v-model="form.genres"
                :options="genreOptions"
                multiple
                use-chips
                use-input
                new-value-mode="add-unique"
                input-debounce="0"
                :label="$t('musicEdit.genre')"
                :hint="$t('musicEdit.genreHint')"
                dense
                outlined
                options-dense
              />

              <q-expansion-item
                v-if="isLocal && fileWriteCapable"
                dense
                class="edit-track__more"
                :label="$t('musicEdit.more')"
              >
                <div
                  v-if="form.writeFile && tagSpace"
                  class="edit-track__status text-grey-6"
                >
                  <template v-if="tagSpace.ok">
                    {{ $t('musicEdit.tagSpaceFree', {bytes: tagSpace.freeBytes}).split(String(tagSpace.freeBytes))[0] }}<strong>{{ tagSpace.freeBytes }} B</strong>
                    <span v-if="tagSpace.hasHgc"> {{ $t('musicEdit.tagSpaceHasHgc') }}</span>
                    <span v-if="tagSpace.freeBytes < 100"> {{ $t('musicEdit.tagSpaceLow') }}</span>
                  </template>
                  <template v-else>
                    {{ $t('musicEdit.tagNoReadable') }}
                  </template>
                </div>

                <div class="edit-track__status text-grey-6">
                  {{ $t('musicEdit.tagLimits') }}
                </div>
              </q-expansion-item>

              <div
                v-else-if="isLocal && !fileWriteCapable"
                class="edit-track__status text-grey-6"
              >
                {{ $t('musicEdit.tagDesktopOnly') }}
              </div>
            </div>
          </div>
        </q-expansion-item>
      </q-card-section>

      <q-separator />

      <q-card-actions class="edit-track__actions" align="right">
        <div
          v-if="isEdit && fileWriteCapable"
          class="edit-track__write-row"
        >
          <q-checkbox
            v-model="form.writeFile"
            dense
            :label="$t('musicEdit.writeFile')"
          />

          <q-icon
            name="mdi-information-outline"
            size="14px"
            class="edit-track__info"
          >
            <q-tooltip>
              {{ $t('musicEdit.writeInfo') }}
            </q-tooltip>
          </q-icon>
        </div>

        <q-space />

        <div
          v-if="!canSave"
          class="edit-track__hint text-caption text-negative"
        >
          {{ blockReason }}
        </div>

        <q-btn
          flat
          no-caps
          :label="$t('global.label.cancel')"
          class="toolbar-btn"
          v-close-popup
        />

        <div
          v-if="isEdit && fileWriteCapable && form.writeFile"
          class="edit-track__save-wrap"
        >
          <q-btn
            unelevated
            no-caps
            color="primary"
            :label="$t('global.label.save')"
            class="toolbar-btn"
            :disable="!canSave"
            @click="handleSave"
          />

          <q-tooltip max-width="320px">
            <div class="edit-track__summary">
              <div class="edit-track__summary-title">
                {{ $t('musicEdit.writtenTitle') }}
              </div>

              <div
                v-for="row in summary"
                :key="row.label"
                class="edit-track__summary-row"
              >
                <span class="edit-track__summary-label">{{ row.label }}</span>
                <span :class="{'edit-track__summary-changed': row.changed}">
                  {{ row.value }}
                </span>
              </div>
            </div>
          </q-tooltip>
        </div>

        <q-btn
          v-else
          unelevated
          no-caps
          color="primary"
          :label="$t('global.label.save')"
          class="toolbar-btn"
          :disable="!canSave"
          @click="handleSave"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {computed, reactive, ref, watch} from 'vue'
import {Notify} from 'quasar'
import {useI18n} from 'vue-i18n'

import {
  extractYouTubeId,
  extractYouTubePlaylistId
} from '@/utils/youtube'
import {submitOnEnter} from '@/utils/enterSubmit'

const {t} = useI18n()

const MAX_TAGS = 30

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },

  // 'add' = neuer Online-Eintrag, 'edit' = bestehenden Eintrag bearbeiten.
  mode: {
    type: String,
    default: 'edit',
    validator: value => ['add', 'edit'].includes(value)
  },

  // Der zu bearbeitende Eintrag (lokal oder Online-Library).
  track: {
    type: Object,
    default: null
  },

  // Alle vorhandenen Tags für Autocomplete.
  tagOptions: {
    type: Array,
    default: () => []
  },

  // Alle vorhandenen Genres für Autocomplete.
  genreOptions: {
    type: Array,
    default: () => []
  },

  // FSA-Schreiben möglich (Chromium-Desktop) und Datei vorhanden.
  writeCapable: {
    type: Boolean,
    default: false
  },

  // Freie Bytes im ID3-Tag (aus `inspectTrackTagSpace`), optional.
  tagSpace: {
    type: Object,
    default: null
  }
})

const emit = defineEmits([
  'update:modelValue',
  'save',
  'add-video'
])

const isEdit = computed(() => props.mode !== 'add')
const isAdd = computed(() => props.mode === 'add')

const form = reactive({
  title: '',
  artist: '',
  youtube: '',
  rating: 0,
  tags: [],
  genres: [],
  fileName: '',
  writeFile: true
})

const detailsOpen = ref(false)

const localPath = computed(
  () => props.track?.audio?.path || props.track?.path || ''
)

const isLocal = computed(() => Boolean(props.track?.audio) || Boolean(localPath.value))

const isMp3 = computed(() => /\.mp3$/i.test(
  String(props.track?.fileName || props.track?.path || '')
))

const fileWriteCapable = computed(
  () => isEdit.value && props.writeCapable && isLocal.value && isMp3.value
)

const canRename = computed(
  () => fileWriteCapable.value && Boolean(props.track?.fileName)
)

// `clearable` setzt den Wert auf `null` – daher überall als String lesen.
const titleValue = computed(() => String(form.title ?? ''))
const urlValue = computed(() => String(form.youtube ?? ''))

const youtubeId = computed(() => extractYouTubeId(urlValue.value))

const playlistDetected = computed(
  () => !youtubeId.value &&
    Boolean(extractYouTubePlaylistId(urlValue.value))
)

const urlInvalid = computed(
  () => Boolean(urlValue.value.trim()) && !youtubeId.value
)

const thumbnailUrl = computed(
  () => (youtubeId.value
    ? `https://i.ytimg.com/vi/${youtubeId.value}/hqdefault.jpg`
    : '')
)

const fileNameError = computed(() => {
  const track = props.track

  if (!track?.fileName) {
    return ''
  }

  const name = String(form.fileName ?? '').trim()

  if (name === track.fileName) {
    return ''
  }

  if (!name) {
    return t('musicEdit.errors.fileNameEmpty')
  }

  if (/[\\/:*?"<>|]/.test(name)) {
    return t('musicEdit.errors.invalidChars')
  }

  if (name.startsWith('.')) {
    return t('musicEdit.errors.fileNameDot')
  }

  const oldExtension = (track.fileName.match(/\.[^.]+$/) || [''])[0].toLowerCase()
  const nextExtension = (name.match(/\.[^.]+$/) || [''])[0].toLowerCase()

  if (oldExtension && nextExtension !== oldExtension) {
    return t('musicEdit.errors.extensionMustRemain', {ext: oldExtension})
  }

  return ''
})

const canSave = computed(() => {
  if (isAdd.value) {
    return Boolean(youtubeId.value)
  }

  return (
    !urlInvalid.value &&
    !fileNameError.value &&
    Boolean(titleValue.value.trim() || urlValue.value.trim())
  )
})

const blockReason = computed(() => {
  if (isAdd.value) {
    if (playlistDetected.value) {
      return t('musicLibrary.playlistInVideoField')
    }

    if (urlInvalid.value) {
      return t('musicEdit.errors.youtubeNotRecognized')
    }

    if (!youtubeId.value) {
      return t('musicEdit.errors.enterVideoUrl')
    }

    return ''
  }

  if (urlInvalid.value) {
    return t('musicEdit.errors.youtubeNotRecognized')
  }

  if (fileNameError.value) {
    return fileNameError.value
  }

  return t('musicEdit.errors.enterTitleOrUrl')
})

/*
 * Tooltip-Zusammenfassung am Speichern-Button (nur mit Schreib-Haken):
 * alle Werte von oben nach unten, Änderungen werden hervorgehoben.
 */
const summary = computed(() => {
  const track = props.track || {}
  const norm = value => String(value ?? '').trim()
  const rows = []

  const push = (label, next, before) => {
    const value = norm(next)

    rows.push({
      label,
      value: value || '—',
      changed: value !== norm(before)
    })
  }

  push(t('musicEdit.summaryFileName'), form.fileName, track.fileName)
  push(t('musicEdit.summaryTitle'), form.title, track.title)
  push(t('musicEdit.summaryArtist'), form.artist, track.artist)
  push(t('musicEdit.summaryMp3Online'), form.youtube, track.video?.url || track.youtubeId || '')
  push(t('musicEdit.summaryMp3Local'), localPath.value, localPath.value)
  push(t('musicEdit.summaryVideoOnline'), form.youtube, track.video?.url || track.youtubeId || '')
  push(t('musicEdit.summaryVideoLocal'), '', '')
  push(
    t('musicEdit.summaryRating'),
    form.rating ? `${form.rating}/5` : '—',
    track.rating ? `${track.rating}/5` : '—'
  )
  push(t('musicEdit.summaryTags'), form.tags.join(', '), (track.tags || []).join(', '))
  push(t('musicEdit.summaryGenre'), form.genres.join(', '), track.genre)

  return rows
})

function setRating(stars) {
  form.rating = form.rating === stars ? 0 : stars
}

function resetForm() {
  form.title = ''
  form.artist = ''
  form.youtube = ''
  form.rating = 0
  form.tags = []
  form.genres = []
  form.fileName = ''
  form.writeFile = false
}

function fillForm(track) {
  form.title = track?.title || ''
  form.artist = track?.artist || ''
  form.youtube = track?.video?.url || track?.video?.youtubeId ||
    track?.url || track?.youtubeId || ''
  form.rating = track?.rating || 0
  form.tags = [...(track?.tags || [])]
  form.genres = String(track?.genre || '')
    .split(',')
    .map(item => item.trim())
    .filter(Boolean)
  form.fileName = track?.fileName || ''
  form.writeFile = fileWriteCapable.value
}

watch(
  () => [props.modelValue, props.mode, props.track],
  ([open]) => {
    if (!open) {
      return
    }

    detailsOpen.value = false

    if (isAdd.value) {
      resetForm()
    } else {
      fillForm(props.track)
    }
  },
  {immediate: true}
)

// Schreib-Haken aus: Dateiname zurücksetzen, sonst blockiert der Fehler.
watch(
  () => form.writeFile,
  enabled => {
    if (!enabled) {
      form.fileName = props.track?.fileName || ''
    }
  }
)

function setOpen(value) {
  emit('update:modelValue', value)
}

function normalizeTagList() {
  const tags = [...new Set(
    (Array.isArray(form.tags) ? form.tags : [])
      .map(tag => String(tag).trim())
      .filter(Boolean)
  )]

  if (tags.length > MAX_TAGS) {
    Notify.create({
      type: 'warning',
      message: t('musicEdit.errors.tooManyTags', {max: MAX_TAGS})
    })
    tags.length = MAX_TAGS
  }

  return tags
}

function normalizeGenreList() {
  return [...new Set(
    (Array.isArray(form.genres) ? form.genres : [])
      .map(item => String(item).trim())
      .filter(Boolean)
  )]
}

function commonPayload() {
  const tags = normalizeTagList()
  const genres = normalizeGenreList()

  return {
    title: titleValue.value.trim(),
    artist: String(form.artist ?? '').trim(),
    rating: form.rating,
    tags,
    genres,
    genre: genres.join(', ')
  }
}

function save() {
  if (urlInvalid.value) {
    Notify.create({
      type: 'negative',
      message: t('musicEdit.errors.youtubeCheck')
    })

    return
  }

  if (!canSave.value) {
    return
  }

  const fileName = String(form.fileName ?? '').trim()
  const writeFile = fileWriteCapable.value && form.writeFile

  emit('save', {
    ...commonPayload(),
    youtubeUrl: urlValue.value.trim(),
    fileName,
    writeRating: writeFile && form.rating > 0,
    writeTags: writeFile,
    rename: writeFile &&
      canRename.value &&
      Boolean(fileName) &&
      fileName !== (props.track?.fileName || '')
  })
}

function submitAdd() {
  if (!youtubeId.value) {
    if (urlInvalid.value || playlistDetected.value) {
      Notify.create({
        type: 'negative',
        message: t('musicEdit.errors.youtubeCheck')
      })
    }

    return
  }

  if (!canSave.value) {
    return
  }

  emit('add-video', {
    ...commonPayload(),
    youtubeUrl: urlValue.value.trim()
  })
}

function handleSave() {
  if (isAdd.value) {
    submitAdd()
  } else {
    save()
  }
}

function handleDialogEnter(event) {
  submitOnEnter(event, handleSave)
}
</script>

<style scoped lang="scss">
.edit-track {
  width: 520px;
  max-width: 94vw;
}

/* Inhalt scrollt, die Aktionszeile bleibt immer erreichbar. */
.edit-track__body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-height: 62vh;
  overflow-y: auto;
}

/* Dünne, ruhige Felder: schmaler Radius, kein Schatten. */
.edit-track__body :deep(.q-field--outlined .q-field__control) {
  border-radius: 8px;
}

.edit-track__top {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.edit-track__url-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
}

.edit-track__section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.edit-track__caption {
  color: rgba(255, 255, 255, 0.55);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.edit-track__actions {
  flex-wrap: wrap;
  gap: 6px;
}

.edit-track__hint {
  min-width: 0;
  margin-right: 6px;
}

.edit-track__path {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  gap: 6px;
  min-width: 0;
  padding: 6px 10px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 8px;
  font-family: monospace;
  font-size: 12px;
}

.edit-track__path--readonly {
  opacity: 0.5;
}

.edit-track__source-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.edit-track__source-label {
  color: rgba(255, 255, 255, 0.75);
  font-size: 11px;
  font-weight: 600;
}

.edit-track__source-body {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

/* Mini-Vorschau pro URL-Zeile; Höhe = Eingabefeld, Breite 16:9. */
.edit-track__thumb-row {
  position: relative;
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 72px;
  height: 40px;
  overflow: hidden;
  border-radius: 6px;
  background: #000;
}

.edit-track__thumb-row img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.edit-track__thumb-placeholder {
  opacity: 0.4;
}

.edit-track__thumb-status {
  position: absolute;
  right: 2px;
  bottom: 2px;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.65);
}

.edit-track__details-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 4px 0 2px;
}

.edit-track__details :deep(.q-item) {
  padding-left: 0;
  padding-right: 0;
  min-height: 36px;
}

.edit-track__status {
  font-size: 11px;
  line-height: 1.35;
}

.edit-track__more :deep(.q-item) {
  padding-left: 0;
  padding-right: 0;
  min-height: 32px;
}

.edit-track__write-row {
  display: flex;
  align-items: center;
  gap: 2px;
}

.edit-track__save-wrap {
  display: inline-flex;
}

.edit-track__summary {
  min-width: 220px;
  font-size: 11px;
  line-height: 1.45;
}

.edit-track__summary-title {
  margin-bottom: 4px;
  font-weight: 600;
}

.edit-track__summary-row {
  display: flex;
  gap: 8px;
}

.edit-track__summary-label {
  flex: 0 0 82px;
  opacity: 0.65;
}

.edit-track__summary-changed {
  font-weight: 700;
}

.edit-track__info {
  opacity: 0.55;
  cursor: help;
}
</style>
