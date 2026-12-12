<template>
  <div
    class="skill-content-node"
    :class="{
      'skill-content-node--edit': editMode,
      'skill-content-node--selected': selected
    }"
    :style="resizeStyle"
    @pointerdown.stop
    @pointerenter="onBranchPointerEnter"
    @pointerleave="onBranchPointerLeave"
  >
    <Handle
      id="anchor-top"
      type="target"
      :position="Position.Top"
      :connectable="false"
      class="skill-content-node__handle-anchor"
    />

    <Handle
      id="grab-top"
      type="target"
      :position="Position.Top"
      class="skill-content-node__handle-grab"
    />

    <!-- TYP-ICONS (oben links zwischen Rahmen und Inhalt) -->
    <div
      v-if="data.contentSwitchable !== false"
      class="skill-content-node__types"
      @pointerdown.stop
    >
      <button
        v-for="entry in typeEntries"
        :key="entry.value"
        type="button"
        class="skill-content-node__type"
        :class="{
          'skill-content-node__type--active': data.contentType === entry.value,
          'skill-content-node__type--clickable': editMode
        }"
        :title="entry.label"
        :aria-label="entry.label"
        :aria-pressed="data.contentType === entry.value"
        :disabled="!editMode"
        @click.stop="editMode && emit('select-type', entry.value)"
      >
        <q-icon :name="entry.icon" size="13px" />
      </button>
    </div>

    <!-- INHALT -->
    <div
      class="skill-content-node__frame"
      :class="{'skill-content-node__frame--empty-editable': editMode && contentEmpty && !data.embeddedTreeId}"
      @click.stop="openEmptyContentEditor"
    >
      <template v-if="data.contentType === 'image'">
        <img
          v-if="data.imageUrl"
          :src="data.imageUrl"
          alt=""
          class="skill-content-node__image"
        />
        <div v-else class="skill-content-node__placeholder">
          <q-icon name="mdi-image-outline" size="28px" />
          <span>{{ data.placeholder || 'Kein Bild' }}</span>
        </div>
      </template>

      <template v-else-if="data.contentType === 'music'">
        <img
          v-if="coverUrl"
          :src="coverUrl"
          alt=""
          class="skill-content-node__image"
        />
        <div
          v-else
          class="skill-content-node__placeholder skill-content-node__placeholder--music"
        >
          <q-icon name="mdi-music-note" size="32px" />
          <span>{{ track ? track.title : 'Kein Song' }}</span>
        </div>

        <div v-if="track" class="skill-content-node__caption">
          {{ track.title }}
          <span v-if="track.artist"> · {{ track.artist }}</span>
        </div>
      </template>

      <template v-else-if="data.contentType === 'video'">
        <!-- Inline-Player: ersetzt das Thumbnail, sobald gestartet. -->
        <div
          v-if="inlineVideoActive && video"
          class="skill-content-node__video nodrag nowheel"
          @pointerdown.stop
          @click.stop
        >
          <VideoPlayer
            ref="inlinePlayerRef"
            :video="video"
            inline
            @ended="inlineVideoActive = false"
            @mini-player="inlineVideoActive = false"
          />
        </div>

        <template v-else-if="video">
          <VideoThumbnail
            v-if="video.youtubeId"
            :video="video"
            :video-title="video.name || ''"
            @play="activateInlineVideo"
          />

          <button
            v-else
            type="button"
            class="skill-content-node__local-video"
            @click.stop="activateInlineVideo"
          >
            <q-icon name="mdi-play-circle-outline" size="42px" />
            <span>{{ video.name || 'Video abspielen' }}</span>
          </button>
        </template>

        <div v-else class="skill-content-node__placeholder">
          <q-icon name="mdi-video-outline" size="28px" />
          <span>{{ data.placeholder || 'Kein Video' }}</span>
        </div>
      </template>

      <template v-else>
        <button
          v-if="data.linkUrl"
          type="button"
          class="skill-content-node__link"
          :style="monogramStyle"
          @click.stop="openLink"
        >
          <span class="skill-content-node__monogram">
            {{ linkInitial }}
          </span>
          <span class="skill-content-node__link-text">
            <span class="skill-content-node__link-host">{{ linkHost }}</span>
            <span
              v-if="data.linkTitle"
              class="skill-content-node__link-title"
            >
              {{ data.linkTitle }}
            </span>
          </span>
        </button>

        <div v-else class="skill-content-node__placeholder">
          <q-icon name="mdi-link-variant" size="28px" />
          <span>{{ data.placeholder || 'Kein Link' }}</span>
        </div>
      </template>
    </div>

    <!-- MENÜ (Edit; bei Video auch Ansicht für den Dialog) -->
    <div
      v-if="!data.embeddedTreeId && (editMode || canOpenVideoInDialog)"
      class="skill-content-node__menu"
      @pointerdown.stop
    >
      <q-btn
        class="skill-content-node__menu-button toolbar-btn"
        icon="mdi-dots-vertical"
        dense
        flat
        round
        aria-label="Inhalts-Menü"
        @click.stop
      >
        <q-menu anchor="bottom right" self="top right">
          <q-list dense style="min-width: 180px">
            <q-item
              v-if="canOpenVideoInDialog"
              clickable
              v-close-popup
              @click="openVideoInDialog"
            >
              <q-item-section avatar>
                <q-icon name="mdi-open-in-new" size="18px" />
              </q-item-section>
              <q-item-section>Im Dialog öffnen</q-item-section>
            </q-item>

            <q-separator v-if="canOpenVideoInDialog && editMode" />

            <template v-if="editMode">
              <q-item-label header>
                Umwandeln
              </q-item-label>

              <q-item
                v-for="entry in typeEntries"
                :key="entry.value"
                clickable
                v-close-popup
                @click="convertContentType(entry.value)"
              >
                <q-item-section avatar>
                  <q-icon :name="entry.icon" size="16px" />
                </q-item-section>
                <q-item-section>{{ entry.label }}</q-item-section>
              </q-item>

              <q-separator/>

              <q-item
                clickable
                v-close-popup
                @click="convertTarget('skill')"
              >
                <q-item-section avatar>
                  <q-icon name="mdi-star-outline" size="18px" />
                </q-item-section>
                <q-item-section>Skill</q-item-section>
              </q-item>

              <q-item
                clickable
                v-close-popup
                @click="convertTarget('header')"
              >
                <q-item-section avatar>
                  <q-icon name="mdi-format-header-1" size="18px" />
                </q-item-section>
                <q-item-section>Header</q-item-section>
              </q-item>

              <q-item
                clickable
                v-close-popup
                @click="convertTarget('text')"
              >
                <q-item-section avatar>
                  <q-icon name="mdi-card-text-outline" size="18px" />
                </q-item-section>
                <q-item-section>Text</q-item-section>
              </q-item>

              <q-separator/>

              <q-item
                clickable
                v-close-popup
                @click="emit('edit-content', data.id)"
              >
                <q-item-section avatar>
                  <q-icon name="mdi-pencil-outline" size="18px" />
                </q-item-section>
                <q-item-section>Inhalt bearbeiten</q-item-section>
              </q-item>

              <q-item
                clickable
                v-close-popup
                @click="emit('duplicate-node', data.id)"
              >
                <q-item-section avatar>
                  <q-icon name="mdi-content-duplicate" size="18px" />
                </q-item-section>
                <q-item-section>Duplizieren</q-item-section>
              </q-item>

              <q-item
                clickable
                v-close-popup
                @click="emit('delete-node', data.id)"
              >
                <q-item-section avatar>
                  <q-icon name="mdi-delete-outline" size="18px" />
                </q-item-section>
                <q-item-section>Löschen</q-item-section>
              </q-item>
            </template>
          </q-list>
        </q-menu>
      </q-btn>
    </div>

    <!-- RESIZE (nur Edit) -->
    <NodeResizeHandle
      v-if="editMode && !data.embeddedTreeId"
      :active="resizing"
      @start="startResize"
      @toggle-default="toggleDefaultSize"
    />

    <Handle
      id="anchor-bottom"
      type="source"
      :position="Position.Bottom"
      :connectable="false"
      class="skill-content-node__handle-anchor"
    />

    <Handle
      id="grab-bottom"
      type="source"
      :position="Position.Bottom"
      class="skill-content-node__handle-grab"
    />

    <NodeBranchControls
      :data="data"
      :reveal="branchReveal"
      @toggle-collapse="emit('toggle-collapse', $event)"
      @toggle-isolate="emit('toggle-isolate', $event)"
      @toggle-self-collapse="emit('toggle-self-collapse', $event)"
      @expand-all="emit('expand-all', $event)"
      @expand-keep-folded="emit('expand-keep-folded', $event)"
      @expand-tree="emit('expand-tree')"
      @expand-folded="emit('expand-folded', $event)"
    />
  </div>
</template>

<script setup>
import {computed, nextTick, ref, watch} from 'vue'
import {Handle, Position} from '@vue-flow/core'
import VideoThumbnail from '@/components/VideoThumbnail.vue'
import VideoPlayer from '@/components/VideoPlayer.vue'
import NodeBranchControls from '@/components/skilltree/NodeBranchControls.vue'
import NodeResizeHandle from '@/components/skilltree/NodeResizeHandle.vue'
import {CONTENT_TYPE_ENTRIES} from '@/utils/skilltree/contentTypes'
import {useMusicTrackCover} from '@/composables/useMusicTrackCover'
import {useNodeBranchReveal} from '@/composables/useNodeBranchReveal'
import {useNodeResize} from '@/composables/useNodeResize'

const props = defineProps({
  data: {
    type: Object,
    required: true
  },
  editMode: {
    type: Boolean,
    default: false
  },
  selected: {
    type: Boolean,
    default: false
  },
  zoom: {
    type: Number,
    default: 1
  },
  // Aufgelöste Medien (aus dem Parent, damit der Node keine Stores braucht).
  video: {
    type: Object,
    default: null
  },
  track: {
    type: Object,
    default: null
  }
})

const emit = defineEmits([
  'select-type',
  'edit-content',
  'open-video',
  'duplicate-node',
  'delete-node',
  'replace-node',
  'resize',
  'toggle-collapse',
  'toggle-isolate',
  'toggle-self-collapse',
  'expand-all',
  'expand-keep-folded',
  'expand-tree',
  'expand-folded'
])

// Einklapp-Chevrons: gleiche Hover-/Auswahl-Logik wie der Skill-Node.
const {reveal: branchReveal, onPointerenter: onBranchPointerEnter, onPointerleave: onBranchPointerLeave} =
  useNodeBranchReveal(computed(() => props.data?.detailSelected))

const MIN_WIDTH = 180
const MIN_HEIGHT = 120

const typeEntries = CONTENT_TYPE_ENTRIES

function convertContentType(contentType) {
  emit('replace-node', {
    id: props.data.id,
    type: 'content',
    contentType,
    contentSwitchable: props.data?.contentSwitchable !== false
  })
}

function convertTarget(type) {
  emit('replace-node', {id: props.data.id, type})
}

const {coverUrl} = useMusicTrackCover(computed(() => props.track))

// Inline-Player: ersetzt das Thumbnail nach dem Play-Klick. Bleibt auch
// beim Pausieren stehen; erst „ended“ bringt das Thumbnail zurück.
const inlineVideoActive = ref(false)
const inlinePlayerRef = ref(null)

const canOpenVideoInDialog = computed(
  () => props.data?.contentType === 'video' && Boolean(props.video)
)

// Leerer Inhalt: Klick auf die Fläche öffnet den Editor (nur Edit-Modus).
const contentEmpty = computed(() => {
  switch (props.data?.contentType) {
    case 'image':
      return !props.data?.imageUrl
    case 'music':
      return !props.track
    case 'video':
      return !props.video
    case 'link':
      return !props.data?.linkUrl
    default:
      return false
  }
})

function openEmptyContentEditor() {
  if (!props.editMode || props.data?.embeddedTreeId || !contentEmpty.value) {
    return
  }

  emit('edit-content', props.data.id)
}

function activateInlineVideo() {
  if (!props.video) {
    return
  }

  inlineVideoActive.value = true

  nextTick(() => {
    inlinePlayerRef.value?.play()
  })
}

// Zweite Ansicht: der bestehende Dialog-Player (3-Punkte-Menü).
function openVideoInDialog() {
  inlineVideoActive.value = false

  if (props.video) {
    emit('open-video', props.video)
  }
}

watch(
  () => props.data?.contentType,
  () => {
    inlineVideoActive.value = false
  }
)

const size = computed(() => {
  const stored = props.data?.size ?? {}

  return {
    width: Math.max(MIN_WIDTH, Number(stored.width) || 300),
    height: Math.max(MIN_HEIGHT, Number(stored.height) || 200)
  }
})

const {style: resizeStyle, resizing, startResize, toggleDefaultSize} = useNodeResize({
  enabled: () => props.editMode,
  size,
  hasCustomSize: () => Boolean(props.data?.size?.width && props.data?.size?.height),
  zoom: () => props.zoom,
  minWidth: MIN_WIDTH,
  minHeight: MIN_HEIGHT,
  onEnd: size => emit('resize', size),
  onReset: () => emit('resize', null)
})

const linkHost = computed(() => {
  try {
    const url = new URL(
      /^https?:\/\//i.test(props.data?.linkUrl || '')
        ? props.data.linkUrl
        : `https://${props.data?.linkUrl || ''}`
    )

    return url.hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
})

const linkInitial = computed(() => (linkHost.value[0] || '?').toUpperCase())

const monogramStyle = computed(() => {
  let hash = 0

  for (const char of linkHost.value) {
    hash = (hash * 31 + char.charCodeAt(0)) % 360
  }

  return {
    '--monogram-hue': String(hash)
  }
})

function openLink() {
  const raw = String(props.data?.linkUrl || '').trim()

  if (!raw) {
    return
  }

  const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`

  window.open(url, '_blank', 'noopener,noreferrer')
}
</script>

<style scoped lang="scss">
.skill-content-node {
  position: relative;

  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  min-width: 180px;
  min-height: 120px;
  padding: 8px 10px 10px;

  border: 2px solid rgba(0, 0, 0, 0.18);
  border-radius: 18px;

  background: var(--skill-node-background, #ffffff);

  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.16);

  color: #222;

  cursor: default;

  transition: border-color 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    border-color: rgba(0, 0, 0, 0.32);
  }

  &__types {
    display: flex;
    gap: 3px;
    align-items: center;
    height: 18px;
    margin-bottom: 4px;
  }

  &__type {
    display: inline-flex;
    align-items: center;
    justify-content: center;

    width: 18px;
    height: 18px;
    padding: 0;

    border: 0;
    border-radius: 5px;

    background: transparent;
    color: inherit;

    opacity: 0.35;

    transition: opacity 0.15s ease, background 0.15s ease;
  }

  &__type--active {
    background: color-mix(in srgb, currentColor 10%, transparent);
    opacity: 1;
  }

  &__type--clickable {
    cursor: pointer;

    &:hover {
      opacity: 0.75;
    }
  }

  &__frame {
    position: relative;

    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    min-height: 0;

    overflow: hidden;

    border: 1px solid rgba(0, 0, 0, 0.12);
    border-radius: 12px;

    background: rgba(0, 0, 0, 0.03);

    &--empty-editable {
      cursor: pointer;

      &:hover {
        border-color: color-mix(in srgb, var(--q-primary) 55%, transparent);
        background: color-mix(in srgb, var(--q-primary) 6%, transparent);
      }
    }
  }

  &__image {
    width: 100%;
    height: 100%;

    object-fit: cover;
  }

  &__placeholder {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;

    padding: 10px;

    font-size: 11px;
    text-align: center;
    opacity: 0.6;
  }

  &__placeholder--music span {
    max-width: 100%;
    overflow: hidden;

    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__caption {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;

    padding: 4px 8px;

    background: linear-gradient(transparent, rgba(0, 0, 0, 0.7));
    color: #fff;

    font-size: 10.5px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  &__video {
    position: relative;

    display: flex;
    align-items: center;
    justify-content: center;

    width: 100%;
    height: 100%;

    overflow: hidden;

    background: #000;
  }

  &__local-video {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;

    padding: 10px;

    border: 0;
    background: transparent;
    color: inherit;

    font-size: 11px;

    cursor: pointer;
  }

  &__link {
    display: flex;
    align-items: center;
    gap: 10px;

    width: 100%;
    height: 100%;
    padding: 12px;

    border: 0;
    background: transparent;
    color: inherit;

    text-align: left;

    cursor: pointer;
  }

  &__monogram {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;

    width: 42px;
    height: 42px;

    border-radius: 10px;

    background: hsl(var(--monogram-hue, 260) 65% 55%);
    color: #fff;

    font-size: 20px;
    font-weight: 700;
  }

  &__link-text {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  &__link-host {
    font-size: 10px;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    opacity: 0.6;
  }

  &__link-title {
    overflow: hidden;

    font-size: 13px;
    font-weight: 600;

    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__menu {
    position: absolute;
    top: -15px;
    right: -15px;
    z-index: 6;

    opacity: 0;
    pointer-events: none;

    transition: opacity 0.15s ease;
  }

  &:hover .skill-content-node__menu,
  &:focus-within .skill-content-node__menu {
    opacity: 1;
    pointer-events: auto;
  }

  &__menu-button {
    width: calc(20px * var(--skilltree-menu-scale, 1));
    height: calc(20px * var(--skilltree-menu-scale, 1));
    min-width: calc(20px * var(--skilltree-menu-scale, 1)) !important;
    min-height: calc(20px * var(--skilltree-menu-scale, 1));
    padding: 0;

    background: var(--sk-overlay-bg, rgba(255, 255, 255, 0.82));
    color: inherit;
    border: var(--sk-overlay-border, 1px solid transparent) !important;

    font-size: calc(12px * var(--skilltree-menu-scale, 1)) !important;

    backdrop-filter: blur(4px);
  }
}

@media (hover: none) {
  .skill-content-node__menu {
    opacity: 1;
    pointer-events: auto;
  }
}

.skill-content-node :deep(.skill-content-node__handle-anchor) {
  width: 0;
  height: 0;
  min-width: 0;
  min-height: 0;

  border: 0;
  background: transparent;
  box-shadow: none;

  opacity: 0;
  pointer-events: none;
}

.skill-content-node :deep(.skill-content-node__handle-grab) {
  width: 10px;
  height: 10px;
  min-width: 0;
  min-height: 0;

  border: 1px solid rgba(0, 0, 0, 0.24);
  background: var(--skill-node-background, #ffffff);

  opacity: 0;

  transition: opacity 0.15s ease;
}

.skill-content-node:hover :deep(.skill-content-node__handle-grab),
.skill-content-node--edit :deep(.skill-content-node__handle-grab) {
  opacity: 1;
}

// DARK MODE
body.body--dark .skill-content-node {
  // Wie beim Header-Node: dunkle Fläche statt des weißen Designs.
  // Die Variable färbt auch die Greifpunkte und alle Kinder mit.
  --skill-node-background: #24212c;

  border-color: rgba(255, 255, 255, 0.18);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.45);
  color: #e5e7eb;

  &:hover {
    border-color: rgba(255, 255, 255, 0.34);
  }

  .skill-content-node__frame {
    border-color: rgba(255, 255, 255, 0.12);
    background: rgba(255, 255, 255, 0.04);
  }

  .skill-content-node__menu-button {
    background: rgba(30, 30, 30, 0.85);
  }

  :deep(.skill-content-node__handle-grab) {
    border-color: rgba(255, 255, 255, 0.24);
  }
}
</style>
