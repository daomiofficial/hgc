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
          {{ $t('ChallengesPage.friends.title') }}
        </div>

        <q-space/>

        <q-btn
          class="toolbar-btn q-mr-xs"
          flat
          round
          dense
          icon="mdi-cog-outline"
          aria-label="Freunde-Einstellungen"
        >
          <q-tooltip>Einstellungen</q-tooltip>

          <q-menu
            anchor="bottom right"
            self="top right"
            :offset="[0, 4]"
          >
            <q-list class="friends-dialog__settings" style="min-width: 300px">
              <q-item-label header>
                Ungelesen-Hinweise
              </q-item-label>

              <q-item tag="label" dense>
                <q-item-section>
                  <q-item-label>Am Chat-Button</q-item-label>
                  <q-item-label caption>
                    Badge in der Freundesliste
                  </q-item-label>
                </q-item-section>

                <q-item-section side>
                  <q-toggle
                    v-model="unreadBadgeChat"
                    dense
                    color="primary"
                  />
                </q-item-section>
              </q-item>

              <q-item tag="label" dense>
                <q-item-section>
                  <q-item-label>Am Freunde-Button</q-item-label>
                  <q-item-label caption>
                    Summe im Header-Menü
                  </q-item-label>
                </q-item-section>

                <q-item-section side>
                  <q-toggle
                    v-model="unreadBadgeFriends"
                    dense
                    color="primary"
                  />
                </q-item-section>
              </q-item>

              <q-item tag="label" dense>
                <q-item-section>
                  <q-item-label>Am Settings-Button</q-item-label>
                  <q-item-label caption>
                    Summe am Zahnrad im Header
                  </q-item-label>
                </q-item-section>

                <q-item-section side>
                  <q-toggle
                    v-model="unreadBadgeSettings"
                    dense
                    color="primary"
                  />
                </q-item-section>
              </q-item>

              <q-separator spaced />

              <q-item-label header>
                Benachrichtigungen
              </q-item-label>

              <q-item tag="label" dense>
                <q-item-section>
                  <q-item-label>Bei neuer Nachricht</q-item-label>
                  <q-item-label caption>
                    Browser-Hinweis, auch wenn HGC im Hintergrund ist
                  </q-item-label>
                </q-item-section>

                <q-item-section side>
                  <q-toggle
                    v-model="chatMessageNotifications"
                    dense
                    color="primary"
                  />
                </q-item-section>
              </q-item>

              <q-item v-if="notificationPermission !== 'granted'" dense>
                <q-item-section>
                  <q-item-label caption>
                    {{ notificationPermission === 'denied'
                      ? 'Im Browser blockiert – bitte in den Website-Einstellungen erlauben.'
                      : 'Beim Einschalten fragt der Browser nach der Erlaubnis.' }}
                  </q-item-label>
                </q-item-section>
              </q-item>
            </q-list>
          </q-menu>
        </q-btn>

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
import {computed, ref} from 'vue'
import {Notify} from 'quasar'

import FriendsPanel from '@/components/challenges/FriendsPanel.vue'
import {useStoreConfig} from '@/stores/storeConfig'
import {
  getNotificationPermission,
  isNotificationSupported,
  requestNotificationPermission
} from '@/services/notifications/browserNotifications'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:modelValue', 'challenge', 'chat'])

const storeConfig = useStoreConfig()

const unreadBadgeChat = computed({
  get: () => storeConfig.settings.unreadBadgeChat !== false,
  set: value => {
    storeConfig.settings.unreadBadgeChat = value === true
  }
})

const unreadBadgeFriends = computed({
  get: () => storeConfig.settings.unreadBadgeFriends !== false,
  set: value => {
    storeConfig.settings.unreadBadgeFriends = value === true
  }
})

const unreadBadgeSettings = computed({
  get: () => storeConfig.settings.unreadBadgeSettings === true,
  set: value => {
    storeConfig.settings.unreadBadgeSettings = value === true
  }
})

const notificationPermission = ref(getNotificationPermission())

const chatMessageNotifications = computed({
  get: () => storeConfig.settings.chatMessageNotifications === true,
  set: async value => {
    if (!value) {
      storeConfig.settings.chatMessageNotifications = false
      return
    }

    if (!isNotificationSupported()) {
      Notify.create({
        type: 'negative',
        message: 'Dieser Browser unterstützt keine Benachrichtigungen.'
      })
      return
    }

    let permission = getNotificationPermission()

    if (permission !== 'granted') {
      permission = await requestNotificationPermission()
    }

    notificationPermission.value = permission

    if (permission !== 'granted') {
      Notify.create({
        type: 'warning',
        message: permission === 'denied'
          ? 'Benachrichtigungen sind im Browser blockiert.'
          : 'Benachrichtigungen wurden nicht erlaubt.'
      })
      storeConfig.settings.chatMessageNotifications = false
      return
    }

    storeConfig.settings.chatMessageNotifications = true

    Notify.create({
      type: 'positive',
      message: 'Benachrichtigungen bei neuen Nachrichten aktiviert.'
    })
  }
})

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
