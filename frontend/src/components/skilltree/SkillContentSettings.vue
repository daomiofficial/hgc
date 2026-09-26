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

            <!-- YOUTUBE EDITOR -->
            <q-input
              v-if="block.type === 'youtube'"
              v-model="block.youtubeId"
              outlined
              dense
              label="YouTube-ID"
              placeholder="z. B. dQw4w9WgXcQ"
            />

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
          label="YouTube"
          @click="addYoutubeBlock"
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
import {ref, watch} from 'vue'
import {VueDraggable} from 'vue-draggable-plus'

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

// LOCAL CONTENT
// Wir bearbeiten zunächst eine lokale Kopie.
// Dadurch verändert Drag & Drop nicht direkt die Parent-Daten.
const localContent = ref(
  props.content.map(block => ({
    ...block
  }))
)

// SYNC CONTENT FROM PARENT
// Falls sich der Skill außerhalb dieses Editors ändert,
// übernehmen wir die neuen Inhalte.
watch(
  () => props.content,
  newContent => {
    localContent.value = newContent.map(block => ({
      ...block
    }))
  },
  {
    deep: true
  }
)

// GET BLOCK LABEL
const getBlockLabel = type => {
  if (type === 'text') {
    return 'Text'
  }

  if (type === 'youtube') {
    return 'YouTube'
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

// ADD YOUTUBE BLOCK
const addYoutubeBlock = () => {
  localContent.value.push({
    id: crypto.randomUUID(),
    type: 'youtube',
    youtubeId: ''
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
    localContent.value.map(block => ({
      ...block
    }))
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
