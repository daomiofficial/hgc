<template>
  <!-- TOOLBAR: Reconnect in einer Zeile (nur wenn relevant) -->
  <LibraryToolbarRow
    v-if="needsDirectoryPermission"
    class="video-library__toolbar"
  >
    <template #actions>
      <!-- BUTTON: RECONNECT FOLDER -->
      <BtnWrapper
        v-if="needsDirectoryPermission"
        icon="mdi-folder-open-outline"
        color="accent"
        background="color-mix(in srgb, var(--q-accent) 16%, transparent)"
        :size="36"
        icon-size="20px"
        :label="$q.screen.lt.sm ? '' : $t('videoLibrary.reconnectFolder')"
        :aria-label="$q.screen.lt.sm ? $t('videoLibrary.reconnectFolder') : undefined"
        @click="reconnectLocalFolder"
      >
        <q-tooltip>
          {{ $t('videoLibrary.reconnectTooltip') }}
        </q-tooltip>
      </BtnWrapper>
    </template>
  </LibraryToolbarRow>

  <q-separator
    v-if="needsDirectoryPermission"
    class="library-separator"
  />

  <div
    v-if="!savedDirectoryHandle"
    class="library-toolbar-connect"
  >
    <ConnectFolderDialog
      :label="$t('videoLibrary.noLocalFolder')"
      :cta="$t('videoLibrary.connectFolder')"
      :supported="supportsFileSystemAccess"
      :unsupported-label="$t('videoLibrary.folderUnsupported')"
      @connect="connectLocalFolder"
    />
  </div>

  <!-- Trennlinie: Header-Zeile ↔ Tab-/Aktionszeile -->
  <q-separator class="library-separator" />

  <!-- TABS: Videos / Playlists -->
  <LibraryToolbar v-model="activeTab" :tabs="videoTabs">
    <template #actions>
      <LibraryPlayerModeToggle
        v-model="multiPlayerMode"
        mode="video"
      />

      <!-- MENU: ADDITIONAL ACTIONS -->
      <LibraryMoreActionsMenu
        show-import
        @import="openYouTubePlaylistImport"
      >
        <template #before>
          <q-item
            v-if="savedDirectoryHandle && !needsDirectoryPermission"
            clickable
            v-close-popup
            @click="findMissingYouTubeIds"
          >
            <q-item-section avatar>
              <q-icon name="download" />
            </q-item-section>

            <q-item-section>
              {{ $t('videoLibrary.missing.title') }}
            </q-item-section>
          </q-item>
        </template>
      </LibraryMoreActionsMenu>

      <LibraryViewMenu
        :view="listView"
        :two-per-row="twoPerRow"
        :mirror-left-column="mirrorLeftColumn"
        :info-centered="infoCentered"
        :auto-jump="autoJump"
        show-local-badge-style
        :local-badge-icon="localBadgeIcon"
        @update:view="setListView"
        @update:two-per-row="twoPerRow = $event"
        @update:mirror-left-column="mirrorLeftColumn = $event"
        @update:info-centered="infoCentered = $event"
        @update:auto-jump="autoJump = $event"
        @update:local-badge-icon="localBadgeIcon = $event"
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

  <!-- FILTERS -->
  <q-separator v-if="activeTab === 'videos'" class="library-separator" />

  <LibraryFilterSection
    v-if="activeTab === 'videos'"
    v-model:expanded="filtersExpanded"
    :summary="filterSummaryCompact"
    show-local-only
    :local-only="storeVideoLibrary.localVideosOnly"
    searchable
    :search="search"
    :search-open="searchOpen"
    :search-types="['video']"
    :search-placeholder="$t('videoLibraryFilter.searchPlaceholder')"
    @update:local-only="value => storeVideoLibrary.setLocalVideosOnly(value)"
    @update:search="search = $event"
    @update:search-open="searchOpen = $event"
    @search-select="onFileSearchSelect"
  >
    <LibraryFilterToolbar
      :sort-options="videoFilterSortOptions"
      :sort="storeVideoLibrary.selectedSort"
      default-sort="Category"
      :sort-direction="storeVideoLibrary.sortDirection"
      @update:sort="storeVideoLibrary.setSelectedSort($event)"
      @update:sort-direction="storeVideoLibrary.setSortDirection($event)"
      @reset="resetLibraryFilters"
    >
      <template #filters>
        <VideoLibraryFilterControls v-model:rating-filter="ratingFilter" />
      </template>
    </LibraryFilterToolbar>
  </LibraryFilterSection>

  <!-- VIDEOS (LIST + FOLDER TREE) -->
  <LibraryPageLayout
    v-if="activeTab === 'videos'"
    v-model="folderSelection"
    v-model:expanded="expandedFolders"
    v-model:section="folderScope"
    :sections="videoTreeSections"
    :show-tree="$q.screen.gt.sm"
    :resizable="$q.screen.gt.sm"
    :tree-width="treeWidth"
    :tree-border="false"
    tree-max-height="none"
    tree-padding="8px"
    :tree-add-label="$t('videoLibrary.addVideo')"
    tree-status-kind="video"
    :tree-status-label="folderStatusLabel"
    class="video-library__body"
    :class="{ 'video-library__body--resizing': resizing }"
    @tree-add="openAddDialog"
  >
    <template #node-action="{ node }">
      <BtnWrapper
        v-if="node.id === 'online'"
        class="video-library__online-add"
        icon="mdi-plus"
        :size="18"
        icon-size="14px"
        color="primary"
        background="color-mix(in srgb, var(--q-primary) 14%, transparent)"
        :aria-label="$t('videoLibrary.addVideo')"
        @click.stop="openAddDialog"
      >
        <q-tooltip :delay="300">{{ $t('videoLibrary.addVideo') }}</q-tooltip>
      </BtnWrapper>

      <BtnWrapper
        v-else-if="node.id === YOUTUBE_PLAYLIST_IMPORT_NODE_ID"
        class="video-library__online-add"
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
      <div
        class="library-tree-resizer"
        role="separator"
        aria-orientation="vertical"
        :aria-label="$t('libraryInfo.resizeTree')"
        :aria-valuemin="widthMin"
        :aria-valuemax="widthMax"
        :aria-valuenow="treeWidth"
        tabindex="0"
        @pointerdown="startResize"
        @keydown.left.prevent="nudgeResize(-16)"
        @keydown.right.prevent="nudgeResize(16)"
        @dblclick="resetResize"
      >
        <q-separator vertical />
      </div>
    </template>
    <q-select
      v-if="$q.screen.lt.sm"
      v-model="folderSelection"
      :options="folderOptions"
      emit-value
      map-options
      outlined
      dense
      options-dense
      :label="$t('videoLibrary.folder')"
      class="q-mb-sm"
      @update:model-value="syncScopeFromSelection"
    />
    <q-separator class="library-separator"/>
    <LibraryListWrapper
      ref="videoListRef"
      dense
      :key="$q.dark.isActive"
      class="scroll video-library__list"
      :items="visibleVideos"
      item-key="id"
      :view="listView"
      :two-per-row="twoPerRow"
      :mirror-left-column="mirrorLeftColumn"
      :info-centered="infoCentered"
    >
      <template #row="{ item: video, mirror, index }">
      <LibraryRowWrapper
        :index="index"
        :mirror="mirror"
        clickable
        :active="isActiveVideo(video)"
        active-class="video-item-active-secondary"
        v-local-thumb="video.localFilePath || ''"
        :data-video-id="video.id"
        class="video-library__item"
        @click="selectVideo(video)"
      >
        <ThumbnailWrapper
          :src="videoThumbnailUrl(video)"
          :alt="video.name"
          :item-key="video.id"
          :load-hq="() => loadVideoHqThumbnail(video)"
          :cancel-hq="() => cancelVideoHqThumbnail(video)"
          :low-res-width="320"
          :load-full="() => loadVideoFullImage(video)"
          :hq-cache-key="videoHqCacheKey(video)"
        />

        <q-item-section class="video-library__item-content">
          <div
            class="video-meta-overline"
            :class="{ 'video-meta-overline--active': isActiveVideo(video) }"
          >
            <ImpactDot
              :impact="video.impact || 'medium'"
              @cycle="cycleVideoImpact(video)"
            />

            <span class="video-meta-overline__category">{{ video.category }}</span>
            <span v-if="video.duration">• {{ formatVideoDuration(video.duration) }}</span>
          </div>
          <q-item-label class="video-library__title-row">
            <!-- VIDEO TITLE: einzeilig mit Ellipsis wie die übrigen Listenzeilen. -->
            <span class="video-library__title ellipsis">
              {{ video.name }}
            </span>

            <span
              v-if="listView === 'compact' && video.tags?.length"
              class="library-inline-tags"
            >
              <q-badge
                v-for="tag in video.tags.slice(0, 3)"
                :key="`compact-${tag}`"
                outline
                color="primary"
                :label="tag"
              />
            </span>

            <!-- OFFLINE BADGE / ICON -->
            <q-badge
              v-if="isLocalVideoAvailable(video) && !$q.screen.lt.sm && !localBadgeIcon"
              :class="isActiveVideo(video) ? 'background-blue' : 'background-red'"
              :label="$t('videoLibrary.localBadge')"
            />
            <q-icon
              v-if="isLocalVideoAvailable(video) && ($q.screen.lt.sm || localBadgeIcon)"
              :class="isActiveVideo(video) ? 'offline-icon-active' : 'text-primary'"
              name="o_offline_pin"
              :size="localBadgeIcon ? '13px' : '12px'"
            >
              <q-tooltip>{{ $t('videoLibrary.offlineAvailable') }}</q-tooltip>
            </q-icon>
          </q-item-label>

          <q-item-label
            v-if="video.description"
            caption
            lines="1"
            class="library-row-extra"
            style="font-size: 11px;"
          >
            {{ video.description }}
          </q-item-label>

          <div class="library-tags-row library-row-extra">
            <VideoTagChips
              :tags="video.tags"
              style="margin-top: 6px"
            />
          </div>
        </q-item-section>

        <q-item-section
          v-if="videoFileLinks(video).length"
          side
          class="video-library__file-link"
        >
          <FileLinkMiniTabs
            :link="videoFileLinks(video)[0]"
            active-store="video"
            :active-asset-id="video.id"
            :active-asset-key="video.assetKey || ''"
            @open="openVideoFileLinkAsset(video, $event)"
          />
        </q-item-section>

        <q-item-section
          side
          class="video-library__rating"
        >
          <div class="row items-center no-wrap q-gutter-xs">
            <div
              v-if="(video.rating && video.rating < 5) ||
                (video.fileRating > 0 && video.fileRating !== (video.rating || 0))"
              class="video-library__rating-col"
            >
              <span
                v-if="video.rating && video.rating < 5"
                class="video-library__rating-badge"
              >
                <q-icon name="mdi-star" size="13px" />
                {{ video.rating }}
              </span>

              <FileRatingBadge
                variant="row"
                :file-rating="video.fileRating || 0"
                :rating="video.rating || 0"
              />
            </div>

            <MusicRatingStar
              :rating="video.rating || 0"
              @update:rating="value => updateVideoRating(video, value)"
            />
          </div>
        </q-item-section>

        <q-item-section side class="video-library__item-actions">
          <q-btn
            flat
            round
            dense
            icon="more_vert"
            class="library-btn toolbar-btn"
            :aria-label="$t('videoLibrary.videoMenuAria')"
            @click.stop="toggleVideoRowMenu(video.id)"
          >
            <QMenuWrapper
              :model-value="openVideoRowMenuId === video.id"
              no-parent-event
              anchor="bottom right"
              self="top right"
              @update:model-value="value => setVideoRowMenuOpen(video.id, value)"
            >
              <q-list dense style="min-width: 220px">
                <q-item
                  clickable
                  v-close-popup
                  @click.stop="openEditDialog(video)"
                >
                  <q-item-section avatar>
                    <q-icon name="mdi-pencil-outline" />
                  </q-item-section>
                  <q-item-section>{{ $t('videoLibrary.editEntry') }}</q-item-section>
                </q-item>

                <q-separator />

                <div class="video-library__rating-head">
                  <span class="video-library__rating-label">
                    {{ $t('videoLibrary.ratingLabel') }}
                  </span>

                  <div class="video-library__rating-side">
                    <div class="row items-center no-wrap">
                      <BtnWrapper
                        v-for="star in 5"
                        :key="star"
                        :size="28"
                        icon-size="18px"
                        :icon="star <= (video.rating || 0)
                          ? 'mdi-star'
                          : 'mdi-star-outline'"
                        :color="star <= (video.rating || 0)
                          ? 'primary'
                          : 'grey-6'"
                        :aria-label="$t('musicEdit.starsAria', {star})"
                        @click.stop="setVideoRating(video, star)"
                      />
                    </div>

                    <FileRatingBadge
                      variant="menu"
                      :file-rating="video.fileRating || 0"
                      :rating="video.rating || 0"
                    />
                  </div>
                </div>

                <q-separator />

                <q-item
                  clickable
                  v-close-popup
                  @click.stop="createVideoFileLink(video)"
                >
                  <q-item-section avatar>
                    <q-icon name="mdi-link-variant" />
                  </q-item-section>
                  <q-item-section>{{ $t('videoLibrary.createFileLink') }}</q-item-section>
                </q-item>

                <template v-if="storeVideoLibrary.playlists.length">
                  <q-separator />
                  <q-item-label header>{{ $t('videoLibrary.tabs.playlists') }}</q-item-label>

                  <q-item
                    v-for="playlist in storeVideoLibrary.playlists"
                    :key="playlist.id"
                    clickable
                    v-close-popup
                    @click.stop="toggleVideoPlaylist(playlist.id, video.id)"
                  >
                    <q-item-section avatar>
                      <q-icon
                        :name="playlist.videoIds.includes(video.id)
                          ? 'mdi-checkbox-marked'
                          : 'mdi-checkbox-blank-outline'"
                      />
                    </q-item-section>
                    <q-item-section>{{ playlist.name }}</q-item-section>
                  </q-item>
                </template>

                <q-item
                  clickable
                  v-close-popup
                  @click.stop="createPlaylistWithVideo(video)"
                >
                  <q-item-section avatar>
                    <q-icon name="mdi-playlist-plus" />
                  </q-item-section>
                  <q-item-section>{{ $t('videoLibrary.newPlaylistDots') }}</q-item-section>
                </q-item>

                <q-item
                  clickable
                  v-close-popup
                  @click.stop="trackVideo(video)"
                >
                  <q-item-section avatar>
                    <q-icon name="fitness_center" />
                  </q-item-section>
                  <q-item-section>{{ $t('videoLibrary.trackTraining') }}</q-item-section>
                </q-item>

                <q-item
                  clickable
                  v-close-popup
                  @click.stop="confirmDeleteVideo(video)"
                >
                  <q-item-section avatar>
                    <q-icon name="delete" />
                  </q-item-section>
                  <q-item-section>{{ $t('videoLibrary.deleteVideo') }}</q-item-section>
                </q-item>
              </q-list>
            </QMenuWrapper>
          </q-btn>
        </q-item-section>
      </LibraryRowWrapper>

      </template>

      <template #empty>
        <q-item>
          <q-item-section class="text-center text-grey">
            {{ $t('videoLibrary.noVideos') }}
          </q-item-section>
        </q-item>
      </template>

      <template #sentinel>
        <div
          v-if="videoLibrary.length"
          ref="videoListSentinel"
          class="library-list-sentinel"
          aria-hidden="true"
        />
      </template>
    </LibraryListWrapper>
  </LibraryPageLayout>

  <!-- PLAYLISTS TAB -->
  <q-card-section v-else class="video-library__playlists-tab">
    <template v-if="!selectedPlaylist">
      <div class="video-library__playlist-toolbar row items-center q-gutter-sm q-mb-sm">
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
          class="toolbar-btn"
          color="primary"
          icon="mdi-plus"
          :label="$t('videoLibrary.newPlaylist')"
          @click="createVideoPlaylist"
        />
      </div>

      <q-list
        v-if="filteredVideoPlaylists.length"
        ref="playlistListRef"
        dense
        separator
        class="scroll video-library__playlist-list"
      >
        <q-item
          v-for="playlist in filteredVideoPlaylists"
          :key="playlist.id"
          clickable
          @click="selectedPlaylistId = playlist.id"
        >
          <q-item-section avatar>
            <q-icon name="mdi-playlist-play" />
          </q-item-section>

          <q-item-section>
            <q-item-label>{{ playlist.name }}</q-item-label>
            <q-item-label caption>
              {{ playlist.videoIds.length === 1
                ? $t('videoLibrary.videoCountOne', {count: playlist.videoIds.length})
                : $t('videoLibrary.videoCountMany', {count: playlist.videoIds.length}) }}
            </q-item-label>
          </q-item-section>

          <q-item-section side>
            <q-btn
              class="toolbar-btn"
              flat round dense
              icon="mdi-dots-vertical"
              :aria-label="$t('videoLibrary.playlistMenuAria')"
              @click.stop
            >
              <q-menu anchor="bottom right" self="top right">
                <q-list dense style="min-width: 180px">
                  <q-item
                    clickable
                    v-close-popup
                    @click.stop="renameVideoPlaylist(playlist)"
                  >
                    <q-item-section avatar>
                      <q-icon name="mdi-pencil-outline" />
                    </q-item-section>
                    <q-item-section>{{ $t('videoLibrary.rename') }}</q-item-section>
                  </q-item>

                  <q-item
                    clickable
                    v-close-popup
                    @click.stop="deleteVideoPlaylist(playlist)"
                  >
                    <q-item-section avatar>
                      <q-icon name="delete" />
                    </q-item-section>
                    <q-item-section>{{ $t('global.label.delete') }}</q-item-section>
                  </q-item>
                </q-list>
              </q-menu>
            </q-btn>
          </q-item-section>
        </q-item>
      </q-list>

      <div v-else class="video-library__playlist-empty text-grey-6">
        {{ playlistSearch.trim()
          ? $t('videoLibrary.noPlaylistFound')
          : $t('videoLibrary.noPlaylists') }}
      </div>
    </template>

    <template v-else>
      <div class="video-library__playlist-head row items-center q-gutter-sm q-mb-sm">
        <q-btn
          class="toolbar-btn"
          flat round dense
          icon="mdi-arrow-left"
          :aria-label="$t('musicLibrary.backToPlaylists')"
          @click="selectedPlaylistId = ''"
        >
          <q-tooltip>{{ $t('musicLibrary.backToPlaylists') }}</q-tooltip>
        </q-btn>

        <div class="col" style="min-width: 0">
          <div class="text-subtitle1 ellipsis">{{ selectedPlaylist.name }}</div>
          <div class="text-caption text-grey-6">
            {{ selectedPlaylist.videoIds.length === 1
              ? $t('videoLibrary.videoCountOne', {count: selectedPlaylist.videoIds.length})
              : $t('videoLibrary.videoCountMany', {count: selectedPlaylist.videoIds.length}) }}
          </div>
        </div>

        <q-btn
          class="toolbar-btn"
          flat round dense
          icon="mdi-dots-vertical"
          :aria-label="$t('videoLibrary.playlistMenuAria')"
        >
          <q-menu anchor="bottom right" self="top right">
            <q-list dense style="min-width: 180px">
              <q-item
                clickable
                v-close-popup
                @click.stop="renameVideoPlaylist(selectedPlaylist)"
              >
                <q-item-section avatar>
                  <q-icon name="mdi-pencil-outline" />
                </q-item-section>
                <q-item-section>{{ $t('videoLibrary.rename') }}</q-item-section>
              </q-item>

              <q-item
                clickable
                v-close-popup
                @click.stop="deleteVideoPlaylist(selectedPlaylist)"
              >
                <q-item-section avatar>
                  <q-icon name="delete" />
                </q-item-section>
                <q-item-section>{{ $t('global.label.delete') }}</q-item-section>
              </q-item>
            </q-list>
          </q-menu>
        </q-btn>
      </div>

      <q-list
        v-if="selectedPlaylistVideos.length"
        ref="playlistVideoListRef"
        dense
        separator
        class="scroll video-library__playlist-videos"
      >
        <q-item
          v-for="video in visiblePlaylistVideos"
          :key="video.id"
          :data-video-id="video.id"
          clickable
          :active="isActiveVideo(video)"
          active-class="video-item-active-secondary"
          @click="selectVideo(video)"
        >
          <q-item-section avatar>
            <q-icon name="mdi-play-circle-outline" />
          </q-item-section>

          <q-item-section>
            <q-item-label>{{ video.name }}</q-item-label>
            <q-item-label
              v-if="video.category || video.duration"
              caption
            >
              <span v-if="video.category">{{ video.category }}</span>
              <span v-if="video.category && video.duration"> · </span>
              <span v-if="video.duration">{{ formatVideoDuration(video.duration) }}</span>
            </q-item-label>
          </q-item-section>

          <q-item-section
            v-if="videoFileLinks(video).length"
            side
            class="video-library__file-link"
          >
            <FileLinkMiniTabs
              :link="videoFileLinks(video)[0]"
              active-store="video"
              :active-asset-id="video.id"
              :active-asset-key="video.assetKey || ''"
              @open="openVideoFileLinkAsset(video, $event)"
            />
          </q-item-section>

          <q-item-section side>
            <q-btn
              class="toolbar-btn"
              flat round dense
              icon="mdi-playlist-remove"
              :aria-label="$t('videoLibrary.removeFromPlaylistAria', {name: video.name})"
              @click.stop="removeVideoFromPlaylist(video)"
            >
              <q-tooltip>{{ $t('videoLibrary.removeFromPlaylist') }}</q-tooltip>
            </q-btn>
          </q-item-section>
        </q-item>
        <div
          v-if="selectedPlaylistVideos.length"
          ref="playlistListSentinel"
          class="library-list-sentinel"
          aria-hidden="true"
        />
      </q-list>

      <div v-else class="video-library__playlist-empty text-grey-6">
        {{ $t('videoLibrary.playlistEmpty') }}
      </div>
    </template>
  </q-card-section>

  <!-- ------- -->
  <!-- DIALOGS -->
  <!-- ------- -->

  <!-- DIALOG: ADD / EDIT VIDEO -->
  <VideoEntryDialog
    v-model="videoDialogVisible"
    :mode="videoDialogMode"
    :video="editingVideo"
    :write-disabled-reason="videoWriteDisabledReason"
    :writing-rating="writingVideoRating"
    @save="saveVideo"
    @write-rating="writeVideoRatingToFile"
    @close="closeVideoDialog"
  />


  <!-- DIALOG: DELETE CONFIRMATION -->
  <q-dialog v-model="deleteDialogVisible">
    <q-card style="width: 450px; max-width: 90vw;">
      <q-card-section>
        <div class="text-h6">
          {{ $t('videoLibrary.deleteDialog.title') }}
        </div>
      </q-card-section>

      <q-card-section>
        <div>
          {{ $t('videoLibrary.deleteDialog.confirmBefore') }}
          <strong>{{ videoToDelete?.name }}</strong>
          {{ $t('videoLibrary.deleteDialog.confirmAfter') }}
        </div>

        <div
          v-if="deleteUsageCount > 0"
          class="q-mt-md text-warning"
        >
          <q-icon name="warning" class="q-mr-sm"/>

          {{ deleteUsageCount === 1
            ? $t('videoLibrary.deleteDialog.usedOne', {count: deleteUsageCount})
            : $t('videoLibrary.deleteDialog.usedMany', {count: deleteUsageCount}) }}
        </div>
      </q-card-section>

      <q-card-actions align="right">
        <q-btn
          flat
          :label="$t('global.label.cancel')"
          @click="cancelDeleteVideo"
        />

        <q-btn
          color="negative"
          :label="$t('global.label.delete')"
          @click="executeDeleteVideo"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- DIALOG: MISSING YOUTUBE IDS -->
  <q-dialog v-model="missingIdsDialogVisible">
    <q-card style="width: 500px; max-width: 90vw;">
      <q-card-section class="row items-center">
        <div class="text-h6">
          {{ $t('videoLibrary.missing.title') }}
        </div>

        <q-space/>

        <q-btn
          flat
          round
          dense
          icon="close"
          v-close-popup
        />
      </q-card-section>

      <q-card-section>
        <div class="text-caption q-mb-sm">
          {{ missingYouTubeIds.length === 1
            ? $t('videoLibrary.missing.countOne', {count: missingYouTubeIds.length})
            : $t('videoLibrary.missing.countMany', {count: missingYouTubeIds.length}) }}
        </div>

        <q-input
          v-model="missingIdsText"
          type="textarea"
          outlined
          readonly
          autogrow
          input-style="font-family: monospace; min-height: 160px;"
        />
      </q-card-section>

      <q-card-actions align="right">
        <q-btn
          flat
          :label="$t('global.label.close')"
          v-close-popup
        />

        <q-btn
          color="primary"
          icon="content_copy"
          :label="$t('videoLibrary.missing.copyIds')"
          :disable="!missingIdsText"
          @click="copyMissingIds"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- YouTube-Playlist-Import (Import-Zweig unter Online Library) -->
  <YouTubePlaylistImportDialog
    v-model="youtubePlaylistImportOpen"
    kind="video"
    @imported="onYouTubePlaylistImported"
  />

  <!-- Gemeinsames Fortschritts-Menü (nur Dialog, Trigger sind die Zeilen) -->
  <SkillProgressDialog
    ref="skillProgressDialog"
    hide-trigger
  />
</template>

<script setup>
// region IMPORTS

import {computed, nextTick, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {Notify, useQuasar} from 'quasar'

import {useStoreVideoLibrary} from '@/stores/workout/storeVideoLibrary'
import {useStoreSources} from '@/stores/sources/storeSources'
import {useStoreWorkouts} from '@/stores/workout/storeWorkouts'
import {useStoreWorkoutStatistics} from '@/stores/workout/storeWorkoutStatistics'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'

import {
  extractYouTubeId,
  loadYouTubeFullThumbnail,
  youtubeThumbnailUrl
} from '@/utils/youtube'
import {fileSystemService} from '@/services/files/fileSystemService'
import {isRatingWriteSupported} from '@/services/rating/ratingScales'
import {
  libraryLoadingService,
  LOAD_PRIORITY
} from '@/services/library/libraryLoadingService'
import {videoCategories} from '@/data/workout/videoCategories'
import {
  getVideoFiles,
  createVideoFileIndex,
  findMatchingVideoFile
} from '@/utils/localFileSystem'
import {useLocalFileAccessStore} from '@/stores/localFiles/localFileAccessStore'
import {useStoreFileLinks} from '@/stores/files/storeFileLinks'
import {useStoreConfig} from '@/stores/storeConfig'
import {useLocalVideoThumbnails} from '@/composables/useLocalVideoThumbnails'
import {useAutoRatingFileWrite} from '@/composables/useAutoRatingFileWrite'
import {useProgressiveList} from '@/composables/useProgressiveList'
import {formatVideoDuration} from '@/utils/timeUtils'
import {matchesRatingFilter} from '@/utils/ratingFilter'

import QMenuWrapper from '@/components/general/QMenuWrapper.vue'
import LibraryFilterSection from '@/components/library/LibraryFilterSection.vue'
import LibraryFilterToolbar from '@/components/library/LibraryFilterToolbar.vue'
import LibraryToolbarRow from '@/components/library/LibraryToolbarRow.vue'
import BtnWrapper from '@/components/button/BtnWrapper.vue'
import VideoEntryDialog from '@/components/video-library/VideoEntryDialog.vue'
import VideoLibraryFilterControls from '@/components/video-library/VideoLibraryFilterControls.vue'
import VideoTagChips from "@/components/video-library/VideoTagChips.vue";
import ImpactDot from '@/components/workout/ImpactDot.vue'
import ConnectFolderDialog from '@/components/localFiles/ConnectFolderDialog.vue'
import LibraryPageLayout from '@/components/library/LibraryPageLayout.vue'
import LibraryListWrapper from '@/components/library/LibraryListWrapper.vue'
import LibraryRowWrapper from '@/components/library/LibraryRowWrapper.vue'
import FileRatingBadge from '@/components/library/FileRatingBadge.vue'
import LibraryMoreActionsMenu from '@/components/library/LibraryMoreActionsMenu.vue'
import LibraryPlayerModeToggle from '@/components/library/LibraryPlayerModeToggle.vue'
import YouTubePlaylistImportDialog from '@/components/library/YouTubePlaylistImportDialog.vue'
import LibraryToolbar from '@/components/library/LibraryToolbar.vue'
import LibraryViewMenu from '@/components/library/LibraryViewMenu.vue'
import ThumbnailWrapper from '@/components/library/ThumbnailWrapper.vue'
import FileLinkMiniTabs from '@/components/library/FileLinkMiniTabs.vue'
import {useFileLinkActions} from '@/composables/useFileLinkActions'
import SkillProgressDialog from '@/components/skilltree/SkillProgressDialog.vue'
import MusicRatingStar from '@/components/music/MusicRatingStar.vue'
import {i18n} from '@/boot/i18n'
import {videoMinutes} from '@/utils/skilltree/trackingRewards'
import {
  VIDEO_FILTER_DEFAULTS,
  resetVideoLibraryFilterState,
  videoFilterSortOptions
} from '@/utils/videoLibraryFilters'
import {useLibraryTreeResize} from '@/composables/useLibraryTreeResize'
import {createLibraryTreeSections} from '@/utils/libraryTreeSections'
import {
  YOUTUBE_PLAYLIST_IMPORT_NODE_ID,
  getYoutubePlaylistMarkers,
  parseYoutubePlaylistNodeId,
  youtubePlaylistNodeId
} from '@/utils/sources/youtubePlaylists'
import {markYouTubePlaylistSeen} from '@/services/sources/youtubePlaylistImport'
import {showNotification} from '@/utils/notificationHelper'
import {cssEscape, scrollLibraryListToTop, scrollLibraryRowIntoView} from '@/utils/libraryFocus'

// endregion

const {activeVideoId, activeVideoIds, focusVideoId} = defineProps({
  activeVideoId: {
    type: String,
    default: null
  },
  // Zusätzliche aktive Video-IDs (Multi-Modus: Main-Mini + Extra-Panels).
  activeVideoIds: {
    type: Array,
    default: () => []
  },
  // Einmaliger Einstiegs-Fokus (Rückkehr aus Mini-Player / Video Library öffnen).
  focusVideoId: {
    type: String,
    default: null
  }
})

const emit = defineEmits(['select-video', 'playback-list'])

// region VARIABLES
// framework
const $q = useQuasar()
const t = i18n.global.t

// stores
const storeVideoLibrary = useStoreVideoLibrary()
const sourcesStore = useStoreSources()

// Workout-Impact pro Video: Klick zykelt low → medium → high.
const IMPACT_CYCLE = ['low', 'medium', 'high']

function cycleVideoImpact(video) {
  if (!video?.id) {
    return
  }

  const current = IMPACT_CYCLE.includes(video.impact) ? video.impact : 'medium'
  const next = IMPACT_CYCLE[
    (IMPACT_CYCLE.indexOf(current) + 1) % IMPACT_CYCLE.length
  ]

  storeVideoLibrary.updateVideo({id: video.id, impact: next})
}

function videoFileLinks(video) {
  return fileLinks.linksForAsset('video', video?.id, video?.assetKey)
}

function isActiveVideo(video) {
  if (!video) {
    return false
  }

  const ids = []

  if (activeVideoId) {
    ids.push(activeVideoId)
  }

  if (Array.isArray(activeVideoIds)) {
    ids.push(...activeVideoIds)
  }

  if (!ids.length) {
    return false
  }

  return ids.some(id => (
    Boolean(id) &&
    (video.youtubeId === id || video.id === id)
  ))
}

async function refreshVideoFolder() {
  if (refreshingVideoFolder.value) {
    return
  }

  const handle = savedDirectoryHandle.value || localFiles.videoHandle

  if (!handle) {
    return
  }

  refreshingVideoFolder.value = true

  try {
    const hasPermission = await localFiles.refreshPermission('video')

    needsDirectoryPermission.value = !hasPermission

    if (!hasPermission) {
      return
    }

    savedDirectoryHandle.value = handle
    await storeVideoLibrary.autoMatchLocalFiles(handle)
    await refreshLocalAvailability()
  } finally {
    refreshingVideoFolder.value = false
  }
}

// Header der Video Library darf den Ordner-Refresh auslösen.
defineExpose({refreshVideoFolder})

function videoThumbnailUrl(video) {
  if (!video) {
    return ''
  }

  const explicitThumb = video.thumbnail || video.thumbnailUrl || video.cover || video.coverUrl

  if (explicitThumb) {
    return String(explicitThumb)
  }

  const localPath = String(video.localFilePath || '')

  if (localPath) {
    const localThumb = localVideoThumbnailFor(localPath)

    if (localThumb) {
      return localThumb
    }
  }

  const youtubeId = String(video.youtubeId || extractYouTubeId(video.url) || '').trim()

  return youtubeThumbnailUrl(youtubeId, 'mq')
}

async function loadVideoFullImage(video) {
  if (!video) {
    return ''
  }

  const explicitThumb = video.thumbnail || video.thumbnailUrl || video.cover || video.coverUrl

  if (explicitThumb) {
    return String(explicitThumb)
  }

  const localPath = String(video.localFilePath || '')

  if (localPath) {
    const frame = await loadLocalVideoFullImage(localPath)

    if (frame) {
      return frame
    }
  }

  const youtubeId = String(
    video.youtubeId || extractYouTubeId(video.url) || ''
  ).trim()

  return youtubeId
    ? loadYouTubeFullThumbnail(youtubeId)
    : ''
}

// Gleicher Key wie `setHqCached` in `useLocalVideoThumbnails` (`video:${path}`);
// nur lokale Blob-URL-HQ-Einträge, YouTube-/externe URLs liegen nicht im Cache.
function videoHqCacheKey(video) {
  if (!video) {
    return ''
  }

  const explicitThumb = video.thumbnail || video.thumbnailUrl || video.cover || video.coverUrl

  if (explicitThumb) {
    return ''
  }

  const localPath = String(video.localFilePath || '')

  return localPath ? `video:${localPath}` : ''
}

function loadVideoHqThumbnail(video) {
  if (!video) {
    return Promise.resolve('')
  }

  const explicitThumb = video.thumbnail || video.thumbnailUrl || video.cover || video.coverUrl

  if (explicitThumb) {
    return Promise.resolve('')
  }

  const youtubeId = String(
    video.youtubeId || extractYouTubeId(video.url) || ''
  ).trim()
  const localPath = String(video.localFilePath || '')

  if (localPath) {
    return requestLocalVideoHqThumbnail(localPath).then(url => {
      if (url) {
        return url
      }

      return youtubeId
        ? loadYouTubeFullThumbnail(youtubeId)
        : ''
    })
  }

  return youtubeId
    ? loadYouTubeFullThumbnail(youtubeId)
    : Promise.resolve('')
}

function cancelVideoHqThumbnail(video) {
  const localPath = String(video?.localFilePath || '')

  if (localPath) {
    cancelLocalVideoHqThumbnail(localPath)
  }
}

async function createVideoFileLink(video) {
  if (!video?.id) {
    return
  }

  if (videoFileLinks(video).length > 0) {
    Notify.create({
      type: 'info',
      message: t('videoLibrary.toast.alreadyInFileLink', {name: video.name}),
      timeout: 1800
    })

    return
  }

  await fileLinks.createLink({
    title: video.name || video.originalTitle || t('videoLibrary.thumbnailAlt'),
    assets: [{
      store: 'video',
      id: video.id,
      role: 'video',
      assetKey: video.assetKey,
      title: video.name || video.originalTitle || '',
      fingerprint: video.fingerprint
    }]
  })

  Notify.create({
    type: 'positive',
    message: t('videoLibrary.toast.fileLinkCreated', {name: video.name}),
    timeout: 1800
  })
}
const storeWorkouts = useStoreWorkouts()
const storeWorkoutStatistics = useStoreWorkoutStatistics()
const skillTreeSettingsStore = useSkillTreeSettingsStore()

const skillProgressDialog = ref(null)
const trackCharacterPoints = computed(
  () => skillTreeSettingsStore.trackCharacterPoints !== false
)
const localFiles = useLocalFileAccessStore()
const fileLinks = useStoreFileLinks()
const configStore = useStoreConfig()

// Player-Verhalten der Video Library: false = ein Player (ersetzt),
// true = jeder Start öffnet einen zusätzlichen Mini-Player (Reihe unten rechts).
const multiPlayerMode = computed({
  get: () => configStore.settings.videoLibraryMultiPlayer === true,
  set: value => {
    configStore.settings.videoLibraryMultiPlayer = value === true
    configStore.saveStore?.()
  }
})

// Ziehbare Trennlinie zwischen Baum und Video-Liste (pro Gerät gespeichert).
const {
  treeWidth,
  widthMax,
  resizing,
  startResize,
  nudgeResize,
  resetResize
} = useLibraryTreeResize({
  widthKey: 'videoLibraryFolderWidth',
  wideWidthKey: 'videoLibraryWideWidth',
  wideSettingKey: 'videoLibraryWide'
})

// Listen-Ansicht (Standard = mit Tag-Zeile, Kompakt = ohne), pro Gerät.
const listView = computed(
  () => configStore.settings.libraryListView === 'compact' ? 'compact' : 'standard'
)

function setListView(value) {
  configStore.settings.libraryListView = value === 'compact' ? 'compact' : 'standard'
  configStore.saveStore?.()
}

// Ansichts-Menü: 2 pro Zeile, Spiegelung, Info-Ausrichtung (gerätespezifisch).
const twoPerRow = computed({
  get: () => configStore.settings.libraryListTwoPerRow === true,
  set: value => {
    configStore.settings.libraryListTwoPerRow = value === true
    configStore.saveStore?.()
  }
})

const mirrorLeftColumn = computed({
  get: () => configStore.settings.libraryListMirrorLeftColumn === true,
  set: value => {
    configStore.settings.libraryListMirrorLeftColumn = value === true
    configStore.saveStore?.()
  }
})



const infoCentered = computed({
  get: () => configStore.settings.libraryListInfoAlign === 'center',
  set: value => {
    configStore.settings.libraryListInfoAlign = value === true ? 'center' : 'top'
    configStore.saveStore?.()
  }
})

// Lokaler Badge in der Video-Liste: Badge-Text (Default) oder nur Offline-Icon.
const localBadgeIcon = computed({
  get: () => configStore.settings.libraryListLocalBadgeIcon === true,
  set: value => {
    configStore.settings.libraryListLocalBadgeIcon = value === true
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
const videoListRef = ref(null)
const playlistListRef = ref(null)
const playlistVideoListRef = ref(null)

const {
  requestThumbnail: requestLocalVideoThumbnail,
  thumbnailFor: localVideoThumbnailFor,
  loadFullThumbnail: loadLocalVideoFullImage,
  requestHqThumbnail: requestLocalVideoHqThumbnail,
  cancelHqThumbnail: cancelLocalVideoHqThumbnail,
  resetThumbnails: resetLocalVideoThumbnails
} = useLocalVideoThumbnails()
const {autoWriteVideoRating} = useAutoRatingFileWrite()

const observedLocalThumbPaths = new WeakMap()
const observedLocalThumbElements = new Set()

const localThumbObserver = typeof IntersectionObserver !== 'undefined'
  ? new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) {
        continue
      }

      const path = observedLocalThumbPaths.get(entry.target)

      if (path) {
        requestLocalVideoThumbnail(path)
      }

      localThumbObserver?.unobserve(entry.target)
    }
  }, {rootMargin: '80px'})
  : null

function observeLocalThumb(el, value) {
  const path = String(value || '')

  if (!path) {
    el.removeAttribute('data-local-thumb-path')
    localThumbObserver?.unobserve(el)
    observedLocalThumbPaths.delete(el)
    return
  }

  el.dataset.localThumbPath = path

  if (localThumbObserver) {
    const previous = observedLocalThumbPaths.get(el)

    if (previous === path) {
      return
    }

    observedLocalThumbPaths.set(el, path)
    observedLocalThumbElements.add(el)
    localThumbObserver.observe(el)
  } else {
    requestLocalVideoThumbnail(path)
  }
}

const vLocalThumb = {
  mounted(el, binding) {
    observeLocalThumb(el, binding.value)
  },
  updated(el, binding) {
    observeLocalThumb(el, binding.value)
  },
  unmounted(el) {
    localThumbObserver?.unobserve(el)
    observedLocalThumbPaths.delete(el)
    observedLocalThumbElements.delete(el)
  }
}

watch(
  () => localFiles.revision,
  () => {
    resetLocalVideoThumbnails()

    // Nur aktuell sichtbare Zeilen neu beobachten – kein Massen-Preload.
    for (const el of observedLocalThumbElements) {
      const path = observedLocalThumbPaths.get(el)

      if (!path) {
        continue
      }

      observedLocalThumbPaths.delete(el)
      observeLocalThumb(el, path)
    }
  }
)

// ref
const search = ref('')
const searchOpen = ref(false)
const ratingFilter = ref(0)
const filtersExpanded = computed({
  get: () => configStore.settings.videoLibraryFiltersExpanded !== false,
  set: value => {
    configStore.settings.videoLibraryFiltersExpanded = Boolean(value)
  }
})
const folderSelection = ref('all')
const folderScope = ref('all')
const youtubePlaylistImportOpen = ref(false)
const selectedPlaylistId = ref('')
const activeTab = ref('videos')
const videoTabs = computed(() => [
  {name: 'videos', icon: 'mdi-video-outline', label: t('videoLibrary.tabs.videos')},
  {name: 'playlists', icon: 'mdi-playlist-play', label: t('videoLibrary.tabs.playlists')}
])

const VIDEO_META_SCOPE_PREFIX = 'video:meta:'
const videoMetaRuleId = `video-library-meta-${Math.random().toString(36).slice(2)}`
let videoMetaFolderScope = ''

function applyVideoMetadataPriorityRules() {
  libraryLoadingService.setScopePriority(
    VIDEO_META_SCOPE_PREFIX,
    LOAD_PRIORITY.current,
    {prefix: true, id: videoMetaRuleId}
  )

  const selection = String(folderSelection.value || '')
  const folder = activeTab.value === 'videos' && selection.startsWith('folder:')
    ? selection.slice('folder:'.length)
    : ''
  const nextScope = folder
    ? `${VIDEO_META_SCOPE_PREFIX}${folder.replace(/\/+$/, '')}/`
    : ''

  if (videoMetaFolderScope && videoMetaFolderScope !== nextScope) {
    libraryLoadingService.clearScopePriority(videoMetaFolderScope, {
      prefix: true,
      id: videoMetaRuleId
    })
    videoMetaFolderScope = ''
  }

  if (nextScope) {
    libraryLoadingService.setScopePriority(
      nextScope,
      LOAD_PRIORITY.prefetch,
      {prefix: true, id: videoMetaRuleId}
    )
    videoMetaFolderScope = nextScope
  }
}

watch(
  [activeTab, folderSelection],
  applyVideoMetadataPriorityRules,
  {immediate: true}
)

onBeforeUnmount(() => {
  libraryLoadingService.clearScopePriority(VIDEO_META_SCOPE_PREFIX, {
    prefix: true,
    id: videoMetaRuleId
  })

  if (videoMetaFolderScope) {
    libraryLoadingService.clearScopePriority(videoMetaFolderScope, {
      prefix: true,
      id: videoMetaRuleId
    })
    videoMetaFolderScope = ''
  }
})
const playlistSearch = ref('')
const expandedFolders = ref(['all', 'local', 'online'])

function normalizeConfiguredDefaultCategory(value) {
  if (!value || value === 'auto') {
    return 'ALL'
  }

  return videoCategories.includes(value) ? value : 'ALL'
}

function applyConfiguredCategoryDefault(mode) {
  if (mode === 'auto') {
    return
  }

  const nextCategory = normalizeConfiguredDefaultCategory(mode)

  if (storeVideoLibrary.selectedCategory !== nextCategory) {
    storeVideoLibrary.setSelectedCategory(nextCategory)
  }
}

let categoryDefaultInitialized = false

async function initCategoryDefault() {
  if (configStore.ready?.then) {
    await configStore.ready.catch(() => {})
  }

  if (categoryDefaultInitialized) {
    return
  }

  categoryDefaultInitialized = true
  applyConfiguredCategoryDefault(
    configStore.settings.videoLibraryDefaultCategory
  )
}

watch(
  () => storeVideoLibrary.isLoaded,
  loaded => {
    if (loaded) {
      void initCategoryDefault()
    }
  },
  {immediate: true}
)

watch(
  () => configStore.settings.videoLibraryDefaultCategory,
  (mode, previousMode) => {
    if (
      !categoryDefaultInitialized ||
      !storeVideoLibrary.isLoaded ||
      mode === previousMode
    ) {
      return
    }

    applyConfiguredCategoryDefault(mode)
  }
)

function resetLibraryFilters() {
  resetVideoLibraryFilterState(
    storeVideoLibrary,
    configStore.settings.videoLibraryDefaultCategory
  )
  search.value = ''
  searchOpen.value = false
  ratingFilter.value = 0
  folderScope.value = 'all'
  folderSelection.value = 'all'
}

// Kompakte Zusammenfassung fuer die eingeklappte Filter-Section.
const filterSummaryCompact = computed(() => {
  const parts = []
  const range = storeVideoLibrary.durationRange ?? VIDEO_FILTER_DEFAULTS.durationRange

  if (
    storeVideoLibrary.selectedCategory &&
    storeVideoLibrary.selectedCategory !== 'ALL'
  ) {
    parts.push(storeVideoLibrary.selectedCategory)
  }

  if (range.min > VIDEO_FILTER_DEFAULTS.durationRange.min ||
    range.max < VIDEO_FILTER_DEFAULTS.durationRange.max) {
    parts.push(
      `${range.min}–${range.max >= 180 ? '180+' : range.max} min`
    )
  }

  if (ratingFilter.value === 'unrated') {
    parts.push(i18n.global.t('libraryFilter.ratingUnrated'))
  } else if (Number(ratingFilter.value) > 0) {
    parts.push(i18n.global.t('libraryFilter.ratingAtLeastShort', {
      rating: Number(ratingFilter.value)
    }))
  }

  if (storeVideoLibrary.localVideosOnly) {
    parts.push('Local')
  }

  return parts.length > 0 ? parts.join(' · ') : i18n.global.t('videoLibraryFilter.all')
})

function matchesVideoSearch(video, rawQuery) {
  const query = String(rawQuery ?? '').trim().toLocaleLowerCase('de')

  if (!query) {
    return true
  }

  const youtubeId = extractYouTubeId(rawQuery)?.toLowerCase()
  const haystack = [
    video.name,
    video.originalTitle,
    video.description,
    video.category,
    video.youtubeId,
    video.url,
    video.localFilePath,
    ...(Array.isArray(video.tags) ? video.tags : [])
  ]
    .filter(Boolean)
    .join(' ')
    .toLocaleLowerCase('de')
  const tokens = query
    .split(/[^\p{L}\p{N}_-]+/u)
    .filter(Boolean)

  if (tokens.length && tokens.every(token => haystack.includes(token))) {
    return true
  }

  return youtubeId != null &&
    String(video.youtubeId || '').toLowerCase() === youtubeId
}

/*
 * Basis-Filter ohne Tree-Auswahl: Suche, Lokal-only, Typ, Kategorie und
 * Dauer. Der Baum links (Ordner/Kategorien + Zähler) wird daraus berechnet,
 * die Liste rechts filtert danach zusätzlich über die Tree-Auswahl.
 */
const baseFilteredVideos = computed(() => {
  const rawQuery = String(search.value ?? '')
  let videos = [...storeVideoLibrary.videos]

  videos = videos.filter(video => matchesVideoSearch(video, rawQuery))

  if (storeVideoLibrary.localVideosOnly) {
    videos = videos.filter(video => Boolean(video.localFilePath))
  }

  const selectedTypes = storeVideoLibrary.selectedType

  if (selectedTypes.length > 0) {
    videos = videos.filter(video => selectedTypes.includes(video.type))
  }

  const selectedCategory = storeVideoLibrary.selectedCategory

  if (selectedCategory !== 'ALL') {
    // Importierte Playlist-Einträge gehören keinem Kategorie-Ordner an.
    videos = videos.filter(video =>
      !video.importedFromPlaylist &&
      video.category === selectedCategory
    )
  }

  const activeRatingFilter = ratingFilter.value

  if (activeRatingFilter !== 0) {
    videos = videos.filter(video =>
      matchesRatingFilter(video.rating, activeRatingFilter)
    )
  }

  const {min, max} = storeVideoLibrary.durationRange

  return videos.filter(video => {
    if (video.duration == null) {
      return true
    }

    const durationInMinutes = video.duration / 60

    return (
      durationInMinutes >= min &&
      (max === 180 || durationInMinutes <= max)
    )
  })
})

function localFolderKey(path) {
  return `folder:${String(path || '').replace(/\\/g, '/')}`
}

const folderTree = computed(() => {
  const root = []

  for (const video of storeVideoLibrary.videos) {
    const path = String(video.localFilePath || '').replace(/\\/g, '/')

    if (!path) {
      continue
    }

    // Immer den Dateinamen entfernen: der Baum zeigt Ordner, keine Dateien.
    const parts = path.split('/').filter(Boolean)
    parts.pop()

    let children = root
    let currentPath = ''

    for (const part of parts) {
      currentPath = currentPath ? `${currentPath}/${part}` : part
      let node = children.find(item => item.id === localFolderKey(currentPath))

      if (!node) {
        node = {
          id: localFolderKey(currentPath),
          label: part,
          count: 0,
          children: []
        }
        children.push(node)
      }

      node.count += 1
      children = node.children
    }
  }

  const sortNodes = nodes => {
    nodes.sort((a, b) => a.label.localeCompare(b.label, 'de'))

    for (const node of nodes) {
      sortNodes(node.children)
    }
  }

  sortNodes(root)

  return root
})

const UNCATEGORIZED_ONLINE = '__uncategorized__'

// Importierte YouTube-Playlists: Marker-Quellen in hgc-sources.
const importedYouTubePlaylists = computed(() =>
  getYoutubePlaylistMarkers(sourcesStore.sources, 'video')
)

const importedPlaylistTreeNodes = computed(() =>
  importedYouTubePlaylists.value.map(playlist => {
    const count = storeVideoLibrary.videos.filter(video =>
      Array.isArray(video.playlistIds) &&
      video.playlistIds.includes(playlist.playlistId)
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
  const onlineVideos = storeVideoLibrary.videos.filter(video =>
    Boolean(video.youtubeId)
  )
  const normalOnlineVideos = onlineVideos.filter(video => !video.importedFromPlaylist)
  const groups = new Map()
  const uncategorizedLabel = t('videoLibrary.uncategorized')

  for (const video of normalOnlineVideos) {
    const category = String(video.category || '').trim()
    const key = category || UNCATEGORIZED_ONLINE

    if (!groups.has(key)) {
      groups.set(key, {
        id: `ytcat:${encodeURIComponent(key)}`,
        label: category || uncategorizedLabel,
        count: 0,
        children: []
      })
    }

    groups.get(key).count += 1
  }

  const categoryChildren = [...groups.values()].sort((a, b) => {
    if (a.label === uncategorizedLabel) return 1
    if (b.label === uncategorizedLabel) return -1

    return a.label.localeCompare(b.label, 'de')
  })

  return {
    id: 'online',
    label: t('musicLibrary.onlineLibrary'),
    count: onlineVideos.length,
    // Import-Zweig steht immer als erster Eintrag unter Online Library.
    children: [importTreeRoot.value, ...categoryChildren]
  }
})

const localFolderNode = computed(() => ({
  id: 'local',
  label: t('musicLibrary.localLibrary'),
  count: storeVideoLibrary.videos.filter(video => video.localFilePath).length,
  children: folderTree.value
}))

const videoTreeSections = computed(() => createLibraryTreeSections({
  localRoot: localFolderNode.value,
  onlineRoot: onlineFolderTree.value,
  allCount: storeVideoLibrary.videos.length,
  labels: {
    all: t('videoLibrary.tree.all'),
    local: t('videoLibrary.tree.local'),
    online: t('videoLibrary.tree.online'),
    allRoot: t('videoLibrary.tree.allVideos')
  }
}))

const folderTreeNodes = computed(
  () => videoTreeSections.value[0]?.nodes || []
)

function rootForScope(scope) {
  return scope === 'local'
    ? 'local'
    : (scope === 'online' ? 'online' : 'all')
}

function syncScopeFromSelection(value) {
  const selection = String(value || '')

  if (!selection || selection === 'all') {
    folderScope.value = 'all'
  } else if (selection === 'local' || selection.startsWith('local:') ||
    selection.startsWith('folder:')) {
    folderScope.value = 'local'
  } else if (selection === 'online' || selection.startsWith('online:') ||
    selection.startsWith('ytcat:') ||
    selection === YOUTUBE_PLAYLIST_IMPORT_NODE_ID ||
    Boolean(parseYoutubePlaylistNodeId(selection))) {
    folderScope.value = 'online'
  }
}

function treeContainsNode(nodes, id) {
  for (const node of nodes) {
    if (node.id === id) {
      return true
    }

    if (node.children?.length && treeContainsNode(node.children, id)) {
      return true
    }
  }

  return false
}

watch(
  [folderTree, onlineFolderTree],
  () => {
    const value = folderSelection.value

    if (!value || ['all', 'local', 'online'].includes(value)) {
      return
    }

    if (value.startsWith('folder:') && !treeContainsNode(folderTree.value, value)) {
      folderSelection.value = rootForScope(folderScope.value)
      return
    }

    if (value.startsWith('ytcat:') && !treeContainsNode(onlineFolderTree.value.children, value)) {
      folderSelection.value = rootForScope(folderScope.value)
      return
    }

    const playlistId = parseYoutubePlaylistNodeId(value)

    if (
      playlistId &&
      !importedYouTubePlaylists.value.some(playlist => playlist.playlistId === playlistId)
    ) {
      folderSelection.value = rootForScope(folderScope.value)
    }
  }
)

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
    void markYouTubePlaylistSeen('video', playlistId)
  }
})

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

  const expanded = new Set(expandedFolders.value)
  expanded.add('online')
  expanded.add(YOUTUBE_PLAYLIST_IMPORT_NODE_ID)
  expandedFolders.value = [...expanded]
}

function matchesFolderSelection(video) {
  const selection = folderSelection.value

  if (!selection || selection === 'all') {
    return true
  }

  if (selection === 'local') {
    return Boolean(video.localFilePath)
  }

  if (selection === 'online') {
    return Boolean(video.youtubeId)
  }

  if (selection === YOUTUBE_PLAYLIST_IMPORT_NODE_ID) {
    return Boolean(video.youtubeId) &&
      Array.isArray(video.playlistIds) &&
      video.playlistIds.length > 0
  }

  const importPlaylistId = parseYoutubePlaylistNodeId(selection)

  if (importPlaylistId) {
    return Array.isArray(video.playlistIds) &&
      video.playlistIds.includes(importPlaylistId)
  }

  if (selection.startsWith('folder:')) {
    const folder = selection.slice('folder:'.length)
    const path = String(video.localFilePath || '').replace(/\\/g, '/')

    return Boolean(path) && (path === folder || path.startsWith(`${folder}/`))
  }

  if (selection.startsWith('ytcat:')) {
    if (!video.youtubeId || video.importedFromPlaylist) {
      return false
    }

    const key = decodeURIComponent(selection.slice('ytcat:'.length))
    const category = String(video.category || '').trim() || UNCATEGORIZED_ONLINE

    return category === key
  }

  return true
}

const folderOptions = computed(() => {
  const options = []

  const walk = (nodes, depth = 0) => {
    for (const node of nodes) {
      const prefix = depth > 0 ? '— '.repeat(depth) : ''
      const count = node.count !== undefined ? ` (${node.count})` : ''

      options.push({
        label: `${prefix}${node.label}${count}`,
        value: node.id
      })

      walk(node.children ?? [], depth + 1)
    }
  }

  walk(folderTreeNodes.value)

  return options
})

const selectedPlaylist = computed(
  () => storeVideoLibrary.playlists.find(
    playlist => playlist.id === selectedPlaylistId.value
  ) ?? null
)

const filteredVideoPlaylists = computed(() => {
  const query = playlistSearch.value.trim().toLowerCase()

  if (!query) {
    return storeVideoLibrary.playlists
  }

  return storeVideoLibrary.playlists.filter(playlist =>
    String(playlist.name || '').toLowerCase().includes(query)
  )
})

/** Videos einer Playlist in der gespeicherten Playlist-Reihenfolge. */
const selectedPlaylistVideos = computed(() => {
  const playlist = selectedPlaylist.value

  if (!playlist) {
    return []
  }

  const byId = new Map(storeVideoLibrary.videos.map(video => [video.id, video]))

  return playlist.videoIds
    .map(id => byId.get(id))
    .filter(Boolean)
})

const {
  visibleItems: visiblePlaylistVideos,
  sentinelRef: playlistListSentinel,
  ensureItem: ensureVisiblePlaylistVideo
} = useProgressiveList(selectedPlaylistVideos, {chunkSize: 35})

function createVideoPlaylist(name) {
  const fallback = `Playlist ${storeVideoLibrary.playlists.length + 1}`

  if (typeof name === 'string') {
    const trimmed = name.trim() || fallback
    const playlist = storeVideoLibrary.createPlaylist(trimmed)
    selectedPlaylistId.value = playlist.id
    return playlist
  }

  let created = null

  $q.dialog({
    title: t('videoLibrary.newPlaylist'),
    prompt: {
      model: fallback,
      type: 'text'
    },
    cancel: true,
    persistent: true,
    ok: {
      label: t('videoLibrary.create'),
      color: 'primary'
    }
  }).onOk(value => {
    const playlist = storeVideoLibrary.createPlaylist(
      String(value || '').trim() || fallback
    )

    selectedPlaylistId.value = playlist.id
    created = playlist
  })

  return created
}

function createPlaylistWithVideo(video) {
  const fallback = `Playlist ${storeVideoLibrary.playlists.length + 1}`

  $q.dialog({
    title: t('videoLibrary.newPlaylist'),
    prompt: {
      model: fallback,
      type: 'text'
    },
    cancel: true,
    persistent: true,
    ok: {
      label: t('videoLibrary.create'),
      color: 'primary'
    }
  }).onOk(value => {
    const playlist = storeVideoLibrary.createPlaylist(
      String(value || '').trim() || fallback
    )

    storeVideoLibrary.toggleVideoInPlaylist(playlist.id, video.id)
    Notify.create({
      type: 'positive',
      message: t('videoLibrary.toast.addedToPlaylist', {
        video: video.name,
        playlist: playlist.name
      }),
      timeout: 1600
    })
  })
}

function renameVideoPlaylist(playlist) {
  if (!playlist) {
    return
  }

  $q.dialog({
    title: t('musicLibrary.renamePlaylistTitle'),
    prompt: {
      model: playlist.name,
      type: 'text'
    },
    cancel: true,
    persistent: true,
    ok: {
      label: t('global.label.save'),
      color: 'primary'
    }
  }).onOk(value => {
    const name = String(value || '').trim()

    if (name) {
      storeVideoLibrary.renamePlaylist(playlist.id, name)
    }
  })
}

function deleteVideoPlaylist(playlist) {
  if (!playlist) {
    return
  }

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
    storeVideoLibrary.deletePlaylist(playlist.id)

    if (selectedPlaylistId.value === playlist.id) {
      selectedPlaylistId.value = ''
    }
  })
}

function removeVideoFromPlaylist(video) {
  if (!selectedPlaylist.value || !video) {
    return
  }

  storeVideoLibrary.toggleVideoInPlaylist(selectedPlaylist.value.id, video.id)
}

function toggleVideoPlaylist(playlistId, videoId) {
  storeVideoLibrary.toggleVideoInPlaylist(playlistId, videoId)
}



/**
 * videoLibrary object computed to change based on filters
 * @type {ComputedRef<*[]>}
 */
const videoLibrary = computed(() => {
  let videos = baseFilteredVideos.value.filter(matchesFolderSelection)

  // SORT
  const direction = storeVideoLibrary.sortDirection === 'asc' ? 1 : -1
  const sortSelection = storeVideoLibrary.selectedSort

  // Helper: duration ascending, then name A-Z
  const sortByDuration = (a, b) =>
    (a.duration ?? 0) - (b.duration ?? 0) ||
    (a.name ?? '').localeCompare(b.name ?? '') ||
    (a.id ?? '').localeCompare(b.id ?? '')

  const sortByName = (a, b) =>
    (a.name ?? '').localeCompare(b.name ?? '') ||
    sortByDuration(a, b) ||
    (a.id ?? '').localeCompare(b.id ?? '')

  const videoArray = Array.isArray(videos) ? videos.slice() : []
  let sortedVideos
  if (sortSelection === 'Recently added') {
    sortedVideos = [...videoArray].sort((a, b) => {
      const primary = direction * ((a.createdAt ?? 0) - (b.createdAt ?? 0))
      if (primary !== 0) return primary
      return sortByDuration(a, b)
    })
  } else if (sortSelection === 'Name') {
    sortedVideos = [...videoArray].sort((a, b) => {
      const primary = direction * (a.name ?? '').localeCompare(b.name ?? '')
      if (primary !== 0) return primary
      return sortByDuration(a, b)
    })
  } else if (sortSelection === 'Last used') {
    sortedVideos = [...videoArray].sort((a, b) => {
      const primary = direction * ((a.lastUsedAt ?? 0) - (b.lastUsedAt ?? 0))
      if (primary !== 0) return primary
      return sortByDuration(a, b)
    })
  } else if (sortSelection === 'Category') {
    sortedVideos = [...videoArray].sort((a, b) => {
      const primary = direction * (a.category ?? '').localeCompare(b.category ?? '')
      if (primary !== 0) return primary
      return (a.duration ?? 0) - (b.duration ?? 0) || sortByName(a, b)
    })
  } else if (sortSelection === 'Type') {
    sortedVideos = [...videoArray].sort((a, b) => {
      const primary = direction * (a.type ?? '').localeCompare(b.type ?? '')
      if (primary !== 0) return primary
      return (a.duration ?? 0) - (b.duration ?? 0) || sortByName(a, b)
    })
  } else if (sortSelection === 'Duration') {
    sortedVideos = [...videoArray].sort((a, b) => {
      const primary = direction * ((a.duration ?? 0) - (b.duration ?? 0))
      if (primary !== 0) return primary
      return sortByName(a, b)
    })
  } else {
    sortedVideos = [...videoArray].sort((a, b) => sortByDuration(a, b))
  }
  videos = sortedVideos

  // Safety net: der Store räumt Duplikate bereits auf, hier wird
  // zusätzlich über die youtubeId (stabile Video-Identität) entdoppelt.
  const uniqueVideos = []
  const seenKeys = new Set()
  for (const video of videos) {
    const youtubeId = String(video.youtubeId ?? '').trim().toLowerCase()
    const key = youtubeId
      ? `yt:${youtubeId}`
      : video.id || (video.name + (video.duration ?? '') + (video.category ?? ''))
    if (key && seenKeys.has(key)) {
      continue
    }
    if (key) {
      seenKeys.add(key)
    }
    uniqueVideos.push(video)
  }

  return uniqueVideos
})

const {
  visibleItems: visibleVideos,
  sentinelRef: videoListSentinel,
  ensureItem: ensureVisibleVideo
} = useProgressiveList(videoLibrary, {chunkSize: 35})

// region PLAYER-FOKUS

let initialVideoFocusDone = false

function matchesVideoId(video, id) {
  if (!video || !id) {
    return false
  }

  const wanted = String(id)

  return video.id === wanted ||
    (Boolean(video.youtubeId) && String(video.youtubeId) === wanted)
}

function findFocusVideo(id) {
  if (!id) {
    return null
  }

  return storeVideoLibrary.videos.find(video => matchesVideoId(video, id)) ??
    null
}

function autoJumpEnabled() {
  return configStore.settings.libraryListAutoJump === true
}

function activeVideoListElement() {
  if (activeTab.value === 'playlists') {
    return selectedPlaylistId.value
      ? playlistVideoListRef.value
      : playlistListRef.value
  }

  return videoListRef.value
}

async function scrollVideoListToTop() {
  await nextTick()
  return scrollLibraryListToTop(activeVideoListElement())
}

async function scrollVideoRow(videoId, {playlist = false} = {}) {
  if (!autoJumpEnabled()) {
    return scrollVideoListToTop()
  }

  await nextTick()

  if (playlist) {
    ensureVisiblePlaylistVideo(item => item.id === videoId)
  } else {
    ensureVisibleVideo(item => item.id === videoId)
  }

  await nextTick()

  const list = playlist ? playlistVideoListRef.value : videoListRef.value
  const root = list?.$el ?? list
  const row = root?.querySelector?.(
    `[data-video-id="${cssEscape(videoId)}"]`
  )

  return scrollLibraryRowIntoView(row)
}

async function focusActiveVideoInView() {
  if (!storeVideoLibrary.isLoaded) {
    return false
  }

  if (!autoJumpEnabled()) {
    return scrollVideoListToTop()
  }

  const video = findFocusVideo(activeVideoId)

  if (!video) {
    return false
  }

  if (activeTab.value === 'videos') {
    const exists = videoLibrary.value.some(item => matchesVideoId(item, video.id))

    if (!exists) {
      return false
    }

    return scrollVideoRow(video.id)
  }

  if (activeTab.value === 'playlists') {
    if (!selectedPlaylist.value) {
      return false
    }

    const exists = selectedPlaylistVideos.value.some(item =>
      matchesVideoId(item, video.id)
    )

    if (!exists) {
      return false
    }

    return scrollVideoRow(video.id, {playlist: true})
  }

  return false
}

async function focusInitialPlayerVideo() {
  if (initialVideoFocusDone || !storeVideoLibrary.isLoaded) {
    return
  }

  const focusId = String(focusVideoId || '').trim()

  if (!focusId) {
    initialVideoFocusDone = true
    return
  }

  initialVideoFocusDone = true

  if (configStore.ready?.then) {
    await configStore.ready.catch(() => {})
  }

  await nextTick()
  const video = findFocusVideo(focusId)

  if (video) {
    await jumpToNewVideo(video, 'jump', {preserveSearch: false})
  }
}

watch(
  () => [storeVideoLibrary.isLoaded, focusVideoId],
  () => {
    if (!storeVideoLibrary.isLoaded) {
      return
    }

    if (!focusVideoId) {
      initialVideoFocusDone = true
      return
    }

    if (!initialVideoFocusDone) {
      void focusInitialPlayerVideo()
    }
  },
  {immediate: true}
)

// Bereits offene Bibliothek: Filter-/Baum-/Tab-Wechsel springen nur,
// wenn der aktive Player-Eintrag in der aktuellen Ansicht sichtbar ist.
watch(
  () => [
    search.value,
    storeVideoLibrary.localVideosOnly,
    storeVideoLibrary.selectedCategory,
    Array.isArray(storeVideoLibrary.selectedType)
      ? storeVideoLibrary.selectedType.join(',')
      : '',
    storeVideoLibrary.durationRange?.min ?? null,
    storeVideoLibrary.durationRange?.max ?? null,
    storeVideoLibrary.selectedSort,
    storeVideoLibrary.sortDirection,
    folderSelection.value,
    folderScope.value,
    activeTab.value,
    selectedPlaylistId.value,
    configStore.settings.libraryListAutoJump
  ],
  async () => {
    if (!storeVideoLibrary.isLoaded) {
      return
    }

    if (!initialVideoFocusDone && focusVideoId) {
      return
    }

    await nextTick()
    await focusActiveVideoInView()
  }
)

// missing youtubeIDs (for local dl)
const missingIdsDialogVisible = ref(false)
const missingYouTubeIds = ref([])
const missingIdsText = computed(() =>
  missingYouTubeIds.value
  .map(video => `${video.id} (${video.name})`)
  .join('\n')
)

const missingIdsCopyText = computed(() =>
  missingYouTubeIds.value
  .map(video => video.id)
  .join('\n')
)

// indicators
const videoDialogVisible = ref(false)
const editingVideoId = ref(null)
const deleteDialogVisible = ref(false)
const videoToDelete = ref(null)
const supportsFileSystemAccess = fileSystemService.isSupported()
const savedDirectoryHandle = ref(null)
const needsDirectoryPermission = ref(false)
const refreshingVideoFolder = ref(false)
const openVideoRowMenuId = ref('')

function toggleVideoRowMenu(videoId) {
  openVideoRowMenuId.value = openVideoRowMenuId.value === videoId ? '' : videoId
}

function setVideoRowMenuOpen(videoId, open) {
  if (open) {
    openVideoRowMenuId.value = videoId
  } else if (openVideoRowMenuId.value === videoId) {
    openVideoRowMenuId.value = ''
  }
}

// Ordner-Name für die Baum-Zeile (Anzahl steht bereits am Baum-Knoten).
const folderStatusLabel = computed(() => (
  savedDirectoryHandle.value?.name ||
  localFiles.videoName ||
  t('videoLibrary.noFolder')
))

const videoDialogMode = ref('edit')
const writingVideoRating = ref(false)

function updateVideoRating(video, value) {
  const nextRating = Math.min(5, Math.max(0, Math.round(Number(value) || 0)))

  storeVideoLibrary.setVideoRating(video.id, nextRating)
  void autoWriteVideoRating(video, nextRating)
}

function setVideoRating(video, stars) {
  updateVideoRating(video, video.rating === stars ? 0 : stars)
}

const videoWriteDisabledReason = computed(() => {
  const video = editingVideo.value

  if (!video?.localFilePath) {
    return t('fileRating.writeNoLocal')
  }

  if (!isRatingWriteSupported(video.localFilePath, 'video')) {
    return t('fileRating.writeUnsupported')
  }

  if (!fileSystemService.canWrite()) {
    return t('fileRating.writeDesktopOnly')
  }

  if (!localFiles.videoHandle) {
    return t('fileRating.writeNoHandle')
  }

  return ''
})

const canWriteVideoRating = computed(
  () => !videoWriteDisabledReason.value && !writingVideoRating.value
)

function videoRatingFailureMessage(reason) {
  const keys = {
    unsupported: 'writeUnsupported',
    'no-local': 'writeNoLocal',
    missing: 'writeMissing',
    permission: 'writePermission',
    'too-large': 'writeTooLarge',
    timeout: 'writeTimeout',
    'verify-failed': 'writeVerifyFailed',
    malformed: 'writeMalformed'
  }

  return t(`fileRating.${keys[reason] || 'writeFailed'}`)
}

async function writeVideoRatingToFile() {
  const video = editingVideo.value

  if (!video || writingVideoRating.value) {
    return
  }

  if (!canWriteVideoRating.value) {
    if (videoWriteDisabledReason.value) {
      Notify.create({
        type: 'warning',
        message: videoWriteDisabledReason.value
      })
    }

    return
  }

  writingVideoRating.value = true

  try {
    const rating = Number(video.rating) || 0
    const result = await storeVideoLibrary.writeVideoFileRating(video.id, rating)

    if (result?.ok) {
      Notify.create({
        type: 'positive',
        message: rating > 0
          ? t('fileRating.writeSuccess', {rating})
          : t('fileRating.writeRemoved')
      })
    } else {
      Notify.create({
        type: 'negative',
        timeout: 7000,
        message: videoRatingFailureMessage(result?.reason)
      })
    }
  } catch (error) {
    console.error('[Video] Bewertung schreiben fehlgeschlagen:', error)
    Notify.create({
      type: 'negative',
      message: t('fileRating.writeFailed')
    })
  } finally {
    writingVideoRating.value = false
  }
}

// Eintrag, der gerade bearbeitet wird (für Store-Toasts/Datei-Bewertung).
const editingVideo = computed(
  () => storeVideoLibrary.videos.find(
    video => video.id === editingVideoId.value
  ) || null
)

const deleteUsageCount = computed(() => {
  if (!videoToDelete.value) {
    return 0
  }

  const youtubeId = videoToDelete.value.youtubeId

  return storeWorkouts.workouts.filter(workout =>
    workout.playlist?.some(video =>
      video.youtubeId === youtubeId
    )
  ).length
})
// endregion

// region LIFECYCLE HOOKS
/**
 * Loads the saved video folder and prepares the first local video for playback.
 */
onMounted(async () => {
  await localFiles.init()

  if (!localFiles.supported) {
    return
  }

  const directoryHandle = localFiles.videoHandle

  if (!directoryHandle) {
    return
  }

  savedDirectoryHandle.value = directoryHandle

  const hasPermission = await localFiles.refreshPermission('video')

  needsDirectoryPermission.value = !hasPermission

  await refreshLocalAvailability()
})

// Der zentrale Offline-Hub kann den Ordner auch außerhalb dieser Seite
// verbinden/trennen. Dann Status nachziehen; das Auto-Matching macht
// der Video-Library-Store zentral.
watch(
  () => localFiles.revision,
  () => {
    savedDirectoryHandle.value = localFiles.videoHandle
    needsDirectoryPermission.value =
      Boolean(localFiles.videoHandle) && !localFiles.videoConnected

    if (localFiles.videoConnected) {
      void refreshLocalAvailability()
    }
  }
)
// endregion

// region FUNCTIONS
function onFileSearchSelect(result) {
  if (result?.store === 'video' && result.asset) {
    const video = storeVideoLibrary.videos.find(
      item => item.id === result.asset.id
    ) || result.asset

    selectVideo(video)
    void jumpToNewVideo(video, 'jump', {preserveSearch: true})
  }
}

const shuffleOrder = ref([])

function selectVideo(video) {
  shuffleOrder.value = []
  emit('select-video', video)
}

const {openFileLinkAsset: launchFileLinkAsset} = useFileLinkActions()

function openVideoFileLinkAsset(video, entry) {
  if (entry?.active && entry.store === 'video') {
    selectVideo(video)
    return
  }

  launchFileLinkAsset(entry)
}

// Der Player nutzt die aktuell sichtbare Liste oben als Wiedergabeliste
// (Videos-Tab: gefiltert/sortiert; Playlist-Detail: Playlist-Reihenfolge).
const activeVideoList = computed(() => {
  if (activeTab.value === 'videos') {
    return videoLibrary.value
  }

  return selectedPlaylist.value ? selectedPlaylistVideos.value : []
})

const playableActiveVideos = computed(
  () => activeVideoList.value.filter(Boolean)
)

const canPlayActiveList = computed(
  () => playableActiveVideos.value.length > 0
)

const activeListPlayLabel = computed(() => (
  activeTab.value === 'playlists'
    ? t('videoLibrary.playPlaylist')
    : t('videoLibrary.playVideos')
))

const activeListShuffleLabel = computed(() => (
  activeTab.value === 'playlists'
    ? t('videoLibrary.shufflePlaylist')
    : t('videoLibrary.shuffleVideos')
))

// Filter-, Sortier-, Baum- oder Tab-Wechsel heben eine Shuffle-Reihenfolge auf.
watch(activeVideoList, () => {
  shuffleOrder.value = []
})

const playbackList = computed(() => {
  const list = playableActiveVideos.value

  if (!shuffleOrder.value.length) {
    return list
  }

  const byId = new Map(list.map(video => [video.id, video]))
  const ordered = shuffleOrder.value
    .map(id => byId.get(id))
    .filter(Boolean)

  return ordered.length === list.length ? ordered : list
})

function shuffledVideoCopy(items) {
  const copy = [...items]

  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const current = copy[i]

    copy[i] = copy[j]
    copy[j] = current
  }

  return copy
}

function playActiveList() {
  shuffleOrder.value = []

  const first = playableActiveVideos.value[0]

  if (!first) {
    return
  }

  emit('select-video', first)
}

function playActiveListShuffled() {
  const list = shuffledVideoCopy(playableActiveVideos.value)

  if (!list.length) {
    return
  }

  shuffleOrder.value = list.map(video => video.id)
  emit('select-video', list[0])
}

watch(
  playbackList,
  list => emit('playback-list', list),
  {immediate: true}
)

function trackVideo(video) {
  // Charakterpunkte an: gemeinsames Fortschritts-Menü (Duration vorbelegt).
  if (trackCharacterPoints.value && skillProgressDialog.value) {
    skillProgressDialog.value.openWithPreset({
      kind: 'duration',
      domain: video?.trainingType === 'knowledge' ? 'knowledge' : 'workout',
      minutes: videoMinutes(video?.duration),
      estimatedMinutes: !(Number(video?.duration) > 0),
      category: videoCategories.includes(video?.category)
        ? video.category
        : undefined
    })

    return
  }

  storeWorkoutStatistics.trackVideo(video)

  Notify.create({
    type: 'positive',
    message: t('workoutBuilder.toast.tracked', {name: video.name})
  })
}

function confirmDeleteVideo(video) {
  videoToDelete.value = video
  deleteDialogVisible.value = true
}

function cancelDeleteVideo() {
  deleteDialogVisible.value = false
  videoToDelete.value = null
}

function executeDeleteVideo() {
  if (!videoToDelete.value) {
    return
  }

  storeVideoLibrary.deleteVideo(
    videoToDelete.value.id
  )

  cancelDeleteVideo()
}

async function connectLocalFolder() {
  if (!localFiles.supported) {
    Notify.create({
      type: 'negative',
      message: t('videoLibrary.toast.unsupported')
    })
    return
  }

  try {
    const connected = await localFiles.connect('video', {forcePick: true})

    if (!connected) {
      return
    }

    const directoryHandle = localFiles.videoHandle

    savedDirectoryHandle.value = directoryHandle
    needsDirectoryPermission.value = false

    await refreshLocalAvailability()

    Notify.create({
      type: 'positive',
      message: t('videoLibrary.toast.connected', {name: directoryHandle.name})
    })
  } catch (error) {
    console.error(error)

    Notify.create({
      type: 'negative',
      message: t('videoLibrary.toast.accessFailed')
    })
  }
}

// Requests access to the previously connected local video folder.
async function reconnectLocalFolder() {
  if (!localFiles.videoHandle) {
    return
  }

  try {
    const connected = await localFiles.connect('video')

    if (!connected) {
      return
    }

    savedDirectoryHandle.value = localFiles.videoHandle
    needsDirectoryPermission.value = false

    await refreshLocalAvailability()

    Notify.create({
      type: 'positive',
      message: t('videoLibrary.toast.folderConnected', {
        name: savedDirectoryHandle.value.name
      })
    })
  } catch (error) {
    console.error(error)

    Notify.create({
      type: 'negative',
      message: t('videoLibrary.toast.reconnectFailed')
    })
  }
}

// Compares all library videos with the currently connected local folder.
async function findMissingYouTubeIds() {
  if (!savedDirectoryHandle.value) {
    return
  }

  try {
    const hasPermission = await localFiles.refreshPermission('video')

    if (!hasPermission) {
      needsDirectoryPermission.value = true

      Notify.create({
        type: 'warning',
        message: t('videoLibrary.toast.reconnectFirst')
      })

      return
    }

    const videoFiles = await getVideoFiles(
      savedDirectoryHandle.value
    )

    const videoFileIndex = createVideoFileIndex(videoFiles)

    missingYouTubeIds.value = storeVideoLibrary.videos
    .filter(video => {
      if (!video.youtubeId) {
        return false
      }

      return !findMatchingVideoFile(
        video,
        videoFileIndex
      )
    })
    .filter((video, index, videos) =>
      videos.findIndex(
        item => item.youtubeId === video.youtubeId
      ) === index
    )
    .map(video => ({
      id: video.youtubeId,
      name: video.name
    }))

    missingIdsDialogVisible.value = true
  } catch (error) {
    console.error(
      'Could not find missing YouTube IDs:',
      error
    )

    Notify.create({
      type: 'negative',
      message: t('videoLibrary.toast.scanFailed')
    })
  }
}

// Copies the newline-separated IDs for the download script.
async function copyMissingIds() {
  try {
    await navigator.clipboard.writeText(
      missingIdsCopyText.value
    )

    Notify.create({
      type: 'positive',
      message: t('videoLibrary.toast.idsCopied')
    })
  } catch (error) {
    console.error(error)

    Notify.create({
      type: 'negative',
      message: t('videoLibrary.toast.copyFailed')
    })
  }
}

function openAddDialog() {
  editingVideoId.value = null
  videoDialogMode.value = 'add'
  videoDialogVisible.value = true
}

function openEditDialog(video) {
  editingVideoId.value = video.id
  videoDialogMode.value = 'edit'
  videoDialogVisible.value = true
}

function closeVideoDialog() {
  videoDialogVisible.value = false
  editingVideoId.value = null
}

function saveVideo(payload = {}, meta = {}) {
  const {field = null, done} = meta || {}
  const youtubeId = String(payload.youtubeId || '').trim()

  if (!payload.name?.trim()) {
    Notify.create({
      type: 'negative',
      message: t('videoLibrary.toast.nameRequired')
    })
    done?.(false)
    return
  }

  if (!youtubeId && !isStandaloneLocalVideo(editingVideo.value)) {
    Notify.create({
      type: 'negative',
      message: t('videoLibrary.toast.youtubeRequired')
    })
    done?.(false)
    return
  }

  // Prevent duplicate YouTube videos
  const existingVideo = youtubeId
    ? storeVideoLibrary.videos.find(
      video =>
        video.youtubeId === youtubeId &&
        video.id !== editingVideoId.value
    )
    : null

  if (existingVideo) {
    Notify.create({
      type: 'warning',
      message: t('videoLibrary.toast.alreadyExists')
    })
    done?.(false)
    return
  }

  const basePatch = {
    name: payload.name.trim(),
    originalTitle: String(payload.originalTitle || '').trim() || undefined,
    description: String(payload.description || '').trim(),
    comment: String(payload.comment || '').trim(),
    duration: payload.duration,
    category: payload.category || 'Mixed',
    type: payload.type || 'short',
    rating: Number(payload.rating) || 0,
    tags: Array.isArray(payload.tags) ? payload.tags : []
  }
  const youtubePatch = youtubeId
    ? {
      youtubeId,
      url: payload.url,
      startTime: payload.startTime ?? null
    }
    : {youtubeId: '', url: '', startTime: null}

  let addedVideo = null

  if (editingVideoId.value) {
    storeVideoLibrary.updateVideo({
      id: editingVideoId.value,
      ...basePatch,
      ...youtubePatch
    })

    Notify.create({
      type: 'positive',
      message: t('videoLibrary.toast.updated')
    })
  } else {
    addedVideo = storeVideoLibrary.addVideo({
      ...basePatch,
      ...youtubePatch,
      playbackRate: 1,
      repetitions: 1
    })

    Notify.create({
      type: 'positive',
      message: t('videoLibrary.toast.added')
    })
  }

  done?.(true)

  // Feld-Mini-Dialoge bleiben in der Ansicht des Eintrags offen.
  if (field) {
    return
  }

  closeVideoDialog()

  const newVideoMode = configStore.settings.videoLibraryNewVideoMode === 'newest-top'
    ? 'newest-top'
    : (configStore.settings.videoLibraryNewVideoMode === 'off' ||
      configStore.settings.videoLibraryAutoJump === false)
      ? 'off'
      : 'jump'

  if (addedVideo && newVideoMode !== 'off') {
    void jumpToNewVideo(addedVideo, newVideoMode)
  }
}

function isStandaloneLocalVideo(video) {
  return Boolean(
    video &&
    video.localFilePath &&
    !video.youtubeId &&
    !video.sourceId
  )
}

async function jumpToNewVideo(
  video,
  mode = 'jump',
  {preserveSearch = false} = {}
) {
  const videoId = String(video?.id || '').trim()

  if (!videoId) {
    return
  }

  if (!autoJumpEnabled()) {
    if (mode === 'newest-top') {
      storeVideoLibrary.setSelectedSort('Recently added')
      storeVideoLibrary.setSortDirection('desc')
      await nextTick()
    }

    return scrollVideoListToTop()
  }

  activeTab.value = 'videos'

  if (!preserveSearch) {
    search.value = ''
  }

  if (storeVideoLibrary.localVideosOnly) {
    storeVideoLibrary.setLocalVideosOnly(false)
  }

  if (
    storeVideoLibrary.selectedCategory !== 'ALL' &&
    storeVideoLibrary.selectedCategory !== video.category
  ) {
    storeVideoLibrary.setSelectedCategory('ALL')
  }

  const selectedTypes = Array.isArray(storeVideoLibrary.selectedType)
    ? storeVideoLibrary.selectedType
    : []

  if (
    selectedTypes.length &&
    video.type &&
    !selectedTypes.includes(video.type)
  ) {
    storeVideoLibrary.setSelectedType([...selectedTypes, video.type])
  }

  if (Number.isFinite(video.duration)) {
    const minutes = video.duration / 60
    const {min, max} = storeVideoLibrary.durationRange

    if (minutes < min || (max !== 180 && minutes > max)) {
      storeVideoLibrary.setDurationRange({min: 0, max: 180})
    }
  }

  if (mode === 'newest-top') {
    storeVideoLibrary.setSelectedSort('Recently added')
    storeVideoLibrary.setSortDirection('desc')
  }

  const youtubeId = String(
    video.youtubeId || extractYouTubeId(video.url) || ''
  ).trim()
  let targetScope = 'all'
  let targetSelection = 'all'
  const expandIds = []

  const importedPlaylistId = video.importedFromPlaylist &&
    Array.isArray(video.playlistIds)
    ? video.playlistIds.find(playlistId =>
      importedYouTubePlaylists.value.some(playlist => playlist.playlistId === playlistId)
    ) || ''
    : ''

  if (importedPlaylistId && storeVideoLibrary.selectedCategory !== 'ALL') {
    storeVideoLibrary.setSelectedCategory('ALL')
  }

  if (youtubeId) {
    if (importedPlaylistId) {
      targetScope = 'online'
      targetSelection = youtubePlaylistNodeId(importedPlaylistId)
      expandIds.push('online', YOUTUBE_PLAYLIST_IMPORT_NODE_ID)
    } else {
      const categoryKey = String(video.category || '').trim() || UNCATEGORIZED_ONLINE

      targetScope = 'online'
      targetSelection = `ytcat:${encodeURIComponent(categoryKey)}`
      expandIds.push('online')
    }
  } else if (video.localFilePath) {
    const parts = String(video.localFilePath)
      .replace(/\\/g, '/')
      .split('/')
      .filter(Boolean)

    parts.pop()

    const folderPath = parts.join('/')
    let currentPath = ''

    targetScope = 'local'
    targetSelection = folderPath ? `folder:${folderPath}` : 'local'
    expandIds.push('local')

    for (const part of parts) {
      currentPath = currentPath ? `${currentPath}/${part}` : part
      expandIds.push(`folder:${currentPath}`)
    }
  }

  folderScope.value = targetScope

  const nextExpanded = new Set(expandedFolders.value)

  for (const id of expandIds) {
    nextExpanded.add(id)
  }

  expandedFolders.value = [...nextExpanded]

  await nextTick()
  folderSelection.value = targetSelection
  await nextTick()
  await nextTick()

  const listRoot = videoListRef.value?.$el ?? videoListRef.value
  const reduceMotion = typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const behavior = reduceMotion ? 'auto' : 'smooth'

  if (mode === 'newest-top') {
    if (typeof listRoot?.scrollTo === 'function') {
      listRoot.scrollTo({top: 0, behavior})
    } else if (listRoot) {
      listRoot.scrollTop = 0
    }

    return
  }

  ensureVisibleVideo(item => item.id === videoId)
  await nextTick()

  const escapedId = typeof CSS !== 'undefined' && CSS.escape
    ? CSS.escape(videoId)
    : videoId
  const row = listRoot?.querySelector?.(`[data-video-id="${escapedId}"]`)

  if (row) {
    row.scrollIntoView({
      block: 'nearest',
      behavior
    })
  }
}

function isLocalVideoAvailable(video) {
  return storeVideoLibrary.isLocalVideoAvailable(video)
}

async function refreshLocalAvailability() {
  await storeVideoLibrary.refreshLocalAvailability(savedDirectoryHandle.value || null)
}

// endregion
</script>

<style lang="scss">
.video-library__item-actions {
  align-self: center;
  align-items: center;
  justify-content: center;
}

.video-library__online-add {
  flex: 0 0 auto;
  margin-left: 3px;
}

.video-library__rating-badge {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  font-size: 0.72rem;
  font-weight: 500;
  color: var(--q-primary);
}

.video-library__rating-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
}

.video-library__rating-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  min-height: 32px;
  padding: 2px 8px 2px 16px;
}

.video-library__rating-label {
  font-size: 12px;
  line-height: 32px;
  white-space: nowrap;
}

.video-library__rating-side {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
}

.video-library__dialog-rating {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.video-library__dialog-caption {
  color: color-mix(in srgb, currentColor 55%, transparent);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.video-library__title-row {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 4px;
  min-width: 0;
  overflow: hidden;
}

.video-library__title {
  flex: 0 1 auto;
  min-width: 0;
}

.video-library__title-row > :not(.video-library__title) {
  flex: 0 0 auto;
}

/* Listenbereich füllt die feste Body-Höhe komplett aus (kein Leerraum unter
   der Liste, wenn der Baum höher ist); Liste und Baum scrollen intern. */
.video-library__body {
  height: 50vh;
  min-height: 280px;
}

.video-library__body .library-layout__main {
  height: 100%;
  min-height: 0;
  overflow: hidden;
}

.video-library__body .library-layout__tree {
  max-height: 100%;
  overflow-y: auto;
}

.video-library__body .video-library__list {
  flex: 1 1 auto;
  min-height: 0;
  max-height: none;
  overflow-y: auto;
}

.video-library__playlists-tab {
  min-width: 0;
}

.video-library__playlist-list,
.video-library__playlist-videos {
  max-height: 50vh;
  overflow-y: auto;
}

.video-library__playlist-empty {
  padding: 24px 16px;
  font-size: 13px;
  text-align: center;
}

.video-meta-overline {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 9px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  opacity: 0.6;
  line-height: 1.1;
  margin-bottom: 2px;
}

.video-meta-overline__category {
  font-weight: 400;
}

.video-meta-overline--active {
  opacity: 1;
}

.video-meta-overline--active .video-meta-overline__category {
  color: var(--q-primary);
}

.video-item-active-secondary .video-meta-overline {
  opacity: 0.9;
}

.video-item-active-secondary .video-meta-overline--active {
  opacity: 1;
}

// ...
.library-btn {
  border: 0 !important;
}

// VIDEO ITEM
// Aktiver Eintrag: dunkler Farbverlauf wie im AudioPlayer, aber deutlich
// abgedunkelt, damit weiße Schrift gut lesbar bleibt.
.video-item-active-secondary {
  background: linear-gradient(
    355deg,
    color-mix(in srgb, var(--q-primary) 60%, black),
    color-mix(in srgb, var(--q-primary) 30%, black)
  );
  color: white;
}

.video-item-active-secondary .q-item__label {
  color: white;
}

.video-item-active-secondary .q-item__label--caption {
  color: rgba(255, 255, 255, 0.7) !important;
}

.body--dark .video-item-active-secondary .q-item__label--caption {
  color: rgba(255, 255, 255, 0.7) !important;
}

.q-item:not(.video-item-active-secondary) .q-item__label--caption {
  color: rgba(0, 0, 0, 0.54) !important;
}

.body--dark .q-item:not(.video-item-active-secondary) .q-item__label--caption {
  color: rgba(255, 255, 255, 0.7) !important;
}

.video-item-active-secondary .library-btn {
  color: white;
}

.offline-icon-active {
  color: var(--q-primary);
  filter: brightness(0.7);
}

body.body--dark .offline-icon-active {
  filter: brightness(1.4);
}

/* Video-Playlist: aktiver/aktuell spielender Eintrag in Primary-Optik. */
.video-library__playlist-videos .video-item-active-secondary {
  background: color-mix(in srgb, var(--q-primary) 14%, transparent);
  color: var(--q-primary);
}

.video-library__playlist-videos .video-item-active-secondary .q-item__label {
  color: var(--q-primary);
  font-weight: 600;
}

.video-library__playlist-videos .video-item-active-secondary .q-item__label--caption {
  color: color-mix(in srgb, var(--q-primary) 72%, transparent) !important;
  font-weight: 400;
}

.video-library__playlist-videos .video-item-active-secondary .q-icon {
  color: var(--q-primary);
}
</style>
