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
import '@/css/library-list.css'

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
  }
})

const frameEl = ref(null)
const visible = ref(false)
const loadedSrc = ref('')
const loadingThumb = ref(false)

let observer = null
let requestToken = 0
let imageVisible = false

const displaySrc = computed(
  () => (props.loadThumb ? loadedSrc.value : props.src)
)

const showImage = computed(
  () => Boolean(displaySrc.value) && (props.loadThumb ? true : visible.value)
)

const canPreview = computed(() => Boolean(
  props.previewable &&
  displaySrc.value &&
  (props.fullSrc || props.loadFull || displaySrc.value)
))

function disconnectObserver() {
  observer?.disconnect()
  observer = null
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
      disconnectObserver()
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
      disconnectObserver()
    }
    return
  }

  if (props.loadThumb && !loadedSrc.value) {
    requestToken += 1
    loadingThumb.value = false
    props.cancelThumb?.()
  }
}

function observeFrame() {
  disconnectObserver()

  if (!frameEl.value) {
    return
  }

  if (typeof IntersectionObserver === 'undefined') {
    handleVisibility(true)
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

  observer.observe(frameEl.value)
}

function resetState() {
  requestToken += 1
  disconnectObserver()

  if (props.loadThumb && !loadedSrc.value) {
    props.cancelThumb?.()
  }

  visible.value = false
  loadedSrc.value = ''
  loadingThumb.value = false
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

watch(
  () => props.itemKey,
  () => {
    resetState()
    observeFrame()
  }
)

watch(
  [() => props.src, () => props.loadThumb],
  () => {
    if (imageVisible && props.loadThumb && !loadedSrc.value) {
      void startThumbLoad()
    }
  }
)

onMounted(observeFrame)

onBeforeUnmount(() => {
  requestToken += 1
  disconnectObserver()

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

