<template>
  <!--
    Challenge-Anhang: klickbar, sobald eine echte Server-ID vorliegt.
    Der Status ist empfängerbezogen: Absender = "Abgesendet",
    Gegenüber = "Anfrage".
  -->
  <q-btn
    v-if="isOpenable"
    class="chat-attachment chat-attachment--open"
    flat
    no-caps
    align="left"
    @click="$emit('open')"
  >
    <q-icon
      :name="meta.icon"
      size="20px"
      class="chat-attachment__icon"
    />

    <div class="chat-attachment__body">
      <div class="chat-attachment__type">
        <span>{{ meta.label }}</span>

        <span
          class="chat-attachment__state"
          :class="own
            ? 'chat-attachment__state--sent'
            : 'chat-attachment__state--request'"
        >
          {{ own
            ? $t('ChallengesPage.chatAttachment.sent')
            : $t('ChallengesPage.chatAttachment.request')
          }}
        </span>
      </div>

      <div class="chat-attachment__title">
        {{ attachment.title }}
      </div>

      <div
        v-if="attachment.subtitle"
        class="chat-attachment__subtitle"
      >
        {{ attachment.subtitle }}
      </div>
    </div>

    <q-icon
      name="mdi-chevron-right"
      size="18px"
      class="chat-attachment__chevron"
    />

    <q-tooltip>{{ $t('ChallengesPage.chatAttachment.open') }}</q-tooltip>
  </q-btn>

  <div v-else class="chat-attachment">
    <q-icon
      :name="meta.icon"
      size="20px"
      class="chat-attachment__icon"
    />

    <div class="chat-attachment__body">
      <div class="chat-attachment__type">
        {{ meta.label }}
      </div>

      <div class="chat-attachment__title">
        {{ attachment.title }}
      </div>

      <div
        v-if="attachment.subtitle"
        class="chat-attachment__subtitle"
      >
        {{ attachment.subtitle }}
      </div>
    </div>

    <q-btn
      v-if="removable"
      class="toolbar-btn chat-attachment__remove"
      flat
      round
      dense
      icon="close"
      :aria-label="$t('ChallengesPage.chatAttachment.remove')"
      @click="$emit('remove')"
    >
      <q-tooltip>{{ $t('ChallengesPage.chatAttachment.remove') }}</q-tooltip>
    </q-btn>
  </div>
</template>

<script setup>
import {computed} from 'vue'

import {chatAttachmentMeta} from '@/data/challenges/chatAttachments'

const props = defineProps({
  attachment: {
    type: Object,
    required: true
  },
  removable: {
    type: Boolean,
    default: false
  },
  // true = eigene Nachricht. Bestimmt den Status der Challenge-Blase.
  own: {
    type: Boolean,
    default: false
  }
})

defineEmits(['remove', 'open'])

const meta = computed(
  () => chatAttachmentMeta(props.attachment?.type)
    ?? {
      label: 'Anhang',
      icon: 'mdi-paperclip'
    }
)

// Nur Challenge-Anhänge mit Server-ID sind klickbar. Alte Nachrichten
// (ohne ID) und Skilltree-/Workout-Demos bleiben statische Karten.
const isOpenable = computed(
  () => props.attachment?.type === 'challenge' &&
    Boolean(props.attachment?.challengeId)
)
</script>

<style scoped>
.chat-attachment {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  padding: 8px 10px;
  border: 1px solid color-mix(in srgb, currentColor 12%, transparent);
  border-radius: 10px;
  background: color-mix(in srgb, currentColor 7%, transparent);
  text-align: left;
  white-space: normal;
}

/* Klickbare Variante: q-btn wird zur Karte umgebaut. */
.chat-attachment--open {
  width: 100%;
  min-height: 0;
  padding: 8px 10px;
  border: 1px solid color-mix(in srgb, currentColor 12%, transparent);
  border-radius: 10px;
  background: color-mix(in srgb, currentColor 7%, transparent);
  text-align: left;
  white-space: normal;
  transition: background 0.18s ease, border-color 0.18s ease;
}

.chat-attachment--open:hover,
.chat-attachment--open:focus-visible {
  border-color: color-mix(in srgb, var(--q-primary) 45%, transparent);
  background: color-mix(in srgb, var(--q-primary) 12%, transparent);
}

.chat-attachment--open :deep(.q-btn__content) {
  flex-wrap: nowrap;
  gap: 8px;
  width: 100%;
}

.chat-attachment__icon {
  flex: 0 0 auto;
  opacity: 0.85;
}

.chat-attachment__body {
  flex: 1;
  min-width: 0;
}

.chat-attachment__type {
  display: flex;
  align-items: center;
  gap: 6px;

  font-size: 0.58rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: color-mix(in srgb, currentColor 55%, transparent);
}

.chat-attachment__state {
  margin-left: auto;
  padding: 1px 6px;

  border-radius: 999px;

  font-size: 0.54rem;
  letter-spacing: 0.05em;

  white-space: nowrap;
}

.chat-attachment__state--sent {
  color: var(--q-primary);
  background: color-mix(in srgb, var(--q-primary) 16%, transparent);
}

.chat-attachment__state--request {
  color: var(--q-warning);
  background: color-mix(in srgb, var(--q-warning) 18%, transparent);
}

.chat-attachment__title {
  overflow: hidden;
  font-size: 0.8rem;
  font-weight: 600;
  line-height: 1.25;

  color: inherit;

  text-overflow: ellipsis;
  white-space: nowrap;
}

.chat-attachment__subtitle {
  overflow: hidden;
  font-size: 0.68rem;
  line-height: 1.3;

  color: color-mix(in srgb, currentColor 60%, transparent);

  text-overflow: ellipsis;
  white-space: nowrap;
}

.chat-attachment__chevron {
  flex: 0 0 auto;
  opacity: 0.6;
}

.chat-attachment__remove {
  flex: 0 0 auto;
  color: color-mix(in srgb, currentColor 55%, transparent);
}
</style>
