<!-- Workout Builder -->

<template>
  <q-page>
    <!-- Builder Section -->
    <wrapper-card>
      <wrapper-header
        :title="'Workout Builder'"
      >
        <template #info>
          <WorkoutBuilderPageInfo/>
        </template>
      </wrapper-header>

      <!-- TEMPLATES -->
      <WorkoutTemplates
        @save="onSaveWorkout"
        @new="newWorkout"
        @select="selectWorkout"
        @duplicate="duplicateWorkout"
        @delete="deleteWorkout"
      />

      <!-- FILTERS -->
      <q-card-section class="q-pb-none">
        <VideoLibraryFilterToolbar
          searchable
          v-model:search="librarySearch"
        />
      </q-card-section>

      <!-- LISTS WRAPPER -->
      <div class="q-pa-sm row q-gutter-sm">
        <!-- VIDEO PLAYLIST -->
        <div class="col">
          <!-- PLAYLIST TOOLBAR -->
          <div class="row items-center">
            <span>Playlist:</span>

            <q-space/>

            <!-- Button: check all / uncheck all videos -->
            <q-btn
              flat
              round
              class="toolbar-btn"
              :icon="allVideosChecked
                ? 'mdi-checkbox-multiple-marked-outline'
                : 'mdi-checkbox-multiple-blank-outline'"
              :aria-label="allVideosChecked ? 'Uncheck all videos' : 'Check all videos'"
              @click="toggleAllVideosChecked"
            >
              <q-tooltip :delay="300">
                {{ allVideosChecked ? 'Uncheck all videos' : 'Check all videos' }}
              </q-tooltip>
            </q-btn>

            <!-- Button: playlist display options -->
            <q-btn
              flat
              round
              class="toolbar-btn"
              icon="tune"
              aria-label="Playlist display options"
            >
              <q-tooltip :delay="300">Playlist display</q-tooltip>

              <q-menu anchor="bottom right" self="top right">
                <q-list dense style="min-width: 260px">
                  <q-item tag="label" v-ripple>
                    <q-item-section>
                      <q-item-label>Show checkboxes</q-item-label>

                      <q-item-label caption>
                        Checkbox column in playlist rows
                      </q-item-label>
                    </q-item-section>

                    <q-item-section side>
                      <q-toggle
                        v-model="storeConfig.settings.showPlaylistCheckboxes"
                      />
                    </q-item-section>
                  </q-item>
                </q-list>
              </q-menu>
            </q-btn>

            <!-- Button: Enable drag -->
            <q-btn
              flat
              round
              class="q-mr-sm toolbar-btn"
              :icon="enableDrag ? 'mdi-sort-variant-lock-open' : 'mdi-sort-variant-lock'"
              @click="enableDrag = !enableDrag"
            >
              <q-tooltip :delay="300">Lock/Unlock Playlist</q-tooltip>
            </q-btn>
          </div>

          <VueDraggable
            v-model="videoPlaylist"
            group="draggable"
            class="video-list scroll-y q-pr-sm q-mt-xs"
            style="min-height: 30vh; max-height: 40vh"
            :disabled="!enableDrag"
            @add="onLibraryVideoAdded"
          >
            <q-card
              v-for="element in videoPlaylist"
              :key="element.id"
              flat
              bordered
              :class="{ 'video-item-active': element.id === activePlaylistItemId }"
              @click.stop="onWorkoutVideoClick(element)"
            >
              <!-- VIDEO HEADER -->
              <div class="row items-center q-px-sm q-pt-xs">
                <q-icon
                  v-if="enableDrag"
                  name="mdi-drag-horizontal-variant"
                  size="xs"
                  class="video-drag q-pt-xs"
                />

                <div
                  v-if="showPlaylistCheckboxes && isFollowVideo(element)"
                  class="playlist-check"
                  :class="{ 'playlist-check--after-drag': enableDrag }"
                  @click.stop
                  @pointerdown.stop
                >
                  <q-checkbox
                    dense
                    :checked-icon="'mdi-checkbox-marked-outline'"
                    :unchecked-icon="'mdi-checkbox-blank-outline'"
                    :model-value="isVideoChecked(element)"
                    :aria-label="isVideoChecked(element)
                      ? 'Erledigung entfernen'
                      : 'Als erledigt markieren'"
                    @update:model-value="toggleVideoChecked(element)"
                  />
                </div>

                <div
                  class="video-text"
                  :class="{ 'q-ml-sm': enableDrag || (showPlaylistCheckboxes && isFollowVideo(element)) }"
                >
                  <div
                    class="video-meta-overline"
                    :class="{ 'video-meta-overline--active': element.id === activePlaylistItemId }"
                  >
                    <span class="video-meta-overline__category">{{ element.category }}</span>
                    <span v-if="element.duration">• {{ formatDuration(element.duration) }}</span>
                  </div>
                  <div class="video-title">
                    {{ element.name }}

                    <q-btn
                      v-if="element.source === 'skill'"
                      class="video-training-type"
                      :class="`video-training-type--${trainingTypeOf(element)}`"
                      dense
                      flat
                      no-caps
                      :aria-label="$t('SkillTree.trainingType.label')"
                      :title="$t('SkillTree.trainingType.label')"
                      @click.stop
                    >
                      <q-icon
                        class="video-training-type__source"
                        name="mdi-diamond-stone"
                        size="10px"
                      />
                      <span class="video-training-type__label">
                        {{ $t('SkillTree.trainingType.' + trainingTypeOf(element)) }}
                      </span>
                      <q-icon
                        class="video-training-type__chevron"
                        name="mdi-chevron-down"
                        size="11px"
                      />

                      <q-menu
                        anchor="bottom right"
                        self="top right"
                        @click.stop
                      >
                        <q-list dense style="min-width: 170px">
                          <q-item
                            v-for="option in trainingTypeOptions"
                            :key="option.value"
                            clickable
                            v-close-popup
                            @click="setTrainingType(element, option.value)"
                          >
                            <q-item-section avatar>
                              <q-icon :name="option.icon" size="18px" />
                            </q-item-section>

                            <q-item-section>
                              {{ $t('SkillTree.trainingType.' + option.value) }}
                            </q-item-section>

                            <q-item-section
                              v-if="trainingTypeOf(element) === option.value"
                              side
                            >
                              <q-icon name="check" size="16px" />
                            </q-item-section>
                          </q-item>
                        </q-list>
                      </q-menu>
                    </q-btn>

                    <q-icon
                      v-if="storeVideoLibrary.isLocalVideoAvailable(element)"
                      :class="element.id === activePlaylistItemId ? 'offline-icon-active' : 'text-primary'"
                      name="o_offline_pin"
                      size="12px"
                    >
                      <q-tooltip>Offline verfügbar</q-tooltip>
                    </q-icon>
                  </div>

                  <div
                    v-if="element.description"
                    class="video-category"
                    style="font-size: 11px;"
                  >
                    {{ element.description }}
                  </div>

                  <VideoTagChips
                    :tags="element.tags"
                    class="q-mt-xs"
                  />
                </div>
              </div>

              <!-- TOOLBAR -->
              <div
                class="row items-center justify-end"
                :style="{ paddingLeft: rowToolbarPadding(element) }"
              >
                <!-- FOLLOW: Video-Durchläufe -->
                <div
                  v-if="isFollowVideo(element)"
                  class="repetition-control"
                  :class="{ 'repetition-control--readonly': !enableDrag }"
                  @click.stop
                >
                  <q-btn
                    v-if="enableDrag"
                    flat
                    dense
                    icon="add"
                    class="list-toolbar-btn"
                    style="border-radius: 4px 0 0 3px !important;"
                    @pointerdown.stop
                    @click.stop="storeWorkoutBuilder.updateVideo(element.id,
                        { repetitions: (element.repetitions ?? 1) + 1 })"
                  />
                  <q-input
                    :model-value="`${completedRepetitions[element.id] ?? 0} / ${element.repetitions ?? 1}`"
                    type="text"
                    inputmode="numeric"
                    maxlength="5"
                    tabindex="-1"
                    borderless
                    dense
                    readonly
                    class="reps-display"
                    @click.stop
                  />

                  <span class="reps-separator">
                    /
                  </span>

                  <q-input
                    :model-value="element.repetitions"
                    type="text"
                    inputmode="numeric"
                    maxlength="5"
                    dense
                    :readonly="!enableDrag"
                    class="reps-input"
                    :style="{ width: repetitionWidth(element.repetitions) }"
                    :class="{'reps-input-selected': element.id === activePlaylistItemId && enableDrag}"
                    @click.stop
                    @update:model-value="value => storeWorkoutBuilder.updateVideo(element.id,
                        { repetitions: normalizeRepetitions(value) })"
                  />

                  <q-btn
                    v-if="enableDrag"
                    flat
                    dense
                    icon="remove"
                    class="list-toolbar-btn"
                    style="border-radius: 0 4px 0 0 !important;"
                    @pointerdown.stop
                    @click.stop="storeWorkoutBuilder.updateVideo(element.id,
                        { repetitions: Math.max(1, (element.repetitions ?? 1) - 1) })"
                  />
                </div>

                <!-- REPS: Sätze × Reps (Satz-Chips darunter) -->
                <div
                  v-else-if="isRepsVideo(element)"
                  class="set-reps-control"
                  :class="{ 'set-reps-control--readonly': !enableDrag }"
                  @click.stop
                  @pointerdown.stop
                >
                  <q-input
                    :model-value="element.sets ?? SETS_DEFAULT"
                    type="text"
                    inputmode="numeric"
                    maxlength="2"
                    dense
                    :readonly="!enableDrag"
                    class="reps-input"
                    :aria-label="$t('workoutBuilder.sets')"
                    @click.stop
                    @update:model-value="value => storeWorkoutBuilder.updateVideo(element.id,
                        { sets: normalizeSetCount(value) })"
                  />

                  <span class="reps-separator">
                    ×
                  </span>

                  <q-input
                    :model-value="element.reps ?? REPS_DEFAULT"
                    type="text"
                    inputmode="numeric"
                    maxlength="3"
                    dense
                    :readonly="!enableDrag"
                    class="reps-input"
                    :aria-label="$t('workoutBuilder.repsPerSet')"
                    @click.stop
                    @update:model-value="value => storeWorkoutBuilder.updateVideo(element.id,
                        { reps: normalizeRepsPerSet(value) })"
                  />
                </div>

                <!-- TUTORIAL: heute geloggte Reps + manuelles Loggen -->
                <q-btn
                  v-else
                  flat
                  dense
                  no-caps
                  size="sm"
                  icon="add"
                  class="tutorial-reps-btn"
                  @pointerdown.stop
                  @click.stop="openLogReps(element)"
                >
                  {{ storeWorkoutStatistics.getTrackedReps(element) }}
                  {{ $t('workoutBuilder.reps') }}
                </q-btn>

                <!-- SATZ-CHIPS (nur reps) -->
                <div
                  v-if="isRepsVideo(element)"
                  class="video-set-chips"
                  @click.stop
                  @pointerdown.stop
                >
                  <q-btn
                    v-for="index in setCount(element)"
                    :key="index"
                    round
                    dense
                    unelevated
                    size="sm"
                    class="video-set-chip"
                    :class="{ 'video-set-chip--done': isSetDone(element, index - 1) }"
                    :aria-label="$t('workoutBuilder.setToggle', { index })"
                    @click.stop="toggleVideoSet(element, index - 1)"
                  >
                    {{ index }}
                  </q-btn>
                </div>

                <q-space/>

                <q-btn
                  v-if="enableDrag"
                  flat
                  dense
                  size="sm"
                  icon="delete"
                  class="list-toolbar-btn"
                  style="border-radius: 4px 4px 0 0 !important;"
                  @pointerdown.stop
                  @click.stop="deleteEntry(element)"
                >
                  <q-tooltip :delay="500">
                    {{ $t('global.label.deleteall') }}
                  </q-tooltip>
                </q-btn>

                <!-- BUTTON: VIDEO OPTIONS -->
                <q-btn
                  flat
                  dense
                  round
                  size="sm"
                  icon="more_vert"
                  class="list-toolbar-btn"
                  :class="{ 'playlist-check-done': !showPlaylistCheckboxes && isPlaylistEntryDone(element) }"
                  style="border-radius: 4px 0 3px 0 !important;"
                  @pointerdown.stop
                  @click.stop
                >
                  <q-menu>
                    <q-list dense style="min-width: 180px">
                      <!-- Check, wenn die Spalte ausgeblendet ist -->
                      <q-item
                        v-if="!showPlaylistCheckboxes && isFollowVideo(element)"
                        clickable
                        v-close-popup
                        @click.stop="toggleVideoChecked(element)"
                      >
                        <q-item-section avatar>
                          <q-icon
                            :name="isVideoChecked(element)
                              ? 'mdi-checkbox-marked-outline'
                              : 'mdi-checkbox-blank-outline'"
                            :color="isVideoChecked(element) ? 'primary' : undefined"
                          />
                        </q-item-section>

                        <q-item-section>
                          {{ isVideoChecked(element) ? 'Checked' : 'Not checked' }}
                        </q-item-section>
                      </q-item>

                      <!-- Log reps (unabhängig vom Check) -->
                      <q-item
                        clickable
                        v-close-popup
                        @click.stop="openLogReps(element)"
                      >
                        <q-item-section avatar>
                          <q-icon name="exposure_plus_1"/>
                        </q-item-section>

                        <q-item-section>
                          Log reps
                        </q-item-section>
                      </q-item>

                      <q-item
                        v-if="!enableDrag"
                        clickable
                        v-close-popup
                        @click.stop="deleteEntry(element)"
                      >
                        <q-item-section avatar>
                          <q-icon name="delete"/>
                        </q-item-section>

                        <q-item-section>
                          Delete video
                        </q-item-section>
                      </q-item>
                    </q-list>
                  </q-menu>
                </q-btn>
              </div>

              <q-tooltip :delay="500">
                {{ element.originalTitle || element.name }}
              </q-tooltip>
            </q-card>
          </VueDraggable>
        </div>

        <!-- VIDEO LIBRARY -->
        <div class="col">
          <div class="row items-center">
            <span>Library:</span>

            <q-space/>

            <q-btn
              flat
              round
              class="q-mr-sm toolbar-btn"
              icon="settings"
              @click="showVideoLibraryDialog = true"
            />
          </div>

          <VueDraggable
            v-model="videoLibrary"
            :group="{ name: 'draggable', pull: 'clone', put: false }"
            :clone="cloneVideo"
            class="video-list scroll-y q-pr-sm q-mt-xs"
            style="min-height: 30vh; max-height: 40vh"
            :disabled="!enableDrag"
          >
            <q-card
              v-for="element in videoLibrary"
              :key="element.id"
              flat
              bordered
              @click.stop="onLibraryVideoClick(element)"
              :class="{ 'video-item-active': activeVideoSource === 'library' && element.id === activeVideo?.id }"
            >

              <!-- VIDEO HEADER -->
              <div class="row items-center q-pl-sm">
                <q-icon
                  v-if="enableDrag"
                  name="mdi-drag-horizontal-variant"
                  size="xs"
                  class="video-drag"
                />

                <div
                  class="q-py-xs library-video-text col"
                  :class="{ 'q-ml-sm': enableDrag }"
                >
                  <div
                    class="video-meta-overline"
                    :class="{ 'video-meta-overline--active': (activeVideoSource === 'library' && element.id === activeVideo?.id) }"
                  >
                    <span class="video-meta-overline__category">{{ element.category }}</span>
                    <span v-if="element.duration">• {{ formatDuration(element.duration) }}</span>
                  </div>
                  <div class="library-video-title">
                    {{ element.name }}

                    <q-icon
                      v-if="storeVideoLibrary.isLocalVideoAvailable(element)"
                      :class="['text-primary', {
                        'offline-icon-active': activeVideoSource === 'library'
                        && element.id === activeVideo?.id}]"
                      name="o_offline_pin"
                      size="12px"
                    >
                      <q-tooltip>Offline verfügbar</q-tooltip>
                    </q-icon>
                  </div>

                  <div
                    v-if="element.description"
                    class="library-video-category"
                    style="font-size: 11px;"
                  >
                    {{ element.description }}
                  </div>

                  <VideoTagChips
                    :tags="element.tags"
                    class="q-mt-xs"
                  />
                </div>

                <!-- BUTTON: TRACK VIDEO -->
                <div class="column self-stretch justify-end items-end">
                  <q-btn
                    flat
                    dense
                    round
                    size="sm"
                    icon="more_vert"
                    class="list-toolbar-btn"
                    style="border-radius: 4px 0 3px 0 !important;"
                    @pointerdown.stop
                    @click.stop
                  >
                    <q-menu>
                      <q-list dense style="min-width: 160px">
                        <q-item
                          clickable
                          v-close-popup
                          @click.stop="trackVideo(element, element.repetitions ?? 1)"
                        >
                          <q-item-section avatar>
                            <q-icon name="fitness_center"/>
                          </q-item-section>

                          <q-item-section>
                            Track video
                          </q-item-section>
                        </q-item>
                      </q-list>
                    </q-menu>
                  </q-btn>
                </div>
              </div>

              <q-tooltip :delay="500">
                {{ element.originalTitle || element.name }}
              </q-tooltip>
            </q-card>
          </VueDraggable>
        </div>
      </div>
    </wrapper-card>

    <!-- VIDEO PLAYER -->
    <wrapper-card>
      <VideoPlayer
        ref="videoPlayer"
        :video="activeVideo"
        :playback-rate="playbackRate"
        :autoplay="false"
        :trackable="activeVideoSource === 'workout' && Boolean(activePlaylistItemId) && isFollowVideo(activeVideo)"
        :tracked="activeVideoChecked"
        @ended="playNextVideo"
        @previous="playPreviousVideo"
        @next="playNextVideo"
        @toggle-track="toggleActiveVideoChecked"
      >
        <template #overlay>
          <span
            v-if="
              activeVideoSource === 'workout' &&
              isFollowVideo(activeVideo) &&
              activeVideoRepetitions > 1
            "
          >
            {{ currentRepetition }} / {{ activeVideoRepetitions }}
          </span>
        </template>
      </VideoPlayer>
    </wrapper-card>

    <!-- SPEED SLIDER -->
    <div class="row q-pa-md flex-center">
      <div class="full-width" style="max-width: 800px">
        <div class="text-caption">
          Speed: {{ playbackRate }}x
        </div>

        <q-slider
          v-model="playbackRate"
          :min="0.25"
          :max="2"
          :step="0.25"
          label
          :label-value="`${playbackRate}x`"
          @update:model-value="setPlaybackRate"
        />
      </div>
    </div>

    <!-- ------- -->
    <!-- DIALOGS -->
    <!-- ------- -->

    <!-- UNSAVED CHANGES DIALOG -->
    <q-dialog v-model="showUnsavedChangesDialog">
      <q-card style="width: 450px; max-width: 90vw;">
        <q-card-section>
          <div class="text-h6">
            Unsaved Changes
          </div>
        </q-card-section>

        <q-card-section>
          You have unsaved changes in this workout.
          What would you like to do?
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            flat
            label="Cancel"
            @click="cancelSelectWorkout"
          />

          <q-btn
            flat
            label="Discard"
            @click="discardAndSelectWorkout"
          />

          <q-btn
            color="primary"
            label="Save Changes"
            @click="saveAndSelectWorkout"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- SAVE WORKOUT DIALOG -->
    <q-dialog v-model="showSaveWorkoutDialog">
      <q-card style="width: 450px; max-width: 90vw;">
        <q-card-section>
          <div class="text-h6">
            Save Workout
          </div>
        </q-card-section>

        <q-card-section>
          This workout is based on an existing workout.
          How would you like to save it?
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            flat
            label="Cancel"
            @click="cancelSaveWorkout"
          />

          <q-btn
            flat
            label="Save as New"
            @click="saveWorkoutAsNew"
          />

          <q-btn
            color="primary"
            label="Save"
            @click="overwriteWorkout"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- DELETE WORKOUT DIALOG -->
    <q-dialog v-model="showDeleteWorkoutDialog">
      <q-card style="width: 450px; max-width: 90vw;">
        <q-card-section>
          <div class="text-h6">Workout löschen?</div>
        </q-card-section>

        <q-card-section>
          Dieses Workout ist aktuell geöffnet.
          Beim Löschen werden auch deine aktuellen Änderungen verworfen.
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            flat
            label="Abbrechen"
            @click="cancelDeleteWorkout"
          />

          <q-btn
            color="negative"
            label="Löschen"
            @click="confirmDeleteWorkout"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- NEW WORKOUT DIALOG -->
    <q-dialog v-model="showNewWorkoutDialog">
      <q-card style="width: 450px; max-width: 90vw;">
        <q-card-section>
          <div class="text-h6">
            New Workout
          </div>
        </q-card-section>

        <q-card-section>
          You have unsaved changes in this workout.
          Start a new workout and discard them?
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            flat
            label="Cancel"
            @click="showNewWorkoutDialog = false"
          />

          <q-btn
            color="primary"
            label="Discard & New"
            @click="confirmNewWorkout"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- LOG REPS DIALOG -->
    <q-dialog v-model="showLogRepsDialog">
      <q-card style="width: 380px; max-width: 92vw;">
        <q-card-section class="row items-center q-pb-sm">
          <div class="text-h6">
            Log reps
          </div>

          <q-space/>

          <q-btn
            flat
            round
            dense
            icon="close"
            @click="showLogRepsDialog = false"
          />
        </q-card-section>

        <q-separator/>

        <q-card-section>
          <div class="text-body2 ellipsis q-mb-xs">
            {{ logRepsVideo?.name }}
          </div>

          <div class="row items-center justify-between q-mt-md">
            <div>
              <div class="text-caption text-grey-7">
                Today
              </div>

              <div class="text-h5">
                {{ logRepsCount }}
              </div>
            </div>

            <div class="row items-center q-gutter-sm">
              <q-btn
                round
                dense
                outline
                icon="remove"
                aria-label="Remove one rep"
                :disable="logRepsCount <= 0"
                @click="adjustLogReps(-1)"
              />

              <q-btn
                round
                dense
                color="primary"
                icon="add"
                aria-label="Add one rep"
                @click="adjustLogReps(1)"
              />
            </div>
          </div>

          <div class="text-caption text-grey-7 q-mt-sm">
            Plan: {{ logRepsVideo?.repetitions ?? 1 }} reps
          </div>
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            color="primary"
            label="Done"
            @click="showLogRepsDialog = false"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- NEW SESSION DIALOG -->
    <q-dialog v-model="showNewSessionDialog">
      <q-card style="width: 420px; max-width: 92vw;">
        <q-card-section>
          <div class="text-h6">
            Start new session?
          </div>
        </q-card-section>

        <q-card-section>
          Checked videos stay in your statistics. The new session starts
          with empty checkboxes, so you can track each video again.
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            flat
            label="Cancel"
            @click="showNewSessionDialog = false"
          />

          <q-btn
            color="primary"
            label="Start new session"
            @click="startNewSession"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- VIDEO LIBRARY DIALOG -->
    <VideoLibraryDialog v-model="showVideoLibraryDialog"/>
  </q-page>
</template>

<script setup>
// region IMPORTS
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import {Notify} from "quasar";
import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import {VueDraggable} from 'vue-draggable-plus'

import {useStoreConfig} from '@/stores/storeConfig'
import {useStoreVideoLibrary} from '@/stores/workout/storeVideoLibrary'
import {useStoreWorkoutBuilder} from '@/stores/workout/storeWorkoutBuilder'
import {
  normalizeTrackingPeriod,
  useStoreWorkoutStatistics
} from '@/stores/workout/storeWorkoutStatistics'
import {useStoreWorkouts} from "@/stores/workout/storeWorkouts";

import {formatDuration} from "@/utils/timeUtils";
import {extractYouTubeId} from "@/utils/youtube";
import {getVideoKey} from "@/utils/videoIdentity";

import VideoLibraryDialog from '@/components/video-library/VideoLibraryDialog.vue'
import WorkoutTemplates from '@/components/workout/WorkoutTemplates.vue'
import VideoTagChips from '@/components/video-library/VideoTagChips.vue'
import VideoPlayer from "@/components/VideoPlayer.vue";
import WorkoutBuilderPageInfo from "@/components/page-info/WorkoutBuilderPageInfo.vue";
import VideoLibraryFilterToolbar from "@/components/video-library/VideoLibraryFilterToolbar.vue";

// region VARIABLES

// framework
// const hgcBuilderStore = storeWorkoutBuilder

// model
// data
const storeConfig = useStoreConfig()
const storeVideoLibrary = useStoreVideoLibrary()
const storeWorkoutBuilder = useStoreWorkoutBuilder() // current builder state saving
const storeWorkouts = useStoreWorkouts() // workouts list saving
const storeWorkoutStatistics = useStoreWorkoutStatistics()

// objects
const videoPlayer = ref(null)

// Indikatoren
const enableDrag = ref(false)

const showVideoLibraryDialog = ref(false)
const showLogRepsDialog = ref(false)
const logRepsVideo = ref(null)
const showNewSessionDialog = ref(false)
const showUnsavedChangesDialog = ref(false)
const showSaveWorkoutDialog = ref(false)
const showNewWorkoutDialog = ref(false)
const showDeleteWorkoutDialog = ref(false)

const pendingWorkout = ref(null)
const pendingDuplicateWorkout = ref(null)
const pendingDeleteWorkoutId = ref(null)

// Session-/Periodenwechsel um Mitternacht (ohne Reload) erkennen.
let sessionTimer = null

// Settings
const playbackRate = ref(1)
const currentRepetition = ref(1)
const completedRepetitions = ref({})

// UI
const librarySearch = ref('')

const videoPlaylist = computed({
  get: () => storeWorkoutBuilder.playlist,
  set: (value) => storeWorkoutBuilder.setPlaylist(value)
})

// Trainingsart pro Playlist-Eintrag (Badge-Mini-Select).
const TRAINING_TYPES = ['follow', 'reps', 'tutorial']

const trainingTypeOptions = [
  { value: 'follow', icon: 'mdi-play-circle-outline' },
  { value: 'reps', icon: 'mdi-repeat' },
  { value: 'tutorial', icon: 'mdi-school-outline' }
]

function trainingTypeOf(video) {
  return TRAINING_TYPES.includes(video?.trainingType)
    ? video.trainingType
    : 'follow'
}

function setTrainingType(video, trainingType) {
  if (!video?.id || !TRAINING_TYPES.includes(trainingType)) {
    return
  }

  storeWorkoutBuilder.updateVideo(video.id, { trainingType })

  // Der Player hält beim Restore eine Kopie des aktiven Videos.
  if (activePlaylistItemId.value === video.id && activeVideo.value) {
    activeVideo.value = { ...activeVideo.value, trainingType }
  }
}

const isRepsVideo = video => trainingTypeOf(video) === 'reps'
const isTutorialVideo = video => trainingTypeOf(video) === 'tutorial'
const isFollowVideo = video => trainingTypeOf(video) === 'follow'

// Sätze/Reps pro Playlist-Item (nur `reps`). `repetitions` bleibt
// weiterhin die Anzahl der Video-Durchläufe für `follow`.
const SETS_DEFAULT = 3
const REPS_DEFAULT = 10
const SETS_MAX = 50
const REPS_MAX = 999

function normalizeSetCount(value) {
  const number = parseInt(String(value).replace(/\D/g, '').slice(0, 2), 10)

  if (isNaN(number) || number < 1) {
    return SETS_DEFAULT
  }

  return Math.min(number, SETS_MAX)
}

function normalizeRepsPerSet(value) {
  const number = parseInt(String(value).replace(/\D/g, '').slice(0, 3), 10)

  if (isNaN(number) || number < 1) {
    return REPS_DEFAULT
  }

  return Math.min(number, REPS_MAX)
}

function setCount(video) {
  return normalizeSetCount(video?.sets ?? SETS_DEFAULT)
}

function repsPerSet(video) {
  return normalizeRepsPerSet(video?.reps ?? REPS_DEFAULT)
}

/**
 * Erledigte Satz-Indizes der laufenden Session. Der Getter liest den
 * Statistik-Store, daher reagiert die Zeile automatisch auf Änderungen.
 */
function checkedSetIndexes(video) {
  if (!video) {
    return new Set()
  }

  return new Set(
    storeWorkoutStatistics.getCheckedSetIndexes(video, {
      sessionId: storeWorkoutBuilder.sessionId
    })
  )
}

function isSetDone(video, index) {
  return checkedSetIndexes(video).has(index)
}

function toggleVideoSet(video, index) {
  if (!video) {
    return
  }

  storeWorkoutBuilder.ensureSession()

  storeWorkoutStatistics.toggleVideoSet(video, {
    setIndex: index,
    reps: repsPerSet(video),
    sessionId: storeWorkoutBuilder.sessionId
  })
}

/** Zeile erledigt? follow = Video-Check, reps = alle Sätze, tutorial nie. */
function isPlaylistEntryDone(video) {
  if (isRepsVideo(video)) {
    return checkedSetIndexes(video).size >= setCount(video)
  }

  if (isTutorialVideo(video)) {
    return false
  }

  return isVideoChecked(video)
}

const activePlaylistItemId = ref(null)
const activeVideo = ref(null)
const activeVideoSource = ref(null)

const activeVideoRepetitions = computed(() => {
  const video = videoPlaylist.value.find(
    video => video.id === activePlaylistItemId.value
  )

  return video?.repetitions ?? 1
})

// region TRACKING STATE

/** Checkbox-Spalte in der Playlist (globale UI-Präferenz). */
const showPlaylistCheckboxes = computed(() =>
  storeConfig.settings.showPlaylistCheckboxes !== false
)

// 28px Checkbox-Spalte + 4px Ausgleich des negativen Margins im Header.
// Im Edit-Mode wird bewusst NICHT die Drag-Handle-Breite addiert.
const CHECK_COLUMN_OFFSET = 32

/**
 * Linker Abstand der Toolbar je Zeile: nur `follow` hat die
 * Checkbox-Spalte davor. Reps/Tutorial starten ohne Spalten-Offset.
 */
function rowToolbarPadding(video) {
  const base = enableDrag.value ? 0 : 8
  const checkOffset = showPlaylistCheckboxes.value && isFollowVideo(video)
    ? CHECK_COLUMN_OFFSET
    : 0
  const total = base + checkOffset

  return total > 0 ? `${total}px` : null
}

/** Reset-Periode des aktiven Templates (Bestand = session). */
const activeTrackingPeriod = computed(() => {
  const workout = storeWorkoutBuilder.workoutId
    ? storeWorkouts.getWorkout(storeWorkoutBuilder.workoutId)
    : null

  return normalizeTrackingPeriod(workout?.trackingPeriod)
})

/** videoKeys, die in der aktuellen Periode erledigt sind. */
const checkedVideoKeys = computed(() =>
  storeWorkoutStatistics.getCheckedVideoKeys({
    period: activeTrackingPeriod.value,
    sessionId: storeWorkoutBuilder.sessionId
  })
)

const activeVideoChecked = computed(() =>
  Boolean(activeVideo.value) && isPlaylistEntryDone(activeVideo.value)
)

/** Videos, die überhaupt einen Erledigt-Zustand haben (ohne Tutorials). */
const checkablePlaylistVideos = computed(() =>
  videoPlaylist.value.filter(video => !isTutorialVideo(video))
)

/** Sind alle Playlist-Zeilen in der aktuellen Periode erledigt? */
const allVideosChecked = computed(() =>
  checkablePlaylistVideos.value.length > 0 &&
  checkablePlaylistVideos.value.every(video => isPlaylistEntryDone(video))
)

const logRepsCount = computed(() =>
  logRepsVideo.value
    ? storeWorkoutStatistics.getTrackedReps(logRepsVideo.value)
    : 0
)

// endregion

/**
 * videoLibrary object computed to change based on filters
 * @type {ComputedRef<*[]>}
 */
const videoLibrary = computed(() => {
  const rawQuery = String(librarySearch.value ?? '')
  const query = rawQuery.trim().toLowerCase()

  let videos = [...storeVideoLibrary.videos]

  // SEARCH
  if (query) {
    const youtubeId = extractYouTubeId(rawQuery)?.toLowerCase()

    videos = videos.filter(video => {
      const name = video.name?.toLowerCase() ?? ''
      const category = video.category?.toLowerCase() ?? ''
      const id = video.youtubeId?.toLowerCase() ?? ''
      const tags = Array.isArray(video.tags)
        ? video.tags.map(tag => String(tag ?? '').toLowerCase())
        : []

      return (
        name.includes(query) ||
        category.includes(query) ||
        id.includes(query) ||
        tags.some(tag => tag.includes(query)) ||
        (youtubeId != null && id === youtubeId)
      )
    })
  }

  // LOCAL VIDEOS ONLY
  if (storeVideoLibrary.localVideosOnly) {
    videos = videos.filter(video =>
      Boolean(video.localFilePath)
    )
  }

  // TYPE
  const selectedTypes = storeVideoLibrary.selectedType

  if (selectedTypes.length > 0) {
    videos = videos.filter(video =>
      selectedTypes.includes(video.type)
    )
  }

  // CATEGORY
  const selectedCategory = storeVideoLibrary.selectedCategory

  if (selectedCategory !== 'ALL') {
    videos = videos.filter(
      video => video.category === selectedCategory
    )
  }

  // DURATION
  const {min, max} = storeVideoLibrary.durationRange

  videos = videos.filter(video => {
    // Keep videos with unknown duration visible.
    if (video.duration == null) {
      return true
    }

    // Stored duration is in seconds.
    const durationInMinutes = video.duration / 60

    return (
      durationInMinutes >= min &&
      (max === 180 || durationInMinutes <= max)
    )
  })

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

// endregion

// region LIFECYCLE HOOKS

/**
 * Initial setup loading phase
 */
onMounted(async () => {
  // Erst den gespeicherten Builder-Stand laden, bevor Session/Playlist
  // angefasst werden (verhindert Überschreiben durch frühe Saves).
  await storeWorkoutBuilder.ready
  await storeWorkouts.initializeSeedWorkouts()

  // Session für heute sicherstellen (überlebt App-Reloads).
  storeWorkoutBuilder.ensureSession()
  document.addEventListener('visibilitychange', handleSessionVisibility)

  // Mitternacht: Session/Perioden-Status auch bei offener App neu bewerten.
  sessionTimer = window.setInterval(() => {
    storeWorkoutBuilder.ensureSession()
  }, 60_000)

  // Bestehenden Builder wiederherstellen – auch ohne Template (z. B.
  // eine per Skilltree eingefügte Playlist). Sonst würde der Auto-Load
  // des ersten Templates die ungespeicherte Playlist überschreiben.
  if (storeWorkoutBuilder.playlist.length > 0) {
    const firstVideo = storeWorkoutBuilder.playlist[0]

    activePlaylistItemId.value = firstVideo.id
    activeVideo.value = firstVideo
    activeVideoSource.value = 'workout'

    playbackRate.value = firstVideo.playbackRate ?? 1
    currentRepetition.value = 1

    await refreshLocalAvailability()

    const matchedVideo =
      storeWorkoutBuilder.playlist.find(
        video => video.id === activePlaylistItemId.value
      ) ?? null

    activeVideo.value = matchedVideo
      ? {...matchedVideo}
      : null

    return
  }

  // Noch kein Workout geöffnet → erstes Workout laden
  if (storeWorkouts.workouts.length > 0) {
    editWorkout(storeWorkouts.workouts[0])
  }
})

onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', handleSessionVisibility)
  clearInterval(sessionTimer)
  sessionTimer = null
})

/**
 * Nach Mitternacht (App wieder sichtbar) eine neue Session starten.
 */
function handleSessionVisibility() {
  if (document.visibilityState === 'visible') {
    storeWorkoutBuilder.ensureSession()
  }
}

// endregion

// region FUNCTIONS
/**
 * Save current changes and continue with the pending action.
 */
function saveAndSelectWorkout() {
  const workout = pendingWorkout.value
  const duplicateTarget = pendingDuplicateWorkout.value

  // Klick auf das aktive Template: nach dem Speichern NICHT neu laden –
  // der Builder ist bereits der neue gespeicherte Stand.
  const isActiveWorkout = Boolean(
    workout &&
    storeWorkoutBuilder.workoutId &&
    workout.id === storeWorkoutBuilder.workoutId
  )

  if (storeWorkoutBuilder.workoutId) {
    const workoutData = getWorkoutData()

    storeWorkouts.updateWorkout({
      id: storeWorkoutBuilder.workoutId,
      ...workoutData
    })
  } else {
    saveWorkoutAsNew()
  }

  pendingWorkout.value = null
  pendingDuplicateWorkout.value = null
  showUnsavedChangesDialog.value = false

  if (workout) {
    if (isActiveWorkout) {
      storeWorkoutBuilder.createSnapshot()
      return
    }

    editWorkout(freshWorkout(workout))
    return
  }

  if (duplicateTarget) {
    duplicateAndEditWorkout(freshWorkout(duplicateTarget))
  }
}

/**
 * Holt den aktuellen Stand eines Templates aus dem Store (das
 * übergebene Objekt kann nach einem Save veraltet sein).
 */
function freshWorkout(workout) {
  if (!workout?.id) {
    return workout
  }

  return storeWorkouts.getWorkout(workout.id) ?? workout
}

/**
 * Discard current changes and continue with the pending action.
 */
function discardAndSelectWorkout() {
  const workout = pendingWorkout.value
  const duplicateTarget = pendingDuplicateWorkout.value

  pendingWorkout.value = null
  pendingDuplicateWorkout.value = null
  showUnsavedChangesDialog.value = false

  if (workout) {
    editWorkout(freshWorkout(workout))
    return
  }

  if (duplicateTarget) {
    duplicateAndEditWorkout(freshWorkout(duplicateTarget))
  }
}

/**
 * Cancel the pending workout action.
 */
function cancelSelectWorkout() {
  pendingWorkout.value = null
  pendingDuplicateWorkout.value = null
  showUnsavedChangesDialog.value = false
}

/**
 * Select a workout.
 */
function selectWorkout(workout) {
  const isActiveWorkout = workout.id === storeWorkoutBuilder.workoutId

  // Auch beim aktiven Template gilt: ungespeicherte Änderungen zuerst
  // klären (Save / Discard / Cancel).
  if (storeWorkoutBuilder.hasUnsavedChanges) {
    pendingWorkout.value = workout
    showUnsavedChangesDialog.value = true
    return
  }

  if (isActiveWorkout) {
    // Daily/Weekly: Ein Session-Neustart ändert keine Checkbox –
    // der Klick hat nichts zu tun (kein Dialog, keine Notification).
    if (activeTrackingPeriod.value !== 'session') {
      return
    }

    // Session: bei gesetzten Checks erst bestätigen lassen.
    if (checkedVideoKeys.value.size > 0) {
      showNewSessionDialog.value = true
      return
    }

    startNewSession()
    return
  }

  editWorkout(workout)
}

/**
 * Startet eine neue Session. Statistik-Marker bleiben erhalten; nur
 * die Session-Checkboxen beginnen leer.
 */
function startNewSession() {
  storeWorkoutBuilder.startSession()
  showNewSessionDialog.value = false

  Notify.create({
    type: 'info',
    message: 'New session started.',
    timeout: 1800
  })
}

async function editWorkout(workout) {
  storeWorkoutBuilder.setWorkoutId(workout.id)
  storeWorkoutBuilder.setWorkoutName(workout.name)

  storeWorkoutBuilder.setPlaylist(
    workout.playlist.map(video => {
      const libMatch = storeVideoLibrary.videos.find(
        v => (video.youtubeId && v.youtubeId === video.youtubeId) || v.id === video.id || v.name === video.name
      )
      return {
        ...video,
        id: crypto.randomUUID(),
        localFilePath: video.localFilePath || libMatch?.localFilePath || null,
        localFileMatchType: video.localFileMatchType || libMatch?.localFileMatchType || null
      }
    })
  )

  completedRepetitions.value = {}

  const firstVideo = storeWorkoutBuilder.playlist[0]

  activePlaylistItemId.value = firstVideo?.id ?? null
  activeVideo.value = firstVideo ?? null
  activeVideoSource.value = firstVideo ? 'workout' : null

  playbackRate.value = firstVideo?.playbackRate ?? 1
  currentRepetition.value = 1

  // Aktualisiertes Video mit localFilePath übernehmen
  const matchedVideo =
    storeWorkoutBuilder.playlist.find(
      video => video.id === activePlaylistItemId.value
    ) ?? null

  activeVideo.value = matchedVideo
    ? {...matchedVideo}
    : null

  storeWorkoutBuilder.startSession()
  storeWorkoutBuilder.createSnapshot()
}

/**
 * Duplicate a workout.
 */
function duplicateWorkout(workout) {
  if (storeWorkoutBuilder.hasUnsavedChanges) {
    pendingDuplicateWorkout.value = workout
    showUnsavedChangesDialog.value = true
    return
  }

  duplicateAndEditWorkout(workout)
}

/**
 * Duplicate a workout and open the created copy.
 */
function duplicateAndEditWorkout(workout) {
  storeWorkouts.duplicateWorkout(workout)

  const newWorkout =
    storeWorkouts.workouts.at(-1)

  editWorkout(newWorkout)
}

/**
 * Start a new workout.
 *
 * Ask for confirmation when the current workout contains unsaved changes.
 */
function newWorkout() {
  if (storeWorkoutBuilder.hasUnsavedChanges) {
    showNewWorkoutDialog.value = true
    return
  }

  resetBuilder()
}

/**
 * Discard current changes and start a new workout.
 */
function confirmNewWorkout() {
  showNewWorkoutDialog.value = false
  resetBuilder()
}

/**
 * Reset the current workout builder state.
 */
function resetBuilder() {
  storeWorkoutBuilder.newWorkout()

  activePlaylistItemId.value = null
  activeVideo.value = null
  activeVideoSource.value = null

  currentRepetition.value = 1
  completedRepetitions.value = {}
  playbackRate.value = 1

  videoPlayer.value?.pause()
}

/**
 * region DELETE WORKOUT
 */

/**
 * Delete a workout.
 * The currently active workout requires confirmation.
 */
function deleteWorkout(id) {
  if (id === storeWorkoutBuilder.workoutId) {
    pendingDeleteWorkoutId.value = id
    showDeleteWorkoutDialog.value = true
    return
  }

  storeWorkouts.deleteWorkout(id)
}

/**
 * Confirm deletion of the currently active workout.
 */
function confirmDeleteWorkout() {
  const id = pendingDeleteWorkoutId.value

  if (!id) {
    return
  }

  storeWorkouts.deleteWorkout(id)

  pendingDeleteWorkoutId.value = null
  showDeleteWorkoutDialog.value = false

  resetBuilder()
}

/**
 * Cancel deletion of the currently active workout.
 */
function cancelDeleteWorkout() {
  pendingDeleteWorkoutId.value = null
  showDeleteWorkoutDialog.value = false
}

/**
 * endregion
 */

/**
 * Open the save dialog or save a new workout directly.
 */
function onSaveWorkout() {
  if (!storeWorkoutBuilder.workoutName?.trim()) {
    return
  }

  // Existing workout → ask how to save
  if (storeWorkoutBuilder.workoutId) {
    showSaveWorkoutDialog.value = true
    return
  }

  // New workout → create workout directly
  saveWorkoutAsNew()
}

/**
 * Create the data object used for saving a workout.
 */
function getWorkoutData() {
  return {
    name: storeWorkoutBuilder.workoutName.trim(),
    description: '',
    trackingPeriod: activeTrackingPeriod.value,
    playlist: videoPlaylist.value.map(video => ({
      id: video.id,
      name: video.name,
      type: video.type,
      category: video.category,
      youtubeId: video.youtubeId,
      duration: video.duration,
      description: video.description,
      playbackRate: video.playbackRate ?? 1,
      repetitions: video.repetitions ?? 1,
      trainingType: video.trainingType ?? 'follow',
      sets: video.sets ?? SETS_DEFAULT,
      reps: video.reps ?? REPS_DEFAULT
    }))
  }
}

/**
 * Save the current workout as a new workout.
 */
function saveWorkoutAsNew() {
  showSaveWorkoutDialog.value = false

  const workoutData = getWorkoutData()

  storeWorkouts.addWorkout(workoutData)

  const newWorkout =
    storeWorkouts.workouts.at(-1)

  storeWorkoutBuilder.setWorkoutId(newWorkout.id)
  storeWorkoutBuilder.createSnapshot()
}

/**
 * Overwrite the currently selected workout.
 */
function overwriteWorkout() {
  showSaveWorkoutDialog.value = false

  const workoutData = getWorkoutData()

  storeWorkouts.updateWorkout({
    id: storeWorkoutBuilder.workoutId,
    ...workoutData
  })

  storeWorkoutBuilder.createSnapshot()
}

/**
 * Cancel the save operation.
 */
function cancelSaveWorkout() {
  showSaveWorkoutDialog.value = false
}

// region TRACKING

/**
 * Track a library video manually (Library-Spalte). Zählt einmal pro
 * repetition, unabhängig vom Checkbox-Tracking.
 */
function trackVideo(video, repetitions = 1) {
  const count = Math.max(1, Number(repetitions) || 1)

  for (let i = 0; i < count; i++) {
    storeWorkoutStatistics.trackVideo(video)
  }

  Notify.create({
    type: 'positive',
    message: `${video.name} tracked ${count} time${count === 1 ? '' : 's'} in statistics.`
  })
}

/**
 * Ist die Playlist-Zeile in der aktuellen Template-Periode erledigt?
 */
function isVideoChecked(video) {
  const key = getVideoKey(video)

  return Boolean(key) && checkedVideoKeys.value.has(key)
}

/**
 * Check/Uncheck einer Playlist-Zeile. Check zählt die geplanten Reps
 * und legt einen Marker an, Uncheck nimmt genau diesen wieder zurück.
 */
function toggleVideoChecked(video) {
  if (!video) {
    return
  }

  // Nach Mitternacht automatisch eine neue Session beginnen.
  storeWorkoutBuilder.ensureSession()

  const period = activeTrackingPeriod.value

  if (isVideoChecked(video)) {
    const result = storeWorkoutStatistics.untrackCheckedVideo(video, {
      period,
      sessionId: storeWorkoutBuilder.sessionId
    })

    if (result.removed > 0) {
      Notify.create({
        type: 'info',
        message: `Removed from statistics: ${video.name}`,
        caption: `${result.reps} rep${result.reps === 1 ? '' : 's'} un-tracked`,
        timeout: 1800
      })
    }

    return
  }

  const marker = storeWorkoutStatistics.trackCheckedVideo(video, {
    period,
    reps: video.repetitions ?? 1,
    sessionId: storeWorkoutBuilder.sessionId
  })

  if (marker) {
    Notify.create({
      type: 'positive',
      message: `Tracked in statistics: ${video.name}`,
      caption: `${marker.reps} rep${marker.reps === 1 ? '' : 's'}`,
      timeout: 1800
    })
  }
}

function toggleActiveVideoChecked() {
  // Immer die aktuelle Playlist-Zeile nutzen (Reps können sich
  // geändert haben, seit das Video aktiv wurde).
  const video = videoPlaylist.value.find(
    entry => entry.id === activePlaylistItemId.value
  ) ?? activeVideo.value

  if (!video) {
    return
  }

  toggleVideoChecked(video)
}

/**
 * Toolbar-Toggle: check all / uncheck all.
 */
function toggleAllVideosChecked() {
  if (allVideosChecked.value) {
    uncheckAllVideos()
    return
  }

  checkAllVideos()
}

/**
 * Uncheck-all: alle erledigten Playlist-Zeilen der Periode zurücksetzen.
 */
function uncheckAllVideos() {
  storeWorkoutBuilder.ensureSession()

  const period = activeTrackingPeriod.value
  let unchecked = 0
  let repsRemoved = 0

  videoPlaylist.value.forEach(video => {
    const hasSets = isRepsVideo(video) && checkedSetIndexes(video).size > 0

    if (!isVideoChecked(video) && !hasSets) {
      return
    }

    const result = storeWorkoutStatistics.untrackCheckedVideo(video, {
      period,
      sessionId: storeWorkoutBuilder.sessionId
    })

    if (result.removed > 0) {
      unchecked++
      repsRemoved += result.reps
    }
  })

  if (unchecked === 0) {
    Notify.create({
      type: 'info',
      message: 'No videos are checked.'
    })

    return
  }

  Notify.create({
    type: 'info',
    message: `${unchecked} video${unchecked === 1 ? '' : 's'} removed from statistics.`,
    caption: `${repsRemoved} rep${repsRemoved === 1 ? '' : 's'} un-tracked`,
    timeout: 1800
  })
}

/**
 * Check-all: alle noch offenen Playlist-Zeilen erledigen.
 */
function checkAllVideos() {
  storeWorkoutBuilder.ensureSession()

  if (videoPlaylist.value.length === 0) {
    Notify.create({
      type: 'warning',
      message: 'The playlist is empty.'
    })
    return
  }

  let checked = 0
  let repsTracked = 0

  videoPlaylist.value.forEach(video => {
    if (isTutorialVideo(video) || isPlaylistEntryDone(video)) {
      return
    }

    if (isRepsVideo(video)) {
      const reps = repsPerSet(video)
      const doneSets = checkedSetIndexes(video)
      let setsTracked = 0

      for (let index = 0; index < setCount(video); index++) {
        if (doneSets.has(index)) {
          continue
        }

        const result = storeWorkoutStatistics.toggleVideoSet(video, {
          setIndex: index,
          reps,
          sessionId: storeWorkoutBuilder.sessionId
        })

        if (result.checked) {
          repsTracked += result.reps
          setsTracked++
        }
      }

      if (setsTracked > 0) {
        checked++
      }

      return
    }

    const marker = storeWorkoutStatistics.trackCheckedVideo(video, {
      period: activeTrackingPeriod.value,
      reps: video.repetitions ?? 1,
      sessionId: storeWorkoutBuilder.sessionId
    })

    if (marker) {
      checked++
      repsTracked += marker.reps
    }
  })

  if (checked === 0) {
    Notify.create({
      type: 'info',
      message: 'All videos are already checked.'
    })

    return
  }

  Notify.create({
    type: 'positive',
    message: `${checked} video${checked === 1 ? '' : 's'} tracked in statistics.`,
    caption: `${repsTracked} rep${repsTracked === 1 ? '' : 's'}`,
    timeout: 1800
  })
}

/**
 * Log reps: unabhängige Anpassung des heutigen Counts.
 */
function openLogReps(video) {
  if (!video) {
    return
  }

  logRepsVideo.value = video
  showLogRepsDialog.value = true
}

function adjustLogReps(delta) {
  if (!logRepsVideo.value) {
    return
  }

  storeWorkoutStatistics.adjustTrackedReps(
    logRepsVideo.value,
    delta
  )
}

// endregion

function normalizeRepetitions(value) {
  const number = parseInt(String(value).replace(/\D/g, '').slice(0, 5), 10)

  if (isNaN(number) || number < 1) {
    return 1
  }

  return Math.min(number, 99999)
}

function setPlaybackRate(rate) {
  const activePlaylistVideo = videoPlaylist.value.find(
    video => video.id === activePlaylistItemId.value
  )

  if (activePlaylistVideo) {
    storeWorkoutBuilder.updateVideo(
      activePlaylistVideo.id,
      {playbackRate: rate}
    )
  }
}

function cloneVideo(element) {
  return {
    ...element,
    id: crypto.randomUUID()
  }
}

function onLibraryVideoAdded(event) {
  const video = videoPlaylist.value[event.newIndex]

  if (!video) {
    return
  }

  // for "last used" sort option
  storeVideoLibrary.markVideoAsUsed(video.id)
}

/**
 * Delete entry from videoPlaylist
 */
function deleteEntry(element) {
  storeWorkoutBuilder.removeVideo(element.id)
}

/**
 *  when clicking on a video in the videoPlaylist table, start the video in the player
 **/
function onWorkoutVideoClick(video) {

  activePlaylistItemId.value = video.id
  activeVideo.value = video
  activeVideoSource.value = 'workout'

  playbackRate.value = video.playbackRate ?? 1
  currentRepetition.value = 1

  videoPlayer.value?.play()
}

function onLibraryVideoClick(video) {

  console.log('LIBRARY VIDEO CLICK', {
    name: video.name,
    localFilePath: video.localFilePath,
    localFileMatchType: video.localFileMatchType,
    youtubeId: video.youtubeId
  })

  activePlaylistItemId.value = null
  activeVideo.value = video
  activeVideoSource.value = 'library'

  playbackRate.value = video.playbackRate ?? 1

  videoPlayer.value?.play()
}

function playPreviousVideo() {
  const currentIndex = videoPlaylist.value.findIndex(
    video => video.id === activePlaylistItemId.value
  )

  if (currentIndex === -1) {
    console.error('Current video not found in playlist')
    return
  }

  // Wenn wir nicht beim ersten Video sind:
  // direkt zum vorherigen Video springen.
  const previousVideo = videoPlaylist.value[currentIndex - 1]

  if (!previousVideo) {
    return
  }

  currentRepetition.value = 1

  activePlaylistItemId.value = previousVideo.id
  activeVideo.value = previousVideo
  activeVideoSource.value = 'workout'

  playbackRate.value = previousVideo.playbackRate ?? 1

  videoPlayer.value?.play()
}

function playNextVideo() {
  const currentIndex = videoPlaylist.value.findIndex(
    video => video.id === activePlaylistItemId.value
  )

  if (currentIndex === -1) {
    console.error('Current video not found in playlist')
    return
  }

  const currentVideo = videoPlaylist.value[currentIndex]
  const repetitions = currentVideo.repetitions ?? 1

  completedRepetitions.value[currentVideo.id] =
    currentRepetition.value

  if (currentRepetition.value < repetitions) {
    currentRepetition.value++

    videoPlayer.value?.restart()

    return
  }

  currentRepetition.value = 1

  const nextVideo = videoPlaylist.value[currentIndex + 1]

  if (nextVideo) {
    activePlaylistItemId.value = nextVideo.id
    activeVideo.value = nextVideo
    activeVideoSource.value = 'workout'

    playbackRate.value = nextVideo.playbackRate ?? 1

    videoPlayer.value?.play()
  } else {
    videoPlayer.value?.pause()

    console.log('end of playlist')
  }
}

async function refreshLocalAvailability() {
  await storeVideoLibrary.refreshLocalAvailability()
}

// endregion FUNCTIONS

// region HELPER FUNCTIONS

function repetitionWidth(value) {
  return `calc(${String(value ?? 1).length + 1}ch - 1px)`
}

// endregion HELPER FUNCTIONS
</script>

<style lang="scss">
// SORT OPTIONS / FILTERS
.filters {
  display: flex;
  flex-wrap: nowrap;
  gap: 8px;
  min-width: 0;
  width: 100%;
  overflow-x: auto;
}

.filter {
  flex: 0 0 auto;
}

.filter-type {
  min-width: 150px;
  max-width: 220px;
}

@media (min-width: 768px) {
  .filters {
    justify-content: flex-end;
  }
}

@media (max-width: 767px) {
  .filters {
    justify-content: flex-start;
    scrollbar-width: none;
  }

  .filters::-webkit-scrollbar {
    display: none;
  }
}

.repetition-control {
  display: flex;
  align-items: center;
  height: 30px;
  overflow: hidden;
}

// view mode: no + / - buttons, so the reps start flush left like the title
.repetition-control--readonly {
  .reps-display {
    padding-left: 0;
    text-align: left;
  }
}

.list-toolbar-btn {
  width: 30px;
  height: 30px;
  min-height: 30px;
  padding: 0;
  border: 0 !important;
  border-radius: 0 !important;
  box-shadow: none !important;
}

.reps-display {
  width: 14px;
  padding-left: 3px;
  padding-right: 3px;

  //border-radius: 10px;
  //background: rgba(0, 0, 0, 0.2);
  //margin-left: 5px;
  //margin-right: 2px;
  text-align: center;
}

.reps-separator {
  margin-top: 1px;
  padding: 0 2px;
  font-size: 14px;
  //font-weight: 400;
}

.reps-input {
  width: 32px;
  margin-left: 1px;
  padding-left: 3px;
  //margin-right: 2px;
  text-align: center;
  //border: none !important;
  //outline: none !important;
}

.reps-input-selected {
  border-radius: 10px;
  background: rgba(0, 0, 0, 0.2);
}

// REPS: Sätze × Reps
.set-reps-control {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  height: 30px;
  overflow: hidden;
}

.tutorial-reps-btn {
  height: 30px;
  min-height: 30px;
  padding: 0 6px;
  font-size: 10px;
}

// SATZ-CHIPS
.video-set-chips {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 4px;

  // Bei vielen Sätzen horizontal scrollen statt die Zeile zu sprengen.
  min-width: 0;
  max-width: 46%;
  margin-left: 6px;
  padding-bottom: 2px;

  overflow-x: auto;
  overflow-y: hidden;

  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.35) transparent;
}

.video-set-chip {
  flex: 0 0 auto;
  width: 22px;
  height: 22px;
  min-width: 22px;
  min-height: 22px;
  padding: 0;

  font-size: 10px;
  font-weight: 700;

  color: inherit;
  background: transparent;
  // !important: MainLayout setzt im Dark Mode global graue 2-px-Borders.
  border: 1px solid color-mix(in srgb, currentColor 30%, transparent) !important;
  opacity: 0.75;
}

.video-set-chip--done {
  color: var(--q-primary);
  background: color-mix(in srgb, var(--q-primary) 22%, transparent);
  border-color: color-mix(in srgb, var(--q-primary) 65%, transparent) !important;
  opacity: 1;
}

.video-item-active .video-set-chip--done {
  color: #fff;
  background: rgba(255, 255, 255, 0.28);
  border-color: rgba(255, 255, 255, 0.85) !important;
}

// SCROLLBAR
.video-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-bottom: 2px;
  padding-top: 2px;
}

// SCROLLBAR – MOBILE AUSBLENDEN
@media (max-width: 767px) {
  .video-list {
    scrollbar-width: none;
  }

  .video-list::-webkit-scrollbar {
    display: none;
  }
}

// SCROLLBAR – DESKTOP
@media (min-width: 768px) {
  .video-list {
    scrollbar-width: auto;
  }

  .video-list::-webkit-scrollbar {
    width: 10px;
  }

  .video-list::-webkit-scrollbar-track {
    background: transparent;
    border-radius: 10px;
  }

  .video-list::-webkit-scrollbar-thumb {
    background: rgba(128, 128, 128, 0.6);
    border-radius: 10px;
    border: 2px solid transparent;
    background-clip: padding-box;
  }

  .video-list::-webkit-scrollbar-thumb:hover {
    background: rgba(128, 128, 128, 0.9);
  }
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

.video-training-type {
  // Basis-Farbe pro Trainingsart; die aktive Zeile leitet daraus eine
  // aufgehellte Variante ab (dunkler Teal-Hintergrund).
  --training-type-base: var(--q-primary);
  --training-type-color: var(--training-type-base);
  --training-type-bg: rgba(124, 58, 237, 0.12);

  display: inline-flex;
  align-items: center;
  gap: 3px;

  height: 18px !important;
  min-height: 18px !important;

  margin: 0 4px;
  padding: 0 5px;

  // !important: MainLayout setzt im Dark Mode global
  // `body.body--dark .q-page button { border: gray solid 2px }`.
  border: 1px solid color-mix(in srgb, var(--training-type-color) 55%, transparent) !important;
  border-radius: 999px;

  background: var(--training-type-bg);
  color: var(--training-type-color);

  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.06em;
  line-height: 1;
  text-transform: uppercase;
  vertical-align: middle;

  .q-btn__content {
    flex-wrap: nowrap;
    gap: 2px;

    line-height: 1;
  }
}

.video-training-type--reps {
  --training-type-base: #f59e0b;
  --training-type-color: #f59e0b;
  --training-type-bg: rgba(245, 158, 11, 0.14);
}

.video-training-type--tutorial {
  --training-type-base: #14b8a6;
  --training-type-color: #14b8a6;
  --training-type-bg: rgba(20, 184, 166, 0.14);
}

// Aktive Zeile: Teal-farbener Hintergrund würde die Typ-Farbe schlucken.
.video-item-active .video-training-type {
  --training-type-color: color-mix(in srgb, var(--training-type-base) 40%, white);
  --training-type-bg: rgba(0, 0, 0, 0.22);
}

.video-training-type__chevron {
  opacity: 0.7;
}

.video-meta-overline--active {
  opacity: 1;
}

.video-meta-overline--active .video-meta-overline__category {
  color: var(--q-primary);
}

.video-item-active {
  background: linear-gradient(
    355deg,
    color-mix(in srgb, var(--q-primary) 60%, black),
    color-mix(in srgb, var(--q-primary) 30%, black)
  );
  color: white;
}

.video-item-active .video-meta-overline {
  opacity: 0.9;
}

.video-item-active .video-meta-overline--active {
  opacity: 1;
}

// video playlist
.video-text {
  min-width: 0;
  flex: 1;
}

// Checkbox-/Status-Spalte in der Playlist
.playlist-check {
  display: flex;
  align-items: center;
  margin-left: -4px;

  .q-checkbox__inner {
    width: 28px;
    min-width: 28px;
    height: 28px;
  }

  // Outlined checkbox icons (matched to the overlay check button).
  .q-checkbox__icon {
    font-size: 22px;
  }
}

// Drag-Handle und Checkbox brauchen sichtbaren Abstand.
.playlist-check--after-drag {
  margin-left: 6px;
}

// Status-Punkt am 3-Dots-Button, wenn die Spalte ausgeblendet ist
.playlist-check-done {
  position: relative;

  &::after {
    content: '';
    position: absolute;
    bottom: 2px;
    right: 2px;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--q-primary);
  }
}

.video-title {
  overflow: hidden;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

@media (max-width: 767px) {
  .video-drag {
    display: none;
  }

  .video-text {
    margin-left: 0 !important;
  }
}

.video-category {
  font-size: 10px;
  opacity: 0.7;
}

// library video list
.library-video-text {
  min-width: 0;
  flex: 1;
}

.library-video-title {
  overflow: hidden;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;
}

@media (max-width: 767px) {
  .library-video-text {
    margin-left: 0 !important;
  }
}

.library-video-category {
  font-size: 10px;
  opacity: 0.7;
}

.offline-icon-active {
  color: var(--q-primary);
  filter: brightness(0.7);
}

body.body--dark .offline-icon-active {
  filter: brightness(1.4);
}
</style>
