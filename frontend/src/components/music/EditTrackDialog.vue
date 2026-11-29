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

      <q-card-section class="q-gutter-md edit-track__body">
        <q-input
          v-model="form.title"
          outlined
          dense
          label="Titel"
          maxlength="160"
        />

        <q-input
          v-if="localPath"
          :model-value="localPath"
          outlined
          dense
          readonly
          label="Lokaler Dateipfad"
          hint="Datei im verbundenen Musikordner – wird hier nicht verändert."
          class="edit-track__path"
        >
          <template #prepend>
            <q-icon name="mdi-folder-music-outline" />
          </template>
        </q-input>

        <q-input
          v-else
          model-value="Kein lokaler Pfad (Online-Eintrag)"
          outlined
          dense
          readonly
          label="Lokaler Dateipfad"
        >
          <template #prepend>
            <q-icon name="mdi-cloud-outline" />
          </template>
        </q-input>

        <div>
          <q-input
            v-model="form.youtube"
            outlined
            dense
            clearable
            label="YouTube-Video-URL oder ID"
            placeholder="https://www.youtube.com/watch?v=…"
            @keyup.enter="save"
          >
            <template #prepend>
              <q-icon name="mdi-youtube" />
            </template>
          </q-input>

          <div
            v-if="form.youtube && !youtubeId"
            class="text-caption text-negative q-mt-xs"
          >
            Keine gültige YouTube-Video-URL.
          </div>

          <div
            v-else-if="youtubeId"
            class="text-caption text-positive q-mt-xs"
          >
            Video erkannt: {{ youtubeId }}
          </div>

          <div
            v-else
            class="text-caption text-grey-6 q-mt-xs"
          >
            Optional · ohne Videoquelle bleibt der Eintrag rein lokal.
          </div>
        </div>

        <q-input
          v-if="onlinePath"
          :model-value="onlinePath"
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
          v-if="thumbnailUrl"
          class="edit-track__preview"
        >
          <img
            :src="thumbnailUrl"
            alt="YouTube-Vorschau"
          >
        </div>
      </q-card-section>

      <q-card-actions class="edit-track__actions" align="right">
        <div
          v-if="!canSave"
          class="edit-track__hint text-caption text-negative q-mr-auto"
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

        <q-btn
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

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },

  // Der zu bearbeitende Eintrag (lokal oder Online-Library).
  track: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['update:modelValue', 'save'])

const form = reactive({
  title: '',
  youtube: ''
})

const localPath = computed(
  () => props.track?.audio?.path || props.track?.path || ''
)

// `clearable` setzt den Wert auf `null` – daher überall als String lesen.
const titleValue = computed(() => String(form.title ?? ''))
const urlValue = computed(() => String(form.youtube ?? ''))

const youtubeId = computed(() => extractYouTubeId(urlValue.value))

const urlInvalid = computed(
  () => Boolean(urlValue.value.trim()) && !youtubeId.value
)

const onlinePath = computed(
  () => (youtubeId.value
    ? `https://www.youtube.com/watch?v=${youtubeId.value}`
    : '')
)

const thumbnailUrl = computed(
  () => (youtubeId.value
    ? `https://i.ytimg.com/vi/${youtubeId.value}/hqdefault.jpg`
    : '')
)

const canSave = computed(
  () => !urlInvalid.value &&
    Boolean(titleValue.value.trim() || urlValue.value.trim())
)

const blockReason = computed(() => (
  urlInvalid.value
    ? 'YouTube-URL nicht erkannt.'
    : 'Titel oder YouTube-URL eingeben.'
))

function fillForm(track) {
  form.title = track?.title || ''
  form.youtube = track?.video?.url || track?.video?.youtubeId ||
    track?.url || track?.youtubeId || ''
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

  emit('save', {
    title: titleValue.value.trim(),
    youtubeUrl: urlValue.value.trim()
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
  max-height: 62vh;
  overflow-y: auto;
}

.edit-track__actions {
  flex-wrap: wrap;
  row-gap: 6px;
}

.edit-track__hint {
  min-width: 0;
}

/* Pfade in Monospace, damit Unterschiede sichtbar bleiben. */
.edit-track__path :deep(input) {
  font-family: monospace;
  font-size: 12px;
}

.edit-track__preview {
  overflow: hidden;
  width: 100%;
  max-width: 260px;
  margin: 0 auto;
  aspect-ratio: 16 / 9;
  border-radius: 12px;
  background: #000;
}

.edit-track__preview img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
