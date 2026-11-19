<template>
  <div class="music-library-content">
      <!-- HEADER (nur im Dialog; die Seite liefert den Titel) -->
      <q-card-section
        v-if="showTitle"
        class="row items-center q-pb-none"
      >
        <div class="text-h6">
          {{ $t('navigation.libraries.music') }}
        </div>

        <MusicDisplaySettingsButton class="q-ml-xs"/>

        <!-- Zur Music-Page (Cover-Ansicht) -->
        <q-btn
          dense
          flat
          round
          icon="mdi-album"
          to="/music"
          class="q-ml-xs toolbar-btn"
          aria-label="Zur Music-Page"
        >
          <q-tooltip>Zur Music-Page</q-tooltip>
        </q-btn>

        <q-btn
          v-if="showExpand"
          dense
          flat
          round
          class="q-ml-sm toolbar-btn"
          icon="mdi-arrow-expand"
          @click="expandToPage"
        >
          <q-tooltip>Musikbibliothek öffnen</q-tooltip>
        </q-btn>

        <q-space />

        <q-btn
          v-if="showClose"
          dense
          flat
          round
          icon="mdi-close"
          @click="requestClose"
        />
      </q-card-section>

      <!-- STATUS -->
      <q-card-section class="q-pt-sm q-pb-sm">
        <div class="row items-center q-gutter-sm">
          <div class="col text-caption text-grey-6">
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

          <q-btn
            dense
            flat
            round
            class="toolbar-btn"
            icon="mdi-sync"
            :loading="store.isScanning"
            :disable="!store.directoryPermissionGranted || store.isScanning"
            @click="sync"
          >
            <q-tooltip>Mit Ordner synchronisieren</q-tooltip>
          </q-btn>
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

      <!-- TABS + Playlist-Aktionen (rechts, auf Tab-Höhe) -->
      <div class="music-library__tabbar">
        <q-tabs
          v-model="activeTab"
          dense
          no-caps
          align="left"
          class="text-primary music-library__tabs"
        >
          <q-tab name="tracks" icon="mdi-music-note" label="Titel" />
          <q-tab name="playlists" icon="mdi-playlist-music" label="Playlists" />
        </q-tabs>

        <div
          v-if="activeTab === 'playlists' && selectedPlaylist"
          class="music-library__tabbar-actions row items-center q-gutter-xs"
        >
          <q-btn
            color="primary"
            round
            size="md"
            icon="mdi-play"
            class="toolbar-btn"
            :disable="!playableSelectedPlaylistTracks.length"
            aria-label="Playlist abspielen"
            @click="playSelectedPlaylist"
          >
            <q-tooltip>Playlist abspielen</q-tooltip>
          </q-btn>

          <q-btn
            color="primary"
            round
            size="md"
            icon="mdi-shuffle"
            class="toolbar-btn"
            :disable="!playableSelectedPlaylistTracks.length"
            aria-label="Playlist zufällig abspielen"
            @click="playSelectedPlaylistShuffled"
          >
            <q-tooltip>Zufällig abspielen</q-tooltip>
          </q-btn>
        </div>
      </div>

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
          >
            <template #default-header="{ node }">
              <span class="music-library__tree-label">{{ node.label }}</span>
              <span class="music-library__tree-count">
                (<span class="music-library__tree-count-value">{{ node.count }}</span>)
              </span>
            </template>
          </q-tree>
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
            <q-list v-if="filteredTracks.length" dense separator>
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
                    {{ trackTitle(track) }}
                  </q-item-label>

                  <q-item-label
                    v-if="trackMetaLine(track)"
                    caption
                    lines="1"
                  >
                    {{ trackMetaLine(track) }}
                  </q-item-label>

                  <q-item-label
                    v-if="trackThirdLine(track)"
                    caption
                    lines="1"
                  >
                    {{ trackThirdLine(track) }}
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
                    class="toolbar-btn"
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
            <q-input
              v-model="playlistSearch"
              dense
              outlined
              clearable
              debounce="100"
              placeholder="Playlist suchen"
              class="col"
              style="min-width: 140px"
            >
              <template #prepend>
                <q-icon name="mdi-magnify" />
              </template>
            </q-input>

            <q-btn
              color="primary"
              icon="mdi-plus"
              label="Neue Playlist"
              class="toolbar-btn"
              @click="createManualPlaylist"
            />

            <q-btn
              outline
              color="primary"
              icon="mdi-folder-plus"
              label="Aus Ordner"
              class="toolbar-btn"
              :disable="!store.directoryName"
              @click="openFolderPlaylistDialog"
            />
          </div>

          <q-separator class="q-mb-sm" />

          <q-list v-if="filteredPlaylistSummaries.length" dense separator>
            <q-item
              v-for="playlist in filteredPlaylistSummaries"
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
                  class="toolbar-btn"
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
            {{ playlistSearch.trim()
              ? 'Keine Playlist gefunden.'
              : 'Noch keine Playlists. Lege eine manuelle Liste an oder erstelle eine aus einem Ordner.' }}
          </div>
        </template>

        <!-- Detail -->
        <template v-else>
          <div class="row items-center q-gutter-sm q-mb-sm">
            <q-btn
              dense
              flat
              round
              class="toolbar-btn"
              icon="mdi-arrow-left"
              @click="selectedPlaylistId = null"
            >
              <q-tooltip>Zurück zu den Playlists</q-tooltip>
            </q-btn>

            <div class="col" style="min-width: 0">
              <div class="row items-center no-wrap q-gutter-xs">
                <div
                  class="text-subtitle1 ellipsis"
                  style="min-width: 0"
                >
                  {{ selectedPlaylist.name }}
                </div>

                <q-btn
                  dense
                  flat
                  round
                  class="toolbar-btn"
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

              <div class="text-caption text-grey-6">
                {{ playlistTypeLabel(selectedPlaylist) }}
                · {{ selectedPlaylistTracks.length }} Titel
              </div>
            </div>

            <q-btn
              v-if="selectedPlaylist.type === 'manual'"
              dense
              flat
              round
              class="toolbar-btn"
              :icon="playlistDragEnabled
                ? 'mdi-sort-variant-lock-open'
                : 'mdi-sort-variant-lock'"
              @click="playlistDragEnabled = !playlistDragEnabled"
            >
              <q-tooltip :delay="300">
                {{ playlistDragEnabled ? 'Playlist sperren' : 'Playlist entsperren' }}
              </q-tooltip>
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

          <VueDraggable
            v-if="playlistDragItems.length"
            v-model="playlistDragItems"
            class="q-list q-list--dense q-list--separator"
            :class="{ 'q-list--dark': $q.dark.isActive }"
            :disabled="!playlistDragEnabled || selectedPlaylist.type !== 'manual'"
            handle=".music-library__drag-handle"
            @end="onPlaylistDragEnd"
          >
            <q-item
              v-for="track in playlistDragItems"
              :key="track.id"
            >
              <q-item-section
                v-if="playlistDragEnabled && selectedPlaylist.type === 'manual'"
                side
                class="music-library__drag-handle"
              >
                <q-icon name="mdi-drag-vertical" size="18px" />
              </q-item-section>

              <q-item-section avatar>
                <q-icon
                  :name="track.missing
                    ? 'mdi-alert-circle-outline'
                    : 'mdi-music-note'"
                />
              </q-item-section>

              <q-item-section @click="playPlaylistTrack(track)">
                <q-item-label :class="{ 'text-grey-5': track.missing }">
                  {{ trackTitle(track) }}
                </q-item-label>
                <q-item-label
                  v-if="trackMetaLine(track)"
                  caption
                  lines="1"
                >
                  {{ trackMetaLine(track) }}
                </q-item-label>
                <q-item-label
                  v-if="trackThirdLine(track)"
                  caption
                  lines="1"
                >
                  {{ trackThirdLine(track) }}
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
                  class="toolbar-btn"
                  icon="mdi-close"
                  @click.stop="removeSelectedPlaylistTrack(track)"
                />
              </q-item-section>
            </q-item>
          </VueDraggable>

          <div v-else class="music-library__empty text-grey-6">
            Diese Playlist ist leer.
          </div>
        </template>
      </div>

      <!-- FOOTER (nur wenn es etwas zu tun gibt) -->
      <template v-if="store.missingCount || showClose">
        <q-separator />

        <q-card-actions class="row items-center q-px-md">
          <q-btn
            v-if="store.missingCount"
            flat
            dense
            color="orange"
            class="toolbar-btn"
            :label="`Fehlende entfernen (${store.missingCount})`"
            @click="confirmRemoveMissing"
          />

          <q-space />

          <q-btn
            v-if="showClose"
            flat
            dense
            label="Schließen"
            @click="requestClose"
          />
        </q-card-actions>
      </template>
  </div>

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
import {useRouter} from 'vue-router'
import {VueDraggable} from 'vue-draggable-plus'
import {useMusicPlayer} from '@/composables/useMusicPlayer'
import {useMusicFolderActions} from '@/composables/useMusicFolderActions'
import {useMusicDisplay} from '@/composables/useMusicDisplay'
import {MUSIC_LIBRARY_PATH} from '@/composables/useMusicNavigation'
import MusicDisplaySettingsButton from '@/components/music/MusicDisplaySettingsButton.vue'

const ALL_FOLDERS = '__all__'
const ROOT_FOLDER = '__root__'

const $q = useQuasar()
const router = useRouter()
const {trackTitle, trackMetaLine, trackThirdLine} = useMusicDisplay()

const props = defineProps({
  // Dialog: an isLibraryOpen gekoppelt; Seite: dauerhaft aktiv.
  active: {
    type: Boolean,
    default: true
  },
  // Auf der Seite liefert WrapperHeader den Titel.
  showTitle: {
    type: Boolean,
    default: true
  },
  showClose: {
    type: Boolean,
    default: false
  },
  // Dialog: Button öffnet die Bibliothek als eigene Seite.
  showExpand: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['close'])

const {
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
const playlistDragEnabled = ref(false)
const playlistDragItems = ref([])
const playlistSearch = ref('')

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
    label: 'Alle Titel',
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

const filteredPlaylistSummaries = computed(() => {
  const query = playlistSearch.value.trim().toLowerCase()

  if (!query) {
    return playlistSummaries.value
  }

  return playlistSummaries.value.filter(
    playlist => playlist.name.toLowerCase().includes(query)
  )
})

const selectedPlaylist = computed(
  () => store.playlists.find(
    playlist => playlist.id === selectedPlaylistId.value
  ) || null
)

const selectedPlaylistTracks = computed(
  () => store.getPlaylistTracks(selectedPlaylist.value)
)

// Draggable braucht ein schreibbares Array; der Store bleibt die Quelle
// und wird am Ende des Drags über movePlaylistTrack aktualisiert.
watch(
  selectedPlaylistTracks,
  tracks => {
    playlistDragItems.value = [...tracks]
  },
  {immediate: true}
)

watch(selectedPlaylistId, () => {
  playlistDragEnabled.value = false
})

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
watch(
  () => props.active,
  open => {
    if (!open) {
      return
    }

    activeTab.value = 'tracks'
    selectedPlaylistId.value = null
    folderPlaylistDialogVisible.value = false
    folderSelection.value = ALL_FOLDERS
    refreshOnOpen()
  },
  {immediate: true}
)

function requestClose() {
  emit('close')
}

function expandToPage() {
  emit('close')
  router.push(MUSIC_LIBRARY_PATH)
}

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

function confirmRemoveMissing() {
  const count = store.missingCount
  const label = count === 1
    ? '1 fehlender Titel'
    : `${count} fehlende Titel`

  $q.dialog({
    title: 'Fehlende Titel entfernen',
    message: `${label} wirklich aus der Bibliothek entfernen?`,
    cancel: true,
    persistent: true,
    ok: {
      label: 'Entfernen',
      color: 'negative',
      flat: true
    }
  }).onOk(() => removeMissing())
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

/**
 * Wie `playSelectedPlaylist`, aber in zufälliger Reihenfolge (Fisher-Yates
 * auf einer Kopie – die Playlist selbst bleibt unangetastet).
 */
function playSelectedPlaylistShuffled() {
  if (!selectedPlaylist.value) {
    return
  }

  const playable = [...playableSelectedPlaylistTracks.value]

  if (!playable.length) {
    return
  }

  for (let i = playable.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const current = playable[i]

    playable[i] = playable[j]
    playable[j] = current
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

function onPlaylistDragEnd(event) {
  const playlist = selectedPlaylist.value
  const oldIndex = event?.oldIndex
  const newIndex = event?.newIndex

  if (
    !playlist ||
    playlist.type !== 'manual' ||
    !playlistDragEnabled.value ||
    oldIndex == null ||
    newIndex == null ||
    oldIndex === newIndex
  ) {
    return
  }

  store.movePlaylistTrack(playlist.id, oldIndex, newIndex)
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
.music-library-content {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-height: 0;
}

.music-library__body {
  flex: 1 1 auto;
  min-height: 0;
}

/* Tabs links, Play/Shuffle rechts auf derselben Zeile */
.music-library__tabbar {
  display: flex;
  align-items: center;
  gap: 8px;
}

.music-library__tabs {
  flex: 1 1 auto;
  min-width: 0;
}

.music-library__tabbar-actions {
  flex: none;
  padding-right: 8px;
}

.music-library__tracks {
  display: flex;
}

.music-library__folders {
  flex: 0 0 210px;
  width: 210px;
  min-height: 0;
  overflow: auto;
  padding: 8px;
  border-right: 1px solid rgba(0, 0, 0, 0.12);
}

/* Ordnerbaum als ganzer Block horizontal scrollbar, Labels nicht umbrechen. */
.music-library__tree {
  min-width: max-content;
}

.music-library__tree :deep(.q-tree__node-header-content) {
  flex-wrap: nowrap;
  white-space: nowrap;
}

.music-library__tree-label {
  white-space: nowrap;
}

.music-library__tree-count {
  margin-left: 3px;
  white-space: nowrap;
  font-size: 0.72rem;
  line-height: 1;
  color: #9e9e9e;
}

.music-library__tree-count-value {
  color: var(--q-primary);
  font-weight: 500;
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

.music-library__drag-handle {
  cursor: grab;
  color: color-mix(in srgb, currentColor 45%, transparent);
  padding-right: 8px;
}

.music-library__drag-handle:active {
  cursor: grabbing;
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
