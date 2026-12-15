<!--
  ICON-IMAGE-MENU

  Wiederverwendbarer Cover-Trigger mit q-menu für Icon- und Bildauswahl:
  - zeigt Bild (Vorrang) oder Icon als klickbares Cover
  - Menü: Icon-Feld + Emoji-Picker, Bild-URL, Upload, „Bild entfernen“
  - nur mit `editable` öffnet sich das Menü; sonst reine Anzeige

  Events: update:icon · update:image · upload(file) · remove-image
-->
<template>
  <div
    v-if="visible"
    class="icon-image-menu"
  >
    <q-btn
      class="icon-image-menu__trigger"
      :class="{
        'icon-image-menu__trigger--static': !editable,
        'icon-image-menu__trigger--round': round
      }"
      flat
      no-caps
      padding="none"
      :aria-label="editable ? $t('iconImageMenu.changeAria') : $t('iconImageMenu.iconOrImage')"
    >
      <img
        v-if="showImage"
        class="icon-image-menu__cover-image"
        :src="image"
        :alt="alt"
        @error="imageError = true"
      >

      <div
        v-else
        class="icon-image-menu__cover-icon"
        :class="{ 'icon-image-menu__cover-icon--empty': !icon }"
      >
        <q-icon
          v-if="!icon"
          name="mdi-image-plus"
          size="28px"
        />
        <template v-else>{{ icon }}</template>
      </div>

      <q-tooltip v-if="editable">
        {{ $t('iconImageMenu.changeAria') }}
      </q-tooltip>

      <q-menu
        v-if="editable"
        anchor="bottom left"
        self="top left"
        class="icon-image-menu__menu"
        @show="focusUrlInput"
      >
        <div class="icon-image-menu__body">
          <div class="icon-image-menu__field">
            <div class="icon-image-menu__field-head">
              <span class="icon-image-menu__label">{{ $t('iconImageMenu.icon') }}</span>

              <EmojiPickerButton
                :model-value="icon || ''"
                :show-current="false"
                @update:model-value="emit('update:icon', $event)"
              />
            </div>

            <input
              class="icon-image-menu__input"
              :value="icon"
              type="text"
              :aria-label="$t('iconImageMenu.icon')"
              @input="onIconInput($event.target.value)"
            >
          </div>

          <div class="icon-image-menu__field">
            <div class="icon-image-menu__field-head">
              <span class="icon-image-menu__label">{{ $t('iconImageMenu.image') }}</span>

              <q-btn
                class="toolbar-btn"
                flat
                dense
                round
                icon="upload"
                :aria-label="$t('iconImageMenu.uploadImage')"
                :loading="uploading"
                @click="fileInput?.click()"
              >
                <q-tooltip>{{ $t('iconImageMenu.uploadImage') }}</q-tooltip>
              </q-btn>
            </div>

            <input
              ref="urlInput"
              class="icon-image-menu__input"
              :value="urlValue"
              type="text"
              :placeholder="$t('iconImageMenu.imageUrlPlaceholder')"
              @input="emit('update:image', $event.target.value.trim())"
            >

            <div
              v-if="uploadMeta"
              class="icon-image-menu__meta"
            >
              {{ uploadMeta }}
            </div>
          </div>

          <q-btn
            v-if="image"
            class="toolbar-btn icon-image-menu__remove"
            flat
            dense
            no-caps
            icon="delete"
            :label="$t('iconImageMenu.removeImage')"
            @click="emit('remove-image')"
          />

          <input
            ref="fileInput"
            class="icon-image-menu__file"
            type="file"
            accept="image/*"
            @change="onFileChange"
          >
        </div>
      </q-menu>
    </q-btn>
  </div>
</template>

<script setup>
import {computed, nextTick, ref} from 'vue'
import EmojiPickerButton from '@/components/general/EmojiPickerButton.vue'

const props = defineProps({
  icon: {
    type: String,
    default: ''
  },

  image: {
    type: String,
    default: ''
  },

  // Nur dann öffnet das Cover das Bearbeiten-Menü.
  editable: {
    type: Boolean,
    default: false
  },

  // Form folgt dem Skill-Node: rund = Kreis, sonst Design-Radius.
  round: {
    type: Boolean,
    default: false
  },

  uploading: {
    type: Boolean,
    default: false
  },

  uploadMeta: {
    type: String,
    default: ''
  },

  alt: {
    type: String,
    default: ''
  }
})

const emit = defineEmits([
  'update:icon',
  'update:image',
  'upload',
  'remove-image'
])

const imageError = ref(false)
const fileInput = ref(null)
const urlInput = ref(null)

const visible = computed(() => Boolean(
  props.editable || props.icon || (props.image && !imageError.value)
))

const showImage = computed(() => Boolean(props.image) && !imageError.value)

const urlValue = computed(() => (
  String(props.image ?? '').startsWith('data:') ? '' : (props.image ?? '')
))

// Icon-Feld = genau ein Graphem (auch zusammengesetzte Emojis).
const graphemeSegmenter =
  typeof Intl !== 'undefined' && Intl.Segmenter
    ? new Intl.Segmenter(undefined, {granularity: 'grapheme'})
    : null

function firstGrapheme(value) {
  const text = String(value ?? '').trimStart()

  if (!text) {
    return ''
  }

  if (graphemeSegmenter) {
    return graphemeSegmenter
      .segment(text)[Symbol.iterator]()
      .next().value?.segment ?? ''
  }

  return Array.from(text)[0] ?? ''
}

function onIconInput(value) {
  emit('update:icon', firstGrapheme(value))
}

function focusUrlInput() {
  nextTick(() => urlInput.value?.focus())
}

function onFileChange(event) {
  const file = event.target.files?.[0]

  if (file) {
    emit('upload', file)
  }

  event.target.value = ''
}
</script>

<style scoped lang="scss">
.icon-image-menu {
  display: flex;
  justify-content: center;

  margin-bottom: 12px;
}

.icon-image-menu__trigger {
  display: flex;
  align-items: center;
  justify-content: center;

  width: 88px;
  min-width: 88px;
  height: 88px;
  min-height: 88px;

  padding: 0;

  overflow: hidden;

  border: 0 !important;
  border-radius: var(--skill-node-radius, 16px);

  background: transparent !important;
  box-shadow: none !important;

  color: inherit;
}

.icon-image-menu__trigger--round {
  border-radius: 50%;
}

// Hover: leichtes Aufleuchten wie bei Quasar-Buttons, ohne Rahmen/Fläche.
.icon-image-menu__trigger:not(.icon-image-menu__trigger--static):hover {
  background: color-mix(in srgb, currentColor 8%, transparent) !important;
}

.icon-image-menu__trigger--static {
  cursor: default;

  pointer-events: none;
}

.icon-image-menu__cover-image {
  display: block;

  width: 100%;
  height: 100%;

  border-radius: inherit;

  background: transparent;

  object-fit: cover;
}

.icon-image-menu__cover-icon {
  display: flex;
  align-items: center;
  justify-content: center;

  width: 100%;
  height: 100%;

  border-radius: inherit;

  background: transparent;

  font-size: 36px;
  line-height: 1;
}

.icon-image-menu__cover-icon--empty {
  color: var(--q-primary);

  opacity: 0.55;
}

.icon-image-menu__body {
  display: flex;
  flex-direction: column;
  gap: 14px;

  width: 320px;
  max-width: calc(100vw - 32px);
  padding: 14px;
}

.icon-image-menu__field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.icon-image-menu__field-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;

  min-height: 24px;
}

.icon-image-menu__label {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;

  opacity: 0.55;
}

.icon-image-menu__input {
  width: 100%;
  height: 32px;

  padding: 0 10px;

  border: 1px solid rgba(127, 127, 127, 0.35);
  border-radius: 8px;

  background: transparent;
  color: inherit;

  font-size: 13px;
}

.icon-image-menu__meta {
  font-size: 10px;
  line-height: 1.3;

  opacity: 0.55;
}

.icon-image-menu__remove {
  align-self: flex-start;

  font-size: 12px;
}

.icon-image-menu__file {
  display: none;
}
</style>
