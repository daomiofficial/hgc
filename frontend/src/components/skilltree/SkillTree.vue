<template>
  <!-- SKILLTREE CANVAS -->
  <div
    class="skill-tree"
    :class="`skill-tree--${skillTreeSettingsStore.design}`"
  >

    <!-- TOOLBAR -->
    <div class="skill-tree-toolbar">
      <select
        :value="activeSkillTreeId"
        @change="switchSkillTree($event.target.value)"
      >
        <option
          v-for="(skillTree, id) in skillTrees"
          :key="id"
          :value="id"
        >
          {{ skillTree.title }}
        </option>
      </select>

      <!-- + SKILL BUTTON -->
      <button
        type="button"
        class="skill-tree-toolbar__action skill-tree-toolbar__action--add"
        @click="addSkill"
      >
        <span class="skill-tree-toolbar__label">
          + Neuer Skill
        </span>

        <span class="skill-tree-toolbar__icon">
          +
        </span>
      </button>

      <!-- LAYOUT -->
      <button
        type="button"
        class="skill-tree-toolbar__action skill-tree-toolbar__action--layout"
        @click="showLayoutConfirm = true"
      >
        <span class="skill-tree-toolbar__label">
          ✨ Layout
        </span>

        <span class="skill-tree-toolbar__icon">
          ✨
        </span>
      </button>

      <!-- SETTINGS -->
      <div class="skill-tree-settings">
        <button
          type="button"
          class="skill-tree-settings__button"
          @click="showSettings = !showSettings"
        >
          ⚙
        </button>

        <div
          v-if="showSettings"
          class="skill-tree-settings__menu"
        >
          <div class="skill-tree-settings__title">
            Skilltree-Einstellungen
          </div>

          <div class="skill-tree-settings__label">
            Design
          </div>

          <label
            v-for="design in Object.values(skillTreeDesigns)"
            :key="design.id"
            class="skill-tree-settings__option"
          >
            <input
              v-model="skillTreeSettingsStore.design"
              type="radio"
              :value="design.id"
            />

            <span>{{ design.name }}</span>
          </label>

          <label class="skill-tree-settings__option">
            <input
              v-model="skillTreeSettingsStore.masteryShine"
              type="checkbox"
            />

            <span>XP-Bar Shine</span>
          </label>

          <label class="skill-tree-settings__option">
            <input
              v-model="skillTreeSettingsStore.coverLayout"
              type="checkbox"
            />

            <span>Bild-Cover (Design B)</span>
          </label>

          <div class="skill-tree-settings__hint">
            Bild füllt den ganzen Node, Titel sitzt oben.
          </div>

          <div class="skill-tree-settings__label">
            Layout
          </div>

          <label class="skill-tree-settings__option">
            <input
              v-model="skillTreeSettingsStore.layoutSpacing"
              type="radio"
              value="narrow"
            />

            <span>Narrow</span>
          </label>

          <label class="skill-tree-settings__option">
            <input
              v-model="skillTreeSettingsStore.layoutSpacing"
              type="radio"
              value="wide"
            />

            <span>Wide</span>
          </label>
        </div>
      </div>
    </div>

    <!-- SKILL TREE -->
    <!-- Hinweis: min/max zoom noch woanders deklariert -->
    <VueFlow
      ref="vueFlow"
      :zoom-on-pinch="false"
      @wheel.capture="handlePinchZoom"
      :nodes="flowNodes"
      :edges="edges"
      :node-types="nodeTypes"
      :edge-types="edgeTypes"
      fit-view-on-init
      :min-zoom="0.1"
      :max-zoom="8"
      :only-render-visible-elements="!renderAllNodes"
      :select-nodes-on-drag="false"
      :elevate-nodes-on-select="false"
      :elevate-edges-on-select="false"
      @node-click="handleNodeClick"
      @pane-click="onPaneClick"
      @nodes-change="handleNodesChange"
      @connect="handleConnect"
    >
      <!--      <Background/>-->
      <Controls/>
    </VueFlow>

    <!-- DETAIL PANEL -->
    <div
      v-if="selectedNode"
      class="skill-detail-panel"
      :class="[
        isHeaderNode
          ? 'skill-detail-panel--header-node'
          : `skill-detail-panel--rarity-${selectedNode.data.rarity}`,
        {'skill-detail-panel--mastered': !isHeaderNode && selectedNode.data.state === 'mastered'},
        {'skill-detail-panel--mobile-dragging': isMobileSheetDragging}]"
      :style="{'--mobile-sheet-height': `${mobileSheetHeight}vh`}"
    >
      <!-- MOBILE DRAG HANDLE -->
      <div
        class="skill-detail-panel__drag-handle"
        @pointerdown="startMobileSheetDrag"
        @pointermove="handleMobileSheetDrag"
        @pointerup="endMobileSheetDrag"
        @pointercancel="endMobileSheetDrag"
      >
        <div class="skill-detail-panel__drag-bar"/>
      </div>

      <!-- RARITY CORNERS -->
      <div class="skill-detail-panel__corner skill-detail-panel__corner--tl"/>
      <div class="skill-detail-panel__corner skill-detail-panel__corner--tr"/>
      <div class="skill-detail-panel__corner skill-detail-panel__corner--bl"/>
      <div class="skill-detail-panel__corner skill-detail-panel__corner--br"/>

      <!-- HEADER -->
      <div class="skill-detail-panel__header">
        <img
          v-if="selectedNodeImage"
          class="skill-detail-panel__image"
          :src="selectedNodeImage"
          :alt="selectedNode.data.title"
          @error="detailImageError = true"
        >

        <div
          v-else-if="selectedNode.data.icon"
          class="skill-detail-panel__icon"
        >
          {{ selectedNode.data.icon }}
        </div>

        <div class="skill-detail-panel__title">
          {{ selectedNode.data.title }}
        </div>

        <q-space/>

        <q-btn
          flat
          round
          dense
          class="toolbar-btn"
          :icon="detailEditMode ? 'visibility' : 'edit'"
          @click="detailEditMode = !detailEditMode"
        />
      </div>

      <!-- INHALTE -->
      <div class="skill-detail-panel__scroll">

        <!-- HEADER NODE: ONLY TITLE -->
        <template v-if="isHeaderNode">

          <!-- VIEW MODE -->
          <div
            v-if="!detailEditMode"
            class="skill-detail-panel__description"
          >
            Abschnitts-Header. Keine Werte, keine Inhalte – nur ein Titel.
          </div>

          <!-- EDIT MODE -->
          <div
            v-else
            class="skill-detail-panel__field"
          >
            <label>Titel</label>

            <input
              :value="selectedNode.data.title"
              type="text"
              @input="updateSkill('title', $event.target.value)"
            />
          </div>

        </template>

        <!-- SKILL NODE -->
        <template v-else>

          <!-- VIEW MODE -->
          <template v-if="!detailEditMode">

          <!-- DESCRIPTION -->
          <div class="skill-detail-panel__description">
            {{ selectedNode.data.description }}
          </div>

          <!-- RARITY -->
          <div class="skill-detail-panel__field">
            <label>Rarity</label>

            <div class="skill-detail-panel__rarity">
              {{ rarityLabel }}
            </div>
          </div>

          <!-- MASTERY -->
          <div class="skill-detail-panel__field">
            <label>Mastery</label>

            <div class="skill-detail-panel__mastery">
              <div
                class="skill-detail-panel__mastery-bar"
                :class="{
                  'skill-detail-panel__mastery-bar--shine':
                    skillTreeSettingsStore.masteryShine
                }"
              >
                <div
                  class="skill-detail-panel__mastery-progress"
                  :style="{
                    width: `${Math.max(
                      0,
                      Math.min(100, (selectedNode.data.mastery / 1000) * 100)
                    )}%`
                  }"
                />
              </div>

              <div class="mastery-value">
                {{ selectedNode.data.mastery }} / 1000
              </div>
            </div>

            <!-- SCHNELLE MASTERY-STEUERUNG -->
            <div class="skill-detail-panel__mastery-controls">
              <q-btn
                v-for="step in [10, 5]"
                :key="`minus-${step}`"
                dense
                flat
                round
                :label="`−${step}`"
                :aria-label="`Mastery um ${step} reduzieren`"
                class="toolbar-btn"
                style="width: 35.17px; height: 35.17px; font-size: 10px"
                :disable="!canEditMastery || selectedNode.data.mastery <= 0"
                @click="changeMastery(-step)"
              />

              <q-btn
                dense
                flat
                icon="remove"
                aria-label="Mastery um 1 reduzieren"
                class="toolbar-btn"
                :disable="!canEditMastery || selectedNode.data.mastery <= 0"
                @click="changeMastery(-1)"
              />

              <q-btn
                dense
                flat
                icon="add"
                aria-label="Mastery um 1 erhöhen"
                class="toolbar-btn"
                :disable="!canEditMastery || selectedNode.data.mastery >= 1000"
                @click="changeMastery(1)"
              />

              <q-btn
                v-for="step in [5, 10]"
                :key="`plus-${step}`"
                dense
                flat
                round
                :label="`+${step}`"
                :aria-label="`Mastery um ${step} erhöhen`"
                class="toolbar-btn"
                style="width: 35.17px; height: 35.17px; font-size: 10px"
                :disable="!canEditMastery || selectedNode.data.mastery >= 1000"
                @click="changeMastery(step)"
              />
            </div>
          </div>

          <!-- STATUS -->
          <div class="skill-detail-panel__field">
            <label>Status</label>

            <div class="skill-detail-panel__status">
              {{ stateLabel }}
            </div>
          </div>

          <!-- SKILL ACTION -->
          <div class="skill-detail-panel__skill-action">

            <!-- AVAILABLE → ACTIVATE -->
            <q-btn
              v-if="selectedNode.data.state === 'available'"
              class="skill-detail-panel__skill-action-button"
              label="Skill aktivieren"
              icon="add_circle"
              no-caps
              unelevated
              @click="toggleSkill(selectedNode.id)"
            />

            <!-- ACTIVE → DEACTIVATE -->
            <q-btn
              v-else-if="selectedNode.data.state === 'active'"
              class="skill-detail-panel__skill-action-button"
              label="Skill deaktivieren"
              icon="remove_circle"
              no-caps
              unelevated
              :disable="!canDeactivateSkill(selectedNode.id)"
              @click="toggleSkill(selectedNode.id)"
            />

            <!-- LOCKED -->
            <div
              v-else-if="selectedNode.data.state === 'locked'"
              class="skill-detail-panel__skill-action-info"
            >
              <q-icon
                name="lock"
                size="18px"
              />

              <span>
                Dieser Skill ist noch gesperrt.
              </span>
            </div>

            <!-- MASTERED -->
            <div
              v-else-if="selectedNode.data.state === 'mastered'"
              class="skill-detail-panel__skill-action-info"
            >
              <q-icon
                name="star"
                size="18px"
              />

              <span>
                Skill gemeistert
              </span>
            </div>

          </div>

          <!-- TRAINING -->
          <div class="skill-detail-panel__field">
            <label>Training</label>

            <!-- Heute bereits getrackt: schneller Reps-Zähler -->
            <div
              v-if="todaySkillEntry"
              class="skill-detail-panel__training"
            >
              <q-btn
                flat
                dense
                no-caps
                class="skill-detail-panel__training-chip"
              >
                {{ todaySkillEntry.count }} Reps
                <q-icon
                  name="expand_more"
                  size="16px"
                  class="q-ml-xs"
                />

                <!-- CounterPopup bringt die ±1-Reihe selbst mit;
                     steps ergänzen nur die Sprünge. -->
                <CounterPopup
                  :value="todaySkillEntry.count"
                  :steps="[5, 10]"
                  :min="1"
                  @update:value="setTodaySkillReps"
                />
              </q-btn>

              <div class="skill-detail-panel__training-meta">
                {{ todaySkillEntry.duration }} s/Rep
                <span v-if="todaySkillEntry.category">
                  · {{ todaySkillEntry.category }}
                </span>
              </div>
            </div>

            <q-btn
              class="skill-detail-panel__training-log"
              icon="fitness_center"
              :label="todaySkillEntry ? 'Weitere Reps loggen' : 'Training loggen'"
              no-caps
              unelevated
              @click="prepareTrackSkill"
            >
              <!-- Menü hängt bewusst am Button: Quasar öffnet es beim Klick. -->
              <q-menu
                v-model="showTrackSkill"
                class="skill-track-menu"
              >
                <div class="skill-track-menu__body">
                  <div class="skill-track-menu__title">
                    Training loggen
                  </div>

                  <div
                    v-if="selectedNode"
                    class="skill-track-menu__subtitle"
                  >
                    {{ selectedNode.data.title }}
                  </div>

                  <q-input
                    v-model="trackSkillForm.title"
                    label="Titel"
                    dense
                    outlined
                    autofocus
                    class="skill-track-menu__field"
                  />

                  <q-input
                    v-model="trackSkillForm.reps"
                    label="Reps *"
                    type="number"
                    dense
                    outlined
                    :min="1"
                    :max="999"
                    class="skill-track-menu__field"
                  />

                  <q-input
                    v-model="trackSkillForm.secondsPerRep"
                    label="Länge pro Rep (Sekunden)"
                    type="number"
                    dense
                    outlined
                    :min="1"
                    :max="60"
                    :disable="Boolean(todaySkillEntry)"
                    class="skill-track-menu__field"
                  />

                  <q-select
                    v-model="trackSkillForm.category"
                    :options="videoCategories"
                    label="Kategorie"
                    dense
                    outlined
                    :disable="Boolean(todaySkillEntry)"
                    class="skill-track-menu__field"
                  />

                  <div
                    v-if="todaySkillEntry"
                    class="skill-track-menu__hint"
                  >
                    Kategorie und Rep-Länge gelten für den heutigen Eintrag.
                  </div>

                  <div class="skill-track-menu__summary">
                    <template v-if="trackSkillValid">
                      {{ trackSkillReps }} ×
                      {{ trackSkillForm.secondsPerRep }} s =
                      {{ formatTrainingDuration(trackSkillTotalSeconds) }}
                    </template>

                    <span
                      v-else
                      class="skill-track-menu__hint"
                    >
                      Reps erforderlich (1–999).
                    </span>
                  </div>

                  <div class="skill-track-menu__actions">
                    <q-btn
                      flat
                      no-caps
                      label="Abbrechen"
                      v-close-popup
                    />

                    <q-btn
                      unelevated
                      no-caps
                      color="primary"
                      label="Tracken"
                      :disable="!trackSkillValid"
                      @click="submitTrackSkill"
                    />
                  </div>
                </div>
              </q-menu>
            </q-btn>
          </div>

          <!-- CONTENT -->
          <div
            v-if="selectedNode.data.content?.length"
            class="skill-detail-panel__content"
          >
            <div class="skill-detail-panel__content-title">
              Inhalte
            </div>

            <div
              v-for="block in selectedNode.data.content"
              :key="block.id"
              class="skill-detail-panel__content-block"
              :class="{'skill-detail-panel__content-block--video': block.type === 'youtube' || block.type === 'video'}"
            >

              <!-- TEXT -->
              <div
                v-if="block.type === 'text'"
                class="skill-detail-panel__text"
              >
                {{ block.content }}
              </div>

              <!-- VIDEO / YOUTUBE -->
              <div
                v-if="(block.type === 'youtube' || block.type === 'video') && (block.videoId || block.youtubeId)"
                class="skill-detail-panel__video"
              >
                <!-- THUMBNAIL -->
                <div
                  v-if="activeSkillVideoId !== block.id"
                  class="skill-detail-panel__video-wrapper"
                >
                  <VideoThumbnail
                    :video="resolveSkillVideo(block.videoId || block.youtubeId)"
                    @play="openSkillVideo(block.id)"
                  />

                  <div class="skill-detail-panel__video-overlay-actions row items-center q-gutter-xs">
                    <q-icon
                      v-if="videoLibraryStore.isLocalVideoAvailable(resolveSkillVideo(block.videoId || block.youtubeId))"
                      class="text-primary skill-video-offline-icon"
                      name="o_offline_pin"
                      size="18px"
                    >
                      <q-tooltip>Offline verfügbar</q-tooltip>
                    </q-icon>

                    <q-btn
                      flat
                      round
                      dense
                      icon="more_vert"
                      class="skill-video-more-btn"
                      @click.stop
                      @pointerdown.stop
                    >
                      <q-menu anchor="bottom right" self="top right">
                        <q-list dense style="min-width: 160px">
                          <q-item
                            clickable
                            v-close-popup
                            @click.stop="trackSkillVideo(resolveSkillVideo(block.videoId || block.youtubeId))"
                          >
                            <q-item-section avatar>
                              <q-icon name="fitness_center" />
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

                <!-- ACTIVE PLAYER -->
                <VideoPlayer
                  v-else
                  :video="resolveSkillVideo(block.videoId || block.youtubeId)"
                  :autoplay="false"
                >
                  <template #top-right>
                    <div class="row items-center q-gutter-xs">
                      <q-icon
                        v-if="videoLibraryStore.isLocalVideoAvailable(resolveSkillVideo(block.videoId || block.youtubeId))"
                        class="text-primary skill-video-offline-icon"
                        name="o_offline_pin"
                        size="18px"
                      >
                        <q-tooltip>Offline verfügbar</q-tooltip>
                      </q-icon>

                      <q-btn
                        flat
                        round
                        dense
                        icon="more_vert"
                        class="skill-video-more-btn"
                        @click.stop
                        @pointerdown.stop
                      >
                        <q-menu anchor="bottom right" self="top right">
                          <q-list dense style="min-width: 160px">
                            <q-item
                              clickable
                              v-close-popup
                              @click.stop="trackSkillVideo(resolveSkillVideo(block.videoId || block.youtubeId))"
                            >
                              <q-item-section avatar>
                                <q-icon name="fitness_center" />
                              </q-item-section>
                              <q-item-section>
                                Track video
                              </q-item-section>
                            </q-item>
                          </q-list>
                        </q-menu>
                      </q-btn>
                    </div>
                  </template>
                </VideoPlayer>
              </div>

            </div>
          </div>

        </template>

        <!-- EDIT MODE -->
        <template v-else>

          <!-- TITLE -->
          <div class="skill-detail-panel__field">
            <label>Titel</label>

            <input
              :value="selectedNode.data.title"
              type="text"
              @input="updateSkill('title', $event.target.value)"
            />
          </div>

          <!-- DESCRIPTION -->
          <div class="skill-detail-panel__field">
            <label>Beschreibung</label>

            <textarea
              :value="selectedNode.data.description"
              rows="4"
              @input="updateSkill('description', $event.target.value)"
            />
          </div>

          <!-- ICON -->
          <div class="skill-detail-panel__field">
            <label>Icon</label>

            <input
              :value="selectedNode.data.icon"
              type="text"
              @input="updateSkill('icon', $event.target.value)"
            />
          </div>

          <!-- BILD (ERSETZT DAS ICON) -->
          <div class="skill-detail-panel__field">
            <label>Bild statt Icon (optional)</label>

            <div
              v-if="selectedNode.data.image"
              class="skill-image-editor__preview-row"
            >
              <img
                class="skill-image-editor__preview"
                :src="selectedNode.data.image"
                alt="Vorschau des Skill-Bildes"
                @error="detailImageError = true"
              >

              <q-btn
                flat
                dense
                no-caps
                icon="delete"
                label="Bild entfernen"
                class="toolbar-btn"
                @click="removeSkillImage"
              />
            </div>

            <div class="skill-image-editor__row">
              <input
                :value="isUploadedSkillImage ? '' : selectedNode.data.image"
                type="text"
                placeholder="Bild-URL einfügen"
                @input="updateSkill('image', $event.target.value.trim())"
              >

              <q-btn
                outline
                dense
                no-caps
                icon="upload"
                label="Hochladen"
                class="toolbar-btn"
                :loading="isUploadingSkillImage"
                @click="triggerSkillImageUpload"
              />
            </div>

            <input
              ref="skillImageInput"
              class="skill-image-editor__file"
              type="file"
              accept="image/*"
              @change="handleSkillImageUpload"
            >

            <div class="skill-detail-panel__hint">
              Ist ein Bild gesetzt, ersetzt es das Icon. Hochgeladene Bilder
              werden automatisch verkleinert.
            </div>
          </div>

          <!-- RARITY -->
          <div class="skill-detail-panel__field">
            <label>Rarity</label>

            <div class="rarity-buttons">
              <button
                type="button"
                class="rarity-button common"
                :class="{ active: selectedNode.data.rarity === 'common' }"
                @click="updateSkill('rarity', 'common')"
              >
                ●
              </button>

              <button
                type="button"
                class="rarity-button uncommon"
                :class="{ active: selectedNode.data.rarity === 'uncommon' }"
                @click="updateSkill('rarity', 'uncommon')"
              >
                ●
              </button>

              <button
                type="button"
                class="rarity-button rare"
                :class="{ active: selectedNode.data.rarity === 'rare' }"
                @click="updateSkill('rarity', 'rare')"
              >
                ●
              </button>

              <button
                type="button"
                class="rarity-button epic"
                :class="{ active: selectedNode.data.rarity === 'epic' }"
                @click="updateSkill('rarity', 'epic')"
              >
                ●
              </button>

              <button
                type="button"
                class="rarity-button legendary"
                :class="{ active: selectedNode.data.rarity === 'legendary' }"
                @click="updateSkill('rarity', 'legendary')"
              >
                ●
              </button>
            </div>
          </div>

          <!-- MASTERY -->
          <div class="skill-detail-panel__field">
            <label>Mastery</label>

            <input
              :value="selectedNode.data.mastery"
              type="range"
              min="0"
              max="1000"
              step="1"
              @input="updateSkill('mastery', Number($event.target.value))"
            />

            <div class="mastery-value">
              {{ selectedNode.data.mastery }} / 1000
            </div>
          </div>

          <!-- STATUS -->
          <div class="skill-detail-panel__field">
            <label>Status</label>

            <select
              :value="selectedNode.data.state"
              @change="updateSkill('state', $event.target.value)"
            >
              <option value="locked">Gesperrt</option>
              <option value="available">Verfügbar</option>
              <option value="active">Aktiv</option>
              <option value="mastered">Gemeistert</option>
            </select>
          </div>

          <!-- CONTENT SETTINGS -->
          <div class="skill-detail-panel__field">
            <q-btn
              class="toolbar-btn"
              icon="settings"
              label="Inhalte bearbeiten"
              @click="showContentSettings = true"
              no-caps
              unelevated
              style="width: 100%"
            />
          </div>

        </template>

        </template>
      </div>
    </div>

    <!-- CONTENT SETTINGS -->
    <q-dialog
      v-model="showContentSettings"
    >
      <SkillContentSettings
        v-if="selectedNode"
        :content="selectedNode.data.content"
        @update="updateSkill('content', $event)"
        @close="showContentSettings = false"
      />
    </q-dialog>

    <!-- LAYOUT CONFIRMATION -->
    <ConfirmDialog
      :visible="showLayoutConfirm"
      @update:visible="showLayoutConfirm = false"
      @onCloseEvent="showLayoutConfirm = false"
      @onOkEvent="confirmLayout"
    >
      <div class="q-pa-md" style="max-width: 360px">
        <div class="text-subtitle1 text-weight-bold q-mb-sm">
          Skilltree automatisch layouten?
        </div>

        <div>
          Alle Nodes werden neu angeordnet. Manuell verschobene Positionen
          gehen dabei verloren.
        </div>
      </div>
    </ConfirmDialog>

  </div>
</template>

<script setup>
// region IMPORTS
import {computed, h, markRaw, onMounted, ref, watch} from 'vue'
import {VueFlow, MarkerType, useVueFlow} from '@vue-flow/core'
import {Controls} from '@vue-flow/controls'
import dagre from '@dagrejs/dagre'

import SkillNode from '@/components/skilltree/SkillNode.vue'
import SkillHeaderNode from '@/components/skilltree/SkillHeaderNode.vue'
import SkillEdge from '@/components/skilltree/SkillEdge.vue'
import SkillContentSettings from '@/components/skilltree/SkillContentSettings.vue'
import ConfirmDialog from '@/components/dialog/ConfirmDialog.vue'
import VideoPlayer from '@/components/VideoPlayer.vue'
import VideoThumbnail from '@/components/VideoThumbnail.vue'

import {energySourcesConnections, energySourcesSkills} from '@/data/skilltree/energysources'
import {danceSkills, danceConnections} from '@/data/skilltree/dance'
// import {acrobaticsSkills, acrobaticsConnections} from '@/data/skilltree/acrobatics'
// import {breathworkConnections, breathworkSkills} from '@/data/skilltree/breathwork'
import {
  martialArtsConnections,
  martialArtsSkills,
  martialArtsVersion
} from '@/data/skilltree/martialarts'
import {
  calisthenicsConnections,
  calisthenicsSkills,
  calisthenicsVersion
} from "@/data/skilltree/calisthenics";
import {
  strengthConnections,
  strengthSkills,
  strengthVersion
} from "@/data/skilltree/strength";

import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'

import {useStoreVideoLibrary} from "@/stores/workout/storeVideoLibrary";
import {useStoreWorkoutStatistics} from '@/stores/workout/storeWorkoutStatistics';
import {dataVideoLibrary} from '@/data/workout/dataVideoLibrary'
import {extractYouTubeId} from '@/utils/youtube'
import {readImageFileAsDataUrl} from '@/utils/imageUtils'
import {getLocalDateKey} from '@/utils/dateUtils'
import {videoCategories} from '@/data/workout/videoCategories'
import CounterPopup from '@/components/RLG/modules/assets/CounterPopup.vue'
import {Notify} from 'quasar'
// endregion

// region VARIABLES

// STORES
const skillTreeSettingsStore = useSkillTreeSettingsStore()
const skillTreeStore = useSkillTreeStore()
const videoLibraryStore = useStoreVideoLibrary()
const workoutStatisticsStore = useStoreWorkoutStatistics()

// SKILL TREES
const activeSkillTreeId = computed({
  get: () => skillTreeSettingsStore.activeSkillTreeId,
  set: value => {
    skillTreeSettingsStore.activeSkillTreeId = value
  }
})

const skillTrees = {
  energysources: {
    title: 'Energy Sources',
    skills: energySourcesSkills,
    connections: energySourcesConnections,
  },

  dance: {
    title: 'Dance',
    skills: danceSkills,
    connections: danceConnections
  },

  // acrobatics: {
  //   title: 'Akrobatik',
  //   skills: acrobaticsSkills,
  //   connections: acrobaticsConnections
  // },
  //
  // breathwork: {
  //   title: 'Breathwork',
  //   skills: breathworkSkills,
  //   connections: breathworkConnections
  // },

  calisthenics: {
    title: 'Calisthenics',
    version: calisthenicsVersion,
    skills: calisthenicsSkills,
    connections: calisthenicsConnections
  },

  martialarts: {
    title: 'Martial Arts',
    version: martialArtsVersion,
    skills: martialArtsSkills,
    connections: martialArtsConnections
  },

  strength: {
    title: 'Strength',
    version: strengthVersion,
    skills: strengthSkills,
    connections: strengthConnections
  }
}

// DESIGN SETTINGS
const skillTreeDesigns = {
  // WICHTIG: Der Key muss dem `id`-Wert (= gespeicherter store-Wert) entsprechen,
  // sonst liefert `skillTreeDesigns[store.design]` undefined.
  modern: {
    id: 'modern',
    name: 'Modern',
    masteryStyle: 'standard',
    orbStyle: 'default'
  },

  fantasy: {
    id: 'fantasy',
    name: 'Fantasy',
    masteryStyle: 'standard',
    orbStyle: 'gem'
  },

  arcane: {
    id: 'arcane',
    name: 'Arcane',
    masteryStyle: 'standard',
    orbStyle: 'crystal'
  },

  arcaneglow: {
    id: 'arcaneglow',
    name: 'Arcane Glow',
    masteryStyle: 'arcane',
    orbStyle: 'crystal'
    // TODO: orbStyle: 'sun'
  }
}

const showSettings = ref(false)
const showLayoutConfirm = ref(false)

// DETAIL PANEL
const selectedNode = ref(null)
const detailEditMode = ref(false)
const showContentSettings = ref(false)
const activeSkillVideoId = ref(null)

// BILD IM DETAIL-PANEL
const detailImageError = ref(false)
const skillImageInput = ref(null)
const isUploadingSkillImage = ref(false)

// SKILL-TRACKING (Reps in die Workout-Statistik)
const showTrackSkill = ref(false)
const trackSkillForm = ref({
  title: '',
  reps: '',
  secondsPerRep: 5,
  category: ''
})

// SKILL TREE DATA
const nodes = ref([])
const edges = ref([])

// Tree, zu dem `nodes`/`edges` aktuell gehören. Speichern richtet sich
// bewusst nach DIESEM Wert, nicht nach der Auswahl im Dropdown – so kann
// ein Wechsel niemals den einen Tree unter dem anderen Key ablegen.
const loadedTreeId = ref(null)

// Heutiger Statistik-Eintrag des ausgewählten Skills. Es gibt bewusst
// genau einen pro Skill und Tag; weitere Logs addieren die Reps.
const todaySkillEntry = computed(() => {
  if (!selectedNode.value || selectedNode.value.type === 'header') {
    return null
  }

  const entries =
    workoutStatisticsStore.statistics[getLocalDateKey()] ?? []

  return entries.find(
    entry =>
      entry.type === 'skill' &&
      entry.skillRef?.treeId === loadedTreeId.value &&
      entry.skillRef?.nodeId === selectedNode.value.id
  ) ?? null
})

const trackSkillReps = computed(
  () => Number(trackSkillForm.value.reps)
)

const trackSkillTotalSeconds = computed(
  () =>
    (trackSkillReps.value || 0) *
    (Number(trackSkillForm.value.secondsPerRep) || 0)
)

const trackSkillValid = computed(() => {
  const reps = trackSkillReps.value
  const secondsPerRep = Number(trackSkillForm.value.secondsPerRep)

  return (
    Number.isInteger(reps) && reps >= 1 && reps <= 999 &&
    Number.isInteger(secondsPerRep) &&
    secondsPerRep >= 1 && secondsPerRep <= 60 &&
    Boolean(trackSkillForm.value.category)
  )
})

// VUE FLOW
const vueFlow = ref(null)
const {getViewport, setViewport, onNodesInitialized} = useVueFlow()

// NODE-POSITIONEN
//
// Unsere Node-Position ist der MITTELPUNKT des Nodes.
// Vue Flow erwartet jedoch die obere linke Ecke.
//
// Deshalb rechnen wir beim Rendern Mittelpunkt → Ecke (flowNodes)
// und beim Draggen Ecke → Mittelpunkt zurück (handleNodesChange).
//
// nodeDimensions hält die tatsächlich von Vue Flow gemessenen
// Node-Größen. Vor der ersten Messung nutzen wir DEFAULT_NODE_SIZE.
const nodeDimensions = ref({})

const DEFAULT_NODE_SIZE = {
  width: 200,
  height: 150
}

// Maximale Mastery eines Skills (= 100 %). Ab hier wird ein aktiver Skill
// automatisch gemeistert.
const MASTERY_MAX = 1000

const minZoom = 0.1
const maxZoom = 8
const pinchZoomFactor = 4

// HYDRATION
const isHydrating = ref(false)

// MOBILE DETAIL SHEET
const mobileSheetHeight = ref(55)
const isMobileSheetDragging = ref(false)

let mobileSheetStartY = 0
let mobileSheetStartHeight = 55

const mobileSheetSnapPoints = [25, 55, 90]

// NODE / EDGE TYPES
// Fallback: Ein veralteter/ unbekannter design-Wert im Store darf das
// Node-Rendering nicht crashen (design.masteryStyle → undefined).
function resolveDesign() {
  return (
    skillTreeDesigns[skillTreeSettingsStore.design] ||
    skillTreeDesigns.arcane
  )
}

function SkillNodeWithDesign(props) {
  return h(SkillNode, {
    ...props,
    design: resolveDesign(),
    masteryShine: skillTreeSettingsStore.masteryShine,
    coverLayout: skillTreeSettingsStore.coverLayout,
    onSkillOrbClick: () => toggleSkill(props.data.id)
  })
}

const nodeTypes = {
  skill: SkillNodeWithDesign,
  header: markRaw(SkillHeaderNode)
}

const edgeTypes = {
  skill: markRaw(SkillEdge)
}

// endregion

// region COMPUTED

const rarityLabel = computed(() => {
  const labels = {
    common: 'Common',
    uncommon: 'Uncommon',
    rare: 'Rare',
    epic: 'Epic',
    legendary: 'Legendary'
  }

  return labels[selectedNode.value?.data.rarity] || ''
})

const isHeaderNode = computed(() => {
  return selectedNode.value?.type === 'header'
})

// Bild hat Vorrang vor dem Icon. Schlägt das Laden fehl, greift wieder
// das Icon (z. B. bei einer ungültigen Bild-URL).
const selectedNodeImage = computed(() => {
  if (detailImageError.value) {
    return ''
  }

  return selectedNode.value?.data.image || ''
})

const isUploadedSkillImage = computed(() => {
  const image = selectedNode.value?.data.image

  return typeof image === 'string' && image.startsWith('data:')
})

// Fehlerzustand zurücksetzen, sobald ein anderer Node oder ein neues Bild
// angezeigt wird.
watch(
  () => `${selectedNode.value?.id ?? ''}|${selectedNode.value?.data.image ?? ''}`,
  () => {
    detailImageError.value = false
  }
)

// Mastery darf nur bei aktiven oder gemeisterten Skills geändert werden.
// Einmal gesetzte Werte bleiben erhalten, auch wenn ein Skill nicht aktiv ist.
const canEditMastery = computed(() => {
  return ['active', 'mastered'].includes(
    selectedNode.value?.data.state
  )
})

const stateLabel = computed(() => {
  const labels = {
    locked: 'Gesperrt',
    available: 'Verfügbar',
    active: 'Aktiv',
    mastered: 'Gemeistert'
  }

  return labels[selectedNode.value?.data.state] || ''
})

// Bei einem Design-Wechsel kurzzeitig ALLE Nodes rendern, damit auch die
// außerhalb des Viewports neu vermessen werden (nodeDimensions) und danach
// korrekt positioniert sind. Danach wieder Viewport-Culling aktivieren.
const renderAllNodes = ref(false)

// Vue-Flow-Nodes: Mittelpunkt (unsere Position) → obere linke Ecke.
const flowNodes = computed(() => {
  return nodes.value.map(node => {
    const size = nodeDimensions.value[node.id] || DEFAULT_NODE_SIZE

    return {
      ...node,
      position: {
        x: node.position.x - size.width / 2,
        y: node.position.y - size.height / 2
      }
    }
  })
})

// endregion

// region LIFECYCLE HOOKS

// Gemessene Node-Größen übernehmen, sobald Vue Flow die Nodes initialisiert
// hat. Das korrigiert die anfängliche Positionierung (DEFAULT_NODE_SIZE).
onNodesInitialized(initializedNodes => {
  const sizes = {
    ...nodeDimensions.value
  }

  initializedNodes.forEach(node => {
    if (node.dimensions) {
      sizes[node.id] = {
        width: node.dimensions.width,
        height: node.dimensions.height
      }
    }
  })

  nodeDimensions.value = sizes
})

onMounted(async () => {
  isHydrating.value = true

  try {
    // Beide Stores kommen asynchron aus dem Storage. Erst warten, dann
    // den zuletzt aktiven Tree laden – sonst steht beim Start noch der
    // Default ('energysources') und die Seeds überschreiben den
    // gespeicherten Stand.
    await Promise.all([
      skillTreeSettingsStore.loadStore(),
      skillTreeStore.loadStore()
    ])

    // Alte Cross-Tree-Kopien (siehe isForeignTreeState) einmal aufräumen,
    // bevor irgendein Tree angezeigt wird.
    repairForeignSkillTrees()

    // Falls der gespeicherte Tree nicht mehr existiert (z. B. entfernt),
    // auf den ersten verfügbaren Tree zurückfallen.
    const initialTreeId = skillTrees[activeSkillTreeId.value]
      ? activeSkillTreeId.value
      : Object.keys(skillTrees)[0]

    activeSkillTreeId.value = initialTreeId

    loadSkillTree(initialTreeId)
  } finally {
    isHydrating.value = false
  }
})

// endregion

// region WATCHERS

// Persist skill tree state automatically.
watch(
  [nodes, edges],
  () => {
    saveSkillTree()
  },
  {
    deep: true
  }
)

// Persist general skill tree settings.
watch(
  () => skillTreeSettingsStore.$state,
  () => {
    skillTreeSettingsStore.saveStore()
  },
  {
    deep: true
  }
)

// Design-Wechsel: Ein anderes Design bzw. das Cover-Layout verändert die
// Node-Größen (Border, Ornamente, Bildfläche). Mit Viewport-Culling
// (onlyRenderVisibleElements) wären die Nodes außerhalb des Sichtbereichs
// nicht gemountet und würden mit veralteten Maßen positioniert. Deshalb
// beim Wechsel kurzzeitig alle Nodes rendern, neu vermessen lassen und
// danach wieder culling aktivieren.
let designRenderTimer = null

watch(
  () => `${skillTreeSettingsStore.design}|${skillTreeSettingsStore.coverLayout}`,
  () => {
    renderAllNodes.value = true

    clearTimeout(designRenderTimer)

    designRenderTimer = setTimeout(() => {
      renderAllNodes.value = false
    }, 600)
  }
)

// endregion

// region FUNCTIONS

// region SKILL TREE

function loadSkillTree(skillTreeId) {
  const skillTree = skillTrees[skillTreeId]

  if (!skillTree) {
    return
  }

  const savedState = skillTreeStore.getSkillTree(skillTreeId)

  // Reparatur nach dem früheren Mount-Race: dort konnte der Inhalt des
  // Energy-Trees unter einem anderen Tree (z. B. Strength oder Dance)
  // gespeichert werden. Siehe isForeignTreeState.
  const stateIsForeign = dropForeignState(skillTreeId, savedState)

  if (savedState && !stateIsForeign) {
    nodes.value = JSON.parse(JSON.stringify(savedState.nodes))
    edges.value = JSON.parse(JSON.stringify(savedState.edges))
  } else {
    nodes.value = createNodes(skillTree.skills)
    edges.value = createEdges(skillTree.connections)
  }

  // Erst NACH dem Setzen der Daten umschalten: Der Save-Watcher läuft
  // asynchron und speichert damit garantiert unter dem geladenen Tree.
  loadedTreeId.value = skillTreeId

  // States mit den Prerequisites abgleichen, damit migrierte oder
  // unter älteren Regeln entstandene Stände sofort konsistent sind.
  updateSkillAvailability()
}

/**
 * Enthält ein gespeicherter Stand Nodes aus einem ANDEREN Skilltree?
 *
 * Sicher, weil die Seed-IDs aller Trees app-weit eindeutig sind: Ein
 * echter Stand kann niemals einen Seed-Node eines fremden Trees
 * enthalten. Solche Nodes sind immer eine Kopie des falschen Trees.
 *
 * @param {{nodes?: Array}} savedState Gespeicherter Tree-Stand
 * @param {string} skillTreeId ID des erwarteten Trees
 * @returns {boolean}
 */
function isForeignTreeState(savedState, skillTreeId) {
  const nodeIds = new Set(
    (savedState?.nodes ?? []).map(node => node.id)
  )

  if (nodeIds.size === 0) {
    return false
  }

  return Object.entries(skillTrees).some(
    ([otherId, otherTree]) =>
      otherId !== skillTreeId &&
      otherTree.skills.some(skill => nodeIds.has(skill.id))
  )
}

/**
 * Entfernt einen gespeicherten Stand, wenn er zu einem anderen Tree
 * gehört. Danach greifen beim nächsten Laden die Seeds.
 *
 * @param {string} skillTreeId ID des erwarteten Trees
 * @param {{nodes?: Array}|null} savedState Gespeicherter Stand
 * @returns {boolean} true, wenn der Stand verworfen wurde
 */
function dropForeignState(skillTreeId, savedState) {
  if (!savedState || !isForeignTreeState(savedState, skillTreeId)) {
    return false
  }

  console.warn(
    `[Skilltree] Gespeicherter Stand von "${skillTreeId}" gehört zu ` +
    'einem anderen Tree und wird durch die Seeds ersetzt.'
  )

  skillTreeStore.resetSkillTree(skillTreeId)

  return true
}

/**
 * Prüft ALLE gespeicherten Trees auf Cross-Tree-Kopien und räumt sie
 * auf. Wird beim Öffnen der Seite aufgerufen.
 */
function repairForeignSkillTrees() {
  Object.keys(skillTrees).forEach(skillTreeId => {
    dropForeignState(
      skillTreeId,
      skillTreeStore.getSkillTree(skillTreeId)
    )
  })
}

function saveSkillTree() {
  if (isHydrating.value) {
    return
  }

  const skillTreeId = loadedTreeId.value
  const skillTree = skillTrees[skillTreeId]

  if (!skillTree) {
    return
  }

  // Letzte Sicherung: Niemals Nodes eines fremden Trees unter diesem
  // Key speichern. Selbst wenn an anderer Stelle ein Fehler passiert,
  // kann so kein anderer Skilltree überschrieben werden.
  if (isForeignTreeState({nodes: nodes.value}, skillTreeId)) {
    console.error(
      `[Skilltree] Speichern für "${skillTreeId}" abgebrochen: ` +
      'Die Nodes gehören zu einem anderen Tree.'
    )

    return
  }

  skillTreeStore.saveSkillTree(
    skillTreeId,
    nodes.value,
    edges.value,
    skillTree.version || 1
  )
}

function switchSkillTree(skillTreeId) {
  if (!skillTrees[skillTreeId]) {
    return
  }

  isHydrating.value = true

  activeSkillTreeId.value = skillTreeId

  loadSkillTree(skillTreeId)

  selectedNode.value = null
  detailEditMode.value = false
  activeSkillVideoId.value = null
  showContentSettings.value = false
  mobileSheetHeight.value = 55

  isHydrating.value = false
}

// endregion

// region SKILL ACTIONS

function toggleSkill(nodeId) {
  const node = nodes.value.find(
    node => node.id === nodeId
  )

  if (!node) {
    return
  }

  // AVAILABLE → ACTIVE
  if (node.data.state === 'available') {
    nodes.value = nodes.value.map(node =>
      node.id === nodeId
        ? {
          ...node,
          data: {
            ...node.data,
            state: 'active'
          }
        }
        : node
    )

    updateSkillAvailability()
    refreshSelectedNode()
  }

  // ACTIVE → AVAILABLE
  else if (
    node.data.state === 'active' &&
    canDeactivateSkill(nodeId)
  ) {
    nodes.value = nodes.value.map(node =>
      node.id === nodeId
        ? {
          ...node,
          data: {
            ...node.data,
            state: 'available'
          }
        }
        : node
    )

    updateSkillAvailability()
    refreshSelectedNode()
  }
}

function addSkill() {
  const id = crypto.randomUUID()

  const newSkill = {
    id,
    title: 'Neuer Skill',
    icon: '✨',
    description: 'Beschreibung des neuen Skills.',
    rarity: 'common',
    mastery: 0,
    state: 'available',
    position: {
      x: 300 + nodes.value.length * 30,
      y: 100 + nodes.value.length * 30
    },
    content: []
  }

  const newNode = {
    id: newSkill.id,
    type: 'skill',
    position: newSkill.position,
    data: newSkill
  }

  nodes.value = [
    ...nodes.value,
    newNode
  ]

  selectedNode.value = newNode
}

function updateSkill(property, value) {
  if (!selectedNode.value) {
    return
  }

  const selectedId = selectedNode.value.id

  nodes.value = nodes.value.map(node => {
    if (node.id !== selectedId) {
      return node
    }

    return {
      ...node,
      data: {
        ...node.data,
        [property]: value
      }
    }
  })

  // Mastery/State können die Verfügbarkeit bzw. die Meisterung verändern
  // (z. B. aktiver Skill erreicht 100% Mastery → gemeistert).
  if (['mastery', 'state'].includes(property)) {
    updateSkillAvailability()
  }

  selectedNode.value = nodes.value.find(
    node => node.id === selectedId
  )
}

function triggerSkillImageUpload() {
  skillImageInput.value?.click()
}

function removeSkillImage() {
  updateSkill('image', '')
  detailImageError.value = false

  if (skillImageInput.value) {
    skillImageInput.value.value = ''
  }
}

async function handleSkillImageUpload(event) {
  const file = event.target.files?.[0]

  if (!file) {
    return
  }

  const targetNodeId = selectedNode.value?.id

  isUploadingSkillImage.value = true

  try {
    const dataUrl = await readImageFileAsDataUrl(file)

    // Während des Verkleinerns kann ein anderer Node ausgewählt worden
    // sein – dann das Bild nicht am falschen Node landen lassen.
    if (selectedNode.value?.id !== targetNodeId) {
      return
    }

    updateSkill('image', dataUrl)
    detailImageError.value = false

    Notify.create({
      type: 'positive',
      message: 'Bild übernommen.'
    })
  } catch (error) {
    Notify.create({
      type: 'negative',
      message: error?.message || 'Das Bild konnte nicht übernommen werden.'
    })
  } finally {
    isUploadingSkillImage.value = false

    // Auswahl zurücksetzen, damit dieselbe Datei erneut gewählt werden kann.
    event.target.value = ''
  }
}

// endregion

// region NODE / EDGE ACTIONS

function handleNodesChange(changes) {
  changes.forEach(change => {
    // Geänderte Node-Größe übernehmen (z. B. nach Titel-/Content-Änderung).
    // Der Mittelpunkt bleibt dabei unverändert; flowNodes positioniert neu.
    if (change.type === 'dimensions' && change.dimensions) {
      const current = nodeDimensions.value[change.id]

      if (
        current &&
        current.width === change.dimensions.width &&
        current.height === change.dimensions.height
      ) {
        return
      }

      nodeDimensions.value = {
        ...nodeDimensions.value,
        [change.id]: {
          width: change.dimensions.width,
          height: change.dimensions.height
        }
      }

      // Während eines Design-Wechsels (alle Nodes gerendert) den Culling-
      // Timer zurücksetzen, damit erst nach der letzten Messung wieder
      // gecullt wird.
      if (renderAllNodes.value) {
        clearTimeout(designRenderTimer)

        designRenderTimer = setTimeout(() => {
          renderAllNodes.value = false
        }, 300)
      }

      return
    }

    if (change.type !== 'position' || !change.position) {
      return
    }

    // Vue Flow liefert die obere linke Ecke – wir speichern den Mittelpunkt.
    const size = nodeDimensions.value[change.id] || DEFAULT_NODE_SIZE

    nodes.value = nodes.value.map(node => {
      if (node.id !== change.id) {
        return node
      }

      return {
        ...node,
        position: {
          x: change.position.x + size.width / 2,
          y: change.position.y + size.height / 2
        }
      }
    })
  })
}

function handleConnect(connection) {
  edges.value = [
    ...edges.value,
    {
      id: `edge-${connection.source}-${connection.target}-${Date.now()}`,
      type: 'skill',
      source: connection.source,
      target: connection.target,
      data: {
        type: 'related'
      }
    }
  ]
}

// Mastery in 5er-Schritten direkt im View-Mode ändern
function changeMastery(amount) {
  if (!selectedNode.value || !canEditMastery.value) {
    return
  }

  const current = Number(selectedNode.value.data.mastery) || 0

  const next = Math.max(
    0,
    Math.min(MASTERY_MAX, current + amount)
  )

  updateSkill('mastery', next)
}

// endregion

// region LAYOUT

function confirmLayout() {
  showLayoutConfirm.value = false
  layoutNodes()
}

function layoutNodes() {
  const graph = new dagre.graphlib.Graph()

  graph.setDefaultEdgeLabel(() => ({}))

  const spacing = skillTreeSettingsStore.layoutSpacing === 'wide'
    ? {
      nodesep: 140,
      ranksep: 180
    }
    : {
      nodesep: 60,
      ranksep: 100
    }

  graph.setGraph({
    rankdir: 'TB',
    ...spacing
  })

  nodes.value.forEach(node => {
    const size = nodeDimensions.value[node.id] || DEFAULT_NODE_SIZE

    graph.setNode(node.id, {
      width: size.width,
      height: size.height
    })
  })

  edges.value.forEach(edge => {
    graph.setEdge(edge.source, edge.target)
  })

  dagre.layout(graph)

  const startPositions = new Map(
    nodes.value.map(node => [
      node.id,
      {...node.position}
    ])
  )

  const targetPositions = new Map(
    nodes.value.map(node => {
      const position = graph.node(node.id)

      // Dagre liefert bereits den Mittelpunkt – genau unsere Semantik.
      return [
        node.id,
        {
          x: position.x,
          y: position.y
        }
      ]
    })
  )

  const startTime = performance.now()
  const duration = 1200

  function animate(now) {
    const progress = Math.min(
      (now - startTime) / duration,
      1
    )

    const eased = 1 - Math.pow(1 - progress, 3)

    nodes.value = nodes.value.map(node => {
      const start = startPositions.get(node.id)
      const target = targetPositions.get(node.id)

      return {
        ...node,
        position: {
          x: start.x + (target.x - start.x) * eased,
          y: start.y + (target.y - start.y) * eased
        }
      }
    })

    if (progress < 1) {
      requestAnimationFrame(animate)
    }
  }

  requestAnimationFrame(animate)
}

// endregion

// region DETAIL PANEL

function handleNodeClick({node}) {
  selectedNode.value = node
  detailEditMode.value = false
  mobileSheetHeight.value = 55
  activeSkillVideoId.value = null
}

function onPaneClick() {
  selectedNode.value = null
  detailEditMode.value = false
  activeSkillVideoId.value = null
  showContentSettings.value = false
  mobileSheetHeight.value = 55
}

function openSkillVideo(videoId) {
  activeSkillVideoId.value = videoId
}

// region SKILL TRACKING

/**
 * Füllt das Tracking-Menü vor. Öffnen übernimmt Quasar (q-menu im Button).
 */
function prepareTrackSkill() {
  if (!selectedNode.value || selectedNode.value.type === 'header') {
    return
  }

  const entry = todaySkillEntry.value

  trackSkillForm.value = {
    title: entry?.name ?? selectedNode.value.data.title ?? '',
    reps: '',
    // Bestehender Tageseintrag gibt Kategorie und Rep-Länge vor, damit
    // die Zeitrechnung des Eintrags eindeutig bleibt.
    secondsPerRep: entry?.duration ?? 5,
    category:
      entry?.category ??
      skillTreeSettingsStore.lastTrainingCategory ??
      videoCategories[0]
  }
}

function submitTrackSkill() {
  if (!trackSkillValid.value || !selectedNode.value) {
    return
  }

  const reps = trackSkillReps.value
  const secondsPerRep = Number(trackSkillForm.value.secondsPerRep)
  const category = trackSkillForm.value.category
  const title =
    trackSkillForm.value.title.trim() || selectedNode.value.data.title

  workoutStatisticsStore.trackSkill({
    name: title,
    category,
    reps,
    secondsPerRep,
    skillRef: {
      treeId: loadedTreeId.value,
      nodeId: selectedNode.value.id
    }
  })

  skillTreeSettingsStore.lastTrainingCategory = category

  showTrackSkill.value = false

  Notify.create({
    type: 'positive',
    message:
      `${title}: ${reps} Reps getrackt ` +
      `(${formatTrainingDuration(trackSkillTotalSeconds.value)}).`
  })
}

function setTodaySkillReps(value) {
  const entry = todaySkillEntry.value

  if (!entry) {
    return
  }

  workoutStatisticsStore.setEntryCount(
    getLocalDateKey(),
    entry.id,
    value
  )
}

function formatTrainingDuration(seconds) {
  const total = Math.max(0, Math.round(Number(seconds) || 0))
  const minutes = Math.floor(total / 60)
  const rest = total % 60

  return `${minutes}:${String(rest).padStart(2, '0')}`
}

// endregion SKILL TRACKING

function resolveSkillVideo(idOrBlock) {
  if (!idOrBlock) {
    return null
  }

  const videoKey = typeof idOrBlock === 'object'
    ? (idOrBlock.videoId || idOrBlock.youtubeId || idOrBlock.id)
    : idOrBlock

  if (!videoKey) {
    return null
  }

  // 1. Suche nach Video-ID (UUID) im VideoLibrary Store
  let libraryVideo = videoLibraryStore.videos.find(
    video => video.id === videoKey
  )

  // 2. Fallback: Suche in statischer dataVideoLibrary
  if (!libraryVideo) {
    libraryVideo = dataVideoLibrary.find(
      video => video.id === videoKey
    )
  }

  // 3. Fallback: Suche nach YouTube-ID / extrahierter ID im Store oder Datensatz
  if (!libraryVideo) {
    const normalizedYoutubeId = extractYouTubeId(videoKey)
    if (normalizedYoutubeId) {
      libraryVideo = videoLibraryStore.videos.find(video => {
        return extractYouTubeId(video.youtubeId) === normalizedYoutubeId
      }) || dataVideoLibrary.find(video => {
        return extractYouTubeId(video.youtubeId) === normalizedYoutubeId
      })
    }
  }

  if (libraryVideo) {
    return {
      ...libraryVideo,
      youtubeId: libraryVideo.youtubeId || extractYouTubeId(videoKey) || videoKey
    }
  }

  console.warn(
    `[Skilltree] Video nicht in der Video-Library gefunden: ${videoKey}`
  )

  const extracted = extractYouTubeId(videoKey)
  if (extracted) {
    return {
      id: videoKey,
      youtubeId: extracted
    }
  }

  return null
}

function trackSkillVideo(video) {
  if (!video) {
    Notify.create({
      type: 'warning',
      message: 'Kein Video zum Tracken gefunden.'
    })
    return
  }

  workoutStatisticsStore.trackVideo(video)

  const videoTitle = video.name && video.name !== '-' ? video.name : (video.originalTitle && video.originalTitle !== '-' ? video.originalTitle : 'Video')
  Notify.create({
    type: 'positive',
    message: `${videoTitle} getrackt.`
  })
}

// endregion

// region MOBILE SHEET

function startMobileSheetDrag(event) {
  if (window.innerWidth > 600) {
    return
  }

  isMobileSheetDragging.value = true

  mobileSheetStartY = event.clientY
  mobileSheetStartHeight = mobileSheetHeight.value

  event.currentTarget.setPointerCapture(event.pointerId)
}

function handleMobileSheetDrag(event) {
  if (!isMobileSheetDragging.value) {
    return
  }

  const viewportHeight = window.innerHeight
  const deltaY = event.clientY - mobileSheetStartY

  // Moving upwards increases the sheet height.
  const deltaHeight = -(deltaY / viewportHeight) * 100

  mobileSheetHeight.value = Math.max(
    20,
    Math.min(
      92,
      mobileSheetStartHeight + deltaHeight
    )
  )
}

function endMobileSheetDrag() {
  if (!isMobileSheetDragging.value) {
    return
  }

  isMobileSheetDragging.value = false

  const currentHeight = mobileSheetHeight.value

  mobileSheetHeight.value = mobileSheetSnapPoints.reduce(
    (closest, point) => {
      return Math.abs(point - currentHeight) <
      Math.abs(closest - currentHeight)
        ? point
        : closest
    }
  )
}

// endregion

// region ZOOM

function handlePinchZoom(event) {
  if (!event.ctrlKey) {
    return
  }

  event.preventDefault()

  const viewport = getViewport()

  const factor = Math.pow(
    2,
    -event.deltaY * 0.002 * pinchZoomFactor
  )

  const zoom = Math.max(
    minZoom,
    Math.min(
      maxZoom,
      viewport.zoom * factor
    )
  )

  const rect = event.currentTarget.getBoundingClientRect()

  const mouseX = event.clientX - rect.left
  const mouseY = event.clientY - rect.top

  const flowX = (mouseX - viewport.x) / viewport.zoom
  const flowY = (mouseY - viewport.y) / viewport.zoom

  setViewport({
    x: mouseX - flowX * zoom,
    y: mouseY - flowY * zoom,
    zoom
  })
}

// endregion

// endregion FUNCTIONS

// region HELPER FUNCTIONS
function refreshSelectedNode() {
  if (!selectedNode.value) {
    return
  }

  selectedNode.value = nodes.value.find(
    node => node.id === selectedNode.value.id
  ) || null
}

function createNodes(skills) {
  return skills.map(skill => ({
    id: skill.id,
    // Seed-Einträge mit type: 'header' werden als Header-Node angelegt.
    type: skill.type === 'header' ? 'header' : 'skill',
    position: {
      ...skill.position
    },
    data: {
      ...skill
    }
  }))
}

function createEdges(connections) {
  return connections.map(connection => {
    const edge = {
      id: connection.id,
      type: 'skill',
      source: connection.source,
      target: connection.target,
      data: {
        type: connection.type
      }
    }

    if (connection.type === 'prerequisite') {
      edge.markerEnd = {
        type: MarkerType.ArrowClosed,
        color: '#7C3AED'
      }
    }

    if (connection.type === 'recommended') {
      edge.markerEnd = {
        type: MarkerType.ArrowClosed,
        color: '#0891B2'
      }
    }

    return edge
  })
}

function areSkillPrerequisitesActive(nodeId) {
  const prerequisites = edges.value.filter(edge =>
    edge.target === nodeId &&
    edge.data?.type === 'prerequisite'
  )

  // Skills without prerequisites can always be activated.
  if (!prerequisites.length) {
    return true
  }

  // Every prerequisite must currently be active or mastered.
  return prerequisites.every(edge => {
    const prerequisiteNode = nodes.value.find(
      node => node.id === edge.source
    )

    // HEADER: transparent – zählen seine eigenen Prerequisites.
    if (prerequisiteNode?.type === 'header') {
      return areSkillPrerequisitesActive(prerequisiteNode.id)
    }

    return ['active', 'mastered'].includes(
      prerequisiteNode?.data.state
    )
  })
}

function updateSkillAvailability() {
  nodes.value = nodes.value.map(node => {
    // Header haben keinen Fortschritt, werden aber – wie Skills – als
    // "disabled" markiert, wenn ihre eigenen Voraussetzungen (transparent
    // durch Header hindurch) nicht erfüllt sind.
    if (node.type === 'header') {
      return {
        ...node,
        data: {
          ...node.data,
          state: areSkillPrerequisitesActive(node.id)
            ? 'available'
            : 'locked'
        }
      }
    }

    // Einmal gemeistert bleibt gemeistert (Meilenstein, endgültig).
    if (node.data.state === 'mastered') {
      return node
    }

    // Aus aktiven Skills mit voller Mastery werden gemeisterte Skills.
    if (
      node.data.state === 'active' &&
      Number(node.data.mastery) >= MASTERY_MAX
    ) {
      return {
        ...node,
        data: {
          ...node.data,
          state: 'mastered'
        }
      }
    }

    // Active Skills werden nie automatisch zurückgesetzt.
    if (node.data.state === 'active') {
      return node
    }

    return {
      ...node,
      data: {
        ...node.data,
        state: areSkillPrerequisitesActive(node.id)
          ? 'available'
          : 'locked'
      }
    }
  })
}

function canDeactivateSkill(nodeId) {
  return !edges.value.some(edge => {
    if (
      edge.source !== nodeId ||
      edge.data?.type !== 'prerequisite'
    ) {
      return false
    }

    const dependentNode = nodes.value.find(
      node => node.id === edge.target
    )

    // HEADER: selbst nie aktiv – schau weiter nach unten.
    if (dependentNode?.type === 'header') {
      return !canDeactivateSkill(dependentNode.id)
    }

    return ['active', 'mastered'].includes(
      dependentNode?.data.state
    )
  })
}

// endregion HELPER FUNCTIONS
</script>

<style>
@import '@vue-flow/core/dist/style.css';
@import '@vue-flow/core/dist/theme-default.css';
</style>

<style scoped lang="scss">
.skill-tree {
  position: relative;
  width: 100%;
  height: 100%;
}

// SKILL DETAIL PANEL
.skill-detail-panel {
  position: absolute;
  top: 24px;
  right: 24px;
  z-index: 1000;

  width: 360px;
  max-height: calc(100% - 48px);
  overflow-y: auto;
  padding: 20px;

  background: white;

  border: 2px solid var(--skill-detail-rarity-color);

  border-radius: 16px;

  box-shadow: var(--skill-detail-glow),
  0 8px 30px rgba(0, 0, 0, 0.15);

  color: #222;

  transition: border-color 0.2s ease,
  box-shadow 0.2s ease;
}

// RARITY CORNERS
.skill-detail-panel__corner {
  position: absolute;
  z-index: 2;

  width: 32px;
  height: 32px;

  pointer-events: none;

  opacity: var(--skill-node-decoration-opacity);

  &--tl {
    top: -2px;
    left: -2px;

    background: linear-gradient(
      to right,
      var(--skill-detail-rarity-color) 4px,
      transparent 32px
    ) left top / 100% 4px no-repeat,
    linear-gradient(
      to bottom,
      var(--skill-detail-rarity-color) 4px,
      transparent 32px
    ) left top / 4px 100% no-repeat;
  }

  &--tr {
    top: -2px;
    right: -2px;

    background: linear-gradient(
      to left,
      var(--skill-detail-rarity-color) 4px,
      transparent 32px
    ) right top / 100% 4px no-repeat,
    linear-gradient(
      to bottom,
      var(--skill-detail-rarity-color) 4px,
      transparent 32px
    ) right top / 4px 100% no-repeat;
  }

  &--bl {
    bottom: -2px;
    left: -2px;

    background: linear-gradient(
      to right,
      var(--skill-detail-rarity-color) 4px,
      transparent 32px
    ) left bottom / 100% 4px no-repeat,
    linear-gradient(
      to top,
      var(--skill-detail-rarity-color) 4px,
      transparent 32px
    ) left bottom / 4px 100% no-repeat;
  }

  &--br {
    right: -2px;
    bottom: -2px;

    background: linear-gradient(
      to left,
      var(--skill-detail-rarity-color) 4px,
      transparent 32px
    ) right bottom / 100% 4px no-repeat,
    linear-gradient(
      to top,
      var(--skill-detail-rarity-color) 4px,
      transparent 32px
    ) right bottom / 4px 100% no-repeat;
  }
}

// DARK MODE
body.body--dark .skill-detail-panel {
  background: #1d1d1d;
  color: #ffffff;

  // Keep the rarity border and glow in dark mode.
  border-color: var(--skill-detail-rarity-color);

  box-shadow: var(--skill-detail-glow),
  0 8px 30px rgba(0, 0, 0, 0.5);

  .rarity-button {
    background: transparent;
  }

  .skill-detail-panel__drag-bar {
    background: #666;
  }

  .skill-detail-panel__field {
    input,
    textarea,
    select {
      border-color: #444;
      background: #2a2a2a;
      color: #ffffff;

      &:focus {
        border-color: #a78bfa;
        background: #333;
      }
    }
  }

  .skill-detail-panel__content-block {
    border-color: #444;
    background: #2a2a2a;
  }
}

.skill-detail-panel__header {
  display: flex;
  align-items: center;
  gap: 12px;
}

.skill-detail-panel__icon {
  font-size: 36px;
}

.skill-detail-panel__image {
  flex: 0 0 auto;

  width: 44px;
  height: 44px;

  border-radius: 10px;

  background: rgba(0, 0, 0, 0.06);

  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.18);

  object-fit: cover;
}

.skill-detail-panel__hint {
  margin-top: 6px;

  font-size: 12px;
  line-height: 1.4;

  opacity: 0.55;
}

.skill-image-editor__preview-row {
  display: flex;
  align-items: center;
  gap: 12px;

  margin-bottom: 8px;
}

.skill-image-editor__preview {
  width: 64px;
  height: 64px;

  border-radius: 12px;

  background: rgba(0, 0, 0, 0.06);

  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.18);

  object-fit: cover;
}

.skill-image-editor__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;

  input {
    flex: 1 1 160px;

    width: auto;
    min-width: 0;
  }
}

.skill-image-editor__file {
  display: none;
}

.skill-detail-panel__title {
  font-size: 20px;
  font-weight: 700;
}

.skill-detail-panel__field {
  margin-top: 16px;

  label {
    display: block;
    margin-bottom: 6px;

    font-size: 12px;
    font-weight: 600;
    opacity: 0.6;
  }

  input,
  textarea,
  select {
    width: 100%;
    padding: 9px 10px;

    border: 1px solid #ddd;
    border-radius: 8px;

    background: #fafafa;
    color: #222;

    font: inherit;
    font-size: 14px;

    outline: none;

    &:focus {
      border-color: #7C3AED;
      background: white;
    }
  }

  textarea {
    resize: vertical;
  }
}

.rarity-buttons {
  display: flex;
  gap: 8px;
}

.rarity-button {
  width: 32px;
  height: 32px;
  padding: 0;

  border: 2px solid transparent;
  border-radius: 8px;

  background: #f5f5f5;

  font-size: 18px;
  line-height: 1;

  cursor: pointer;

  opacity: 0.5;

  transition: opacity 0.15s ease,
  transform 0.15s ease,
  border-color 0.15s ease;

  &:hover {
    opacity: 0.8;
    transform: scale(1.05);
  }

  &.active {
    opacity: 1;
    border-color: currentColor;
  }

  &.common {
    color: #9ca3af;
  }

  &.uncommon {
    color: #22c55e;
  }

  &.rare {
    color: #3b82f6;
  }

  &.epic {
    color: #a855f7;
  }

  &.legendary {
    color: #f97316;
  }
}

// TOOLBAR
.skill-tree-toolbar {
  position: absolute;
  top: 24px;
  left: 24px;
  z-index: 1000;

  display: flex;
  gap: 8px;
  align-items: center;

  max-width: calc(100% - 48px);

  padding: 8px;

  background: white;
  border: 1px solid #ddd;
  border-radius: 12px;

  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);

  select,
  button {
    height: 36px;
    padding: 0 12px;

    border: 0;
    border-radius: 8px;

    background: #f5f5f5;
    color: #222;

    font: inherit;
    font-size: 14px;

    cursor: pointer;
  }

  select {
    min-width: 100px;
    max-width: 180px;
  }

  button {
    background: #7C3AED;
    color: white;
    font-weight: 600;

    &:hover {
      background: #6D28D9;
    }
  }

  &__icon {
    display: none;
  }
}

@media (max-width: 600px) {
  .skill-tree-toolbar {
    top: 12px;
    left: 12px;

    max-width: calc(100% - 24px);

    gap: 6px;
    padding: 6px;

    select,
    button {
      height: 36px;
      padding: 0 10px;
    }

    select {
      flex: 1;
      min-width: 0;
      width: auto;
    }

    &__label {
      display: none;
    }

    &__icon {
      display: inline;
    }

    &__action {
      flex-shrink: 0;
      width: 36px;
      padding: 0 !important;

      display: flex;
      align-items: center;
      justify-content: center;

      font-size: 18px !important;
    }
  }
}

// TOOLBAR -> SETTINGS
// SETTINGS
.skill-tree-settings {
  position: relative;
}

.skill-tree-settings__button {
  width: 36px;
  padding: 0 !important;

  background: #f5f5f5 !important;
  color: #222 !important;

  font-size: 18px !important;

  &:hover {
    background: #e5e5e5 !important;
  }
}

.skill-tree-settings__menu {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  z-index: 1100;

  width: 220px;
  padding: 16px;

  background: white;
  border: 1px solid #ddd;
  border-radius: 12px;

  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);

  color: #222;
}

.skill-tree-settings__title {
  margin-bottom: 16px;

  font-size: 14px;
  font-weight: 700;
}

.skill-tree-settings__label {
  margin-bottom: 8px;

  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.08em;

  opacity: 0.55;
}

.skill-tree-settings__option {
  display: flex;
  align-items: center;
  gap: 8px;

  padding: 7px 0;

  font-size: 14px;

  cursor: pointer;

  input {
    margin: 0;
  }
}

.skill-tree-settings__hint {
  margin: -2px 0 10px 21px;

  font-size: 11px;
  line-height: 1.35;

  opacity: 0.5;
}

// DETAIL VIEW
.skill-detail-panel__description {
  margin-top: 20px;

  font-size: 14px;
  line-height: 1.5;

  opacity: 0.8;
}

.skill-detail-panel__rarity {
  // Rarity-Text behält immer seine Rarity-Farbe – auch bei "mastered",
  // wo Rahmen/Glow des Panels auf Gold wechseln.
  color: var(--skill-detail-rarity-label-color, var(--skill-detail-rarity-color));

  font-weight: 700;
  text-transform: uppercase;

  text-shadow: var(--skill-detail-rarity-label-glow, var(--skill-detail-glow));
}

.skill-detail-panel__status {
  font-weight: 600;
}

.skill-detail-panel__content {
  margin-top: 24px;
}

.skill-detail-panel__content-title {
  margin-bottom: 10px;

  font-size: 12px;
  font-weight: 600;

  text-transform: uppercase;
  letter-spacing: 0.08em;

  opacity: 0.6;
}

.skill-detail-panel__mastery-controls {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 4px;
  margin-top: 6px;
}

// SKILL ACTION
.skill-detail-panel__skill-action {
  margin-top: 20px;
}

.skill-detail-panel__skill-action-button {
  width: 100%;
  min-height: 42px;

  border: 1px solid var(--skill-detail-rarity-color);

  color: var(--skill-detail-rarity-color);
  background: transparent;

  box-shadow: var(--skill-detail-glow);

  transition: opacity 0.2s ease,
  box-shadow 0.2s ease;

  &:hover {
    box-shadow: var(--skill-detail-glow),
    0 0 10px var(--skill-detail-rarity-color);
  }

  &:disabled {
    opacity: 0.35;
    box-shadow: none;
  }
}

.skill-detail-panel__skill-action-info {
  display: flex;
  align-items: center;
  gap: 8px;

  padding: 10px 12px;

  border: 1px solid rgba(128, 128, 128, 0.3);
  border-radius: 8px;

  font-size: 13px;

  opacity: 0.7;
}

// CONTENT BLOCK
.skill-detail-panel__content-block {
  margin-top: 10px;
  padding: 10px;

  border: 1px solid #ddd;
  border-radius: 8px;

  background: #fafafa;
}

// VIDEO CONTENT
.skill-detail-panel__content-block--video {
  padding: 0;
  overflow: hidden;
  border: none;
  background: transparent;
}

.skill-detail-panel__text {
  white-space: pre-wrap;

  font-size: 14px;
  line-height: 1.5;
}

// MOBILE DETAIL SHEET
.skill-detail-panel__drag-handle {
  display: none;
}

.skill-detail-panel__scroll {
  min-height: 0;
}

// MOBILE LAYOUT
@media (max-width: 600px) {

  .skill-detail-panel {
    top: auto;
    right: 0;
    bottom: 0;
    left: 0;

    width: 100%;
    height: var(--mobile-sheet-height);

    max-height: none;

    padding: 0;

    border: none;
    border-radius: 18px 18px 0 0;

    overflow: hidden;

    display: flex;
    flex-direction: column;

    transition: height 0.25s ease;

    box-shadow: 0 -8px 30px rgba(0, 0, 0, 0.2);
  }

  // Disable the snap animation while the user is dragging.
  .skill-detail-panel--mobile-dragging {
    transition: none;
  }

  // DRAG HANDLE
  .skill-detail-panel__drag-handle {
    flex-shrink: 0;

    display: flex;
    align-items: center;
    justify-content: center;

    height: 32px;

    cursor: grab;

    touch-action: none;
    user-select: none;
  }

  .skill-detail-panel__drag-handle:active {
    cursor: grabbing;
  }

  .skill-detail-panel__drag-bar {
    width: 42px;
    height: 4px;

    border-radius: 999px;

    background: #bbb;
  }

  // HEADER
  .skill-detail-panel__header {
    flex-shrink: 0;

    padding: 4px 16px 14px;
  }

  // SCROLLABLE CONTENT
  .skill-detail-panel__scroll {
    flex: 1;

    min-height: 0;

    overflow-y: auto;
    overflow-x: hidden;

    padding: 0 16px 24px;

    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch;
  }

  // VIDEO SHOULD USE THE FULL AVAILABLE WIDTH
  .skill-detail-panel__content-block--video {
    margin-left: -16px;
    margin-right: -16px;

    width: calc(100% + 32px);
  }
}

// SKILL NODE DESIGNS
.skill-tree {
  // MODERN

  --skill-node-radius: 16px;
  --skill-node-border-width: 3px;
  --skill-node-border-style: solid;

  --skill-node-mastery-radius: 4px;

  --skill-node-background: #ffffff;

  --skill-node-color-common: #d1d5db;
  --skill-node-color-uncommon: #22c55e;
  --skill-node-color-rare: #3b82f6;
  --skill-node-color-epic: #a855f7;
  --skill-node-color-legendary: #f97316;
  --skill-node-color-mastered: #f6c453;

  --skill-node-shadow: 0 4px 14px rgba(0, 0, 0, 0.16);

  --skill-node-glow-common: 0 0 8px rgba(156, 163, 175, 0.3);

  --skill-node-glow-uncommon: 0 0 10px rgba(34, 197, 94, 0.45);

  --skill-node-glow-rare: 0 0 12px rgba(59, 130, 246, 0.55);

  --skill-node-glow-epic: 0 0 14px rgba(168, 85, 247, 0.65);

  --skill-node-glow-legendary: 0 0 16px rgba(249, 115, 22, 0.75);

  --skill-node-glow-mastered: 0 0 16px rgba(246, 196, 83, 0.8);
  --skill-node-glow-mastered-strong: 0 0 20px rgba(255, 216, 115, 0.9);

  // DECORATION

  --skill-node-inner-border: inset 0 0 0 1px rgba(120, 80, 30, 0.18);

  --skill-node-corner-size: 0px;
  --skill-node-corner-color: transparent;
  --skill-node-decoration-opacity: 0;
}


// FANTASY

.skill-tree--fantasy {
  --skill-node-radius: 3px;
  --skill-node-border-width: 10px;
  --skill-node-border-style: ridge;

  --skill-node-mastery-radius: 0px;

  --skill-node-background: #fffdf7;
  //
  //--skill-node-shadow:
  //  inset 2px 2px 0 rgba(255, 255, 255, 0.8),
  //  inset -2px -2px 0 rgba(0, 0, 0, 0.15),
  //  0 5px 14px rgba(0, 0, 0, 0.25);

  --skill-node-glow-common: 0 0 5px rgba(156, 163, 175, 0.25);

  --skill-node-glow-uncommon: 0 0 8px rgba(34, 197, 94, 0.45);

  --skill-node-glow-rare: 0 0 10px rgba(59, 130, 246, 0.55);

  --skill-node-glow-epic: 0 0 12px rgba(168, 85, 247, 0.7);

  --skill-node-glow-legendary: 0 0 15px rgba(249, 115, 22, 0.8);

  --skill-node-glow-mastered: 0 0 15px rgba(246, 196, 83, 0.85);
  --skill-node-glow-mastered-strong: 0 0 18px rgba(255, 216, 115, 0.95);

  // DECORATION

  --skill-node-inner-border: inset 1px 1px 4px 2px rgba(120, 80, 30, 0.88);

  --skill-node-corner-size: 0px;
  --skill-node-corner-color: transparent;
  --skill-node-decoration-opacity: 0;
}


// ARCANE

.skill-tree--arcane,
.skill-tree--arcaneglow {
  --skill-node-radius: 0px;
  --skill-node-border-width: 4px;
  --skill-node-border-style: solid;

  --skill-node-mastery-radius: 2px;

  --skill-node-background: linear-gradient(
    135deg,
    #ffffff 0%,
    #f8f5ff 50%,
    #ffffff 100%
  );

  --skill-node-shadow: 0 0 0 1px rgba(124, 58, 237, 0.15),
  0 0 12px rgba(124, 58, 237, 0.15),
  0 6px 18px rgba(0, 0, 0, 0.15);

  --skill-node-glow-common: 0 0 8px rgba(156, 163, 175, 0.2);

  --skill-node-glow-uncommon: 0 0 12px rgba(34, 197, 94, 0.35);

  --skill-node-glow-rare: 0 0 14px rgba(59, 130, 246, 0.45);

  --skill-node-glow-epic: 0 0 16px rgba(168, 85, 247, 0.55);

  --skill-node-glow-legendary: 0 0 20px rgba(249, 115, 22, 0.7);

  --skill-node-glow-mastered: 0 0 20px rgba(246, 196, 83, 0.75);
  --skill-node-glow-mastered-strong: 0 0 23px rgba(255, 216, 115, 0.85);

  // DECORATION
  --skill-node-inner-border: inset 0px 0px 6px 2px rgba(120, 80, 30, 0.88);

  --skill-node-corner-size: 24px;
  --skill-node-corner-width: 4px;
  --skill-node-decoration-opacity: 0.65;
}

.skill-detail-panel--rarity-common {
  --skill-detail-rarity-color: var(--skill-node-color-common);
  --skill-detail-rarity-label-color: var(--skill-node-color-common);
  --skill-detail-rarity-label-glow: var(--skill-node-glow-common);
  --skill-detail-glow: var(--skill-node-glow-common);
}

// HEADER NODE: NEUTRALE FARBE STATT RARITY
.skill-detail-panel--header-node {
  --skill-detail-rarity-color: #7C3AED;
  --skill-detail-glow: 0 0 10px rgba(124, 58, 237, 0.3);
}

.skill-detail-panel--rarity-uncommon {
  --skill-detail-rarity-color: var(--skill-node-color-uncommon);
  --skill-detail-rarity-label-color: var(--skill-node-color-uncommon);
  --skill-detail-rarity-label-glow: var(--skill-node-glow-uncommon);
  --skill-detail-glow: var(--skill-node-glow-uncommon);
}

.skill-detail-panel--rarity-rare {
  --skill-detail-rarity-color: var(--skill-node-color-rare);
  --skill-detail-rarity-label-color: var(--skill-node-color-rare);
  --skill-detail-rarity-label-glow: var(--skill-node-glow-rare);
  --skill-detail-glow: var(--skill-node-glow-rare);
}

.skill-detail-panel--rarity-epic {
  --skill-detail-rarity-color: var(--skill-node-color-epic);
  --skill-detail-rarity-label-color: var(--skill-node-color-epic);
  --skill-detail-rarity-label-glow: var(--skill-node-glow-epic);
  --skill-detail-glow: var(--skill-node-glow-epic);
}

.skill-detail-panel--rarity-legendary {
  --skill-detail-rarity-color: var(--skill-node-color-legendary);
  --skill-detail-rarity-label-color: var(--skill-node-color-legendary);
  --skill-detail-rarity-label-glow: var(--skill-node-glow-legendary);
  --skill-detail-glow: var(--skill-node-glow-legendary);
}

.skill-detail-panel--mastered {
  --skill-detail-rarity-color: var(--skill-node-color-mastered);
  --skill-detail-glow: var(--skill-node-glow-mastered);
}

.skill-detail-panel--header-node {
  --skill-detail-rarity-color: #7C3AED;
  --skill-detail-glow: 0 0 10px rgba(124, 58, 237, 0.3);
}

// MASTERY
.skill-detail-panel__mastery-bar {
  height: 7px;

  background: rgba(0, 0, 0, 0.15);

  border-radius: var(--skill-node-mastery-radius);

  overflow: hidden;
  position: relative;
}

.skill-detail-panel__mastery-progress {
  position: relative;
  height: 100%;
  overflow: hidden;

  background: linear-gradient(
    90deg,
    var(--skill-detail-rarity-color),
    color-mix(
      in srgb,
      var(--skill-detail-rarity-color) 70%,
      white
    )
  );

  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.5),
  0 0 4px var(--skill-detail-rarity-color);

  border-radius: var(--skill-node-mastery-radius);

  transition: width 0.4s ease-out;
}

.skill-detail-panel__mastery-bar--shine {
  .skill-detail-panel__mastery-progress::after {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    width: 20px;

    background: rgba(255, 255, 255, 0.35);

    transform: skewX(-20deg);
    animation: mastery-shine 3s infinite;
  }
}

@keyframes mastery-shine {
  from {
    left: -30px;
  }

  to {
    left: 100%;
  }
}

// VIDEO BLOCKS & OVERLAY
.skill-detail-panel__video {
  position: relative;
  width: 100%;
}

.skill-detail-panel__video-wrapper {
  position: relative;
  width: 100%;
}

.skill-detail-panel__video-overlay-actions {
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 10;
}

.skill-video-offline-icon {
  color: var(--q-primary);
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(4px);
  padding: 4px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.skill-video-more-btn {
  color: white;
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(4px);
  font-size: 12px;
  transition: background 0.2s ease, transform 0.2s ease;

  &:hover {
    background: rgba(0, 0, 0, 0.85);
    transform: scale(1.08);
  }
}

// SKILL-TRACKING (Detail-Panel)
.skill-detail-panel__training {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  margin-bottom: 8px;
}

.skill-detail-panel__training-chip {
  padding: 2px 10px;

  border: 1px solid var(--skill-detail-rarity-color);
  border-radius: 999px;

  font-size: 13px;
  font-weight: 600;
  color: var(--skill-detail-rarity-color);
}

.skill-detail-panel__training-meta {
  font-size: 11px;
  opacity: 0.7;
}

.skill-detail-panel__training-log {
  width: 100%;
}

// SKILL-TRACKING (Menü)
.skill-track-menu__body {
  width: 300px;
  padding: 16px;
}

.skill-track-menu__title {
  font-size: 15px;
  font-weight: 600;
}

.skill-track-menu__subtitle {
  margin-bottom: 12px;
  font-size: 12px;
  opacity: 0.65;
}

.skill-track-menu__field {
  margin-bottom: 10px;
}

.skill-track-menu__hint {
  font-size: 11px;
  opacity: 0.65;
}

.skill-track-menu__summary {
  margin-top: 4px;
  font-size: 12px;
  font-weight: 600;
}

.skill-track-menu__actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 12px;
}
</style>
