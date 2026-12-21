<template>
  <DialogShell
    :model-value="modelValue"
    :title="$t('youtubePlaylist.importTitle')"
    :width="480"
    :persistent="importing"
    @update:model-value="updateOpen"
  >
    <q-card-section class="youtube-playlist-import q-gutter-y-sm">
      <q-input
        v-model="playlistUrl"
        outlined
        dense
        clearable
        :label="$t('musicLibrary.youtubePlaylistUrl')"
        :disable="importing"
        :error="urlInvalid"
        :error-message="urlInvalid ? $t('musicLibrary.invalidPlaylistUrl') : ''"
        @keyup.enter="loadPreview"
      >
        <template #prepend>
          <q-icon name="mdi-playlist-play" />
        </template>
      </q-input>

      <q-input
        v-model="apiKey"
        outlined
        dense
        type="password"
        :label="$t('musicLibrary.apiKeyLabel')"
        :hint="$t('musicLibrary.apiKeyHint')"
        :disable="importing"
        @keyup.enter="preview ? confirmImport() : loadPreview()"
      />

      <div class="text-caption text-grey-6">
        {{ $t('musicLibrary.apiKeyNote') }}
      </div>

      <div
        v-if="preview"
        class="youtube-playlist-import__preview q-pa-sm rounded-borders"
      >
        <div class="text-subtitle2">
          {{ preview.title }}
        </div>
        <div class="text-caption text-grey-6">
          {{ $t('youtubePlaylist.itemCount', {count: preview.items.length}) }}
          <template v-if="preview.channel">
            · {{ preview.channel }}
          </template>
        </div>
      </div>

      <div
        v-if="loading"
        class="text-caption text-grey-6"
      >
        {{ $t('youtubePlaylist.loading') }}
      </div>

      <div
        v-if="errorText"
        class="text-caption text-negative"
      >
        {{ errorText }}
      </div>

      <div
        v-else-if="!preview && !apiKey.trim() && playlistUrl.trim()"
        class="text-caption text-orange-8"
      >
        {{ $t('musicLibrary.apiKeyRequired') }}
      </div>
    </q-card-section>

    <template #actions>
      <BtnWrapper
        flat
        :label="$t('global.label.cancel')"
        :disable="loading || importing"
        @click="close"
      />
      <q-space />
      <BtnWrapper
        v-if="!preview"
        color="primary"
        icon="mdi-magnify"
        :label="$t('youtubePlaylist.load')"
        :loading="loading"
        :disable="!canLoad"
        @click="loadPreview"
      />
      <BtnWrapper
        v-else
        color="primary"
        icon="mdi-playlist-plus"
        :label="$t('youtubePlaylist.importAction')"
        :loading="importing"
        :disable="loading || importing"
        @click="confirmImport"
      />
    </template>
  </DialogShell>
</template>

<script setup>
import {computed, ref, watch} from 'vue'
import {useI18n} from 'vue-i18n'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import DialogShell from '@/components/dialog/DialogShell.vue'
import {
  importYouTubePlaylistPreview,
  loadYouTubePlaylistPreview
} from '@/services/sources/youtubePlaylistImport'
import {useStoreConfig} from '@/stores/storeConfig'
import {extractYouTubePlaylistId} from '@/utils/youtube'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  kind: {
    type: String,
    default: 'video',
    validator: value => ['video', 'music'].includes(value)
  }
})

const emit = defineEmits(['update:modelValue', 'imported'])
const {t} = useI18n()
const configStore = useStoreConfig()

const playlistUrl = ref('')
const apiKey = ref('')
const preview = ref(null)
const loading = ref(false)
const importing = ref(false)
const errorKey = ref('')
const errorMessage = ref('')

const playlistId = computed(() => extractYouTubePlaylistId(playlistUrl.value))
const urlInvalid = computed(() =>
  Boolean(playlistUrl.value.trim()) && !playlistId.value
)
const canLoad = computed(() => Boolean(
  playlistId.value &&
  apiKey.value.trim() &&
  !loading.value &&
  !importing.value
))
const errorText = computed(() => {
  if (errorKey.value === 'invalid-playlist-url') {
    return t('musicLibrary.invalidPlaylistUrl')
  }

  if (errorKey.value === 'api-key-required') {
    return t('musicLibrary.apiKeyRequired')
  }

  return errorMessage.value
})

function resetState() {
  playlistUrl.value = ''
  apiKey.value = configStore.settings.youtubeApiKey || ''
  preview.value = null
  loading.value = false
  importing.value = false
  errorKey.value = ''
  errorMessage.value = ''
}

watch(
  () => props.modelValue,
  open => {
    if (open) {
      resetState()
    }
  }
)

// Eingaben geändert → alte Vorschau darf nicht importiert werden.
watch(
  [playlistUrl, apiKey],
  () => {
    preview.value = null
    errorKey.value = ''
    errorMessage.value = ''
  }
)

function updateOpen(value) {
  if (!importing.value) {
    emit('update:modelValue', value)
  }
}

function close() {
  updateOpen(false)
}

function describeError(error) {
  if (error?.code === 'invalid-playlist-url' || error?.code === 'api-key-required') {
    errorKey.value = error.code
    return
  }

  errorMessage.value = String(error?.message || '').trim() ||
    t('youtubePlaylist.importFailed')
}

async function loadPreview() {
  if (!canLoad.value) {
    if (!playlistId.value) {
      errorKey.value = 'invalid-playlist-url'
    } else if (!apiKey.value.trim()) {
      errorKey.value = 'api-key-required'
    }

    return
  }

  loading.value = true
  errorKey.value = ''
  errorMessage.value = ''

  try {
    preview.value = await loadYouTubePlaylistPreview({
      playlistUrl: playlistUrl.value,
      apiKey: apiKey.value
    })
  } catch (error) {
    console.error('YouTube-Playlist konnte nicht geladen werden:', error)
    describeError(error)
  } finally {
    loading.value = false
  }
}

async function confirmImport() {
  if (!preview.value || importing.value || loading.value) {
    return
  }

  importing.value = true
  errorKey.value = ''
  errorMessage.value = ''

  try {
    const result = await importYouTubePlaylistPreview({
      kind: props.kind,
      preview: preview.value
    })
    const key = apiKey.value.trim()

    if (configStore.settings.youtubeApiKey !== key) {
      configStore.settings.youtubeApiKey = key
      await configStore.saveStore().catch(error => {
        console.error('YouTube-API-Key konnte nicht gespeichert werden:', error)
      })
    }

    emit('imported', result)
    emit('update:modelValue', false)
  } catch (error) {
    console.error('YouTube-Playlist-Import fehlgeschlagen:', error)
    describeError(error)
  } finally {
    importing.value = false
  }
}
</script>

<style scoped>
.youtube-playlist-import__preview {
  border: 1px solid color-mix(in srgb, var(--q-primary) 28%, transparent);
  background: color-mix(in srgb, var(--q-primary) 6%, transparent);
}
</style>
