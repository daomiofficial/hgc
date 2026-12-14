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

        <div class="text-h6">{{ $t('offlineFiles.title') }}</div>

        <q-space/>

        <q-btn
          flat
          round
          dense
          icon="close"
          :aria-label="$t('offlineFiles.close')"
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
          {{ $t('offlineFiles.unsupported') }}
        </q-banner>

        <template v-else>
          <q-list separator>
            <q-expansion-item
              v-for="kind in kinds"
              :key="kind"
              class="offline-files-section"
              :default-opened="false"
              dense
            >
              <template #header>
                <div class="row items-center no-wrap full-width q-gutter-sm">
                  <q-icon
                    :name="kind === 'video'
                      ? 'mdi-video-outline'
                      : 'mdi-music-note'"
                    size="22px"
                  />

                  <span class="offline-files-section__title">
                    {{ kindLabel(kind) }}
                  </span>

                  <q-chip
                    dense
                    square
                    :color="statusColor(kind)"
                    text-color="white"
                    :label="statusLabel(kind)"
                    class="offline-files-status"
                  />
                </div>
              </template>

              <q-card-section class="q-pa-md offline-files-section__body">
                <div
                  v-if="permissionFor(kind) === 'denied'"
                  class="text-caption text-negative"
                >
                  {{ $t('offlineFiles.deniedHint') }}
                </div>

                <div
                  v-if="handleName(kind)"
                  class="offline-files-handle text-primary ellipsis"
                >
                  {{ handleName(kind) }}
                </div>

                <div
                  v-if="store.staleFor(kind)"
                  class="text-caption text-negative q-mt-xs"
                >
                  {{ $t('offlineFiles.staleHint') }}
                </div>

                <div class="row items-center justify-end q-gutter-xs q-mt-sm offline-files-section__actions">
                  <q-btn
                    v-if="!hasHandle(kind)"
                    unelevated
                    no-caps
                    dense
                    color="primary"
                    icon="mdi-folder-open"
                    :label="$t('offlineFiles.actions.chooseFolder')"
                    :aria-label="ariaAction(kind, 'chooseFolder')"
                    :loading="store.connecting[kind]"
                    @click="pick(kind)"
                  />

                  <q-btn
                    v-else-if="!isConnected(kind)"
                    unelevated
                    no-caps
                    dense
                    color="primary"
                    :icon="needsPick(kind) ? 'mdi-folder-open' : 'mdi-link'"
                    :label="needsPick(kind)
                      ? $t('offlineFiles.actions.chooseAgain')
                      : $t('offlineFiles.actions.connect')"
                    :aria-label="ariaAction(kind, needsPick(kind)
                      ? 'chooseAgain'
                      : 'connect')"
                    :loading="store.connecting[kind]"
                    @click="needsPick(kind) ? pick(kind) : connect(kind)"
                  />

                  <q-btn
                    v-else
                    flat
                    no-caps
                    dense
                    icon="mdi-folder-swap-outline"
                    :label="$t('offlineFiles.actions.changeFolder')"
                    :aria-label="ariaAction(kind, 'changeFolder')"
                    :loading="store.connecting[kind]"
                    @click="pick(kind)"
                  />

                  <!-- Ausweg ohne Umweg über "Trennen" -->
                  <q-btn
                    v-if="hasHandle(kind) && !isConnected(kind) && !needsPick(kind)"
                    flat
                    no-caps
                    dense
                    icon="mdi-folder-swap-outline"
                    :label="$t('offlineFiles.actions.changeFolder')"
                    :aria-label="ariaAction(kind, 'changeFolder')"
                    :loading="store.connecting[kind]"
                    @click="pick(kind)"
                  />

                  <!-- Ordner neu einlesen (Video: Abgleich, Musik: Library-Sync) -->
                  <q-btn
                    v-if="hasHandle(kind)"
                    flat
                    no-caps
                    dense
                    icon="mdi-refresh"
                    :label="$t('offlineFiles.actions.refresh')"
                    :aria-label="ariaAction(kind, 'refresh')"
                    :loading="refreshing[kind]"
                    :disable="!isConnected(kind) || refreshing[kind]"
                    @click="refresh(kind)"
                  />

                  <q-btn
                    v-if="hasHandle(kind)"
                    flat
                    no-caps
                    dense
                    color="negative"
                    icon="mdi-link-off"
                    :label="$t('offlineFiles.actions.disconnect')"
                    :aria-label="ariaAction(kind, 'disconnect')"
                    :disable="store.connecting[kind]"
                    @click="disconnect(kind)"
                  >
                    <q-tooltip>
                      {{ $t('offlineFiles.disconnectHint') }}
                    </q-tooltip>
                  </q-btn>
                </div>
              </q-card-section>
            </q-expansion-item>
          </q-list>

          <div class="offline-files-privacy text-caption text-grey-7">
            {{ $t('offlineFiles.privacy') }}
          </div>
        </template>
      </q-card-section>

      <q-separator/>

      <q-card-actions align="right">
        <q-btn
          flat
          no-caps
          :label="$t('offlineFiles.close')"
          v-close-popup
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {ref, watch} from 'vue'
import {Notify, useQuasar} from 'quasar'
import {useI18n} from 'vue-i18n'

import {useLocalFileAccessStore} from '@/stores/localFiles/localFileAccessStore'
import {useStoreMusicLibrary} from '@/stores/music/storeMusicLibrary'
import {useStoreVideoLibrary} from '@/stores/workout/storeVideoLibrary'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  }
})

defineEmits(['update:modelValue'])

const $q = useQuasar()
const {t} = useI18n()
const store = useLocalFileAccessStore()
const musicLibrary = useStoreMusicLibrary()
const videoLibrary = useStoreVideoLibrary()

// Ordner neu einlesen – pro Ordner ein eigener Ladezustand.
const refreshing = ref({video: false, music: false})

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
  return t(kind === 'video'
    ? 'offlineFiles.kinds.video'
    : 'offlineFiles.kinds.music')
}

// Screenreader: „Video-Ordner verbinden" statt nur „Verbinden".
function ariaAction(kind, action) {
  return t(`offlineFiles.aria.${action}`, {kind: kindLabel(kind)})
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

// Ein vorhandener Griff, der nicht mehr nutzbar ist → nur Neuwählen hilft.
function needsPick(kind) {
  return store.staleFor(kind) || store.permissionFor(kind) === 'denied'
}

function permissionFor(kind) {
  return store.permissionFor(kind)
}

function statusLabel(kind) {
  return t(`offlineFiles.status.${store.statusFor(kind)}`)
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

  if (store.staleFor(kind) || store.permissionFor(kind) === 'timeout') {
    return 'negative'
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

/*
 * Ein Klick, ein Ordner: Video gleicht die Library ab, Musik synchronisiert
 * die Titel. Beide Stores prüfen die Berechtigung selbst; wir prüfen vorab,
 * damit der Nutzer bei fehlender Freigabe sofort eine klare Meldung bekommt
 * statt eines stillen Fehlschlags.
 */
async function refresh(kind) {
  if (refreshing.value[kind]) {
    return
  }

  const handle = store.handleFor(kind)

  if (!handle) {
    return
  }

  refreshing.value = {...refreshing.value, [kind]: true}

  try {
    const granted = await store.refreshPermission(kind)

    if (!granted) {
      Notify.create({
        type: 'warning',
        message: t('offlineFiles.refreshFailed', {kind: kindLabel(kind)})
      })

      return
    }

    const ok = kind === 'video'
      ? await videoLibrary.autoMatchLocalFiles(handle)
      : await musicLibrary.syncWithFolder(handle)

    Notify.create({
      type: ok ? 'positive' : 'warning',
      message: t(ok ? 'offlineFiles.refreshDone' : 'offlineFiles.refreshFailed', {
        kind: kindLabel(kind)
      })
    })
  } catch (error) {
    console.error(`[OfflineFiles] ${kind} konnte nicht aktualisiert werden:`, error)

    Notify.create({
      type: 'negative',
      message: t('offlineFiles.refreshFailed', {kind: kindLabel(kind)})
    })
  } finally {
    refreshing.value = {...refreshing.value, [kind]: false}
  }
}
</script>

<style scoped>
.offline-files-dialog {
  min-width: 320px;
  max-width: 520px;
  width: 100%;
  border-radius: 8px;
}

.offline-files-dialog--sheet {
  border-radius: 8px 8px 0 0;
}

.offline-files-status {
  height: 18px;
  min-height: 18px;
  padding: 0 6px;
  font-size: 0.66rem;
  letter-spacing: 0.02em;
}

.offline-files-section__title {
  font-weight: 500;
}

.offline-files-section__actions {
  flex-wrap: wrap;
}

.offline-files-privacy {
  padding: 8px 16px;
  font-size: 0.72rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.offline-files-handle {
  margin-top: 2px;
  font-size: 0.78rem;
  font-weight: 500;
}
</style>
