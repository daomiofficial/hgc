<template>
  <!-- STATUS -->
  <q-card-section class="q-pt-sm q-pb-sm">
    <div class="row items-center q-gutter-sm">
      <div class="col text-caption text-grey-6">
        {{ savedDirectoryHandle?.name || localFiles.videoName || 'Kein Ordner verbunden' }}
        <span v-if="localVideoCount">
          · {{ availableLocalVideoCount }} lokal
        </span>
        <span v-if="missingLocalVideoCount">
          · {{ missingLocalVideoCount }} fehlen
        </span>
        <span v-if="refreshingVideoFolder">
          · Aktualisiere …
        </span>
      </div>

      <div class="video-library__status-actions row items-center">
        <q-btn
          dense
          flat
          round
          class="toolbar-btn"
          icon="mdi-sync"
          :loading="refreshingVideoFolder"
          :disable="!savedDirectoryHandle || needsDirectoryPermission || refreshingVideoFolder"
          @click="refreshVideoFolder"
        >
          <q-tooltip>Mit Ordner synchronisieren</q-tooltip>
        </q-btn>

        <OfflineFilesButton />
      </div>
    </div>
  </q-card-section>

  <!-- TOOLBAR -->
  <q-card-section class="q-gutter-sm q-pb-none">
    <div class="row items-center q-gutter-x-sm">
      <!-- INPUT: SEARCH VIDEO -->
      <FileSearchInput
        v-if="activeTab === 'videos'"
        v-model="search"
        :types="['video']"
        placeholder="Search videos..."
        class="col"
        @select="onFileSearchSelect"
      />

      <!-- BUTTON: ADD VIDEO -->
      <q-btn
        color="primary"
        icon="add"
        :label="$q.screen.lt.sm ? undefined : 'Add Video'"
        :aria-label="$q.screen.lt.sm ? 'Add Video' : undefined"
        @click="openAddDialog"
      />

      <!-- BUTTON: RECONNECT FOLDER -->
      <q-btn
        v-if="needsDirectoryPermission"
        color="accent"
        icon="folder_open"
        :label="$q.screen.lt.sm ? undefined : 'Reconnect Folder'"
        :aria-label="$q.screen.lt.sm ? 'Reconnect Folder' : undefined"
        @click="reconnectLocalFolder"
      >
        <q-tooltip>
          Allow HGC to access the previously connected folder again
        </q-tooltip>
      </q-btn>


      <!-- MENU: ADDITIONAL ACTIONS -->
      <q-btn
        v-if="savedDirectoryHandle && !needsDirectoryPermission"
        flat
        round
        dense
        class="toolbar-btn"
        icon="mdi-dots-vertical"
        aria-label="More video library actions"
      >
        <q-tooltip>More actions</q-tooltip>

        <q-menu anchor="bottom right" self="top right">
          <q-list style="min-width: 200px">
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
                Missing YouTube IDs
              </q-item-section>
            </q-item>
          </q-list>
        </q-menu>
      </q-btn>
    </div>

    <ConnectFolderDialog
      v-if="!savedDirectoryHandle"
      label="No local video folder connected."
      cta="Connect folder"
      :supported="supportsFileSystemAccess"
      unsupported-label="Local folder access is not supported in this browser."
      class="q-mt-sm"
      @connect="connectLocalFolder"
    />
  </q-card-section>

  <!-- TABS: Videos / Playlists -->
  <q-card-section class="q-pt-none q-pb-none">
    <div class="video-library__tabbar">
      <q-tabs
        v-model="activeTab"
        dense
        no-caps
        align="left"
        class="text-primary video-library__tabs"
      >
        <q-tab name="videos" icon="mdi-video-outline" label="Videos" />
        <q-tab name="playlists" icon="mdi-playlist-play" label="Playlists" />
      </q-tabs>
    </div>
  </q-card-section>

  <!-- FILTERS -->
  <q-card-section v-if="activeTab === 'videos'">
    <VideoLibraryFilterToolbar @reset="resetLibraryFilters"/>

    <q-select
      v-if="$q.screen.lt.sm"
      v-model="folderSelection"
      :options="folderOptions"
      emit-value
      map-options
      outlined
      dense
      options-dense
      label="Ordner"
      class="q-mt-sm"
      @update:model-value="syncScopeFromSelection"
    />
  </q-card-section>

  <!-- VIDEOS (LIST + FOLDER TREE) -->
  <div v-if="activeTab === 'videos'" class="video-library__layout">
    <aside
      v-if="$q.screen.gt.sm"
      class="video-library__folders"
    >
      <MediaFileTree
        v-model="folderSelection"
        v-model:expanded="expandedFolders"
        :scope="folderScope"
        :scopes="folderScopes"
        :nodes-by-scope="folderNodesByScope"
        @update:scope="setFolderScope"
      />
    </aside>

    <div class="video-library__main">
    <q-separator/>
    <q-list
      ref="videoListRef"
      :key="$q.dark.isActive"
      separator
      style="max-height: 50vh"
      class="scroll video-library__list"
    >
      <q-item
        v-for="video in videoLibrary"
        :key="video.id"
        clickable
        :active="isActiveVideo(video)"
        active-class="video-item-active-secondary"
        v-local-thumb="video.localFilePath || ''"
        :data-video-id="video.id"
        class="video-library__item"
        @click="selectVideo(video)"
      >
        <q-item-section side class="video-library__thumb-section">
          <div class="video-library__thumb-frame">
            <q-img
              v-if="videoThumbnailUrl(video)"
              :src="videoThumbnailUrl(video)"
              fit="cover"
              no-spinner
              class="video-library__thumb-image"
            />
            <div
              v-else
              class="video-library__thumb-placeholder"
              aria-hidden="true"
            />
          </div>
        </q-item-section>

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
          <q-item-label class="row items-center q-gutter-sm">
            <span>
              <!-- VIDEO TITLE -->
              {{ video.name }}

              <!-- OFFLINE BADGE / ICON -->
              <q-badge
                v-if="isLocalVideoAvailable(video) && !$q.screen.lt.sm"
                :class="isActiveVideo(video) ? 'background-blue' : 'background-red'"
                label="Local"
              />
              <q-icon
                v-if="isLocalVideoAvailable(video) && $q.screen.lt.sm"
                :class="isActiveVideo(video) ? 'offline-icon-active' : 'text-primary'"
                name="o_offline_pin"
                size="12px"
              >
                <q-tooltip>Offline verfügbar</q-tooltip>
              </q-icon>

              <q-icon
                v-if="videoFileLinks(video).length"
                name="mdi-link-variant"
                size="13px"
                class="q-ml-xs text-primary"
              >
                <q-tooltip>In einem File Link</q-tooltip>
              </q-icon>
            </span>
          </q-item-label>

          <q-item-label
            v-if="video.description"
            caption
            style="font-size: 11px;"
          >
            {{ video.description }}
          </q-item-label>

          <VideoTagChips
            :tags="video.tags"
            style="margin-top: 6px"
          />
        </q-item-section>

        <q-item-section side class="video-library__item-actions">
          <q-btn
            flat
            round
            dense
            icon="more_vert"
            class="library-btn toolbar-btn"
            aria-label="Video-Menü"
            @click.stop
          >
            <q-menu
              anchor="bottom right"
              self="top right"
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
                  <q-item-section>Eintrag bearbeiten</q-item-section>
                </q-item>

                <q-separator />

                <q-item
                  clickable
                  v-close-popup
                  @click.stop="createVideoFileLink(video)"
                >
                  <q-item-section avatar>
                    <q-icon name="mdi-link-variant" />
                  </q-item-section>
                  <q-item-section>File Link anlegen</q-item-section>
                </q-item>

                <template v-if="storeVideoLibrary.playlists.length">
                  <q-separator />
                  <q-item-label header>Playlists</q-item-label>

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
                  <q-item-section>Neue Playlist …</q-item-section>
                </q-item>

                <q-item
                  clickable
                  v-close-popup
                  @click.stop="trackVideo(video)"
                >
                  <q-item-section avatar>
                    <q-icon name="fitness_center" />
                  </q-item-section>
                  <q-item-section>Training tracken</q-item-section>
                </q-item>

                <q-item
                  clickable
                  v-close-popup
                  @click.stop="confirmDeleteVideo(video)"
                >
                  <q-item-section avatar>
                    <q-icon name="delete" />
                  </q-item-section>
                  <q-item-section>Video löschen</q-item-section>
                </q-item>
              </q-list>
            </q-menu>
          </q-btn>
        </q-item-section>
      </q-item>

      <q-item v-if="videoLibrary.length === 0">
        <q-item-section class="text-center text-grey">
          No videos found.
        </q-item-section>
      </q-item>
    </q-list>
    </div>

  </div>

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
          placeholder="Playlist suchen"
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
          label="Neue Playlist"
          @click="createVideoPlaylist"
        />
      </div>

      <q-list
        v-if="filteredVideoPlaylists.length"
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
              {{ playlist.videoIds.length }} {{ playlist.videoIds.length === 1 ? 'Video' : 'Videos' }}
            </q-item-label>
          </q-item-section>

          <q-item-section side>
            <q-btn
              class="toolbar-btn"
              flat round dense
              icon="mdi-dots-vertical"
              aria-label="Playlist-Menü"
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
                    <q-item-section>Umbenennen</q-item-section>
                  </q-item>

                  <q-item
                    clickable
                    v-close-popup
                    @click.stop="deleteVideoPlaylist(playlist)"
                  >
                    <q-item-section avatar>
                      <q-icon name="delete" />
                    </q-item-section>
                    <q-item-section>Löschen</q-item-section>
                  </q-item>
                </q-list>
              </q-menu>
            </q-btn>
          </q-item-section>
        </q-item>
      </q-list>

      <div v-else class="video-library__playlist-empty text-grey-6">
        {{ playlistSearch.trim()
          ? 'Keine Playlist gefunden.'
          : 'Noch keine Playlists. Lege oben eine neue an.' }}
      </div>
    </template>

    <template v-else>
      <div class="video-library__playlist-head row items-center q-gutter-sm q-mb-sm">
        <q-btn
          class="toolbar-btn"
          flat round dense
          icon="mdi-arrow-left"
          aria-label="Zurück zu den Playlists"
          @click="selectedPlaylistId = ''"
        >
          <q-tooltip>Zurück zu den Playlists</q-tooltip>
        </q-btn>

        <div class="col" style="min-width: 0">
          <div class="text-subtitle1 ellipsis">{{ selectedPlaylist.name }}</div>
          <div class="text-caption text-grey-6">
            {{ selectedPlaylist.videoIds.length }} {{ selectedPlaylist.videoIds.length === 1 ? 'Video' : 'Videos' }}
          </div>
        </div>

        <q-btn
          class="toolbar-btn"
          flat round dense
          icon="mdi-dots-vertical"
          aria-label="Playlist-Menü"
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
                <q-item-section>Umbenennen</q-item-section>
              </q-item>

              <q-item
                clickable
                v-close-popup
                @click.stop="deleteVideoPlaylist(selectedPlaylist)"
              >
                <q-item-section avatar>
                  <q-icon name="delete" />
                </q-item-section>
                <q-item-section>Löschen</q-item-section>
              </q-item>
            </q-list>
          </q-menu>
        </q-btn>
      </div>

      <q-list
        v-if="selectedPlaylistVideos.length"
        dense
        separator
        class="scroll video-library__playlist-videos"
      >
        <q-item
          v-for="video in selectedPlaylistVideos"
          :key="video.id"
          clickable
          :active="isActiveVideo(video)"
          active-class="video-item-active-secondary"
          v-local-thumb="video.localFilePath || ''"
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

          <q-item-section side>
            <q-btn
              class="toolbar-btn"
              flat round dense
              icon="mdi-playlist-remove"
              :aria-label="`${video.name} aus Playlist entfernen`"
              @click.stop="removeVideoFromPlaylist(video)"
            >
              <q-tooltip>Aus Playlist entfernen</q-tooltip>
            </q-btn>
          </q-item-section>
        </q-item>
      </q-list>

      <div v-else class="video-library__playlist-empty text-grey-6">
        Diese Playlist ist leer. Füge Videos über das 3-Punkte-Menü in der Videos-Ansicht hinzu.
      </div>
    </template>
  </q-card-section>

  <!-- ------- -->
  <!-- DIALOGS -->
  <!-- ------- -->

  <!-- DIALOG: ADD / EDIT VIDEO -->
  <q-dialog v-model="videoDialogVisible">
    <q-card style="width: 500px; max-width: 90vw;">
      <!-- header -->
      <q-card-section class="row items-center">
        <div class="text-h6">
          {{ editingVideoId ? 'Edit Video' : 'Add Video' }}
        </div>

        <q-space/>

        <q-btn
          flat round dense
          icon="close"
          @click="closeVideoDialog"
        />
      </q-card-section>

      <q-separator/>

      <!-- content -->
      <q-card-section class="q-gutter-md">
        <q-input
          v-model="videoForm.name"
          outlined
          dense
          label="Title"
        />

        <q-input
          v-if="editingVideo?.localFilePath"
          :model-value="editingVideo.localFilePath"
          outlined
          dense
          readonly
          label="Lokaler Dateipfad"
          hint="Datei im verbundenen Videoordner – wird hier nicht verändert."
        >
          <template #prepend>
            <q-icon name="mdi-folder-play-outline" />
          </template>
        </q-input>

        <q-input
          v-model="videoForm.originalTitle"
          outlined
          dense
          label="Original Title"
          hint="Optional · used for local video matching"
        />

        <q-input
          v-model="videoForm.youtubeId"
          outlined
          dense
          clearable
          label="YouTube URL or ID"
        >
          <template #prepend>
            <q-icon name="mdi-youtube" />
          </template>
        </q-input>

        <q-input
          v-if="dialogYoutubeId"
          :model-value="`https://www.youtube.com/watch?v=${dialogYoutubeId}`"
          outlined
          dense
          readonly
          label="Online-Pfad"
        >
          <template #prepend>
            <q-icon name="mdi-link-variant" />
          </template>
        </q-input>

        <div
          v-if="dialogYoutubeId"
          class="edit-video__preview"
        >
          <img
            :src="`https://i.ytimg.com/vi/${dialogYoutubeId}/hqdefault.jpg`"
            alt="YouTube-Vorschau"
          >
        </div>

        <q-input
          v-model="videoForm.description"
          outlined
          dense
          label="Description"
          hint="z. B. Yin Yoga, Grounding Practice, HIIT, cat cow usw."
        />

        <div class="row q-gutter-md items-start">
          <q-input
            v-model="videoForm.duration"
            outlined
            dense
            label="Duration"
            hint="z. B. 10m, 45m oder 1h 15m"
            class="col"
          />

          <q-select
            v-model="videoForm.type"
            outlined
            dense
            label="Type"
            :options="typeOptions"
            option-label="label"
            option-value="value"
            emit-value
            map-options
            class="col"
          />
        </div>

        <q-select
          v-model="videoForm.category"
          outlined
          dense
          label="Category"
          :options="categoryOptions"
        />

        <q-select
          v-model="videoForm.tags"
          outlined
          dense
          multiple
          use-input
          use-chips
          new-value-mode="add-unique"
          input-debounce="0"
          label="Tags"
          hint="Select existing tags or type a new one and press Enter"
          :options="tagOptions"
          @filter="filterTagOptions"
          @update:model-value="resetTagOptions"
        />
      </q-card-section>

      <!-- footer -->
      <q-card-actions align="right">
        <q-btn
          flat
          label="Cancel"
          @click="closeVideoDialog"
        />

        <q-btn
          color="primary"
          label="Save"
          @click="saveVideo"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- DIALOG: DELETE CONFIRMATION -->
  <q-dialog v-model="deleteDialogVisible">
    <q-card style="width: 450px; max-width: 90vw;">
      <q-card-section>
        <div class="text-h6">
          Delete Video?
        </div>
      </q-card-section>

      <q-card-section>
        <div>
          Are you sure you want to delete
          <strong>{{ videoToDelete?.name }}</strong>
          from the video library?
        </div>

        <div
          v-if="deleteUsageCount > 0"
          class="q-mt-md text-warning"
        >
          <q-icon name="warning" class="q-mr-sm"/>

          This video is currently used in
          {{ deleteUsageCount }}
          {{ deleteUsageCount === 1 ? 'workout' : 'workouts' }}.
          Existing workouts will not be changed.
        </div>
      </q-card-section>

      <q-card-actions align="right">
        <q-btn
          flat
          label="Cancel"
          @click="cancelDeleteVideo"
        />

        <q-btn
          color="negative"
          label="Delete"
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
          Missing YouTube IDs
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
          {{ missingYouTubeIds.length }} videos are missing locally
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
          label="Close"
          v-close-popup
        />

        <q-btn
          color="primary"
          icon="content_copy"
          label="Copy IDs"
          :disable="!missingIdsText"
          @click="copyMissingIds"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- Gemeinsames Fortschritts-Menü (nur Dialog, Trigger sind die Zeilen) -->
  <SkillProgressDialog
    ref="skillProgressDialog"
    hide-trigger
  />
</template>

<script setup>
// region IMPORTS

import {computed, nextTick, onMounted, reactive, ref, watch} from 'vue'
import {Notify, useQuasar} from 'quasar'

import {useStoreVideoLibrary} from '@/stores/workout/storeVideoLibrary'
import {useStoreWorkouts} from '@/stores/workout/storeWorkouts'
import {useStoreWorkoutStatistics} from '@/stores/workout/storeWorkoutStatistics'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'

import {extractYouTubeId} from '@/utils/youtube'
import {fileSystemService} from '@/services/files/fileSystemService'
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
import {formatVideoDuration, formatDurationInput, parseDuration} from '@/utils/timeUtils'

import VideoLibraryFilterToolbar from "@/components/video-library/VideoLibraryFilterToolbar.vue";
import VideoTagChips from "@/components/video-library/VideoTagChips.vue";
import ImpactDot from '@/components/workout/ImpactDot.vue'
import ConnectFolderDialog from '@/components/localFiles/ConnectFolderDialog.vue'
import OfflineFilesButton from '@/components/localFiles/OfflineFilesButton.vue'
import MediaFileTree from '@/components/files/MediaFileTree.vue'
import FileSearchInput from '@/components/files/FileSearchInput.vue'
import SkillProgressDialog from '@/components/skilltree/SkillProgressDialog.vue'
import {videoMinutes} from '@/utils/skilltree/trackingRewards'

// endregion

const {activeVideoId} = defineProps({
  activeVideoId: {
    type: String,
    default: null
  }
})

const emit = defineEmits(['select-video', 'playback-list'])

// region VARIABLES
// framework
const $q = useQuasar()

// stores
const storeVideoLibrary = useStoreVideoLibrary()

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
  if (!activeVideoId || !video) {
    return false
  }

  return video.youtubeId === activeVideoId || video.id === activeVideoId
}

const localVideoCount = computed(() =>
  storeVideoLibrary.videos.filter(video => Boolean(video.localFilePath)).length
)

const availableLocalVideoCount = computed(() =>
  storeVideoLibrary.videos.filter(video =>
    Boolean(video.localFilePath) &&
    storeVideoLibrary.isLocalVideoAvailable(video)
  ).length
)

const missingLocalVideoCount = computed(() => {
  if (!localFiles.videoConnected) {
    return 0
  }

  return Math.max(0, localVideoCount.value - availableLocalVideoCount.value)
})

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

  return youtubeId
    ? `https://i.ytimg.com/vi/${youtubeId}/mqdefault.jpg`
    : ''
}

async function createVideoFileLink(video) {
  if (!video?.id) {
    return
  }

  if (videoFileLinks(video).length > 0) {
    Notify.create({
      type: 'info',
      message: `„${video.name}“ ist bereits in einem File Link.`,
      timeout: 1800
    })

    return
  }

  await fileLinks.createLink({
    title: video.name || video.originalTitle || 'Video',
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
    message: `File Link für „${video.name}“ angelegt.`,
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
const videoListRef = ref(null)

const {
  requestThumbnail: requestLocalVideoThumbnail,
  thumbnailFor: localVideoThumbnailFor,
  resetThumbnails: resetLocalVideoThumbnails
} = useLocalVideoThumbnails()

const observedLocalThumbPaths = new WeakMap()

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
  }
}

watch(
  () => localFiles.revision,
  () => {
    resetLocalVideoThumbnails()

    for (const video of storeVideoLibrary.videos) {
      if (video.localFilePath) {
        requestLocalVideoThumbnail(video.localFilePath)
      }
    }
  }
)

// ref
const search = ref('')
const folderSelection = ref('all')
const folderScope = ref('all')
const selectedPlaylistId = ref('')
const activeTab = ref('videos')
const playlistSearch = ref('')
const expandedFolders = ref(['all', 'local', 'youtube'])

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
  search.value = ''
  folderScope.value = 'all'
  folderSelection.value = 'all'
}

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
    videos = videos.filter(video => video.category === selectedCategory)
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

const onlineFolderTree = computed(() => {
  const onlineVideos = storeVideoLibrary.videos.filter(video =>
    Boolean(video.youtubeId)
  )
  const groups = new Map()

  for (const video of onlineVideos) {
    const category = String(video.category || '').trim()
    const key = category || UNCATEGORIZED_ONLINE

    if (!groups.has(key)) {
      groups.set(key, {
        id: `ytcat:${encodeURIComponent(key)}`,
        label: category || 'Ohne Kategorie',
        count: 0,
        children: []
      })
    }

    groups.get(key).count += 1
  }

  const children = [...groups.values()].sort((a, b) => {
    if (a.label === 'Ohne Kategorie') return 1
    if (b.label === 'Ohne Kategorie') return -1

    return a.label.localeCompare(b.label, 'de')
  })

  return {
    id: 'youtube',
    label: 'YouTube',
    count: onlineVideos.length,
    children
  }
})

const localFolderNode = computed(() => ({
  id: 'local',
  label: 'Lokal',
  count: storeVideoLibrary.videos.filter(video => video.localFilePath).length,
  children: folderTree.value
}))

const folderTreeNodes = computed(() => [
  {
    id: 'all',
    label: 'Alle Videos',
    count: storeVideoLibrary.videos.length,
    children: [
      localFolderNode.value,
      onlineFolderTree.value
    ]
  }
])

const folderScopes = [
  {label: 'Alle', value: 'all'},
  {label: 'Lokal', value: 'local'},
  {label: 'Online', value: 'online'}
]

const folderNodesByScope = computed(() => ({
  all: folderTreeNodes.value,
  local: [localFolderNode.value],
  online: [onlineFolderTree.value]
}))

function rootForScope(scope) {
  return scope === 'local'
    ? 'local'
    : (scope === 'online' ? 'youtube' : 'all')
}

function setFolderScope(scope) {
  folderScope.value = scope
  folderSelection.value = rootForScope(scope)
}

function syncScopeFromSelection(value) {
  const selection = String(value || '')

  if (!selection || selection === 'all') {
    folderScope.value = 'all'
  } else if (selection === 'local' || selection.startsWith('folder:')) {
    folderScope.value = 'local'
  } else if (selection === 'youtube' || selection.startsWith('ytcat:')) {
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

    if (!value || ['all', 'local', 'youtube'].includes(value)) {
      return
    }

    if (value.startsWith('folder:') && !treeContainsNode(folderTree.value, value)) {
      folderSelection.value = rootForScope(folderScope.value)
      return
    }

    if (value.startsWith('ytcat:') && !treeContainsNode(onlineFolderTree.value.children, value)) {
      folderSelection.value = rootForScope(folderScope.value)
    }
  }
)

function matchesFolderSelection(video) {
  const selection = folderSelection.value

  if (!selection || selection === 'all') {
    return true
  }

  if (selection === 'local') {
    return Boolean(video.localFilePath)
  }

  if (selection === 'youtube') {
    return Boolean(video.youtubeId)
  }

  if (selection.startsWith('folder:')) {
    const folder = selection.slice('folder:'.length)
    const path = String(video.localFilePath || '').replace(/\\/g, '/')

    return Boolean(path) && (path === folder || path.startsWith(`${folder}/`))
  }

  if (selection.startsWith('ytcat:')) {
    if (!video.youtubeId) {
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
    title: 'Neue Playlist',
    prompt: {
      model: fallback,
      type: 'text'
    },
    cancel: true,
    persistent: true,
    ok: {
      label: 'Anlegen',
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
    title: 'Neue Playlist',
    prompt: {
      model: fallback,
      type: 'text'
    },
    cancel: true,
    persistent: true,
    ok: {
      label: 'Anlegen',
      color: 'primary'
    }
  }).onOk(value => {
    const playlist = storeVideoLibrary.createPlaylist(
      String(value || '').trim() || fallback
    )

    storeVideoLibrary.toggleVideoInPlaylist(playlist.id, video.id)
    Notify.create({
      type: 'positive',
      message: `„${video.name}“ zu „${playlist.name}“ hinzugefügt.`,
      timeout: 1600
    })
  })
}

function renameVideoPlaylist(playlist) {
  if (!playlist) {
    return
  }

  $q.dialog({
    title: 'Playlist umbenennen',
    prompt: {
      model: playlist.name,
      type: 'text'
    },
    cancel: true,
    persistent: true,
    ok: {
      label: 'Speichern',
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

// input object for adding video to library
const videoForm = reactive({
  name: '',
  originalTitle: '',
  youtubeId: '',
  description: '',
  duration: '',
  category: 'Mixed',
  type: 'short',
  tags: []
})

const categoryOptions = videoCategories

// Eintrag, der gerade bearbeitet wird (für Pfad-Anzeige im Dialog).
const editingVideo = computed(
  () => storeVideoLibrary.videos.find(
    video => video.id === editingVideoId.value
  ) || null
)

const dialogYoutubeId = computed(
  () => extractYouTubeId(videoForm.youtubeId)
)

const typeOptions = [
  { label: 'Bits', value: 'bit' },
  { label: 'Shorts', value: 'short' },
  { label: 'Videos', value: 'video' }
]

// Tags already used anywhere in the library (case-insensitive, sorted).
const existingTags = computed(() => {
  const tags = new Map()

  for (const video of storeVideoLibrary.videos) {
    for (const tag of video.tags ?? []) {
      const label = String(tag ?? '').trim()

      if (!label) {
        continue
      }

      const key = label.toLowerCase()

      if (!tags.has(key)) {
        tags.set(key, label)
      }
    }
  }

  return [...tags.values()].sort(
    (a, b) => a.localeCompare(b)
  )
})

const tagOptions = ref([...existingTags.value])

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

function selectVideo(video) {
  emit('select-video', video)
}

// Der Player nutzt die aktuell sichtbare Liste oben als Wiedergabeliste
// (Videos-Tab: gefiltert/sortiert; Playlist-Detail: Playlist-Reihenfolge).
const playbackList = computed(() => {
  if (activeTab.value === 'videos') {
    return videoLibrary.value
  }

  return selectedPlaylist.value ? selectedPlaylistVideos.value : []
})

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
    message: `${video.name} tracked.`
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
      message: 'Your browser does not support local folder access.'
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
      message: `Connected: ${directoryHandle.name}`
    })
  } catch (error) {
    console.error(error)

    Notify.create({
      type: 'negative',
      message: 'Could not access the selected folder.'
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
      message: `Folder connected: ${savedDirectoryHandle.value.name}`
    })
  } catch (error) {
    console.error(error)

    Notify.create({
      type: 'negative',
      message: 'Could not reconnect the selected folder.'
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
        message: 'Please reconnect your local folder first.'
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
      message: 'Could not scan the local video folder.'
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
      message: 'YouTube IDs copied.'
    })
  } catch (error) {
    console.error(error)

    Notify.create({
      type: 'negative',
      message: 'Could not copy the IDs.'
    })
  }
}

function openAddDialog() {
  editingVideoId.value = null
  resetVideoForm()
  resetTagOptions()
  videoDialogVisible.value = true
}

function openEditDialog(video) {
  editingVideoId.value = video.id

  videoForm.name = video.name
  videoForm.originalTitle = video.originalTitle ?? ''
  videoForm.youtubeId = video.youtubeId
  videoForm.description = video.description ?? ''
  videoForm.duration = formatDurationInput(video.duration)
  videoForm.category = video.category
  videoForm.type = video.type
  videoForm.tags = Array.isArray(video.tags)
    ? [...video.tags]
    : []

  resetTagOptions()
  videoDialogVisible.value = true
}

function closeVideoDialog() {
  videoDialogVisible.value = false
  editingVideoId.value = null
  resetVideoForm()
}

function resetVideoForm() {
  videoForm.name = ''
  videoForm.originalTitle = ''
  videoForm.youtubeId = ''
  videoForm.description = ''
  videoForm.duration = ''
  videoForm.category = 'Mixed'
  videoForm.type = 'short'
  videoForm.tags = []
}

function resetTagOptions() {
  const selectedTags = new Set(
    videoForm.tags.map(tag => String(tag).toLowerCase())
  )

  tagOptions.value = existingTags.value.filter(
    tag => !selectedTags.has(tag.toLowerCase())
  )
}

function filterTagOptions(value, update) {
  const query = String(value ?? '').trim().toLowerCase()
  const selectedTags = new Set(
    videoForm.tags.map(tag => String(tag).toLowerCase())
  )

  update(() => {
    tagOptions.value = existingTags.value.filter(tag => {
      const label = tag.toLowerCase()

      return (
        !selectedTags.has(label) &&
        (!query || label.includes(query))
      )
    })
  })
}

function normalizeTags(tags) {
  const seen = new Set()

  return (Array.isArray(tags) ? tags : [])
    .map(tag => String(tag ?? '').trim())
    .filter(tag => {
      if (!tag) {
        return false
      }

      const key = tag.toLowerCase()

      if (seen.has(key)) {
        return false
      }

      seen.add(key)
      return true
    })
}

function saveVideo() {
  const youtubeId = extractYouTubeId(videoForm.youtubeId)
  const tags = normalizeTags(videoForm.tags)

  if (!videoForm.name.trim()) {
    Notify.create({
      type: 'negative',
      message: 'Please enter a video name.'
    })
    return
  }

  if (!youtubeId) {
    Notify.create({
      type: 'negative',
      message: 'Please enter a valid YouTube URL or video ID.'
    })
    return
  }

  // Prevent duplicate YouTube videos
  const existingVideo = storeVideoLibrary.videos.find(
    video =>
      video.youtubeId === youtubeId &&
      video.id !== editingVideoId.value
  )

  if (existingVideo) {
    Notify.create({
      type: 'warning',
      message: 'This video is already in your library.'
    })
    return
  }

  let addedVideo = null

  if (editingVideoId.value) {
    storeVideoLibrary.updateVideo({
      id: editingVideoId.value,
      name: videoForm.name.trim(),
      originalTitle: videoForm.originalTitle.trim() || undefined,
      youtubeId,
      description: videoForm.description.trim(),
      duration: parseDuration(videoForm.duration),
      category: videoForm.category,
      type: videoForm.type,
      tags
    })

    Notify.create({
      type: 'positive',
      message: 'Video updated successfully.'
    })
  } else {
    addedVideo = storeVideoLibrary.addVideo({
      name: videoForm.name.trim(),
      originalTitle: videoForm.originalTitle.trim() || undefined,
      youtubeId,
      category: videoForm.category,
      type: videoForm.type,
      duration: parseDuration(videoForm.duration),
      description: videoForm.description.trim(),
      playbackRate: 1,
      repetitions: 1,
      tags
    })

    Notify.create({
      type: 'positive',
      message: 'Video added to library.'
    })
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

async function jumpToNewVideo(
  video,
  mode = 'jump',
  {preserveSearch = false} = {}
) {
  const videoId = String(video?.id || '').trim()

  if (!videoId) {
    return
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

  if (youtubeId) {
    const categoryKey = String(video.category || '').trim() || UNCATEGORIZED_ONLINE

    targetScope = 'online'
    targetSelection = `ytcat:${encodeURIComponent(categoryKey)}`
    expandIds.push('youtube')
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
.video-library__layout {
  display: flex;
  gap: 12px;

  min-height: 0;
}

.video-library__folders {
  flex: 0 0 220px;

  max-height: 50vh;
  padding: 4px 0;

  overflow-y: auto;

  border-right: 1px solid rgba(0, 0, 0, 0.10);
}

.video-library__main {
  flex: 1;
  min-width: 0;
}

.video-library__status-actions {
  flex: none;
  gap: 4px;
}

.video-library__status-actions :deep(.offline-files-button) {
  margin-right: 0;
}

/* Video-Liste: linke Thumbnail-Spalte, volle Zeilenhöhe, max. 2/12 Breite. */
.video-library__list {
  container-type: inline-size;
}

.video-library__item {
  display: flex;
  flex-wrap: nowrap;
  align-items: stretch;
  padding-top: 0;
  padding-bottom: 0;
  padding-left: 0;
}

.video-library__thumb-section {
  flex: 0 0 auto;
  width: 16.666%;
  width: min(16.666cqw, 200px);
  max-width: 16.666cqw;
  align-self: stretch;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 12px 0 0;
  box-sizing: border-box;
  container-type: size;
  color: inherit;
}

.video-library__thumb-frame {
  width: 100%;
  width: min(100%, calc(100cqh * 16 / 9));
  max-width: 100%;
  max-height: 100%;
  aspect-ratio: 16 / 9;
  align-self: center;
  overflow: hidden;
  border-radius: 6px;
  background: transparent;
}

.video-library__thumb-image {
  display: block;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.28);
}

.video-library__thumb-placeholder {
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  border: 1px solid color-mix(in srgb, currentColor 24%, transparent);
  border-radius: 6px;
  background: transparent;
}

.video-library__item-content,
.video-library__item-actions {
  padding-top: 8px;
  padding-bottom: 8px;
}

.video-library__item-actions {
  align-self: center;
  align-items: center;
  justify-content: center;
}

.video-library__tabbar {
  display: flex;
  align-items: center;
  gap: 8px;
}

.video-library__tabs {
  flex: 1 1 auto;
  min-width: 0;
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

body.body--dark .video-library__folders {
  border-color: rgba(255, 255, 255, 0.12);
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

// Vorschau im Edit-Dialog (YouTube-Thumbnail).
.edit-video__preview {
  overflow: hidden;
  aspect-ratio: 16 / 9;
  border-radius: 12px;
  background: #000;
}

.edit-video__preview img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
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
</style>
