<template>
  <q-dialog
    v-model="isLibraryOpen"
    :maximized="$q.screen.lt.sm"
    transition-show="slide-up"
    transition-hide="slide-down"
  >
    <q-card
      class="music-library"
      :style="$q.screen.lt.sm ? '' : 'width: 760px; max-width: 94vw; height: 75vh'"
    >
      <!-- HEADER -->
      <q-card-section class="row items-center q-pb-none">
        <div class="text-h6">Musikbibliothek</div>

        <q-space />

        <q-btn
          dense
          flat
          round
          icon="mdi-sync"
          :loading="store.isScanning"
          :disable="!store.directoryPermissionGranted || store.isScanning"
          @click="sync"
        >
          <q-tooltip>Mit Ordner synchronisieren</q-tooltip>
        </q-btn>

        <q-btn
          dense
          flat
          round
          icon="mdi-close"
          v-close-popup
        />
      </q-card-section>

      <!-- STATUS -->
      <q-card-section class="q-pt-sm q-pb-sm">
        <div class="text-caption text-grey-6">
          {{ store.directoryName || 'Kein Ordner verbunden' }}
          <span v-if="store.trackCount">
            · {{ store.availableCount }} Titel
          </span>
          <span v-if="store.missingCount">
            · {{ store.missingCount }} fehlen
          </span>
          <span v-if="store.isScanning && store.scanProgress.total">
            · Metadaten {{ store.scanProgress.done }}/{{ store.scanProgress.total }}
          </span>
        </div>

        <q-banner
          v-if="needsReconnect"
          dense
          class="bg-warning text-black q-mt-sm rounded-borders"
        >
          Die Verbindung zum Musikordner ist getrennt.
          <template #action>
            <q-btn
              flat
              dense
              color="black"
              label="Erneut verbinden"
              @click="reconnect"
            />
          </template>
        </q-banner>

        <q-banner
          v-else-if="!store.directoryName"
          dense
          class="bg-grey-8 text-white q-mt-sm rounded-borders"
        >
          <span v-if="supportsFileSystemAccess">
            Noch kein Musikordner verbunden.
          </span>
          <span v-else>
            Dieser Browser unterstützt keinen lokalen Ordnerzugriff.
          </span>
          <template v-if="supportsFileSystemAccess" #action>
            <q-btn
              flat
              dense
              color="white"
              label="Ordner verbinden"
              @click="connect"
            />
          </template>
        </q-banner>
      </q-card-section>

      <!-- TABS -->
      <q-tabs
        v-model="activeTab"
        dense
        no-caps
        align="left"
        class="text-primary"
      >
        <q-tab name="tracks" icon="mdi-music-note" label="Titel" />
        <q-tab name="playlists" icon="mdi-playlist-music" label="Playlists" />
      </q-tabs>

      <q-separator />

      <!-- TRACKS -->
      <div
        v-if="activeTab === 'tracks'"
        class="music-library__body music-library__tracks"
      >
        <!-- Ordnerbaum (Desktop) -->
        <aside v-if="$q.screen.gt.sm" class="music-library__folders">
          <q-tree
            v-model:selected="folderSelection"
            v-model:expanded="expandedFolders"
            :nodes="folderTree"
            node-key="id"
            label-key="label"
            children-key="children"
            dense
            no-connectors
            no-selection-unset
            class="music-library__tree"
          />
        </aside>

        <section class="music-library__list">
          <!-- Ordnerauswahl (Mobil) -->
          <q-select
            v-if="$q.screen.lt.md"
            v-model="folderSelection"
            :options="folderOptions"
            emit-value
            map-options
            dense
            outlined
            options-dense
            class="q-mb-sm"
          >
            <template #prepend>
              <q-icon name="mdi-folder-outline" />
            </template>
          </q-select>

          <!-- Filter -->
          <div class="row q-col-gutter-sm q-mb-sm">
            <q-input
              v-model="search"
              class="col-12 col-sm"
              dense
              outlined
              clearable
              debounce="150"
              placeholder="Titel, Pfad, Artist, Album …"
            >
              <template #prepend>
                <q-icon name="mdi-magnify" />
              </template>
            </q-input>

            <q-select
              v-model="genreFilter"
              :options="store.allGenres"
              class="col-6 col-sm-3"
              dense
              outlined
              clearable
              options-dense
              placeholder="Genre"
            />

            <q-select
              v-model="tagFilter"
              :options="store.allTags"
              class="col-6 col-sm-3"
              dense
              outlined
              clearable
              options-dense
              placeholder="Tag"
            />
          </div>

          <!-- Track-Liste -->
          <div class="music-library__track-scroll">
            <q-list v-if="filteredTracks.length" separator>
              <q-item
                v-for="track in filteredTracks"
                :key="track.id"
                clickable
                :active="isCurrent(track)"
                active-class="music-library__item--active"
                @click="playTrack(track)"
              >
                <q-item-section avatar>
                  <q-icon
                    :name="isCurrent(track) && isPlaying ? 'mdi-volume-high' : 'mdi-music-note'"
                  />
                </q-item-section>

                <q-item-section>
                  <q-item-label :class="{ 'text-grey-5': track.missing }">
                    {{ track.title }}
                  </q-item-label>

                  <q-item-label caption lines="1">
                    {{ trackCaption(track) }}
                  </q-item-label>

                  <div
                    v-if="track.tags.length"
                    class="row q-gutter-xs q-mt-xs"
                  >
                    <q-badge
                      v-for="tag in track.tags.slice(0, 3)"
                      :key="tag"
                      outline
                      color="primary"
                      :label="tag"
                    />
                    <q-badge
                      v-if="track.tags.length > 3"
                      outline
                      color="grey-6"
                      :label="`+${track.tags.length - 3}`"
                    />
                  </div>
                </q-item-section>

                <q-item-section v-if="track.missing" side>
                  <q-badge color="orange" label="fehlt" />
                </q-item-section>

                <q-item-section side>
                  <q-btn
                    dense
                    flat
                    round
                    icon="mdi-dots-vertical"
                    @click.stop
                  >
                    <q-menu>
                      <q-list
                        dense
                        style="min-width: 220px; max-height: 320px; overflow-y: auto"
                      >
                        <q-item
                          clickable
                          v-close-popup
                          @click="editTags(track)"
                        >
                          <q-item-section avatar>
                            <q-icon name="mdi-tag-outline" />
                          </q-item-section>
                          <q-item-section>Tags bearbeiten</q-item-section>
                        </q-item>

                        <q-separator />

                        <q-item-label header>Zu Playlist</q-item-label>

                        <q-item
                          v-for="playlist in store.manualPlaylists"
                          :key="playlist.id"
                          clickable
                          v-close-popup
                          @click="addTrackToPlaylist(track, playlist)"
                        >
                          <q-item-section>
                            {{ playlist.name }}
                          </q-item-section>
                        </q-item>

                        <q-item
                          clickable
                          v-close-popup
                          @click="addTrackToNewPlaylist(track)"
                        >
                          <q-item-section avatar>
                            <q-icon name="mdi-plus" />
                          </q-item-section>
                          <q-item-section>Neue Playlist …</q-item-section>
                        </q-item>
                      </q-list>
                    </q-menu>
                  </q-btn>
                </q-item-section>
              </q-item>
            </q-list>

            <div v-else class="music-library__empty text-grey-6">
              <q-spinner v-if="store.isScanning" size="24px" />
              <span v-else>
                {{ hasActiveFilter ? 'Keine Treffer.' : 'Keine Titel gefunden.' }}
              </span>
            </div>
          </div>
        </section>
      </div>

      <!-- PLAYLISTS -->
      <div
        v-else
        class="music-library__body music-library__playlists"
      >
        <!-- Übersicht -->
        <template v-if="!selectedPlaylist">
          <div class="row items-center q-gutter-sm q-mb-sm">
            <q-btn
              color="primary"
              icon="mdi-plus"
              label="Neue Playlist"
              @click="createManualPlaylist"
            />

            <q-btn
              outline
              color="primary"
              icon="mdi-folder-plus"
              label="Aus Ordner"
              :disable="!store.directoryName"
              @click="openFolderPlaylistDialog"
            />
          </div>

          <q-list v-if="playlistSummaries.length" separator>
            <q-item
              v-for="playlist in playlistSummaries"
              :key="playlist.id"
              clickable
              @click="openPlaylist(playlist.id)"
            >
              <q-item-section avatar>
                <q-icon
                  :name="playlist.type === 'folder'
                    ? 'mdi-folder-music-outline'
                    : 'mdi-playlist-music'"
                />
              </q-item-section>

              <q-item-section>
                <q-item-label>{{ playlist.name }}</q-item-label>
                <q-item-label caption>
                  {{ playlistTypeLabel(playlist) }} · {{ playlist.count }} Titel
                </q-item-label>
              </q-item-section>

              <q-item-section side>
                <q-btn
                  dense
                  flat
                  round
                  icon="mdi-dots-vertical"
                  @click.stop
                >
                  <q-menu>
                    <q-list dense style="min-width: 180px">
                      <q-item
                        clickable
                        v-close-popup
                        @click="renamePlaylist(playlist)"
                      >
                        <q-item-section avatar>
                          <q-icon name="mdi-pencil-outline" />
                        </q-item-section>
                        <q-item-section>Umbenennen</q-item-section>
                      </q-item>

                      <q-item
                        clickable
                        v-close-popup
                        @click="deletePlaylist(playlist)"
                      >
                        <q-item-section avatar>
                          <q-icon name="mdi-delete-outline" />
                        </q-item-section>
                        <q-item-section>Löschen</q-item-section>
                      </q-item>
                    </q-list>
                  </q-menu>
                </q-btn>
              </q-item-section>
            </q-item>
          </q-list>

          <div v-else class="music-library__empty text-grey-6">
            Noch keine Playlists. Lege eine manuelle Liste an oder erstelle eine aus einem Ordner.
          </div>
        </template>

        <!-- Detail -->
        <template v-else>
          <div class="row items-center q-gutter-sm q-mb-sm">
            <q-btn
              dense
              flat
              round
              icon="mdi-arrow-left"
              @click="selectedPlaylistId = null"
            >
              <q-tooltip>Zurück zu den Playlists</q-tooltip>
            </q-btn>

            <div class="col" style="min-width: 0">
              <div class="text-subtitle1 ellipsis">
                {{ selectedPlaylist.name }}
              </div>
              <div class="text-caption text-grey-6">
                {{ playlistTypeLabel(selectedPlaylist) }}
                · {{ selectedPlaylistTracks.length }} Titel
              </div>
            </div>

            <q-btn
              color="primary"
              icon="mdi-play"
              label="Play"
              :disable="!playableSelectedPlaylistTracks.length"
              @click="playSelectedPlaylist"
            />

            <q-btn
              dense
              flat
              round
              icon="mdi-dots-vertical"
            >
              <q-menu>
                <q-list dense style="min-width: 180px">
                  <q-item
                    clickable
                    v-close-popup
                    @click="renamePlaylist(selectedPlaylist)"
                  >
                    <q-item-section avatar>
                      <q-icon name="mdi-pencil-outline" />
                    </q-item-section>
                    <q-item-section>Umbenennen</q-item-section>
                  </q-item>

                  <q-item
                    clickable
                    v-close-popup
                    @click="deletePlaylist(selectedPlaylist)"
                  >
                    <q-item-section avatar>
                      <q-icon name="mdi-delete-outline" />
                    </q-item-section>
                    <q-item-section>Löschen</q-item-section>
                  </q-item>
                </q-list>
              </q-menu>
            </q-btn>
          </div>

          <q-banner
            v-if="selectedPlaylist.type === 'folder'"
            dense
            class="bg-grey-8 text-white q-mb-sm rounded-borders"
          >
            Verknüpft mit
            {{ selectedPlaylist.folderPath || 'dem gesamten Ordner' }}
            <span v-if="selectedPlaylist.includeSubfolders">
              (inkl. Unterordner)
            </span>.
          </q-banner>

          <q-list v-if="selectedPlaylistTracks.length" separator>
            <q-item
              v-for="track in selectedPlaylistTracks"
              :key="track.id"
            >
              <q-item-section avatar>
                <q-icon
                  :name="track.missing
                    ? 'mdi-alert-circle-outline'
                    : 'mdi-music-note'"
                />
              </q-item-section>

              <q-item-section @click="playPlaylistTrack(track)">
                <q-item-label :class="{ 'text-grey-5': track.missing }">
                  {{ track.title }}
                </q-item-label>
                <q-item-label caption lines="1">
                  {{ trackCaption(track) }}
                </q-item-label>
              </q-item-section>

              <q-item-section v-if="track.missing" side>
                <q-badge color="orange" label="fehlt" />
              </q-item-section>

              <q-item-section
                v-if="selectedPlaylist.type === 'manual'"
                side
                class="row no-wrap"
              >
                <q-btn
                  dense
                  flat
                  round
                  icon="mdi-chevron-up"
                  :disable="playlistTrackIndex(track) <= 0"
                  @click.stop="moveSelectedPlaylistTrack(track, -1)"
                />
                <q-btn
                  dense
                  flat
                  round
                  icon="mdi-chevron-down"
                  :disable="playlistTrackIndex(track) >= selectedPlaylist.trackIds.length - 1"
                  @click.stop="moveSelectedPlaylistTrack(track, 1)"
                />
                <q-btn
                  dense
                  flat
                  round
                  icon="mdi-close"
                  @click.stop="removeSelectedPlaylistTrack(track)"
                />
              </q-item-section>
            </q-item>
          </q-list>

          <div v-else class="music-library__empty text-grey-6">
            Diese Playlist ist leer.
          </div>
        </template>
      </div>

      <!-- FOOTER -->
      <q-separator />

      <q-card-actions class="row items-center q-px-md">
        <q-btn
          v-if="store.missingCount"
          flat
          dense
          color="orange"
          :label="`Fehlende entfernen (${store.missingCount})`"
          @click="removeMissing"
        />

        <q-space />

        <q-btn
          flat
          dense
          label="Schließen"
          v-close-popup
        />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- Playlist aus Ordner -->
  <q-dialog v-model="folderPlaylistDialogVisible">
    <q-card style="width: 380px; max-width: 94vw">
      <q-card-section class="text-h6">
        Playlist aus Ordner
      </q-card-section>

      <q-card-section class="q-gutter-sm">
        <q-input
          v-model="folderPlaylistForm.name"
          label="Name"
          outlined
          dense
          autofocus
        />

        <q-select
          v-model="folderPlaylistForm.folderPath"
          :options="folderPlaylistFolderOptions"
          label="Ordner"
          outlined
          dense
          emit-value
          map-options
          options-dense
        />

        <q-checkbox
          v-model="folderPlaylistForm.includeSubfolders"
          label="Unterordner einschließen"
        />

        <q-option-group
          v-model="folderPlaylistForm.mode"
          :options="folderPlaylistModes"
          color="primary"
        />
      </q-card-section>

      <q-card-actions align="right">
        <q-btn flat label="Abbrechen" v-close-popup />
        <q-btn
          color="primary"
          label="Erstellen"
          :disable="!folderPlaylistForm.name.trim()"
          @click="createFolderPlaylist"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {computed, reactive, ref, watch} from 'vue'
import {Notify, useQuasar} from 'quasar'
import {useMusicPlayer} from '@/composables/useMusicPlayer'
import {useMusicFolderActions} from '@/composables/useMusicFolderActions'

const ALL_FOLDERS = '__all__'
const ROOT_FOLDER = '__root__'

const $q = useQuasar()

const {
  isLibraryOpen,
  isPlaying,
  currentTrack,
  playQueue
} = useMusicPlayer()

const {
  store,
  connect,
  reconnect,
  sync,
  removeMissing
} = useMusicFolderActions()

const supportsFileSystemAccess = 'showDirectoryPicker' in window

// region STATE

const activeTab = ref('tracks')
const search = ref('')
const genreFilter = ref(null)
const tagFilter = ref(null)
const folderSelection = ref(ALL_FOLDERS)
const expandedFolders = ref([ALL_FOLDERS])
const selectedPlaylistId = ref(null)
const folderPlaylistDialogVisible = ref(false)

const folderPlaylistForm = reactive({
  name: '',
  folderPath: ROOT_FOLDER,
  includeSubfolders: true,
  mode: 'linked'
})

const folderPlaylistModes = [
  {label: 'Verknüpft (aktualisiert sich)', value: 'linked'},
  {label: 'Kopie (feste Liste)', value: 'copy'}
]

// endregion STATE


// region COMPUTED

const needsReconnect = computed(
  () => Boolean(store.directoryName) && !store.directoryPermissionGranted
)

const selectedFolderPath = computed(() => {
  const value = folderSelection.value
  return !value || value === ALL_FOLDERS ? '' : value
})

const folderTree = computed(() => {
  const root = {
    id: ALL_FOLDERS,
    label: '',
    children: [],
    count: 0
  }
  const nodes = new Map([[ALL_FOLDERS, root]])

  for (const track of store.tracks) {
    root.count++

    const parts = track.folderPath.split('/').filter(Boolean)
    let parent = root
    let currentPath = ''

    for (const part of parts) {
      currentPath = currentPath ? `${currentPath}/${part}` : part

      let node = nodes.get(currentPath)

      if (!node) {
        node = {
          id: currentPath,
          label: part,
          children: [],
          count: 0
        }
        nodes.set(currentPath, node)
        parent.children.push(node)
      }

      node.count++
      parent = node
    }
  }

  const finalize = node => {
    node.children.sort((a, b) =>
      a.label.localeCompare(b.label, 'de', {
        numeric: true,
        sensitivity: 'base'
      })
    )

    node.children.forEach(finalize)

    node.label = node.id === ALL_FOLDERS
      ? `Alle Titel (${node.count})`
      : `${node.label} (${node.count})`
  }

  finalize(root)

  return [root]
})

const folderOptions = computed(() => [
  {
    label: `Alle Titel (${store.tracks.length})`,
    value: ALL_FOLDERS
  },
  ...store.folderPaths.map(path => ({
    label: path,
    value: path
  }))
])

const folderQueueLabel = computed(() => {
  const path = selectedFolderPath.value

  if (!path) {
    return 'Alle Titel'
  }

  return path.split('/').pop()
})

const hasActiveFilter = computed(
  () => Boolean(
    search.value.trim() ||
    genreFilter.value ||
    tagFilter.value ||
    selectedFolderPath.value
  )
)

const filteredTracks = computed(() => {
  const query = search.value.trim().toLowerCase()
  const folder = selectedFolderPath.value
  const genre = genreFilter.value
  const tag = tagFilter.value

  return store.tracks.filter(track => {
    if (
      folder &&
      track.folderPath !== folder &&
      !track.folderPath.startsWith(`${folder}/`)
    ) {
      return false
    }

    if (genre) {
      const trackGenres = track.genre
      .split(',')
      .map(value => value.trim())

      if (!trackGenres.includes(genre)) {
        return false
      }
    }

    if (tag && !track.tags.includes(tag)) {
      return false
    }

    if (query) {
      const haystack = [
        track.title,
        track.path,
        track.artist,
        track.album,
        track.genre,
        ...track.tags
      ].join(' ').toLowerCase()

      if (!haystack.includes(query)) {
        return false
      }
    }

    return true
  })
})

const playlistSummaries = computed(
  () => store.playlists.map(playlist => ({
    ...playlist,
    count: store.getPlaylistTracks(playlist).length
  }))
)

const selectedPlaylist = computed(
  () => store.playlists.find(
    playlist => playlist.id === selectedPlaylistId.value
  ) || null
)

const selectedPlaylistTracks = computed(
  () => store.getPlaylistTracks(selectedPlaylist.value)
)

const playableSelectedPlaylistTracks = computed(
  () => selectedPlaylistTracks.value.filter(track => !track.missing)
)

const folderPlaylistFolderOptions = computed(() => [
  {
    label: 'Gesamter Ordner',
    value: ROOT_FOLDER
  },
  ...store.folderPaths.map(path => ({
    label: path,
    value: path
  }))
])

// endregion COMPUTED


// region LIFECYCLE

/*
 * Beim Öffnen: Berechtigung prüfen und die Liste höchstens alle
 * 5 Minuten neu scannen. Dazwischen bleibt der zuletzt gespeicherte
 * Stand (fehlende Dateien werden erst beim nächsten Scan erkannt).
 */
watch(isLibraryOpen, open => {
  if (!open) {
    return
  }

  activeTab.value = 'tracks'
  selectedPlaylistId.value = null
  folderPlaylistDialogVisible.value = false
  folderSelection.value = ALL_FOLDERS
  refreshOnOpen()
})

async function refreshOnOpen() {
  await store.loadStore()

  if (!store.directoryName) {
    return
  }

  const granted = await store.restoreFolder()

  if (!granted) {
    return
  }

  const stale = !store.lastSyncAt ||
    Date.now() - store.lastSyncAt > 5 * 60 * 1000

  if (stale) {
    await store.syncWithFolder()
  }
}

// endregion LIFECYCLE


// region FUNCTIONS

function isCurrent(track) {
  return currentTrack.value?.id === track.id
}

function trackCaption(track) {
  const meta = [track.artist, track.album]
  .filter(Boolean)
  .join(' · ')

  return meta || track.path
}

function playTrack(track) {
  if (track.missing) {
    return
  }

  const playable = filteredTracks.value.filter(item => !item.missing)
  const index = playable.findIndex(item => item.id === track.id)

  if (index === -1) {
    return
  }

  playQueue(playable, index, folderQueueLabel.value)
}

function openPlaylist(id) {
  selectedPlaylistId.value = id
}

function playlistTypeLabel(playlist) {
  if (playlist.type === 'folder') {
    return 'Ordner · verknüpft'
  }

  if (playlist.origin === 'folder') {
    return 'Ordner · Kopie'
  }

  return 'Manuell'
}

function promptText(title, model = '') {
  return new Promise(resolve => {
    $q.dialog({
      title,
      prompt: {
        model,
        type: 'text'
      },
      cancel: true,
      persistent: true,
      ok: {
        label: 'OK',
        color: 'primary',
        flat: true
      }
    })
    .onOk(value => resolve(String(value || '').trim()))
    .onCancel(() => resolve(null))
    .onDismiss(() => resolve(null))
  })
}

async function editTags(track) {
  const value = await promptText(
    'Tags bearbeiten',
    track.tags.join(', ')
  )

  if (value === null) {
    return
  }

  store.setTrackTags(track.id, value.split(','))
}

function addTrackToPlaylist(track, playlist) {
  store.addTracksToPlaylist(playlist.id, [track.id])

  Notify.create({
    type: 'positive',
    message: `Zu „${playlist.name}“ hinzugefügt.`
  })
}

async function addTrackToNewPlaylist(track) {
  const name = await promptText('Neue Playlist')

  if (!name) {
    return
  }

  const playlist = store.createPlaylist({
    name,
    type: 'manual',
    trackIds: [track.id]
  })

  activeTab.value = 'playlists'
  selectedPlaylistId.value = playlist.id
}

async function createManualPlaylist() {
  const name = await promptText('Neue Playlist')

  if (!name) {
    return
  }

  const playlist = store.createPlaylist({
    name,
    type: 'manual'
  })

  selectedPlaylistId.value = playlist.id
}

async function renamePlaylist(playlist) {
  const name = await promptText('Playlist umbenennen', playlist.name)

  if (!name) {
    return
  }

  store.updatePlaylist(playlist.id, {name})
}

function deletePlaylist(playlist) {
  $q.dialog({
    title: 'Playlist löschen',
    message: `„${playlist.name}“ wirklich löschen?`,
    cancel: true,
    persistent: true,
    ok: {
      label: 'Löschen',
      color: 'negative',
      flat: true
    }
  }).onOk(() => {
    store.deletePlaylist(playlist.id)

    if (selectedPlaylistId.value === playlist.id) {
      selectedPlaylistId.value = null
    }
  })
}

function openFolderPlaylistDialog() {
  folderPlaylistForm.name = ''
  folderPlaylistForm.folderPath = ROOT_FOLDER
  folderPlaylistForm.includeSubfolders = true
  folderPlaylistForm.mode = 'linked'
  folderPlaylistDialogVisible.value = true
}

function createFolderPlaylist() {
  const name = folderPlaylistForm.name.trim()
  const folderPath = folderPlaylistForm.folderPath === ROOT_FOLDER
    ? ''
    : folderPlaylistForm.folderPath

  if (!name) {
    return
  }

  if (
    folderPlaylistForm.mode === 'copy' &&
    !store.getFolderTracks(
      folderPath,
      folderPlaylistForm.includeSubfolders
    ).length
  ) {
    Notify.create({
      type: 'warning',
      message: 'In diesem Ordner wurden keine Titel gefunden.'
    })

    return
  }

  const playlist = store.createFolderPlaylist({
    name,
    folderPath,
    includeSubfolders: folderPlaylistForm.includeSubfolders,
    copy: folderPlaylistForm.mode === 'copy'
  })

  folderPlaylistDialogVisible.value = false
  activeTab.value = 'playlists'
  selectedPlaylistId.value = playlist.id
}

function playSelectedPlaylist() {
  if (!selectedPlaylist.value) {
    return
  }

  const playable = playableSelectedPlaylistTracks.value

  if (!playable.length) {
    return
  }

  playQueue(playable, 0, selectedPlaylist.value.name)
}

function playPlaylistTrack(track) {
  if (!selectedPlaylist.value || track.missing) {
    return
  }

  const playable = playableSelectedPlaylistTracks.value
  const index = playable.findIndex(item => item.id === track.id)

  if (index === -1) {
    return
  }

  playQueue(playable, index, selectedPlaylist.value.name)
}

function playlistTrackIndex(track) {
  return selectedPlaylist.value?.trackIds.indexOf(track.id) ?? -1
}

function moveSelectedPlaylistTrack(track, direction) {
  const playlist = selectedPlaylist.value

  if (!playlist) {
    return
  }

  const index = playlist.trackIds.indexOf(track.id)

  if (index === -1) {
    return
  }

  store.movePlaylistTrack(playlist.id, index, index + direction)
}

function removeSelectedPlaylistTrack(track) {
  const playlist = selectedPlaylist.value

  if (!playlist) {
    return
  }

  const index = playlist.trackIds.indexOf(track.id)

  if (index === -1) {
    return
  }

  store.removePlaylistTrack(playlist.id, index)
}

// endregion FUNCTIONS
</script>

<style scoped lang="scss">
.music-library {
  display: flex;
  flex-direction: column;
}

.music-library__body {
  flex: 1 1 auto;
  min-height: 0;
}

.music-library__tracks {
  display: flex;
}

.music-library__folders {
  flex: 0 0 210px;
  width: 210px;
  min-height: 0;
  overflow-y: auto;
  padding: 8px;
  border-right: 1px solid rgba(0, 0, 0, 0.12);
}

body.body--dark .music-library__folders {
  border-right-color: rgba(255, 255, 255, 0.12);
}

.music-library__list {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  padding: 8px 12px;
}

.music-library__track-scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
}

.music-library__playlists {
  overflow-y: auto;
  padding: 8px 12px;
}

.music-library__empty {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 32px 16px;
  text-align: center;
}

.music-library__item--active {
  background: rgba(124, 58, 237, 0.12);
}
</style>
