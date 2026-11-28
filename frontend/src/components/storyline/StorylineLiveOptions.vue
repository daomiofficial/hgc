<template>
  <div class="live-options">
    <div class="live-options__meta">
      <span class="live-options__name">
        {{ name }}
      </span>
      <span class="live-options__label">
        {{ label }}
      </span>
    </div>

    <div
      v-if="loading"
      class="row items-center q-gutter-xs"
    >
      <q-spinner-dots size="16px"/>
      <span class="text-caption">Wird berechnet …</span>
    </div>

    <div
      v-else-if="suggestions.length"
      class="live-options__list"
    >
      <QuestlineResponseButton
        v-for="suggestion in suggestions"
        :key="suggestion.id"
        :title="suggestion.title"
        :meta="suggestionMeta(suggestion)"
        dense
        @select="$emit('select-suggestion', suggestion)"
      />
    </div>

    <div
      v-else-if="responses.length"
      class="live-options__list"
    >
      <QuestlineResponseButton
        v-for="response in responses"
        :key="response.id"
        :title="responseTitle(response)"
        :meta="responseMeta(response, {surface: 'inline'})"
        :disable="!liveActions.isResponseActionable(response)"
        :tooltip="liveActions.responseTooltip(response)"
        dense
        @select="$emit('select-response', response)"
      />
    </div>

    <div
      v-else-if="notice"
      class="text-caption live-options__notice"
    >
      {{ notice }}
    </div>

    <div
      class="live-options__controls"
      :class="`live-options__controls--${controlLayout}`"
    >
      <q-btn
        v-if="showBack"
        class="live-options__btn"
        flat
        dense
        no-caps
        color="primary"
        icon="mdi-arrow-left"
        label="Zurück"
        @click.stop="$emit('back')"
      />

      <q-btn
        class="live-options__btn"
        :class="{'live-options__btn--icon': controlLayout === 'both'}"
        flat
        dense
        no-caps
        color="primary"
        :round="controlLayout === 'both'"
        icon="mdi-close"
        :label="controlLayout === 'both' ? '' : 'Schließen'"
        aria-label="Schließen"
        @click.stop="$emit('close')"
      >
        <q-tooltip v-if="controlLayout === 'both'">
          Schließen
        </q-tooltip>
      </q-btn>

      <q-btn
        v-if="showNext"
        class="live-options__btn"
        flat
        dense
        no-caps
        color="primary"
        icon-right="mdi-arrow-right"
        label="Weiter"
        @click.stop="$emit('next')"
      />
    </div>
  </div>
</template>

<script setup>
/**
 * Antwort-/Vorschlagfläche einer laufenden Questline – derselbe Inhalt,
 * den die Chat-Blase zeigte. Wird je nach Ursprung in unterschiedlichen
 * Gastgebern gerendert: Chat-Blase (Eingabe-Feld), q-menu des
 * Schnellzugriff-Buttons oder q-menu über der Schnellzugriff-Zeile.
 */

import {computed} from 'vue'

import QuestlineResponseButton from '@/components/questlines/QuestlineResponseButton.vue'
import {useQuestlineResponsePresentation} from '@/composables/useQuestlineResponsePresentation'
import {useQuestlineLabels} from '@/composables/useQuestlineLabels'
import {useQuestlineResponseActions} from '@/composables/useQuestlineResponseActions'

const props = defineProps({
  name: {
    type: String,
    default: ''
  },
  label: {
    type: String,
    default: ''
  },
  loading: {
    type: Boolean,
    default: false
  },
  notice: {
    type: String,
    default: ''
  },
  suggestions: {
    type: Array,
    default: () => []
  },
  responses: {
    type: Array,
    default: () => []
  },
  showBack: {
    type: Boolean,
    default: false
  },
  showNext: {
    type: Boolean,
    default: false
  }
})

defineEmits([
  'select-response',
  'select-suggestion',
  'back',
  'close',
  'next'
])

const liveActions = useQuestlineResponseActions()
const {responseMeta, suggestionMeta} = useQuestlineResponsePresentation()
const {responseTitle} = useQuestlineLabels()

const controlLayout = computed(() => {
  if (props.showBack && props.showNext) {
    return 'both'
  }

  if (props.showNext) {
    return 'forward'
  }

  if (props.showBack) {
    return 'back'
  }

  return 'close'
})
</script>

<style scoped>
.live-options__meta {
  display: flex;
  align-items: center;
  gap: 6px;

  margin-bottom: 3px;

  font-size: 11px;
  opacity: 0.72;
}

.live-options__name {
  flex: 0 1 auto;
  min-width: 0;
  max-width: 20ch;

  overflow: hidden;

  font-weight: 600;
  text-overflow: clip;
  white-space: normal;
  overflow-wrap: anywhere;
}

.live-options__label {
  margin-left: 6px;

  font-size: 10px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.55;
}

.live-options__list {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 6px;

  margin-top: 4px;
}

.live-options__notice {
  opacity: 0.65;
}

.live-options__controls {
  display: grid;
  align-items: center;
  gap: 6px;

  margin-top: 6px;
  padding-top: 6px;

  border-top: 1px dashed color-mix(
    in srgb,
    currentColor 16%,
    transparent
  );
}

.live-options__controls--both {
  grid-template-columns:
    minmax(0, 4fr)
    minmax(0, 2fr)
    minmax(0, 4fr);
}

.live-options__controls--forward,
.live-options__controls--back {
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
}

.live-options__controls--close {
  grid-template-columns: minmax(0, 1fr);
}

.live-options__btn {
  width: 100%;
  min-width: 0;
}

.live-options__btn--icon {
  justify-self: center;

  width: auto;
}
</style>
