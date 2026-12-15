<!--
  Gemeinsamer Inhalts-Renderer für Modul-Items.

  Anzeige-Modi (`display`):
  - `cards` = Karten mit Vorschau/Text (Default)
  - `list`  = kompakte Zeilen
  - `chips` = kleine Chip-/Tag-Fläche

  Die Items kommen in Normalform `{id, kind, title, subtitle, mediaRef, url}`
  (siehe `data/dailies/contentItems.js`). Module dürfen zusätzlich rein
  darstellende Felder mitgeben (`video`, `imageUrl`), die nicht gespeichert
  werden. Aktionen (Video abspielen, Quelle öffnen) löst das Modul über
  `@open` aus; der Renderer selbst kennt keine Stores.
-->
<template>
  <div
    class="content-items"
    :class="`content-items--${mode}`"
  >
    <template v-if="items.length">
      <div
        v-for="item in items"
        :key="item.id"
        class="content-items__item"
        :class="[
          `content-items__item--${item.kind}`,
          {'content-items__item--clickable': isActionable(item)}
        ]"
        :role="isActionable(item) ? 'button' : undefined"
        :tabindex="isActionable(item) ? 0 : undefined"
        @click="onActivate(item)"
        @keydown.enter.prevent="onActivate(item)"
        @keydown.space.prevent="onActivate(item)"
      >
        <!-- Spruch / Text -->
        <div v-if="item.kind === 'quote'" class="content-items__quote">
          <q-icon
            name="mdi-format-quote-open"
            size="20px"
            class="content-items__quote-icon"
          />
          <span class="content-items__quote-text">{{ item.title }}</span>
        </div>

        <!-- Bild -->
        <template v-else-if="item.kind === 'image'">
          <img
            v-if="mode === 'cards'"
            :src="item.imageUrl || item.url"
            :alt="item.title || $t('Dailies.content.items.imageAlt')"
            class="content-items__image"
            loading="lazy"
          >
          <img
            v-else
            :src="item.imageUrl || item.url"
            :alt="item.title || $t('Dailies.content.items.imageAlt')"
            class="content-items__image-thumb"
            loading="lazy"
          >

          <div v-if="item.title" class="content-items__image-title">
            {{ item.title }}
          </div>
        </template>

        <!-- Video -->
        <template v-else-if="item.kind === 'video'">
          <q-icon
            v-if="mode !== 'cards'"
            name="mdi-play-circle-outline"
            size="18px"
            class="content-items__kind-icon"
          />

          <div class="content-items__video-thumb">
            <VideoThumbnail
              v-if="item.video?.youtubeId"
              :video="item.video"
              :video-title="item.title || item.video.name || ''"
              @play="onActivate(item)"
            />

            <div v-else class="content-items__video-placeholder">
              <q-icon name="mdi-play-circle-outline" size="42px"/>
            </div>
          </div>

          <div class="content-items__video-meta">
            <div class="content-items__title">
              {{ item.title || $t('Dailies.content.items.videoMissing') }}
            </div>

            <div v-if="item.subtitle" class="content-items__subtitle">
              {{ item.subtitle }}
            </div>

            <BtnWrapper
              icon="mdi-play"
              :label="$t('Dailies.todayQuote.play')"
              color="primary"
              :size="32"
              @click.stop="onActivate(item)"
            />
          </div>
        </template>

        <!-- Quelle / Source -->
        <template v-else-if="item.kind === 'source'">
          <q-icon
            :name="mode === 'chips' ? 'mdi-link-variant' : 'mdi-open-in-new'"
            size="18px"
            class="content-items__kind-icon"
          />

          <div class="content-items__body">
            <div class="content-items__title">{{ item.title }}</div>
            <div v-if="item.subtitle" class="content-items__subtitle">
              {{ item.subtitle }}
            </div>
          </div>

          <q-icon
            v-if="mode !== 'chips'"
            name="mdi-chevron-right"
            size="18px"
            class="content-items__chevron"
          />
        </template>

        <q-icon
          v-if="mode === 'chips' && item.kind === 'quote'"
          name="mdi-format-quote-close"
          size="16px"
          class="content-items__kind-icon"
        />
      </div>
    </template>

    <div v-else class="content-items__empty">
      {{ emptyText }}
    </div>
  </div>
</template>

<script setup>
import {computed} from 'vue'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import VideoThumbnail from '@/components/VideoThumbnail.vue'

import {resolveContentDisplay} from '@/data/dailies/contentItems'

const props = defineProps({
  items: {
    type: Array,
    default: () => []
  },
  display: {
    type: String,
    default: 'cards'
  },
  emptyText: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['open'])

const mode = computed(() => resolveContentDisplay(props.display))

function isActionable(item) {
  return item?.kind === 'video' || item?.kind === 'source'
}

function onActivate(item) {
  if (!isActionable(item)) {
    return
  }

  emit('open', item)
}
</script>

<style scoped lang="scss">
.content-items {
  display: grid;
  gap: 8px;
  min-width: 0;
}

.content-items--cards {
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  align-items: start;
}

.content-items--list {
  grid-template-columns: minmax(0, 1fr);
}

.content-items--chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.content-items__item {
  min-width: 0;
}

.content-items__item--clickable {
  cursor: pointer;

  &:focus-visible {
    outline: 2px solid var(--q-primary);
    outline-offset: 2px;
  }
}

.content-items--cards .content-items__item {
  padding: 10px;
  border: 1px solid color-mix(in srgb, currentColor 10%, transparent);
  border-radius: 10px;
  background: color-mix(in srgb, currentColor 4%, transparent);
}

.content-items--cards .content-items__item--video {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
}

.content-items--cards .content-items__item--source {
  display: flex;
  align-items: center;
  gap: 8px;
}

.content-items--list .content-items__item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border: 1px solid color-mix(in srgb, currentColor 10%, transparent);
  border-radius: 8px;
  background: color-mix(in srgb, currentColor 3%, transparent);
}

.content-items--list .content-items__item--video {
  align-items: center;
}

.content-items--chips .content-items__item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  padding: 5px 10px;
  border: 1px solid color-mix(in srgb, currentColor 12%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, currentColor 5%, transparent);
  font-size: 12px;
}

.content-items__quote {
  display: flex;
  gap: 8px;
  font-size: 14px;
  line-height: 1.45;
}

.content-items__quote-icon {
  flex: none;
  margin-top: 1px;
  color: var(--q-primary);
  opacity: 0.8;
}

.content-items__quote-text {
  min-width: 0;
  overflow-wrap: anywhere;
}

.content-items__image {
  display: block;
  width: 100%;
  max-height: 260px;
  border-radius: 8px;
  object-fit: cover;
}

.content-items__image-thumb {
  flex: none;
  width: 34px;
  height: 34px;
  border-radius: 6px;
  object-fit: cover;
}

.content-items--chips .content-items__image-thumb {
  width: 22px;
  height: 22px;
  border-radius: 999px;
}

.content-items__image-title {
  margin-top: 6px;
  font-size: 12px;
  opacity: 0.75;
}

.content-items--list .content-items__image-title,
.content-items--chips .content-items__image-title {
  margin-top: 0;
  font-size: 12px;
}

.content-items__video-thumb {
  flex: 0 1 220px;
  min-width: 160px;
  overflow: hidden;
  border-radius: 8px;

  :deep(.video-thumbnail) {
    border-radius: 8px;
  }
}

.content-items--list .content-items__video-thumb,
.content-items--chips .content-items__video-thumb {
  display: none;
}

.content-items--list .content-items__video-meta :deep(.btn-wrapper),
.content-items--chips .content-items__video-meta :deep(.btn-wrapper) {
  display: none;
}

.content-items--chips .content-items__video-meta {
  flex: 0 1 auto;
  gap: 0;
}

.content-items__video-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  aspect-ratio: 16 / 9;
  border-radius: 8px;
  background: color-mix(in srgb, currentColor 8%, transparent);
}

.content-items__video-meta {
  display: flex;
  flex: 1 1 180px;
  flex-direction: column;
  gap: 6px;
  align-items: flex-start;
  min-width: 0;
}

.content-items__body {
  min-width: 0;
  flex: 1 1 auto;
}

.content-items__title {
  max-width: 100%;
  overflow: hidden;
  font-size: 13px;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.content-items__subtitle {
  overflow: hidden;
  font-size: 11px;
  opacity: 0.65;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.content-items--chips .content-items__title {
  font-size: 12px;
  font-weight: 400;
}

.content-items--chips .content-items__subtitle {
  display: none;
}

.content-items__kind-icon {
  flex: none;
  color: var(--q-primary);
}

.content-items__chevron {
  flex: none;
  opacity: 0.45;
}

.content-items__empty {
  padding: 4px 0;
  font-size: 12px;
  opacity: 0.7;
}

@media (max-width: 600px) {
  .content-items--cards {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
