<template>
  <div class="dj-templates">
    <div class="dj-templates__save-row">
      <q-input
        v-model="templateName"
        dense
        outlined
        hide-bottom-space
        class="dj-templates__name-input"
        :placeholder="$t('audioPlayer.templateNamePlaceholder')"
        :aria-label="$t('audioPlayer.templateNamePlaceholder')"
        @keyup.enter="saveCurrentTemplate"
      />
      <q-btn
        dense
        round
        flat
        :ripple="false"
        class="toolbar-btn dj-templates__save-btn"
        icon="mdi-content-save-plus-outline"
        color="primary"
        :aria-label="$t('audioPlayer.templateSave')"
        @click.stop="saveCurrentTemplate"
      >
        <q-tooltip>{{ $t('audioPlayer.templateSave') }}</q-tooltip>
      </q-btn>
    </div>

    <div
      v-if="!templates.length"
      class="dj-templates__empty"
    >
      {{ $t('audioPlayer.templateEmpty') }}
    </div>

    <VueDraggable
      v-else
      v-model="templates"
      class="dj-templates__list"
      item-key="id"
      handle=".dj-templates__handle"
      :animation="140"
      @end="persistTemplates"
    >
      <div
        v-for="template in templates"
        :key="template.id"
        class="dj-templates__item"
      >
        <span
          class="dj-templates__handle"
          :aria-label="$t('audioPlayer.templateReorder')"
          role="button"
          tabindex="0"
        >
          <q-icon
            name="mdi-drag-vertical"
            size="18px"
          />
        </span>

        <div class="dj-templates__main">
          <template v-if="editingId === template.id">
            <q-input
              v-model="editingName"
              dense
              borderless
              hide-bottom-space
              autofocus
              class="dj-templates__rename-input"
              @keyup.enter="commitRename(template)"
              @blur="commitRename(template)"
            />
          </template>

          <template v-else>
            <span class="dj-templates__label">{{ template.name }}</span>
            <span class="dj-templates__view">{{ viewLabel(template.viewMode) }}</span>
          </template>
        </div>

        <q-btn
          dense
          round
          flat
          :ripple="false"
          class="toolbar-btn dj-templates__action"
          icon="mdi-play"
          color="primary"
          :aria-label="$t('audioPlayer.templateApply')"
          @click.stop="applyTemplate(template)"
        >
          <q-tooltip>{{ $t('audioPlayer.templateApply') }}</q-tooltip>
        </q-btn>

        <q-btn
          dense
          round
          flat
          :ripple="false"
          class="toolbar-btn dj-templates__action"
          icon="mdi-pencil-outline"
          :aria-label="$t('audioPlayer.templateRename')"
          @click.stop="startRename(template)"
        >
          <q-tooltip>{{ $t('audioPlayer.templateRename') }}</q-tooltip>
        </q-btn>

        <q-btn
          dense
          round
          flat
          :ripple="false"
          class="toolbar-btn dj-templates__action dj-templates__action--delete"
          icon="mdi-delete-outline"
          :aria-label="$t('audioPlayer.templateDelete')"
          @click.stop="removeTemplate(template)"
        >
          <q-tooltip>{{ $t('audioPlayer.templateDelete') }}</q-tooltip>
        </q-btn>
      </div>
    </VueDraggable>
  </div>
</template>

<script setup>
import {ref} from 'vue'
import {useI18n} from 'vue-i18n'
import {VueDraggable} from 'vue-draggable-plus'
import {useStoreConfig} from '@/stores/storeConfig'

const props = defineProps({
  viewMode: {
    type: String,
    default: 'live'
  }
})

const emit = defineEmits(['apply-view'])

const {t} = useI18n()
const configStore = useStoreConfig()

// Alle Visualizer-Einstellungen, die eine Vorlage speichert (ohne Overlay-
// Geometrie und ohne die Vorlagenliste selbst).
const TEMPLATE_KEYS = [
  'audioPlayerDjCanvas',
  'audioPlayerDjHistoryModel',
  'audioPlayerDjHistoryResolution',
  'audioPlayerDjHistorySpeed',
  'audioPlayerDjHud',
  'audioPlayerDjHistoryScale',
  'audioPlayerDjHistoryGain',
  'audioPlayerDjHistorySmoothing',
  'audioPlayerDjHistorySmoothX',
  'audioPlayerDjHistorySmoothY',
  'audioPlayerDjCanvasFps',
  'audioPlayerDjColorMode',
  'audioPlayerDjColorStart',
  'audioPlayerDjColorEnd',
  'audioPlayerDjFilterBlur',
  'audioPlayerDjFilterContrast',
  'audioPlayerDjFilterSaturation',
  'audioPlayerDjEffectGlow',
  'audioPlayerDjEffectSparkles',
  'audioPlayerDjEffectIntensity',
  'audioPlayerDjLiveGain',
  'audioPlayerDjLiveLineWidth',
  'audioPlayerDjLiveGlow',
  'audioPlayerDjLiveSmoothing',
  'audioPlayerDjPerspectiveGain',
  'audioPlayerDjPerspectiveSmoothing',
  'audioPlayerDjPerspectiveDepth',
  'audioPlayerDjPerspectiveSpread',
  'audioPlayerDjPerspectiveHeight',
  'audioPlayerDjPerspectiveArc',
  'audioPlayerDjPerspectiveAngle',
  'audioPlayerDjPerspectiveFade',
  'audioPlayerDjPerspectiveFill',
  'audioPlayerDjPerspectiveModel',
  'audioPlayerDjPerspectiveColor',
  'audioPlayerDjSurferShow',
  'audioPlayerDjSurferGameMode',
  'audioPlayerDjSurferSpeed',
  'audioPlayerDjSurferSmoothing',
  'audioPlayerDjSurferStyle',
  'audioPlayerDjSurferPosition',
  'audioPlayerDjSurferSize',
  'audioPlayerDjSurferTrail',
  'audioPlayerDjSurferTerrainSmoothX',
  'audioPlayerDjSurferTerrainSmoothY',
  'audioPlayerDjSurferFade',
  'audioPlayerDjSurferJumpStrength',
  'audioPlayerDjSurferJumpWidth',
  'audioPlayerDjSurferJumpAttack',
  'audioPlayerDjSurferJumpDuration',
  'audioPlayerDjSurferJumpFalloff',
  'audioPlayerDjSurferJumpStacks',
  'audioPlayerDjSurferJumpForm',
  'audioPlayerDjSurferJumpRing',
  'audioPlayerDjSurferJumpHop',
  'audioPlayerDjSurferHoldStrength',
  'audioPlayerDjSurferHoldDelay',
  'audioPlayerDjSurferHoldFade',
  'audioPlayerDjSurferHoldPull',
  'audioPlayerDjSurferBounceBack',
  'audioPlayerDjReverbMode',
  'audioPlayerDjReverbMix',
  'audioPlayerDjReverbRoom',
  'audioPlayerDjReverbDelay',
  'audioPlayerDjReverbDecay',
  'audioPlayerDjReverbDamping',
  'audioPlayerDjReverbBandOnly',
  'audioPlayerDjSurferLayerLive',
  'audioPlayerDjSurferLayerBase',
  'audioPlayerDjSurferLayerDifference',
  'audioPlayerDjSurferLayerOpacity',
  'audioPlayerDjSurferKeybindFocus',
  'audioPlayerDjKeybindTempoUp',
  'audioPlayerDjKeybindTempoDown',
  'audioPlayerDjKeybindLowBoost',
  'audioPlayerDjKeybindHighBoost',
  'audioPlayerDjKeybindSurferLeft',
  'audioPlayerDjKeybindSurferRight',
  'audioPlayerDjKeybindEqLowUp',
  'audioPlayerDjKeybindEqLowDown',
  'audioPlayerDjKeybindEqMidUp',
  'audioPlayerDjKeybindEqMidDown',
  'audioPlayerDjKeybindEqHighUp',
  'audioPlayerDjKeybindEqHighDown',
  'audioPlayerDjKeybindJump',
  'audioPlayerDjKeybindFullscreen',
  'audioPlayerDjKeybindReverb',
  'audioPlayerDjKeybindReset',
  'audioPlayerDjLandscapeFftExp',
  'audioPlayerDjLandscapePaintRate',
  'audioPlayerDjLandscapeBlur',
  'audioPlayerDjLandscapeOverlap',
  'audioPlayerDjLandscapeOverlay'
]

const VIEW_MODES = ['live', 'history', 'perspective', 'surfer']

function cloneTemplates(raw) {
  if (!Array.isArray(raw)) {
    return []
  }

  return raw
    .filter(template => template && typeof template === 'object')
    .map(template => ({
      id: String(template.id || `template-${Date.now()}`),
      name: String(template.name || t('audioPlayer.templateDefaultName')),
      viewMode: VIEW_MODES.includes(template.viewMode)
        ? template.viewMode
        : 'live',
      settings: {
        ...(template.settings && typeof template.settings === 'object'
          ? template.settings
          : {})
      }
    }))
}

const templates = ref(cloneTemplates(configStore.settings.audioPlayerDjTemplates))
const templateName = ref('')
const editingId = ref('')
const editingName = ref('')

function persistTemplates() {
  configStore.settings.audioPlayerDjTemplates = templates.value.map(template => ({
    id: template.id,
    name: template.name,
    viewMode: template.viewMode,
    settings: {...template.settings}
  }))
  configStore.saveStore()
}

function saveCurrentTemplate() {
  const settings = {}

  for (const key of TEMPLATE_KEYS) {
    const value = configStore.settings[key]

    if (['string', 'number', 'boolean'].includes(typeof value)) {
      settings[key] = value
    }
  }

  const fallbackName = `${t('audioPlayer.templateDefaultName')} ${templates.value.length + 1}`
  const name = templateName.value.trim() || fallbackName

  templates.value.push({
    id: `tpl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: name.slice(0, 80),
    viewMode: VIEW_MODES.includes(props.viewMode) ? props.viewMode : 'live',
    settings
  })
  templateName.value = ''
  persistTemplates()
}

function applyTemplate(template) {
  if (!template?.settings) {
    return
  }

  for (const key of TEMPLATE_KEYS) {
    if (!Object.prototype.hasOwnProperty.call(template.settings, key)) {
      continue
    }

    const value = template.settings[key]

    if (['string', 'number', 'boolean'].includes(typeof value)) {
      configStore.settings[key] = value
    }
  }

  configStore.saveStore()
  emit(
    'apply-view',
    VIEW_MODES.includes(template.viewMode) ? template.viewMode : 'live'
  )
}

function startRename(template) {
  editingId.value = template.id
  editingName.value = template.name
}

function commitRename(template) {
  if (editingId.value !== template.id) {
    return
  }

  const name = editingName.value.trim()

  if (name) {
    template.name = name.slice(0, 80)
  }

  editingId.value = ''
  editingName.value = ''
  persistTemplates()
}

function removeTemplate(template) {
  templates.value = templates.value.filter(item => item.id !== template.id)

  if (editingId.value === template.id) {
    editingId.value = ''
    editingName.value = ''
  }

  persistTemplates()
}

function viewLabel(mode) {
  if (mode === 'history') {
    return t('audioPlayer.waveformViewB')
  }

  if (mode === 'perspective') {
    return t('audioPlayer.waveformViewC')
  }

  if (mode === 'surfer') {
    return t('audioPlayer.waveformViewD')
  }

  return t('audioPlayer.waveformViewA')
}
</script>

<style scoped lang="scss">
.dj-templates {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.dj-templates__save-row {
  display: flex;
  align-items: center;
  gap: 4px;
}

.dj-templates__name-input {
  flex: 1 1 auto;
  min-width: 0;
  font-size: 11px;
}

.dj-templates__save-btn {
  flex: 0 0 auto;
}

.dj-templates__empty {
  padding: 4px 2px;
  font-size: 11px;
  opacity: 0.6;
}

.dj-templates__list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-height: 180px;
  overflow-y: auto;
}

.dj-templates__item {
  display: flex;
  align-items: center;
  gap: 2px;

  padding: 2px 2px 2px 3px;

  border: 1px solid rgba(128, 128, 128, 0.22);
  border-radius: 8px;

  background: rgba(128, 128, 128, 0.06);
}

.dj-templates__handle {
  display: inline-flex;
  align-items: center;
  flex: 0 0 auto;

  opacity: 0.55;
  cursor: grab;
  touch-action: none;

  &:active {
    cursor: grabbing;
  }
}

.dj-templates__main {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;

  min-width: 0;
  line-height: 1.15;
}

.dj-templates__label {
  overflow: hidden;

  font-size: 11px;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.dj-templates__view {
  font-size: 9px;
  letter-spacing: 0.04em;
  opacity: 0.55;
  text-transform: uppercase;
}

.dj-templates__rename-input {
  width: 100%;
  font-size: 11px;
}

.dj-templates__action {
  flex: 0 0 auto;
  min-width: 24px !important;
  min-height: 24px !important;
  padding: 2px !important;
}

.dj-templates__action--delete {
  color: var(--q-negative);
}
</style>
