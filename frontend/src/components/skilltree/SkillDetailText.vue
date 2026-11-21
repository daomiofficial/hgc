<template>
  <div class="skill-detail-text">
    <!-- BESCHREIBUNG -->
    <div
      v-if="hasDescription || showEmpty"
      class="skill-detail-text__block skill-detail-text__block--description"
    >
      <div class="skill-detail-text__head">
        <span class="skill-detail-text__label">Beschreibung</span>
      </div>

      <RichTextView
        v-if="hasDescription"
        class="skill-detail-text__body"
        :model-value="skill?.description || ''"
        collapsible
      />

      <div
        v-else
        class="skill-detail-text__hint"
      >
        Keine Beschreibung.
      </div>
    </div>

    <!-- PERSÖNLICHE NOTIZ -->
    <div
      v-if="hasNote || showEmpty"
      class="skill-detail-text__block skill-detail-text__block--note"
    >
      <div class="skill-detail-text__head">
        <span class="skill-detail-text__label">Persönliche Notiz</span>

        <span
          v-if="hasNote"
          class="skill-detail-text__badge"
        >
          {{ noteOriginLabel }}
        </span>
      </div>

      <RichTextView
        v-if="hasNote"
        :model-value="skill?.personalNote || ''"
        collapsible
      />

      <div
        v-else
        class="skill-detail-text__hint"
      >
        Keine persönliche Notiz.
      </div>
    </div>
  </div>
</template>

<script setup>
import {computed} from 'vue'

import RichTextView from '@/components/general/RichTextView.vue'
import {isRichTextEmpty} from '@/utils/richText'

const props = defineProps({
  // Skill-Daten (Beschreibung + persönliche Notiz).
  skill: {
    type: Object,
    default: null
  },

  // Auf Seiten: leere Blöcke mit Platzhalter zeigen (im Panel nicht).
  showEmpty: {
    type: Boolean,
    default: false
  }
})

const hasDescription = computed(
  () => !isRichTextEmpty(props.skill?.description)
)

const hasNote = computed(
  () => !isRichTextEmpty(props.skill?.personalNote)
)

const noteOriginLabel = computed(
  () => props.skill?.personalNoteOrigin === 'imported'
    ? 'Kommentar des Erstellers'
    : 'Privat'
)
</script>

<style scoped lang="scss">
.skill-detail-text {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

// Beschreibung: neutraler Rahmen. Die Notiz bleibt violett/dashed
// (eigene Stimme) – wie im Detail-Panel.
.skill-detail-text__block {
  padding: 12px 14px;

  border-radius: 10px;

  &--description {
    border: 1px solid rgba(127, 127, 127, 0.22);

    background: rgba(127, 127, 127, 0.045);
  }

  &--note {
    border: 1px dashed rgba(127, 127, 127, 0.35);

    background: rgba(124, 58, 237, 0.07);
  }
}

.skill-detail-text__head {
  display: flex;
  align-items: center;
  gap: 8px;

  margin-bottom: 6px;
}

.skill-detail-text__label {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;

  opacity: 0.7;
}

.skill-detail-text__badge {
  padding: 2px 7px;

  border-radius: 999px;

  background: rgba(124, 58, 237, 0.2);

  font-size: 10px;
  font-weight: 600;
  line-height: 1.4;

  opacity: 0.9;
}

.skill-detail-text__body {
  font-size: 14px;
  line-height: 1.5;

  opacity: 0.8;
}

.skill-detail-text__hint {
  font-size: 12px;
  font-style: italic;

  opacity: 0.5;
}

body.body--dark .skill-detail-text__block--description {
  border-color: rgba(255, 255, 255, 0.16);

  background: rgba(255, 255, 255, 0.04);
}
</style>
