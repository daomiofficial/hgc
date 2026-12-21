<!--
  MUSIC-RATING-STAR

  Einzelner Favoriten-Stern mit zwei Gesten:
  - Klick/Tap: 0/5-Toggle wie bisher.
  - Halten oder nach links ziehen: Links vom Stern öffnet ein direkt
    angedocktes Menü mit den vier restlichen Sternen (1–4). Der geklickte
    Stern ist dabei Stern 5. Ziehen nach links und Loslassen setzt die
    Bewertung auf den Stern unter dem Zeiger (5 → 4 → 3 → 2 → 1).
-->
<template>
  <q-btn
    ref="buttonRef"
    dense
    flat
    round
    size="sm"
    class="toolbar-btn music-library__favorite music-library__rating-star"
    :class="{
      'music-library__favorite--active': displayFilled,
      'music-library__rating-star--dragging': gestureActive
    }"
    :icon="displayFilled ? 'mdi-star' : 'mdi-star-outline'"
    :color="displayFilled ? 'primary' : undefined"
    :aria-label="ariaLabel"
    :aria-pressed="props.rating >= 5 ? 'true' : 'false'"
    @pointerdown="onPointerDown"
    @click.stop="onClick"
    @contextmenu.prevent
    @dragstart.prevent
  >
    <q-tooltip v-if="!gestureActive">
      {{ tooltip }}
    </q-tooltip>

    <QMenuWrapper
      v-model="menuOpen"
      class="music-library__rating-menu"
      anchor="center left"
      self="center right"
      :offset="[0, 0]"
      no-parent-event
      persistent
      :show-header="false"
    >
      <div
        class="music-library__rating-menu-row"
        @pointerdown.prevent
      >
        <q-btn
          v-for="star in 4"
          :key="star"
          :ref="el => setMenuStarRef(star, el)"
          dense
          flat
          round
          tabindex="-1"
          class="toolbar-btn music-library__rating-menu-star"
          :class="{ 'music-library__rating-menu-star--filled': displayMenuValue >= star }"
          :icon="displayMenuValue >= star ? 'mdi-star' : 'mdi-star-outline'"
          :color="displayMenuValue >= star ? 'primary' : undefined"
          :aria-label="$t('musicRating.starAria', {star})"
          @click.stop="selectMenuStar(star)"
        />
      </div>
    </QMenuWrapper>
  </q-btn>
</template>

<script setup>
import {computed, nextTick, onBeforeUnmount, ref, watch} from 'vue'

import QMenuWrapper from '@/components/general/QMenuWrapper.vue'
import {useI18n} from 'vue-i18n'

const {t} = useI18n()

const props = defineProps({
  rating: {
    type: Number,
    default: 0
  }
})

const emit = defineEmits(['update:rating'])

const HOLD_DELAY_MS = 220
const DRAG_THRESHOLD_PX = 6
const MOVE_CANCEL_PX = 10
const VERTICAL_TOLERANCE_PX = 18

const buttonRef = ref(null)
const menuOpen = ref(false)
const gestureActive = ref(false)
const previewValue = ref(0)
const menuStarElements = new Map()

let gesture = null
let holdTimer = null
let suppressClick = false
let suppressTimer = null

const displayValue = computed(
  () => (gestureActive.value ? previewValue.value : Number(props.rating) || 0)
)

const displayMenuValue = computed(() =>
  gestureActive.value ? previewValue.value : Number(props.rating) || 0
)

const displayFilled = computed(() => displayValue.value >= 5)

const tooltip = computed(() =>
  props.rating >= 5
    ? t('musicRating.remove')
    : t('musicRating.add')
)

const ariaLabel = computed(() =>
  props.rating >= 5
    ? t('musicRating.remove')
    : t('musicRating.add')
)

function getButtonElement() {
  return buttonRef.value?.$el ?? buttonRef.value ?? null
}

function setMenuStarRef(star, el) {
  const element = el?.$el ?? el

  if (element) {
    menuStarElements.set(star, element)
  } else {
    menuStarElements.delete(star)
  }
}

function clearHoldTimer() {
  if (holdTimer !== null) {
    clearTimeout(holdTimer)
    holdTimer = null
  }
}

function markSuppressClick() {
  suppressClick = true

  if (suppressTimer !== null) {
    clearTimeout(suppressTimer)
  }

  suppressTimer = setTimeout(() => {
    suppressClick = false
    suppressTimer = null
  }, 120)
}

function closeMenu() {
  menuOpen.value = false
  gestureActive.value = false
  previewValue.value = 0
}

function cleanupGesture(state = gesture) {
  clearHoldTimer()
  window.removeEventListener('pointermove', onWindowPointerMove)
  window.removeEventListener('pointerup', onWindowPointerUp)
  window.removeEventListener('pointercancel', onWindowPointerCancel)
  window.removeEventListener('keydown', onWindowKeyDown)

  if (state?.captured && state.pointerId !== undefined) {
    try {
      getButtonElement()?.releasePointerCapture?.(state.pointerId)
    } catch {
      // Pointer wurde bereits freigegeben.
    }
  }

  if (gesture === state) {
    gesture = null
  }
}

function hitTestRating(clientX, clientY) {
  const mainEl = getButtonElement()
  const mainRect = mainEl?.getBoundingClientRect?.()

  if (!mainRect) {
    return null
  }

  const items = []

  for (let star = 1; star <= 4; star += 1) {
    const el = menuStarElements.get(star)
    const rect = el?.getBoundingClientRect?.()

    if (rect && rect.width > 0) {
      items.push({value: star, rect, centerX: rect.left + rect.width / 2})
    }
  }

  if (!items.length) {
    // Menü ist noch nicht positioniert: grob anhand des Haupt-Sterns schätzen.
    if (
      clientY < mainRect.top - VERTICAL_TOLERANCE_PX ||
      clientY > mainRect.bottom + VERTICAL_TOLERANCE_PX
    ) {
      return null
    }

    if (clientX >= mainRect.left) {
      return 5
    }

    const pitch = mainRect.width || 32
    const stepsLeft = Math.ceil((mainRect.left - clientX) / pitch)

    return Math.max(1, Math.min(4, 5 - stepsLeft))
  }

  items.push({
    value: 5,
    rect: mainRect,
    centerX: mainRect.left + mainRect.width / 2
  })

  const minTop = Math.min(...items.map(item => item.rect.top))
  const maxBottom = Math.max(...items.map(item => item.rect.bottom))

  if (
    clientY < minTop - VERTICAL_TOLERANCE_PX ||
    clientY > maxBottom + VERTICAL_TOLERANCE_PX
  ) {
    return null
  }

  for (const item of items) {
    if (
      clientX >= item.rect.left &&
      clientX <= item.rect.right &&
      clientY >= item.rect.top - VERTICAL_TOLERANCE_PX &&
      clientY <= item.rect.bottom + VERTICAL_TOLERANCE_PX
    ) {
      return item.value
    }
  }

  let nearest = items[0]
  let nearestDistance = Math.abs(clientX - nearest.centerX)

  for (const item of items.slice(1)) {
    const distance = Math.abs(clientX - item.centerX)

    if (distance < nearestDistance) {
      nearest = item
      nearestDistance = distance
    }
  }

  return nearest.value
}

function updatePreviewFromPoint(clientX, clientY) {
  const value = hitTestRating(clientX, clientY)

  if (value != null) {
    previewValue.value = value

    if (gesture) {
      gesture.lastValue = value
    }
  }
}

function activateGesture() {
  if (!gesture || gesture.activated) {
    return
  }

  clearHoldTimer()
  gesture.activated = true
  gesture.suppressClick = true
  gesture.lastValue = 5

  previewValue.value = 5
  gestureActive.value = true
  menuOpen.value = true

  nextTick(() => {
    if (gesture?.activated) {
      updatePreviewFromPoint(gesture.lastX, gesture.lastY)
    }
  })
}

function onPointerDown(event) {
  if (gesture) {
    return
  }

  if (event.pointerType === 'mouse' && event.button !== 0) {
    return
  }

  const state = {
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    lastX: event.clientX,
    lastY: event.clientY,
    lastValue: 5,
    activated: false,
    captured: false,
    suppressClick: false
  }

  gesture = state

  const button = getButtonElement()

  if (button?.setPointerCapture) {
    try {
      button.setPointerCapture(event.pointerId)
      state.captured = true
    } catch {
      state.captured = false
    }
  }

  window.addEventListener('pointermove', onWindowPointerMove)
  window.addEventListener('pointerup', onWindowPointerUp)
  window.addEventListener('pointercancel', onWindowPointerCancel)
  window.addEventListener('keydown', onWindowKeyDown)

  holdTimer = setTimeout(() => {
    holdTimer = null

    if (gesture && !gesture.activated) {
      activateGesture()
    }
  }, HOLD_DELAY_MS)
}

function onWindowPointerMove(event) {
  if (!gesture || event.pointerId !== gesture.pointerId) {
    return
  }

  gesture.lastX = event.clientX
  gesture.lastY = event.clientY

  if (!gesture.activated) {
    const dx = event.clientX - gesture.startX
    const dy = event.clientY - gesture.startY

    if (dx <= -DRAG_THRESHOLD_PX && Math.abs(dx) >= Math.abs(dy)) {
      activateGesture()
      updatePreviewFromPoint(event.clientX, event.clientY)
      return
    }

    if (Math.hypot(dx, dy) > MOVE_CANCEL_PX) {
      const state = gesture
      cleanupGesture(state)
      markSuppressClick()
      closeMenu()
    }

    return
  }

  updatePreviewFromPoint(event.clientX, event.clientY)
}

function finishActivatedGesture(state, event) {
  const releaseValue = hitTestRating(event.clientX, event.clientY)
  cleanupGesture(state)
  closeMenu()
  markSuppressClick()

  if (releaseValue != null) {
    emit('update:rating', releaseValue)
  }
}

function onWindowPointerUp(event) {
  if (!gesture || event.pointerId !== gesture.pointerId) {
    return
  }

  const state = gesture

  if (state.activated) {
    finishActivatedGesture(state, event)
    return
  }

  cleanupGesture(state)
}

function onWindowPointerCancel(event) {
  if (!gesture || event.pointerId !== gesture.pointerId) {
    return
  }

  const state = gesture
  const wasActivated = state.activated

  cleanupGesture(state)
  closeMenu()

  if (wasActivated) {
    markSuppressClick()
  }
}

function onWindowKeyDown(event) {
  if (event.key !== 'Escape' || !gesture?.activated) {
    return
  }

  event.preventDefault()
  const state = gesture
  cleanupGesture(state)
  closeMenu()
  markSuppressClick()
}

function onClick(event) {
  event?.stopPropagation?.()

  if (suppressClick || gesture?.suppressClick) {
    suppressClick = false
    return
  }

  emit('update:rating', props.rating >= 5 ? 0 : 5)
}

function selectMenuStar(star) {
  if (gesture) {
    return
  }

  emit('update:rating', star)
  closeMenu()
}

watch(menuOpen, open => {
  if (!open && gesture?.activated) {
    const state = gesture
    cleanupGesture(state)
    gestureActive.value = false
    previewValue.value = 0
    markSuppressClick()
  }
})

onBeforeUnmount(() => {
  cleanupGesture()

  if (suppressTimer !== null) {
    clearTimeout(suppressTimer)
    suppressTimer = null
  }
})
</script>

<style>
.music-library__rating-star {
  touch-action: none;
  -webkit-user-select: none;
  user-select: none;
}

/* Ein-Klick-Favorit: gefüllter Stern mit sanftem Glow. */
.music-library__favorite {
  transition:
    color 0.15s ease,
    background-color 0.15s ease,
    box-shadow 0.15s ease;
}

.music-library__favorite--active {
  background: color-mix(in srgb, var(--q-primary) 16%, transparent);
  box-shadow: 0 0 10px color-mix(in srgb, var(--q-primary) 55%, transparent);
}

.music-library__favorite--active .q-icon {
  filter: drop-shadow(
    0 0 5px color-mix(in srgb, var(--q-primary) 75%, transparent)
  );
}

.music-library__rating-star--dragging {
  cursor: ew-resize;
  background: color-mix(in srgb, var(--q-primary) 16%, transparent);
  box-shadow: 0 0 10px color-mix(in srgb, var(--q-primary) 45%, transparent);
}

/* Direkt links an den Stern angedocktes Menü (kein Abstand, keine Überlaufkante). */
.music-library__rating-menu {
  min-width: 0 !important;
  padding: 0 !important;
  overflow: hidden;
  border-right: 0 !important;
  border-radius: 16px 0 0 16px !important;
}

.music-library__rating-menu .q-menu-wrapper__body,
.music-library__rating-menu .q-menu-wrapper__scroll {
  padding: 0;
  overflow: visible;
}

.music-library__rating-menu-row {
  display: flex;
  align-items: center;
  height: 32px;
  padding: 0 2px 0 4px;
}

.music-library__rating-menu-star {
  width: 28px !important;
  min-width: 28px !important;
  height: 28px !important;
  min-height: 28px !important;
  padding: 0 !important;
  box-shadow: none;
}

.music-library__rating-menu-star .q-icon {
  font-size: 18px;
}

.music-library__rating-menu-star--filled {
  color: var(--q-primary);
}
</style>
