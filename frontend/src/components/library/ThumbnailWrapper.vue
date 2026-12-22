<template>
  <q-item-section
    side
    class="thumbnail-wrapper"
  >
    <div
      ref="frameEl"
      class="thumbnail-wrapper__frame"
      :class="{
        'thumbnail-wrapper__frame--previewable': canPreview
      }"
      :role="canPreview ? 'button' : undefined"
      :tabindex="canPreview ? 0 : undefined"
      :aria-label="canPreview ? (alt || $t('libraryImagePreview.open')) : undefined"
      @click.stop="openPreview"
      @keydown.enter.prevent.stop="openPreview"
      @keydown.space.prevent.stop="openPreview"
    >
      <q-img
        v-if="displaySrc && showImage"
        :src="displaySrc"
        :alt="alt"
        fit="cover"
        no-spinner
        class="thumbnail-wrapper__image"
      />
      <div
        v-else
        class="thumbnail-wrapper__placeholder"
        aria-hidden="true"
      />
    </div>
  </q-item-section>
</template>

<script setup>
import {computed, onBeforeUnmount, onMounted, ref, watch} from 'vue'

import {openLibraryImagePreview} from '@/composables/useLibraryImagePreview'
import {pinHqCached, unpinHqCached} from '@/services/library/thumbnailHqCache'
import '@/css/library-list.css'

const HQ_SETTLE_MS = 650

const props = defineProps({
  src: {
    type: String,
    default: ''
  },
  alt: {
    type: String,
    default: ''
  },
  // Optionaler asynchroner Low-Res-Loader (z. B. lokales Musik-Cover).
  loadThumb: {
    type: Function,
    default: null
  },
  // Bricht eine noch wartende Low-Res-Anfrage ab, wenn die Zeile den
  // sichtbaren Bereich verlässt (Queue-Schonung).
  cancelThumb: {
    type: Function,
    default: null
  },
  // Optionaler HQ-Loader für sichtbare Zeilen bei Zoom/Ruhe-Debounce.
  loadHq: {
    type: Function,
    default: null
  },
  cancelHq: {
    type: Function,
    default: null
  },
  // Breite des Low-Res-Bildes; bei angezeigter Breite × DPR größer → HQ.
  lowResWidth: {
    type: Number,
    default: 256
  },
  // Direkte Full-Size-Quelle oder asynchroner Loader für den Dialog.
  fullSrc: {
    type: String,
    default: ''
  },
  loadFull: {
    type: Function,
    default: null
  },
  previewable: {
    type: Boolean,
    default: true
  },
  itemKey: {
    type: [String, Number],
    default: ''
  },
  // Key des HQ-Eintrags im `thumbnailHqCache` (nur Blob-URL-Einträge, z. B.
  // `music:<pfad>` / `video:<pfad>`; leer für YouTube-/externe URLs).
  hqCacheKey: {
    type: String,
    default: ''
  }
})

const frameEl = ref(null)
const visible = ref(false)
const loadedSrc = ref('')
const loadingThumb = ref(false)
const hqSrc = ref('')
const frameWidth = ref(0)

let observer = null
let hqObserver = null
let resizeObserver = null
let requestToken = 0
let hqRequestToken = 0
let hqTimer = null
let hqPending = false
let hqFailed = false
let strictVisible = false
let imageVisible = false
let pinnedHqKey = ''

const lowSrc = computed(
  () => (props.loadThumb ? loadedSrc.value : props.src)
)

const displaySrc = computed(() => hqSrc.value || lowSrc.value)

const showImage = computed(
  () => Boolean(displaySrc.value) &&
    (props.loadThumb ? true : (visible.value || Boolean(hqSrc.value)))
)

const canPreview = computed(() => Boolean(
  props.previewable &&
  displaySrc.value &&
  (props.fullSrc || props.loadFull || displaySrc.value)
))

function disconnectLowObserver() {
  observer?.disconnect()
  observer = null
}

function disconnectObserver() {
  disconnectLowObserver()
  hqObserver?.disconnect()
  hqObserver = null
}

function clearHqTimer() {
  if (hqTimer !== null) {
    clearTimeout(hqTimer)
    hqTimer = null
  }
}

function cancelPendingHq() {
  clearHqTimer()

  if (hqPending) {
    hqRequestToken += 1
    hqPending = false
    props.cancelHq?.()
  }
}

function lowResReady() {
  if (!props.loadThumb) {
    return Boolean(props.src) && visible.value
  }

  return Boolean(loadedSrc.value)
}

function needsHq() {
  if (!props.loadHq) {
    return false
  }

  const width = frameWidth.value || frameEl.value?.clientWidth || 0

  if (!width) {
    return false
  }

  const dpr = typeof window !== 'undefined' &&
    Number.isFinite(window.devicePixelRatio)
    ? window.devicePixelRatio
    : 1
  const lowWidth = Number(props.lowResWidth) || 256

  return width * dpr > lowWidth + 0.5
}

function releaseHqPin() {
  if (!pinnedHqKey) {
    return
  }

  const key = pinnedHqKey
  pinnedHqKey = ''
  unpinHqCached(key)
}

// Hält die aktuell angezeigte HQ-Blob-URL im Cache gepinnt, damit die
// LRU-Eviction sie nicht widerruft, solange sie sichtbar ist. Wechselt der
// Key, wird zuerst der alte Pin gelöst; nicht vorhandene Einträge (z. B.
// YouTube-Fallback) werden vom Cache ignoriert.
function syncHqPin() {
  const wanted = hqSrc.value ? String(props.hqCacheKey || '') : ''

  if (pinnedHqKey === wanted) {
    return
  }

  releaseHqPin()

  if (wanted && pinHqCached(wanted) > 0) {
    pinnedHqKey = wanted
  }
}

async function startHqLoad() {
  if (
    !props.loadHq ||
    hqSrc.value ||
    hqFailed ||
    !strictVisible ||
    !lowResReady() ||
    !needsHq()
  ) {
    return
  }

  const token = ++hqRequestToken
  hqPending = true

  try {
    const url = await props.loadHq()

    if (token !== hqRequestToken) {
      return
    }

    const value = String(url || '')

    if (value) {
      hqSrc.value = value
      syncHqPin()
    } else {
      hqFailed = true
    }
  } catch {
    if (token === hqRequestToken) {
      hqFailed = true
    }
  } finally {
    if (token === hqRequestToken) {
      hqPending = false
    }
  }
}

function scheduleHq() {
  if (!props.loadHq || hqSrc.value || hqFailed) {
    return
  }

  const active = strictVisible && lowResReady() && needsHq()

  if (!active) {
    clearHqTimer()

    if (hqPending) {
      hqRequestToken += 1
      hqPending = false
      props.cancelHq?.()
    }

    return
  }

  if (hqTimer !== null || hqPending) {
    return
  }

  hqTimer = setTimeout(() => {
    hqTimer = null
    void startHqLoad()
  }, HQ_SETTLE_MS)
}

function updateFrameWidth() {
  const width = frameEl.value?.clientWidth || 0

  if (width !== frameWidth.value) {
    frameWidth.value = width
  }

  scheduleHq()
}

function handleHqVisibility(isVisible) {
  strictVisible = isVisible

  if (isVisible) {
    scheduleHq()
    return
  }

  cancelPendingHq()
}

async function startThumbLoad() {
  if (!props.loadThumb || loadingThumb.value || loadedSrc.value) {
    return
  }

  const token = ++requestToken
  loadingThumb.value = true

  try {
    const url = await props.loadThumb()

    if (token !== requestToken) {
      return
    }

    loadedSrc.value = url || ''

    if (loadedSrc.value) {
      disconnectLowObserver()
      scheduleHq()
    }
  } catch {
    // Kein Cover verfügbar – Platzhalter bleibt.
  } finally {
    if (token === requestToken) {
      loadingThumb.value = false
    }
  }
}

function handleVisibility(isVisible) {
  imageVisible = isVisible

  if (isVisible) {
    visible.value = true

    if (props.loadThumb) {
      void startThumbLoad()
    } else if (props.src) {
      disconnectLowObserver()
    }

    scheduleHq()
    return
  }

  if (props.loadThumb && !loadedSrc.value) {
    requestToken += 1
    loadingThumb.value = false
    props.cancelThumb?.()
  }

  cancelPendingHq()
}

function observeFrame() {
  disconnectObserver()

  if (!frameEl.value) {
    return
  }

  if (typeof IntersectionObserver === 'undefined') {
    handleVisibility(true)
    handleHqVisibility(true)
    return
  }

  observer = new IntersectionObserver(entries => {
    const entry = entries[entries.length - 1]

    if (entry) {
      handleVisibility(entry.isIntersecting)
    }
  }, {
    root: null,
    rootMargin: '240px 0px',
    threshold: 0
  })

  hqObserver = new IntersectionObserver(entries => {
    const entry = entries[entries.length - 1]

    if (entry) {
      handleHqVisibility(entry.isIntersecting)
    }
  }, {
    root: null,
    rootMargin: '0px',
    threshold: 0
  })

  observer.observe(frameEl.value)
  hqObserver.observe(frameEl.value)
}

function resetState() {
  requestToken += 1
  hqRequestToken += 1
  disconnectObserver()
  cancelPendingHq()
  hqPending = false

  if (props.loadThumb && !loadedSrc.value) {
    props.cancelThumb?.()
  }

  releaseHqPin()
  visible.value = false
  loadedSrc.value = ''
  loadingThumb.value = false
  hqSrc.value = ''
  hqFailed = false
  strictVisible = false
  frameWidth.value = 0
  imageVisible = false
}

function openPreview() {
  if (!canPreview.value) {
    return
  }

  const thumb = displaySrc.value || ''

  openLibraryImagePreview({
    alt: props.alt,
    thumbSrc: thumb,
    fullSrc: props.loadFull ? '' : (props.fullSrc || thumb),
    loadFull: props.loadFull
  })
}

function handleWindowResize() {
  updateFrameWidth()
}

watch(
  () => props.itemKey,
  () => {
    resetState()
    observeFrame()
    updateFrameWidth()
  }
)

watch(
  [() => props.src, () => props.loadThumb, () => props.loadHq, () => props.lowResWidth],
  () => {
    if (imageVisible && props.loadThumb && !loadedSrc.value) {
      void startThumbLoad()
    }

    scheduleHq()
  }
)

watch(
  [hqSrc, () => props.hqCacheKey],
  () => {
    syncHqPin()
  }
)

onMounted(() => {
  observeFrame()
  updateFrameWidth()

  if (typeof ResizeObserver !== 'undefined' && frameEl.value) {
    resizeObserver = new ResizeObserver(() => updateFrameWidth())
    resizeObserver.observe(frameEl.value)
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('resize', handleWindowResize)
  }
})

onBeforeUnmount(() => {
  requestToken += 1
  hqRequestToken += 1
  disconnectObserver()
  cancelPendingHq()
  releaseHqPin()
  hqPending = false
  resizeObserver?.disconnect()
  resizeObserver = null

  if (typeof window !== 'undefined') {
    window.removeEventListener('resize', handleWindowResize)
  }

  if (props.loadThumb && !loadedSrc.value && loadingThumb.value) {
    props.cancelThumb?.()
  }
})
</script>

<style scoped>
/* Gleiche Thumbnail-Spalte wie die Video Library: volle Zeilenhöhe, 16:9, max. 2/12 Breite. */
.thumbnail-wrapper {
  flex: 0 0 auto;
  width: 16.666%;
  width: min(16.666cqw, 200px);
  max-width: 16.666cqw;
  align-self: stretch;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 12px 0 0;
  box-sizing: border-box;
  container-type: size;
  color: inherit;
}

.thumbnail-wrapper__frame {
  width: 100%;
  width: min(100%, calc(100cqh * 16 / 9));
  max-width: 100%;
  max-height: 100%;
  aspect-ratio: 16 / 9;
  align-self: center;
  overflow: hidden;
  border-radius: 6px;
  background: transparent;
}

.thumbnail-wrapper__frame--previewable {
  cursor: zoom-in;
}

.thumbnail-wrapper__frame--previewable:focus-visible {
  outline: 2px solid var(--q-primary);
  outline-offset: 2px;
}

.thumbnail-wrapper__image {
  display: block;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.28);
  transition: transform 0.18s ease;
}

.thumbnail-wrapper__frame--previewable:hover .thumbnail-wrapper__image {
  transform: scale(1.025);
}

.thumbnail-wrapper__placeholder {
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  border: 1px solid color-mix(in srgb, currentColor 24%, transparent);
  border-radius: 6px;
  background: transparent;
}
</style>

