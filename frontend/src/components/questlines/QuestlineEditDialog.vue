<template>
  <q-dialog
    :model-value="modelValue"
    transition-show="scale"
    transition-hide="scale"
    @update:model-value="updateVisible"
  >
    <q-card class="questline-editor">
      <!-- HEADER -->
      <q-card-section class="questline-editor__header">
        <div class="text-h6">
          {{ questline ? 'Questline bearbeiten' : 'Neue Questline' }}
        </div>

        <q-space/>

        <q-btn
          class="toolbar-btn"
          flat
          round
          dense
          icon="close"
          aria-label="Dialog schließen"
          @click="updateVisible(false)"
        />
      </q-card-section>

      <q-separator/>

      <!-- BODY -->
      <q-card-section class="questline-editor__body q-gutter-y-md">
        <!-- TITEL -->
        <q-input
          v-model="draft.title"
          outlined
          dense
          autofocus
          label="Titel"
          placeholder="z. B. Morgen-Routine"
          :error="titleError"
          error-message="Bitte einen Titel eingeben."
          @update:model-value="titleError = false"
        />

        <!-- TRIGGER -->
        <q-select
          v-model="draft.trigger"
          :options="QUESTLINE_TRIGGERS"
          option-label="label"
          option-value="value"
          emit-value
          map-options
          outlined
          dense
          label="Trigger"
          options-dense
          :hint="triggerHint"
        >
          <template #prepend>
            <q-icon :name="triggerIcon" size="18px"/>
          </template>

          <template #option="scope">
            <q-item v-bind="scope.itemProps">
              <q-item-section avatar>
                <q-icon :name="scope.opt.icon" size="18px"/>
              </q-item-section>

              <q-item-section>
                <q-item-label>{{ scope.opt.label }}</q-item-label>
                <q-item-label caption>{{ scope.opt.description }}</q-item-label>
              </q-item-section>
            </q-item>
          </template>
        </q-select>

        <!-- NARRATOR-MODUS -->
        <q-select
          v-model="draft.narratorMode"
          :options="QUESTLINE_NARRATOR_MODES"
          option-label="label"
          option-value="value"
          emit-value
          map-options
          outlined
          dense
          label="Narrator-Modus"
          options-dense
          :hint="narratorModeHint"
        >
          <template #prepend>
            <q-icon :name="narratorModeIcon" size="18px"/>
          </template>

          <template #option="scope">
            <q-item v-bind="scope.itemProps">
              <q-item-section avatar>
                <q-icon :name="scope.opt.icon" size="18px"/>
              </q-item-section>

              <q-item-section>
                <q-item-label>{{ scope.opt.label }}</q-item-label>
                <q-item-label caption>{{ scope.opt.description }}</q-item-label>
              </q-item-section>
            </q-item>
          </template>
        </q-select>

        <!-- OPTIONAL: NAME DES SPRECHERS -->
        <q-input
          v-model="draft.narratorName"
          outlined
          dense
          label="Narrator-Name"
          placeholder="z. B. Momo, Guide oder Stimme"
          hint="Leer lassen = kein Name in der Textblase."
          maxlength="40"
        >
          <template #prepend>
            <q-icon name="mdi-account-voice" size="18px"/>
          </template>
        </q-input>

        <!-- OPTIONAL: CHARAKTERBILD -->
        <div
          v-if="draft.narratorMode === 'narrator'"
          class="questline-editor__narrator-image"
        >
          <q-input
            v-model="draft.narratorImageUrl"
            class="col"
            outlined
            dense
            type="url"
            label="Bild-URL"
            placeholder="https://…"
            hint="Direkter Link zu einem Bild (http/https). Es erscheint rechts neben dem Text."
            :error="narratorImageError"
            error-message="Bitte eine gültige http(s)-Bild-URL eingeben."
            @update:model-value="narratorImageError = false"
          >
            <template #prepend>
              <q-icon name="mdi-image-outline" size="18px"/>
            </template>
          </q-input>

          <div class="questline-editor__narrator-preview">
            <q-img
              v-if="narratorPreviewUrl"
              :src="narratorPreviewUrl"
              :ratio="1"
              fit="cover"
              class="questline-editor__narrator-preview-img"
            >
              <template #error>
                <div class="questline-editor__narrator-preview-error">
                  <q-icon name="mdi-image-off-outline" size="20px"/>
                  <span>Kein Bild</span>
                </div>
              </template>
            </q-img>

            <div
              v-else
              class="questline-editor__narrator-preview-empty"
            >
              <q-icon name="mdi-image-outline" size="22px"/>
            </div>
          </div>
        </div>

        <!-- INTRO-/QUEST-SOUND -->
        <div class="questline-editor__sound-row">
          <q-select
            v-model="draft.introSound"
            class="col"
            :options="QUESTLINE_SOUND_OPTIONS"
            option-label="label"
            option-value="value"
            emit-value
            map-options
            outlined
            dense
            label="Intro-Sound"
            options-dense
            :hint="introSoundHint"
          >
            <template #prepend>
              <q-icon name="mdi-music-note" size="18px"/>
            </template>

            <template #option="scope">
              <q-item v-bind="scope.itemProps">
                <q-item-section avatar>
                  <q-icon :name="scope.opt.icon" size="18px"/>
                </q-item-section>

                <q-item-section>
                  <q-item-label>{{ scope.opt.label }}</q-item-label>
                  <q-item-label caption>{{ scope.opt.description }}</q-item-label>
                </q-item-section>
              </q-item>
            </template>
          </q-select>

          <q-btn
            class="toolbar-btn"
            flat
            round
            dense
            icon="mdi-play"
            aria-label="Intro-Sound anspielen"
            :disable="!draft.introSound"
            @click="previewIntroSound"
          >
            <q-tooltip>Sound anspielen</q-tooltip>
          </q-btn>
        </div>

        <q-toggle
          v-if="draft.introSound"
          v-model="draft.introSoundLoop"
          dense
          label="Während der Quest wiederholen (Loop)"
        />

        <q-separator/>

        <!-- BLÖCKE -->
        <div>
          <div class="row items-center q-mb-sm">
            <div>
              <div class="text-subtitle2">
                Inhalte
              </div>
              <div class="text-caption text-grey-6">
                Text-Blöcke in Reihenfolge – am Griff ziehen zum Sortieren.
              </div>
            </div>

            <q-space/>

            <q-btn
              class="toolbar-btn"
              flat
              dense
              no-caps
              color="primary"
              icon="add"
              label="Text"
              aria-label="Text-Block hinzufügen"
              @click="addBlock"
            />
          </div>

          <VueDraggable
            v-if="draft.blocks.length"
            v-model="draft.blocks"
            class="questline-editor__blocks"
            handle=".questline-editor__drag"
            :animation="150"
            item-key="id"
          >
            <q-card
              v-for="block in draft.blocks"
              :key="block.id"
              class="questline-editor__block"
              flat
              bordered
            >
              <q-icon
                name="drag_indicator"
                class="questline-editor__drag"
                size="24px"
              />

              <div class="questline-editor__block-main">
                <div class="row items-center q-mb-xs">
                  <q-badge
                    outline
                    color="primary"
                    label="Text"
                  />
                </div>

                <RichTextInput
                  :ref="el => setBlockRef(block.id, el)"
                  v-model="block.text"
                  placeholder="Text eingeben… (Enter für neue Zeile)"
                  @update:model-value="touchBlock(block)"
                />

                <q-expansion-item
                  dense
                  icon="mdi-image-outline"
                  label="Eigenes Bild (optional)"
                  class="questline-editor__block-image"
                  :caption="block.imageUrl
                    ? 'Überschreibt das Questline-Bild'
                    : 'Questline-Bild wird verwendet'"
                >
                  <q-card-section class="q-pt-none">
                    <q-input
                      v-model="block.imageUrl"
                      outlined
                      dense
                      clearable
                      type="url"
                      label="Bild-URL"
                      placeholder="https://… oder /images/…"
                      hint="Leer = Questline-Bild. Gilt im Narrator-Modus."
                      @update:model-value="touchBlock(block)"
                    >
                      <template #prepend>
                        <q-icon name="mdi-image-outline" size="18px"/>
                      </template>
                    </q-input>
                  </q-card-section>
                </q-expansion-item>
              </div>

              <q-btn
                class="toolbar-btn questline-editor__block-remove"
                flat
                round
                dense
                icon="delete"
                color="negative"
                aria-label="Text-Block löschen"
                @click="removeBlock(block.id)"
              >
                <q-tooltip>Text-Block löschen</q-tooltip>
              </q-btn>
            </q-card>
          </VueDraggable>

          <div
            v-else
            class="questline-editor__empty text-caption"
          >
            Noch keine Inhalte – mit „+ Text“ den ersten Block anlegen.
          </div>
        </div>
      </q-card-section>

      <q-separator/>

      <!-- ACTIONS -->
      <q-card-actions align="right">
        <q-btn
          class="toolbar-btn"
          flat
          no-caps
          label="Abbrechen"
          @click="updateVisible(false)"
        />

        <q-btn
          unelevated
          no-caps
          color="primary"
          :label="questline ? 'Speichern' : 'Anlegen'"
          :disable="!draft.title.trim()"
          @click="save"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {computed, nextTick, onBeforeUnmount, ref, watch} from 'vue'
import {VueDraggable} from 'vue-draggable-plus'

import RichTextInput from '@/components/general/RichTextInput.vue'
import {
  DEFAULT_QUESTLINE_TRIGGER,
  QUESTLINE_TRIGGERS,
  resolveQuestlineTrigger
} from '@/data/questlines/questlineTriggers'
import {
  DEFAULT_QUESTLINE_NARRATOR_MODE,
  QUESTLINE_NARRATOR_MODES,
  isValidNarratorImageUrl,
  normalizeNarratorImageUrl
} from '@/data/questlines/questlineNarratorModes'
import {
  QUESTLINE_SOUND_OPTIONS,
  normalizeQuestlineSoundUrl,
  resolveQuestlineSound
} from '@/data/questlines/questlineSounds'
import {previewSound, stopPreviewSound} from '@/composables/useQuestlineAudio'
import {useStoreConfig} from '@/stores/storeConfig'
import {createTextBlock} from '@/stores/questlines/storeQuestlines'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  // null = neue Questline, sonst der zu bearbeitende Eintrag.
  questline: {
    type: Object,
    default: null
  }
})

const emit = defineEmits([
  'update:modelValue',
  'save'
])

// region VARIABLES

const storeConfig = useStoreConfig()

const draft = ref(createDraft())
const titleError = ref(false)
const narratorImageError = ref(false)

// Bild-Vorschau: bewusst verzögert, damit beim Tippen einer URL nicht pro
// Zeichen ein Bild-Request ausgelöst wird.
const narratorPreviewUrl = ref(
  normalizeNarratorImageUrl(draft.value.narratorImageUrl)
)

let narratorPreviewTimer = null

// Referenzen auf die Rich-Text-Editoren, damit ein neuer Block direkt
// den Fokus bekommt (sonst müsste man erst in das Feld klicken).
const blockRefs = new Map()

// endregion VARIABLES


// region COMPUTED

const triggerHint = computed(
  () => resolveQuestlineTrigger(draft.value.trigger)?.description ?? ''
)

const triggerIcon = computed(
  () => resolveQuestlineTrigger(draft.value.trigger)?.icon ?? 'mdi-lightning-bolt'
)

const narratorModeOption = computed(
  () => QUESTLINE_NARRATOR_MODES.find(
    mode => mode.value === draft.value.narratorMode
  )
)

const narratorModeHint = computed(
  () => narratorModeOption.value?.description ?? ''
)

const narratorModeIcon = computed(
  () => narratorModeOption.value?.icon ?? 'mdi-message-text-outline'
)

const introSoundHint = computed(
  () => resolveQuestlineSound(draft.value.introSound)?.description ?? ''
)

// endregion COMPUTED


// region LIFECYCLE HOOKS

// Beim Öffnen (und bei Wechsel des Eintrags) einen frischen Entwurf aus
// dem gespeicherten Stand bauen. Änderungen bleiben bis zum Speichern
// lokal, „Abbrechen“ verwirft sie.
watch(
  () => [props.modelValue, props.questline],
  () => {
    if (props.modelValue) {
      draft.value = createDraft()
      titleError.value = false
      narratorImageError.value = false

      if (narratorPreviewTimer !== null) {
        clearTimeout(narratorPreviewTimer)
        narratorPreviewTimer = null
      }

      narratorPreviewUrl.value = normalizeNarratorImageUrl(
        draft.value.narratorImageUrl
      )
    }
  },
  {immediate: true}
)

watch(
  () => draft.value.narratorImageUrl,
  value => {
    if (narratorPreviewTimer !== null) {
      clearTimeout(narratorPreviewTimer)
    }

    narratorPreviewTimer = setTimeout(() => {
      narratorPreviewTimer = null
      narratorPreviewUrl.value = normalizeNarratorImageUrl(value)
    }, 450)
  }
)

watch(
  () => draft.value.narratorMode,
  () => {
    narratorImageError.value = false
  }
)

onBeforeUnmount(() => {
  if (narratorPreviewTimer !== null) {
    clearTimeout(narratorPreviewTimer)
  }

  stopPreviewSound()
})

// endregion LIFECYCLE HOOKS


// region FUNCTIONS

function createDraft() {
  if (!props.questline) {
    return {
      title: '',
      trigger: DEFAULT_QUESTLINE_TRIGGER,
      narratorMode: DEFAULT_QUESTLINE_NARRATOR_MODE,
      narratorImageUrl: '',
      narratorName: '',
      introSound: '',
      introSoundLoop: false,
      blocks: []
    }
  }

  return {
    title: props.questline.title,
    trigger: props.questline.trigger,
    narratorMode: props.questline.narratorMode
      ?? DEFAULT_QUESTLINE_NARRATOR_MODE,
    narratorImageUrl: props.questline.narratorImageUrl ?? '',
    narratorName: props.questline.narratorName ?? '',
    introSound: props.questline.introSound ?? '',
    introSoundLoop: props.questline.introSoundLoop === true,
    blocks: props.questline.blocks.map(block => ({...block}))
  }
}

function updateVisible(value) {
  if (!value) {
    stopPreviewSound()
  }

  emit('update:modelValue', value)
}

function previewIntroSound() {
  previewSound(
    draft.value.introSound,
    storeConfig.settings.questlineSoundVolume
  )
}

function setBlockRef(id, element) {
  if (element) {
    blockRefs.set(id, element)
  } else {
    blockRefs.delete(id)
  }
}

async function addBlock() {
  const block = createTextBlock()

  draft.value.blocks.push(block)

  await nextTick()

  blockRefs.get(block.id)?.focus?.()
}

function removeBlock(id) {
  draft.value.blocks = draft.value.blocks.filter(block => block.id !== id)
}

/**
 * Jede Textänderung stempelt den Block neu – so entscheidet der
 * Dreier-Merge Feldkonflikte pro Block richtig.
 */
function touchBlock(block) {
  block.updatedAt = Date.now()
}

function save() {
  if (!draft.value.title.trim()) {
    titleError.value = true

    return
  }

  if (
    draft.value.narratorMode === 'narrator' &&
    !isValidNarratorImageUrl(draft.value.narratorImageUrl)
  ) {
    narratorImageError.value = true

    return
  }

  emit('save', {
    id: props.questline?.id,
    title: draft.value.title.trim(),
    trigger: draft.value.trigger,
    narratorMode: draft.value.narratorMode,
    narratorImageUrl: normalizeNarratorImageUrl(draft.value.narratorImageUrl),
    narratorName: draft.value.narratorName.trim(),
    introSound: normalizeQuestlineSoundUrl(draft.value.introSound),
    introSoundLoop: draft.value.introSound !== ''
      ? draft.value.introSoundLoop === true
      : false,
    blocks: draft.value.blocks.map(block => ({...block}))
  })

  updateVisible(false)
}

// endregion FUNCTIONS
</script>

<style scoped>
.questline-editor {
  width: 760px;
  max-width: 95vw;
}

.questline-editor__header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.questline-editor__body {
  max-height: calc(90vh - 145px);
  overflow-y: auto;
}

.questline-editor__blocks {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.questline-editor__block {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 8px;
}

.questline-editor__drag {
  flex: 0 0 auto;
  margin-top: 24px;
  cursor: grab;
  opacity: 0.6;
}

.questline-editor__block-main {
  flex: 1 1 auto;
  min-width: 0;
}

.questline-editor__block-remove {
  flex: 0 0 auto;
  margin-top: 16px;
}

.questline-editor__block-image {
  margin-top: 8px;
  border-top: 1px solid rgba(128, 128, 128, 0.25);
}

.questline-editor__narrator-image {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.questline-editor__narrator-image .col {
  min-width: 0;
}

.questline-editor__narrator-preview {
  flex: 0 0 88px;
  width: 88px;
  height: 88px;
  overflow: hidden;

  border: 1px solid rgba(128, 128, 128, 0.45);
  border-radius: 8px;
}

.questline-editor__narrator-preview-img {
  width: 88px;
  height: 88px;
}

.questline-editor__narrator-preview-error,
.questline-editor__narrator-preview-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  height: 100%;

  font-size: 10px;
  opacity: 0.7;
}

.questline-editor__sound-row {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.questline-editor__sound-row .col {
  min-width: 0;
}

.questline-editor__empty {
  padding: 16px;
  text-align: center;
  border: 1px dashed rgba(128, 128, 128, 0.45);
  border-radius: 8px;
}
</style>
