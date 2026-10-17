<template>
  <q-card class="skill-content-settings">

    <!-- HEADER -->
    <q-card-section class="skill-content-settings__header">
      <div class="skill-content-settings__title">
        Inhalte bearbeiten
      </div>

      <q-btn
        flat
        round
        dense
        icon="close"
        @click="$emit('close')"
      />
    </q-card-section>

    <!-- CONTENT LIST -->
    <q-card-section>
      <VueDraggable
        v-model="localContent"
        class="skill-content-settings__list"
        handle=".skill-content-settings__drag"
        :animation="150"
        item-key="id"
      >
        <q-card
          v-for="block in localContent"
          :key="block.id"
          class="skill-content-settings__item"
          flat
          bordered
        >
          <!-- DRAG HANDLE -->
          <q-icon
            name="drag_indicator"
            class="skill-content-settings__drag"
            size="24px"
          />

          <!-- BLOCK CONTENT -->
          <div class="skill-content-settings__info">

            <!-- BLOCK TYPE -->
            <div class="skill-content-settings__type">
              {{ getBlockLabel(block.type) }}
            </div>

            <!-- TEXT EDITOR -->
            <q-input
              v-if="block.type === 'text'"
              v-model="block.content"
              outlined
              dense
              type="textarea"
              rows="4"
              placeholder="Text eingeben..."
            />

            <!-- VIDEO / YOUTUBE EDITOR -->
            <div
              v-if="block.type === 'youtube' || block.type === 'video'"
              class="column q-gutter-y-xs full-width"
            >
              <q-select
                v-model="block.videoId"
                :options="filteredVideoOptions"
                option-label="label"
                option-value="value"
                emit-value
                map-options
                use-input
                input-debounce="0"
                @filter="filterVideos"
                outlined
                dense
                label="Video aus Bibliothek auswählen"
                placeholder="Video suchen..."
                clearable
              >
                <template #option="scope">
                  <q-item v-bind="scope.itemProps">
                    <q-item-section>
                      <q-item-label>{{ scope.opt.title }}</q-item-label>
                      <q-item-label caption>
                        {{ scope.opt.type }}
                        <template v-if="scope.opt.category">
                          · {{ scope.opt.category }}
                        </template>
                        <span v-if="scope.opt.durationFormatted">
                          · {{ scope.opt.durationFormatted }}
                        </span>
                        <span v-if="scope.opt.description">
                          · {{ scope.opt.description }}
                        </span>
                      </q-item-label>
                    </q-item-section>
                  </q-item>
                </template>
              </q-select>

              <!-- MANUELLE EINGABE / FALLBACK FALLS NICHT IN DER BIBLIOTHEK -->
              <q-input
                v-if="!hasMatchingLibraryVideo(block.videoId)"
                v-model="block.videoId"
                outlined
                dense
                label="Video-ID / YouTube-ID (Manuell)"
                placeholder="z. B. UUID oder YouTube-ID"
              />
            </div>

          </div>

          <!-- REMOVE -->
          <q-btn
            flat
            round
            dense
            icon="delete"
            color="negative"
            @click="removeBlock(block.id)"
          />
        </q-card>
      </VueDraggable>

      <!-- EMPTY STATE -->
      <div
        v-if="localContent.length === 0"
        class="skill-content-settings__empty"
      >
        Noch keine Inhalte vorhanden.
      </div>
    </q-card-section>

    <!-- ADD CONTENT -->
    <q-card-section>
      <div class="skill-content-settings__add-title">
        Inhalt hinzufügen
      </div>

      <div class="skill-content-settings__add-buttons">
        <q-btn
          outline
          icon="notes"
          label="Text"
          @click="addTextBlock"
        />

        <q-btn
          outline
          icon="smart_display"
          label="Video"
          @click="addVideoBlock"
        />
      </div>
    </q-card-section>

    <!-- SAVE -->
    <q-card-actions align="right">
      <q-btn
        unelevated
        color="primary"
        label="Fertig"
        @click="save"
      />
    </q-card-actions>

  </q-card>
</template>

<script setup>
import {computed, ref, watch} from 'vue'
import {VueDraggable} from 'vue-draggable-plus'
import {useStoreVideoLibrary} from '@/stores/workout/storeVideoLibrary'
import {dataVideoLibrary} from '@/data/workout/dataVideoLibrary'
import {formatDuration, parseDuration} from '@/utils/timeUtils'

// PROPS
const props = defineProps({
  content: {
    type: Array,
    default: () => []
  }
})

// EVENTS
const emit = defineEmits([
  'update',
  'close'
])

const storeVideoLibrary = useStoreVideoLibrary()

// LOCAL CONTENT
// Wir bearbeiten zunächst eine lokale Kopie.
// Dadurch verändert Drag & Drop nicht direkt die Parent-Daten.
const localContent = ref(
  props.content.map(block => ({
    ...block,
    videoId: block.videoId || block.youtubeId || ''
  }))
)

// SYNC CONTENT FROM PARENT
// Falls sich der Skill außerhalb dieses Editors ändert,
// übernehmen wir die neuen Inhalte.
watch(
  () => props.content,
  newContent => {
    localContent.value = newContent.map(block => ({
      ...block,
      videoId: block.videoId || block.youtubeId || ''
    }))
  },
  {
    deep: true
  }
)

const videoOptions = computed(() => {
  const allVideos = [...storeVideoLibrary.videos]
  const existingIds = new Set(allVideos.map(v => v.id))
  dataVideoLibrary.forEach(seed => {
    if (seed.id && !existingIds.has(seed.id)) {
      allVideos.push(seed)
    }
  })

  return allVideos.map(v => {
    const title = v.name && v.name !== '-' ? v.name : (v.originalTitle && v.originalTitle !== '-' ? v.originalTitle : v.description || v.youtubeId || v.id)
    const durationSec = typeof v.duration === 'number' ? v.duration : parseDuration(v.duration)
    const durationFormatted = durationSec > 0 ? formatDuration(durationSec) : ''

    return {
      label: title,
      title: title,
      value: v.id,
      type: v.type,
      category: v.category,
      duration: durationSec,
      durationFormatted: durationFormatted,
      description: v.description && v.description !== '-' ? v.description : '',
      youtubeId: v.youtubeId
    }
  })
})

const filteredVideoOptions = ref(videoOptions.value)

watch(videoOptions, newOptions => {
  filteredVideoOptions.value = newOptions
})

const filterVideos = (val, update) => {
  update(() => {
    if (!val) {
      filteredVideoOptions.value = videoOptions.value
      return
    }
    const needle = val.toLowerCase().trim()
    filteredVideoOptions.value = videoOptions.value.filter(v => {
      const title = (v.title || v.label || '').toLowerCase()
      const category = (v.category || '').toLowerCase()
      const type = (v.type || '').toLowerCase()
      const description = (v.description || '').toLowerCase()
      const youtubeId = (v.youtubeId || '').toLowerCase()
      const durationStr = (v.durationFormatted || '').toLowerCase()
      const value = (v.value || '').toLowerCase()

      return (
        title.includes(needle) ||
        category.includes(needle) ||
        type.includes(needle) ||
        description.includes(needle) ||
        youtubeId.includes(needle) ||
        durationStr.includes(needle) ||
        value.includes(needle)
      )
    })
  })
}

const hasMatchingLibraryVideo = videoId => {
  if (!videoId) return true
  return videoOptions.value.some(v => v.value === videoId)
}

// GET BLOCK LABEL
const getBlockLabel = type => {
  if (type === 'text') {
    return 'Text'
  }

  if (type === 'youtube' || type === 'video') {
    return 'Video'
  }

  return 'Unbekannter Inhalt'
}

// ADD TEXT BLOCK
const addTextBlock = () => {
  localContent.value.push({
    id: crypto.randomUUID(),
    type: 'text',
    content: 'Neuer Text'
  })
}

// ADD VIDEO BLOCK
const addVideoBlock = () => {
  localContent.value.push({
    id: crypto.randomUUID(),
    type: 'youtube',
    videoId: ''
  })
}

// REMOVE BLOCK
const removeBlock = id => {
  localContent.value = localContent.value.filter(
    block => block.id !== id
  )
}

// SAVE CONTENT
const save = () => {
  emit(
    'update',
    localContent.value.map(block => {
      const result = { ...block }
      if (result.type === 'youtube' || result.type === 'video') {
        result.videoId = result.videoId || result.youtubeId || ''
      }
      return result
    })
  )

  emit('close')
}
</script>

<style scoped lang="scss">
.skill-content-settings {
  width: 100%;
  max-width: 600px;
}

// HEADER
.skill-content-settings__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.skill-content-settings__title {
  font-size: 20px;
  font-weight: 700;
}

// CONTENT LIST
.skill-content-settings__list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.skill-content-settings__item {
  display: flex;
  align-items: flex-start;
  gap: 8px;

  padding: 12px;
}

.skill-content-settings__drag {
  margin-top: 8px;

  cursor: grab;
  user-select: none;
}

.skill-content-settings__info {
  flex: 1;
  min-width: 0;
}

.skill-content-settings__type {
  margin-bottom: 6px;

  font-weight: 600;
}

// EMPTY STATE
.skill-content-settings__empty {
  padding: 20px 0;

  text-align: center;
}

// ADD CONTENT
.skill-content-settings__add-title {
  margin-bottom: 8px;

  font-weight: 600;
}

.skill-content-settings__add-buttons {
  display: flex;
  gap: 8px;
}
</style>
