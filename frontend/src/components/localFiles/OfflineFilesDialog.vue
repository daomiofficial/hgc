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
              v-model="sectionOpen[kind]"
              class="offline-files-section"
              dense
            >
              <template #header>
                <div class="row items-center no-wrap full-width q-gutter-sm">
                  <q-icon
                    :name="kind === 'video'
                      ? 'mdi-video-outline'
                      : kind === 'music'
                        ? 'mdi-music-note'
                        : 'mdi-backup-restore'"
                    size="22px"
                  />

                  <div class="col column offline-files-section__labels">
                    <span class="offline-files-section__title">
                      {{ kindLabel(kind) }}
                    </span>

                    <span
                      v-if="handleName(kind)"
                      class="offline-files-section__folder ellipsis"
                    >
                      {{ handleName(kind) }}
                    </span>
                  </div>

                  <q-icon
                    :name="statusIcon(kind)"
                    :color="statusColor(kind)"
                    size="15px"
                    class="offline-files-status-icon"
                    :aria-label="statusTooltip(kind)"
                  >
                    <q-tooltip>{{ statusTooltip(kind) }}</q-tooltip>
                  </q-icon>
                </div>
              </template>

              <q-separator inset />

              <q-card-section class="q-pa-md offline-files-section__body">
                <div
                  v-if="permissionFor(kind) === 'denied'"
                  class="text-caption text-negative"
                >
                  {{ $t('offlineFiles.deniedHint') }}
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
                    :loading="refreshing[kind] || (kind === 'music' && musicLibrary.isSyncing)"
                    :disable="!isConnected(kind) || refreshing[kind] || (kind === 'music' && musicLibrary.isSyncing)"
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

        </template>
      </q-card-section>

      <q-separator/>

      <q-card-actions align="right" class="offline-files-footer">
        <span class="text-caption text-grey-7 offline-files-privacy">
          {{ $t('offlineFiles.privacy') }}
        </span>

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
import {nextTick, reactive, ref, watch} from 'vue'
import {Notify, useQuasar} from 'quasar'
import {useI18n} from 'vue-i18n'

import {useLocalFileAccessStore} from '@/stores/localFiles/localFileAccessStore'
import {useStoreMusicLibrary} from '@/stores/music/storeMusicLibrary'
import {useStoreVideoLibrary} from '@/stores/workout/storeVideoLibrary'
import {
  notifySyncIssue,
  syncIssueMessage
} from '@/composables/useMusicFolderActions'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  // Sektion, die beim Öffnen automatisch aufgeklappt wird ('' = keine).
  openKind: {
    type: String,
    default: ''
  }
})

defineEmits(['update:modelValue'])

const $q = useQuasar()
const {t} = useI18n()
const store = useLocalFileAccessStore()
const musicLibrary = useStoreMusicLibrary()
const videoLibrary = useStoreVideoLibrary()

// Ordner neu einlesen – pro Ordner ein eigener Ladezustand.
const refreshing = ref({video: false, music: false, backup: false})
const sectionOpen = reactive({video: false, music: false, backup: false})

/*
 * Die passende Sektion wird kurz nach dem Öffnen (nächster DOM-Tick +
 * 80 ms) aufgeklappt, damit Dialog und Aufklapp-Animation sichtbar sind,
 * ohne spürbar zu warten.
 */
const OPEN_KIND_DELAY_MS = 80
let openKindTimer = null

function clearOpenKindTimer() {
  if (openKindTimer !== null) {
    clearTimeout(openKindTimer)
    openKindTimer = null
  }
}

function scheduleOpenKind() {
  clearOpenKindTimer()

  const kind = props.openKind

  if (
    !props.modelValue ||
    !kind ||
    !Object.prototype.hasOwnProperty.call(sectionOpen, kind)
  ) {
    return
  }

  nextTick(() => {
    if (!props.modelValue || props.openKind !== kind) {
      return
    }

    clearOpenKindTimer()
    openKindTimer = setTimeout(() => {
      openKindTimer = null

      if (props.modelValue && props.openKind === kind) {
        sectionOpen[kind] = true
      }
    }, OPEN_KIND_DELAY_MS)
  })
}

watch(
  () => props.modelValue,
  async open => {
    clearOpenKindTimer()

    if (!open) {
      return
    }

    sectionOpen.video = false
    sectionOpen.music = false
    sectionOpen.backup = false

    scheduleOpenKind()

    await store.init()

    if (!props.modelValue) {
      return
    }

    await Promise.all([
      store.refreshPermission('video'),
      store.refreshPermission('music'),
      store.refreshPermission('backup')
    ])
  },
  {immediate: true}
)

watch(
  () => props.openKind,
  () => {
    if (props.modelValue) {
      scheduleOpenKind()
    } else {
      clearOpenKindTimer()
    }
  }
)

// Musik-Sync-Fehler auch außerhalb der Musikbibliothek einmal melden.
watch(
  () => musicLibrary.syncIssue,
  issue => {
    if (issue) {
      notifySyncIssue(musicLibrary, t)
    }
  }
)

const kinds = ['video', 'music', 'backup']

function kindLabel(kind) {
  return t(`offlineFiles.kinds.${kind}`)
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
  return kind === 'video'
    ? store.videoConnected
    : kind === 'music'
      ? store.musicConnected
      : store.backupConnected
}

// Ein vorhandener Griff, der nicht mehr nutzbar ist → nur Neuwählen hilft.
function needsPick(kind) {
  return store.staleFor(kind) || store.permissionFor(kind) === 'denied'
}

function permissionFor(kind) {
  return store.permissionFor(kind)
}

function statusTooltip(kind) {
  return t(`offlineFiles.shortStatus.${store.statusFor(kind)}`)
}

function statusIcon(kind) {
  switch (store.statusFor(kind)) {
    case 'connecting':
      return 'mdi-progress-clock'
    case 'connected':
      return 'mdi-check-circle-outline'
    case 'renewPermission':
      return 'mdi-shield-refresh-outline'
    case 'denied':
      return 'mdi-lock-outline'
    case 'noAnswer':
      return 'mdi-timer-off-outline'
    case 'disconnected':
      return 'mdi-link-variant-off'
    default:
      return 'mdi-folder-outline'
  }
}

function statusColor(kind) {
  if (store.connecting[kind]) {
    return 'grey-6'
  }

  if (isConnected(kind)) {
    return 'positive'
  }

  if (!hasHandle(kind)) {
    return 'grey-5'
  }

  if (
    store.staleFor(kind) ||
    store.permissionFor(kind) === 'timeout' ||
    store.permissionFor(kind) === 'denied'
  ) {
    return 'negative'
  }

  return 'orange-6'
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
  if (
    refreshing.value[kind] ||
    (kind === 'music' && musicLibrary.isSyncing)
  ) {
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
        message: kind === 'music'
          ? t('offlineFiles.refreshFailedWithReason', {
            kind: kindLabel(kind),
            reason: syncIssueMessage(t, {code: 'permission'})
          })
          : t('offlineFiles.refreshFailed', {kind: kindLabel(kind)})
      })

      return
    }

    if (kind === 'backup') {
      Notify.create({
        type: 'positive',
        message: t('offlineFiles.refreshDone', {kind: kindLabel(kind)})
      })
      return
    }

    const ok = kind === 'video'
      ? await videoLibrary.autoMatchLocalFiles(handle)
      : await musicLibrary.syncWithFolder(handle)

    if (!ok && kind === 'music') {
      notifySyncIssue(musicLibrary, t)
      return
    }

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

.offline-files-status-icon {
  flex: 0 0 auto;
  opacity: 0.9;
}

.offline-files-section__title {
  font-weight: 500;
  line-height: 1.2;
}

.offline-files-section__labels {
  min-width: 0;
}

.offline-files-section__folder {
  margin-top: 1px;
  color: #9e9e9e;
  font-size: 0.72rem;
  line-height: 1.15;
}

.offline-files-section__actions {
  flex-wrap: wrap;
}

.offline-files-footer {
  align-items: center;
  gap: 8px;
}

.offline-files-privacy {
  flex: 1 1 auto;
  min-width: 0;
  padding: 0;
  font-size: 0.72rem;
  text-align: left;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}


</style>
