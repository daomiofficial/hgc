<template>
  <q-dialog
    :model-value="modelValue"
    @update:model-value="setOpen"
  >
    <q-card class="edit-track">
      <q-card-section class="row items-center q-pb-none">
        <div class="text-h6">Eintrag bearbeiten</div>

        <q-space />

        <q-btn
          flat
          round
          dense
          icon="close"
          class="toolbar-btn"
          aria-label="Schließen"
          v-close-popup
        />
      </q-card-section>

      <q-separator class="q-mt-sm" />

      <q-card-section class="edit-track__body">
        <q-input
          v-if="fileWriteCapable"
          v-model="form.fileName"
          outlined
          dense
          hide-bottom-space
          label="Dateiname"
          :disable="!form.writeFile"
          :error="Boolean(fileNameError)"
          :error-message="fileNameError"
        />

        <div
          v-else-if="localPath"
          class="edit-track__path edit-track__path--readonly"
        >
          <q-icon name="mdi-folder-music-outline" />
          <span class="ellipsis">{{ track?.fileName }}</span>
        </div>

        <q-expansion-item
          v-if="fileWriteCapable"
          dense
          class="edit-track__more"
          label="Mehr"
        >
          <div class="edit-track__more-body">
            <q-input
              v-model="form.title"
              outlined
              dense
              hide-bottom-space
              label="Titel"
              maxlength="160"
            />

            <q-input
              v-model="form.artist"
              outlined
              dense
              hide-bottom-space
              label="Interpret"
              maxlength="160"
            />
          </div>
        </q-expansion-item>

        <div class="edit-track__section">
          <div class="edit-track__caption">Quellen</div>

          <div class="edit-track__source-group">
            <div class="edit-track__source-label">MP3</div>

            <div class="edit-track__source-body">
              <div class="edit-track__source-online">
                <div class="edit-track__thumb-row">
                  <img
                    v-if="thumbnailUrl"
                    :src="thumbnailUrl"
                    alt="YouTube-Vorschau"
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
                    v-else-if="form.youtube"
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
                  label="Online"
                  placeholder="https://www.youtube.com/watch?v=…"
                  class="col"
                  @keyup.enter="save"
                >
                  <template #prepend>
                    <q-icon name="mdi-youtube" />
                  </template>
                </q-input>
              </div>

              <q-input
                :model-value="localPath"
                outlined
                dense
                hide-bottom-space
                readonly
                label="Lokal"
                placeholder="Kein lokaler Pfad"
                class="edit-track__path edit-track__path--readonly"
              >
                <template #prepend>
                  <q-icon name="mdi-folder-music-outline" />
                </template>
              </q-input>

              <div
                v-if="form.youtube && !youtubeId"
                class="edit-track__error text-negative"
              >
                Keine gültige YouTube-Video-URL.
              </div>
            </div>
          </div>

          <div class="edit-track__source-group">
            <div class="edit-track__source-label">Video</div>

            <div class="edit-track__source-body">
              <div class="edit-track__source-online">
                <div class="edit-track__thumb-row">
                  <img
                    v-if="thumbnailUrl"
                    :src="thumbnailUrl"
                    alt="YouTube-Vorschau"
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
                    v-else-if="form.youtube"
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
                  label="Online"
                  placeholder="gleiche URL wie MP3 (vorerst)"
                  class="col"
                >
                  <template #prepend>
                    <q-icon name="mdi-youtube" />
                  </template>
                </q-input>
              </div>

              <!-- TODO: eigene lokale Videoquelle verknüpfen (FSA-Handle). -->
              <q-input
                model-value=""
                outlined
                dense
                hide-bottom-space
                readonly
                disable
                label="Lokal"
                placeholder="Noch nicht verknüpft"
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
          <div class="edit-track__caption">Bewertung</div>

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
              :aria-label="`${star} von 5 Sternen`"
              @click="setRating(star)"
            />
          </div>
        </div>

        <div class="edit-track__section">
          <div class="edit-track__caption">Datei</div>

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
            <span class="ellipsis">Kein lokaler Pfad (Online-Eintrag)</span>
          </div>

          <q-select
            v-model="form.tags"
            :options="tagOptions"
            multiple
            use-chips
            use-input
            new-value-mode="add-unique"
            input-debounce="0"
            label="Tags"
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
            label="Genre"
            hint="Enter fügt ein Genre hinzu"
            dense
            outlined
            options-dense
          />

          <q-expansion-item
            v-if="isLocal && fileWriteCapable"
            dense
            class="edit-track__more"
            label="Mehr"
          >
            <div
              v-if="form.writeFile && tagSpace"
              class="edit-track__status text-grey-6"
            >
              <template v-if="tagSpace.ok">
                Freier Platz im ID3-Tag: <strong>{{ tagSpace.freeBytes }} B</strong>
                <span v-if="tagSpace.hasHgc"> · HGC-Tags vorhanden (wird ersetzt)</span>
                <span v-if="tagSpace.freeBytes < 100"> · reicht vermutlich nicht für neue Tags</span>
              </template>
              <template v-else>
                Kein lesbarer ID3v2-Tag – Schreiben nicht möglich.
              </template>
            </div>

            <div class="edit-track__status text-grey-6">
              Maximal 30 Tags · ID3v2.3/2.4 · Datei-Writes nur am PC in
              Chromium-Browsern.
            </div>
          </q-expansion-item>

          <div
            v-else-if="isLocal && !fileWriteCapable"
            class="edit-track__status text-grey-6"
          >
            Datei-Tags und Umbenennen gehen nur am PC in Chromium-Browsern –
            hier bleiben Änderungen in HGC.
          </div>
        </div>
      </q-card-section>

      <q-separator />

      <q-card-actions class="edit-track__actions" align="right">
        <div
          v-if="fileWriteCapable"
          class="edit-track__write-row"
        >
          <q-checkbox
            v-model="form.writeFile"
            dense
            label="Änderungen in die MP3 schreiben"
          />

          <q-icon
            name="mdi-information-outline"
            size="14px"
            class="edit-track__info"
          >
            <q-tooltip>
              Bewertung (POPM), Titel/Interpret, Tags (TXXX) und ein geänderter
              Dateiname landen in der Datei. Ohne Haken bleibt alles in HGC.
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
          label="Abbrechen"
          class="toolbar-btn"
          v-close-popup
        />

        <div
          v-if="fileWriteCapable && form.writeFile"
          class="edit-track__save-wrap"
        >
          <q-btn
            unelevated
            no-caps
            color="primary"
            label="Speichern"
            class="toolbar-btn"
            :disable="!canSave"
            @click="save"
          />

          <q-tooltip max-width="320px">
            <div class="edit-track__summary">
              <div class="edit-track__summary-title">
                Wird in die MP3 geschrieben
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
          label="Speichern"
          class="toolbar-btn"
          :disable="!canSave"
          @click="save"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {computed, reactive, watch} from 'vue'
import {Notify} from 'quasar'

import {extractYouTubeId} from '@/utils/youtube'

const MAX_TAGS = 30

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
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

const emit = defineEmits(['update:modelValue', 'save'])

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

const localPath = computed(
  () => props.track?.audio?.path || props.track?.path || ''
)

const isLocal = computed(() => Boolean(props.track?.audio) || Boolean(localPath.value))

const isMp3 = computed(() => /\.mp3$/i.test(
  String(props.track?.fileName || props.track?.path || '')
))

const fileWriteCapable = computed(
  () => props.writeCapable && isLocal.value && isMp3.value
)

const canRename = computed(
  () => fileWriteCapable.value && Boolean(props.track?.fileName)
)

// `clearable` setzt den Wert auf `null` – daher überall als String lesen.
const titleValue = computed(() => String(form.title ?? ''))
const urlValue = computed(() => String(form.youtube ?? ''))

const youtubeId = computed(() => extractYouTubeId(urlValue.value))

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
    return 'Dateiname darf nicht leer sein.'
  }

  if (/[\\/:*?"<>|]/.test(name)) {
    return 'Ungültige Zeichen: \\ / : * ? " < > |'
  }

  if (name.startsWith('.')) {
    return 'Dateiname darf nicht mit einem Punkt beginnen.'
  }

  const oldExtension = (track.fileName.match(/\.[^.]+$/) || [''])[0].toLowerCase()
  const nextExtension = (name.match(/\.[^.]+$/) || [''])[0].toLowerCase()

  if (oldExtension && nextExtension !== oldExtension) {
    return `Die Endung muss ${oldExtension} bleiben.`
  }

  return ''
})

const canSave = computed(() => (
  !urlInvalid.value &&
  !fileNameError.value &&
  Boolean(titleValue.value.trim() || urlValue.value.trim())
))

const blockReason = computed(() => {
  if (urlInvalid.value) {
    return 'YouTube-URL nicht erkannt.'
  }

  if (fileNameError.value) {
    return fileNameError.value
  }

  return 'Titel oder YouTube-URL eingeben.'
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

  push('Dateiname', form.fileName, track.fileName)
  push('Titel', form.title, track.title)
  push('Interpret', form.artist, track.artist)
  push('MP3 online', form.youtube, track.video?.url || track.youtubeId || '')
  push('MP3 lokal', localPath.value, localPath.value)
  push('Video online', form.youtube, track.video?.url || track.youtubeId || '')
  push('Video lokal', '', '')
  push(
    'Bewertung',
    form.rating ? `${form.rating}/5` : '—',
    track.rating ? `${track.rating}/5` : '—'
  )
  push('Tags', form.tags.join(', '), (track.tags || []).join(', '))
  push('Genre', form.genres.join(', '), track.genre)

  return rows
})

function setRating(stars) {
  form.rating = form.rating === stars ? 0 : stars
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
  () => [props.modelValue, props.track],
  ([open, track]) => {
    if (open) {
      fillForm(track)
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

function save() {
  if (urlInvalid.value) {
    Notify.create({
      type: 'negative',
      message: 'YouTube-URL nicht erkannt. Bitte Video-Link oder ID prüfen.'
    })

    return
  }

  if (!canSave.value) {
    return
  }

  const tags = [...new Set(
    form.tags
    .map(tag => String(tag).trim())
    .filter(Boolean)
  )]

  if (tags.length > MAX_TAGS) {
    Notify.create({
      type: 'warning',
      message: `Maximal ${MAX_TAGS} Tags pro Datei – die übrigen wurden nicht übernommen.`
    })
    tags.length = MAX_TAGS
  }

  const fileName = String(form.fileName ?? '').trim()
  const writeFile = fileWriteCapable.value && form.writeFile
  const genres = [...new Set(
    form.genres.map(item => String(item).trim()).filter(Boolean)
  )]

  emit('save', {
    title: titleValue.value.trim(),
    artist: String(form.artist ?? '').trim(),
    youtubeUrl: urlValue.value.trim(),
    rating: form.rating,
    tags,
    genres,
    genre: genres.join(', '),
    fileName,
    writeRating: writeFile && form.rating > 0,
    writeTags: writeFile,
    rename: writeFile &&
      canRename.value &&
      Boolean(fileName) &&
      fileName !== (props.track?.fileName || '')
  })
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

.edit-track__source-online {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

/* Mini-Vorschau pro Online-Zeile; Höhe = Eingabefeld, Breite 16:9. */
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

.edit-track__more-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 4px 0 2px;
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

.edit-track__error {
  margin-top: -4px;
  font-size: 11px;
  line-height: 1.3;
}
</style>
