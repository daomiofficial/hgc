<!-- Workout Builder -->

<template>
  <q-page>
    <!-- Builder Section -->
    <wrapper-card>
      <wrapper-header
        :title="$t('navigation.tools.builder.title')"
      >
        <template #info>
          <WorkoutBuilderPageInfo/>
        </template>

        <template #actions>
          <BtnWrapper
            icon="mdi-chart-bar"
            :size="32"
            class="q-mr-xs"
            :aria-label="uiText('Workout-Statistiken', 'Workout statistics')"
            @click="openWorkoutStatistics"
          >
            <q-tooltip>{{ uiText('Workout-Statistiken', 'Workout statistics') }}</q-tooltip>
          </BtnWrapper>

          <BtnWrapper
            icon="mdi-cog-outline"
            :size="32"
            :aria-label="uiText('Einstellungen', 'Settings')"
            @click="builderSettingsOpen = !builderSettingsOpen"
          >
            <q-tooltip>{{ uiText('Einstellungen', 'Settings') }}</q-tooltip>

            <QMenuWrapper
              v-model="builderSettingsOpen"
              no-parent-event
              anchor="bottom right"
              self="top right"
            >
              <div class="builder-settings-menu q-pa-sm">
                <q-toggle
                  :model-value="storeConfig.settings.autoTrackFollowAlong"
                  color="primary"
                  dense
                  :label="uiText(
                    'Automatisches Time-Tracking für Follow-along-Videos',
                    'Automatic time tracking for follow-along videos'
                  )"
                  @update:model-value="setAutoTrackFollowAlong"
                />
              </div>
            </QMenuWrapper>
          </BtnWrapper>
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

      <!-- Trenner: Templates ↔ Builder (full width) -->
      <q-separator/>

      <!-- FILTERS: gemeinsame Section + Toolbar -->
      <LibraryFilterSection
        v-model:expanded="filtersExpanded"
        :summary="filterSummaryCompact"
        show-local-only
        :local-only="storeVideoLibrary.localVideosOnly"
        searchable
        :search="librarySearch"
        :search-open="librarySearchOpen"
        :search-types="['video']"
        :search-placeholder="$t('videoLibraryFilter.searchPlaceholder')"
        @update:local-only="value => storeVideoLibrary.setLocalVideosOnly(value)"
        @update:search="librarySearch = $event"
        @update:search-open="librarySearchOpen = $event"
      >
        <LibraryFilterToolbar
          :sort-options="videoFilterSortOptions"
          :sort="storeVideoLibrary.selectedSort"
          default-sort="Category"
          :sort-direction="storeVideoLibrary.sortDirection"
          @update:sort="storeVideoLibrary.setSelectedSort($event)"
          @update:sort-direction="storeVideoLibrary.setSortDirection($event)"
          @reset="resetFilters"
        >
          <template #filters>
            <VideoLibraryFilterControls />
          </template>
        </LibraryFilterToolbar>
      </LibraryFilterSection>

      <!-- Trenner: Filter ↔ Builder (inline, transparent) -->
      <q-separator class="section-separator section-separator--inline"/>

      <!-- WRAPPER - LISTS -->
      <div class="builder-lists row q-gutter-sm">
        <!-- WRAPPER - PLAYLIST -->
        <div class="col">
          <!-- TOOLBAR - PLAYLIST -->
          <div class="video-list-head row items-center no-wrap">
            <span class="video-list-head__label">{{ $t('workoutBuilder.playlistTitle') }}</span>

            <q-space/>

            <!-- Button: check all / uncheck all videos -->
            <q-btn
              v-if="showPlaylistCheckboxes"
              flat
              class="video-list-head__btn toolbar-btn"
              :color="allVideosChecked ? 'primary' : undefined"
              :icon="allVideosChecked
                ? 'mdi-checkbox-multiple-marked-outline'
                : 'mdi-checkbox-multiple-blank-outline'"
              :aria-label="allVideosChecked
                ? $t('workoutBuilder.playlist.uncheckAll')
                : $t('workoutBuilder.playlist.checkAll')"
              @click="toggleAllVideosChecked"
            >
              <q-tooltip :delay="300">
                {{ allVideosChecked
                  ? $t('workoutBuilder.playlist.uncheckAll')
                  : $t('workoutBuilder.playlist.checkAll') }}
              </q-tooltip>
            </q-btn>

            <!-- Button: Enable drag -->
            <q-btn
              flat
              class="video-list-head__btn toolbar-btn"
              :color="enableDrag ? 'primary' : undefined"
              :icon="enableDrag ? 'mdi-sort-variant-lock-open' : 'mdi-sort-variant-lock'"
              @click="enableDrag = !enableDrag"
            >
              <q-tooltip :delay="300">{{ $t('workoutBuilder.playlist.lock') }}</q-tooltip>
            </q-btn>

            <!-- Button: Playlist-Einstellungen -->
            <q-btn
              flat
              class="video-list-head__btn toolbar-btn"
              icon="tune"
              :aria-label="$t('workoutBuilder.playlist.settings')"
            >
              <q-tooltip :delay="300">
                {{ $t('workoutBuilder.playlist.settings') }}
              </q-tooltip>

              <q-menu anchor="bottom right" self="top right">
                <q-list dense style="min-width: 260px">
                  <q-item tag="label" v-ripple>
                    <q-item-section>
                      <q-item-label>
                        {{ $t('workoutBuilder.playlist.showCheckboxes') }}
                      </q-item-label>

                      <q-item-label caption>
                        {{ $t('workoutBuilder.playlist.showCheckboxesHint') }}
                      </q-item-label>
                    </q-item-section>

                    <q-item-section side>
                      <q-toggle
                        v-model="storeConfig.settings.showPlaylistCheckboxes"
                      />
                    </q-item-section>
                  </q-item>

                  <q-separator/>

                  <q-item tag="label" v-ripple>
                    <q-item-section>
                      <q-item-label>
                        {{ $t('workoutBuilder.playlist.showTags') }}
                      </q-item-label>

                      <q-item-label caption>
                        {{ $t('workoutBuilder.playlist.showTagsHint') }}
                      </q-item-label>
                    </q-item-section>

                    <q-item-section side>
                      <q-toggle
                        v-model="storeConfig.settings.showPlaylistTags"
                      />
                    </q-item-section>
                  </q-item>

                  <q-item tag="label" v-ripple>
                    <q-item-section>
                      <q-item-label>
                        {{ $t('workoutBuilder.playlist.showDescription') }}
                      </q-item-label>

                      <q-item-label caption>
                        {{ $t('workoutBuilder.playlist.showDescriptionHint') }}
                      </q-item-label>
                    </q-item-section>

                    <q-item-section side>
                      <q-toggle
                        v-model="storeConfig.settings.showPlaylistDescription"
                      />
                    </q-item-section>
                  </q-item>
                </q-list>
              </q-menu>
            </q-btn>

            <!-- Button: Library wieder ausklappen -->
            <q-btn
              v-if="libraryCollapsed"
              flat
              unelevated
              size="16px"
              color="primary"
              class="video-list-head__btn library-collapse-btn toolbar-btn"
              icon="mdi-chevron-left"
              :aria-label="$t('workoutBuilder.playlist.expandLibrary')"
              @click="libraryCollapsed = false"
            >
              <q-tooltip :delay="300">
                {{ $t('workoutBuilder.playlist.expandLibrary') }}
              </q-tooltip>
            </q-btn>
          </div>

          <!-- LIST - PLAYLIST -->
          <VueDraggable
            v-model="videoPlaylist"
            ref="playlistListRef"
            group="draggable"
            class="video-list scroll-y q-mt-xs"
            :class="{ 'video-list--scrollable': playlistListScrollable }"
            style="min-height: 30vh; max-height: 40vh"
            :disabled="!enableDrag"
            @add="onLibraryVideoAdded"
          >
            <q-card
              v-for="element in videoPlaylist"
              :key="element.id"
              flat
              bordered
              class="video-item-card"
              :data-video-row="element.id"
              :class="{
                'video-item-active': element.id === activePlaylistItemId,
                'video-item-card--editing': enableDrag
              }"
              @click.stop="onWorkoutVideoClick(element)"
            >
              <!-- TRAININGS-CHIP: eigene Sektion über dem Header -->
              <div
                v-if="enableDrag"
                class="video-training-type-row"
              >
                <q-btn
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
                    :name="element.source === 'skill'
                      ? 'mdi-diamond-stone'
                      : trainingTypeIcon(element)"
                    size="11px"
                  />
                  <span class="video-training-type__label">
                    {{ $t('SkillTree.trainingType.' + trainingTypeOf(element) + '.name') }}
                  </span>
                  <q-icon
                    class="video-training-type__chevron"
                    name="mdi-chevron-down"
                    size="12px"
                  />

                  <q-menu
                    anchor="bottom right"
                    self="top right"
                    @click.stop
                  >
                    <q-list dense style="min-width: 250px">
                      <q-item
                        v-for="option in trainingTypeOptions"
                        :key="option.value"
                        clickable
                        v-close-popup
                        :class="{
                          'training-type-option-item--active':
                            trainingTypeOf(element) === option.value
                        }"
                        @click="setTrainingType(element, option.value)"
                      >
                        <q-item-section avatar>
                          <q-icon :name="option.icon" size="18px"/>
                        </q-item-section>

                        <q-item-section>
                          <div class="training-type-option">
                            <span>
                              {{ $t('SkillTree.trainingType.' + option.value + '.name') }}
                            </span>

                            <span
                              v-if="option.hint"
                              class="training-type-option__hint"
                            >
                              {{ $t('SkillTree.trainingType.' + option.value + '.hint') }}
                            </span>
                          </div>
                        </q-item-section>

                        <q-item-section
                          v-if="trainingTypeOf(element) === option.value"
                          side
                        >
                          <q-icon name="check" size="16px"/>
                        </q-item-section>

                        <!-- Info: Details zur Trainingsart direkt im Tooltip -->
                        <q-item-section side>
                          <div @click.stop>
                            <ButtonInfoTooltip
                              class="training-type-info-trigger"
                            >
                              <div class="training-type-info">
                                <div class="training-type-reward">
                                  <div>
                                    {{ $t('SkillTree.trainingType.' + option.value + '.summary') }}
                                  </div>
                                  <div class="training-type-note">
                                    {{ $t('SkillTree.trainingType.rateNote') }}
                                  </div>
                                </div>

                                <p
                                  v-if="option.tip"
                                  class="q-mb-sm"
                                >
                                  <q-icon
                                    name="mdi-lightbulb-on-outline"
                                    size="16px"
                                    class="q-mr-xs"
                                  />
                                  {{ $t('SkillTree.trainingType.' + option.value + '.tip') }}
                                  <span
                                    v-if="option.tipNote"
                                    class="training-type-tip-note"
                                  >
                                    {{ $t('SkillTree.trainingType.' + option.value + '.tipNote') }}
                                  </span>
                                </p>

                                <p class="q-mb-none">
                                  <strong>
                                    {{ $t('SkillTree.trainingType.statsTitle') }}:
                                  </strong>
                                  {{ $t('SkillTree.trainingType.' + option.value + '.stats') }}
                                </p>
                              </div>
                            </ButtonInfoTooltip>
                          </div>
                        </q-item-section>
                      </q-item>
                    </q-list>
                  </q-menu>
                </q-btn>
              </div>

              <!-- VIDEO HEADER -->
              <div class="row items-center q-px-sm q-py-xs">
                <q-icon
                  v-if="enableDrag"
                  name="mdi-drag-horizontal-variant"
                  size="xs"
                  class="video-drag q-pt-xs"
                />

                <div
                  v-if="showPlaylistCheckboxes"
                  class="playlist-check"
                  :class="{ 'playlist-check--after-drag': enableDrag }"
                  @click.stop
                  @pointerdown.stop
                >
                  <q-checkbox
                    dense
                    :data-video-check="element.id"
                    :checked-icon="'mdi-checkbox-marked-outline'"
                    :unchecked-icon="'mdi-checkbox-blank-outline'"
                    :model-value="isVideoChecked(element)"
                    :aria-label="isVideoChecked(element)
                      ? $t('workoutBuilder.playlist.unmarkDone')
                      : $t('workoutBuilder.playlist.markDone')"
                    @pointerdown="rememberClickPoint"
                    @update:model-value="toggleVideoChecked(element)"
                  />
                </div>

                <div
                  class="video-text"
                  :class="{ 'q-ml-sm': enableDrag || showPlaylistCheckboxes }"
                >


                  <!-- META: Kategorie • Dauer + Skill-/Offline-Icons -->
                  <div
                    class="video-meta-overline"
                    :class="{ 'video-meta-overline--active': element.id === activePlaylistItemId }"
                  >
                    <ImpactDot
                      :impact="resolvedImpact(element)"
                      :readonly="!enableDrag"
                      @cycle="cycleVideoImpact(element)"
                    />

                    <span class="video-meta-overline__category">{{ element.category }}</span>
                    <span v-if="element.duration">• {{
                        formatVideoDuration(element.duration)
                      }}</span>

                    <q-space/>

                    <!-- Skill-Verknüpfung: verbunden / verloren -->
                    <q-icon
                      v-if="skillLinkOf(element).isSkill"
                      :name="skillLinkOf(element).linked
                        ? 'mdi-link-variant'
                        : 'mdi-link-variant-off'"
                      :class="skillLinkOf(element).linked
                        ? 'text-primary'
                        : 'text-warning'"
                      size="12px"
                    >
                      <q-tooltip>
                        {{
                          skillLinkOf(element).linked
                            ? (isFollowVideo(element)
                              ? $t('workoutBuilder.skillLink.linkedOnly', {
                                title: skillLinkOf(element).node?.data?.title
                                  || element.skillTitle
                              })
                              : $t('workoutBuilder.skillLink.linked', {
                                title: skillLinkOf(element).node?.data?.title
                                  || element.skillTitle
                              }))
                            : $t('workoutBuilder.skillLink.broken')
                        }}
                      </q-tooltip>
                    </q-icon>
                  </div>

                  <ExpandableVideoText
                    :title="element.name"
                    :description="showPlaylistDescription ? element.description : ''"
                    :expanded="isEntryExpanded('playlist', element.id)"
                    title-class="video-title"
                    @toggle="toggleEntryExpanded('playlist', element.id)"
                  />

                  <VideoTagChips
                    v-if="showPlaylistTags"
                    :tags="element.tags"
                    style="margin-top: 6px"
                  />
                </div>
              </div>

              <!-- TOOLBAR -->
              <div
                v-if="hasPlaylistToolbar(element)"
                class="playlist-toolbar q-pl-sm"
              >
                <!-- Scrollbarer Inhalt; die Actions rechts bleiben fix. -->
                <div class="playlist-toolbar__scroll">
                  <!-- FOLLOW: Video-Durchläufe (nur bei >1 Durchläufen
                       oder im Edit-Mode zum Einstellen) -->
                  <div
                    v-if="isFollowVideo(element) && (enableDrag || (element.repetitions ?? 1) > 1)"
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
                    >
                      <CounterPopup
                        v-if="enableDrag"
                        :value="element.repetitions ?? 1"
                        :steps="[2, 5]"
                        :min="1"
                        @update:value="value => storeWorkoutBuilder.updateVideo(element.id,
                          { repetitions: normalizeRepetitions(value) })"
                      />
                    </q-input>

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

                  <!-- REPS: Sätze × Reps (nur Edit-Mode; im View Mode
                       stehen die Werte grau neben den Satz-Chips) -->
                  <div
                    v-else-if="isRepsVideo(element) && enableDrag"
                    class="set-reps-control"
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
                      :class="{ 'reps-input-selected': element.id === activePlaylistItemId && enableDrag }"
                      :style="{ width: repetitionWidth(element.sets ?? SETS_DEFAULT) }"
                      :aria-label="$t('workoutBuilder.sets')"
                      @click.stop
                      @update:model-value="value => storeWorkoutBuilder.updateVideo(element.id,
                          { sets: normalizeSetCount(value) })"
                    >
                      <CounterPopup
                        :value="setCount(element)"
                        :steps="[2, 5]"
                        :min="1"
                        @update:value="value => storeWorkoutBuilder.updateVideo(element.id,
                          { sets: normalizeSetCount(value) })"
                      />
                    </q-input>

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
                      :class="{ 'reps-input-selected': element.id === activePlaylistItemId && enableDrag }"
                      :style="{ width: repetitionWidth(element.reps ?? REPS_DEFAULT) }"
                      :aria-label="$t('workoutBuilder.repsPerSet')"
                      @click.stop
                      @update:model-value="value => storeWorkoutBuilder.updateVideo(element.id,
                          { reps: normalizeRepsPerSet(value) })"
                    >
                      <CounterPopup
                        :value="repsPerSet(element)"
                        :steps="[2, 5]"
                        :min="1"
                        @update:value="value => storeWorkoutBuilder.updateVideo(element.id,
                          { reps: normalizeRepsPerSet(value) })"
                      />
                    </q-input>
                  </div>

                  <!-- WISSEN: nur als gesehen markieren -->
                  <div
                    v-else-if="isKnowledgeVideo(element)"
                    class="tutorial-reps-control"
                    @click.stop
                    @pointerdown.stop
                  >
                    <span class="tutorial-reps-label">
                      {{ $t('SkillTree.trainingType.knowledge.name') }}
                    </span>
                  </div>

                  <!-- TUTORIAL: "Reps: x" ist selbst der Button für den Zähler -->
                  <div
                    v-else-if="isTutorialVideo(element)"
                    class="tutorial-reps-control"
                    @click.stop
                    @pointerdown.stop
                  >
                    <q-btn
                      flat
                      dense
                      no-caps
                      color="primary"
                      class="toolbar-btn tutorial-reps-btn"
                      @pointerdown.stop
                      @click.stop
                    >
                      {{ $t('workoutBuilder.reps') }}:
                      {{ storeWorkoutBuilder.getProgress(element.id).reps }}

                      <CounterPopup
                        :value="localRepsOf(element)"
                        :steps="[2, 5]"
                        :min="0"
                        @update:value="value => setTutorialReps(element, value)"
                      />
                    </q-btn>
                  </div>

                  <!-- Trenner: Sätze × Reps ↔ s/Rep (nur Sets, Edit-Mode) -->
                  <q-separator
                    v-if="enableDrag && isRepsVideo(element)"
                    vertical
                    class="item-editor-divider"
                  />

                  <!-- REP-LÄNGE (nur Sets/Reps, nur Edit-Mode) -->
                  <div
                    v-if="enableDrag && (isRepsVideo(element) || isTutorialVideo(element))"
                    class="rep-duration-control"
                    @click.stop
                    @pointerdown.stop
                  >
                    <q-icon
                      name="mdi-timer-outline"
                      size="12px"
                    />

                    <q-input
                      :model-value="repDurationOf(element)"
                      type="text"
                      inputmode="numeric"
                      maxlength="2"
                      dense
                      class="rep-duration-input"
                      :aria-label="$t('workoutBuilder.repDuration')"
                      @click.stop
                      @update:model-value="value => updateRepDuration(element, value)"
                    >
                      <CounterPopup
                        :value="repDurationOf(element)"
                        :steps="[2, 5]"
                        :min="1"
                        @update:value="value => updateRepDuration(element, value)"
                      />
                    </q-input>

                    <span class="rep-duration-unit">
                      {{ $t('workoutBuilder.repDurationShort') }}
                    </span>

                    <q-tooltip :delay="400">
                      {{ $t('workoutBuilder.repDuration') }}
                    </q-tooltip>
                  </div>

                  <!-- Trenner: s/Rep ↔ Gewicht (nur Sets, Edit-Mode) -->
                  <q-separator
                    v-if="enableDrag && isRepsVideo(element)"
                    vertical
                    class="item-editor-divider"
                  />

                  <!-- SATZ-CHIPS (nur reps, nur View-Mode) -->
                  <div
                    v-if="isRepsVideo(element)"
                    class="video-sets"
                    @click.stop
                    @pointerdown.stop
                  >
                    <template v-if="!enableDrag">
                      <span class="video-sets__label">
                        {{ $t('workoutBuilder.sets') }}:
                      </span>

                      <div class="video-set-chips">
                        <q-btn
                          round
                          dense
                          unelevated
                          size="sm"
                          icon="remove"
                          class="video-set-chip video-set-chip--count"
                          :disable="setCount(element) <= 1"
                          :aria-label="$t('workoutBuilder.playlist.removeSet')"
                          @click.stop="removeVideoSet(element)"
                        />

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
                          @pointerdown="rememberClickPoint"
                          @click.stop="toggleVideoSet(element, index - 1)"
                        >
                          {{ index }}
                        </q-btn>

                        <q-btn
                          round
                          dense
                          unelevated
                          size="sm"
                          icon="add"
                          class="video-set-chip video-set-chip--count"
                          :aria-label="$t('workoutBuilder.playlist.addSet')"
                          @click.stop="addVideoSet(element)"
                        />
                      </div>

                      <!-- × 12 Reps × 10 kg -->
                      <span class="video-sets__reps">
                        {{
                          $t('workoutBuilder.setsRepsShort', {
                            reps: repsPerSet(element)
                          })
                        }}

                        <template v-if="weightOf(element) > 0">
                          {{
                            $t('workoutBuilder.setsWeightShort', {
                              weight: weightOf(element)
                            })
                          }}
                        </template>
                      </span>
                    </template>

                    <!-- Edit Mode: Gewicht -->
                    <div
                      v-if="enableDrag"
                      class="weight-control"
                      @click.stop
                      @pointerdown.stop
                    >
                      <q-icon
                        name="mdi-weight-kilogram"
                        size="12px"
                      />

                      <q-input
                        :model-value="weightOf(element)"
                        type="text"
                        inputmode="decimal"
                        maxlength="5"
                        dense
                        class="weight-input"
                        :aria-label="$t('workoutBuilder.weight')"
                        @click.stop
                        @update:model-value="value => updateWeight(element, value)"
                      >
                        <CounterPopup
                          :value="weightOf(element)"
                          :steps="[2, 5]"
                          :min="0"
                          @update:value="value => updateWeight(element, value)"
                        />
                      </q-input>

                      <span class="weight-unit">
                        {{ $t('workoutBuilder.weightShort') }}
                      </span>

                      <q-tooltip :delay="400">
                        {{ $t('workoutBuilder.weight') }}
                      </q-tooltip>
                    </div>
                  </div>
                </div>

                <div class="playlist-toolbar__actions">
                  <q-btn
                    v-if="enableDrag"
                    flat
                    dense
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
                </div>
              </div>

              <!-- Options: volle Kartenhöhe am rechten Rand -->
              <div class="video-item-actions">
                <PlaylistEntryOptions
                  full-height
                  :offline="storeVideoLibrary.isLocalVideoAvailable(element)"
                  :show-check="!showPlaylistCheckboxes"
                  :checked="isVideoChecked(element)"
                  :done="isPlaylistEntryDone(element)"
                  @toggle-check="event => toggleVideoChecked(element, event)"
                  @delete="deleteEntry(element)"
                />
              </div>

              <q-tooltip :delay="500">
                {{ element.originalTitle || element.name }}
              </q-tooltip>
            </q-card>
          </VueDraggable>
        </div>

        <!-- WRAPPER - VIDEO LIBRARY -->
        <div v-show="!libraryCollapsed" class="col">
          <!-- TOOLBAR - VIDEO LIBRARY -->
          <div class="video-list-head row items-center no-wrap">
            <span class="video-list-head__label">{{ $t('workoutBuilder.libraryTitle') }}</span>

            <q-space/>

            <q-btn
              flat
              class="video-list-head__btn toolbar-btn"
              icon="settings"
              :aria-label="$t('workoutBuilder.playlist.librarySettings')"
              @click="showVideoLibraryDialog = true"
            />

            <!-- Button: Library einklappen -->
            <q-btn
              flat
              unelevated
              size="16px"
              class="video-list-head__btn library-collapse-btn toolbar-btn"
              icon="mdi-chevron-right"
              :aria-label="$t('workoutBuilder.playlist.collapseLibrary')"
              @click="libraryCollapsed = true"
            >
              <q-tooltip :delay="300">
                {{ $t('workoutBuilder.playlist.collapseLibrary') }}
              </q-tooltip>
            </q-btn>
          </div>

          <!-- LIST - VIDEO LIBRARY -->
          <VueDraggable
            v-model="videoLibrary"
            ref="libraryListRef"
            :group="{ name: 'draggable', pull: 'clone', put: false }"
            :clone="cloneVideo"
            class="video-list scroll-y q-mt-xs"
            :class="{ 'video-list--scrollable': libraryListScrollable }"
            style="min-height: 30vh; max-height: 40vh"
            :disabled="!enableDrag"
          >
            <q-card
              v-for="element in videoLibrary"
              :key="element.id"
              flat
              bordered
              class="video-item-card"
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
                    <ImpactDot
                      :impact="resolvedImpact(element)"
                      :readonly="!enableDrag"
                      @cycle="cycleVideoImpact(element)"
                    />

                    <span class="video-meta-overline__category">{{ element.category }}</span>
                    <span v-if="element.duration">• {{
                        formatVideoDuration(element.duration)
                      }}</span>

                    <q-space/>
                  </div>
                  <ExpandableVideoText
                    :title="element.name"
                    :description="showPlaylistDescription ? element.description : ''"
                    :expanded="isEntryExpanded('library', element.id)"
                    title-class="video-title"
                    @toggle="toggleEntryExpanded('library', element.id)"
                  />

                  <VideoTagChips
                    v-if="showPlaylistTags"
                    :tags="element.tags"
                    style="margin-top: 6px"
                  />
                </div>
              </div>

              <!-- Options: volle Kartenhöhe am rechten Rand -->
              <div class="video-item-actions">
                <PlaylistEntryOptions
                  full-height
                  :offline="storeVideoLibrary.isLocalVideoAvailable(element)"
                  show-track
                  :show-delete="false"
                  @track="event => trackVideo(
                    element,
                    element.repetitions ?? 1,
                    event
                  )"
                />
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
      <!-- Gemeinsamer Auto-Mini-Slot (gleiche Logik wie Video Library) -->
      <div
        class="video-auto-mini-slot"
        data-video-auto-mini-slot
      >
        <VideoPlayer
          ref="videoPlayer"
          :video="activeVideo"
          :playback-rate="playbackRate"
          :autoplay="false"
          auto-mini
          :trackable="activeVideoSource === 'workout' && Boolean(activePlaylistItemId)"
          :tracked="activeVideoChecked"
          :track-as-menu="trackAsMenu"
          :track-info="liveTrackInfo"
          @ended="handleVideoEnded"
          @previous="playPreviousVideo"
          @next="playNextVideo"
          @progress="handlePlayerProgress"
          @toggle-track="toggleActiveVideoChecked"
          @change-playback-rate="handlePlayerPlaybackRate"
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
  
          <!-- Tracking-Menü im Player (Sets/Reps): Sätze/Reps erfassen,
               am Ende wie gewohnt per Checkbox committen. -->
          <template #track-menu>
            <q-menu
              v-if="liveTrackMenuHasOptions"
              anchor="top middle"
              self="bottom middle"
              dark
              transition-show="scale"
              transition-hide="scale"
              class="player-track-menu"
              @show="videoPlayer?.holdControls(true)"
              @hide="videoPlayer?.holdControls(false)"
            >
              <q-list dense style="min-width: 220px">
                <q-item
                  v-if="isKnowledgeVideo(activeLiveTrackMenuVideo)"
                  clickable
                  v-close-popup
                  @click="startLiveTrack(activeLiveTrackMenuVideo)"
                >
                  <q-item-section avatar>
                    <q-icon name="mdi-play-circle-outline"/>
                  </q-item-section>
                  <q-item-section>
                    {{ uiText('Wissen tracken', 'Track knowledge') }}
                  </q-item-section>
                </q-item>
  
                <q-item
                  clickable
                  v-close-popup
                  @click="bookActiveLiveVideo(activeLiveTrackMenuVideo, $event)"
                >
                  <q-item-section avatar>
                    <q-icon
                      :name="isVideoChecked(activeLiveTrackMenuVideo)
                        ? 'mdi-checkbox-marked-outline'
                        : 'mdi-checkbox-blank-outline'"
                    />
                  </q-item-section>
                  <q-item-section>
                    {{ isVideoChecked(activeLiveTrackMenuVideo)
                      ? uiText('Erledigt entfernen', 'Remove done')
                      : uiText('Erledigt buchen', 'Book as done') }}
                  </q-item-section>
                </q-item>
              </q-list>
            </q-menu>
  
            <q-menu
              v-if="activeTrackMenuVideo"
              anchor="top middle"
              self="bottom middle"
              dark
              transition-show="scale"
              transition-hide="scale"
              class="player-track-menu"
              @show="videoPlayer?.holdControls(true)"
              @hide="videoPlayer?.holdControls(false)"
            >
              <div class="player-track-menu__body">
                <div class="player-track-menu__title ellipsis">
                  {{ activeTrackMenuVideo.name }}
                </div>
  
                <!-- Skill-Verknüpfung (Mastery) -->
                <div
                  v-if="skillLinkOf(activeTrackMenuVideo).isSkill"
                  class="player-track-menu__link"
                  :class="{ 'player-track-menu__link--broken': !skillLinkOf(activeTrackMenuVideo).linked }"
                >
                  <q-icon
                    :name="skillLinkOf(activeTrackMenuVideo).linked
                      ? 'mdi-link-variant'
                      : 'mdi-link-variant-off'"
                    size="12px"
                  />
  
                  <span>
                    {{
                      skillLinkOf(activeTrackMenuVideo).linked
                        ? $t('workoutBuilder.skillLink.linked', {
                          title: skillLinkOf(activeTrackMenuVideo).node?.data?.title
                            || activeTrackMenuVideo.skillTitle
                        })
                        : $t('workoutBuilder.skillLink.broken')
                    }}
                  </span>
                </div>
  
                <!-- Sets: Satz-Chips tracken, Sätze/Reps direkt editierbar -->
                <template v-if="activeTrackMenuIsSets">
                  <div class="player-track-menu__meta player-track-menu__plan">
                    {{ $t('workoutBuilder.sets') }}:
  
                    <q-input
                      :model-value="setCount(activeTrackMenuVideo)"
                      type="text"
                      inputmode="numeric"
                      dense
                      borderless
                      readonly
                      class="player-track-menu__number"
                      :aria-label="$t('workoutBuilder.sets')"
                    >
                      <CounterPopup
                        :value="setCount(activeTrackMenuVideo)"
                        :steps="[2, 5]"
                        :min="1"
                        @update:value="setMenuSets"
                      />
                    </q-input>
  
                    ×
  
                    <q-input
                      :model-value="repsPerSet(activeTrackMenuVideo)"
                      type="text"
                      inputmode="numeric"
                      dense
                      borderless
                      readonly
                      class="player-track-menu__number"
                      :aria-label="$t('workoutBuilder.repsPerSet')"
                    >
                      <CounterPopup
                        :value="repsPerSet(activeTrackMenuVideo)"
                        :steps="[2, 5]"
                        :min="1"
                        @update:value="setMenuReps"
                      />
                    </q-input>
  
                    · {{ repDurationOf(activeTrackMenuVideo) }}
                    {{ $t('workoutBuilder.repDurationShort') }}
                  </div>
  
                  <div class="player-track-menu__sets">
                    <div class="player-track-menu__sets-inner">
                      <q-btn
                        round
                        dense
                        unelevated
                        icon="remove"
                        class="video-set-chip video-set-chip--count"
                        :disable="setCount(activeTrackMenuVideo) <= 1"
                        :aria-label="$t('workoutBuilder.playlist.removeSet')"
                        @click.stop="removeVideoSet(activeTrackMenuVideo)"
                      />
  
                      <q-btn
                        v-for="index in setCount(activeTrackMenuVideo)"
                        :key="index"
                        round
                        dense
                        unelevated
                        class="video-set-chip"
                        :class="{ 'video-set-chip--done': isSetDone(activeTrackMenuVideo, index - 1) }"
                        :aria-label="$t('workoutBuilder.setToggle', { index })"
                        @pointerdown="rememberClickPoint"
                        @click="toggleVideoSet(activeTrackMenuVideo, index - 1)"
                      >
                        {{ index }}
                      </q-btn>
  
                      <q-btn
                        round
                        dense
                        unelevated
                        icon="add"
                        class="video-set-chip video-set-chip--count"
                        :aria-label="$t('workoutBuilder.playlist.addSet')"
                        @click.stop="addVideoSet(activeTrackMenuVideo)"
                      />
                    </div>
                  </div>
                </template>
  
                <!-- Reps: nur Reps tracken (+/− in 1er- und 5er-Schritten) -->
                <template v-else>
                  <div class="player-track-menu__meta">
                    {{ repDurationOf(activeTrackMenuVideo) }}
                    {{ $t('workoutBuilder.repDurationShort') }}
                  </div>
  
                  <div class="player-track-menu__reps">
                    <div class="reps-stepper">
                      <q-btn
                        round
                        dense
                        flat
                        label="−5"
                        class="toolbar-btn reps-stepper__step"
                        :aria-label="$t('workoutBuilder.trackMenu.removeFiveReps')"
                        :disable="localRepsOf(activeTrackMenuVideo) <= 0"
                        @click="adjustVideoReps(activeTrackMenuVideo, -5)"
                      />
  
                      <q-btn
                        round
                        dense
                        flat
                        icon="remove"
                        class="toolbar-btn"
                        :aria-label="$t('workoutBuilder.trackMenu.removeOneRep')"
                        :disable="localRepsOf(activeTrackMenuVideo) <= 0"
                        @click="adjustVideoReps(activeTrackMenuVideo, -1)"
                      />
  
                      <span class="reps-stepper__value">
                        {{ localRepsOf(activeTrackMenuVideo) }}
                      </span>
  
                      <q-btn
                        round
                        dense
                        flat
                        icon="add"
                        class="toolbar-btn"
                        :aria-label="$t('workoutBuilder.trackMenu.addOneRep')"
                        @click="adjustVideoReps(activeTrackMenuVideo, 1)"
                      />
  
                      <q-btn
                        round
                        dense
                        flat
                        label="+5"
                        class="toolbar-btn reps-stepper__step"
                        :aria-label="$t('workoutBuilder.trackMenu.addFiveReps')"
                        @click="adjustVideoReps(activeTrackMenuVideo, 5)"
                      />
                    </div>
  
                    <span class="text-caption text-grey-5">
                      {{ $t('workoutBuilder.reps') }}
                    </span>
                  </div>
                </template>
  
                <div class="player-track-menu__tip">
                  {{ $t('SkillTree.trainingType.' + trainingTypeOf(activeTrackMenuVideo) + '.tip') }}
                </div>
  
                <q-separator dark class="q-my-sm"/>
  
                <q-btn
                  class="toolbar-btn full-width"
                  no-caps
                  color="primary"
                  :flat="activeVideoChecked"
                  :icon="activeVideoChecked
                    ? 'mdi-checkbox-marked-outline'
                    : 'mdi-checkbox-blank-outline'"
                  :label="activeVideoChecked
                    ? $t('workoutBuilder.playlist.unmarkDone')
                    : $t('workoutBuilder.playlist.markDone')"
                  v-close-popup
                  @click="toggleVideoChecked(activeTrackMenuVideo, $event)"
                >
                  <q-tooltip>
                    {{
                      activeVideoChecked
                        ? $t('workoutBuilder.playlist.unmarkDone')
                        : $t('workoutBuilder.playlist.markDone')
                    }}
                  </q-tooltip>
                </q-btn>
              </div>
            </q-menu>
          </template>
        </VideoPlayer>
      </div>
    </wrapper-card>

    <!-- ------- -->
    <!-- DIALOGS -->
    <!-- ------- -->

    <!-- UNSAVED CHANGES DIALOG -->
    <q-dialog v-model="showUnsavedChangesDialog">
      <q-card style="width: 450px; max-width: 90vw;">
        <q-card-section>
          <div class="text-h6">
            {{ $t('workoutBuilder.dialogs.unsavedTitle') }}
          </div>
        </q-card-section>

        <q-card-section>
          {{ $t('workoutBuilder.dialogs.unsavedMessage') }}
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            flat
            :label="$t('workoutBuilder.dialogs.cancel')"
            @click="cancelSelectWorkout"
          />

          <q-btn
            flat
            :label="$t('workoutBuilder.dialogs.discard')"
            @click="discardAndSelectWorkout"
          />

          <q-btn
            color="primary"
            :label="$t('workoutBuilder.dialogs.saveChanges')"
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
            {{ $t('workoutBuilder.dialogs.saveTitle') }}
          </div>
        </q-card-section>

        <q-card-section>
          {{ $t('workoutBuilder.dialogs.saveMessage') }}
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            flat
            :label="$t('workoutBuilder.dialogs.cancel')"
            @click="cancelSaveWorkout"
          />

          <q-btn
            flat
            :label="$t('workoutBuilder.dialogs.saveAsNew')"
            @click="saveWorkoutAsNew"
          />

          <q-btn
            color="primary"
            :label="$t('workoutBuilder.dialogs.save')"
            @click="overwriteWorkout"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- DELETE WORKOUT DIALOG -->
    <q-dialog v-model="showDeleteWorkoutDialog">
      <q-card style="width: 450px; max-width: 90vw;">
        <q-card-section>
          <div class="text-h6">
            {{ $t('workoutBuilder.dialogs.deleteTitle') }}
          </div>
        </q-card-section>

        <q-card-section>
          {{ $t('workoutBuilder.dialogs.deleteMessage') }}
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            flat
            :label="$t('workoutBuilder.dialogs.cancel')"
            @click="cancelDeleteWorkout"
          />

          <q-btn
            color="negative"
            :label="$t('workoutBuilder.dialogs.deleteConfirm')"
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
            {{ $t('workoutBuilder.dialogs.newTitle') }}
          </div>
        </q-card-section>

        <q-card-section>
          {{ $t('workoutBuilder.dialogs.newMessage') }}
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            flat
            :label="$t('workoutBuilder.dialogs.cancel')"
            @click="showNewWorkoutDialog = false"
          />

          <q-btn
            color="primary"
            :label="$t('workoutBuilder.dialogs.discardAndNew')"
            @click="confirmNewWorkout"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- NEW SESSION DIALOG -->
    <q-dialog v-model="showNewSessionDialog">
      <q-card style="width: 420px; max-width: 92vw;">
        <q-card-section>
          <div class="text-h6">
            {{ $t('workoutBuilder.dialogs.sessionTitle') }}
          </div>
        </q-card-section>

        <q-card-section>
          {{ $t('workoutBuilder.dialogs.sessionMessage') }}
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            flat
            :label="$t('workoutBuilder.dialogs.cancel')"
            @click="showNewSessionDialog = false"
          />

          <q-btn
            color="primary"
            :label="$t('workoutBuilder.dialogs.startSession')"
            @click="startNewSession"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- VIDEO LIBRARY DIALOG -->
    <VideoLibraryDialog v-model="showVideoLibraryDialog"/>

    <!-- Gemeinsames Fortschritts-Menü (nur Dialog, Trigger ist die Library-Zeile) -->
    <SkillProgressDialog
      ref="skillProgressDialog"
      hide-trigger
    />
  </q-page>
</template>

<script setup>
// region IMPORTS
import {computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch} from 'vue'
import {useRouter} from 'vue-router'
import {Notify, useQuasar} from "quasar";
import {i18n} from '@/boot/i18n'
import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import BtnWrapper from '@/components/button/BtnWrapper.vue'
import QMenuWrapper from '@/components/general/QMenuWrapper.vue'
import {VueDraggable} from 'vue-draggable-plus'

import {useStoreConfig} from '@/stores/storeConfig'
import {useStoreVideoLibrary} from '@/stores/workout/storeVideoLibrary'
import {useStoreWorkoutBuilder} from '@/stores/workout/storeWorkoutBuilder'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {useSkillTrackingFeedback} from '@/composables/useSkillTrackingFeedback'
import {
  isSameVideo,
  useVideoMiniPlayer
} from '@/composables/useVideoMiniPlayer'
import {
  applyKnowledgeRewards,
  applyRepRewards,
  applyWorkoutRewards,
  estimateRepRewards
} from '@/services/skilltree/skillTrackingRewards'
import {
  activateLiveFireStage,
  activateLiveRepFireStage,
  applyHealWorkoutStack,
  applyWorkoutRewardMultiplier,
  getWorkoutMultiplier,
  reconcileWorkoutEdit,
  registerWorkoutCommit,
  registerWorkoutUncheck,
  resolveWorkoutCommitMovementSeconds
} from '@/services/buffs/workoutBuffBridge'
import {
  closeWorkoutSummaryFor,
  showWorkoutSummary
} from '@/services/workout/workoutSummaryState'
import {getGlobalLanguage} from '@/utils/browserUtils'
import {
  normalizeRepDuration,
  normalizeTrackingPeriod,
  useStoreWorkoutStatistics
} from '@/stores/workout/storeWorkoutStatistics'
import {useStoreWorkouts} from "@/stores/workout/storeWorkouts";

import {formatVideoDuration} from "@/utils/timeUtils";
import {extractYouTubeId} from "@/utils/youtube";
import {getVideoKey} from "@/utils/videoIdentity";

import VideoLibraryDialog from '@/components/video-library/VideoLibraryDialog.vue'
import WorkoutTemplates from '@/components/workout/WorkoutTemplates.vue'
import ImpactDot from '@/components/workout/ImpactDot.vue'
import PlaylistEntryOptions from '@/components/workout/PlaylistEntryOptions.vue'
import SkillProgressDialog from '@/components/skilltree/SkillProgressDialog.vue'
import {videoMinutes} from '@/utils/skilltree/trackingRewards'
import {videoCategories} from '@/data/workout/videoCategories'
import CounterPopup from '@/components/RLG/modules/assets/CounterPopup.vue'
import VideoTagChips from '@/components/video-library/VideoTagChips.vue'
import ExpandableVideoText from '@/components/video-library/ExpandableVideoText.vue'
import VideoPlayer from "@/components/VideoPlayer.vue";
import WorkoutBuilderPageInfo from "@/components/page-info/WorkoutBuilderPageInfo.vue";
import LibraryFilterSection from '@/components/library/LibraryFilterSection.vue'
import LibraryFilterToolbar from '@/components/library/LibraryFilterToolbar.vue'
import VideoLibraryFilterControls from '@/components/video-library/VideoLibraryFilterControls.vue'
import {
  resetVideoLibraryFilterState,
  videoFilterSortOptions
} from '@/utils/videoLibraryFilters'
import ButtonInfoTooltip from '@/components/button/ButtonInfoTooltip.vue'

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
const storeSkilltree = useSkillTreeStore()
const skillTreeSettingsStore = useSkillTreeSettingsStore()

// Rückkehr aus dem globalen Mini-Player (gleiche Mini-Logik wie Library):
// Video + Position/Play-Zustand beim Mount wiederherstellen.
const {consumePendingReturn} = useVideoMiniPlayer()
const restoredMiniReturn = consumePendingReturn()

// XP-/Mastery-Feedback (gleiche Animation wie im Skilltree).
const {announce: announceSkillRewards} = useSkillTrackingFeedback()

const $q = useQuasar()
const router = useRouter()

function openWorkoutStatistics() {
  router.push({path: '/statistics', query: {tab: 'workout'}})
}

// Übersetzungen in Script-Funktionen (Toasts, Dialoge, Captions).
const t = i18n.global.t

function isGermanUi() {
  return getGlobalLanguage() === 'de'
}

function uiText(german, english) {
  return isGermanUi() ? german : english
}

// Builder-Notifications immer von oben (Quasar-Default ist unten).
function notify(options) {
  Notify.create({
    position: 'top',
    ...options
  })
}

// objects
const videoPlayer = ref(null)
const skillProgressDialog = ref(null)

const trackCharacterPoints = computed(
  () => skillTreeSettingsStore.trackCharacterPoints !== false
)

// Scroll-Container der beiden Listen (für bedingtes rechtes Padding).
const playlistListRef = ref(null)
const libraryListRef = ref(null)
const playlistListScrollable = ref(false)
const libraryListScrollable = ref(false)
const listScrollbarObservers = []

function listHasVisibleScrollbar(element) {
  if (!element) {
    return false
  }

  return element.offsetWidth - element.clientWidth > 1
}

function updateListScrollbars() {
  playlistListScrollable.value = listHasVisibleScrollbar(
    playlistListRef.value?.$el
  )
  libraryListScrollable.value = listHasVisibleScrollbar(
    libraryListRef.value?.$el
  )
}

function observeListScrollbars() {
  if (typeof ResizeObserver === 'undefined') {
    updateListScrollbars()
    return
  }

  ;[playlistListRef, libraryListRef].forEach(ref => {
    const element = ref.value?.$el

    if (!element) {
      return
    }

    const observer = new ResizeObserver(updateListScrollbars)
    observer.observe(element)
    listScrollbarObservers.push(observer)
  })

  updateListScrollbars()
}

// Indikatoren
const enableDrag = ref(false)

const showVideoLibraryDialog = ref(false)
// Filter-Section der Builder-Liste. Persistiert als gerätespezifische
// UI-Präferenz in hgc-config; Default aufgeklappt.
const filtersExpanded = computed({
  get: () => storeConfig.settings.workoutFiltersExpanded !== false,
  set: value => {
    storeConfig.settings.workoutFiltersExpanded = Boolean(value)
  }
})

// Kompakte Filter-Zusammenfassung für die eingeklappte Leiste.
// Video-Typen bleiben bewusst draußen (zu lang, zu selten gebraucht);
// angezeigt werden nur veränderte Filter bzw. die Kategorie.
const filterSummaryCompact = computed(() => {
  const parts = []
  const range = storeVideoLibrary.durationRange ?? {min: 0, max: 180}

  if (
    storeVideoLibrary.selectedCategory &&
    storeVideoLibrary.selectedCategory !== 'ALL'
  ) {
    parts.push(storeVideoLibrary.selectedCategory)
  }

  if (range.min > 0 || range.max < 180) {
    parts.push(
      `${range.min}–${range.max >= 180 ? '180+' : range.max} min`
    )
  }

  if (storeVideoLibrary.localVideosOnly) {
    parts.push('Local')
  }

  return parts.length > 0 ? parts.join(' · ') : t('videoLibraryFilter.all')
})

// Library-Spalte einklappen. Persistiert als gerätespezifische UI-Präferenz
// in hgc-config; null = Default (Desktop aus, Android ein).
const libraryCollapsed = computed({
  get: () => typeof storeConfig.settings.workoutLibraryCollapsed === 'boolean'
    ? storeConfig.settings.workoutLibraryCollapsed
    : $q.screen.lt.sm,
  set: value => {
    storeConfig.settings.workoutLibraryCollapsed = Boolean(value)
  }
})

// Aufgeklappte Titel-/Beschreibungsblöcke (lokal, nicht persistiert).
const expandedEntryKeys = ref(new Set())

function entryKey(scope, id) {
  return `${scope}:${id}`
}

function isEntryExpanded(scope, id) {
  return expandedEntryKeys.value.has(entryKey(scope, id))
}

function toggleEntryExpanded(scope, id) {
  const key = entryKey(scope, id)
  const next = new Set(expandedEntryKeys.value)

  if (next.has(key)) {
    next.delete(key)
  } else {
    next.add(key)
  }

  expandedEntryKeys.value = next
}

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
const librarySearchOpen = ref(false)

// Zuletzt geklickter Punkt (für XP-Animation am Auslöser).
const lastClickPoint = ref(null)

function clickPointFrom(event) {
  if (!event) {
    return null
  }

  if (
    Number.isFinite(event.clientX) &&
    Number.isFinite(event.clientY)
  ) {
    return {
      x: Math.round(event.clientX),
      y: Math.round(event.clientY)
    }
  }

  return null
}

function rememberClickPoint(event) {
  lastClickPoint.value = clickPointFrom(event)
}

/** Bildschirmpunkt der Checkbox eines Playlist-Eintrags. */
function checkboxPoint(video) {
  if (!video?.id) {
    return null
  }

  const element =
    document.querySelector(`[data-video-check="${video.id}"]`) ??
    document.querySelector(`[data-video-row="${video.id}"]`)

  if (!element?.getBoundingClientRect) {
    return null
  }

  const rect = element.getBoundingClientRect()

  if (!rect.width && !rect.height) {
    return null
  }

  return {
    x: Math.round(rect.left + rect.width / 2),
    y: Math.round(rect.top + rect.height / 2)
  }
}

function resetFilters() {
  resetVideoLibraryFilterState(
    storeVideoLibrary,
    storeConfig.settings.videoLibraryDefaultCategory
  )
  librarySearch.value = ''
  librarySearchOpen.value = false
}

const videoPlaylist = computed({
  get: () => storeWorkoutBuilder.playlist,
  set: (value) => storeWorkoutBuilder.setPlaylist(value)
})

// Trainingsart pro Playlist-Eintrag (Badge-Mini-Select).
// Interne Werte bleiben stabil (persistiert in Templates/Statistik):
// follow = Video · reps = Sets (Sätze × Reps) · tutorial = Reps (nur Reps).
const TRAINING_TYPES = ['follow', 'reps', 'tutorial', 'knowledge']

const trainingTypeOptions = [
  {value: 'follow', icon: 'mdi-play-circle-outline', hint: true},
  {value: 'reps', icon: 'mdi-repeat', hint: true, tip: true, tipNote: true},
  {value: 'tutorial', icon: 'mdi-counter', tip: true, tipNote: true},
  {value: 'knowledge', icon: 'mdi-book-open-variant', hint: true, tip: true}
]

function trainingTypeOf(video) {
  return TRAINING_TYPES.includes(video?.trainingType)
    ? video.trainingType
    : 'follow'
}

function trainingTypeIcon(video) {
  return trainingTypeOptions.find(
    option => option.value === trainingTypeOf(video)
  )?.icon ?? 'mdi-play-circle-outline'
}

function setTrainingType(video, trainingType) {
  if (!video?.id || !TRAINING_TYPES.includes(trainingType)) {
    return
  }

  storeWorkoutBuilder.updateVideo(video.id, {trainingType})

  // Der Player hält beim Restore eine Kopie des aktiven Videos.
  if (activePlaylistItemId.value === video.id && activeVideo.value) {
    activeVideo.value = {...activeVideo.value, trainingType}
  }
}

const isRepsVideo = video => trainingTypeOf(video) === 'reps'
const isTutorialVideo = video => trainingTypeOf(video) === 'tutorial'
const isFollowVideo = video => trainingTypeOf(video) === 'follow'
const isKnowledgeVideo = video => trainingTypeOf(video) === 'knowledge'

// Toolbar-Zeile der Playlist nur rendern, wenn sie Inhalt hat: `follow`
// zeigt den Durchläufe-Stepper erst bei >1 Durchlauf oder im Edit-Mode,
// alle anderen Typen haben immer Inhalt.
function hasPlaylistToolbar(video) {
  if (!isFollowVideo(video)) {
    return true
  }

  return Boolean(enableDrag) || (video.repetitions ?? 1) > 1
}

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

const WEIGHT_MAX = 999

/** Gewicht in kg (0 = ohne Zusatzgewicht). */
function normalizeWeight(value) {
  const number = parseFloat(String(value).replace(',', '.'))

  if (!Number.isFinite(number) || number <= 0) {
    return 0
  }

  return Math.min(Math.round(number * 10) / 10, WEIGHT_MAX)
}

function weightOf(video) {
  return normalizeWeight(video?.weight)
}

function updateWeight(video, value) {
  storeWorkoutBuilder.updateVideo(video.id, {
    weight: normalizeWeight(value)
  })
}

/** Rep-Länge (Sekunden pro Rep) für Sets/Reps. */
const IMPACT_CYCLE = ['low', 'medium', 'high']

function normalizedImpact(video) {
  return IMPACT_CYCLE.includes(video?.impact) ? video.impact : 'medium'
}

/**
 * Impact eines Eintrags – bevorzugt den persistierten Library-Wert.
 *
 * @param {Object} video
 * @returns {'low'|'medium'|'high'}
 */
function resolvedImpact(video) {
  const library = storeVideoLibrary.videos.find(item => item.id === video?.id)

  return normalizedImpact(library ?? video)
}

/** Klick auf den Punkt: low → medium → high → low (persistiert pro Video). */
function cycleVideoImpact(video) {
  if (!video) {
    return
  }

  const next = IMPACT_CYCLE[
    (IMPACT_CYCLE.indexOf(resolvedImpact(video)) + 1) % IMPACT_CYCLE.length
  ]

  video.impact = next

  if (video.id) {
    storeVideoLibrary.updateVideo({id: video.id, impact: next})
  }
}

function repDurationOf(video) {
  return normalizeRepDuration(video?.repDuration)
}

/**
 * Skill-Referenz eines Playlist-Items ({treeId, nodeId}) oder null.
 * `source:'skill'` ohne Ref (Altdaten) gilt als verloren.
 */
function skillRefOf(video) {
  const ref = video?.skillRef

  if (!ref?.treeId || !ref?.nodeId) {
    return null
  }

  return {treeId: ref.treeId, nodeId: ref.nodeId}
}

/** Ist die Zeile ein Skill-Item (inkl. Altdaten ohne Ref)? */
function isSkillEntry(video) {
  return video?.source === 'skill' || Boolean(skillRefOf(video))
}

/**
 * Zustand der Skill-Verknüpfung: existiert Tree + Skill-Node noch?
 * Liefert den Live-Node (Titel/Mastery) für Tooltip und Mastery-Buchung.
 */
function skillLinkOf(video) {
  if (!isSkillEntry(video)) {
    return {isSkill: false, linked: false, node: null}
  }

  const ref = skillRefOf(video)
  const node = ref ? storeSkilltree.getSkillNode(ref) : null

  return {
    isSkill: true,
    linked: Boolean(node),
    node: node ?? null
  }
}

/**
 * Bucht Tracking-Rewards auf den verknüpften Skill:
 * - Sets/Reps: 1 Rep = 1 Mastery (Standard, im Profil einstellbar)
 * - Workout-Video: 4 Mastery pro angefangene Minute (Standard)
 * - Wissensvideo: 4 XP pro angefangene Minute (Standard)
 * Wissens-XP gibt es nur einmal pro Tag und Video.
 * Liefert die tatsächlich gebuchten Werte (0 bei verlorener Verbindung).
 */
function applySkillRewards(video, reps, secondsOverride = null) {
  const ref = skillRefOf(video)

  if (!ref) {
    return {mastery: 0, xp: 0}
  }

  if (isKnowledgeVideo(video)) {
    return {
      mastery: 0,
      xp: applyKnowledgeRewards(ref, secondsOverride ?? video.duration)
    }
  }

  const workoutMultiplier = getWorkoutMultiplier()

  if (isFollowVideo(video)) {
    return {
      mastery: applyWorkoutRewards(
        ref,
        secondsOverride ?? video.duration,
        resolvedImpact(video),
        null,
        workoutMultiplier
      ),
      xp: 0
    }
  }

  if (!isRepsVideo(video) && !isTutorialVideo(video)) {
    return {mastery: 0, xp: 0}
  }

  return applyRepRewards(
    ref,
    Math.max(0, Math.trunc(reps) || 0),
    null,
    workoutMultiplier
  )
}

/** Nimmt die von `untrackCheckedVideo()` gemeldeten Rewards zurück. */
function revertSkillRewards(result) {
  ;(result?.mastery ?? []).forEach(entry => {
    if (!entry?.skillRef || !entry.amount) {
      return
    }

    storeSkilltree.addSkillMastery(entry.skillRef, -entry.amount)
  })

  ;(result?.xp ?? []).forEach(entry => {
    if (!entry?.skillRef || !entry.amount) {
      return
    }

    storeSkilltree.addSkillXp(entry.skillRef, -entry.amount)
  })
}

/**
 * Rep-Länge ändern (nur Plan-Metadaten). Bei bereits abgehakter
 * Zeile wird der Statistik-Eintrag mit der neuen Dauer neu gebucht.
 */
function updateRepDuration(video, value) {
  if (!video) {
    return
  }

  storeWorkoutBuilder.updateVideo(video.id, {
    repDuration: normalizeRepDuration(value)
  })

  resyncCheckedVideo(video)
}

/**
 * Lokal angehakte Sätze der laufenden Session (Builder-Store, nicht
 * Statistik). Nach einem Check wird der Commit-Stand als Basis
 * übernommen, damit spätere Änderungen als Delta wirken.
 */
function checkedSetIndexes(video) {
  if (!video) {
    return new Set()
  }

  return new Set(storeWorkoutBuilder.getProgress(video.id).sets)
}

function isSetDone(video, index) {
  return checkedSetIndexes(video).has(index)
}

/**
 * Satz-Chip an/aus – nur Builder-lokal. Ist die Zeile bereits
 * abgehakt, wird der Statistik-Commit mit dem neuen Stand neu gebucht
 * (bzw. abgehakt, wenn kein Satz mehr übrig ist).
 */
function toggleVideoSet(video, index) {
  if (!video) {
    return
  }

  storeWorkoutBuilder.ensureSession()

  const wasChecked = isVideoChecked(video)

  storeWorkoutBuilder.toggleSetProgress(video.id, index)

  if (!wasChecked) {
    // Letzter Satz erledigt ⇒ Eintrag automatisch abhaken (Commit).
    if (allSetsChecked(video)) {
      toggleVideoChecked(video)
    } else {
      syncLiveRepProgress(video)
    }

    return
  }

  if (storeWorkoutBuilder.getProgress(video.id).sets.length === 0) {
    const result = storeWorkoutStatistics.untrackCheckedVideo(video, {
      period: activeTrackingPeriod.value,
      sessionId: storeWorkoutBuilder.sessionId
    })

    revertSkillRewards(result)
    registerWorkoutUncheck()
    closeWorkoutSummaryFor(getVideoKey(video))
    syncLiveRepProgress(video)
    return
  }

  // Gebuchten Eintrag aktualisieren; bei neuem Satz erscheint die
  // Delta-Vorschau (XP/Mastery-Animation), beim Abwählen wird nur die
  // Basis still nachgezogen.
  resyncCheckedVideo(video)
  syncLiveRepProgress(video)
}

/** Zeile erledigt? Für alle Formate zählt ausschließlich die Checkbox. */
function isPlaylistEntryDone(video) {
  return isVideoChecked(video)
}

/** Sind alle Sätze des Eintrags lokal erledigt? */
function allSetsChecked(video) {
  return Boolean(video) &&
    isRepsVideo(video) &&
    checkedSetIndexes(video).size >= setCount(video)
}

/**
 * Setzt die Satz-Anzahl und den lokalen Fortschritt nach dem Entfernen
 * eines Satzes neu. Indizes hinter dem entfernten Satz rutschen eins
 * nach links; erledigte Sätze bleiben erhalten.
 */
function applyRemovedSet(video, removeIndex, checkedIndexes, count) {
  const nextSets = checkedIndexes
  .filter(index => index !== removeIndex)
  .map(index => index > removeIndex ? index - 1 : index)

  storeWorkoutBuilder.updateVideo(video.id, {sets: Math.max(1, count - 1)})
  storeWorkoutBuilder.setSetProgress(video.id, nextSets)

  if (!isVideoChecked(video)) {
    return
  }

  if (nextSets.length === 0) {
    const result = storeWorkoutStatistics.untrackCheckedVideo(video, {
      period: activeTrackingPeriod.value,
      sessionId: storeWorkoutBuilder.sessionId
    })

    revertSkillRewards(result)
    registerWorkoutUncheck()
    closeWorkoutSummaryFor(getVideoKey(video))
    syncLiveRepProgress(video)
    return
  }

  resyncCheckedVideo(video)
  syncLiveRepProgress(video)
}

/** Ein Set am Ende hinzufügen (neue Sätze sind immer unerledigt). */
function addVideoSet(video) {
  if (!video) {
    return
  }

  const next = Math.min(SETS_MAX, setCount(video) + 1)

  if (next === setCount(video)) {
    return
  }

  storeWorkoutBuilder.updateVideo(video.id, {sets: next})

  if (isVideoChecked(video)) {
    resyncCheckedVideo(video)
  }
}

/**
 * Ein Set entfernen. Bevorzugt wird ein noch nicht erledigter Satz –
 * egal ob er vorne, mittig oder hinten steht. Sind alle Sätze erledigt,
 * fragt ein kurzer Dialog nach.
 */
function removeVideoSet(video) {
  if (!video) {
    return
  }

  const count = setCount(video)

  if (count <= 1) {
    return
  }

  const checked = [...checkedSetIndexes(video)]
  const unchecked = Array.from({length: count}, (_, index) => index)
  .filter(index => !checked.includes(index))

  if (unchecked.length > 0) {
    // Letzten unerledigten Satz nehmen, damit möglichst wenige Indizes
    // verschoben werden müssen.
    applyRemovedSet(video, unchecked[unchecked.length - 1], checked, count)
    return
  }

  $q.dialog({
    title: t('workoutBuilder.playlist.deleteSetTitle'),
    message: t('workoutBuilder.playlist.deleteSetMessage'),
    cancel: true,
    ok: {
      label: t('workoutBuilder.playlist.deleteSetConfirm'),
      color: 'negative',
      flat: true
    }
  }).onOk(() => {
    applyRemovedSet(video, count - 1, checked, count)
  })
}

const activePlaylistItemId = ref(null)
const activeVideo = ref(null)
const activeVideoSource = ref(null)

/**
 * Cacht die echte Videolänge aus dem Player. YouTube-Objekte enthalten
 * oft nur die ID; die Dauer wird so beim ersten Abspielen nachgetragen
 * und steht später für Follow-XP und die Statistik bereit.
 */
function handlePlayerProgress({duration, playedSeconds: played, playing} = {}) {
  const watched = Number(played)

  if (Number.isFinite(watched)) {
    lastPlayedSeconds.value = Math.max(0, watched)

    if (
      playing === true &&
      storeConfig.settings.autoTrackFollowAlong === true &&
      !liveTrack.value &&
      activeVideoSource.value === 'workout' &&
      activePlaylistItemId.value &&
      autoTrackSuppressedVideoId !== activePlaylistItemId.value
    ) {
      const activeItem = videoPlaylist.value.find(
        video => video.id === activePlaylistItemId.value
      )

      if (activeItem && isFollowVideo(activeItem)) {
        startLiveTrack(activeItem)
      }
    }

    updateLiveTrackProgress(Math.max(0, watched))
  }

  const seconds = Number(duration)

  if (!Number.isFinite(seconds) || seconds <= 0) {
    return
  }

  const rounded = Math.round(seconds)
  const video = activeVideo.value

  if (!video) {
    return
  }

  if (Math.abs((Number(video.duration) || 0) - rounded) < 1) {
    return
  }

  video.duration = rounded

  const item = videoPlaylist.value.find(
    entry => entry.id === activePlaylistItemId.value
  )

  if (item) {
    storeWorkoutBuilder.updateVideo(item.id, {duration: rounded})
  }

  if (video.youtubeId) {
    const libraryVideo = storeVideoLibrary.videos.find(
      entry => entry.youtubeId === video.youtubeId
    )

    if (
      libraryVideo &&
      Math.abs((Number(libraryVideo.duration) || 0) - rounded) >= 1
    ) {
      storeVideoLibrary.updateVideo({
        id: libraryVideo.id,
        duration: rounded
      })
    }
  }
}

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

/** Tag-Chips in Playlist-/Library-Einträgen (globale UI-Präferenz). */
const showPlaylistTags = computed(() =>
  storeConfig.settings.showPlaylistTags !== false
)

/** Description in Playlist-/Library-Einträgen (globale UI-Präferenz). */
const showPlaylistDescription = computed(() =>
  storeConfig.settings.showPlaylistDescription !== false
)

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

/**
 * Aktives Playlist-Video mit Reps-/Sets-Tracking. Nur dann wird der
 * Overlay-Check zu einem Menü (Follow behält den direkten Check).
 */
const activeTrackMenuVideo = computed(() => {
  const video = videoPlaylist.value.find(
    entry => entry.id === activePlaylistItemId.value
  )

  if (!video || isFollowVideo(video) || isKnowledgeVideo(video)) {
    return null
  }

  return video
})

// Phase B: Live-Track für Follow-/Wissen-Videos (echte Wiedergabezeit).
const liveTrack = ref(null)
const lastPlayedSeconds = ref(0)
const builderSettingsOpen = ref(false)
const liveRepTotals = reactive({})
let autoTrackSuppressedVideoId = null

function currentLocalReps(video) {
  if (!video?.id) {
    return 0
  }

  if (isRepsVideo(video)) {
    const progress = storeWorkoutBuilder.getProgress(video.id)
    const maxSets = setCount(video)
    const validSets = [...new Set(
      (progress.sets || []).filter(index => index >= 0 && index < maxSets)
    )]

    return validSets.length * repsPerSet(video)
  }

  if (isTutorialVideo(video)) {
    return Math.max(0, Number(storeWorkoutBuilder.getProgress(video.id).reps) || 0)
  }

  return 0
}

function syncLiveRepProgress(video, point = null) {
  if (!video?.id) {
    return
  }

  const previous = Number(liveRepTotals[video.id]) || 0
  const current = currentLocalReps(video)

  if (current === previous) {
    return
  }

  liveRepTotals[video.id] = current

  const added = current - previous

  if (added <= 0) {
    return
  }

  // Live-Punkte-Vorschau mit aktuellem Feuer-Multiplikator (vor neuer Stufe).
  const workoutMultiplier = getWorkoutMultiplier()
  const masteryPreview = estimateRepRewards(
    skillRefOf(video),
    added,
    null,
    workoutMultiplier
  )

  if (masteryPreview.mastery > 0) {
    announceSkillRewards({
      result: {rewards: masteryPreview},
      point: point ?? lastClickPoint.value
    })
  } else {
    announceSkillRewards({
      result: {
        rewards: {
          mastery: 0,
          xp: applyWorkoutRewardMultiplier(added, workoutMultiplier)
        }
      },
      point: point ?? lastClickPoint.value
    })
  }

  const totalReps = Object.values(liveRepTotals).reduce(
    (sum, value) => sum + (Number(value) || 0),
    0
  )

  activateLiveRepFireStage(totalReps)
}

watch(
  () => storeWorkoutBuilder.sessionId,
  () => {
    Object.keys(liveRepTotals).forEach(key => {
      delete liveRepTotals[key]
    })
  }
)

const activeLiveTrackMenuVideo = computed(() => {
  const video = videoPlaylist.value.find(
    entry => entry.id === activePlaylistItemId.value
  )

  if (!video || (!isFollowVideo(video) && !isKnowledgeVideo(video))) {
    return null
  }

  return video
})

const isLiveTrackingActive = computed(() => Boolean(
  liveTrack.value &&
  liveTrack.value.videoId === activePlaylistItemId.value
))

// Follow-/Wissen-Tracking ist automatisiert: Bei aktivem Track beendet und
// bucht der Checkbox-Klick direkt (echte Wiedergabezeit); ein Menü bleibt
// nur für den manuellen Wissen-Start (plus Erledigt-Toggle) bei unerledigtem
// Wissen-Video.
const liveTrackMenuHasOptions = computed(() => {
  const video = activeLiveTrackMenuVideo.value

  if (!video || isLiveTrackingActive.value) {
    return false
  }

  return isKnowledgeVideo(video) && !isVideoChecked(video)
})

const trackAsMenu = computed(() =>
  Boolean(activeTrackMenuVideo.value || liveTrackMenuHasOptions.value)
)

const liveTrackInfo = computed(() => {
  if (!isLiveTrackingActive.value) {
    return ''
  }

  const seconds = Math.max(0, Math.floor(liveTrack.value.playedSeconds))
  const minutes = Math.floor(seconds / 60)
  const rest = String(seconds % 60).padStart(2, '0')
  const mode = liveTrack.value.trainingType === 'knowledge'
    ? uiText('Wissen', 'Knowledge')
    : 'Follow'

  return `● ${minutes}:${rest} · ${mode}`
})

function startLiveTrack(video) {
  if (!video) {
    return
  }

  autoTrackSuppressedVideoId = null
  storeWorkoutBuilder.ensureSession()
  liveTrack.value = {
    videoId: video.id,
    trainingType: isKnowledgeVideo(video) ? 'knowledge' : 'follow',
    baseline: lastPlayedSeconds.value,
    playedSeconds: 0,
    fireStage: 0,
    healChecked: false,
    healRollback: null,
    // Nur ein beim Track-Start bereits erledigter Eintrag bucht am Ende
    // als zusätzlicher Durchlauf; ein Check mitten im Track nicht doppelt.
    checkedAtStart: isVideoChecked(video)
  }
}

/**
 * Uncheck setzt nur den laufenden Live-Track zurück (Timer, Feuerstufe,
 * Heal-Fortschritt) – der Live-Track selbst läuft weiter. So kann derselbe
 * Track nach einem Uncheck ab 0 erneut Feuer/Heal aufbauen, ohne dass die
 * Pille verschwindet oder ein Neustart nötig ist.
 */
function resetLiveTrackProgressForVideo(video) {
  const track = liveTrack.value

  if (!track || track.videoId !== video?.id) {
    return false
  }

  const healRollback = track.healRollback

  track.healRollback = null
  track.baseline = lastPlayedSeconds.value
  track.playedSeconds = 0
  track.fireStage = 0
  track.healChecked = false
  track.checkedAtStart = false

  if (healRollback) {
    healRollback()
  }

  return true
}

function discardLiveTrack() {
  if (liveTrack.value) {
    autoTrackSuppressedVideoId = liveTrack.value.videoId
  }

  liveTrack.value = null
}

/**
 * Setting „Auto-Time-Tracking“: Einziger Schalter für Follow-Tracking.
 * Ausschalten verwirft ein aktives Live-Tracking sofort (ohne Buchung).
 */
function setAutoTrackFollowAlong(enabled) {
  const next = Boolean(enabled)

  storeConfig.settings.autoTrackFollowAlong = next
  storeConfig.saveStore()

  if (next) {
    autoTrackSuppressedVideoId = null
    return
  }

  discardLiveTrack()
  autoTrackSuppressedVideoId = null
}

// Abbruch (Video wechseln, Seite verlassen): gelaufene Zeit automatisch
// buchen; Summary bietet 10 s Rückgängig an.
function abortLiveTrackWithAutoBook() {
  if (!liveTrack.value) {
    return
  }

  const seconds = Math.max(0, Math.round(liveTrack.value.playedSeconds))

  if (seconds > 0) {
    stopLiveTrack(true)
    return
  }

  discardLiveTrack()
}

function undoCommittedVideos(videos, healRollback = null) {
  const period = activeTrackingPeriod.value
  const sessionId = storeWorkoutBuilder.sessionId

  for (const video of videos) {
    const result = storeWorkoutStatistics.untrackCheckedVideo(video, {
      period,
      sessionId
    })

    revertSkillRewards(result)
    resetVideoSetProgress(video)
  }

  registerWorkoutUncheck()
  healRollback?.()
}

function updateLiveTrackProgress(playedSeconds) {
  const track = liveTrack.value

  if (!track || track.videoId !== activePlaylistItemId.value) {
    return
  }

  const seconds = Math.max(0, playedSeconds - track.baseline)

  track.playedSeconds = seconds

  if (track.trainingType !== 'follow') {
    return
  }

  const stage = seconds >= 30 * 60 ? 3 : (seconds >= 10 * 60 ? 2 : (seconds >= 60 ? 1 : 0))

  if (stage > track.fireStage) {
    track.fireStage = stage
    activateLiveFireStage(stage)
  }

  if (seconds >= 10 * 60 && !track.healChecked) {
    track.healChecked = true

    const heal = applyHealWorkoutStack(seconds)

    if (heal?.stacked) {
      track.healRollback = heal.rollback
    }
  }
}

function stopLiveTrack(commit = true, pointSource = null) {
  const track = liveTrack.value

  if (!track) {
    return
  }

  const video = videoPlaylist.value.find(item => item.id === track.videoId) ?? activeVideo.value
  const seconds = Math.max(0, Math.round(track.playedSeconds))
  const healRollback = track.healRollback
  const checkedAtStart = Boolean(track.checkedAtStart)

  autoTrackSuppressedVideoId = track.videoId
  liveTrack.value = null

  if (!commit || !video || seconds <= 0) {
    return
  }

  // Beim Track-Start bereits erledigter Eintrag: weitere Wiedergabezeit
  // wird als Zusatz-Marker angehängt (Done bleibt). Wurde erst mitten im
  // Track gecheckt, ist der Check-Commit bereits gebucht – kein Duplikat.
  if (isVideoChecked(video)) {
    if (checkedAtStart) {
      bookExtraLiveTrack(video, seconds, pointSource, healRollback)
    }

    return
  }

  toggleVideoChecked(video, pointSource, {
    secondsOverride: seconds,
    showSummary: true,
    externalHealRollback: healRollback
  })
}

/**
 * Zusatz-Track (Follow-Minuten) auf einem bereits erledigten Eintrag:
 * hängt einen Delta-Marker an, bucht XP/Mastery/Buffs wie ein Commit,
 * zeigt die Summary und macht nur diesen Zusatz rückgängig.
 */
function bookExtraLiveTrack(video, seconds, pointSource = null, externalHealRollback = null) {
  if (!video || seconds <= 0) {
    return
  }

  const point = clickPointFrom(pointSource) ?? lastClickPoint.value

  lastClickPoint.value = null
  storeWorkoutBuilder.ensureSession()

  const period = activeTrackingPeriod.value
  const {reps, sets} = videoCommitValues(video)
  const commitRewards = resolveCommitRewards(video, reps, seconds)
  const {rewards, characterXpBonus, characterXpTotal} = commitRewards

  const marker = storeWorkoutStatistics.trackCheckedVideo(video, {
    period,
    reps,
    sets,
    mastery: rewards.mastery,
    xp: rewards.xp,
    characterXpBonus,
    skillRef: skillRefOf(video),
    sessionId: storeWorkoutBuilder.sessionId,
    append: true
  })

  if (!marker) {
    return
  }

  liveRepTotals[video.id] = currentLocalReps(video)

  const buffResult = registerWorkoutCommit({movementSeconds: seconds})
  const fireStage = buffResult?.fireStage ?? 0
  const healRollback = externalHealRollback ?? buffResult?.heal?.rollback ?? null
  const healStacked = Boolean(buffResult?.heal?.stacked)

  announceSkillRewards({result: {rewards}, point})

  const characterXp = rewards.xp === 0 ? characterXpTotal : 0

  if (characterXp > 0) {
    announceSkillRewards({
      result: {rewards: {mastery: 0, xp: characterXp}},
      point
    })
  }

  showCommitSummary(video, {
    rewards,
    characterXp,
    seconds,
    fireStage,
    healStacked,
    showHeal: Boolean(healRollback),
    onUndo: () => {
      const removed = storeWorkoutStatistics.untrackVideoMarker(
        video,
        marker.id
      )

      revertSkillRewards(removed)
      registerWorkoutUncheck()
      healRollback?.()
    }
  })

  notify({
    type: 'positive',
    message: t('workoutBuilder.toast.tracked', {name: video.name}),
    caption: commitCaption(video, marker),
    timeout: 1800
  })
}

function bookActiveLiveVideo(video, event) {
  if (liveTrack.value?.videoId === video?.id) {
    liveTrack.value = null
  }

  toggleVideoChecked(video, event)
}

const activeTrackMenuIsSets = computed(() =>
  Boolean(activeTrackMenuVideo.value) && isRepsVideo(activeTrackMenuVideo.value)
)

function localRepsOf(video) {
  return video ? storeWorkoutBuilder.getProgress(video.id).reps : 0
}

/** Sätze/Reps aus dem Player-Menü direkt am Item ändern. */
function setMenuSets(value) {
  if (!activeTrackMenuVideo.value) {
    return
  }

  storeWorkoutBuilder.updateVideo(activeTrackMenuVideo.value.id, {
    sets: normalizeSetCount(value)
  })
}

function setMenuReps(value) {
  if (!activeTrackMenuVideo.value) {
    return
  }

  storeWorkoutBuilder.updateVideo(activeTrackMenuVideo.value.id, {
    reps: normalizeRepsPerSet(value)
  })
}

/**
 * Reps im Player-Menü (+/-) – lokal, bei bereits abgehakter Zeile
 * wird der Statistik-Eintrag direkt mitgezogen.
 */
function adjustVideoReps(video, delta) {
  if (!video) {
    return
  }

  storeWorkoutBuilder.ensureSession()
  storeWorkoutBuilder.adjustProgressReps(video.id, delta)
  syncLiveRepProgress(video)
  resyncCheckedVideo(video)
}

/** Alle Playlist-Zeilen haben jetzt einen Erledigt-Zustand. */
const checkablePlaylistVideos = computed(() => videoPlaylist.value)

/** Sind alle Playlist-Zeilen in der aktuellen Periode erledigt? */
const allVideosChecked = computed(() =>
  checkablePlaylistVideos.value.length > 0 &&
  checkablePlaylistVideos.value.every(video => isPlaylistEntryDone(video))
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
      if (primary !== 0) {
        return primary
      }
      return sortByDuration(a, b)
    })
  } else if (sortSelection === 'Name') {
    sortedVideos = [...videoArray].sort((a, b) => {
      const primary = direction * (a.name ?? '').localeCompare(b.name ?? '')
      if (primary !== 0) {
        return primary
      }
      return sortByDuration(a, b)
    })
  } else if (sortSelection === 'Last used') {
    sortedVideos = [...videoArray].sort((a, b) => {
      const primary = direction * ((a.lastUsedAt ?? 0) - (b.lastUsedAt ?? 0))
      if (primary !== 0) {
        return primary
      }
      return sortByDuration(a, b)
    })
  } else if (sortSelection === 'Category') {
    sortedVideos = [...videoArray].sort((a, b) => {
      const primary = direction * (a.category ?? '').localeCompare(b.category ?? '')
      if (primary !== 0) {
        return primary
      }
      return (a.duration ?? 0) - (b.duration ?? 0) || sortByName(a, b)
    })
  } else if (sortSelection === 'Type') {
    sortedVideos = [...videoArray].sort((a, b) => {
      const primary = direction * (a.type ?? '').localeCompare(b.type ?? '')
      if (primary !== 0) {
        return primary
      }
      return (a.duration ?? 0) - (b.duration ?? 0) || sortByName(a, b)
    })
  } else if (sortSelection === 'Duration') {
    sortedVideos = [...videoArray].sort((a, b) => {
      const primary = direction * ((a.duration ?? 0) - (b.duration ?? 0))
      if (primary !== 0) {
        return primary
      }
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
 * Video, das aus dem globalen Mini-Player zurückkommt, im Builder auflösen:
 * bevorzugt als Playlist-Eintrag, sonst als Library-Video.
 */
function resolveMiniReturnSelection() {
  const video = restoredMiniReturn?.video

  if (!video) {
    return null
  }

  const playlistMatch = storeWorkoutBuilder.playlist.find(item =>
    isSameVideo(item, video)
  )

  if (playlistMatch) {
    return {
      video: {...playlistMatch},
      playlistItemId: playlistMatch.id,
      source: 'workout',
      playbackRate: playlistMatch.playbackRate ?? 1
    }
  }

  const libraryMatch = storeVideoLibrary.videos.find(item =>
    isSameVideo(item, video)
  ) ?? video

  return {
    video: libraryMatch,
    playlistItemId: null,
    source: 'library',
    playbackRate: libraryMatch?.playbackRate ?? 1
  }
}

async function resumeMiniReturnPlayback() {
  if (!restoredMiniReturn) {
    return
  }

  await nextTick()
  videoPlayer.value?.resumeFromMiniPlayer?.({
    currentTime: restoredMiniReturn.currentTime,
    playing: restoredMiniReturn.playing
  })
}

/**
 * Initial setup loading phase
 */
onMounted(async () => {
  // Erst den gespeicherten Builder-Stand laden, bevor Session/Playlist
  // angefasst werden (verhindert Überschreiben durch frühe Saves).
  await storeWorkoutBuilder.ready
  await storeWorkouts.initializeSeedWorkouts()
  // Skilltree nur lesend (Skill-Links/Mastery) – lädt, falls noch nicht
  // von der SkillTree-Seite geladen.
  await storeSkilltree.ensureLoaded()

  // Scrollbalken-Erkennung für das bedingte rechte Listen-Padding.
  await nextTick()
  observeListScrollbars()

  // Session für heute sicherstellen (überlebt App-Reloads).
  storeWorkoutBuilder.ensureSession()
  document.addEventListener('visibilitychange', handleSessionVisibility)
  window.addEventListener('pagehide', handlePageHide)

  // Mitternacht: Session/Perioden-Status auch bei offener App neu bewerten.
  sessionTimer = window.setInterval(() => {
    storeWorkoutBuilder.ensureSession()
  }, 60_000)

  // Von einer Questline angeforderte Template-Auswahl (Subsection).
  const pendingTemplateId = storeWorkoutBuilder.consumePendingTemplate()

  if (pendingTemplateId) {
    const requestedWorkout = storeWorkouts.getWorkout(pendingTemplateId)

    if (requestedWorkout) {
      selectWorkout(requestedWorkout)
    }
  }

  const restoredSelection = resolveMiniReturnSelection()

  // Bestehenden Builder wiederherstellen – auch ohne Template (z. B.
  // eine per Skilltree eingefügte Playlist). Sonst würde der Auto-Load
  // des ersten Templates die ungespeicherte Playlist überschreiben.
  if (storeWorkoutBuilder.playlist.length > 0) {
    if (restoredSelection) {
      activePlaylistItemId.value = restoredSelection.playlistItemId
      activeVideo.value = restoredSelection.video
      activeVideoSource.value = restoredSelection.source
      playbackRate.value = restoredSelection.playbackRate
    } else {
      const firstVideo = storeWorkoutBuilder.playlist[0]

      activePlaylistItemId.value = firstVideo.id
      activeVideo.value = firstVideo
      activeVideoSource.value = 'workout'

      playbackRate.value = firstVideo.playbackRate ?? 1
    }

    currentRepetition.value = 1

    await refreshLocalAvailability()

    if (restoredSelection) {
      activeVideo.value = {...restoredSelection.video}
    } else {
      const matchedVideo =
        storeWorkoutBuilder.playlist.find(
          video => video.id === activePlaylistItemId.value
        ) ?? null

      activeVideo.value = matchedVideo
        ? {...matchedVideo}
        : null
    }

    await resumeMiniReturnPlayback()
    return
  }

  // Noch kein Workout geöffnet → erstes Workout laden
  if (storeWorkouts.workouts.length > 0) {
    editWorkout(storeWorkouts.workouts[0])
  }

  if (restoredSelection) {
    activePlaylistItemId.value = restoredSelection.playlistItemId
    activeVideo.value = restoredSelection.video
    activeVideoSource.value = restoredSelection.source
    playbackRate.value = restoredSelection.playbackRate
  }

  await resumeMiniReturnPlayback()
})

onBeforeUnmount(() => {
  abortLiveTrackWithAutoBook()
  document.removeEventListener('visibilitychange', handleSessionVisibility)
  window.removeEventListener('pagehide', handlePageHide)
  clearInterval(sessionTimer)
  sessionTimer = null

  listScrollbarObservers.forEach(observer => observer.disconnect())
  listScrollbarObservers.length = 0
})

// Während die Seite bereits offen ist: Questline-Antwort fordert ein
// Template an, ohne dass ein Remount stattfindet.
watch(
  () => storeWorkoutBuilder.pendingTemplateId,
  id => {
    if (!id) {
      return
    }

    const workout = storeWorkouts.getWorkout(id)

    storeWorkoutBuilder.consumePendingTemplate()

    if (workout) {
      selectWorkout(workout)
    }
  }
)

/**
 * Nach Mitternacht (App wieder sichtbar) eine neue Session starten.
 */
function handleSessionVisibility() {
  if (document.visibilityState === 'visible') {
    storeWorkoutBuilder.ensureSession()
  }
}

/**
 * Seite/App schließen oder neu laden: laufenden Live-Track best effort
 * automatisch buchen, statt die gespielte Zeit zu verlieren. (Die Summary
 * kann beim Schließen nicht mehr gesehen werden, die Buchung landet in der
 * Statistik.)
 */
function handlePageHide() {
  abortLiveTrackWithAutoBook()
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

  notify({
    type: 'info',
    message: t('workoutBuilder.toast.sessionStarted'),
    timeout: 1800
  })
}

async function editWorkout(workout) {
  storeWorkoutBuilder.setWorkoutId(workout.id)
  storeWorkoutBuilder.setWorkoutName(workout.name)

  storeWorkoutBuilder.setPlaylist(
    workout.playlist.map(video => {
      const libMatch = storeVideoLibrary.videos.find(
        v => (video.youtubeId && v.youtubeId === video.youtubeId) || v.id === video.id || v.name
          === video.name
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
      reps: video.reps ?? REPS_DEFAULT,
      // Optionales Zusatzgewicht in kg (0 = ohne).
      weight: normalizeWeight(video.weight),
      // Rep-Länge nur für Sets/Reps speichern (follow nutzt die Videolänge).
      repDuration: trainingTypeOf(video) === 'follow'
        ? undefined
        : normalizeRepDuration(video.repDuration),
      // Herkunft/Metadaten von SkillTree-Einträgen erhalten (Badge).
      source: video.source === 'skill' ? 'skill' : undefined,
      skillTitle: video.skillTitle,
      skillVideoKey: video.skillVideoKey,
      // Echte Skill-Referenz (Mastery + Backlink); additiv, alte
      // Templates bleiben gültig.
      skillRef: skillRefOf(video) ?? undefined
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
function trackVideo(video, repetitions = 1, pointSource = null) {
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

  const count = Math.max(1, Number(repetitions) || 1)

  for (let i = 0; i < count; i++) {
    storeWorkoutStatistics.trackVideo(video)
  }

  notify({
    type: 'positive',
    message: count === 1
      ? t('workoutBuilder.toast.libraryTracked', {name: video.name})
      : t('workoutBuilder.toast.libraryTrackedTimes', {
        name: video.name,
        count
      })
  })

  // Dauer-basierte XP-Animation am „Track video“-Button (Library-Menü).
  const duration = Math.max(0, Number(video?.duration) || 0)
  const xp = duration > 0
    ? Math.round((duration * count) / 60)
    : 0

  if (xp > 0) {
    announceSkillRewards({
      result: {rewards: {mastery: 0, xp}},
      point: clickPointFrom(pointSource)
    })
  }
}

/**
 * Ist die Playlist-Zeile in der aktuellen Template-Periode erledigt?
 */
function isVideoChecked(video) {
  const key = getVideoKey(video)

  return Boolean(key) && checkedVideoKeys.value.has(key)
}

/**
 * Check/Uncheck einer Playlist-Zeile.
 * - Check bucht die Zeile in die Statistik (je Trainingsart
 *   unterschiedlich, siehe `videoCommitValues()`).
 * - Uncheck nimmt genau diesen Commit wieder zurück.
 */
function toggleVideoChecked(video, pointSource = null, options = {}) {
  if (!video) {
    return
  }

  const {
    secondsOverride = null,
    showSummary = true,
    externalHealRollback = null
  } = options || {}

  // XP-Feedback am Klickpunkt (Checkbox/Button) statt unten mittig.
  const point = clickPointFrom(pointSource) ?? lastClickPoint.value

  lastClickPoint.value = null

  // Nach Mitternacht automatisch eine neue Session beginnen.
  storeWorkoutBuilder.ensureSession()

  const period = activeTrackingPeriod.value
  const activeTrack = liveTrack.value?.videoId === video.id
    ? liveTrack.value
    : null

  // Check/Uncheck dürfen den Live-Track nie stoppen oder unterdrücken –
  // nur Uncheck setzt dessen Fortschritt zurück.
  if (autoTrackSuppressedVideoId === video.id) {
    autoTrackSuppressedVideoId = null
  }

  if (isVideoChecked(video)) {
    // Sauberes Toggle: „Erledigt“ = alle Sätze erledigt; erneutes
    // Abwählen setzt auch den lokalen Satz-Fortschritt zurück.
    untrackVideoChecked(video)
    resetLiveTrackProgressForVideo(video)
    return
  }

  const {reps, sets} = videoCommitValues(video)
  const liveSeconds = activeTrack && activeTrack.playedSeconds > 0
    ? Math.max(0, Math.round(activeTrack.playedSeconds))
    : null
  const effectiveSeconds = secondsOverride ?? liveSeconds

  // Sätze/Reps: Commit-Stand als lokale Basis übernehmen, damit
  // spätere Änderungen als Delta auf dem Eintrag landen.
  if (sets) {
    storeWorkoutBuilder.setSetProgress(video.id, sets)
  }

  // Skill-Verknüpfung: Workout bucht Mastery (oder Wissen-XP) plus die
  // universelle Charakter-XP; der Feuer-Multiplikator gilt nur für Workout.
  const commitRewards = resolveCommitRewards(video, reps, effectiveSeconds)
  const {rewards, characterXpBonus, characterXpTotal} = commitRewards

  const marker = storeWorkoutStatistics.trackCheckedVideo(video, {
    period,
    reps,
    sets,
    mastery: rewards.mastery,
    xp: rewards.xp,
    characterXpBonus,
    skillRef: skillRefOf(video),
    sessionId: storeWorkoutBuilder.sessionId
  })

  if (marker) {
    // Live-Reps-Basis auf den gebuchten Stand ziehen, damit spätere
    // Zusatz-Sätze/Reps sauber als Delta erscheinen.
    liveRepTotals[video.id] = currentLocalReps(video)

    const movementSeconds = effectiveSeconds ?? resolveWorkoutCommitMovementSeconds(video, marker)
    const buffResult = registerWorkoutCommit({movementSeconds})
    const fireStage = buffResult?.fireStage ?? 0
    const healRollback = externalHealRollback ?? buffResult?.heal?.rollback ?? null
    const healStacked = Boolean(buffResult?.heal?.stacked)

    // Gleiches Feedback wie im Skilltree: +X Mastery / +X XP unten mittig.
    // Ohne verknüpften Skill (oder ohne buchbare Rewards) bleibt es still.
    announceSkillRewards({result: {rewards}, point})

    const characterXp = rewards.xp === 0 ? characterXpTotal : 0

    // Zusätzlich das Charakter-XP dieses Commits zeigen (Dauer bzw. Reps).
    // Kein zweites „XP“, wenn der Skill selbst schon XP gebucht hat.
    if (characterXp > 0) {
      announceSkillRewards({
        result: {rewards: {mastery: 0, xp: characterXp}},
        point
      })
    }

    if (showSummary) {
      showCommitSummary(video, {
        rewards,
        characterXp,
        seconds: effectiveSeconds ?? movementSeconds,
        fireStage,
        healStacked,
        showHeal: Boolean(externalHealRollback),
        onUndo: () => {
          untrackVideoChecked(video)
          resetLiveTrackProgressForVideo(video)
          healRollback?.()
        }
      })
    }

    notify({
      type: 'positive',
      message: t('workoutBuilder.toast.tracked', {name: video.name}),
      caption: commitCaption(video, marker),
      timeout: 1800
    })
  }
}

/**
 * Charakter-XP, die dieser Commit in der Statistik auslöst
 * (Profil-Rate: 1 XP pro Rep bzw. pro Dauer-Minute).
 */
function characterXpForCommit(video, marker, secondsOverride = null) {
  const count = Math.max(0, Number(marker?.reps) || 0)

  if (isRepsVideo(video) || isTutorialVideo(video)) {
    return count
  }

  const duration = Math.max(0, Number(secondsOverride ?? video?.duration) || 0)

  if (duration === 0) {
    return 0
  }

  return Math.round((duration * count) / 60)
}

/**
 * Commit-Rewards inklusive Feuer-Multiplikator:
 * - Workout (Follow/Sets/Tutorial): Multiplikator auf Charakter-XP und
 *   Skill-Mastery (wenn verknüpft).
 * - Wissen: keinerlei Multiplikator (weder Skill-XP noch Charakter-XP).
 * Die Charakter-XP-Differenz landet als Snapshot am Marker, damit Statistik
 * und Undo den tatsächlich gebuchten Bonus kennen.
 */
function showCommitSummary(video, {
  rewards,
  characterXp,
  seconds,
  fireStage = 0,
  healStacked = false,
  showHeal = false,
  onUndo = null
} = {}) {
  const summaryLines = []

  if (rewards?.mastery > 0) {
    summaryLines.push({
      label: 'Mastery',
      value: `+${rewards.mastery}`,
      kind: 'mastery'
    })
  }

  if (rewards?.xp > 0) {
    summaryLines.push({
      label: 'XP',
      value: `+${rewards.xp}`,
      kind: 'xp'
    })
  }

  if (characterXp > 0) {
    summaryLines.push({
      label: uiText('Charakter-XP', 'Character XP'),
      value: `+${characterXp}`,
      kind: 'character-xp'
    })
  }

  const summaryBuffs = []

  if (fireStage > 0) {
    summaryBuffs.push(uiText(`Feuer Stufe ${fireStage}`, `Fire stage ${fireStage}`))
  }

  if (healStacked || showHeal) {
    summaryBuffs.push(uiText('Heilung +1 Stufe', 'Heal +1 stage'))
  }

  showWorkoutSummary({
    contextKey: getVideoKey(video),
    title: video.name,
    subtitle: `${formatVideoDuration(seconds)} · ${uiText('Workout gebucht', 'Workout booked')}`,
    lines: summaryLines,
    buffs: summaryBuffs,
    achievements: [],
    seconds: 10
  }, onUndo)
}

function resolveCommitRewards(video, reps, secondsOverride = null) {
  const rewards = applySkillRewards(video, reps, secondsOverride)
  const workoutMultiplier = isKnowledgeVideo(video) ? 1 : getWorkoutMultiplier()
  const characterXpBase = characterXpForCommit(video, {reps}, secondsOverride)
  const characterXpBonus = characterXpBase > 0 && workoutMultiplier > 1
    ? applyWorkoutRewardMultiplier(characterXpBase, workoutMultiplier) - characterXpBase
    : 0

  return {
    rewards,
    workoutMultiplier,
    characterXpBase,
    characterXpBonus,
    characterXpTotal: characterXpBase + characterXpBonus
  }
}

/** „Unerledigt“ setzt bei Sets auch alle Satz-Häkchen zurück. */
function resetVideoSetProgress(video) {
  if (!video?.id || !isRepsVideo(video)) {
    return
  }

  storeWorkoutBuilder.setSetProgress(video.id, [])
  liveRepTotals[video.id] = 0
}

/** Nimmt genau den Commit dieser Zeile aus der Tagesstatistik zurück. */
function untrackVideoChecked(video) {
  const result = storeWorkoutStatistics.untrackCheckedVideo(video, {
    period: activeTrackingPeriod.value,
    sessionId: storeWorkoutBuilder.sessionId
  })

  revertSkillRewards(result)
  registerWorkoutUncheck()
  closeWorkoutSummaryFor(getVideoKey(video))

  resetVideoSetProgress(video)

  if (result.removed > 0) {
    notify({
      type: 'info',
      message: t('workoutBuilder.toast.removed', {name: video.name}),
      caption: t('workoutBuilder.toast.untracked', {reps: result.reps}),
      timeout: 1800
    })
  }
}

/**
 * Was beim Abhaken gebucht wird:
 * - follow:   geplante Durchläufe
 * - reps:     angehakte Sätze, ohne lokale Auswahl der ganze Plan
 * - tutorial: lokal geloggte Reps (0 ist erlaubt)
 *
 * `fallbackToPlan: false` wird beim Neu-Buchen einer bereits
 * abgehakten Zeile genutzt: dann zählt ausschließlich die lokale
 * Auswahl (0 Sätze = nichts mehr erledigt).
 */
function videoCommitValues(video, {fallbackToPlan = true} = {}) {
  if (isRepsVideo(video)) {
    const maxSets = setCount(video)
    const doneSets = [...new Set(
      storeWorkoutBuilder.getProgress(video.id).sets
      .filter(index => index >= 0 && index < maxSets)
    )]
    const sets = doneSets.length > 0 || !fallbackToPlan
      ? doneSets
      : Array.from({length: maxSets}, (_, index) => index)

    return {
      reps: sets.length * repsPerSet(video),
      sets
    }
  }

  if (isTutorialVideo(video)) {
    return {
      reps: storeWorkoutBuilder.getProgress(video.id).reps,
      sets: null
    }
  }

  return {reps: video.repetitions ?? 1, sets: null}
}

function commitCaption(video, marker) {
  let caption

  if (isKnowledgeVideo(video)) {
    caption = t('workoutBuilder.commit.knowledge')
  } else if (isRepsVideo(video)) {
    caption = t('workoutBuilder.commit.setsReps', {
      sets: marker.sets?.length ?? 0,
      reps: marker.reps
    })
  } else if (isTutorialVideo(video) && marker.reps === 0) {
    caption = t('workoutBuilder.commit.markedDone')
  } else {
    caption = t('workoutBuilder.commit.reps', {reps: marker.reps})
  }

  const mastery = Number(marker.mastery) || 0
  const xp = Number(marker.xp) || 0

  if (mastery > 0) {
    return `${caption} · ${t('workoutBuilder.commit.mastery', {amount: mastery})}`
  }

  if (xp > 0) {
    return `${caption} · ${t('workoutBuilder.commit.xp', {amount: xp})}`
  }

  return caption
}

function toggleActiveVideoChecked(event) {
  // Immer die aktuelle Playlist-Zeile nutzen (Reps können sich
  // geändert haben, seit das Video aktiv wurde).
  const video = videoPlaylist.value.find(
    entry => entry.id === activePlaylistItemId.value
  ) ?? activeVideo.value

  if (!video) {
    return
  }

  toggleVideoChecked(video, event)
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
    if (!isVideoChecked(video)) {
      return
    }

    const result = storeWorkoutStatistics.untrackCheckedVideo(video, {
      period,
      sessionId: storeWorkoutBuilder.sessionId
    })

    revertSkillRewards(result)
    resetVideoSetProgress(video)
    resetLiveTrackProgressForVideo(video)

    if (result.removed > 0) {
      unchecked++
      repsRemoved += result.reps
    }
  })

  if (unchecked === 0) {
    notify({
      type: 'info',
      message: t('workoutBuilder.toast.noneChecked')
    })

    return
  }

  autoTrackSuppressedVideoId = null
  registerWorkoutUncheck()
  closeWorkoutSummaryFor('')

  notify({
    type: 'info',
    message: t('workoutBuilder.toast.removedCount', {count: unchecked}),
    caption: t('workoutBuilder.toast.untracked', {reps: repsRemoved}),
    timeout: 1800
  })
}

/**
 * Check-all: alle noch offenen Playlist-Zeilen erledigen.
 */
function checkAllVideos() {
  storeWorkoutBuilder.ensureSession()

  if (videoPlaylist.value.length === 0) {
    notify({
      type: 'warning',
      message: t('workoutBuilder.toast.emptyPlaylist')
    })
    return
  }

  let checked = 0
  let repsTracked = 0
  let maxMovementSeconds = 0
  let totalMastery = 0
  let totalXp = 0
  let totalCharacterXp = 0
  const committedVideos = []

  videoPlaylist.value.forEach(video => {
    if (isPlaylistEntryDone(video)) {
      return
    }

    const {reps, sets} = videoCommitValues(video)

    if (sets) {
      storeWorkoutBuilder.setSetProgress(video.id, sets)
    }

    const commitRewards = resolveCommitRewards(video, reps)
    const {rewards, characterXpBonus, characterXpTotal} = commitRewards

    const marker = storeWorkoutStatistics.trackCheckedVideo(video, {
      period: activeTrackingPeriod.value,
      reps,
      sets,
      mastery: rewards.mastery,
      xp: rewards.xp,
      characterXpBonus,
      skillRef: skillRefOf(video),
      sessionId: storeWorkoutBuilder.sessionId
    })

    if (marker) {
      checked++
      repsTracked += marker.reps
      committedVideos.push({...video})
      totalMastery += Number(rewards.mastery) || 0
      totalXp += Number(rewards.xp) || 0
      maxMovementSeconds = Math.max(
        maxMovementSeconds,
        resolveWorkoutCommitMovementSeconds(video, marker)
      )

      if (rewards.xp === 0 && characterXpTotal > 0) {
        totalCharacterXp += characterXpTotal
      }

      // Genau eine Animation pro Checkbox, am Punkt der Checkbox:
      // Skill-Reward (Mastery/XP) oder – ohne Skill – das Charakter-XP.
      const point = checkboxPoint(video)
      let shown = rewards

      if (rewards.mastery === 0 && rewards.xp === 0) {
        shown = {mastery: 0, xp: characterXpTotal}
      }

      if (shown.mastery > 0 || shown.xp > 0) {
        announceSkillRewards({result: {rewards: shown}, point})
      }
    }
  })

  if (checked === 0) {
    notify({
      type: 'info',
      message: t('workoutBuilder.toast.allChecked')
    })

    return
  }

  // Check/Uncheck dürfen den Live-Track nicht unterdrücken; ein laufender
  // Track bleibt aktiv und kann nach einem Check weiterlaufen.
  autoTrackSuppressedVideoId = null

  // Batch-Commit: Feuer/Heal erst nach allen Rewards auswerten, damit
  // Videos desselben „Alle abhaken“-Klicks keinen frisch getriggerten
  // Multiplikator untereinander erhalten.
  const buffResult = registerWorkoutCommit({movementSeconds: maxMovementSeconds})
  const fireStage = buffResult?.fireStage ?? 0
  const summaryLines = []

  if (totalMastery > 0) {
    summaryLines.push({
      label: 'Mastery',
      value: `+${totalMastery}`,
      kind: 'mastery'
    })
  }

  if (totalXp > 0) {
    summaryLines.push({
      label: 'XP',
      value: `+${totalXp}`,
      kind: 'xp'
    })
  }

  if (totalCharacterXp > 0) {
    summaryLines.push({
      label: uiText('Charakter-XP', 'Character XP'),
      value: `+${totalCharacterXp}`,
      kind: 'character-xp'
    })
  }

  const summaryBuffs = []

  if (fireStage > 0) {
    summaryBuffs.push(uiText(`Feuer Stufe ${fireStage}`, `Fire stage ${fireStage}`))
  }

  if (buffResult?.heal?.stacked) {
    summaryBuffs.push(uiText('Heilung +1 Stufe', 'Heal +1 stage'))
  }

  showWorkoutSummary({
    title: uiText('Alle Einträge gebucht', 'All entries booked'),
    subtitle: `${checked} ${uiText('Einträge', 'entries')} · ${uiText('Sammel-Summary', 'batch summary')}`,
    lines: summaryLines,
    buffs: summaryBuffs,
    achievements: [],
    seconds: 10
  }, () => {
    undoCommittedVideos(committedVideos, buffResult?.heal?.rollback ?? null)
  })

  notify({
    type: 'positive',
    message: t('workoutBuilder.toast.trackedCount', {count: checked}),
    caption: t('workoutBuilder.commit.reps', {reps: repsTracked}),
    timeout: 1800
  })
}

/**
 * Log reps: unabhängige Anpassung des heutigen Counts.
 */
/**
 * Tutorial-Reps (Zähler am +-Button): absolut setzen und – falls die
 * Zeile bereits abgehakt ist – den Commit neu buchen.
 */
function setTutorialReps(video, value) {
  if (!video) {
    return
  }

  storeWorkoutBuilder.ensureSession()
  storeWorkoutBuilder.setProgressReps(
    video.id,
    Math.max(0, Math.trunc(Number(value) || 0))
  )

  syncLiveRepProgress(video)
  resyncCheckedVideo(video)
}

/**
 * Ist die Zeile bereits abgehakt, wird der gespeicherte Commit nach
 * einer Änderung des lokalen Fortschritts neu gebucht (alter Marker
 * zurück, neuer Stand rein).
 */
function resyncCheckedVideo(video) {
  if (!video || !isVideoChecked(video)) {
    return
  }

  const period = activeTrackingPeriod.value
  const sessionId = storeWorkoutBuilder.sessionId
  const previousAt = storeWorkoutStatistics.getLatestCheckAt(video, {
    period,
    sessionId
  })

  const result = storeWorkoutStatistics.untrackCheckedVideo(video, {
    period,
    sessionId
  })

  revertSkillRewards(result)

  const {reps, sets} = videoCommitValues(video, {fallbackToPlan: false})
  const commitRewards = resolveCommitRewards(video, reps)
  const {rewards, characterXpBonus} = commitRewards

  const marker = storeWorkoutStatistics.trackCheckedVideo(video, {
    period,
    reps,
    sets,
    mastery: rewards.mastery,
    xp: rewards.xp,
    characterXpBonus,
    skillRef: skillRefOf(video),
    sessionId,
    at: previousAt || null
  })

  if (marker) {
    // Bearbeiten eines Commits (Sets/Reps/Rep-Länge) darf keinen neuen
    // Buff auslösen oder die Dauer refreshen – nur eine bestehende
    // Feuer-Stufe ggf. abschwächen.
    reconcileWorkoutEdit()
  }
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

/**
 * Speed-Slider im Player: lokalen State + Playlist-Item aktualisieren.
 */
function handlePlayerPlaybackRate(rate) {
  playbackRate.value = Number(rate) || 1
  setPlaybackRate(playbackRate.value)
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
  if (liveTrack.value && liveTrack.value.videoId !== video?.id) {
    abortLiveTrackWithAutoBook()
  }

  autoTrackSuppressedVideoId = null
  lastPlayedSeconds.value = 0
  activePlaylistItemId.value = video.id
  activeVideo.value = video
  activeVideoSource.value = 'workout'

  playbackRate.value = video.playbackRate ?? 1
  currentRepetition.value = 1

  // Bewusst kein play(): Klick lädt das Video nur in den Player (preload),
  // gestartet wird erst über den Play-Button.
  videoPlayer.value?.preloadOnly()
}

function onLibraryVideoClick(video) {
  activePlaylistItemId.value = null
  activeVideo.value = video
  activeVideoSource.value = 'library'

  playbackRate.value = video.playbackRate ?? 1

  // Bewusst kein play(): nur laden, nicht automatisch starten.
  videoPlayer.value?.preloadOnly()
}

function handleVideoEnded() {
  if (liveTrack.value && liveTrack.value.videoId === activePlaylistItemId.value) {
    stopLiveTrack(true)
  }

  playNextVideo()
}

function playPreviousVideo() {
  abortLiveTrackWithAutoBook()
  autoTrackSuppressedVideoId = null
  lastPlayedSeconds.value = 0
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
  abortLiveTrackWithAutoBook()
  autoTrackSuppressedVideoId = null
  lastPlayedSeconds.value = 0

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
.builder-settings-menu {
  width: min(280px, calc(100vw - 32px));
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

// 3-Dots an Playlist-/Library-Einträgen: kompakt und bündig unten rechts.
// Explizite min-width/min-height, weil Quasar bei `round dense` sonst
// 2.4em (~34 px) erzwingt.
.entry-options-btn {
  flex: 0 0 auto;

  width: 28px !important;
  height: 28px !important;
  min-width: 28px !important;
  min-height: 28px !important;
  padding: 0 !important;

  border: 0 !important;
  box-shadow: none !important;

  .q-icon {
    font-size: 20px;
  }
}

// Volle Kartenhöhe: rechte Kante des Listeneintrags.
.entry-options-btn--full {
  width: 100% !important;
  height: 100% !important;
  min-width: 0 !important;
  min-height: 100% !important;

  padding: 0 !important;

  border-radius: 0 !important;

  .q-icon {
    font-size: 18px;
  }
}

// Karte mit Options-Spalte rechts.
.video-item-card {
  position: relative;

  padding-right: 30px;
}

.video-item-actions {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;

  z-index: 1;

  display: flex;

  width: 28px;
}

// Edit-Mode (Playlist unlocked): Trainingsart-Zeile hat Vorrang und läuft
// über die volle Kartenbreite; die 3-Dots-Spalte bleibt full height,
// beginnt aber erst unterhalb der Trainingsart-Zeile.
.video-item-card--editing .video-training-type-row {
  width: calc(100% + 30px);
  margin-right: -30px;
}

.video-item-card--editing .video-item-actions {
  top: 24px;
  bottom: 0;
}

@media (max-width: 599px) {
  .entry-options-btn {
    width: 26px !important;
    height: 26px !important;
    min-width: 26px !important;
    min-height: 26px !important;

    .q-icon {
      font-size: 18px;
    }
  }

  // Volle Höhe bleibt auch mobil erhalten.
  .entry-options-btn--full {
    width: 100% !important;
    height: 100% !important;
    min-width: 0 !important;
    min-height: 100% !important;
  }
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

// REPS: Sätze × Reps – beide Felder wie das Video-Reps-Input (zentriert).
.set-reps-control {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  height: 30px;
  overflow: hidden;

  .reps-separator {
    padding: 0 2px;
  }
}

// REP-LÄNGE (Sekunden pro Rep, nur Sets/Reps im Edit-Mode)
.rep-duration-control {
  display: flex;
  align-items: center;
  gap: 3px;

  margin: 0 6px;
  opacity: 0.9;

  .q-field__control {
    height: 24px;
    min-height: 24px;
  }

  .q-field__native {
    padding: 0;
    text-align: center;
  }
}

.rep-duration-input {
  width: 26px;
  border-radius: 10px;
  background: rgba(0, 0, 0, 0.2);
}

.rep-duration-unit {
  font-size: 10px;
  white-space: nowrap;
}

// Zusatzgewicht (nur Sets, nur Edit-Mode)
.weight-control {
  display: flex;
  align-items: center;
  gap: 3px;

  margin: 0 2px;
  opacity: 0.9;

  .q-field__control {
    height: 24px;
    min-height: 24px;
  }

  .q-field__native {
    padding: 0;

    text-align: center;
  }
}

.weight-input {
  width: 34px;

  border-radius: 10px;
  background: rgba(0, 0, 0, 0.2);
}

.weight-unit {
  font-size: 10px;
  white-space: nowrap;
}

// Vertikaler Trenner zwischen den Edit-Bereichen (Sätze×Reps | s/Rep | kg).
.item-editor-divider {
  align-self: center;

  height: 18px;
  margin: 0 4px;

  opacity: 0.5;
}

// TUTORIAL: Label + separater Reps-Button
.tutorial-reps-control {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  min-width: 0;
}

.tutorial-reps-label {
  font-size: 10px;
  opacity: 0.8;
  white-space: nowrap;
}

// "Reps: x" ist der Button für den CounterPopup (ersetzt den + Button).
.tutorial-reps-btn {
  height: auto;
  min-height: 0 !important;

  padding: 2px 6px !important;

  border-radius: 10px;

  color: inherit;
  background: color-mix(in srgb, currentColor 8%, transparent);

  font-size: 10px;
  line-height: 1.2;
  white-space: nowrap;
}

.tutorial-reps-btn:hover {
  background: color-mix(in srgb, currentColor 14%, transparent);
}

// SATZ-CHIPS
.video-sets {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 5px;

  margin-left: 6px;
}

.video-sets__label {
  flex: 0 0 auto;

  font-size: 10px;
  opacity: 0.8;
  white-space: nowrap;
}

// View Mode: Werte neben den Satz-Chips, klein und grau.
.video-sets__reps {
  flex: 0 0 auto;

  font-size: 10px;
  opacity: 0.7;
  white-space: nowrap;

  color: inherit;
}

.video-set-chips {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 4px;

  padding-bottom: 2px;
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
  background: color-mix(in srgb, currentColor 10%, transparent);
  // Kein Rahmen (MainLayout setzt im Dark Mode sonst graue 2-px-Borders).
  border: 0 !important;
  opacity: 1;
}

.video-set-chip--done {
  color: var(--q-primary);
  background: color-mix(in srgb, var(--q-primary) 22%, transparent);
  border: 0 !important;
  opacity: 1;
}

// +/- Chip neben den Sätzen: gleiche graue Fläche, 50 % transparent
.video-set-chip--count {
  color: inherit;

  background: color-mix(in srgb, currentColor 10%, transparent);
  border: 0 !important;
  opacity: 0.5;

  transition: opacity 0.15s ease;

  .q-icon {
    font-size: 14px;
  }
}

.video-set-chip--count:hover {
  opacity: 1;
}

.video-set-chip--count.q-btn--disabled {
  opacity: 0.2;
}

// Inline-Trenner: eingerückt, 50 % transparent.
.section-separator--inline {
  margin-left: 16px;
  margin-right: 16px;

  background: currentColor;
  opacity: 0.5;
}

@media (max-width: 599px) {
  .section-separator--inline {
    margin-left: 8px;
    margin-right: 8px;
  }
}

// LISTEN-KOPFZEILEN (Playlist + Library)
// Label darf schrumpfen (Ellipse), die Buttons bleiben in einer Zeile.
.video-list-head {
  min-width: 0;
}

// Titel unten in seiner Zeile ausrichten (Buttons bleiben mittig).
.video-list-head__label {
  flex: 0 1 auto;
  align-self: flex-end;
  min-width: 0;
  overflow: hidden;

  white-space: nowrap;
  text-overflow: ellipsis;
}

.video-list-head__btn {
  flex: 0 0 auto;

  width: 36px;
  min-width: 36px;
  height: 36px;
  min-height: 36px;
  padding: 0;

  border: 0 !important;
  border-radius: 6px !important;
}

// Chevron zum Ein-/Ausklappen der Library.
// Mobil kompakt über .video-list-head__btn; Desktop größer, ohne Rahmen.
.library-collapse-btn {
  flex: 0 0 auto;
}

@media (min-width: 600px) {
  .library-collapse-btn {
    width: 36px;
    min-width: 36px;
    height: 36px;
    min-height: 36px;
    padding: 0;

    border: 0 !important;
    border-radius: 6px !important;
    opacity: 0.65;
  }

  .library-collapse-btn .q-icon {
    font-size: 24px;
  }

  .library-collapse-btn:hover {
    opacity: 1;
  }
}

@media (max-width: 599px) {
  .library-collapse-btn .q-icon {
    font-size: 18px;
  }
}

// Kompakt nur auf schmalen Screens (Android/Handy), Desktop bleibt normal.
@media (max-width: 599px) {
  .video-list-head__btn {
    width: 32px;
    height: 32px;
    min-width: 32px;
    min-height: 32px;
    padding: 0;
  }
}

// PLAYLIST-TOOLBAR (untere Zeile)
// Bei Platzmangel scrollt die komplette Zeile horizontal (Android),
// nur die Actions rechts (Delete + 3-Dots) bleiben fix.
.playlist-toolbar {
  display: flex;
  align-items: center;
  min-width: 0;
}

.playlist-toolbar__scroll {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  gap: 4px;

  min-width: 0;
  overflow-x: auto;
  overflow-y: hidden;

  -webkit-overflow-scrolling: touch;
  overscroll-behavior-x: contain;

  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.35) transparent;
}

// Kinder nicht schrumpfen lassen – stattdessen scrollt die Zeile.
.playlist-toolbar__scroll > * {
  flex: 0 0 auto;
}

.playlist-toolbar__actions {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  margin-left: 4px;
}

.video-item-active .video-set-chip--done {
  color: #fff;
  background: rgba(255, 255, 255, 0.28);
  border-color: rgba(255, 255, 255, 0.85) !important;
}

// TRACK-MENÜ IM VIDEO-PLAYER (Sets/Reps)
.player-track-menu__body {
  min-width: 220px;
  padding: 12px;
}

.player-track-menu__title {
  max-width: 240px;

  font-size: 12px;
  font-weight: 600;
}

.player-track-menu__meta {
  margin-top: 2px;

  font-size: 11px;
  opacity: 0.8;
}

// Sätze × Reps im Menü: klickbare Zahlen mit CounterPopup
.player-track-menu__plan {
  display: flex;
  align-items: center;
  gap: 2px;
}

.player-track-menu__number {
  width: 34px;
  min-width: 34px;

  .q-field__control {
    height: 24px;
    min-height: 24px;
  }

  .q-field__native {
    padding: 0;

    text-align: center;
    font-weight: 700;
  }

  cursor: pointer;
}

.player-track-menu__link {
  display: flex;
  align-items: flex-start;
  gap: 4px;
  margin-top: 5px;

  font-size: 10px;
  line-height: 1.3;
  opacity: 0.8;
}

.player-track-menu__link--broken {
  color: var(--q-warning);
  opacity: 1;
}

.player-track-menu__sets {
  display: block;

  margin-top: 8px;
  padding: 2px 6px;

  max-width: 240px;

  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: thin;

  // Zentriert wachsen; sobald die Chips breiter als der Rahmen sind,
  // greifen die Auto-Margins nicht mehr und es scrollt nach rechts.
  .player-track-menu__sets-inner {
    display: flex;
    flex-wrap: nowrap;
    align-items: center;
    gap: 4px;

    width: max-content;
    margin: 0 auto;
  }
}

.player-track-menu__reps {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
}

// Reps-Stepper (Log-Dialog + Player-Menü), kompakt wie die
// Mastery-Buttons im Skilltree: −5 · − · + · +5.
.reps-stepper {
  display: flex;
  align-items: center;
  gap: 4px;

  .q-btn {
    width: 28px;
    height: 28px;
    min-width: 28px;
    min-height: 28px;
    padding: 0;

    // Sanfter Background, damit die vier Buttons als Buttons lesbar
    // sind (funktioniert in Light & Dark über currentColor).
    background: color-mix(in srgb, currentColor 12%, transparent);
  }
}

.reps-stepper__step {
  font-size: 10px;
  font-weight: 700;
}

.reps-stepper__value {
  min-width: 26px;

  font-size: 16px;
  font-weight: 700;
  text-align: center;
}

.player-track-menu__tip {
  max-width: 240px;
  margin-top: 10px;

  font-size: 10px;
  line-height: 1.35;
  opacity: 0.7;
}

// LISTEN-BEREICH (Playlist + Library)
// Desktop: 16 px rundherum – gleiches Maß wie das Section-Padding von
// Templates/Filter. Android bleibt kompakt (8 px).
// `q-gutter-sm` rechnet mit -8 px Container-Margin, daher ergibt Padding
// 16 px optisch exakt 16 px zum Kartenrand/Trenner.
.builder-lists {
  padding: 8px;
}

@media (min-width: 600px) {
  .builder-lists {
    padding: 16px;
  }
}

// SCROLLBAR
.video-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-bottom: 2px;
  padding-top: 2px;
}

// Nur wenn tatsächlich ein Scrollbalken sichtbar ist, entsteht rechts ein
// kleiner Abstand. Ohne Balken (Desktop ohne Overflow, Mobile) bleibt die
// Liste symmetrisch – gesetzt via Scrollbar-Erkennung in der Page.
.video-list--scrollable {
  padding-right: 8px;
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

// Dünne Full-Width-Sektion am oberen Rand des Eintrags (nur Edit-Mode).
.video-training-type-row {
  display: flex;
  align-items: center;

  width: 100%;
  min-height: 24px;
  margin: 0;

  border-top-left-radius: inherit;
  border-top-right-radius: inherit;
  overflow: hidden;
}

.video-training-type {
  // Basis-Farbe pro Trainingsart; die aktive Zeile leitet daraus eine
  // aufgehellte Variante ab (dunkler Teal-Hintergrund).
  --training-type-base: var(--q-primary);
  --training-type-color: var(--training-type-base);
  --training-type-bg: color-mix(in srgb, var(--q-primary) 12%, transparent);

  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 6px;

  width: 100% !important;
  height: 24px !important;
  min-height: 24px !important;

  margin: 0;
  padding: 0 8px;

  // !important: MainLayout setzt im Dark Mode global
  // `body.body--dark .q-page button { border: gray solid 2px }`.
  border: 0 !important;
  border-radius: 0;

  background: var(--training-type-bg);
  color: var(--training-type-color);

  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.06em;
  line-height: 1;
  text-transform: uppercase;
  vertical-align: middle;

  .q-btn__content {
    flex-wrap: nowrap;
    justify-content: flex-start;
    gap: 6px;

    width: 100%;

    line-height: 1;
  }
}

// Aktive Zeile: Der Primary-Hintergrund würde die Badge-Farbe schlucken.
.video-item-active .video-training-type {
  --training-type-color: color-mix(in srgb, var(--training-type-base) 40%, white);
  --training-type-bg: rgba(0, 0, 0, 0.22);
}

.video-training-type__chevron {
  margin-left: auto;

  opacity: 0.7;
}

// Aktive/ausgewählte Trainingsart im Menü: Primary-Text + Secondary-Hintergrund.
.training-type-option-item--active {
  color: var(--q-primary);

  background: color-mix(in srgb, var(--q-secondary) 18%, transparent);
}

// Menü-Optionen: Name + optionale Zusatzinfo (nur im Select, nicht im Badge)
.training-type-option {
  display: flex;
  align-items: baseline;
  gap: 5px;
}

.training-type-info-trigger {
  cursor: pointer;
  white-space: nowrap;
}

.training-type-reward {
  margin-bottom: 6px;

  line-height: 1.35;
}

.training-type-note {
  font-size: 10px;
  opacity: 0.65;
}

.training-type-tip-note {
  display: block;

  margin-top: 2px;

  font-size: 10px;
  opacity: 0.65;
}

.training-type-option__hint {
  font-size: 10px;
  opacity: 0.65;
  white-space: nowrap;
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

  // Maximal ein Umbruch (2 Zeilen) und kompakt, damit die Zeile bei
  // langen Titeln nicht unnötig hoch wird.
  line-height: 1.2;
  overflow-wrap: break-word;
}

// Android/Handy: Listen-Typografie eine Stufe kompakter.
@media (max-width: 599px) {
  .video-title {
    font-size: 13px;
    line-height: 1.15;
  }
}

@media (max-width: 767px) {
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
