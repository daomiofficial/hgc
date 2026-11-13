<template>
  <q-dialog
    v-model="open"
    transition-show="scale"
    transition-hide="scale"
  >
    <q-card class="friends-dialog">
      <q-card-section class="row items-center q-pb-sm">
        <q-icon
          name="mdi-account-group"
          size="22px"
          color="primary"
          class="q-mr-sm"
        />

        <div class="text-h6">
          {{ $t('ChallengesPage.tabs.friends') }}
        </div>

        <q-space/>

        <q-btn
          class="toolbar-btn"
          flat
          round
          dense
          icon="close"
          aria-label="Schließen"
          @click="open = false"
        />
      </q-card-section>

      <q-separator/>

      <q-card-section class="q-pa-none friends-dialog__body">
        <FriendsPanel
          @challenge="friend => emit('challenge', friend)"
          @chat="handleChat"
        />
      </q-card-section>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {computed} from 'vue'

import FriendsPanel from '@/components/challenges/FriendsPanel.vue'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:modelValue', 'challenge', 'chat'])

const open = computed({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value)
})

/**
 * Der Chat lebt außerhalb des Freundes-Dialogs. Dadurch bleibt der
 * Blick frei auf das schwebende Chatfenster und der Dialog-Fokus-Trap
 * kann das Eingabefeld nicht blockieren.
 *
 * @param {Object} friend Freund aus der Liste
 */
function handleChat(friend) {
  open.value = false
  emit('chat', friend)
}
</script>

<style scoped>
.friends-dialog {
  width: min(94vw, 680px);
  max-width: 680px;
  max-height: 86vh;
}

.friends-dialog__body {
  max-height: calc(86vh - 64px);
  overflow-y: auto;
}
</style>
