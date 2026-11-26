<template>
  <Teleport to="body">
    <div
      ref="bubbleRef"
      class="questline-bubble"
      :style="bubbleStyle"
      role="dialog"
      aria-live="polite"
    >
      <div
        class="questline-bubble__header"
        @pointerdown="startDrag"
      >
        <div class="questline-bubble__heading">
          <div class="questline-bubble__title">{{ title }}</div>
          <div class="questline-bubble__step" v-if="step > 0">
            Schritt {{ step }} von {{ stepCount }}
          </div>
        </div>

        <div
          v-if="imageUrl"
          class="questline-bubble__cover"
        >
          <q-img :src="imageUrl" fit="cover">
            <template #error>
              <q-icon name="mdi-account-voice" size="18px" color="primary"/>
            </template>
          </q-img>
        </div>

        <q-icon
          v-else
          name="mdi-account-voice"
          size="22px"
          color="primary"
        />

        <span class="questline-bubble__grip" aria-hidden="true">
          <q-icon name="mdi-drag-vertical" size="16px"/>
        </span>
      </div>

      <div class="questline-bubble__body">
        <RichTextView :model-value="text"/>
      </div>

      <div
        v-if="actions.length"
        class="questline-bubble__actions questline-bubble__actions--list"
      >
        <QuestlineResponseButton
          v-for="action in actions"
          :key="action.id"
          :title="action.title"
          @select="$emit('select', action)"
        />
      </div>

      <div class="questline-bubble__actions">
        <q-btn
          class="toolbar-btn"
          flat
          no-caps
          color="primary"
          label="Verstanden"
          @click="$emit('advance')"
        />
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'

import RichTextView from '@/components/general/RichTextView.vue'
import QuestlineResponseButton from '@/components/questlines/QuestlineResponseButton.vue'

defineProps({
  title: {type: String, default: ''},
  step: {type: Number, default: 1},
  stepCount: {type: Number, default: 1},
  text: {type: String, default: ''},
  imageUrl: {type: String, default: ''},
  actions: {type: Array, default: () => []}
})

defineEmits(['advance', 'select'])

// Freiflug: Die Bubble schwebt fix über der Seite und lässt sich am Kopf
// frei verschieben. Phase 2 ergänzt das harte Viewport-Safe-Area-Handling;
// hier halten wir sie beim Ziehen schon grob im sichtbaren Bereich.
const EDGE = 16

const bubbleRef = ref(null)
const position = ref(null)
const drag = ref(null)

const bubbleStyle = computed(() => (
  position.value
    ? {left: `${position.value.x}px`, top: `${position.value.y}px`}
    : {}
))

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), Math.max(min, max))
}

function moveTo(x, y) {
  const rect = bubbleRef.value?.getBoundingClientRect()

  if (!rect) {
    return
  }

  position.value = {
    x: clamp(x, EDGE, window.innerWidth - rect.width - EDGE),
    y: clamp(y, EDGE, window.innerHeight - rect.height - EDGE)
  }
}

function startDrag(event) {
  const rect = bubbleRef.value?.getBoundingClientRect()

  if (!rect || event.button !== 0) {
    return
  }

  drag.value = {
    offsetX: event.clientX - rect.left,
    offsetY: event.clientY - rect.top
  }

  position.value = {x: rect.left, y: rect.top}

  window.addEventListener('pointermove', onPointerMove)
  window.addEventListener('pointerup', stopDrag)
  window.addEventListener('pointercancel', stopDrag)
}

function onPointerMove(event) {
  if (!drag.value) {
    return
  }

  moveTo(
    event.clientX - drag.value.offsetX,
    event.clientY - drag.value.offsetY
  )
}

function stopDrag() {
  drag.value = null
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerup', stopDrag)
  window.removeEventListener('pointercancel', stopDrag)
}

// Beim ersten Rendern die Standardposition (unten rechts) in echte
// Koordinaten übernehmen, damit Ziehen nicht springt.
onMounted(() => {
  const rect = bubbleRef.value?.getBoundingClientRect()

  if (rect) {
    position.value = {x: rect.left, y: rect.top}
  }
})

onBeforeUnmount(stopDrag)
</script>

<style scoped>
.questline-bubble {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 6000;

  display: flex;
  flex-direction: column;

  width: min(380px, 92vw);
  max-height: 60vh;

  border: 1px solid color-mix(
    in srgb,
    var(--q-primary) 45%,
    transparent
  );
  border-radius: 12px;
  background: var(--q-dark, #1d1d1d);

  box-shadow:
    0 0 22px color-mix(in srgb, var(--q-primary) 20%, transparent),
    0 16px 36px rgba(0, 0, 0, 0.38);

  overflow: hidden;
}

.questline-bubble__header {
  display: flex;
  align-items: center;
  gap: 10px;

  padding: 10px 12px;

  cursor: grab;
  touch-action: none;
  user-select: none;

  border-bottom: 1px solid color-mix(
    in srgb,
    var(--q-primary) 18%,
    transparent
  );
}

.questline-bubble__header:active {
  cursor: grabbing;
}

.questline-bubble__heading {
  flex: 1 1 auto;
  min-width: 0;
}

.questline-bubble__title {
  overflow: hidden;

  font-size: 15px;
  font-weight: 700;

  text-overflow: ellipsis;
  white-space: nowrap;
}

.questline-bubble__step {
  margin-top: 1px;

  font-size: 11px;
  opacity: 0.65;
}

.questline-bubble__cover {
  flex: 0 0 auto;

  width: 40px;
  height: 40px;
  overflow: hidden;

  border-radius: 50%;
  background: color-mix(in srgb, var(--q-primary) 8%, transparent);
}

.questline-bubble__cover :deep(.q-img__container),
.questline-bubble__cover :deep(img) {
  width: 100%;
  height: 100%;
}

.questline-bubble__grip {
  flex: 0 0 auto;

  opacity: 0.4;
}

.questline-bubble__body {
  flex: 1 1 auto;
  min-height: 0;

  padding: 12px;
  overflow-y: auto;

  font-size: 14px;
  line-height: 1.5;
}

.questline-bubble__actions {
  display: flex;
  justify-content: center;

  padding: 4px 12px 10px;
}

.questline-bubble__actions--list {
  flex-direction: column;
  align-items: stretch;
  gap: 6px;
}
</style>
