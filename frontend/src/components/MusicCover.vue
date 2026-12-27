<template>
  <div
    class="music-cover-frame"
    :class="{ 'music-cover-frame--auto': isAuto }"
    :style="frameStyle"
  >
    <div
      class="music-cover"
      :class="{
        'music-cover--fallback': !coverUrl,
        'music-cover--previewable': coverUrl
      }"
      :role="coverUrl ? 'button' : undefined"
      :tabindex="coverUrl ? 0 : undefined"
      :aria-label="coverUrl ? $t('libraryImagePreview.open') : undefined"
      @click="openPreview"
      @keydown.enter.prevent="openPreview"
      @keydown.space.prevent="openPreview"
    >
      <img
        v-if="coverUrl"
        :src="coverUrl"
        :alt="track?.title || $t('musicPage.mediaCover')"
        class="music-cover__image"
      />

      <div v-else class="music-cover__fallback">
        <q-icon name="mdi-music-note" size="72px" />
      </div>
    </div>

    <!-- Cover-Format: 1:1, Auto, 16:9 … -->
    <q-btn
      round
      dense
      flat
      class="music-cover__design-btn toolbar-btn"
      :class="{ 'music-cover__design-btn--menu-open': formatMenuOpen }"
      icon="mdi-aspect-ratio"
      :aria-label="$t('musicCover.format')"
    >
      <q-tooltip>{{ $t('musicCover.format') }}</q-tooltip>

      <q-menu
        v-model="formatMenuOpen"
        anchor="top right"
        self="bottom right"
      >
        <q-list dense style="min-width: 170px">
          <q-item
            v-for="option in musicCoverAspects"
            :key="option.value"
            clickable
            v-close-popup
            :active="option.value === aspect"
            active-class="music-cover__design-item--active"
            @click="selectAspect(option.value)"
          >
            <q-item-section avatar>
              <q-icon :name="option.icon" />
            </q-item-section>

            <q-item-section>
              {{ option.label }}
            </q-item-section>

            <q-item-section v-if="option.value === aspect" side>
              <q-icon name="mdi-check" />
            </q-item-section>
          </q-item>

          <q-separator />

          <q-item-label header>{{ $t('musicCover.size') }}</q-item-label>

          <q-option-group
            :model-value="size"
            :options="sizeOptions"
            type="radio"
            dense
            color="primary"
            class="music-cover__size-options"
            @update:model-value="value => emit('update:size', value)"
          />
        </q-list>
      </q-menu>
    </q-btn>
  </div>
</template>

<script setup>
import {computed, ref} from 'vue'
import {useI18n} from 'vue-i18n'
import {musicCoverAspects} from '@/data/musicCoverAspects'
import {openLibraryImagePreview} from '@/composables/useLibraryImagePreview'

const {t} = useI18n()
const formatMenuOpen = ref(false)

const props = defineProps({
  track: {
    type: Object,
    default: null
  },
  coverUrl: {
    type: String,
    default: ''
  },
  aspect: {
    type: String,
    default: '1:1'
  },

  // Cover-Größe A–C (musCoverSize in hgc-config).
  size: {
    type: String,
    default: 'b'
  }
})

const emit = defineEmits(['update:aspect', 'update:size'])

// Feste Formate: Breite so wählen, dass die Höhe `--cover-max-h` (Default 60vh,
// auf /music dynamisch aus Viewport/Overlay) nicht überschreitet.
const ASPECT_RATIOS = {
  '1:1': {css: '1 / 1', factor: 1},
  '16:9': {css: '16 / 9', factor: 16 / 9},
  '4:3': {css: '4 / 3', factor: 4 / 3},
  '3:2': {css: '3 / 2', factor: 3 / 2},
  '9:16': {css: '9 / 16', factor: 9 / 16}
}

const isAuto = computed(() => props.aspect === 'auto')

const frameStyle = computed(() => {
  if (isAuto.value) {
    return {}
  }

  const ratio = ASPECT_RATIOS[props.aspect] || ASPECT_RATIOS['1:1']

  return {
    aspectRatio: ratio.css,
    width: `min(100%, calc(var(--cover-max-h, 60vh) * ${ratio.factor}))`
  }
})

function selectAspect(value) {
  emit('update:aspect', value)
}

// Große Bildvorschau über den gemeinsamen Library-Dialog.
function openPreview() {
  if (!props.coverUrl) {
    return
  }

  openLibraryImagePreview({
    alt: props.track?.title || t('musicPage.mediaCover'),
    thumbSrc: props.coverUrl,
    fullSrc: props.coverUrl
  })
}

// Sortiert von groß nach klein (A randfüllend → C 480 px → B 380 px).
const sizeOptions = computed(() => [
  {label: t('musicCover.sizeLarge'), value: 'a'},
  {label: t('musicCover.sizeMedium'), value: 'c'},
  {label: t('musicCover.sizeSmall'), value: 'b'}
])
</script>

<style scoped lang="scss">
.music-cover-frame {
  position: relative;
  display: block;
  max-width: 100%;
  margin-inline: auto;
  border-radius: 18px;
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.25);
}

.music-cover-frame--auto {
  display: inline-block;
  max-height: var(--cover-max-h, 60vh);
}

.music-cover {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: 18px;
  overflow: hidden;
  background: #e3e3e3;
}

.music-cover--previewable {
  cursor: zoom-in;
}

.music-cover--previewable:focus-visible {
  outline: 2px solid var(--q-primary);
  outline-offset: 2px;
}

body.body--dark .music-cover {
  background: #2a2a2a;
}

.music-cover-frame--auto .music-cover {
  display: inline-block;
  width: auto;
  height: auto;
  max-width: 100%;
  max-height: var(--cover-max-h, 60vh);
}

.music-cover__image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}

.music-cover-frame--auto .music-cover__image {
  width: auto;
  height: auto;
  max-width: 100%;
  max-height: var(--cover-max-h, 60vh);
  object-fit: contain;
}

.music-cover-frame--auto .music-cover--fallback {
  width: min(100%, 320px);
  aspect-ratio: 1 / 1;
}

.music-cover__fallback {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(0, 0, 0, 0.32);
}

body.body--dark .music-cover__fallback {
  color: rgba(255, 255, 255, 0.5);
}

.music-cover__design-btn {
  position: absolute;
  right: 10px;
  bottom: 10px;
  z-index: 2;
  color: #fff;
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(6px);

  /* Standard 50 % Deckkraft; voll erst bei Hover/Fokus oder offenem Menü. */
  opacity: 0.5 !important;
  transition: opacity 0.15s ease, background-color 0.15s ease;
}

.music-cover__design-btn:hover,
.music-cover__design-btn:focus-visible,
.music-cover__design-btn--menu-open {
  opacity: 1 !important;
}

.music-cover__design-btn:hover {
  background: rgba(0, 0, 0, 0.72);
}

.music-cover__design-item--active {
  background: rgba(124, 58, 237, 0.14);
}

/* Größen-Radios im Format-Menü: kompakt, linksbündig. */
.music-cover__size-options {
  padding: 0 12px 8px;
}
</style>
