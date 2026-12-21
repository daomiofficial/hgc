<!--
  VIDEO ENTRY DIALOG

  Video-Wrapper um `LibraryEntryDialog`: Formular, Validierung, View-Rows,
  Datei-Infos und Dirty-/Feld-Mini-Dialog. Persistenz (Store, Toasts, Jump)
  bleibt in `VideoLibraryContent` und läuft über das `save`-Event.
-->
<template>
  <LibraryEntryDialog
    :model-value="modelValue"
    :mode="mode"
    :heading="isAdd ? $t('videoLibrary.dialog.addTitle') : $t('videoLibrary.dialog.editTitle')"
    :url="form.youtubeId"
    :url-label="$t('videoLibrary.form.youtube')"
    url-placeholder="https://www.youtube.com/watch?v=…"
    :url-status="youtubeId ? 'valid' : (urlRaw ? 'invalid' : '')"
    :preview-url="thumbnailUrl"
    :preview-alt="$t('videoLibrary.form.youtubePreviewAlt')"
    :name="form.name"
    :name-label="$t('videoLibrary.form.title')"
    :name-error="showErrors ? nameError : ''"
    :details-label="$t('videoLibrary.dialog.moreDetails')"
    :view-rows="viewRows"
    :view-title="viewTitle"
    :view-badges="viewBadges"
    :view-thumb-icon="viewThumbIcon"
    :dirty="dirty"
    :saving="saving"
    :save-disabled="!canSave"
    @update:model-value="value => emit('update:modelValue', value)"
    @update:url="value => form.youtubeId = value"
    @update:name="value => form.name = value"
    @cancel-edit="resetDraft"
    @edit-field="openFieldEdit"
    @close="emit('close')"
    @save="requestMainSave"
  >
    <template #url-hint>
      <div
        v-if="showUrlInlineError"
        class="text-caption text-negative"
      >
        {{ urlError }}
      </div>
      <div
        v-else-if="isAdd && youtubeId"
        class="text-caption text-positive"
      >
        {{ $t('musicLibrary.videoRecognized', {id: youtubeId}) }}
      </div>
    </template>

    <template #specific>
      <div class="video-entry__specific">
        <QSelectWrapper
          v-model="form.tags"
          :label="$t('videoLibrary.form.tags')"
          :options="tagOptions"
          :hint="$t('videoLibrary.form.tagsHint')"
          multiple
          use-input
          use-chips
          new-value-mode="add-unique"
          input-debounce="0"
          @filter="filterTagOptions"
          @update:model-value="resetTagOptions"
        />

        <q-input
          v-model="form.description"
          outlined
          dense
          autogrow
          hide-bottom-space
          :label="$t('videoLibrary.form.description')"
          :hint="$t('videoLibrary.form.descriptionHint')"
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
          v-model="form.originalTitle"
          outlined
          dense
          hide-bottom-space
          :label="$t('videoLibrary.form.originalTitle')"
          :hint="$t('videoLibrary.form.originalTitleHint')"
        />

        <div class="row library-entry-dialog__pair items-start">
          <q-input
            v-model="form.duration"
            outlined
            dense
            hide-bottom-space
            :label="$t('videoLibrary.form.duration')"
            :hint="$t('videoLibrary.form.durationHint')"
            class="col"
          />

          <QSelectWrapper
            v-model="form.type"
            class="col"
            :label="$t('videoLibrary.form.type')"
            :options="typeOptions"
            emit-value
            map-options
          />
        </div>

        <QSelectWrapper
          v-model="form.category"
          :label="$t('videoLibrary.form.category')"
          :options="categoryOptions"
        />

        <q-input
          v-if="video?.localFilePath"
          :model-value="video.localFilePath"
          outlined
          dense
          readonly
          hide-bottom-space
          :label="$t('videoLibrary.form.localPath')"
          :hint="$t('videoLibrary.form.localPathHint')"
        >
          <template #prepend>
            <q-icon name="mdi-folder-play-outline" />
          </template>
        </q-input>

        <div class="video-entry__rating">
          <div class="video-entry__caption">
            {{ $t('videoLibrary.form.rating') }}
          </div>

          <div class="row items-center no-wrap">
            <BtnWrapper
              v-for="star in 5"
              :key="star"
              :size="28"
              icon-size="18px"
              :icon="star <= form.rating ? 'mdi-star' : 'mdi-star-outline'"
              :color="star <= form.rating ? 'primary' : 'grey-6'"
              :aria-label="$t('musicEdit.starsAria', {star})"
              @click="setFormRating(star)"
            />
          </div>

          <FileRatingBadge
            variant="row"
            :file-rating="video?.fileRating || 0"
            :rating="savedSnapshot.rating || 0"
          />

          <template v-if="isEdit && video">
            <div class="row items-center no-wrap">
              <BtnWrapper
                icon="mdi-content-save-outline"
                icon-size="16px"
                :size="32"
                :label="$t('fileRating.writeToFile')"
                :disable="Boolean(effectiveWriteDisabledReason)"
                :loading="writingRating"
                @click="emit('write-rating')"
              />
            </div>

            <div
              v-if="effectiveWriteDisabledReason"
              class="text-caption text-grey-6"
            >
              {{ effectiveWriteDisabledReason }}
            </div>
            <div
              v-else
              class="text-caption text-grey-6"
            >
              {{ $t('fileRating.writeHint') }}
            </div>
          </template>
        </div>

        <div
          v-if="showErrors && (nameError || urlError)"
          class="text-caption text-negative"
          role="alert"
        >
          {{ nameError || urlError }}
        </div>
      </div>
    </template>

    <template #actions-hint>
      <div
        v-if="!canSave"
        class="video-entry__hint text-caption text-negative"
      >
        {{ nameError || urlError }}
      </div>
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
        :file-rating="video?.fileRating || 0"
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
        v-if="fieldMeta.kind === 'tags'"
        v-model="fieldEdit.draft"
        :label="fieldMeta.label"
        :options="fieldTagOptions"
        :hint="$t('videoLibrary.form.tagsHint')"
        multiple
        use-input
        use-chips
        new-value-mode="add-unique"
        input-debounce="0"
        @filter="filterFieldTagOptions"
        @update:model-value="resetFieldTagOptions"
      />

      <QSelectWrapper
        v-else-if="fieldMeta.kind === 'select'"
        v-model="fieldEdit.draft"
        :label="fieldMeta.label"
        :options="fieldMeta.options"
        emit-value
        map-options
      />

      <div
        v-else-if="fieldMeta.kind === 'rating'"
        class="video-entry__field-rating"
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
          :file-rating="video?.fileRating || 0"
          :rating="savedSnapshot.rating || 0"
        />
      </div>

      <q-input
        v-else
        v-model="fieldEdit.draft"
        outlined
        dense
        hide-bottom-space
        :label="fieldMeta.label"
        :type="fieldMeta.kind === 'textarea' ? 'textarea' : 'text'"
        :autogrow="fieldMeta.kind === 'textarea' ? true : undefined"
        :placeholder="fieldMeta.placeholder || ''"
      />
    </template>
  </LibraryEntryFieldDialog>
</template>

<script setup>
import {computed, reactive, ref, watch} from 'vue'
import {Notify} from 'quasar'
import {useI18n} from 'vue-i18n'

import {videoCategories} from '@/data/workout/videoCategories'
import {readFileInfo} from '@/services/files/fileInfoService'
import {useStoreVideoLibrary} from '@/stores/workout/storeVideoLibrary'
import LibraryEntryDialog from '@/components/library/LibraryEntryDialog.vue'
import LibraryEntryFieldDialog from '@/components/library/LibraryEntryFieldDialog.vue'
import LibraryEntryRating from '@/components/library/LibraryEntryRating.vue'
import FileRatingBadge from '@/components/library/FileRatingBadge.vue'
import BtnWrapper from '@/components/button/BtnWrapper.vue'
import QSelectWrapper from '@/components/general/QSelectWrapper.vue'
import {
  extractYouTubeId,
  extractYouTubeStartTime,
  youtubeWatchUrl
} from '@/utils/youtube'
import {
  formatDurationInput,
  formatVideoDuration,
  parseDuration
} from '@/utils/timeUtils'
import {
  entryValuesEqual,
  formatFileSize,
  formatFileTimestamp,
  normalizeEntryList
} from '@/utils/libraryEntry'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  mode: {
    type: String,
    default: 'edit',
    validator: value => ['add', 'edit'].includes(value)
  },
  // Der zu bearbeitende Video-Eintrag (Store-Objekt) oder null beim Anlegen.
  video: {
    type: Object,
    default: null
  },
  // Schreibgrund für das Datei-Rating (ohne Dirty-Bewertung/Schreibstatus).
  writeDisabledReason: {
    type: String,
    default: ''
  },
  writingRating: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits([
  'update:modelValue',
  'save',
  'write-rating',
  'close'
])

const {t} = useI18n()
const storeVideoLibrary = useStoreVideoLibrary()

const isAdd = computed(() => props.mode === 'add')
const isEdit = computed(() => props.mode === 'edit')

function clampRating(value) {
  const rating = Math.round(Number(value))
  return Number.isFinite(rating) ? Math.min(5, Math.max(0, rating)) : 0
}

function normalizeTags(tags) {
  return normalizeEntryList(tags)
}

function emptyValues() {
  return {
    name: '',
    originalTitle: '',
    youtubeId: '',
    description: '',
    comment: '',
    duration: '',
    category: 'Mixed',
    type: 'short',
    rating: 0,
    tags: []
  }
}

function snapshotOf(source) {
  const value = source || {}

  return {
    name: String(value.name ?? '').trim(),
    originalTitle: String(value.originalTitle ?? '').trim(),
    youtubeId: String(value.youtubeId ?? '').trim(),
    description: String(value.description ?? '').trim(),
    comment: String(value.comment ?? '').trim(),
    duration: String(value.duration ?? '').trim(),
    category: String(value.category || 'Mixed'),
    type: String(value.type || 'short'),
    rating: clampRating(value.rating),
    tags: normalizeTags(value.tags)
  }
}

const form = reactive(emptyValues())
const savedSnapshot = reactive(emptyValues())
const saving = ref(false)
const showErrors = ref(false)
const fileInfo = reactive({size: null, modifiedAt: null, createdAt: null})
let fileInfoToken = 0

function cloneValues(values) {
  return {
    ...values,
    tags: [...(values.tags || [])]
  }
}

function applySnapshot(target, values) {
  const next = cloneValues(values)
  Object.assign(target, next)
  target.tags = [...next.tags]
}

function resetForm() {
  applySnapshot(form, emptyValues())
  applySnapshot(savedSnapshot, emptyValues())
  showErrors.value = false
  saving.value = false
  fileInfo.size = null
  fileInfo.modifiedAt = null
  fileInfo.createdAt = null
}

function fillForm(video) {
  const youtubeId = String(video?.youtubeId || '').trim()
  const url = youtubeId
    ? youtubeWatchUrl(
      youtubeId,
      extractYouTubeStartTime(video.url) || video.startTime
    )
    : (video?.url || '')

  form.name = video?.name ?? ''
  form.originalTitle = video?.originalTitle ?? ''
  form.youtubeId = url
  form.description = video?.description ?? ''
  form.comment = video?.comment ?? ''
  form.duration = formatDurationInput(video?.duration)
  form.category = video?.category || 'Mixed'
  form.type = video?.type || 'short'
  form.rating = Number(video?.rating) || 0
  form.tags = Array.isArray(video?.tags) ? [...video.tags] : []

  applySnapshot(savedSnapshot, snapshotOf(form))
  showErrors.value = false
  saving.value = false
}

const tagOptions = ref([])
const fieldTagOptions = ref([])
const fieldEdit = reactive({
  open: false,
  key: '',
  draft: ''
})

// region TAGS
const isStandaloneLocal = computed(() => Boolean(
  isEdit.value &&
  props.video?.localFilePath &&
  !props.video?.youtubeId &&
  !props.video?.sourceId
))

const urlRaw = computed(() => String(form.youtubeId ?? '').trim())
const youtubeId = computed(() => extractYouTubeId(urlRaw.value))
const thumbnailUrl = computed(() => youtubeId.value
  ? `https://i.ytimg.com/vi/${youtubeId.value}/hqdefault.jpg`
  : '')

const nameError = computed(
  () => !form.name.trim() ? t('videoLibrary.toast.nameRequired') : ''
)

function urlErrorFor(value) {
  const raw = String(value ?? '').trim()

  if (!raw) {
    return isStandaloneLocal.value
      ? ''
      : t('videoLibrary.toast.youtubeRequired')
  }

  return extractYouTubeId(raw)
    ? ''
    : t('videoLibrary.toast.youtubeRequired')
}

const urlError = computed(() => urlErrorFor(form.youtubeId))
const showUrlInlineError = computed(
  () => Boolean(urlRaw.value) && Boolean(urlError.value)
)
const canSave = computed(() => !nameError.value && !urlError.value)
const dirty = computed(
  () => !entryValuesEqual(snapshotOf(form), snapshotOf(savedSnapshot))
)

const ratingDirty = computed(
  () => Number(form.rating) !== Number(savedSnapshot.rating)
)
const effectiveWriteDisabledReason = computed(() => {
  if (props.writeDisabledReason) {
    return props.writeDisabledReason
  }

  if (ratingDirty.value) {
    return t('fileRating.writeSaveFirst')
  }

  return ''
})

const categoryOptions = videoCategories
const typeOptions = computed(() => [
  {label: t('videoLibraryFilter.typeBit'), value: 'bit'},
  {label: t('videoLibraryFilter.typeShort'), value: 'short'},
  {label: t('videoLibraryFilter.typeVideo'), value: 'video'}
])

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

  return [...tags.values()].sort((a, b) => a.localeCompare(b))
})

watch(
  () => [props.modelValue, props.mode, props.video?.id],
  ([open]) => {
    if (!open) {
      saving.value = false
      fieldEdit.open = false
      return
    }

    if (isAdd.value) {
      resetForm()
    } else if (props.video) {
      fillForm(props.video)
    } else {
      resetForm()
    }

    resetTagOptions()
    void loadFileInfo()
  },
  {immediate: true}
)

function tagOptionsFor(draftTags, query = '') {
  const q = String(query ?? '').trim().toLowerCase()
  const selected = new Set(
    (Array.isArray(draftTags) ? draftTags : [])
      .map(tag => String(tag ?? '').trim().toLowerCase())
      .filter(Boolean)
  )

  return existingTags.value.filter(tag => {
    const lower = tag.toLowerCase()

    return !selected.has(lower) && (!q || lower.includes(q))
  })
}

function resetTagOptions() {
  tagOptions.value = tagOptionsFor(form.tags)
}

function filterTagOptions(value, update) {
  update(() => {
    tagOptions.value = tagOptionsFor(form.tags, value)
  })
}

function resetFieldTagOptions() {
  fieldTagOptions.value = tagOptionsFor(fieldEdit.draft)
}

function filterFieldTagOptions(value, update) {
  update(() => {
    fieldTagOptions.value = tagOptionsFor(fieldEdit.draft, value)
  })
}
// endregion TAGS

// region FILE INFO
async function loadFileInfo() {
  fileInfoToken += 1
  const token = fileInfoToken
  fileInfo.size = null
  fileInfo.modifiedAt = null
  fileInfo.createdAt = null

  const video = props.video

  if (!isEdit.value || !video?.localFilePath) {
    return
  }

  try {
    // `request: false` prüft nur die bestehende Berechtigung – kein Prompt.
    const handle = await storeVideoLibrary.getFileHandleForVideo(video, {
      request: false
    })
    const info = await readFileInfo(handle)

    if (!info || token !== fileInfoToken) {
      return
    }

    fileInfo.size = info.size
    fileInfo.modifiedAt = info.modifiedAt
    fileInfo.createdAt = info.createdAt
  } catch (error) {
    console.warn('Datei-Infos des lokalen Videos nicht lesbar:', error)
  }
}
// endregion FILE INFO

// region VIEW
const viewTitle = computed(
  () => savedSnapshot.name || props.video?.name || ''
)
const viewThumbIcon = computed(() => {
  const hasYoutube = Boolean(
    extractYouTubeId(savedSnapshot.youtubeId) || props.video?.youtubeId
  )

  return hasYoutube ? 'mdi-youtube' : 'mdi-video-outline'
})
const viewBadges = computed(() => {
  const badges = []
  const hasYoutube = Boolean(
    extractYouTubeId(savedSnapshot.youtubeId) || props.video?.youtubeId
  )
  const hasLocal = Boolean(props.video?.localFilePath)

  if (hasLocal) {
    badges.push({label: t('libraryEntryDialog.badgeLocal'), color: 'primary'})
  }

  if (hasYoutube) {
    badges.push({label: 'YouTube', color: 'grey-7'})
  }

  if (!hasLocal && !hasYoutube) {
    badges.push({label: t('libraryEntryDialog.badgeOnline'), color: 'grey-7'})
  }

  return badges
})

function savedUrlText() {
  const raw = savedSnapshot.youtubeId

  if (!raw) {
    return ''
  }

  const id = extractYouTubeId(raw)

  return id
    ? youtubeWatchUrl(id, extractYouTubeStartTime(raw))
    : raw
}

function viewDurationText() {
  const stored = Number(props.video?.duration)
  const seconds = Number.isFinite(stored) && stored > 0
    ? stored
    : parseDuration(savedSnapshot.duration)

  return seconds > 0 ? formatVideoDuration(seconds) : ''
}

function typeLabel() {
  return typeOptions.value.find(option => option.value === savedSnapshot.type)?.label ||
    savedSnapshot.type ||
    ''
}

const viewRows = computed(() => {
  const values = savedSnapshot
  const video = props.video
  const urlText = savedUrlText()
  const durationText = viewDurationText()
  const hasLocal = Boolean(video?.localFilePath)

  return [
    {
      key: 'tags',
      label: t('videoLibrary.form.tags'),
      value: values.tags.join(', '),
      editable: true
    },
    {
      key: 'description',
      label: t('videoLibrary.form.description'),
      value: values.description,
      empty: !values.description,
      multiline: true,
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
      label: t('videoLibrary.form.youtube'),
      value: urlText,
      empty: !urlText,
      mono: true,
      editable: true
    },
    {
      key: 'originalTitle',
      label: t('videoLibrary.form.originalTitle'),
      value: values.originalTitle,
      empty: !values.originalTitle,
      editable: true
    },
    {
      key: 'duration',
      label: t('videoLibrary.form.duration'),
      value: durationText,
      empty: !durationText,
      editable: true
    },
    {
      key: 'type',
      label: t('videoLibrary.form.type'),
      value: typeLabel(),
      empty: !values.type,
      editable: true
    },
    {
      key: 'category',
      label: t('videoLibrary.form.category'),
      value: values.category,
      empty: !values.category,
      editable: true
    },
    ...(hasLocal
      ? [
        {
          key: 'localPath',
          label: t('videoLibrary.form.localPath'),
          value: String(video?.localFilePath || ''),
          empty: !video?.localFilePath,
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
      label: t('videoLibrary.form.rating'),
      value: String(values.rating),
      editable: true
    }
  ]
})
// endregion VIEW

// region FIELD EDIT
const FIELD_META = {
  tags: {key: 'tags', kind: 'tags', labelKey: 'videoLibrary.form.tags'},
  description: {
    key: 'description',
    kind: 'textarea',
    labelKey: 'videoLibrary.form.description',
    placeholderKey: 'videoLibrary.form.descriptionHint'
  },
  comment: {
    key: 'comment',
    kind: 'textarea',
    labelKey: 'libraryEntryDialog.fields.comment',
    placeholderKey: 'libraryEntryDialog.commentPlaceholder'
  },
  url: {
    key: 'url',
    formKey: 'youtubeId',
    kind: 'text',
    labelKey: 'videoLibrary.form.youtube',
    placeholder: 'https://www.youtube.com/watch?v=…'
  },
  originalTitle: {
    key: 'originalTitle',
    kind: 'text',
    labelKey: 'videoLibrary.form.originalTitle'
  },
  duration: {
    key: 'duration',
    kind: 'text',
    labelKey: 'videoLibrary.form.duration',
    placeholderKey: 'videoLibrary.form.durationHint'
  },
  type: {
    key: 'type',
    kind: 'select',
    labelKey: 'videoLibrary.form.type',
    options: computed(() => typeOptions.value)
  },
  category: {
    key: 'category',
    kind: 'select',
    labelKey: 'videoLibrary.form.category',
    options: videoCategories
  },
  rating: {
    key: 'rating',
    kind: 'rating',
    labelKey: 'videoLibrary.form.rating'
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
    placeholder: meta.placeholderKey
      ? t(meta.placeholderKey)
      : (meta.placeholder || ''),
    options: typeof meta.options === 'object' && meta.options?.value
      ? meta.options.value
      : meta.options
  }
})

const fieldDialogTitle = computed(() => (
  fieldMeta.value
    ? t('libraryEntryDialog.editField', {field: fieldMeta.value.label})
    : ''
))

function formKeyFor(key) {
  return FIELD_META[key]?.formKey || key
}

function valueForDraft(key) {
  const formKey = formKeyFor(key)
  const value = savedSnapshot[formKey]

  if (key === 'tags') {
    return [...(value || [])]
  }

  if (key === 'rating') {
    return Number(value) || 0
  }

  return String(value ?? '')
}

function openFieldEdit(key) {
  if (saving.value || !FIELD_META[key]) {
    return
  }

  fieldEdit.key = key
  fieldEdit.draft = valueForDraft(key)

  if (key === 'tags') {
    resetFieldTagOptions()
  }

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

  if (fieldEdit.key === 'url') {
    return urlErrorFor(fieldEdit.draft)
  }

  return ''
})

const fieldDirty = computed(() => {
  const key = fieldEdit.key

  if (!key) {
    return false
  }

  if (key === 'tags') {
    return !entryValuesEqual(
      normalizeTags(fieldEdit.draft),
      normalizeTags(savedSnapshot.tags)
    )
  }

  if (key === 'rating') {
    return Number(fieldEdit.draft) !== Number(savedSnapshot.rating)
  }

  return String(fieldEdit.draft ?? '').trim() !==
    String(savedSnapshot[formKeyFor(key)] ?? '').trim()
})

const fieldCanSave = computed(
  () => !saving.value &&
    fieldDirty.value &&
    !fieldError.value
)

function commitField(key, draft) {
  if (key === 'tags') {
    const tags = normalizeTags(draft)
    savedSnapshot.tags = [...tags]
    form.tags = [...tags]
    return
  }

  if (key === 'rating') {
    const rating = clampRating(draft)
    savedSnapshot.rating = rating
    form.rating = rating
    return
  }

  const targetKey = formKeyFor(key)
  const value = String(draft ?? '').trim()
  savedSnapshot[targetKey] = value
  form[targetKey] = value
}
// endregion FIELD EDIT

// region VALIDATION & SAVE
function buildPayload(values) {
  const raw = String(values.youtubeId ?? '').trim()
  const id = extractYouTubeId(raw)
  const startTime = extractYouTubeStartTime(raw)
  const youtubePatch = id
    ? {
      youtubeId: id,
      url: youtubeWatchUrl(id, startTime),
      startTime
    }
    : {youtubeId: '', url: '', startTime: null}

  return {
    name: String(values.name ?? '').trim(),
    originalTitle: String(values.originalTitle ?? '').trim() || undefined,
    description: String(values.description ?? '').trim(),
    comment: String(values.comment ?? '').trim(),
    duration: parseDuration(values.duration),
    category: values.category || 'Mixed',
    type: values.type || 'short',
    rating: clampRating(values.rating),
    tags: normalizeTags(values.tags),
    ...youtubePatch
  }
}

function requestMainSave() {
  if (saving.value) {
    return
  }

  if (!canSave.value) {
    showErrors.value = true
    Notify.create({
      type: 'negative',
      message: nameError.value || urlError.value
    })
    return
  }

  const payload = buildPayload(snapshotOf(form))
  saving.value = true

  emit('save', payload, {
    field: null,
    done: ok => {
      saving.value = false

      if (!ok) {
        showErrors.value = true
      }
    }
  })
}

function requestFieldSave() {
  if (saving.value || !fieldCanSave.value || !fieldEdit.key) {
    return
  }

  const key = fieldEdit.key
  const draft = key === 'tags'
    ? normalizeTags(fieldEdit.draft)
    : key === 'rating'
      ? clampRating(fieldEdit.draft)
      : String(fieldEdit.draft ?? '').trim()

  const values = snapshotOf(savedSnapshot)
  const formKey = formKeyFor(key)

  if (key === 'tags') {
    values.tags = draft
  } else if (key === 'rating') {
    values.rating = draft
  } else {
    values[formKey] = draft
  }

  const payload = buildPayload(values)
  saving.value = true

  emit('save', payload, {
    field: key,
    done: ok => {
      saving.value = false

      if (!ok) {
        return
      }

      commitField(key, draft)
      closeFieldEdit()
    }
  })
}

function setFormRating(stars) {
  form.rating = Number(form.rating) === stars ? 0 : stars
}
// endregion VALIDATION & SAVE

function resetDraft() {
  applySnapshot(form, savedSnapshot)
  showErrors.value = false
}
</script>

<style scoped lang="scss">
.video-entry__specific {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.video-entry__rating {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.video-entry__caption {
  color: color-mix(in srgb, currentColor 55%, transparent);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.video-entry__hint {
  flex: 1 1 140px;
  min-width: 0;
}

.video-entry__field-rating {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
</style>
