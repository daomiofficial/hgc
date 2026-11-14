<template>
  <div class="chat-attachment">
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
      aria-label="Anhang entfernen"
      @click="$emit('remove')"
    >
      <q-tooltip>Anhang entfernen</q-tooltip>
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
  }
})

defineEmits(['remove'])

const meta = computed(
  () => chatAttachmentMeta(props.attachment?.type)
    ?? {
      label: 'Anhang',
      icon: 'mdi-paperclip'
    }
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

.chat-attachment__icon {
  flex: 0 0 auto;
  opacity: 0.85;
}

.chat-attachment__body {
  flex: 1;
  min-width: 0;
}

.chat-attachment__type {
  font-size: 0.58rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: color-mix(in srgb, currentColor 55%, transparent);
}

.chat-attachment__title {
  overflow: hidden;
  font-size: 0.8rem;
  font-weight: 600;
  line-height: 1.25;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.chat-attachment__subtitle {
  overflow: hidden;
  font-size: 0.68rem;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: color-mix(in srgb, currentColor 60%, transparent);
}

.chat-attachment__remove {
  flex: 0 0 auto;
  color: color-mix(in srgb, currentColor 55%, transparent);
}
</style>
