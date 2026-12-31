<template>
  <div ref="rootEl" class="music-library-content">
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
          :aria-label="$t('audioPlayer.backToMusicPage')"
        >
          <q-tooltip>{{ $t('audioPlayer.backToMusicPage') }}</q-tooltip>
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
          <q-tooltip>{{ $t('musicLibrary.openLibrary') }}</q-tooltip>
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

      <div
        v-if="needsReconnect || !store.directoryName"
        class="library-toolbar-connect"
      >
        <ConnectFolderDialog
          v-if="needsReconnect"
          :label="$t('musicLibrary.reconnectLabel')"
          :cta="$t('musicLibrary.reconnectCta')"
          @connect="reconnect"
        />

        <ConnectFolderDialog
          v-else
          :label="$t('musicLibrary.noFolderLabel')"
          :cta="$t('musicLibrary.connectCta')"
          :supported="supportsFileSystemAccess"
          @connect="connect"
        />
      </div>

      <!-- Trennlinie: Header-Zeile ↔ Tab-/Aktionszeile -->
      <q-separator class="library-separator" />

      <!-- TABS + Listen-Aktionen (rechts, auf Tab-Höhe) -->
      <LibraryToolbar v-model="activeTab" :tabs="musicTabs">
        <template #actions>
          <LibraryPlayerModeToggle
            v-model="multiPlayerMode"
            mode="audio"
          />

          <LibraryMoreActionsMenu
            show-import
            @import="openYouTubePlaylistImport"
          />

          <!-- Ansichts-Menü: 2/4 Zeilen, 2 pro Zeile, linke Spalte spiegeln -->
          <LibraryViewMenu
            :view="listView"
            :two-per-row="twoPerRow"
            :mirror-left-column="mirrorLeftColumn"
            :info-centered="infoCentered"
            :auto-jump="autoJump"
            @update:view="setListView"
            @update:two-per-row="twoPerRow = $event"
            @update:mirror-left-column="mirrorLeftColumn = $event"
            @update:info-centered="infoCentered = $event"
            @update:auto-jump="autoJump = $event"
          />

          <BtnWrapper
            background="var(--q-secondary)"
            foreground="#ffffff"
            icon="mdi-play"
            :size="36"
            icon-size="20px"
            :disable="!canPlayActiveList"
            :aria-label="activeListPlayLabel"
            @click="playActiveList"
          >
            <q-tooltip>{{ activeListPlayLabel }}</q-tooltip>
          </BtnWrapper>

          <BtnWrapper
            background="var(--q-secondary)"
            foreground="#ffffff"
            icon="mdi-shuffle"
            :size="36"
            icon-size="20px"
            :disable="!canPlayActiveList"
            :aria-label="activeListShuffleLabel"
            @click="playActiveListShuffled"
          >
            <q-tooltip>{{ activeListShuffleLabel }}</q-tooltip>
          </BtnWrapper>
        </template>
      </LibraryToolbar>

      <q-separator class="library-separator" />

      <!-- FILTERS -->
      <LibraryFilterSection
        v-if="activeTab === 'tracks'"
        v-model:expanded="filtersExpanded"
        :summary="filterSummaryCompact"
        show-local-only
        :local-only="store.localOnly"
        searchable
        :search="search"
        :search-open="searchOpen"
        :search-types="['audio']"
        search-icon="mdi-magnify"
        :search-debounce-ms="150"
        :search-placeholder="$t('musicLibrary.searchPlaceholder')"
        @update:local-only="value => store.setLocalOnly(value)"
        @update:search="search = $event"
        @update:search-open="searchOpen = $event"
      >
        <LibraryFilterToolbar
          :sort-options="musicSortOptions"
          :sort="musicSort"
          default-sort="default"
          :sort-direction="musicSortDirection"
          :sort-direction-disabled="musicSort === 'default'"
          @update:sort="musicSort = $event"
          @update:sort-direction="musicSortDirection = $event"
          @reset="resetMusicFilters"
        >
          <template #filters>
            <LibraryFilterField
              :measure="[$t('libraryFilter.genre'), genreFilter || '']"
            >
              <q-select
                v-model="genreFilter"
                :options="store.allGenres"
                class="filter music-filter-select"
                dense
                outlined
                clearable
                options-dense
                :label="$t('libraryFilter.genre')"
              />
            </LibraryFilterField>

            <LibraryFilterField
              :measure="[$t('libraryFilter.tag'), tagFilter || '']"
            >
              <q-select
                v-model="tagFilter"
                :options="store.allTags"
                class="filter music-filter-select"
                dense
                outlined
                clearable
                options-dense
                :label="$t('libraryFilter.tag')"
              >
                <template #no-option>
                  <q-item>
                    <q-item-section class="text-grey">
                      {{ $t('libraryFilter.noTags') }}
                    </q-item-section>
                  </q-item>
                </template>
              </q-select>
            </LibraryFilterField>

            <LibraryRatingFilterButton v-model="ratingFilter" />
          </template>
        </LibraryFilterToolbar>
      </LibraryFilterSection>

      <!-- TRACKS -->
      <LibraryPageLayout
        v-if="activeTab === 'tracks'"
        v-model="folderSelection"
        v-model:expanded="expandedFolders"
        v-model:section="musicFolderScope"
        :sections="musicTreeSections"
        :show-tree="$q.screen.gt.sm"
        :resizable="$q.screen.gt.sm"
        :tree-width="folderPaneWidth"
        :tree-border="false"
        tree-max-height="none"
        tree-padding="8px"
        :tree-hint="musicTreeHint"
        :tree-add-label="$t('musicLibrary.addOnline')"
        tree-status-kind="music"
        :tree-status-label="folderStatusLabel"
        class="music-library__body music-library__tracks"
        :class="{ 'music-library__tracks--resizing': resizing }"
        @tree-add="openAddEntryDialog"
      >
        <template #tree-status>
          <div
            v-if="store.isSyncing"
            class="music-library__sync-status row items-center no-wrap text-caption text-grey-6"
          >
            <q-spinner size="14px" />
            <span class="ellipsis">{{ syncStatusText }}</span>
          </div>
        </template>

        <template #node-action="{ node }">
          <BtnWrapper
            v-if="node.id === ONLINE_FOLDERS"
            class="music-library__online-add"
            icon="mdi-plus"
            :size="18"
            icon-size="14px"
            color="primary"
            background="color-mix(in srgb, var(--q-primary) 14%, transparent)"
            :aria-label="$t('musicLibrary.addOnline')"
            @click.stop="openAddEntryDialog"
          >
            <q-tooltip :delay="300">{{ $t('musicLibrary.addOnline') }}</q-tooltip>
          </BtnWrapper>

          <BtnWrapper
            v-else-if="node.id === YOUTUBE_PLAYLIST_IMPORT_NODE_ID"
            class="music-library__online-add"
            icon="mdi-plus"
            :size="18"
            icon-size="14px"
            color="primary"
            background="color-mix(in srgb, var(--q-primary) 14%, transparent)"
            :aria-label="$t('youtubePlaylist.importTitle')"
            @click.stop="openYouTubePlaylistImport"
          >
            <q-tooltip :delay="300">{{ $t('youtubePlaylist.importTitle') }}</q-tooltip>
          </BtnWrapper>
        </template>

        <template #resizer>
          <!-- Ziehbarer Trenner: Breite des Ordnerbaums (Desktop) -->
          <div
            class="music-library__resizer"
            role="separator"
            aria-orientation="vertical"
            :aria-label="$t('musicLibrary.resizeTreeAria')"
            :aria-valuemin="folderWidthMin"
            :aria-valuemax="folderWidthMax"
            :aria-valuenow="folderPaneWidth"
            tabindex="0"
            @pointerdown="startResize"
            @keydown.left.prevent="nudgeResize(-16)"
            @keydown.right.prevent="nudgeResize(16)"
            @dblclick="resetResize"
          >
            <q-separator vertical />
          </div>
        </template>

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
            @update:model-value="syncMusicScopeFromSelection"
          >
            <template #prepend>
              <q-icon name="mdi-folder-outline" />
            </template>
          </q-select>

          <!-- Track-Liste -->
          <div class="music-library__track-scroll">
            <LibraryListWrapper
              v-if="filteredTracks.length"
              dense
              class="library-list"
              :items="visibleTracks"
              item-key="id"
              :view="listView"
              :two-per-row="twoPerRow"
              :mirror-left-column="mirrorLeftColumn"
              :info-centered="infoCentered"
            >
              <template #row="{ item: track, mirror, index }">
              <LibraryRowWrapper
                :index="index"
                :mirror="mirror"
                :data-music-track-id="track.id"
                clickable
                :active="isCurrent(track)"
                active-class="music-library__item--active"
                class="music-library__item"
                :class="{ 'music-library__item--mirror': mirror }"
                @click="isOnlineTrack(track) ? playOnlineEntry(track) : playTrack(track)"
              >
                <MusicLibraryTrackThumb :track="track" />

                <q-item-section>
                  <q-item-label :class="{
                    'text-grey-5': track.missing,
                    'music-library__item-title--active': isCurrent(track)
                  }">
                    {{ trackTitle(track) }}
                    <span
                      v-if="listView === 'compact' && track.tags?.length"
                      class="library-inline-tags"
                    >
                      <q-badge
                        v-for="tag in track.tags.slice(0, 3)"
                        :key="`compact-${tag}`"
                        outline
                        color="primary"
                        :label="tag"
                      />
                    </span>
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
                    class="library-row-extra"
                  >
                    {{ trackThirdLine(track) }}
                  </q-item-label>

                  <div
                    v-if="track.tags && track.tags.length"
                    class="row q-gutter-xs q-mt-xs library-tags-row library-row-extra"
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

                <q-item-section
                  v-if="fileLinkForTrack(track)"
                  side
                  class="music-library__file-link"
                >
                  <FileLinkMiniTabs
                    :link="fileLinkForTrack(track)"
                    active-store="audio"
                    :active-asset-id="track.id"
                    :active-asset-key="track.assetKey || ''"
                    @open="openTrackFileLinkAsset(track, $event)"
                  />
                </q-item-section>

                <q-item-section v-if="!isOnlineTrack(track) && track.missing" side>
                  <q-badge color="orange" :label="$t('musicLibrary.missingBadge')" />
                </q-item-section>

                <q-item-section v-if="!isOnlineTrack(track)" side>
                  <div class="row items-center no-wrap q-gutter-xs">
                    <div
                      v-if="(track.rating && track.rating < 5) ||
                        (track.fileRating > 0 && track.fileRating !== (track.rating || 0))"
                      class="music-library__rating-col"
                    >
                      <span
                        v-if="track.rating && track.rating < 5"
                        class="music-library__rating-badge"
                      >
                        <q-icon name="mdi-star" size="13px" />
                        {{ track.rating }}
                      </span>

                      <FileRatingBadge
                        variant="row"
                        :file-rating="track.fileRating || 0"
                        :rating="track.rating || 0"
                      />
                    </div>

                    <MusicRatingStar
                      :rating="track.rating || 0"
                      @update:rating="value => updateTrackRating(track, value)"
                    />

                    <q-spinner
                      v-if="refreshingTrackId === track.id"
                      size="14px"
                      color="primary"
                    />
                  </div>
                </q-item-section>

                <q-item-section v-if="isOnlineTrack(track)" side>
                  <div class="row items-center no-wrap q-gutter-xs">
                    <BtnWrapper
                      icon="mdi-pencil-outline"
                      icon-size="15px"
                      :size="28"
                      :aria-label="$t('musicPage.editTrack')"
                      @click.stop="openEditTrackDialog(track)"
                    >
                      <q-tooltip :delay="300">
                        {{ $t('musicPage.editTrack') }}
                      </q-tooltip>
                    </BtnWrapper>

                    <q-btn
                      dense
                      flat
                      round
                      size="xs"
                      icon="mdi-playlist-plus"
                      class="toolbar-btn"
                      :aria-label="$t('musicLibrary.addToQueueAria')"
                      @click.stop="addTrackToQueue(track)"
                    />

                    <q-btn
                      dense
                      flat
                      round
                      size="xs"
                      icon="mdi-play"
                      class="toolbar-btn"
                      :aria-label="$t('musicLibrary.playOnMusicPage')"
                      @click.stop="playOnlineEntry(track)"
                    />

                    <q-btn
                      dense
                      flat
                      round
                      size="xs"
                      icon="mdi-close"
                      class="toolbar-btn"
                      :aria-label="$t('musicLibrary.removeOnlineAria')"
                      @click.stop="removeOnlineEntry(track)"
                    />
                  </div>
                </q-item-section>

                <q-item-section v-if="!isOnlineTrack(track)" side>
                  <q-btn
                    dense
                    flat
                    round
                    class="toolbar-btn"
                    icon="mdi-dots-vertical"
                    @click.stop="toggleMusicRowMenu(track.id)"
                  >
                    <QMenuWrapper
                      :model-value="openMusicRowMenuId === track.id"
                      no-parent-event
                      anchor="bottom right"
                      self="top right"
                      @update:model-value="value => setMusicRowMenuOpen(track.id, value)"
                    >
                      <q-list
                        dense
                        style="min-width: 220px; max-height: 320px; overflow-y: auto"
                      >
                        <q-item
                          clickable
                          v-close-popup
                          @click.stop="openEditTrackDialog(track)"
                        >
                          <q-item-section avatar>
                            <q-icon name="mdi-pencil-outline" />
                          </q-item-section>
                          <q-item-section>{{ $t('musicPage.editTrack') }}</q-item-section>
                        </q-item>

                        <q-item
                          v-if="fileLinkForTrack(track)"
                          clickable
                          v-close-popup
                          @click.stop="openTrackFileLink(track)"
                        >
                          <q-item-section avatar>
                            <q-icon name="mdi-link-variant" />
                          </q-item-section>
                          <q-item-section>{{ $t('musicLibrary.editFileLink') }}</q-item-section>
                        </q-item>

                        <q-separator />

                        <q-item
                          clickable
                          v-close-popup
                          @click.stop="addTrackToQueue(track)"
                        >
                          <q-item-section avatar>
                            <q-icon name="mdi-playlist-plus" />
                          </q-item-section>
                          <q-item-section>{{ $t('musicLibrary.addToQueue') }}</q-item-section>
                        </q-item>

                        <q-item
                          clickable
                          v-close-popup
                          @click.stop="addTrackToQueue(track, {playNext: true})"
                        >
                          <q-item-section avatar>
                            <q-icon name="mdi-playlist-play" />
                          </q-item-section>
                          <q-item-section>{{ $t('musicLibrary.playNext') }}</q-item-section>
                        </q-item>

                        <q-separator />

                        <div class="music-library__rating-head">
                          <span class="music-library__rating-label">
                            {{ $t('musicEdit.rating') }}
                          </span>

                          <div class="music-library__rating-side">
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
                                :aria-label="$t('musicEdit.starsAria', {star})"
                                @click.stop="setTrackRating(track, star)"
                              />
                            </div>

                            <FileRatingBadge
                              variant="menu"
                              :file-rating="track.fileRating || 0"
                              :rating="track.rating || 0"
                            />
                          </div>
                        </div>

                        <q-separator />

                        <q-item-label header>{{ $t('musicLibrary.toPlaylist') }}</q-item-label>

                        <q-item
                          v-for="playlist in store.manualPlaylistsRecent"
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
                          <q-item-section>{{ $t('musicLibrary.newPlaylistDots') }}</q-item-section>
                        </q-item>
                      </q-list>
                    </QMenuWrapper>
                  </q-btn>
                </q-item-section>
              </LibraryRowWrapper>
              </template>

              <template #sentinel>
                <div
                  ref="musicListSentinel"
                  class="library-list-sentinel"
                  aria-hidden="true"
                />
              </template>
            </LibraryListWrapper>

            <div v-else class="music-library__empty text-grey-6">
              <q-spinner v-if="store.isSyncing" size="24px" />
              <span v-else>
                {{ emptyMessage }}
              </span>
            </div>
          </div>
        </section>
      </LibraryPageLayout>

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
              :placeholder="$t('musicLibrary.playlistSearchPlaceholder')"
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
              :label="$t('musicLibrary.newPlaylist')"
              class="toolbar-btn"
              @click="createManualPlaylist"
            />

            <q-btn
              outline
              color="primary"
              icon="mdi-folder-plus"
              :label="$t('musicLibrary.fromFolder')"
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
                  {{ playlistTypeLabel(playlist) }} · {{ $t('musicLibrary.trackCount', {count: playlist.count}) }}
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
                        <q-item-section>{{ $t('musicLibrary.rename') }}</q-item-section>
                      </q-item>

                      <q-item
                        clickable
                        v-close-popup
                        @click="deletePlaylist(playlist)"
                      >
                        <q-item-section avatar>
                          <q-icon name="mdi-delete-outline" />
                        </q-item-section>
                        <q-item-section>{{ $t('global.label.delete') }}</q-item-section>
                      </q-item>
                    </q-list>
                  </q-menu>
                </q-btn>
              </q-item-section>
            </q-item>
          </q-list>

          <div v-else class="music-library__empty text-grey-6">
            {{ playlistSearch.trim()
              ? $t('musicLibrary.noPlaylistFound')
              : $t('musicLibrary.noPlaylists') }}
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
              <q-tooltip>{{ $t('musicLibrary.backToPlaylists') }}</q-tooltip>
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
                        <q-item-section>{{ $t('musicLibrary.rename') }}</q-item-section>
                      </q-item>

                      <q-item
                        clickable
                        v-close-popup
                        @click="deletePlaylist(selectedPlaylist)"
                      >
                        <q-item-section avatar>
                          <q-icon name="mdi-delete-outline" />
                        </q-item-section>
                        <q-item-section>{{ $t('global.label.delete') }}</q-item-section>
                      </q-item>
                    </q-list>
                  </q-menu>
                </q-btn>
              </div>

              <div class="text-caption text-grey-6">
                {{ playlistTypeLabel(selectedPlaylist) }}
                · {{ $t('musicLibrary.trackCount', {count: selectedPlaylistTracks.length}) }}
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
                {{ playlistDragEnabled ? $t('musicLibrary.lockPlaylist') : $t('musicLibrary.unlockPlaylist') }}
              </q-tooltip>
            </q-btn>
          </div>

          <q-banner
            v-if="selectedPlaylist.type === 'folder'"
            dense
            class="bg-grey-8 text-white q-mb-sm rounded-borders"
          >
            {{ $t('musicLibrary.linkedTo') }}
            {{ selectedPlaylist.folderPath || $t('musicLibrary.wholeFolder') }}
            <span v-if="selectedPlaylist.includeSubfolders">
              {{ $t('musicLibrary.inclSubfolders') }}
            </span>.
          </q-banner>

          <template v-if="playlistDragItems.length">
          <VueDraggable
            v-model="playlistDragItems"
            class="q-list q-list--dense q-list--separator library-list"
            :class="{ 'q-list--dark': $q.dark.isActive }"
            :disabled="!playlistDragEnabled || selectedPlaylist.type !== 'manual'"
            handle=".music-library__drag-handle"
            @end="onPlaylistDragEnd"
          >
            <q-item
              v-for="track in renderedPlaylistTracks"
              :key="track.id"
              :data-music-track-id="track.id"
              class="library-list-item"
              :active="isCurrent(track)"
              active-class="music-library__item--active"
            >
              <q-item-section
                v-if="playlistDragEnabled && selectedPlaylist.type === 'manual'"
                side
                class="music-library__drag-handle"
              >
                <q-icon name="mdi-drag-vertical" size="18px" />
              </q-item-section>

              <MusicLibraryTrackThumb :track="track" />

              <q-item-section @click="playPlaylistTrack(track)">
                <q-item-label :class="{
                  'text-grey-5': track.missing,
                  'music-library__item-title--active': isCurrent(track)
                }">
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
                <q-badge color="orange" :label="$t('musicLibrary.missingBadge')" />
              </q-item-section>

              <q-item-section
                v-if="fileLinkForTrack(track)"
                side
                class="music-library__file-link"
              >
                <FileLinkMiniTabs
                  :link="fileLinkForTrack(track)"
                  active-store="audio"
                  :active-asset-id="track.id"
                  :active-asset-key="track.assetKey || ''"
                  @open="openPlaylistTrackFileLinkAsset(track, $event)"
                />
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
          <div
            v-if="playlistProgressiveActive"
            ref="musicPlaylistSentinel"
            class="library-list-sentinel"
            aria-hidden="true"
          />
          </template>

          <div v-else class="music-library__empty text-grey-6">
            {{ $t('musicLibrary.playlistEmpty') }}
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
            :label="$t('musicLibrary.removeMissingButton', {count: store.missingCount})"
            @click="confirmRemoveMissing"
          />

          <q-space />

          <q-btn
            v-if="showClose"
            flat
            dense
            :label="$t('global.label.close')"
            @click="requestClose"
          />
        </q-card-actions>
      </template>
  </div>

  <!-- Playlist aus Ordner -->
  <q-dialog v-model="folderPlaylistDialogVisible">
    <q-card style="width: 380px; max-width: 94vw">
      <q-card-section class="text-h6">
        {{ $t('musicLibrary.folderPlaylistTitle') }}
      </q-card-section>

      <q-card-section class="q-gutter-sm">
        <q-input
          v-model="folderPlaylistForm.name"
          :label="$t('musicLibrary.name')"
          outlined
          dense
          autofocus
        />

        <q-select
          v-model="folderPlaylistForm.folderPath"
          :options="folderPlaylistFolderOptions"
          :label="$t('musicLibrary.folder')"
          outlined
          dense
          emit-value
          map-options
          options-dense
        />

        <q-checkbox
          v-model="folderPlaylistForm.includeSubfolders"
          :label="$t('musicLibrary.includeSubfolders')"
        />

        <q-option-group
          v-model="folderPlaylistForm.mode"
          :options="folderPlaylistModes"
          color="primary"
        />
      </q-card-section>

      <q-card-actions align="right">
        <q-btn flat :label="$t('global.label.cancel')" v-close-popup />
        <q-btn
          color="primary"
          :label="$t('musicLibrary.create')"
          :disable="!folderPlaylistForm.name.trim()"
          @click="createFolderPlaylist"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- YouTube-Playlist-Import (Import-Zweig unter Online Library) -->
  <YouTubePlaylistImportDialog
    v-model="youtubePlaylistImportOpen"
    kind="music"
    @imported="onYouTubePlaylistImported"
  />

  <!-- Gemeinsamer Eintrag-Dialog: Anlegen (+) und Bearbeiten. -->
  <MusicEntryDialog
    v-model="editTrackDialogOpen"
    :mode="entryDialogMode"
    :track="editTrackTarget"
    :tag-options="tagOptions"
    :genre-options="genreOptions"
    :write-capable="editWriteCapable"
    :mp3-write-capable="editMp3WriteCapable"
    :write-unavailable-reason="editWriteUnavailableReason"
    :tag-space="editTagSpace"
    @save="handleSaveTrackEdit"
    @add-video="addOnlineEntry"
    @close="editTrackDialogOpen = false"
  />

  <FileLinkDialog
    v-model="fileLinkDialogVisible"
    :link-id="fileLinkDialogId"
    @open-asset="openFileLinkAsset"
  />

</template>

<script setup>
import {computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch} from 'vue'
import {Notify, useQuasar} from 'quasar'
import {useRoute, useRouter} from 'vue-router'
import {VueDraggable} from 'vue-draggable-plus'
import {useMusicPlayer} from '@/composables/useMusicPlayer'
import {useAudioPlayerLayers} from '@/composables/useAudioPlayerLayers'
import {useVideoMiniPlayer} from '@/composables/useVideoMiniPlayer'
import {useMusicFolderActions} from '@/composables/useMusicFolderActions'
import {useMusicDisplay} from '@/composables/useMusicDisplay'
import {MUSIC_LIBRARY_PATH} from '@/composables/useMusicNavigation'
import MusicDisplaySettingsButton from '@/components/music/MusicDisplaySettingsButton.vue'
import MusicEntryDialog from '@/components/music/MusicEntryDialog.vue'
import YouTubePlaylistImportDialog from '@/components/library/YouTubePlaylistImportDialog.vue'
import {useStoreConfig} from '@/stores/storeConfig'
import {useStoreFileLinks} from '@/stores/files/storeFileLinks'
import {useStoreSources} from '@/stores/sources/storeSources'
import {useLocalFileAccessStore} from '@/stores/localFiles/localFileAccessStore'
import {useProgressiveList} from '@/composables/useProgressiveList'
import {
  cancelPrefetchedTrackCovers,
  prefetchTrackCoverThumbs,
  resetMusicCoverCache
} from '@/services/music/musicCoverService'
import {
  libraryLoadingService,
  LOAD_PRIORITY
} from '@/services/library/libraryLoadingService'
import {
  createLibraryTreeSections,
  treeContainsNode
} from '@/utils/libraryTreeSections'
import {cssEscape, scrollLibraryListToTop, scrollLibraryRowIntoView} from '@/utils/libraryFocus'
import {
  isMusicSource,
  sourceToOnlineTrack
} from '@/utils/sources/libraryAdapters'
import {
  YOUTUBE_PLAYLIST_IMPORT_NODE_ID,
  getYoutubePlaylistMarkers,
  isYoutubePlaylistSelection,
  parseYoutubePlaylistNodeId,
  youtubePlaylistNodeId
} from '@/utils/sources/youtubePlaylists'
import {markYouTubePlaylistSeen} from '@/services/sources/youtubePlaylistImport'
import {showNotification} from '@/utils/notificationHelper'
import FileLinkDialog from '@/components/files/FileLinkDialog.vue'
import FileLinkMiniTabs from '@/components/library/FileLinkMiniTabs.vue'
import {useFileLinkActions} from '@/composables/useFileLinkActions'
import {i18n} from '@/boot/i18n'
import BtnWrapper from '@/components/button/BtnWrapper.vue'
import QMenuWrapper from '@/components/general/QMenuWrapper.vue'
import LibraryFilterSection from '@/components/library/LibraryFilterSection.vue'
import LibraryFilterField from '@/components/library/LibraryFilterField.vue'
import LibraryRatingFilterButton from '@/components/library/LibraryRatingFilterButton.vue'
import {matchesRatingFilter} from '@/utils/ratingFilter'
import LibraryFilterToolbar from '@/components/library/LibraryFilterToolbar.vue'
import LibraryListWrapper from '@/components/library/LibraryListWrapper.vue'
import LibraryRowWrapper from '@/components/library/LibraryRowWrapper.vue'
import FileRatingBadge from '@/components/library/FileRatingBadge.vue'
import LibraryMoreActionsMenu from '@/components/library/LibraryMoreActionsMenu.vue'
import LibraryPlayerModeToggle from '@/components/library/LibraryPlayerModeToggle.vue'
import LibraryPageLayout from '@/components/library/LibraryPageLayout.vue'
import LibraryToolbar from '@/components/library/LibraryToolbar.vue'
import LibraryViewMenu from '@/components/library/LibraryViewMenu.vue'
import MusicLibraryTrackThumb from '@/components/music/MusicLibraryTrackThumb.vue'
import MusicRatingStar from '@/components/music/MusicRatingStar.vue'
import {useTrackMetadataEditor} from '@/composables/useTrackMetadataEditor'
import {useAutoRatingFileWrite} from '@/composables/useAutoRatingFileWrite'
import ConnectFolderDialog from '@/components/localFiles/ConnectFolderDialog.vue'
import {fileSystemService} from '@/services/files/fileSystemService'
import {
  extractYouTubeId,
  extractYouTubeStartTime,
  youtubeWatchUrl
} from '@/utils/youtube'

const ALL_FOLDERS = 'all'
const ONLINE_FOLDERS = 'online'
const LOCAL_FOLDERS = 'local'
const ROOT_FOLDER = '__root__'
const MUSIC_META_SCOPE_PREFIX = 'music:meta:'
const metaScopeRuleId = `music-library-meta-${Math.random().toString(36).slice(2)}`

const $q = useQuasar()
const t = i18n.global.t
const router = useRouter()
const route = useRoute()
const configStore = useStoreConfig()

// Player-Verhalten der Musikbibliothek: false = ein Player (ersetzt),
// true = jeder Start öffnet einen zusätzlichen Audio-Layer (Stapel unten).
const multiPlayerMode = computed({
  get: () => configStore.settings.musicLibraryMultiPlayer === true,
  set: value => {
    configStore.settings.musicLibraryMultiPlayer = value === true
    configStore.saveStore?.()
  }
})

const {
  spawnAudioLayer,
  layers: audioPlayerLayers,
  maxLayers: maxAudioLayers
} = useAudioPlayerLayers()

// Listen-Ansicht (Standard = mit Tag-Zeile, Kompakt = ohne), pro Gerät.
const listView = computed(
  () => configStore.settings.libraryListView === 'compact' ? 'compact' : 'standard'
)

function setListView(value) {
  configStore.settings.libraryListView = value === 'compact' ? 'compact' : 'standard'
  configStore.saveStore?.()
}

// Ansichts-Menü: Listen-Ansicht + 2-pro-Zeile + Spiegelung (gerätespezifisch).
const infoCentered = computed({
  get: () => configStore.settings.libraryListInfoAlign === 'center',
  set: value => {
    configStore.settings.libraryListInfoAlign = value === true ? 'center' : 'top'
    configStore.saveStore?.()
  }
})

const autoJump = computed({
  get: () => configStore.settings.libraryListAutoJump === true,
  set: value => {
    configStore.settings.libraryListAutoJump = value === true
    configStore.saveStore?.()
  }
})

const twoPerRow = computed({
  get: () => configStore.settings.musicLibraryTwoPerRow === true,
  set: value => {
    configStore.settings.musicLibraryTwoPerRow = value === true
    configStore.saveStore?.()
  }
})

const mirrorLeftColumn = computed({
  get: () => configStore.settings.musicLibraryMirrorLeftColumn === true,
  set: value => {
    configStore.settings.musicLibraryMirrorLeftColumn = value === true
    configStore.saveStore?.()
  }
})


const fileLinkStore = useStoreFileLinks()
const sourcesStore = useStoreSources()
const localFiles = useLocalFileAccessStore()
const fileLinkDialogVisible = ref(false)
const fileLinkDialogId = ref('')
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
  currentTrack,
  isPlayerVisible,
  isPlaying,
  queueOrigin,
  queueLabel,
  playQueue,
  loadQueue,
  addToQueue,
  pausePlayback,
  focusPlayer
} = useMusicPlayer()

const {
  openMiniPlayer,
  isOpen: miniPlayerOpen,
  activeVideo: miniPlayerVideo,
  source: miniPlayerSource
} = useVideoMiniPlayer()

const {
  store,
  connect,
  reconnect,
  sync,
  removeMissing,
  notifySyncIssue
} = useMusicFolderActions()

// Header der Musikbibliothek darf den Ordner-Sync auslösen.
defineExpose({sync})

// Ordner-Name für die Baum-Zeile (Anzahl steht bereits am Baum-Knoten).
const folderStatusLabel = computed(() => store.directoryName || t('musicLibrary.noFolder'))

const syncStatusText = computed(() => {
  if (store.isScanning || store.isPreparingMetadata) {
    return t('musicLibrary.scanningFolder')
  }

  if (store.isLoadingMetadata) {
    const done = Number(store.scanProgress?.done) || 0
    const total = Number(store.scanProgress?.total) || 0

    return total > 0
      ? t('musicLibrary.metadataScan', {done, total})
      : t('musicLibrary.syncing')
  }

  return ''
})

function fileLinkForTrack(track) {
  return fileLinkStore.linksForAsset('audio', track?.id, track?.assetKey)[0] ?? null
}

function openTrackFileLink(track) {
  const link = fileLinkForTrack(track)

  if (!link) {
    return
  }

  fileLinkDialogId.value = link.id
  fileLinkDialogVisible.value = true
}

const {openFileLinkAsset: launchFileLinkAsset} = useFileLinkActions()

function openFileLinkAsset(asset) {
  fileLinkDialogVisible.value = false
  launchFileLinkAsset(asset)
}

function openTrackFileLinkAsset(track, entry) {
  if (entry?.active && entry.store === 'audio') {
    if (isOnlineTrack(track)) {
      playOnlineEntry(track)
    } else {
      playTrack(track)
    }

    return
  }

  launchFileLinkAsset(entry)
}

function openPlaylistTrackFileLinkAsset(track, entry) {
  if (entry?.active && entry.store === 'audio') {
    playPlaylistTrack(track)
    return
  }

  launchFileLinkAsset(entry)
}

const supportsFileSystemAccess = fileSystemService.isSupported()

// Gemeinsamer Eintrag-Dialog: 'add' = + im Baum, 'edit' = Eintrag bearbeiten.
const entryDialogMode = ref('edit')
const youtubePlaylistImportOpen = ref(false)

// Eintrag bearbeiten: ein Editor für alle Einstiege (Bibliothek + /music).
const {
  open: editTrackDialogOpen,
  target: editTrackTarget,
  tagSpace: editTagSpace,
  writeCapable: editWriteCapable,
  mp3WriteCapable: editMp3WriteCapable,
  writeUnavailableReason: editWriteUnavailableReason,
  refreshingTrackId,
  tagOptions,
  genreOptions,
  openEditor: openTrackEditor,
  save: saveTrackEdit
} = useTrackMetadataEditor()
const {autoWriteAudioRating} = useAutoRatingFileWrite()

async function handleSaveTrackEdit(payload, meta = {}) {
  const result = await saveTrackEdit(payload, {close: !meta.field})
  meta.done?.(result === 'saved')
}

async function openEditTrackDialog(track) {
  entryDialogMode.value = 'edit'
  await openTrackEditor(track)
}

function openAddEntryDialog() {
  entryDialogMode.value = 'add'
  editTrackTarget.value = null
  editTagSpace.value = null
  editWriteCapable.value = false
  editMp3WriteCapable.value = false
  editWriteUnavailableReason.value = ''
  editTrackDialogOpen.value = true
}

// region STATE

const activeTab = ref('tracks')
const musicTabs = computed(() => [
  {name: 'tracks', icon: 'mdi-music-note', label: t('musicLibrary.tabs.tracks')},
  {name: 'playlists', icon: 'mdi-playlist-music', label: t('musicLibrary.tabs.playlists')}
])
const search = ref('')
const searchOpen = ref(false)
const filtersExpanded = computed({
  get: () => configStore.settings.musicLibraryFiltersExpanded !== false,
  set: value => {
    configStore.settings.musicLibraryFiltersExpanded = Boolean(value)
  }
})
const genreFilter = ref(null)
const tagFilter = ref(null)
const ratingFilter = ref(0)
const musicSort = ref('default')
const musicSortDirection = ref('asc')
const folderSelection = ref(ALL_FOLDERS)
const expandedFolders = ref([ALL_FOLDERS, ONLINE_FOLDERS, LOCAL_FOLDERS])
const selectedPlaylistId = ref(null)
const openMusicRowMenuId = ref('')

function toggleMusicRowMenu(trackId) {
  openMusicRowMenuId.value = openMusicRowMenuId.value === trackId ? '' : trackId
}

function setMusicRowMenuOpen(trackId, open) {
  if (open) {
    openMusicRowMenuId.value = trackId
  } else if (openMusicRowMenuId.value === trackId) {
    openMusicRowMenuId.value = ''
  }
}

// "new" verschwindet beim Öffnen einer Playlist; leerer Import-Ordner warnt.
watch(folderSelection, value => {
  const selection = String(value || '')

  if (selection === YOUTUBE_PLAYLIST_IMPORT_NODE_ID) {
    if ((Number(importTreeRoot.value.count) || 0) === 0) {
      void showNotification(
        'warning',
        t('youtubePlaylist.emptyImportHint'),
        4500
      )
    }

    return
  }

  const playlistId = parseYoutubePlaylistNodeId(selection)

  if (playlistId) {
    void markYouTubePlaylistSeen('music', playlistId)
  }
})

// Letzte Playlist pro Gerät merken (nur setzen, nie löschen).
watch(selectedPlaylistId, value => {
  if (value) {
    configStore.settings.musicLastPlaylistId = value
  }
})
const folderPlaylistDialogVisible = ref(false)
const playlistDragEnabled = ref(false)
const playlistDragItems = ref([])
const playlistSearch = ref('')

const {
  visibleItems: visiblePlaylistTracks,
  sentinelRef: musicPlaylistSentinel,
  ensureItem: ensureVisiblePlaylistTrack
} = useProgressiveList(playlistDragItems, {chunkSize: 40})

/*
 * Ordnerbaum-Breite: Während des Ziehens lebt der Wert nur lokal, damit der
 * Config-Watcher in `MainLayout` nicht bei jedem Pointermove speichert.
 * Erst beim Loslassen (oder per Tastatur/Doppelklick) wird committet.
 *
 * Im Breit-Modus (Music-Library-Seite, `musicLibraryWide`) startet der Baum
 * bei einem Drittel der Kartenbreite; die Liste bekommt die restlichen 2/3.
 */
const FOLDER_WIDTH_MIN_RATIO = 0.2
const FOLDER_WIDTH_MAX_RATIO = 0.5
const FOLDER_WIDTH_DEFAULT = 210

const rootEl = ref(null)
const containerWidth = ref(0)

const isWidePage = computed(
  () => !props.showTitle && configStore.settings.musicLibraryWide === true
)

const widthBasis = () => (
  containerWidth.value > 0 ? containerWidth.value : 800
)

// Grenzen: mind. 1/5 (20 %) und höchstens 1/2 (50 %) der Containerbreite.
const folderWidthMin = computed(() =>
  Math.round(widthBasis() * FOLDER_WIDTH_MIN_RATIO)
)

const folderWidthMax = computed(() =>
  Math.max(
    folderWidthMin.value,
    Math.round(widthBasis() * FOLDER_WIDTH_MAX_RATIO)
  )
)

function clampFolderWidth(value) {
  const width = Math.round(Number(value))
  const safe = Number.isFinite(width) ? width : FOLDER_WIDTH_DEFAULT
  return Math.min(
    folderWidthMax.value,
    Math.max(folderWidthMin.value, safe)
  )
}

/*
 * Auto-Breite: ein Drittel der aktuellen Kartenbreite. Solange der
 * ResizeObserver noch nichts gemessen hat, rechnen wir mit 800 px.
 */
function autoFolderWidth() {
  const basis = containerWidth.value > 0 ? containerWidth.value : 800
  return clampFolderWidth(basis / 3)
}

const folderPaneWidth = ref(
  isWidePage.value
    ? (Number(configStore.settings.musicLibraryWideWidth) > 0
      ? clampFolderWidth(configStore.settings.musicLibraryWideWidth)
      : autoFolderWidth())
    : (Number(configStore.settings.musicFolderWidth) > 0
      ? clampFolderWidth(configStore.settings.musicFolderWidth)
      : autoFolderWidth())
)
const resizing = ref(false)

let resizeStartX = 0
let resizeStartWidth = 0
let containerObserver = null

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
  if (isWidePage.value) {
    configStore.settings.musicLibraryWideWidth = folderPaneWidth.value
    return
  }

  configStore.settings.musicFolderWidth = folderPaneWidth.value
}

function nudgeResize(step) {
  folderPaneWidth.value = clampFolderWidth(folderPaneWidth.value + step)
  commitFolderWidth()
}

function resetResize() {
  if (isWidePage.value) {
    configStore.settings.musicLibraryWideWidth = 0
    folderPaneWidth.value = autoFolderWidth()
    return
  }

  configStore.settings.musicFolderWidth = 0
  folderPaneWidth.value = autoFolderWidth()
}

onBeforeUnmount(stopResize)

watch(
  () => localFiles.revision,
  () => {
    resetMusicCoverCache()
    syncTrackCoverPrefetch()
  }
)

onMounted(() => {
  if (!rootEl.value || typeof ResizeObserver === 'undefined') {
    return
  }

  containerObserver = new ResizeObserver(entries => {
    const width = Math.round(entries[0]?.contentRect?.width || 0)

    if (width > 0) {
      containerWidth.value = width
    }
  })

  containerObserver.observe(rootEl.value)
})

onBeforeUnmount(() => {
  containerObserver?.disconnect()
  containerObserver = null
})

// Modus- oder Breitenwechsel: Drittel als Auto-Wert, sonst der Drag-Wert.
watch(
  [isWidePage, containerWidth],
  () => {
    if (resizing.value) {
      return
    }

    if (!isWidePage.value) {
      const stored = Number(configStore.settings.musicFolderWidth) || 0

      folderPaneWidth.value = stored > 0
        ? clampFolderWidth(stored)
        : autoFolderWidth()
      return
    }

    const stored = Number(configStore.settings.musicLibraryWideWidth) || 0

    folderPaneWidth.value = stored > 0
      ? clampFolderWidth(stored)
      : autoFolderWidth()
  },
  {immediate: true}
)

// Config lädt asynchron: gespeicherte Breite nachziehen, solange nicht gezogen wird.
watch(
  () => configStore.settings.musicFolderWidth,
  value => {
    if (resizing.value || isWidePage.value) {
      return
    }

    const next = Number(value) > 0
      ? clampFolderWidth(value)
      : autoFolderWidth()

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

const folderPlaylistModes = computed(() => [
  {label: t('musicLibrary.modeLinked'), value: 'linked'},
  {label: t('musicLibrary.modeCopy'), value: 'copy'}
])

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
const onlineTracks = computed(() =>
  sourcesStore.sources
    .map(sourceToOnlineTrack)
    .filter(Boolean)
)

// YouTube-Playlists liegen als Marker-Quellen in hgc-sources und bekommen
// im Online-Baum den eigenen Zweig "Import" → Playlist-Ordner.
const importedYouTubePlaylists = computed(() =>
  getYoutubePlaylistMarkers(sourcesStore.sources, 'music')
)

// Normale Online-Titel ohne Playlist-Import-Einträge (Kategorien/unsorted).
const normalOnlineTracks = computed(() =>
  onlineTracks.value.filter(track => !track.importedFromPlaylist)
)

/*
 * Playlist-Ordner im normalen Online-Baum entstehen nur noch aus Kategorien
 * normaler Musik-Quellen. Importierte YouTube-Playlists stehen ausschließlich
 * im Import-Zweig (siehe `onlineFolderTree`).
 */
const onlinePlaylists = computed(() => {
  const groups = new Map()

  for (const track of normalOnlineTracks.value) {
    const title = String(track.playlistTitle || '').trim()

    if (title && !groups.has(title)) {
      groups.set(title, {
        id: title,
        title,
        playlistId: track.playlistId || ''
      })
    }
  }

  return [...groups.values()].sort((a, b) =>
    a.title.localeCompare(b.title, 'de', {
      numeric: true,
      sensitivity: 'base'
    })
  )
})

const localTracks = computed(() => store.tracks)

const selectedScope = computed(() => {
  const value = folderSelection.value

  if (value === ONLINE_FOLDERS || value?.startsWith(`${ONLINE_FOLDERS}:`) ||
    isYoutubePlaylistSelection(value)) {
    return 'online'
  }

  if (value === LOCAL_FOLDERS || value?.startsWith(`${LOCAL_FOLDERS}:`)) {
    return 'local'
  }

  return 'all'
})

const selectedFolderPath = computed(() => {
  const value = folderSelection.value

  if (!value || selectedScope.value !== 'local') {
    return ''
  }

  const prefix = `${LOCAL_FOLDERS}:`

  return value.startsWith(prefix) ? value.slice(prefix.length) : ''
})

const selectedOnlineNode = computed(() => {
  const value = folderSelection.value
  const prefix = `${ONLINE_FOLDERS}:`

  return value?.startsWith(prefix) ? value.slice(prefix.length) : ''
})

const selectedImportPlaylistId = computed(() =>
  parseYoutubePlaylistNodeId(folderSelection.value)
)

const onlineScopedTracks = computed(() => {
  if (folderSelection.value === YOUTUBE_PLAYLIST_IMPORT_NODE_ID) {
    return onlineTracks.value.filter(track =>
      Array.isArray(track.playlistIds) &&
      track.playlistIds.length > 0
    )
  }

  const importPlaylistId = selectedImportPlaylistId.value

  if (importPlaylistId) {
    return onlineTracks.value.filter(track =>
      Array.isArray(track.playlistIds) &&
      track.playlistIds.includes(importPlaylistId)
    )
  }

  const node = selectedOnlineNode.value

  if (!node) {
    return onlineTracks.value
  }

  if (node === 'unsorted') {
    return normalOnlineTracks.value.filter(track => !track.playlistTitle)
  }

  if (node.startsWith('playlist:')) {
    const playlistTitle = decodeURIComponent(node.slice('playlist:'.length))

    return normalOnlineTracks.value.filter(
      track => track.playlistTitle === playlistTitle
    )
  }

  return onlineTracks.value
})

const scopedTracks = computed(() => {
  if (selectedScope.value === 'online') {
    return onlineScopedTracks.value
  }

  if (selectedScope.value === 'local') {
    return localTracks.value
  }

  return [...localTracks.value, ...onlineTracks.value]
})

function buildFolderTree(tracks, prefix, rootId, rootLabel) {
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

      const nodeId = `${prefix}:${currentPath}`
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

const importedPlaylistTreeNodes = computed(() =>
  importedYouTubePlaylists.value.map(playlist => {
    const count = onlineTracks.value.filter(track =>
      Array.isArray(track.playlistIds) &&
      track.playlistIds.includes(playlist.playlistId)
    ).length

    return {
      id: youtubePlaylistNodeId(playlist.playlistId),
      label: playlist.title,
      count,
      children: [],
      ...(playlist.isNew ? {badge: t('youtubePlaylist.badgeNew')} : {})
    }
  })
)

const importTreeRoot = computed(() => {
  const children = importedPlaylistTreeNodes.value
  const hasNew = children.some(child => child.badge)
  const count = children.reduce((sum, child) => sum + (Number(child.count) || 0), 0)

  return {
    id: YOUTUBE_PLAYLIST_IMPORT_NODE_ID,
    label: t('youtubePlaylist.treeImport'),
    count,
    children,
    ...(hasNew ? {badge: t('youtubePlaylist.badgeNew')} : {})
  }
})

const onlineFolderTree = computed(() => {
  const tracks = onlineTracks.value
  const loose = normalOnlineTracks.value.filter(track => !track.playlistTitle)
  const root = {
    id: ONLINE_FOLDERS,
    label: t('musicLibrary.onlineLibrary'),
    count: tracks.length,
    children: []
  }

  // Import-Zweig steht immer als erster Eintrag unter Online Library.
  root.children.push(importTreeRoot.value)

  root.children.push({
    id: `${ONLINE_FOLDERS}:unsorted`,
    label: t('musicLibrary.tree.unsorted'),
    count: loose.length,
    children: []
  })

  const playlists = onlinePlaylists.value
  .map(playlist => ({
    id: `${ONLINE_FOLDERS}:playlist:${encodeURIComponent(playlist.title)}`,
    label: playlist.title,
    count: normalOnlineTracks.value.filter(
      track => track.playlistTitle === playlist.title
    ).length,
    children: []
  }))

  root.children.push(...playlists)

  return [root]
})

const localFolderTree = computed(
  () => buildFolderTree(
    localTracks.value,
    LOCAL_FOLDERS,
    LOCAL_FOLDERS,
    t('musicLibrary.localLibrary')
  )
)

const musicFolderScope = ref('all')

const musicTreeSections = computed(() => createLibraryTreeSections({
  localRoot: localFolderTree.value[0],
  onlineRoot: onlineFolderTree.value[0],
  labels: {
    all: t('musicLibrary.tree.all'),
    local: t('musicLibrary.tree.local'),
    online: t('musicLibrary.tree.online'),
    allRoot: t('musicLibrary.tree.allTracks')
  }
}))

const musicTreeHint = computed(() => (
  musicFolderScope.value === 'online' && onlineTracks.value.length === 0
    ? t('musicLibrary.tree.noOnlineSource')
    : ''
))

function syncMusicScopeFromSelection(value) {
  const selection = String(value || '')

  if (selection === ONLINE_FOLDERS ||
    selection.startsWith(`${ONLINE_FOLDERS}:`) ||
    isYoutubePlaylistSelection(selection)) {
    musicFolderScope.value = 'online'
  } else if (selection === LOCAL_FOLDERS ||
    selection.startsWith(`${LOCAL_FOLDERS}:`)) {
    musicFolderScope.value = 'local'
  } else if (selection === ALL_FOLDERS) {
    musicFolderScope.value = 'all'
  }
}


const folderOptions = computed(() => [
  {
    label: t('musicLibrary.allTracksCount', {count: store.tracks.length}),
    value: ALL_FOLDERS
  },
  {
    label: t('musicLibrary.onlineLibraryCount', {count: onlineTracks.value.length}),
    value: ONLINE_FOLDERS
  },
  {
    label: t('musicLibrary.localLibraryCount', {count: localTracks.value.length}),
    value: LOCAL_FOLDERS
  },
  {
    label: t('youtubePlaylist.treeImport'),
    value: YOUTUBE_PLAYLIST_IMPORT_NODE_ID
  },
  ...importedPlaylistTreeNodes.value.map(playlist => ({
    label: t('youtubePlaylist.optionPlaylist', {
      title: playlist.label,
      count: playlist.count
    }),
    value: playlist.id
  })),
  {
    label: t('musicLibrary.onlineUnsorted'),
    value: `${ONLINE_FOLDERS}:unsorted`
  },
  ...onlinePlaylists.value.map(playlist => ({
    label: t('musicLibrary.onlinePlaylist', {title: playlist.title}),
    value: `${ONLINE_FOLDERS}:playlist:${encodeURIComponent(playlist.title)}`
  })),
  ...store.folderPaths.map(path => ({
    label: path,
    value: `${LOCAL_FOLDERS}:${path}`
  }))
])

const folderQueueLabel = computed(() => {
  if (selectedScope.value === 'online') {
    return t('musicLibrary.onlineLibrary')
  }

  if (selectedScope.value === 'local') {
    return t('musicLibrary.localLibrary')
  }

  const path = selectedFolderPath.value

  if (!path) {
    return t('musicLibrary.tree.allTracks')
  }

  return path.split('/').pop()
})

const hasActiveFilter = computed(
  () => Boolean(
    search.value.trim() ||
    genreFilter.value ||
    tagFilter.value ||
    ratingFilter.value !== 0 ||
    selectedFolderPath.value
  )
)

const emptyMessage = computed(() => {
  if (selectedScope.value === 'online') {
    if (!onlineTracks.value.length) {
      return t('musicLibrary.noOnlineSource')
    }

    return hasActiveFilter.value
      ? t('musicLibrary.noMatches')
      : t('musicLibrary.noTracksFound')
  }

  return hasActiveFilter.value
    ? t('musicLibrary.noMatches')
    : t('musicLibrary.noTracksFound')
})

/*
 * Suche nach Bewertung: „favorite“/„Favorit“/„Lieblingssong“ meint 5/5,
 * Stern-Glyphen und „n/5“ treffen die tatsächliche Sternezahl.
 */
const FAVORITE_SEARCH_TERMS = [
  'favorite',
  'favourite',
  'favorit',
  'favoriten',
  'lieblingssong',
  'lieblingslied',
  'lieblingstitel',
  'stars',
  'sterne',
  'bewertung',
  'rating'
]

function ratingSearchTerms(track) {
  const rating = Number(track.rating) || 0

  if (rating <= 0) {
    return []
  }

  const terms = [
    `${rating}/5`,
    'stern',
    '★'.repeat(rating),
    '⭐',
    '🌟'
  ]

  if (rating >= 5) {
    terms.push(
      ...FAVORITE_SEARCH_TERMS,
      '★'.repeat(5),
      '☆'.repeat(5),
      '⭐⭐⭐⭐⭐',
      '*****'
    )
  }

  return terms
}

const musicSortOptions = computed(() => [
  {label: t('libraryFilter.sortDefault'), value: 'default'},
  {label: t('libraryFilter.sortName'), value: 'name'},
  {label: t('libraryFilter.sortDuration'), value: 'duration'},
  {label: t('libraryFilter.sortAdded'), value: 'addedAt'},
  {label: t('libraryFilter.sortArtist'), value: 'artist'},
  {label: t('libraryFilter.sortAlbum'), value: 'album'}
])

const filterSummaryCompact = computed(() => {
  const parts = []

  if (search.value.trim()) {
    parts.push(`"${search.value.trim()}"`)
  }

  if (genreFilter.value) {
    parts.push(genreFilter.value)
  }

  if (tagFilter.value) {
    parts.push(tagFilter.value)
  }

  if (ratingFilter.value === 'unrated') {
    parts.push(t('libraryFilter.ratingUnrated'))
  } else if (Number(ratingFilter.value) > 0) {
    parts.push(t('libraryFilter.ratingAtLeastShort', {
      rating: Number(ratingFilter.value)
    }))
  }

  if (selectedFolderPath.value) {
    parts.push(selectedFolderPath.value)
  }

  if (store.localOnly) {
    parts.push('Local')
  }

  if (musicSort.value !== 'default') {
    const option = musicSortOptions.value.find(item => item.value === musicSort.value)
    if (option) {
      parts.push(option.label)
    }
  }

  return parts.length > 0 ? parts.join(' · ') : t('libraryFilter.all')
})

function resetMusicFilters() {
  search.value = ''
  searchOpen.value = false
  genreFilter.value = null
  tagFilter.value = null
  ratingFilter.value = 0
  musicSort.value = 'default'
  musicSortDirection.value = 'asc'
  folderSelection.value = ALL_FOLDERS
  musicFolderScope.value = 'all'
  store.setLocalOnly(false)
}


function sortMusicTracks(tracks) {
  if (musicSort.value === 'default') {
    return tracks
  }

  const direction = musicSortDirection.value === 'desc' ? -1 : 1
  const compareText = (a, b) => String(a || '').localeCompare(
    String(b || ''),
    'de',
    {numeric: true, sensitivity: 'base'}
  )
  const compareNumber = (a, b) => (Number(a) || 0) - (Number(b) || 0)
  const comparators = {
    name: (a, b) => compareText(trackTitle(a), trackTitle(b)),
    duration: (a, b) => compareNumber(a.duration, b.duration),
    addedAt: (a, b) => compareNumber(a.addedAt, b.addedAt),
    artist: (a, b) => compareText(a.artist, b.artist),
    album: (a, b) => compareText(a.album, b.album)
  }
  const compare = comparators[musicSort.value]

  if (!compare) {
    return tracks
  }

  return [...tracks].sort((a, b) =>
    direction * (
      compare(a, b) ||
      compareText(trackTitle(a), trackTitle(b)) ||
      compareText(a.id, b.id)
    )
  )
}

const filteredTracks = computed(() => {
  const query = search.value.trim().toLowerCase()
  const folder = selectedFolderPath.value
  const genre = genreFilter.value
  const tag = tagFilter.value

  const list = scopedTracks.value.filter(track => {
    if (store.localOnly && !track.path) {
      return false
    }

    if (
      folder &&
      track.folderPath !== folder &&
      !track.folderPath.startsWith(`${folder}/`)
    ) {
      return false
    }

    if (genre) {
      const wanted = String(genre).toLowerCase()
      const trackGenres = track.genre
      .split(',')
      .map(value => value.trim().toLowerCase())

      if (!trackGenres.includes(wanted)) {
        return false
      }
    }

    if (tag && !track.tags.includes(tag)) {
      return false
    }

    if (!matchesRatingFilter(track.rating, ratingFilter.value)) {
      return false
    }

    if (query) {
      const haystack = [
        track.title,
        track.path,
        track.artist,
        track.album,
        track.genre,
        ...track.tags,
        ...ratingSearchTerms(track)
      ].join(' ').toLowerCase()

      if (!haystack.includes(query)) {
        return false
      }
    }

    return true
  })

  return sortMusicTracks(list)
})

const {
  visibleItems: visibleTracks,
  sentinelRef: musicListSentinel,
  ensureItem: ensureVisibleTrack
} = useProgressiveList(filteredTracks, {chunkSize: 40})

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

const playlistProgressiveActive = computed(() => !(
  playlistDragEnabled.value &&
  selectedPlaylist.value?.type === 'manual'
))

const renderedPlaylistTracks = computed(() => (
  playlistProgressiveActive.value
    ? visiblePlaylistTracks.value
    : playlistDragItems.value
))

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

// Sichtbare Titel-Liste (Baum/Suche/Filter/Sortierung) für Play/Shuffle.
const playableFilteredTracks = computed(
  () => filteredTracks.value.filter(track => !track.missing)
)

const activePlayableTracks = computed(() => (
  activeTab.value === 'playlists'
    ? playableSelectedPlaylistTracks.value
    : playableFilteredTracks.value
))

const canPlayActiveList = computed(() => activePlayableTracks.value.length > 0)

const activeListPlayLabel = computed(() => (
  activeTab.value === 'playlists'
    ? t('musicLibrary.playPlaylist')
    : t('musicLibrary.playTracks')
))

const activeListShuffleLabel = computed(() => (
  activeTab.value === 'playlists'
    ? t('musicLibrary.shufflePlaylist')
    : t('musicLibrary.shuffleTracks')
))

const folderPlaylistFolderOptions = computed(() => [
  {
    label: t('musicLibrary.wholeFolderOption'),
    value: ROOT_FOLDER
  },
  ...store.folderPaths.map(path => ({
    label: path,
    value: path
  }))
])

// endregion COMPUTED


// region PLAYER-FOKUS

const activePlayerAudioTrack = computed(() => {
  if (!currentTrack.value || !(isPlayerVisible.value || isPlaying.value)) {
    return null
  }

  return currentTrack.value
})

function normalizePlayerPath(value) {
  return String(value || '').replace(/\\/g, '/')
}

function resolveActiveMusicTarget() {
  const audio = activePlayerAudioTrack.value
  const musicMini = miniPlayerOpen.value &&
    miniPlayerSource.value === 'music'
    ? miniPlayerVideo.value
    : null
  const candidate = audio ?? musicMini

  if (!candidate) {
    return null
  }

  const ids = [candidate.id, candidate.sourceId].filter(Boolean)
  const path = normalizePlayerPath(candidate.path || candidate.audio?.path || '')
  const local = store.tracks.find(track => {
    if (ids.includes(track.id)) {
      return true
    }

    return Boolean(path) && normalizePlayerPath(track.path) === path
  })

  if (local) {
    return {kind: 'local', track: local}
  }

  const online = onlineTracks.value.find(track => {
    if (ids.includes(track.id)) {
      return true
    }

    if (track.sourceId && ids.includes(track.sourceId)) {
      return true
    }

    return Boolean(candidate.youtubeId) &&
      track.youtubeId === candidate.youtubeId
  })

  return online ? {kind: 'online', track: online} : null
}

function musicPlaylistContainsTrack(playlist, trackId) {
  if (!playlist || !trackId) {
    return false
  }

  if (playlist.type === 'manual') {
    return Array.isArray(playlist.trackIds) &&
      playlist.trackIds.includes(trackId)
  }

  return store.getPlaylistTracks(playlist).some(track => track.id === trackId)
}

function findMusicPlaylistForTrack(track) {
  const playlists = store.playlists.filter(playlist =>
    musicPlaylistContainsTrack(playlist, track.id)
  )

  if (!playlists.length) {
    return null
  }

  if (queueOrigin.value === 'playlists' && queueLabel.value) {
    const byName = playlists.find(playlist => playlist.name === queueLabel.value)

    if (byName) {
      return byName
    }
  }

  if (selectedPlaylistId.value) {
    const current = playlists.find(
      playlist => playlist.id === selectedPlaylistId.value
    )

    if (current) {
      return current
    }
  }

  return playlists[0]
}

function musicSectionNodes(sectionId) {
  return musicTreeSections.value.find(section => section.id === sectionId)?.nodes || []
}

function musicSectionHasNode(sectionId, nodeId) {
  return treeContainsNode(musicSectionNodes(sectionId), nodeId)
}

function localFolderCandidates(folderPath) {
  const path = normalizePlayerPath(folderPath).replace(/^\/+|\/+$/g, '')
  const parts = path.split('/').filter(Boolean)
  const candidates = []

  for (let index = parts.length; index >= 1; index -= 1) {
    candidates.push(`${LOCAL_FOLDERS}:${parts.slice(0, index).join('/')}`)
  }

  candidates.push(LOCAL_FOLDERS, ALL_FOLDERS)
  return candidates
}

function onlineFolderCandidates(track) {
  const candidates = []

  if (track?.importedFromPlaylist && track.playlistIds?.length) {
    candidates.push(youtubePlaylistNodeId(track.playlistIds[0]))
  }

  if (track?.playlistTitle) {
    candidates.push(
      `${ONLINE_FOLDERS}:playlist:${encodeURIComponent(track.playlistTitle)}`
    )
  }

  candidates.push(`${ONLINE_FOLDERS}:unsorted`, ONLINE_FOLDERS, ALL_FOLDERS)
  return candidates
}

// Auto-Jump nach dem Anlegen/Import: blockiert den aktiven-Player-Fokus,
// damit er unsere Zielzeile nicht wieder verschiebt.
let revealActive = false

async function selectMusicTreeForTrack(target) {
  const isOnline = target.kind === 'online'
  const candidates = isOnline
    ? onlineFolderCandidates(target.track)
    : localFolderCandidates(target.track.folderPath)
  const wantedSection = isOnline ? ONLINE_FOLDERS : LOCAL_FOLDERS
  let section = musicFolderScope.value

  if (![ALL_FOLDERS, LOCAL_FOLDERS, ONLINE_FOLDERS].includes(section)) {
    section = ALL_FOLDERS
  }

  let nodeId = candidates.find(candidate =>
    musicSectionHasNode(section, candidate)
  )

  if (!nodeId) {
    section = wantedSection
    nodeId = candidates.find(candidate =>
      musicSectionHasNode(section, candidate)
    )
  }

  if (!nodeId) {
    section = ALL_FOLDERS
    nodeId = candidates.find(candidate =>
      musicSectionHasNode(section, candidate)
    ) || (musicSectionHasNode(ALL_FOLDERS, ALL_FOLDERS) ? ALL_FOLDERS : '')
  }

  if (!nodeId) {
    return
  }

  const expanded = new Set(expandedFolders.value)

  if (section === ALL_FOLDERS) {
    expanded.add(ALL_FOLDERS)
  }

  expanded.add(LOCAL_FOLDERS)
  expanded.add(ONLINE_FOLDERS)
  expanded.add(YOUTUBE_PLAYLIST_IMPORT_NODE_ID)

  if (!isOnline) {
    const path = normalizePlayerPath(target.track.folderPath)
      .replace(/^\/+|\/+$/g, '')
    const parts = path.split('/').filter(Boolean)
    let current = ''

    for (const part of parts) {
      current = current ? `${current}/${part}` : part
      expanded.add(`${LOCAL_FOLDERS}:${current}`)
    }
  }

  expandedFolders.value = [...expanded]
  musicFolderScope.value = section
  await nextTick()
  folderSelection.value = nodeId
  await nextTick()
}

function autoJumpEnabled() {
  return configStore.settings.libraryListAutoJump === true
}

function musicListScrollElement(playlist = activeTab.value === 'playlists') {
  const selector = playlist ? '.music-library__playlists' : '.music-library__track-scroll'
  return rootEl.value?.querySelector?.(selector) ?? null
}

async function scrollMusicListToTop({playlist = activeTab.value === 'playlists'} = {}) {
  await nextTick()
  return scrollLibraryListToTop(musicListScrollElement(playlist))
}

async function scrollMusicTrackRow(trackId, {playlist = false, force = false} = {}) {
  if (!force && !autoJumpEnabled()) {
    return scrollMusicListToTop({playlist})
  }

  await nextTick()

  if (playlist) {
    ensureVisiblePlaylistTrack(item => item.id === trackId)
  } else {
    ensureVisibleTrack(item => item.id === trackId)
  }

  await nextTick()

  const root = rootEl.value
  const scope = playlist ? '.music-library__playlists' : '.music-library__track-scroll'
  const row = root?.querySelector?.(
    `${scope} [data-music-track-id="${cssEscape(trackId)}"]`
  )

  return scrollLibraryRowIntoView(row)
}

async function revealAddedOnlineTrack(track) {
  if (!track?.id) {
    return false
  }

  if (!autoJumpEnabled()) {
    return scrollMusicListToTop()
  }

  revealActive = true

  try {
    if (activeTab.value !== 'tracks') {
      activeTab.value = 'tracks'
      await nextTick()
    }

    // Online-Einträge sind im Lokal-only-Filter immer ausgeblendet.
    if (store.localOnly) {
      store.setLocalOnly(false)
    }

    // Blockierende Suche/Filter nur lösen, wenn sie den neuen Eintrag ausblenden.
    const query = search.value.trim().toLowerCase()

    if (query) {
      const haystack = [
        track.title,
        track.artist,
        track.genre,
        ...(track.tags || [])
      ].join(' ').toLowerCase()

      if (!haystack.includes(query)) {
        search.value = ''
        searchOpen.value = false
      }
    }

    if (genreFilter.value) {
      const wanted = String(genreFilter.value).toLowerCase()
      const genres = String(track.genre || '')
        .split(',')
        .map(value => value.trim().toLowerCase())

      if (!genres.includes(wanted)) {
        genreFilter.value = null
      }
    }

    if (tagFilter.value && !(track.tags || []).includes(tagFilter.value)) {
      tagFilter.value = null
    }

    await selectMusicTreeForTrack({kind: 'online', track})
    return await scrollMusicTrackRow(track.id)
  } catch (error) {
    console.warn('[Music] Auto-Jump zur neuen Zeile fehlgeschlagen:', error)
    return false
  } finally {
    await nextTick()
    revealActive = false
  }
}

async function focusActiveMusicPlayer({entry = false} = {}) {
  if (!autoJumpEnabled()) {
    return scrollMusicListToTop()
  }

  const target = resolveActiveMusicTarget()

  if (!target) {
    return false
  }

  const trackId = target.track.id

  if (entry) {
    const playlist = findMusicPlaylistForTrack(target.track)
    const preferPlaylist = Boolean(playlist) && (
      queueOrigin.value === 'playlists' ||
      activeTab.value === 'playlists'
    )

    if (preferPlaylist) {
      activeTab.value = 'playlists'
      selectedPlaylistId.value = playlist.id
      await nextTick()
      await nextTick()
      return scrollMusicTrackRow(trackId, {playlist: true})
    }

    if (activeTab.value === 'playlists') {
      activeTab.value = 'tracks'
      await nextTick()
    }

    await selectMusicTreeForTrack(target)
    return scrollMusicTrackRow(trackId)
  }

  if (activeTab.value === 'playlists') {
    if (
      !selectedPlaylist.value ||
      !musicPlaylistContainsTrack(selectedPlaylist.value, trackId)
    ) {
      return false
    }

    return scrollMusicTrackRow(trackId, {playlist: true})
  }

  if (!filteredTracks.value.some(track => track.id === trackId)) {
    return false
  }

  return scrollMusicTrackRow(trackId)
}

function findLibraryRouteTrack(refId) {
  if (!refId) {
    return null
  }

  const wantedPath = normalizePlayerPath(refId)
  const local = store.tracks.find(track => (
    track.id === refId ||
    (track.path && normalizePlayerPath(track.path) === wantedPath)
  ))

  if (local) {
    return {kind: 'local', track: local}
  }

  const online = onlineTracks.value.find(track => (
    [track.id, track.sourceId, track.youtubeId]
      .filter(Boolean)
      .includes(refId)
  ))

  return online ? {kind: 'online', track: online} : null
}

let routeTargetOpenedAt = 0

/*
 * Einmalige Query-Ziele aus dem Player („In Bibliothek öffnen“):
 *   ?tab=playlists&playlist=<id> → Playlist-Detail öffnen
 *   ?track=<id> → Tracks-Tab, passenden Ordner/Online-Bereich wählen und
 *                 die Zeile in der ganzen Liste zeigen
 * Query wird danach entfernt, damit ein erneuter Klick wieder auslöst und
 * die URL sauber bleibt. Filter, die die Liste verstecken würden, fallen.
 */
async function applyLibraryRouteTarget() {
  const playlistId = typeof route.query.playlist === 'string'
    ? route.query.playlist
    : ''
  const trackRef = typeof route.query.track === 'string'
    ? route.query.track
    : ''

  if (!playlistId && !trackRef) {
    return
  }

  if (!store.isLoaded) {
    return
  }

  const playlist = playlistId
    ? store.playlists.find(item => item.id === playlistId) || null
    : null
  const target = trackRef ? findLibraryRouteTrack(trackRef) : null

  // Online-Quellen evtl. noch nicht geladen → Query stehen lassen.
  if (trackRef && !playlist && !target && !sourcesStore.sources.length) {
    return
  }

  const query = {...route.query}
  delete query.playlist
  delete query.track
  void router.replace({path: route.path, query})

  search.value = ''
  genreFilter.value = null
  tagFilter.value = null
  ratingFilter.value = 0

  if (store.localOnly) {
    store.setLocalOnly(false)
  }

  if (playlist) {
    routeTargetOpenedAt = Date.now()
    activeTab.value = 'playlists'
    selectedPlaylistId.value = playlist.id
    await nextTick()
    await nextTick()
    await scrollMusicListToTop({playlist: true})
    return
  }

  if (!target) {
    return
  }

  routeTargetOpenedAt = Date.now()
  activeTab.value = 'tracks'
  await nextTick()
  await selectMusicTreeForTrack(target)
  await scrollMusicTrackRow(target.track.id, {force: true})
}

// region LIFECYCLE

let metaScopeRuleApplied = false
let metaFolderRuleScope = ''

function clearMetadataPriorityRules() {
  libraryLoadingService.clearScopePriority(MUSIC_META_SCOPE_PREFIX, {
    prefix: true,
    id: metaScopeRuleId
  })

  if (metaFolderRuleScope) {
    libraryLoadingService.clearScopePriority(metaFolderRuleScope, {
      prefix: true,
      id: metaScopeRuleId
    })
  }

  metaScopeRuleApplied = false
  metaFolderRuleScope = ''
}

function applyMetadataPriorityRules() {
  if (!props.active) {
    if (metaScopeRuleApplied || metaFolderRuleScope) {
      clearMetadataPriorityRules()
    }

    return
  }

  libraryLoadingService.setScopePriority(
    MUSIC_META_SCOPE_PREFIX,
    LOAD_PRIORITY.current,
    {prefix: true, id: metaScopeRuleId}
  )
  metaScopeRuleApplied = true

  const folder = activeTab.value === 'tracks'
    ? selectedFolderPath.value
    : ''
  const nextFolderScope = folder
    ? `${MUSIC_META_SCOPE_PREFIX}${folder.replace(/\/+$/, '')}/`
    : ''

  if (metaFolderRuleScope && metaFolderRuleScope !== nextFolderScope) {
    libraryLoadingService.clearScopePriority(metaFolderRuleScope, {
      prefix: true,
      id: metaScopeRuleId
    })
    metaFolderRuleScope = ''
  }

  if (nextFolderScope) {
    libraryLoadingService.setScopePriority(
      nextFolderScope,
      LOAD_PRIORITY.prefetch,
      {prefix: true, id: metaScopeRuleId}
    )
    metaFolderRuleScope = nextFolderScope
  }
}

watch(
  [() => props.active, activeTab, selectedFolderPath],
  applyMetadataPriorityRules,
  {immediate: true}
)

/*
 * Cover-Prefetch-Fenster (21.12.2026): Früher ging die komplette gefilterte
 * Liste (bis ~11.000 Titel) an den Service – jeder Aufruf legte tausende Jobs
 * an, die trimTrackThumbEntries sofort wieder wegwarf. Jetzt wird nur ein
 * kleines Fenster um die sichtbaren Zeilen vorausgeladen:
 * - Start: erste sichtbare Zeile minus kleinem Vorlauf (8)
 * - Ende: letzte sichtbare Zeile + nächster Progressiv-Chunk (40), mind. 80,
 *   hart auf 120 Einträge begrenzt
 * - sichtbare Zeile = DOM-Zeile mit `data-music-track-id` im aktuellen
 *   Scrollcontainer; ohne DOM (Tests/SSR) die ersten 80 Einträge.
 * - Scrollen verschiebt das Fenster (Debounce 250 ms, überlappende Prefetch-
 *   Jobs bleiben stehen); Filter-/Sortier-/Baum-/Tab-/Playlist-Wechsel und
 *   `props.active` aus stornieren alle wartenden Prefetch-Jobs und planen neu.
 */
const COVER_PREFETCH_CHUNK = 40
const COVER_PREFETCH_MIN = 80
const COVER_PREFETCH_MAX = 120
const COVER_PREFETCH_BACK = 8
const COVER_PREFETCH_DELAY_MS = 250

const coverPrefetchSource = computed(() => {
  if (!props.active) {
    return []
  }

  return activeTab.value === 'playlists'
    ? selectedPlaylistTracks.value
    : filteredTracks.value
})

// Indexbereich der Zeilen, die aktuell im Scrollcontainer sichtbar sind.
function visibleCoverRowRange(playlist) {
  const scope = playlist
    ? '.music-library__playlists'
    : '.music-library__track-scroll'
  const container = rootEl.value?.querySelector?.(scope)

  if (!container?.getBoundingClientRect) {
    return null
  }

  const rows = container.querySelectorAll('[data-music-track-id]')

  if (!rows.length) {
    return null
  }

  const view = container.getBoundingClientRect()
  let first = -1
  let last = -1
  let nearest = 0

  for (let index = 0; index < rows.length; index += 1) {
    const rect = rows[index].getBoundingClientRect()

    if (rect.bottom >= view.top && rect.top <= view.bottom) {
      if (first < 0) {
        first = index
      }

      last = index
      continue
    }

    if (first >= 0 && rect.top > view.bottom) {
      break
    }

    if (rect.bottom <= view.top) {
      nearest = index
    } else if (rect.top > view.bottom && first < 0) {
      break
    }
  }

  if (first >= 0) {
    return {first, last}
  }

  // Keine Zeile im Viewport (Übergang/leerer Bereich): nächstgelegene Zeile.
  return {first: Math.max(0, nearest), last: Math.max(0, nearest)}
}

function coverPrefetchWindow() {
  const source = coverPrefetchSource.value
  const total = source.length

  if (!total) {
    return {tracks: [], keys: [], signature: ''}
  }

  const range = visibleCoverRowRange(activeTab.value === 'playlists')
  let first = range ? range.first : 0
  let last = range ? range.last : first

  // DOM kann einem Listen-Update kurz hinterherhängen.
  first = Math.max(0, Math.min(total - 1, first))
  last = Math.max(first, Math.min(total - 1, last))

  const start = Math.max(0, first - COVER_PREFETCH_BACK)
  const end = Math.min(
    total,
    start + COVER_PREFETCH_MAX,
    Math.max(
      start + COVER_PREFETCH_MIN,
      last + 1 + COVER_PREFETCH_CHUNK
    )
  )

  const tracks = []
  const keys = []

  for (let index = start; index < end; index += 1) {
    const track = source[index]

    if (!track?.path || track.missing) {
      continue
    }

    tracks.push(track)
    keys.push(String(track.path))
  }

  return {tracks, keys, signature: keys.join('\u0000')}
}

let coverPrefetchTimer = null
let coverPrefetchScheduled = false
let coverPrefetchResetPending = false
let coverPrefetchSignature = ''
let coverScrollEl = null

function syncTrackCoverPrefetch({reset = false} = {}) {
  const window = coverPrefetchWindow()

  if (!window.tracks.length) {
    if (coverPrefetchScheduled) {
      cancelPrefetchedTrackCovers()
    }

    coverPrefetchScheduled = false
    coverPrefetchSignature = ''
    return
  }

  if (!reset && coverPrefetchScheduled &&
    window.signature === coverPrefetchSignature) {
    return
  }

  if (reset) {
    cancelPrefetchedTrackCovers()
  } else {
    // Scrollen: Jobs im neuen Fenster behalten, nur veraltete stornieren.
    cancelPrefetchedTrackCovers(window.keys)
  }

  coverPrefetchScheduled = true
  coverPrefetchSignature = window.signature
  void prefetchTrackCoverThumbs(window.tracks)
}

function scheduleTrackCoverPrefetch({reset = false} = {}) {
  if (reset) {
    coverPrefetchResetPending = true
  }

  if (coverPrefetchTimer !== null) {
    clearTimeout(coverPrefetchTimer)
  }

  coverPrefetchTimer = setTimeout(() => {
    coverPrefetchTimer = null
    const shouldReset = coverPrefetchResetPending
    coverPrefetchResetPending = false
    syncTrackCoverPrefetch({reset: shouldReset})
  }, COVER_PREFETCH_DELAY_MS)
}

function handleMusicListScroll(event) {
  const target = event?.target
  const isTrackScroll = target?.classList?.contains?.('music-library__track-scroll')
  const isPlaylistScroll = target?.classList?.contains?.('music-library__playlists')

  if (!isTrackScroll && !isPlaylistScroll) {
    return
  }

  scheduleTrackCoverPrefetch()
}

watch(
  [
    () => props.active,
    activeTab,
    folderSelection,
    musicFolderScope,
    selectedFolderPath,
    selectedPlaylistId,
    search,
    genreFilter,
    tagFilter,
    ratingFilter,
    () => store.localOnly,
    musicSort,
    musicSortDirection,
    () => filteredTracks.value.length,
    () => selectedPlaylistTracks.value.length
  ],
  () => scheduleTrackCoverPrefetch({reset: true}),
  {immediate: true}
)

onMounted(() => {
  coverScrollEl = rootEl.value
  coverScrollEl?.addEventListener?.('scroll', handleMusicListScroll, {
    capture: true,
    passive: true
  })
})

onBeforeUnmount(() => {
  clearMetadataPriorityRules()

  coverScrollEl?.removeEventListener?.('scroll', handleMusicListScroll, {
    capture: true
  })
  coverScrollEl = null

  if (coverPrefetchTimer !== null) {
    clearTimeout(coverPrefetchTimer)
    coverPrefetchTimer = null
  }

  if (coverPrefetchScheduled) {
    cancelPrefetchedTrackCovers()
    coverPrefetchScheduled = false
  }

  coverPrefetchResetPending = false
  coverPrefetchSignature = ''
})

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

    activeTab.value = route.query.tab === 'playlists'
      ? 'playlists'
      : route.query.tab === 'tracks'
        ? 'tracks'
        : configStore.settings.musicLibraryTab
    selectedPlaylistId.value = null
    folderPlaylistDialogVisible.value = false
    folderSelection.value = ALL_FOLDERS
    musicFolderScope.value = 'all'
    refreshOnOpen()
  },
  {immediate: true}
)

// Bereits offene Bibliothek: Filter-/Baum-/Tab-Wechsel springen nur,
// wenn der aktive Player-Eintrag in der aktuellen Ansicht sichtbar ist.
watch(
  () => [
    search.value,
    genreFilter.value,
    tagFilter.value,
    store.localOnly,
    musicSort.value,
    musicSortDirection.value,
    folderSelection.value,
    musicFolderScope.value,
    activeTab.value,
    selectedPlaylistId.value,
    configStore.settings.libraryListAutoJump
  ],
  async () => {
    if (revealActive || !props.active || !store.isLoaded) {
      return
    }

    await nextTick()

    if (revealActive) {
      return
    }

    await focusActiveMusicPlayer({entry: false})
  }
)

// Direkt-Link aus dem Player: „Playlist-Bibliothek öffnen“ → Playlists-Tab.
watch(
  () => route.query.tab,
  tab => {
    activeTab.value = tab === 'playlists'
      ? 'playlists'
      : tab === 'tracks'
        ? 'tracks'
        : configStore.settings.musicLibraryTab
  }
)

// Tab-Wechsel auf der Seite in die URL spiegeln (Button-Farben im Player)
// und pro Gerät merken (hgc-config, kein Sync).
watch(activeTab, tab => {
  const persisted = tab === 'playlists' ? 'playlists' : 'tracks'

  if (configStore.settings.musicLibraryTab !== persisted) {
    configStore.settings.musicLibraryTab = persisted
    configStore.saveStore?.()
  }

  if (props.showTitle) {
    return
  }

  if (!route.path.startsWith('/music-library') &&
    !route.path.startsWith('/musiclibrary')) {
    return
  }

  const next = tab === 'playlists' ? 'playlists' : null
  const current = route.query.tab === 'playlists' ? 'playlists' : null

  if (next === current) {
    return
  }

  const query = {...route.query}

  if (next) {
    query.tab = next
  } else {
    delete query.tab
  }

  router.replace({ query })
})

/*
 * Letzte Playlist nach dem Store-Load wieder öffnen. Der Watcher steht
 * bewusst hinter dem `active`-Reset, damit er auf der Seite gewinnt.
 */
let lastPlaylistRestored = false

watch(
  () => [store.isLoaded, store.playlists.length],
  () => {
    if (lastPlaylistRestored || !store.isLoaded) {
      return
    }

    lastPlaylistRestored = true

    const id = configStore.settings.musicLastPlaylistId

    if (!id || selectedPlaylistId.value) {
      return
    }

    const playlist = store.playlists.find(item => item.id === id)

    if (playlist) {
      selectedPlaylistId.value = id
    }
  },
  {immediate: true}
)

watch(
  [
    () => props.active,
    () => store.isLoaded,
    () => sourcesStore.sources.length,
    () => route.query.playlist,
    () => route.query.track
  ],
  () => {
    if (!props.active) {
      return
    }

    void applyLibraryRouteTarget()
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
  await Promise.all([
    store.loadStore(),
    sourcesStore.loadStore()
  ])

  await nextTick()

  await applyLibraryRouteTarget()

  const openedFromRouteTarget = (
    routeTargetOpenedAt > 0 && Date.now() - routeTargetOpenedAt < 1500
  )

  if (openedFromRouteTarget) {
    routeTargetOpenedAt = 0
  } else if (props.active) {
    await focusActiveMusicPlayer({entry: true})
  }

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
  } else {
    void store.resumePendingMetadata().catch(() => {})
  }
}

watch(
  () => store.syncIssue,
  issue => {
    if (issue) {
      notifySyncIssue()
    }
  }
)

// endregion LIFECYCLE


// region FUNCTIONS

// Aktive Tracks in allen sichtbaren/laufenden Audio-Playern (Main + Extra-
// Layer). Wird ein Player per X beendet, verschwindet seine Markierung; bei
// mehreren Playern bleiben die Tracks der übrigen Player markiert.
const activeTrackList = computed(() => {
  const list = []

  if ((isPlayerVisible.value || isPlaying.value) && currentTrack.value) {
    list.push(currentTrack.value)
  }

  for (const layer of audioPlayerLayers.value) {
    const controller = layer.controller

    if (
      (controller?.isPlayerVisible?.value || controller?.isPlaying?.value) &&
      controller?.currentTrack?.value
    ) {
      list.push(controller.currentTrack.value)
    }
  }

  return list
})

function isCurrent(track) {
  if (!track) {
    return false
  }

  return activeTrackList.value.some(item => (
    item === track ||
    (item.id && item.id === track.id) ||
    (item.path && track.path && item.path === track.path)
  ))
}

/**
 * Startet eine Library-Queue im Einzelmodus (Haupt-Player ersetzt) oder im
 * Multi-Modus als neuen, zusätzlichen Audio-Layer.
 */
function startLibraryQueue(playable, index, label, origin) {
  if (multiPlayerMode.value) {
    // Der erste Main-Player bleibt unangetastet und läuft weiter. Neue Titel
    // starten als eigene Layer darüber; nur wenn noch kein sichtbarer Main
    // existiert, übernimmt ihn der erste Start.
    if (!currentTrack.value || !isPlayerVisible.value) {
      playQueue(playable, index, label, origin)
      focusPlayer()
      return
    }

    const spawned = spawnAudioLayer({
      tracks: playable,
      startIndex: index,
      label,
      origin
    })

    if (!spawned) {
      Notify.create({
        type: 'warning',
        message: t('libraryPlayerMode.maxPlayers', {count: maxAudioLayers})
      })
    }

    return
  }

  playQueue(playable, index, label, origin)
  focusPlayer()
}

function playTrack(track) {
  if (track.missing) {
    return
  }

  const playable = playableFilteredTracks.value
  const index = playable.findIndex(item => item.id === track.id)

  if (index === -1) {
    return
  }

  startLibraryQueue(playable, index, folderQueueLabel.value, 'tracks')
}

function openPlaylist(id) {
  selectedPlaylistId.value = id
}

function playlistTypeLabel(playlist) {
  if (playlist.type === 'folder') {
    return t('musicLibrary.typeFolderLinked')
  }

  if (playlist.origin === 'folder') {
    return t('musicLibrary.typeFolderCopy')
  }

  return t('musicLibrary.typeManual')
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
        label: t('global.label.ok'),
        color: 'primary',
        flat: true
      }
    })
    .onOk(value => resolve(String(value || '').trim()))
    .onCancel(() => resolve(null))
    .onDismiss(() => resolve(null))
  })
}

function updateTrackRating(track, value) {
  const nextRating = Math.min(5, Math.max(0, Math.round(Number(value) || 0)))

  store.setTrackRating(track.id, nextRating)

  if (!isOnlineTrack(track)) {
    void autoWriteAudioRating(track, nextRating)
  }
}

// Klick auf den aktiven Stern löscht die Bewertung (Toggle).
function setTrackRating(track, stars) {
  updateTrackRating(track, track.rating === stars ? 0 : stars)
}

// Klick-Favorit in der Zeile: 0 % ↔ 100 % (5 Sterne); 1–4 über
// Halten/Ziehen nach links im MusicRatingStar-Menü.
// Feine Abstufungen bleiben zusätzlich im 3-Punkte-Menü.

// region ONLINE LIBRARY

function addOnlineEntry(payload = {}, meta = {}) {
  const youtubeId = extractYouTubeId(payload.youtubeUrl)

  if (!youtubeId) {
    meta.done?.(false)
    return
  }

  const startTime = extractYouTubeStartTime(payload.youtubeUrl)
  const existing = sourcesStore.findSourceByExternalId(
    'music',
    'youtube',
    youtubeId
  )
  let source = existing

  if (existing && isMusicSource(existing)) {
    Notify.create({
      type: 'info',
      message: t('musicLibrary.videoAlreadyOnline')
    })
  } else {
    const title = String(payload.title || '').trim() || `YouTube ${youtubeId}`
    const rating = Math.min(
      5,
      Math.max(0, Math.round(Number(payload.rating) || 0))
    )

    source = sourcesStore.addSource({
      name: title,
      url: youtubeWatchUrl(youtubeId, startTime),
      kind: 'music',
      provider: 'youtube',
      externalId: youtubeId,
      category: '',
      tags: Array.isArray(payload.tags) ? payload.tags : [],
      libraryMeta: {
        isPlaylist: false,
        startTime,
        artist: String(payload.artist || '').trim(),
        genre: String(payload.genre || '').trim(),
        comment: String(payload.comment || '').trim(),
        rating
      }
    })

    Notify.create({
      type: 'positive',
      message: t('musicLibrary.videoAddedOnline')
    })
  }

  editTrackDialogOpen.value = false
  meta.done?.(true)

  const track = source ? sourceToOnlineTrack(source) : null

  if (track) {
    void revealAddedOnlineTrack(track)
  }
}

function removeOnlineEntry(entry) {
  const sourceId = entry?.sourceId || entry?.id

  if (sourceId) {
    sourcesStore.deleteSource(sourceId)
  }
}

/** Bibliothek/Playlist → Wiedergabeliste (ans Ende oder als Nächstes). */
function addTrackToQueue(track, options = {}) {
  if (!track || track.missing) {
    return
  }

  if (addToQueue(track, options)) {
    Notify.create({
      type: 'positive',
      message: options.playNext
        ? t('musicLibrary.queuedNext')
        : t('musicLibrary.queuedEnd')
    })
  }
}

function playOnlineEntry(entry) {
  // YouTube liefert kein reines Audio – das Video übernimmt im Mini-Player,
  // sonst bliebe der Track stumm (kein `<audio>`-Element beteiligt).
  // Bewusst kein Redirect auf /music: der Mini spielt hier weiter.
  pausePlayback()
  loadQueue([entry], t('musicLibrary.onlineLibrary'), 'tracks')
  openMiniPlayer(entry, {autoplay: true, source: 'music'})

  if (props.showClose) {
    emit('close')
  }
}

function isOnlineTrack(track) {
  return Boolean(track?.youtubeId) ||
    (!track?.path && Boolean(track?.video))
}

function openYouTubePlaylistImport() {
  youtubePlaylistImportOpen.value = true
}

function onYouTubePlaylistImported(result = {}) {
  const added = Number(result.addedCount) || 0

  Notify.create({
    type: 'positive',
    message: added
      ? t('youtubePlaylist.importedCount', {count: added})
      : (result.created
        ? t('youtubePlaylist.importedNone')
        : t('youtubePlaylist.alreadyImported'))
  })

  // Import-Zweig aufklappen, damit der neue Playlist-Ordner samt Badge sichtbar ist.
  const expanded = new Set(expandedFolders.value)
  expanded.add(ONLINE_FOLDERS)
  expanded.add(YOUTUBE_PLAYLIST_IMPORT_NODE_ID)
  expandedFolders.value = [...expanded]
}

function addTrackToPlaylist(track, playlist) {
  store.addTracksToPlaylist(playlist.id, [track.id])

  Notify.create({
    type: 'positive',
    message: t('musicLibrary.addedToPlaylist', {name: playlist.name})
  })
}

async function addTrackToNewPlaylist(track) {
  const name = await promptText(t('musicLibrary.newPlaylistPrompt'))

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
  const name = await promptText(t('musicLibrary.newPlaylistPrompt'))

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
  const name = await promptText(t('musicLibrary.renamePlaylistTitle'), playlist.name)

  if (!name) {
    return
  }

  store.updatePlaylist(playlist.id, {name})
}

function deletePlaylist(playlist) {
  $q.dialog({
    title: t('musicLibrary.deletePlaylistTitle'),
    message: t('musicLibrary.deletePlaylistMessage', {name: playlist.name}),
    cancel: true,
    persistent: true,
    ok: {
      label: t('global.label.delete'),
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
    ? t('musicLibrary.missingOne')
    : t('musicLibrary.missingMany', {count})

  $q.dialog({
    title: t('musicLibrary.removeMissingTitle'),
    message: t('musicLibrary.removeMissingMessage', {label}),
    cancel: true,
    persistent: true,
    ok: {
      label: t('musicLibrary.remove'),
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
      message: t('musicLibrary.noTracksInFolder')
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

  startLibraryQueue(playable, 0, selectedPlaylist.value.name, 'playlists')
}

function shuffledCopy(items) {
  const playable = [...items]

  for (let i = playable.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const current = playable[i]

    playable[i] = playable[j]
    playable[j] = current
  }

  return playable
}

/**
 * Wie `playSelectedPlaylist`, aber in zufälliger Reihenfolge (Fisher-Yates
 * auf einer Kopie – die Playlist selbst bleibt unangetastet).
 */
function playSelectedPlaylistShuffled() {
  if (!selectedPlaylist.value) {
    return
  }

  const playable = shuffledCopy(playableSelectedPlaylistTracks.value)

  if (!playable.length) {
    return
  }

  startLibraryQueue(playable, 0, selectedPlaylist.value.name, 'playlists')
}

// Tab-Leiste: spielt die aktive Liste (Playlist-Detail oder sichtbare Titel).
function playActiveList() {
  if (activeTab.value === 'playlists') {
    playSelectedPlaylist()
    return
  }

  const playable = playableFilteredTracks.value

  if (!playable.length) {
    return
  }

  startLibraryQueue(playable, 0, folderQueueLabel.value, 'tracks')
}

function playActiveListShuffled() {
  if (activeTab.value === 'playlists') {
    playSelectedPlaylistShuffled()
    return
  }

  const playable = shuffledCopy(playableFilteredTracks.value)

  if (!playable.length) {
    return
  }

  startLibraryQueue(playable, 0, folderQueueLabel.value, 'tracks')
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

  startLibraryQueue(playable, index, selectedPlaylist.value.name, 'playlists')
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

.music-library__sync-status {
  flex: 0 0 auto;
  gap: 6px;
  min-width: 0;
  padding: 4px 8px 4px 14px;
  font-size: 12px;
  line-height: 1.2;
}

.music-library__body {
  flex: 1 1 auto;
  min-height: 0;
}

.music-library__tracks {
  align-items: stretch;
}

/* Tabs links, Play/Shuffle rechts auf derselben Zeile */
/*
 * Ziehbarer Trenner zwischen Ordnerbaum und Songliste. Die sichtbare Linie
 * ist ein q-separator, die Trefferfläche ist 9 px breit (Maus/Touch).
 */
.music-library__resizer {
  flex: none;
  display: flex;
  align-self: stretch;
  justify-content: center;
  width: 12px;
  cursor: col-resize;
  touch-action: none;
  outline: none;
}

.music-library__resizer .q-separator {
  width: 2px;
  height: 100%;
  background: rgba(0, 0, 0, 0.06);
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

/* „Bewertung“ links, Sterne rechts – eine Zeile. */
.music-library__rating-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;

  min-height: 32px;
  padding: 2px 8px 2px 16px;
}

.music-library__rating-label {
  font-size: 12px;
  line-height: 32px;
  white-space: nowrap;
}

.music-library__rating-side {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
}

.music-library__rating-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
}

.music-library__rating-file {
  padding: 0 16px 4px;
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

/* Kleiner runder + direkt am Online-Library-Knoten, ohne die Zeile zu erhöhen. */
.music-library__online-add {
  flex: 0 0 auto;
  margin-left: 3px;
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
  padding: 0;
}

.music-library__track-scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
}

/*
 * Standard-Ansicht (4 Zeilen): Die Side-Sektionen rechts (File-Link, Badge,
 * Bewertung, Menü) oben bündig statt vertikal mittig (Quasar setzt auf
 * `q-item__section` `justify-center`; nur die rechte Titelliste).
 */
.music-library__track-scroll :deep(.library-list--standard .music-library__item > .q-item__section--side:not(.thumbnail-wrapper)) {
  justify-content: center !important;
  align-items: center;
  padding: 4px;
}

/*
 * 2-pro-Zeile: gleich breite Spalten, Separatoren als Rasterlinien statt
 * Quasars `q-list--separator` (deshalb wird `separator` dann abgeschaltet).
 */
.music-library__track-scroll :deep(.library-list--two-col) {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-content: start;
}

.music-library__track-scroll :deep(.library-list--two-col > .q-item-type) {
  min-width: 0;
  /* Beide Zellen gleich gepolstert, damit die Thumbnails symmetrisch zur
     Mittellinie stehen (links gespiegelt, rechts normal). */
  padding-right: 16px;
  padding-left: 16px;
  border-top: 1px solid color-mix(in srgb, currentColor 2.5%, transparent);
}

.music-library__track-scroll :deep(.library-list--two-col > .q-item-type:nth-child(-n+2)) {
  border-top: 0;
}

.music-library__track-scroll :deep(.library-list--two-col > .q-item-type:nth-child(even)) {
  border-left: 1px solid color-mix(in srgb, currentColor 2.5%, transparent);
}

.music-library__track-scroll :deep(.library-list--two-col > .library-list-sentinel) {
  grid-column: 1 / -1;
}

/* Thumbnail proportional zur Listengesamtbreite (wie in der Einzelspalte),
   damit es in der 2er-Ansicht genauso hoch bleibt statt zu schrumpfen. */
.music-library__track-scroll :deep(.library-list--two-col .thumbnail-wrapper) {
  width: min(16.666cqw, 200px);
  max-width: 16.666cqw;
}

/* Spiegel-Modus: linke Spalte horizontal gespiegelt (Thumb rechts,
   Text rechtsbündig, Side-Sektionen links); rechte Spalte bleibt normal. */
.music-library__track-scroll :deep(.library-list--two-col > .music-library__item--mirror) {
  flex-direction: row-reverse;
}

.music-library__track-scroll :deep(.library-list--two-col > .music-library__item--mirror > .q-item__section--main) {
  align-items: flex-end;
  text-align: right;
}

.music-library__track-scroll :deep(.library-list--two-col > .music-library__item--mirror > .q-item__section--side:not(.thumbnail-wrapper)) {
  align-items: center;
  justify-content: center !important;
  padding: 4px;
}

.music-library__track-scroll :deep(.library-list--two-col > .music-library__item--mirror > .thumbnail-wrapper) {
  padding-right: 0;
  padding-left: 12px;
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
  background: color-mix(in srgb, var(--q-primary) 14%, transparent);
}

.music-library__item-title--active {
  color: var(--q-primary);
  font-weight: 600;
}
</style>

