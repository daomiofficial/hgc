<!--
  MUSIC ENTRY DIALOG

  Audio-Wrapper um `LibraryEntryDialog`: Formular, Validierung, View-Rows,
  Datei-Infos, Kommentar und Feld-Mini-Dialoge. Speichern/Persistenz laufen
  über `useTrackMetadataEditor` (MusicLibraryContent/MusicPage) bzw.
  `add-video` für neue Online-Einträge.
-->
<template>
  <LibraryEntryDialog
    :model-value="modelValue"
    :mode="mode"
    :heading="isAdd ? $t('musicEdit.addTitle') : $t('musicEdit.title')"
    :url="form.youtube"
    :url-label="$t('musicLibrary.youtubeVideoUrl')"
    url-placeholder="https://www.youtube.com/watch?v=…"
    :url-status="youtubeId ? 'valid' : (urlRaw ? 'invalid' : '')"
    :preview-url="thumbnailUrl"
    :preview-alt="$t('musicEdit.youtubeThumbAlt')"
    :name="form.title"
    :name-label="$t('musicEdit.titleLabel')"
    :name-maxlength="160"
    :details-label="$t('musicEdit.details')"
    :dirty="dirty"
    :saving="saving"
    :save-disabled="!canSave"
    :view-rows="viewRows"
    :view-title="viewTitle"
    :view-badges="viewBadges"
    :view-thumb-icon="viewThumbIcon"
    @update:model-value="value => emit('update:modelValue', value)"
    @update:url="value => form.youtube = value"
    @update:name="value => form.title = value"
    @cancel-edit="resetDraft"
    @edit-field="openFieldEdit"
    @close="emit('close')"
    @save="requestMainSave"
  >
    <template #url-action>
      <BtnWrapper
        v-if="isAdd"
        round
        :size="36"
        icon="mdi-plus"
        color="primary"
        background="var(--q-primary)"
        foreground="#ffffff"
        :aria-label="$t('musicLibrary.addVideoAria')"
        :disable="!youtubeId || saving"
        @click="submitAdd"
      />
    </template>

    <template #url-hint>
      <div
        v-if="playlistDetected"
        class="text-caption text-orange-8"
      >
        {{ $t('musicLibrary.playlistInVideoField') }}
      </div>
      <div
        v-else-if="urlInvalid"
        class="text-caption text-negative"
      >
        {{ isAdd ? $t('musicLibrary.invalidVideoUrl') : $t('musicEdit.invalidYoutube') }}
      </div>
      <div
        v-else-if="isAdd && youtubeId"
        class="text-caption text-positive"
      >
        {{ $t('musicLibrary.videoRecognized', {id: youtubeId}) }}
      </div>
    </template>

    <!-- Spezifische Audio-Felder: eingeklappt unter „Weitere Details“. -->
    <template #specific>
      <div class="edit-track__specific">
        <QSelectWrapper
          v-model="form.tags"
          :label="$t('musicEdit.tags')"
          :options="tagOptions"
          multiple
          use-chips
          use-input
          new-value-mode="add-unique"
          input-debounce="0"
          hide-bottom-space
        />

        <q-input
          v-model="form.comment"
          outlined
          dense
          autogrow
          hide-bottom-space
          :label="$t('libraryEntryDialog.fields.comment')"
          :placeholder="$t('libraryEntryDialog.commentPlaceholder')"
        />

        <q-input
          v-model="form.artist"
          outlined
          dense
          hide-bottom-space
          :label="$t('musicEdit.artist')"
          maxlength="160"
        />

        <QSelectWrapper
          v-model="form.genres"
          :label="$t('musicEdit.genre')"
          :options="genreOptions"
          :hint="$t('musicEdit.genreHint')"
          multiple
          use-chips
          use-input
          new-value-mode="add-unique"
          input-debounce="0"
        />

        <div
          v-if="isEdit"
          class="edit-track__section"
        >
          <div class="edit-track__caption">{{ $t('musicEdit.file') }}</div>

          <q-input
            v-if="mp3WriteCapable"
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
            v-else-if="localPath"
            class="edit-track__path edit-track__path--readonly"
          >
            <q-icon name="mdi-folder-music-outline" />
            <span class="ellipsis">{{ savedSnapshot.fileName || track?.fileName }}</span>
          </div>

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
            <BtnWrapper
              v-for="star in 5"
              :key="star"
              :size="28"
              icon-size="18px"
              :icon="star <= form.rating ? 'mdi-star' : 'mdi-star-outline'"
              :color="star <= form.rating ? 'primary' : 'grey-6'"
              :aria-label="$t('musicEdit.starsAria', {star})"
              @click="setRating(star)"
            />
          </div>

          <FileRatingBadge
            variant="row"
            :file-rating="track?.fileRating || 0"
            :rating="savedSnapshot.rating || 0"
          />
        </div>

        <q-expansion-item
          v-if="isLocal && mp3WriteCapable"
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
          v-else-if="isLocal && writeUnavailableMessage"
          class="edit-track__status text-grey-6"
        >
          {{ writeUnavailableMessage }}
        </div>
      </div>
    </template>

    <template #actions-leading>
      <div
        v-if="isEdit && isLocal"
        class="edit-track__write-row"
      >
        <q-checkbox
          v-model="form.writeFile"
          dense
          :disable="!fileWriteCapable"
          :label="$t('fileRating.writeToFile')"
        />

        <q-icon
          name="mdi-information-outline"
          size="14px"
          class="edit-track__info"
        >
          <q-tooltip>
            {{ writeUnavailableMessage || $t('musicEdit.writeInfoAny') }}
          </q-tooltip>
        </q-icon>
      </div>
    </template>

    <template #actions-hint>
      <div
        v-if="!canSave"
        class="edit-track__hint text-caption text-negative"
      >
        {{ blockReason }}
      </div>
    </template>

    <template #save-tooltip>
      <q-tooltip
        v-if="isEdit && fileWriteCapable && form.writeFile"
        max-width="320px"
      >
        <div class="edit-track__summary">
          <div class="edit-track__summary-title">
            {{ $t('musicEdit.writtenTitleAny') }}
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
    </template>

    <template #value-tags>
      <div
        v-if="savedSnapshot.tags.length"
        class="row items-center q-gutter-xs"
      >
        <q-badge
          v-for="tag in savedSnapshot.tags"
          :key="tag"
          outline
          color="primary"
          :label="tag"
        />
      </div>
      <span v-else class="text-grey-6">—</span>
    </template>

    <template #value-rating>
      <LibraryEntryRating
        :rating="savedSnapshot.rating"
        :file-rating="track?.fileRating || 0"
      />
    </template>
  </LibraryEntryDialog>

  <LibraryEntryFieldDialog
    v-model="fieldEdit.open"
    :title="fieldDialogTitle"
    :error="fieldError"
    :saving="saving"
    :save-disabled="!fieldCanSave"
    @close="closeFieldEdit"
    @save="requestFieldSave"
  >
    <template v-if="fieldMeta">
      <QSelectWrapper
        v-if="fieldMeta.kind === 'chips'"
        v-model="fieldEdit.draft"
        :label="fieldMeta.label"
        :options="fieldMeta.options"
        :hint="fieldMeta.hint"
        multiple
        use-chips
        use-input
        new-value-mode="add-unique"
        input-debounce="0"
      />

      <div
        v-else-if="fieldMeta.kind === 'rating'"
        class="edit-track__field-rating"
      >
        <div class="row items-center no-wrap">
          <BtnWrapper
            v-for="star in 5"
            :key="star"
            :size="32"
            icon-size="20px"
            :icon="star <= (fieldEdit.draft || 0) ? 'mdi-star' : 'mdi-star-outline'"
            :color="star <= (fieldEdit.draft || 0) ? 'primary' : 'grey-6'"
            :aria-label="$t('musicEdit.starsAria', {star})"
            @click="setFieldRating(star)"
          />
        </div>

        <FileRatingBadge
          variant="row"
          :file-rating="track?.fileRating || 0"
          :rating="savedSnapshot.rating || 0"
        />
      </div>

      <template v-else>
        <q-input
          v-model="fieldEdit.draft"
          outlined
          dense
          hide-bottom-space
          :label="fieldMeta.label"
          :type="fieldMeta.kind === 'textarea' ? 'textarea' : 'text'"
          :autogrow="fieldMeta.kind === 'textarea' ? true : undefined"
          :placeholder="fieldMeta.placeholder || ''"
        />

        <div
          v-if="fieldEdit.key === 'fileName'"
          class="text-caption text-grey-6"
        >
          {{ writeUnavailableMessage || $t('musicEdit.writeInfoAny') }}
        </div>
      </template>
    </template>
  </LibraryEntryFieldDialog>
</template>

<script setup>
import {computed, reactive, ref, watch} from 'vue'
import {Notify} from 'quasar'
import {useI18n} from 'vue-i18n'

import {useStoreMusicLibrary} from '@/stores/music/storeMusicLibrary'
import {isRatingWriteSupported} from '@/services/rating/ratingScales'
import {readFileInfo} from '@/services/files/fileInfoService'
import {
  extractYouTubeId,
  extractYouTubePlaylistId,
  extractYouTubeStartTime,
  youtubeWatchUrl
} from '@/utils/youtube'
import {
  entryValuesEqual,
  formatFileSize,
  formatFileTimestamp,
  normalizeEntryList
} from '@/utils/libraryEntry'

import LibraryEntryDialog from '@/components/library/LibraryEntryDialog.vue'
import LibraryEntryFieldDialog from '@/components/library/LibraryEntryFieldDialog.vue'
import LibraryEntryRating from '@/components/library/LibraryEntryRating.vue'
import FileRatingBadge from '@/components/library/FileRatingBadge.vue'
import BtnWrapper from '@/components/button/BtnWrapper.vue'
import QSelectWrapper from '@/components/general/QSelectWrapper.vue'

const {t} = useI18n()
const store = useStoreMusicLibrary()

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

  // FSA-Schreiben möglich (Chromium-Desktop) und unterstütztes Rating-Format.
  writeCapable: {
    type: Boolean,
    default: false
  },

  // Zusätzlich MP3-Tag-/Rename-Schreibpfad (ID3 TXXX/TIT2/TPE1/TCON).
  mp3WriteCapable: {
    type: Boolean,
    default: false
  },

  // Warum Schreiben nicht verfügbar ist ('desktop-only'|'unsupported'|'no-handle').
  writeUnavailableReason: {
    type: String,
    default: ''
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
  'add-video',
  'close'
])

const isEdit = computed(() => props.mode !== 'add')
const isAdd = computed(() => props.mode === 'add')

function clampRating(value) {
  const rating = Math.round(Number(value))
  return Number.isFinite(rating) ? Math.min(5, Math.max(0, rating)) : 0
}

function normalizeTags(tags) {
  return normalizeEntryList(tags)
}

function normalizeGenres(genres) {
  return normalizeEntryList(genres)
}

function genresFromString(value) {
  return normalizeEntryList(
    String(value || '')
      .split(',')
      .map(item => item.trim())
      .filter(Boolean)
  )
}

function emptyValues() {
  return {
    title: '',
    artist: '',
    youtube: '',
    comment: '',
    rating: 0,
    tags: [],
    genres: [],
    fileName: '',
    writeFile: false
  }
}

function snapshotOf(source) {
  const value = source || {}

  return {
    title: String(value.title ?? '').trim(),
    artist: String(value.artist ?? '').trim(),
    youtube: String(value.youtube ?? '').trim(),
    comment: String(value.comment ?? '').trim(),
    rating: clampRating(value.rating),
    tags: normalizeTags(value.tags),
    genres: normalizeGenres(value.genres),
    fileName: String(value.fileName ?? '').trim(),
    writeFile: Boolean(value.writeFile)
  }
}

const form = reactive(emptyValues())
const savedSnapshot = reactive(emptyValues())
const saving = ref(false)
const fieldEdit = reactive({
  open: false,
  key: '',
  draft: ''
})
const fileInfo = reactive({size: null, modifiedAt: null, createdAt: null})
let fileInfoToken = 0

function cloneValues(values) {
  return {
    ...values,
    tags: [...(values.tags || [])],
    genres: [...(values.genres || [])]
  }
}

function applySnapshot(target, values) {
  const next = cloneValues(values)
  Object.assign(target, next)
  target.tags = [...next.tags]
  target.genres = [...next.genres]
}

const localPath = computed(
  () => props.track?.audio?.path || props.track?.path || ''
)

const isLocal = computed(
  () => Boolean(props.track?.audio) || Boolean(localPath.value)
)

const isMp3 = computed(() => /\.mp3$/i.test(
  String(props.track?.fileName || props.track?.path || '')
))

const ratingFormatSupported = computed(
  () => isRatingWriteSupported(
    props.track?.fileName || props.track?.path || '',
    'audio'
  )
)

// Schreib-Haken nur für unterstützte Rating-Formate (MP3/WAV/FLAC/M4A/M4B).
const fileWriteCapable = computed(
  () => isEdit.value &&
    isLocal.value &&
    ratingFormatSupported.value &&
    props.writeCapable
)

const mp3WriteCapable = computed(
  () => isEdit.value &&
    isLocal.value &&
    isMp3.value &&
    props.mp3WriteCapable
)

const canRename = computed(
  () => mp3WriteCapable.value && Boolean(props.track?.fileName)
)

const writeUnavailableMessage = computed(() => {
  if (!isEdit.value || !isLocal.value || fileWriteCapable.value) {
    return ''
  }

  const reason = props.writeUnavailableReason

  if (reason === 'no-handle') {
    return t('fileRating.writeNoHandle')
  }

  if (reason === 'desktop-only') {
    return t('musicEdit.tagDesktopOnly')
  }

  if (reason === 'unsupported' || !ratingFormatSupported.value) {
    return t('musicEdit.ratingUnsupported')
  }

  return t('musicEdit.tagDesktopOnly')
})

function resetForm() {
  applySnapshot(form, emptyValues())
  applySnapshot(savedSnapshot, emptyValues())
  saving.value = false
  fileInfo.size = null
  fileInfo.modifiedAt = null
  fileInfo.createdAt = null
}

function fillForm(track) {
  form.title = track?.title || ''
  form.artist = track?.artist || ''
  form.youtube = track?.video?.url || track?.video?.youtubeId ||
    track?.url || track?.youtubeId || ''
  form.comment = track?.comment || ''
  form.rating = Number(track?.rating) || 0
  form.tags = normalizeTags(track?.tags || [])
  form.genres = genresFromString(track?.genre || '')
  form.fileName = track?.fileName || ''
  // Bewusst nicht vorab angehakt: native Datei-Tags nur auf ausdrückliche Aktion.
  form.writeFile = false

  applySnapshot(savedSnapshot, snapshotOf(form))
  saving.value = false
}

watch(
  () => [props.modelValue, props.mode, props.track?.id],
  ([open]) => {
    if (!open) {
      saving.value = false
      fieldEdit.open = false
      return
    }

    if (isAdd.value) {
      resetForm()
    } else if (props.track) {
      fillForm(props.track)
    } else {
      resetForm()
    }

    void loadFileInfo()
  },
  {immediate: true}
)

// Schreib-Haken aus: Dateiname zurücksetzen, sonst blockiert der Fehler.
watch(
  () => form.writeFile,
  enabled => {
    if (!enabled) {
      form.fileName = savedSnapshot.fileName || props.track?.fileName || ''
    }
  }
)

const urlRaw = computed(() => String(form.youtube ?? '').trim())
const titleValue = computed(() => String(form.title ?? ''))
const youtubeId = computed(() => extractYouTubeId(urlRaw.value))
const playlistDetected = computed(
  () => !youtubeId.value && Boolean(extractYouTubePlaylistId(urlRaw.value))
)
const urlInvalid = computed(
  () => Boolean(urlRaw.value) && !youtubeId.value
)
const thumbnailUrl = computed(() => youtubeId.value
  ? `https://i.ytimg.com/vi/${youtubeId.value}/hqdefault.jpg`
  : '')
const dirty = computed(
  () => !entryValuesEqual(snapshotOf(form), snapshotOf(savedSnapshot))
)

function fileNameErrorFor(value) {
  const original = savedSnapshot.fileName || props.track?.fileName || ''

  if (!original) {
    return ''
  }

  const name = String(value ?? '').trim()

  if (name === original) {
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

  const oldExtension = (original.match(/\.[^.]+$/) || [''])[0].toLowerCase()
  const nextExtension = (name.match(/\.[^.]+$/) || [''])[0].toLowerCase()

  if (oldExtension && nextExtension !== oldExtension) {
    return t('musicEdit.errors.extensionMustRemain', {ext: oldExtension})
  }

  return ''
}

const fileNameError = computed(() => fileNameErrorFor(form.fileName))

const canSave = computed(() => {
  if (isAdd.value) {
    return Boolean(youtubeId.value)
  }

  return (
    !urlInvalid.value &&
    !fileNameError.value &&
    Boolean(titleValue.value.trim() || urlRaw.value)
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

  if (mp3WriteCapable.value) {
    push(t('musicEdit.summaryFileName'), form.fileName, track.fileName)
    push(t('musicEdit.summaryTitle'), form.title, track.title)
    push(t('musicEdit.summaryArtist'), form.artist, track.artist)
    push(t('musicEdit.summaryMp3Online'), form.youtube, track.video?.url || track.youtubeId || '')
    push(t('musicEdit.summaryMp3Local'), localPath.value, localPath.value)
    push(t('musicEdit.summaryVideoOnline'), form.youtube, track.video?.url || track.youtubeId || '')
    push(t('musicEdit.summaryVideoLocal'), '', '')
  }

  push(
    t('musicEdit.summaryRating'),
    form.rating ? `${form.rating}/5` : '—',
    track.rating ? `${track.rating}/5` : '—'
  )

  if (mp3WriteCapable.value) {
    push(t('musicEdit.summaryTags'), form.tags.join(', '), (track.tags || []).join(', '))
    push(t('musicEdit.summaryGenre'), form.genres.join(', '), track.genre)
  }

  return rows
})

// region FILE INFO
async function loadFileInfo() {
  fileInfoToken += 1
  const token = fileInfoToken
  fileInfo.size = null
  fileInfo.modifiedAt = null
  fileInfo.createdAt = null

  if (!isEdit.value || !isLocal.value || !props.track) {
    return
  }

  try {
    const handle = await store.getFileHandleForTrack(props.track)
    const info = await readFileInfo(handle)

    if (!info || token !== fileInfoToken) {
      return
    }

    fileInfo.size = info.size
    fileInfo.modifiedAt = info.modifiedAt
    fileInfo.createdAt = info.createdAt
  } catch (error) {
    console.warn('Datei-Infos des Musik-Tracks nicht lesbar:', error)
  }
}
// endregion FILE INFO

// region VIEW
const savedUrlText = computed(() => {
  const raw = String(savedSnapshot.youtube || '').trim()

  if (!raw) {
    return ''
  }

  const id = extractYouTubeId(raw)

  return id
    ? youtubeWatchUrl(id, extractYouTubeStartTime(raw))
    : raw
})

const viewTitle = computed(
  () => savedSnapshot.title || savedSnapshot.fileName || props.track?.title || ''
)

const viewThumbIcon = computed(() => (
  extractYouTubeId(savedSnapshot.youtube) ? 'mdi-youtube' : 'mdi-music-note'
))

const viewBadges = computed(() => {
  const badges = []
  const hasYoutube = Boolean(extractYouTubeId(savedSnapshot.youtube))
  const local = Boolean(props.track?.audio) || Boolean(localPath.value)

  if (local) {
    badges.push({label: t('libraryEntryDialog.badgeLocal'), color: 'primary'})
  }

  if (hasYoutube) {
    badges.push({label: 'YouTube', color: 'grey-7'})
  }

  if (!local && !hasYoutube) {
    badges.push({label: t('libraryEntryDialog.badgeOnline'), color: 'grey-7'})
  }

  return badges
})

function fieldFormKey(key) {
  if (key === 'url') {
    return 'youtube'
  }

  if (key === 'genre') {
    return 'genres'
  }

  return key
}

const viewRows = computed(() => {
  const values = savedSnapshot
  const track = props.track
  const urlText = savedUrlText.value
  const fileName = values.fileName || track?.fileName || ''
  const local = localPath.value
  const hasLocal = Boolean(track?.audio) || Boolean(local)

  return [
    {
      key: 'tags',
      label: t('musicEdit.tags'),
      value: values.tags.join(', '),
      editable: true
    },
    {
      key: 'comment',
      label: t('libraryEntryDialog.fields.comment'),
      value: values.comment,
      empty: !values.comment,
      multiline: true,
      editable: true
    },
    {
      key: 'url',
      label: t('musicLibrary.youtubeVideoUrl'),
      value: urlText,
      empty: !urlText,
      mono: true,
      editable: true
    },
    {
      key: 'artist',
      label: t('musicEdit.artist'),
      value: values.artist,
      empty: !values.artist,
      editable: true
    },
    {
      key: 'album',
      label: t('libraryEntryDialog.fields.album'),
      value: String(track?.album || ''),
      empty: !track?.album
    },
    {
      key: 'year',
      label: t('libraryEntryDialog.fields.year'),
      value: Number.isFinite(Number(track?.year)) && Number(track?.year) > 0
        ? String(track.year)
        : '',
      empty: !(Number.isFinite(Number(track?.year)) && Number(track?.year) > 0)
    },
    {
      key: 'genre',
      label: t('musicEdit.genre'),
      value: values.genres.join(', '),
      empty: !values.genres.length,
      editable: true
    },
    ...(hasLocal
      ? [
        {
          key: 'fileName',
          label: t('musicEdit.fileName'),
          value: fileName,
          empty: !fileName,
          mono: true,
          editable: Boolean(canRename.value)
        },
        {
          key: 'localPath',
          label: t('libraryEntryDialog.fields.localPath'),
          value: local,
          empty: !local,
          mono: true
        },
        {
          key: 'fileSize',
          label: t('libraryEntryDialog.fields.fileSize'),
          value: formatFileSize(fileInfo.size),
          empty: fileInfo.size === null
        },
        {
          key: 'fileModified',
          label: t('libraryEntryDialog.fields.fileModified'),
          value: formatFileTimestamp(fileInfo.modifiedAt),
          empty: fileInfo.modifiedAt === null
        },
        ...(fileInfo.createdAt === null
          ? []
          : [{
            key: 'fileCreated',
            label: t('libraryEntryDialog.fields.fileCreated'),
            value: formatFileTimestamp(fileInfo.createdAt),
            empty: false
          }])
      ]
      : []),
    {
      key: 'rating',
      label: t('musicEdit.rating'),
      value: String(values.rating),
      editable: true
    }
  ]
})
// endregion VIEW

// region FIELD EDIT
const FIELD_META = {
  tags: {
    key: 'tags',
    kind: 'chips',
    labelKey: 'musicEdit.tags',
    optionsKey: 'tagOptions'
  },
  comment: {
    key: 'comment',
    kind: 'textarea',
    labelKey: 'libraryEntryDialog.fields.comment',
    placeholderKey: 'libraryEntryDialog.commentPlaceholder'
  },
  url: {
    key: 'url',
    kind: 'text',
    labelKey: 'musicLibrary.youtubeVideoUrl',
    placeholder: 'https://www.youtube.com/watch?v=…'
  },
  artist: {
    key: 'artist',
    kind: 'text',
    labelKey: 'musicEdit.artist'
  },
  genre: {
    key: 'genre',
    kind: 'chips',
    labelKey: 'musicEdit.genre',
    hintKey: 'musicEdit.genreHint',
    optionsKey: 'genreOptions'
  },
  fileName: {
    key: 'fileName',
    kind: 'text',
    labelKey: 'musicEdit.fileName'
  },
  rating: {
    key: 'rating',
    kind: 'rating',
    labelKey: 'musicEdit.rating'
  }
}

const fieldMeta = computed(() => {
  const meta = FIELD_META[fieldEdit.key]

  if (!meta) {
    return null
  }

  return {
    ...meta,
    label: t(meta.labelKey),
    hint: meta.hintKey ? t(meta.hintKey) : '',
    placeholder: meta.placeholderKey ? t(meta.placeholderKey) : (meta.placeholder || ''),
    options: meta.optionsKey === 'tagOptions'
      ? props.tagOptions
      : meta.optionsKey === 'genreOptions'
        ? props.genreOptions
        : []
  }
})

const fieldDialogTitle = computed(() => (
  fieldMeta.value
    ? t('libraryEntryDialog.editField', {field: fieldMeta.value.label})
    : ''
))

function valueForDraft(key) {
  const formKey = fieldFormKey(key)
  const value = savedSnapshot[formKey]

  if (key === 'tags' || key === 'genre') {
    return [...(value || [])]
  }

  if (key === 'rating') {
    return Number(value) || 0
  }

  return String(value ?? '')
}

function openFieldEdit(key) {
  if (saving.value) {
    return
  }

  if (key === 'fileName' && !canRename.value) {
    return
  }

  if (!FIELD_META[key]) {
    return
  }

  fieldEdit.key = key
  fieldEdit.draft = valueForDraft(key)
  fieldEdit.open = true
}

function closeFieldEdit() {
  fieldEdit.open = false
  fieldEdit.key = ''
  fieldEdit.draft = ''
}

function setFieldRating(stars) {
  const current = Number(fieldEdit.draft) || 0
  fieldEdit.draft = current === stars ? 0 : stars
}

const fieldError = computed(() => {
  if (!fieldEdit.open) {
    return ''
  }

  const key = fieldEdit.key

  if (key === 'url') {
    const raw = String(fieldEdit.draft ?? '').trim()

    if (raw && !extractYouTubeId(raw)) {
      return t('musicEdit.errors.youtubeNotRecognized')
    }

    if (!raw && !savedSnapshot.title.trim()) {
      return t('musicEdit.errors.enterTitleOrUrl')
    }

    if (!raw && !isLocal.value) {
      return t('musicEdit.errors.enterVideoUrl')
    }

    return ''
  }

  if (key === 'fileName') {
    return fileNameErrorFor(fieldEdit.draft)
  }

  if (key === 'tags') {
    const tags = normalizeEntryList(fieldEdit.draft)

    if (tags.length > MAX_TAGS) {
      return t('musicEdit.errors.tooManyTags', {max: MAX_TAGS})
    }
  }

  return ''
})

const fieldDirty = computed(() => {
  const key = fieldEdit.key

  if (!key) {
    return false
  }

  if (key === 'tags' || key === 'genre') {
    return !entryValuesEqual(
      normalizeEntryList(fieldEdit.draft),
      normalizeEntryList(savedSnapshot[fieldFormKey(key)])
    )
  }

  if (key === 'rating') {
    return Number(fieldEdit.draft) !== Number(savedSnapshot.rating)
  }

  return String(fieldEdit.draft ?? '').trim() !==
    String(savedSnapshot[fieldFormKey(key)] ?? '').trim()
})

const fieldCanSave = computed(
  () => !saving.value && fieldDirty.value && !fieldError.value
)

function commitField(key, draft) {
  const formKey = fieldFormKey(key)

  if (key === 'tags' || key === 'genre') {
    const list = normalizeEntryList(draft)
    savedSnapshot[formKey] = [...list]
    form[formKey] = [...list]
    return
  }

  if (key === 'rating') {
    const rating = clampRating(draft)
    savedSnapshot.rating = rating
    form.rating = rating
    return
  }

  const value = String(draft ?? '').trim()
  savedSnapshot[formKey] = value
  form[formKey] = value
}
// endregion FIELD EDIT

// region SAVE
function valuesWithOverride(valuesSource, key, draft) {
  const values = snapshotOf(valuesSource)
  const formKey = fieldFormKey(key)

  if (key === 'tags' || key === 'genre') {
    values[formKey] = normalizeEntryList(draft)
  } else if (key === 'rating') {
    values.rating = clampRating(draft)
  } else {
    values[formKey] = String(draft ?? '').trim()
  }

  return values
}

function tagsForPayload(values) {
  const all = normalizeTags(values.tags)

  if (all.length <= MAX_TAGS) {
    return all
  }

  Notify.create({
    type: 'warning',
    message: t('musicEdit.errors.tooManyTags', {max: MAX_TAGS})
  })

  return all.slice(0, MAX_TAGS)
}

function buildEditPayload(valuesSource, {renameOnly = false} = {}) {
  const values = snapshotOf(valuesSource)
  const fileName = String(values.fileName ?? '').trim()
  const writeFile = Boolean(fileWriteCapable.value && values.writeFile)
  const writeMp3Extras = writeFile && mp3WriteCapable.value

  return {
    title: values.title,
    artist: values.artist,
    comment: values.comment,
    rating: values.rating,
    tags: tagsForPayload(values),
    genres: values.genres,
    genre: values.genres.join(', '),
    youtubeUrl: values.youtube,
    fileName,
    // Auch 0 (unrate) ist ein gültiger Schreibauftrag: Tag wird entfernt.
    writeRating: renameOnly ? false : writeFile,
    writeTags: renameOnly ? false : writeMp3Extras,
    rename: renameOnly
      ? Boolean(canRename.value && fileName)
      : writeMp3Extras &&
        canRename.value &&
        Boolean(fileName) &&
        fileName !== (props.track?.fileName || '')
  }
}

function buildAddPayload(valuesSource) {
  const values = snapshotOf(valuesSource)

  return {
    title: values.title,
    artist: values.artist,
    comment: values.comment,
    rating: values.rating,
    tags: tagsForPayload(values),
    genres: values.genres,
    genre: values.genres.join(', '),
    youtubeUrl: values.youtube
  }
}

function setRating(stars) {
  form.rating = Number(form.rating) === stars ? 0 : stars
}

function submitAdd() {
  if (saving.value) {
    return
  }

  if (!canSave.value) {
    Notify.create({
      type: 'negative',
      message: blockReason.value || t('musicEdit.errors.youtubeCheck')
    })
    return
  }

  saving.value = true

  emit('add-video', buildAddPayload(form), {
    field: null,
    done: () => {
      saving.value = false
    }
  })
}

function requestMainSave() {
  if (saving.value) {
    return
  }

  if (!canSave.value) {
    const message = blockReason.value || t('musicEdit.errors.enterTitleOrUrl')

    if (urlInvalid.value || playlistDetected.value) {
      Notify.create({
        type: 'negative',
        message: isAdd.value ? t('musicEdit.errors.youtubeCheck') : t('musicEdit.errors.youtubeNotRecognized')
      })
    } else {
      Notify.create({
        type: 'negative',
        message
      })
    }

    return
  }

  if (isAdd.value) {
    submitAdd()
    return
  }

  saving.value = true

  emit('save', buildEditPayload(form), {
    field: null,
    done: () => {
      saving.value = false
    }
  })
}

function requestFieldSave() {
  if (saving.value || !fieldCanSave.value || !fieldEdit.key) {
    return
  }

  const key = fieldEdit.key
  const draft = key === 'tags' || key === 'genre'
    ? normalizeEntryList(fieldEdit.draft)
    : key === 'rating'
      ? clampRating(fieldEdit.draft)
      : String(fieldEdit.draft ?? '').trim()

  let values = valuesWithOverride(savedSnapshot, key, draft)

  // Eine Dateinamens-Änderung ist nur als echter Datei-Rename möglich –
  // der Klick auf „Speichern“ im Feld-Dialog ist die ausdrückliche Aktion.
  if (key === 'fileName') {
    values = {...values, writeFile: true}
  }

  saving.value = true

  emit('save', buildEditPayload(values, {renameOnly: key === 'fileName'}), {
    field: key,
    done: ok => {
      saving.value = false

      if (!ok) {
        return
      }

      commitField(key, draft)
      closeFieldEdit()

      if (key === 'fileName') {
        void loadFileInfo()
      }
    }
  })
}

function resetDraft() {
  applySnapshot(form, savedSnapshot)
}
// endregion SAVE
</script>

<style scoped lang="scss">
/* Audio-spezifische Felder in der gemeinsamen „Weitere Details“-Expansion. */
.edit-track__specific {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.edit-track__section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.edit-track__caption {
  color: color-mix(in srgb, currentColor 55%, transparent);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.edit-track__hint {
  flex: 1 1 140px;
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
  border: 1px solid color-mix(in srgb, currentColor 12%, transparent);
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
  color: color-mix(in srgb, currentColor 75%, transparent);
  font-size: 11px;
  font-weight: 600;
}

.edit-track__source-body {
  display: flex;
  flex-direction: column;
  gap: 6px;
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

.edit-track__field-rating {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
</style>
