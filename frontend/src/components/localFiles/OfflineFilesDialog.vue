<template>
  <q-dialog
    :model-value="modelValue"
    :position="$q.platform.is.mobile ? 'bottom' : 'standard'"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <q-card
      class="offline-files-dialog"
      :class="{'offline-files-dialog--sheet': $q.platform.is.mobile}"
    >
      <q-card-section class="row items-center q-gutter-sm">
        <q-icon name="mdi-folder-network" size="24px" />

        <div>
          <div class="text-h6">Offline-Dateien</div>
          <div class="text-caption text-grey-7">
            Einmal verbinden – alle Bereiche nutzen denselben Ordner.
          </div>
        </div>

        <q-space/>

        <q-btn
          flat
          round
          dense
          icon="close"
          aria-label="Schließen"
          v-close-popup
        />
      </q-card-section>

      <q-separator/>

      <q-card-section class="q-pa-none">
        <q-banner
          v-if="!store.supported"
          dense
          class="bg-orange-1 text-orange-9 q-ma-sm"
        >
          Dieses Gerät unterstützt keine Ordner-Freigabe über den Browser.
          Offline-Dateien können hier nicht verbunden werden.
        </q-banner>

        <template v-else>
          <q-list separator>
            <q-item
              v-for="kind in kinds"
              :key="kind"
            >
              <q-item-section avatar>
                <q-icon
                  :name="kind === 'video'
                    ? 'mdi-video-outline'
                    : 'mdi-music-note'"
                  size="22px"
                />
              </q-item-section>

              <q-item-section>
                <div class="row items-center q-gutter-xs">
                  <q-item-label>{{ kindLabel(kind) }}</q-item-label>

                  <q-chip
                    dense
                    square
                    :color="statusColor(kind)"
                    text-color="white"
                    :label="statusLabel(kind)"
                    class="offline-files-status"
                  />
                </div>

                <q-item-label
                  v-if="permissionFor(kind) === 'denied'"
                  caption
                  class="text-negative q-mt-xs"
                >
                  Zugriff verweigert – bitte Ordner neu wählen.
                </q-item-label>

                <q-item-label
                  v-if="handleName(kind)"
                  class="offline-files-handle text-primary ellipsis"
                >
                  {{ handleName(kind) }}
                </q-item-label>
              </q-item-section>

              <q-item-section side>
                <div class="column items-end q-gutter-xs">
                  <q-btn
                    v-if="!hasHandle(kind)"
                    unelevated
                    no-caps
                    dense
                    color="primary"
                    icon="mdi-folder-open"
                    label="Ordner wählen"
                    :loading="store.connecting[kind]"
                    @click="pick(kind)"
                  />

                  <q-btn
                    v-else-if="!isConnected(kind)"
                    unelevated
                    no-caps
                    dense
                    color="primary"
                    :icon="permissionFor(kind) === 'denied'
                      ? 'mdi-folder-open'
                      : 'mdi-link'"
                    :label="permissionFor(kind) === 'denied'
                      ? 'Ordner neu wählen'
                      : 'Verbinden'"
                    :loading="store.connecting[kind]"
                    @click="permissionFor(kind) === 'denied'
                      ? pick(kind)
                      : connect(kind)"
                  />

                  <q-btn
                    v-else
                    flat
                    no-caps
                    dense
                    icon="mdi-folder-swap-outline"
                    label="Ordner wechseln"
                    :loading="store.connecting[kind]"
                    @click="pick(kind)"
                  />

                  <q-btn
                    v-if="hasHandle(kind)"
                    flat
                    no-caps
                    dense
                    color="negative"
                    icon="mdi-link-off"
                    label="Trennen"
                    :disable="store.connecting[kind]"
                    @click="disconnect(kind)"
                  >
                    <q-tooltip>
                      Verbindung entfernen – Dateien bleiben erhalten
                    </q-tooltip>
                  </q-btn>
                </div>
              </q-item-section>
            </q-item>
          </q-list>

          <div class="text-caption text-grey-7 q-pa-md">
            Die Ordner bleiben auf deinem Gerät. Es wird nichts hochgeladen.
            Der Browser fragt nur, wenn du hier bewusst „Verbinden" oder
            „Ordner wählen" klickst.
          </div>
        </template>
      </q-card-section>

      <q-separator/>

      <q-card-actions align="right">
        <q-btn
          flat
          no-caps
          label="Schließen"
          v-close-popup
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {watch} from 'vue'
import {useQuasar} from 'quasar'

import {useLocalFileAccessStore} from '@/stores/localFiles/localFileAccessStore'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  }
})

defineEmits(['update:modelValue'])

const $q = useQuasar()
const store = useLocalFileAccessStore()

/*
 * Bei jedem Öffnen neu prüfen: Der Store lebt länger als der Dialog und
 * `init()` fragt nach dem ersten Lauf keine Berechtigung mehr ab. Ohne das
 * bleibt der Status nach Browser-Neustart/Rechte-Änderung veraltet.
 */
watch(() => props.modelValue, async (open) => {
  if (!open) {
    return
  }

  await store.init()

  await Promise.all([
    store.refreshPermission('video'),
    store.refreshPermission('music')
  ])
}, {immediate: true})

const kinds = ['video', 'music']

function kindLabel(kind) {
  return kind === 'video' ? 'Video-Ordner' : 'Musik-Ordner'
}

function hasHandle(kind) {
  return Boolean(store.handleFor(kind))
}

function handleName(kind) {
  return store.handleFor(kind)?.name ?? ''
}

function isConnected(kind) {
  return kind === 'video' ? store.videoConnected : store.musicConnected
}

function permissionFor(kind) {
  return store.permissionFor(kind)
}

function statusLabel(kind) {
  if (store.connecting[kind]) {
    return 'Verbinde …'
  }

  const handle = store.handleFor(kind)

  if (!handle) {
    return 'Nicht eingerichtet'
  }

  if (isConnected(kind)) {
    return 'Verbunden'
  }

  const permission = store.permissionFor(kind)

  if (permission === 'prompt') {
    return 'Berechtigung erneuern'
  }

  if (permission === 'denied') {
    return 'Zugriff verweigert'
  }

  return 'Nicht verbunden'
}

function statusColor(kind) {
  if (store.connecting[kind]) {
    return 'grey'
  }

  if (isConnected(kind)) {
    return 'positive'
  }

  if (!hasHandle(kind)) {
    return 'grey'
  }

  if (store.permissionFor(kind) === 'denied') {
    return 'negative'
  }

  return 'orange'
}

async function connect(kind) {
  await store.connect(kind)
}

// Öffnet den Ordner-Picker (Wechsel oder nötig nach verweigertem Zugriff).
async function pick(kind) {
  await store.connect(kind, {forcePick: true})
}

async function disconnect(kind) {
  await store.disconnect(kind)
}
</script>

<style scoped>
.offline-files-dialog {
  min-width: 320px;
  max-width: 520px;
  width: 100%;
  border-radius: 16px;
}

.offline-files-dialog--sheet {
  border-radius: 16px 16px 0 0;
}

.offline-files-status {
  height: 18px;
  min-height: 18px;
  padding: 0 6px;
  font-size: 0.66rem;
  letter-spacing: 0.02em;
}

.offline-files-handle {
  margin-top: 2px;
  font-size: 0.78rem;
  font-weight: 500;
}
</style>
