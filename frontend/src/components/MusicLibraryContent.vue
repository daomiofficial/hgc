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
        :class="{ 'music-library__tracks--resizing': resizing }"
      >
        <!-- Ordnerbaum (Desktop) -->
        <aside
          v-if="$q.screen.gt.sm"
          class="music-library__folders"
          :style="{ width: `${folderPaneWidth}px`, flexBasis: `${folderPaneWidth}px` }"
        >
          <div
            v-for="tree in folderTrees"
            :key="tree.id"
            class="music-library__tree-section"
          >
            <q-btn
              v-if="tree.id === ONLINE_FOLDERS"
              class="music-library__tree-add toolbar-btn"
              dense
              round
              size="sm"
              icon="mdi-plus"
              aria-label="Online-Video hinzufügen"
              @click.stop="openOnlineDialog"
            >
              <q-tooltip>Online-Video hinzufügen</q-tooltip>
            </q-btn>

            <q-tree
              v-model:selected="folderSelection"
              v-model:expanded="expandedFolders"
              :nodes="tree.nodes"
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

            <div
              v-if="tree.hint"
              class="music-library__tree-hint"
            >
              {{ tree.hint }}
            </div>

            <q-list
              v-if="tree.id === ONLINE_FOLDERS &&
                (onlineTracks.length || onlineGroups.playlists.length)"
              dense
              class="music-library__online-list"
            >
              <q-expansion-item
                v-if="onlineGroups.loose.length"
                dense
                expand-separator
                icon="mdi-inbox-outline"
                label="Einzelvideos"
                :caption="`${onlineGroups.loose.length} Videos`"
                class="music-library__online-folder"
              >
                <q-item
                  v-for="entry in onlineGroups.loose"
                  :key="entry.id"
                  clickable
                  @click="openOnlineEntry(entry)"
                >
                  <q-item-section avatar>
                    <q-img
                      :src="youtubeThumb(entry.youtubeId)"
                      class="music-library__online-thumb"
                      fit="cover"
                    />
                  </q-item-section>

                  <q-item-section>
                    <q-item-label class="ellipsis">
                      {{ entry.title }}
                    </q-item-label>
                    <q-item-label caption>YouTube</q-item-label>
                  </q-item-section>

                  <q-item-section side>
                    <q-btn
                      dense
                      flat
                      round
                      size="xs"
                      icon="mdi-close"
                      class="toolbar-btn"
                      aria-label="Online-Eintrag entfernen"
                      @click.stop="removeOnlineEntry(entry)"
                    />
                  </q-item-section>
                </q-item>
              </q-expansion-item>

              <q-expansion-item
                v-for="group in onlineGroups.playlists"
                :key="group.playlist.id"
                dense
                expand-separator
                class="music-library__online-folder"
              >
                <template #header>
                  <q-item-section avatar>
                    <q-icon name="mdi-folder-music-outline" />
                  </q-item-section>

                  <q-item-section>
                    <q-item-label class="ellipsis">
                      {{ group.playlist.title }}
                    </q-item-label>
                    <q-item-label caption>
                      {{ group.items.length }} Videos
                    </q-item-label>
                  </q-item-section>

                  <q-item-section side>
                    <q-btn
                      dense
                      flat
                      round
                      size="xs"
                      icon="mdi-close"
                      class="toolbar-btn"
                      aria-label="Playlist entfernen"
                      @click.stop="removePlaylistGroup(group.playlist)"
                    />
                  </q-item-section>
                </template>

                <q-item
                  v-for="entry in group.items"
                  :key="entry.id"
                  clickable
                  @click="openOnlineEntry(entry)"
                >
                  <q-item-section avatar>
                    <q-img
                      :src="youtubeThumb(entry.youtubeId)"
                      class="music-library__online-thumb"
                      fit="cover"
                    />
                  </q-item-section>

                  <q-item-section>
                    <q-item-label class="ellipsis">
                      {{ entry.title }}
                    </q-item-label>
                    <q-item-label caption>YouTube</q-item-label>
                  </q-item-section>

                  <q-item-section side>
                    <q-btn
                      dense
                      flat
                      round
                      size="xs"
                      icon="mdi-close"
                      class="toolbar-btn"
                      aria-label="Online-Eintrag entfernen"
                      @click.stop="removeOnlineEntry(entry)"
                    />
                  </q-item-section>
                </q-item>
              </q-expansion-item>
            </q-list>
          </div>
        </aside>

        <!-- Ziehbarer Trenner: Breite des Ordnerbaums (Desktop) -->
        <div
          v-if="$q.screen.gt.sm"
          class="music-library__resizer"
          role="separator"
          aria-orientation="vertical"
          aria-label="Breite des Ordnerbaums ändern"
          :aria-valuemin="FOLDER_WIDTH_MIN"
          :aria-valuemax="FOLDER_WIDTH_MAX"
          :aria-valuenow="folderPaneWidth"
          tabindex="0"
          @pointerdown="startResize"
          @keydown.left.prevent="nudgeResize(-16)"
          @keydown.right.prevent="nudgeResize(16)"
          @dblclick="resetResize"
        >
          <q-separator vertical />
        </div>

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
                  <div class="row items-center no-wrap q-gutter-xs">
                    <span
                      v-if="track.rating && track.rating < 5"
                      class="music-library__rating-badge"
                    >
                      <q-icon name="mdi-star" size="13px" />
                      {{ track.rating }}
                    </span>

                    <q-btn
                      dense
                      flat
                      round
                      size="sm"
                      class="toolbar-btn music-library__favorite"
                      :class="{ 'music-library__favorite--active': track.rating >= 5 }"
                      :icon="track.rating >= 5 ? 'mdi-star' : 'mdi-star-outline'"
                      :color="track.rating >= 5 ? 'primary' : undefined"
                      :aria-label="track.rating >= 5
                        ? 'Aus Lieblingssongs entfernen'
                        : 'Als Lieblingssong markieren'"
                      @click.stop="toggleFavorite(track)"
                    >
                      <q-tooltip>
                        {{ track.rating >= 5
                          ? 'Aus Lieblingssongs entfernen'
                          : 'Als Lieblingssong markieren' }}
                      </q-tooltip>
                    </q-btn>
                  </div>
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
                        <q-item-label header>Bewertung</q-item-label>

                        <q-item class="music-library__rating-row">
                          <q-item-section>
                            <div class="row items-center no-wrap">
                              <q-btn
                                v-for="star in 5"
                                :key="star"
                                dense
                                flat
                                round
                                size="sm"
                                class="toolbar-btn"
                                :icon="star <= (track.rating || 0)
                                  ? 'mdi-star'
                                  : 'mdi-star-outline'"
                                :color="star <= (track.rating || 0)
                                  ? 'primary'
                                  : 'grey-6'"
                                :aria-label="`${star} von 5 Sternen`"
                                @click.stop="setTrackRating(track, star)"
                              />

                              <span
                                v-if="track.fileRating && track.fileRating !== track.rating"
                                class="text-caption text-grey-6 q-ml-sm"
                              >
                                MP3-Tag: {{ track.fileRating }}/5
                              </span>
                            </div>
                          </q-item-section>
                        </q-item>

                        <q-item
                          v-if="canWriteRating(track)"
                          clickable
                          v-close-popup
                          :disable="!track.rating || writingRatingTrackId === track.id"
                          @click="writeRatingToFile(track)"
                        >
                          <q-item-section avatar>
                            <q-icon name="mdi-file-music-outline" />
                          </q-item-section>

                          <q-item-section>
                            Bewertung in Datei schreiben
                            <q-item-label caption>
                              {{ track.rating
                                ? 'Nur das POPM-Rating, die MP3 bleibt sonst unverändert'
                                : 'Erst oben bewerten' }}
                            </q-item-label>
                          </q-item-section>

                          <q-item-section
                            v-if="writingRatingTrackId === track.id"
                            side
                          >
                            <q-spinner size="16px" />
                          </q-item-section>
                        </q-item>

                        <q-separator />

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
                {{ emptyMessage }}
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

  <!-- Online Library: YouTube-Video hinzufügen -->
  <q-dialog v-model="onlineDialogOpen">
    <q-card style="width: 420px; max-width: 94vw">
      <q-card-section class="row items-center q-pb-none">
        <div class="text-h6">Online Library</div>
        <q-space />
        <q-btn
          flat
          round
          dense
          icon="close"
          aria-label="Schließen"
          v-close-popup
        />
      </q-card-section>

      <q-card-section class="q-gutter-md">
        <div>
          <div class="row items-start no-wrap q-gutter-sm">
            <q-input
              v-model="onlineVideoUrl"
              class="col"
              dense
              outlined
              clearable
              label="YouTube-Video-URL"
              placeholder="https://www.youtube.com/watch?v=…"
              @keyup.enter="addOnlineVideo"
            >
              <template #prepend>
                <q-icon name="mdi-youtube" />
              </template>
            </q-input>

            <q-btn
              round
              dense
              unelevated
              color="primary"
              icon="mdi-plus"
              aria-label="Video hinzufügen"
              :disable="!onlineVideoId"
              @click="addOnlineVideo"
            />
          </div>

          <div
            v-if="onlineVideoIsPlaylist"
            class="text-caption text-orange-8 q-mt-xs"
          >
            Das ist eine Playlist – der Import folgt in Phase 2.
          </div>
          <div
            v-else-if="onlineVideoUrl && !onlineVideoId"
            class="text-caption text-negative q-mt-xs"
          >
            Keine gültige YouTube-Video-URL.
          </div>
          <div
            v-else-if="onlineVideoId"
            class="text-caption text-positive q-mt-xs"
          >
            Video erkannt: {{ onlineVideoId }}
          </div>
        </div>

        <q-separator />

        <div>
          <div class="row items-start no-wrap q-gutter-sm">
            <q-input
              v-model="onlinePlaylistUrl"
              class="col"
              dense
              outlined
              clearable
              label="YouTube-Playlist-URL"
              placeholder="https://www.youtube.com/playlist?list=…"
              @keyup.enter="openPlaylistConfirm"
            >
              <template #prepend>
                <q-icon name="mdi-playlist-play" />
              </template>
            </q-input>

            <q-btn
              round
              dense
              unelevated
              color="primary"
              icon="mdi-plus"
              aria-label="Playlist importieren"
              :disable="!onlinePlaylistId"
              @click="openPlaylistConfirm"
            />
          </div>

          <div
            v-if="onlinePlaylistUrl && !onlinePlaylistId"
            class="text-caption text-negative q-mt-xs"
          >
            Keine gültige YouTube-Playlist-URL.
          </div>
          <div
            v-else-if="onlinePlaylistId"
            class="text-caption text-positive q-mt-xs"
          >
            Playlist erkannt: {{ onlinePlaylistId }}
          </div>
          <div v-else class="text-caption text-grey-6 q-mt-xs">
            Import benötigt einen YouTube-Data-API-Key.
          </div>
        </div>
      </q-card-section>

      <q-card-actions align="right">
        <q-btn flat no-caps label="Schließen" v-close-popup />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- Online Library: Playlist-Import bestätigen -->
  <q-dialog v-model="playlistConfirmOpen">
    <q-card style="width: 440px; max-width: 94vw">
      <q-card-section class="text-h6">
        Import playlist
      </q-card-section>

      <q-card-section class="q-gutter-sm">
        <div class="text-body2">
          Playlist <code>{{ onlinePlaylistId }}</code> komplett importieren?
          Alle Videos werden als Ordner unter „Online Library“ angelegt.
        </div>

        <q-input
          v-model="playlistApiKeyInput"
          dense
          outlined
          label="YouTube-Data-API-Key"
          hint="Google Cloud → YouTube Data API v3; wird nur lokal gespeichert."
        />

        <div class="text-caption text-grey-6">
          Ohne Key liefert YouTube die Videoliste nicht an den Browser
          (CORS); der Import kann nicht starten.
        </div>
      </q-card-section>

      <q-card-actions align="right">
        <q-btn flat label="Abbrechen" v-close-popup />
        <q-btn
          color="primary"
          label="Importieren"
          :loading="playlistImporting"
          :disable="!playlistApiKeyInput.trim()"
          @click="importPlaylist"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- Online Library: Video-Player -->
  <q-dialog v-model="onlinePlayerOpen">
    <q-card class="music-library__online-player">
      <q-card-section class="row items-center q-pb-none">
        <div class="text-subtitle1 ellipsis">
          {{ activeOnlineTrack?.title }}
        </div>
        <q-space />
        <q-btn
          flat
          round
          dense
          icon="close"
          aria-label="Schließen"
          v-close-popup
        />
      </q-card-section>

      <q-card-section>
        <div class="music-library__online-frame">
          <!-- YouTube braucht einen iframe; ein natives <video> kann es nicht. -->
          <iframe
            v-if="activeOnlineTrack"
            :src="`https://www.youtube-nocookie.com/embed/${activeOnlineTrack.youtubeId}?autoplay=1&rel=0`"
            title="YouTube"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowfullscreen
          />
        </div>
      </q-card-section>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {computed, onBeforeUnmount, reactive, ref, watch} from 'vue'
import {Notify, useQuasar} from 'quasar'
import {useRouter} from 'vue-router'
import {VueDraggable} from 'vue-draggable-plus'
import {useMusicPlayer} from '@/composables/useMusicPlayer'
import {useMusicFolderActions} from '@/composables/useMusicFolderActions'
import {useMusicDisplay} from '@/composables/useMusicDisplay'
import {MUSIC_LIBRARY_PATH} from '@/composables/useMusicNavigation'
import MusicDisplaySettingsButton from '@/components/music/MusicDisplaySettingsButton.vue'
import {useStoreConfig} from '@/stores/storeConfig'
import {useLocalFileAccessStore} from '@/stores/localFiles/localFileAccessStore'
import {
  inspectTrackRating,
  writePopmRating
} from '@/services/music/musicRatingWriter'
import {
  fetchPlaylistItems,
  fetchPlaylistMeta
} from '@/services/music/youtubePlaylist'
import {
  extractYouTubeId,
  extractYouTubePlaylistId
} from '@/utils/youtube'

const ALL_FOLDERS = '__all__'
const ONLINE_FOLDERS = '__online__'
const LOCAL_FOLDERS = '__local__'
const ROOT_FOLDER = '__root__'

const $q = useQuasar()
const router = useRouter()
const configStore = useStoreConfig()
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
const supportsFileWrite = typeof window !== 'undefined' &&
  'showOpenFilePicker' in window

const localFiles = useLocalFileAccessStore()
const writingRatingTrackId = ref(null)

// Online Library (YouTube): Dialog + aktuell geöffnetes Video.
const onlineDialogOpen = ref(false)
const onlineVideoUrl = ref('')
const onlinePlaylistUrl = ref('')
const activeOnlineTrack = ref(null)

// Playlist-Import (Phase 2): Bestätigung + API-Key.
const playlistConfirmOpen = ref(false)
const playlistImporting = ref(false)
const playlistApiKeyInput = ref('')

// region STATE

const activeTab = ref('tracks')
const search = ref('')
const genreFilter = ref(null)
const tagFilter = ref(null)
const folderSelection = ref(ALL_FOLDERS)
const expandedFolders = ref([ALL_FOLDERS, ONLINE_FOLDERS, LOCAL_FOLDERS])
const selectedPlaylistId = ref(null)
const folderPlaylistDialogVisible = ref(false)
const playlistDragEnabled = ref(false)
const playlistDragItems = ref([])
const playlistSearch = ref('')

/*
 * Ordnerbaum-Breite: Während des Ziehens lebt der Wert nur lokal, damit der
 * Config-Watcher in `MainLayout` nicht bei jedem Pointermove speichert.
 * Erst beim Loslassen (oder per Tastatur/Doppelklick) wird committet.
 */
const FOLDER_WIDTH_MIN = 140
const FOLDER_WIDTH_MAX = 420
const FOLDER_WIDTH_DEFAULT = 210

function clampFolderWidth(value) {
  const width = Math.round(Number(value))
  const safe = Number.isFinite(width) ? width : FOLDER_WIDTH_DEFAULT
  return Math.min(FOLDER_WIDTH_MAX, Math.max(FOLDER_WIDTH_MIN, safe))
}

const folderPaneWidth = ref(
  clampFolderWidth(configStore.settings.musicFolderWidth)
)
const resizing = ref(false)

let resizeStartX = 0
let resizeStartWidth = 0

function startResize(event) {
  if (event.pointerType === 'mouse' && event.button !== 0) {
    return
  }

  resizing.value = true
  resizeStartX = event.clientX
  resizeStartWidth = folderPaneWidth.value

  window.addEventListener('pointermove', handleResizeMove)
  window.addEventListener('pointerup', stopResize)
  window.addEventListener('pointercancel', stopResize)
}

function handleResizeMove(event) {
  if (!resizing.value) {
    return
  }

  folderPaneWidth.value = clampFolderWidth(
    resizeStartWidth + (event.clientX - resizeStartX)
  )
}

function stopResize() {
  if (!resizing.value) {
    return
  }

  resizing.value = false
  commitFolderWidth()

  window.removeEventListener('pointermove', handleResizeMove)
  window.removeEventListener('pointerup', stopResize)
  window.removeEventListener('pointercancel', stopResize)
}

function commitFolderWidth() {
  configStore.settings.musicFolderWidth = folderPaneWidth.value
}

function nudgeResize(step) {
  folderPaneWidth.value = clampFolderWidth(folderPaneWidth.value + step)
  commitFolderWidth()
}

function resetResize() {
  folderPaneWidth.value = FOLDER_WIDTH_DEFAULT
  commitFolderWidth()
}

onBeforeUnmount(stopResize)

// Config lädt asynchron: gespeicherte Breite nachziehen, solange nicht gezogen wird.
watch(
  () => configStore.settings.musicFolderWidth,
  value => {
    if (resizing.value) {
      return
    }

    const next = clampFolderWidth(value)

    if (next !== folderPaneWidth.value) {
      folderPaneWidth.value = next
    }
  }
)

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

/*
 * Drei Bäume in der linken Spalte:
 * - Alle Titel      = Union aus online + local (heute nur local)
 * - Online Library  = Platzhalter, bis eine Online-Quelle existiert
 * - Local Library   = die per FSA verbundenen Dateien
 * Kind-Knoten tragen den Ordnerpfad als ID, damit dieselbe Ordner-Auswahl
 * in allen drei Bäumen markiert ist; nur die Wurzel-IDs unterscheiden sich.
 */
const onlineTracks = computed(() => store.onlineTracks)
const localTracks = computed(() => store.tracks)

const selectedScope = computed(() => {
  const value = folderSelection.value

  if (value === ONLINE_FOLDERS || value?.startsWith(`${ONLINE_FOLDERS}::`)) {
    return 'online'
  }

  if (value === LOCAL_FOLDERS || value?.startsWith(`${LOCAL_FOLDERS}::`)) {
    return 'local'
  }

  return 'all'
})

const selectedFolderPath = computed(() => {
  const value = folderSelection.value
  const roots = [ALL_FOLDERS, ONLINE_FOLDERS, LOCAL_FOLDERS]

  if (!value || roots.includes(value)) {
    return ''
  }

  const separator = value.indexOf('::')

  return separator >= 0 ? value.slice(separator + 2) : value
})

const scopedTracks = computed(() => {
  if (selectedScope.value === 'online') {
    // Online-Einträge sind keine Datei-Tracks; sie stehen links in der Liste.
    return []
  }

  if (selectedScope.value === 'local') {
    return localTracks.value
  }

  return store.tracks
})

function buildFolderTree(tracks, scope, rootId, rootLabel) {
  const root = {
    id: rootId,
    label: rootLabel,
    children: [],
    count: 0
  }
  const nodes = new Map([[rootId, root]])

  for (const track of tracks) {
    root.count++

    const parts = String(track.folderPath || '').split('/').filter(Boolean)
    let parent = root
    let currentPath = ''

    for (const part of parts) {
      currentPath = currentPath ? `${currentPath}/${part}` : part

      const nodeId = `${scope}::${currentPath}`
      let node = nodes.get(nodeId)

      if (!node) {
        node = {
          id: nodeId,
          label: part,
          children: [],
          count: 0
        }
        nodes.set(nodeId, node)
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
}

const folderTree = computed(
  () => buildFolderTree(store.tracks, ALL_FOLDERS, ALL_FOLDERS, 'Alle Titel')
)

const onlineFolderTree = computed(
  () => buildFolderTree(
    onlineTracks.value,
    ONLINE_FOLDERS,
    ONLINE_FOLDERS,
    'Online Library'
  )
)

const localFolderTree = computed(
  () => buildFolderTree(
    localTracks.value,
    LOCAL_FOLDERS,
    LOCAL_FOLDERS,
    'Local Library'
  )
)

const folderTrees = computed(() => [
  {
    id: ALL_FOLDERS,
    nodes: folderTree.value
  },
  {
    id: ONLINE_FOLDERS,
    nodes: onlineFolderTree.value,
    hint: onlineTracks.value.length ? '' : 'Noch keine Online-Quelle'
  },
  {
    id: LOCAL_FOLDERS,
    nodes: localFolderTree.value
  }
])

const onlineVideoId = computed(() => extractYouTubeId(onlineVideoUrl.value))
const onlineVideoIsPlaylist = computed(
  () => !onlineVideoId.value &&
    Boolean(extractYouTubePlaylistId(onlineVideoUrl.value))
)
const onlinePlaylistId = computed(
  () => extractYouTubePlaylistId(onlinePlaylistUrl.value)
)

const onlineGroups = computed(() => ({
  playlists: store.onlinePlaylists.map(playlist => ({
    playlist,
    items: store.onlineTracks.filter(
      track => track.playlistId === playlist.id
    )
  })),
  loose: store.onlineTracks.filter(track => !track.playlistId)
}))
const onlinePlayerOpen = computed({
  get: () => Boolean(activeOnlineTrack.value),
  set: value => {
    if (!value) {
      activeOnlineTrack.value = null
    }
  }
})

const folderOptions = computed(() => [
  {
    label: `Alle Titel (${store.tracks.length})`,
    value: ALL_FOLDERS
  },
  {
    label: `Online Library (${onlineTracks.value.length})`,
    value: ONLINE_FOLDERS
  },
  {
    label: `Local Library (${localTracks.value.length})`,
    value: LOCAL_FOLDERS
  },
  ...store.folderPaths.map(path => ({
    label: path,
    value: `${ALL_FOLDERS}::${path}`
  }))
])

const folderQueueLabel = computed(() => {
  if (selectedScope.value === 'online') {
    return 'Online Library'
  }

  if (selectedScope.value === 'local') {
    return 'Local Library'
  }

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

const emptyMessage = computed(() => {
  if (selectedScope.value === 'online') {
    return onlineTracks.value.length
      ? 'Online-Einträge stehen links in der Online Library.'
      : 'Noch keine Online-Quelle verbunden.'
  }

  return hasActiveFilter.value ? 'Keine Treffer.' : 'Keine Titel gefunden.'
})

const filteredTracks = computed(() => {
  const query = search.value.trim().toLowerCase()
  const folder = selectedFolderPath.value
  const genre = genreFilter.value
  const tag = tagFilter.value

  return scopedTracks.value.filter(track => {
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

// Klick auf den aktiven Stern löscht die Bewertung (Toggle).
function setTrackRating(track, stars) {
  store.setTrackRating(track.id, track.rating === stars ? 0 : stars)
}

// Ein-Klick-Favorit in der Zeile: 0 % ↔ 100 % (5 Sterne).
// Feine Abstufungen bleiben im 3-Punkte-Menü.
function toggleFavorite(track) {
  store.setTrackRating(track.id, track.rating >= 5 ? 0 : 5)
}

// region ONLINE LIBRARY

function openOnlineDialog() {
  onlineVideoUrl.value = ''
  onlinePlaylistUrl.value = ''
  onlineDialogOpen.value = true
}

function addOnlineVideo() {
  const youtubeId = onlineVideoId.value

  if (!youtubeId) {
    return
  }

  store.addOnlineTrack({
    youtubeId,
    url: `https://www.youtube.com/watch?v=${youtubeId}`
  })

  onlineVideoUrl.value = ''
  onlineDialogOpen.value = false

  Notify.create({
    type: 'positive',
    message: 'Video zur Online Library hinzugefügt.'
  })
}

function removeOnlineEntry(entry) {
  store.removeOnlineTrack(entry.id)
}

function openOnlineEntry(entry) {
  activeOnlineTrack.value = entry
}

function youtubeThumb(youtubeId) {
  return `https://i.ytimg.com/vi/${youtubeId}/mqdefault.jpg`
}

function openPlaylistConfirm() {
  if (!onlinePlaylistId.value) {
    return
  }

  playlistApiKeyInput.value = configStore.settings.youtubeApiKey || ''
  playlistConfirmOpen.value = true
}

async function importPlaylist() {
  const playlistId = onlinePlaylistId.value
  const apiKey = String(playlistApiKeyInput.value || '').trim()

  if (!playlistId || !apiKey || playlistImporting.value) {
    return
  }

  playlistImporting.value = true

  try {
    const meta = await fetchPlaylistMeta(playlistId, apiKey)
    const items = await fetchPlaylistItems(playlistId, apiKey)
    const record = store.addOnlinePlaylist({
      playlistId,
      title: meta.title
    })
    const added = store.addOnlinePlaylistTracks(record.id, items)

    configStore.settings.youtubeApiKey = apiKey
    playlistConfirmOpen.value = false
    onlinePlaylistUrl.value = ''

    Notify.create({
      type: 'positive',
      message: added
        ? `${added} Videos importiert.`
        : 'Playlist war bereits vollständig importiert.'
    })
  } catch (error) {
    console.error('Playlist-Import fehlgeschlagen:', error)

    Notify.create({
      type: 'negative',
      message: error?.message || 'Playlist konnte nicht importiert werden.'
    })
  } finally {
    playlistImporting.value = false
  }
}

function removePlaylistGroup(playlist) {
  $q.dialog({
    title: 'Playlist entfernen',
    message: `„${playlist.title}“ und ihre importierten Videos aus der Online Library entfernen?`,
    cancel: true,
    persistent: true,
    ok: {
      label: 'Entfernen',
      color: 'negative',
      flat: true
    }
  }).onOk(() => {
    store.removeOnlinePlaylist(playlist.id)
  })
}

// endregion ONLINE LIBRARY

// Schreiben in die MP3: nur mit Datei-Picker (Einzeldatei-Recht) und nur MP3.
function isMp3Track(track) {
  return String(track.fileName || track.path).toLowerCase().endsWith('.mp3')
}

function canWriteRating(track) {
  return supportsFileWrite && isMp3Track(track)
}

function ratingWriteReason(reason) {
  const messages = {
    'no-id3': 'Diese Datei hat keinen ID3-Tag.',
    'no-popm': 'Diese Datei hat kein POPM-Rating. Bitte zuerst in einem Player bewerten.',
    unsupported: 'Dieses ID3-Format wird nicht unterstützt.',
    malformed: 'Der ID3-Tag ist beschädigt.'
  }

  return messages[reason] || 'Die Bewertung konnte nicht geschrieben werden.'
}

function ratingWriteErrorMessage(error) {
  if (error?.name === 'NotAllowedError') {
    return 'Schreibzugriff verweigert.'
  }

  if (error?.name === 'NoModificationAllowedError') {
    return 'Die Datei ist gesperrt (evtl. in einem anderen Programm geöffnet).'
  }

  if (error?.name === 'NotFoundError') {
    return 'Die Datei wurde nicht gefunden.'
  }

  return 'Die Bewertung konnte nicht geschrieben werden.'
}

async function isSameTrackFile(handle, track) {
  const directory = localFiles.musicHandle

  if (directory?.resolve) {
    try {
      const path = await directory.resolve(handle)

      return Boolean(path) && path.join('/') === track.path
    } catch {
      // Unterschiedliche Roots/ältere Browser: über den Namen prüfen.
    }
  }

  return handle.name === track.fileName
}

async function writeRatingToFile(track) {
  if (!track.rating || writingRatingTrackId.value || !canWriteRating(track)) {
    return
  }

  writingRatingTrackId.value = track.id

  try {
    const [handle] = await window.showOpenFilePicker({
      id: 'hgc-music-rating',
      multiple: false,
      startIn: localFiles.musicHandle || 'music',
      types: [{
        description: 'MP3-Datei',
        accept: {'audio/mpeg': ['.mp3']}
      }]
    })

    if (!handle) {
      return
    }

    const sameFile = await isSameTrackFile(handle, track)

    if (!sameFile) {
      Notify.create({
        type: 'warning',
        message: 'Das ist nicht die Datei dieses Titels. Bitte die richtige MP3 wählen.'
      })

      return
    }

    const file = await handle.getFile()
    const popm = await inspectTrackRating(file)

    if (!popm.ok) {
      Notify.create({
        type: 'warning',
        message: ratingWriteReason(popm.reason)
      })

      return
    }

    await writePopmRating(handle, popm.ratingOffset, track.rating)
    store.setTrackFileRating(track.id, track.rating)

    Notify.create({
      type: 'positive',
      message: `Bewertung (${track.rating}/5) in die MP3 geschrieben.`
    })
  } catch (error) {
    if (error?.name !== 'AbortError') {
      console.error('Bewertung konnte nicht geschrieben werden:', error)

      Notify.create({
        type: 'negative',
        message: ratingWriteErrorMessage(error)
      })
    }
  } finally {
    writingRatingTrackId.value = null
    // Handle bewusst nicht speichern: das Recht gilt nur für diesen Vorgang.
  }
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
  flex: none;
  min-height: 0;
  overflow: auto;
  padding: 8px;
}

/*
 * Ziehbarer Trenner zwischen Ordnerbaum und Songliste. Die sichtbare Linie
 * ist ein q-separator, die Trefferfläche ist 9 px breit (Maus/Touch).
 */
.music-library__resizer {
  flex: none;
  display: flex;
  align-self: stretch;
  justify-content: center;
  width: 9px;
  cursor: col-resize;
  touch-action: none;
  outline: none;
}

.music-library__resizer .q-separator {
  width: 2px;
  height: 100%;
  background: rgba(0, 0, 0, 0.12);
  transition: background-color 0.15s ease;
}

.music-library__resizer:hover .q-separator,
.music-library__resizer:focus-visible .q-separator {
  background: var(--q-primary);
}

.music-library__tracks--resizing {
  user-select: none;
}

.music-library__rating-row {
  padding-top: 0;
  padding-bottom: 4px;
}

.music-library__rating-badge {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  font-size: 0.72rem;
  font-weight: 500;
  color: var(--q-primary);
}

/* Ein-Klick-Favorit: gefüllter Stern mit sanftem Glow. */
.music-library__favorite {
  transition:
    color 0.15s ease,
    background-color 0.15s ease,
    box-shadow 0.15s ease;
}

.music-library__favorite--active {
  background: color-mix(in srgb, var(--q-primary) 16%, transparent);
  box-shadow: 0 0 10px color-mix(in srgb, var(--q-primary) 55%, transparent);
}

.music-library__favorite--active :deep(.q-icon) {
  filter: drop-shadow(
    0 0 5px color-mix(in srgb, var(--q-primary) 75%, transparent)
  );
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

/* Drei Bäume untereinander: etwas Luft, kein harter Trenner. */
.music-library__tree-section {
  position: relative;
}

.music-library__tree-section + .music-library__tree-section {
  margin-top: 10px;
  padding-top: 10px;
}

.music-library__tree-add {
  position: absolute;
  top: 0;
  right: 0;
  z-index: 1;
}

.music-library__tree-hint {
  padding: 2px 0 0 24px;
  font-size: 0.72rem;
  color: #9e9e9e;
}

.music-library__online-list {
  margin-top: 2px;
}

.music-library__online-thumb {
  width: 40px;
  height: 24px;
  border-radius: 4px;
}

.music-library__online-player {
  width: 720px;
  max-width: 94vw;
}

.music-library__online-frame {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  background: #000;
  border-radius: 8px;
  overflow: hidden;
}

.music-library__online-frame iframe {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
}

body.body--dark .music-library__resizer .q-separator {
  background: rgba(255, 255, 255, 0.14);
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
