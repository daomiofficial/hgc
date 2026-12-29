<template>
  <!-- SKILLTREE CANVAS -->
  <div
    class="skill-tree"
    :class="[
      `skill-tree--${activeDesignId}`,
      `skill-tree--colors-${activeColorDesign}`,
      `skill-tree--glow-${activeGlowSystem}`,
      `skill-tree--other-${activeOtherNodeDesign}`,
      `skill-tree--other-color-${activeOtherNodeColor}`,
      `skill-tree--dim-${skillTreeSettingsStore.dimLevel}`,
      `skill-tree--node-shape-${treeNodeShape}`,
      `skill-tree--mode-${treeMode}`,
      universeNodeBackground !== 'transparent'
        ? `skill-tree--overlay-blur-${universeNodeBackground}`
        : '',
      treeMode === 'universe' && universeNodeBackground !== 'transparent'
        ? `skill-tree--universe-bg-${universeNodeBackground}`
        : '',
      `skill-tree--buttons-${skillTreeSettingsStore.buttonDesign}`,
      `skill-tree--toolbar-${skillTreeSettingsStore.toolbarDesign}`,
      {
        'skill-tree--ui-toolbar-no-padding': !skillTreeSettingsStore.uiToolbarPadding,
        'skill-tree--ui-gap-small': skillTreeSettingsStore.uiToolbarGap === 'small',
        'skill-tree--ui-gap-off': skillTreeSettingsStore.uiToolbarGap === 'off',
        'skill-tree--ui-toolbar-border-off': !skillTreeSettingsStore.uiToolbarBorder,
        'skill-tree--ui-button-border-off': !skillTreeSettingsStore.uiButtonBorder,
        'skill-tree--subtree-legacy': skillTreeSettingsStore.subtreeLegacyDesign,
        'skill-tree--ui-tree-select-subtle':
          skillTreeSettingsStore.uiTreeSelectBorder === 'subtle',
        'skill-tree--ui-tree-select-primary':
          skillTreeSettingsStore.uiTreeSelectBorder === 'primary',
        [`skill-tree--ui-toolbar-bg-${skillTreeSettingsStore.uiToolbarBackground}`]: true,
        [`skill-tree--ui-toolbar-blur-${skillTreeSettingsStore.uiToolbarBlur}`]: true
      },
      'skill-tree--fixed-node-size',
      {
        'skill-tree--focus-tiers': hasFocusTiers && skillTreeSettingsStore.focusMode !== 'off',
        'skill-tree--focus-default': skillTreeSettingsStore.focusMode === 'focus-default'
      },
      {
        'skill-tree--selection-mode': isSelectionMode,
        'skill-tree--space-panning': isSpacePanning,
        'skill-tree--node-zoom2x': skillTreeSettingsStore.nodeHoverZoom,
        'skill-tree--node-titles-hidden': !skillTreeSettingsStore.nodeTitleVisible,
        'skill-tree--edit-mode': isEditMode,
        'skill-tree--learning-tour': learningTour.active
      }
    ]"
    :style="menuScaleStyle"
    @pointerup="handleVueFlowPointerUp"
    @pointercancel="handleVueFlowPointerCancel"
    @pointermove.passive="handleEdgeHover"
    @pointerleave="handleTreePointerLeave"
    @pointerdown.capture="handleSelectionPointerDown"
    @contextmenu.capture="handleSelectionExitContextMenu"
    @click.capture="handleCanvasEmptyClickCapture"
    @wheel.passive="startZoomInteraction"
    @dblclick="handleCanvasDoubleClick"
  >

    <!-- TOOLBAR -->
    <div
      class="skill-tree-toolbar"
      :class="{
        'skill-tree-toolbar--collapsed': isToolbarCollapsed,
        'skill-tree-toolbar--edit': isEditMode
      }"
    >
      <!-- TOOLBAR EIN-/AUSKLAPPEN -->
      <q-btn
        class="toolbar-btn skill-tree-toolbar__collapse-btn"
        :icon="isToolbarCollapsed ? 'mdi-chevron-right' : 'mdi-chevron-left'"
        dense
        flat
        size="16px"
        :aria-label="isToolbarCollapsed
          ? 'Toolbar ausklappen'
          : 'Toolbar einklappen'"
        @click="isToolbarCollapsed = !isToolbarCollapsed"
      >
        <q-tooltip>
          {{ isToolbarCollapsed ? 'Toolbar ausklappen' : 'Toolbar einklappen' }}
        </q-tooltip>
      </q-btn>

      <!-- SKILLTREE-AUSWAHL / -VERWALTUNG
           Desktop (>600 px): Pseudo-Select mit Tree-Titel.
           Phone (<600 px): nur Icon-Button (spart Platz); gleiches q-menu. -->
      <q-btn
        class="skill-tree-toolbar__tree-btn"
        :class="{ 'skill-tree-toolbar__tree-btn--icon-only': $q.screen.lt.sm }"
        :label="$q.screen.lt.sm ? undefined : activeSkillTreeSelectLabel"
        :icon="$q.screen.lt.sm ? 'mdi-file-tree' : undefined"
        :icon-right="$q.screen.lt.sm ? undefined : 'mdi-menu-down'"
        no-caps
        no-wrap
        dense
        flat
        :aria-label="$q.screen.lt.sm
          ? 'Skilltrees verwalten'
          : 'Skilltree auswählen'"
      >
        <q-tooltip>
          {{ $q.screen.lt.sm ? 'Skilltrees verwalten' : 'Skilltree auswählen' }}
        </q-tooltip>

        <SkillTreeMenu
          v-model="showTreeMenu"
          :tab-id="menuTab"
          :tabs="menuTabs"
          :list-key="treeLibraryListKey"
          :active-tree-title="activeSkillTreeTitle"
          :search-open="searchMenuOpen"
          :search-query="searchQuery"
          :search-trees="searchSources.trees"
          :search-skills="searchSources.skills"
          :search-contents="searchSources.contents"
          :search-hidden="searchSources.hidden"
          :search-results="searchResults"
          :global-items="globalSkillList"
          :global-suggestions="globalSkillSuggestions"
          :global-query="globalSkillQuery"
          :global-selected-key="globalSkillSelectedKey"
          @update:search-open="searchMenuOpen = $event"
          @update:search-query="searchQuery = $event"
          @update:search-trees="searchSources.trees = $event"
          @update:search-skills="searchSources.skills = $event"
          @update:search-contents="searchSources.contents = $event"
          @update:search-hidden="searchSources.hidden = $event"
          @update:global-query="globalSkillQuery = $event"
          @update:global-selected-key="globalSkillSelectedKey = $event"
          @show="treeLibraryListKey++"
          @select-tab="selectMenuTab"
          @select-tree="loadSkillTreeFromMenu"
          @created="handleManagerCreated"
          @open-focus="openFocusView"
          @search-enter="openFirstSearchResult"
          @open-result="openSearchResult"
          @apply-suggestion="applyGlobalSkillSuggestion"
          @jump-skill="jumpToGlobalSkill"
          @import-file="handleSkillTreeFile"
          @export="openExportDialog"
          @share="openShareDialog"
          @delete-tree="requestDeleteActiveSkillTree"
        />
      </q-btn>

      <!-- Mobil (<600 px): dezenter Trenner rechts von „Skilltrees verwalten“. -->
      <q-separator
        v-if="$q.screen.lt.sm"
        vertical
        inset
        class="skill-tree-toolbar__mobile-sep"
      />

      <!-- ZURÜCK ZUM MAIN-TREE, wenn ein Sub-Tree einzeln geöffnet wurde -->
      <SkillTreeToolbarButton
        v-if="subtreeReturnTreeId && subtreeReturnTitle"
        class="skill-tree-toolbar__back"
        icon="mdi-arrow-left"
        :aria-label="`Zurück zu ${subtreeReturnTitle}`"
        @click="returnToParentTree"
      >
        <q-tooltip>Zurück zu {{ subtreeReturnTitle }}</q-tooltip>
      </SkillTreeToolbarButton>

      <!-- SKILL-LERN-TOUR (Automatik) — Modi direkt im Play-Menü -->
      <SkillTreeToolbarButton
        @click="onLearningTourPlay"
        icon="mdi-play-circle-outline"
        :aria-label="learningTour.active
          ? t('SkillTree.learningTour.active')
          : t(learningTourNameKeys[learningTourNameIndex])"
        :aria-pressed="learningTour.active"
        :variant="learningTour.active ? 'secondary' : 'default'"
        :foreground="learningTour.active
          ? 'var(--q-primary)'
          : 'var(--q-secondary)'"
      >
        <q-tooltip>
          {{ learningTour.active
            ? t('SkillTree.learningTour.active')
            : t(learningTourNameKeys[learningTourNameIndex]) }}
        </q-tooltip>

        <QMenuWrapper
          v-model="learningTourMenuOpen"
          no-parent-event
          anchor="bottom left"
          self="top left"
          class="skill-learn-menu"
        >
          <template #header>
            <q-item-label
              class="skill-learn-menu__name"
              role="button"
              tabindex="0"
              :title="t('SkillTree.learningTour.switchName')"
              @click="cycleLearningTourName"
              @keydown.enter.prevent="cycleLearningTourName"
              @keydown.space.prevent="cycleLearningTourName"
            >
              {{ t(learningTourNameKeys[learningTourNameIndex]) }}
            </q-item-label>
          </template>

          <q-list dense class="skill-learn-menu__list">
              <q-item
                v-for="mode in learningTourModes"
                :key="`learn-mode-${mode.value}`"
                clickable
                v-close-popup
                @click="startLearningTour(mode.value)"
              >
                <q-item-section avatar>
                  <q-icon
                    :name="mode.icon"
                    size="18px"
                  />
                </q-item-section>

                <q-item-section>
                  <q-item-label>{{ mode.label }}</q-item-label>
                </q-item-section>

                <q-tooltip :delay="300">
                  {{ mode.hint }}
                </q-tooltip>
              </q-item>

              <q-separator />

              <q-item-label header>
                Verbindungen
              </q-item-label>

              <div
                class="skill-learn-menu__edge-types"
                @click.stop
                @pointerdown.stop
              >
                <q-option-group
                  v-model="learningTourEdgeTypes"
                  :options="learningTourEdgeTypeOptions"
                  type="checkbox"
                  dense
                />

                <div class="skill-learn-menu__edge-hint">
                  Filter für die Hierarchie-Reihenfolge
                </div>
              </div>

              <template v-if="learningTourTopNode">
                <q-separator />

                <q-item
                  clickable
                  v-close-popup
                  @click="startLearningTour('hierarchy', {
                    startNodeId: learningTourTopNode.id
                  })"
                >
                  <q-item-section avatar>
                    <q-icon name="mdi-arrow-down-bold-box-outline" />
                  </q-item-section>

                  <q-item-section>
                    <q-item-label>
                      Ab „{{ learningTourTopNode.data?.title }}“
                    </q-item-label>
                  </q-item-section>

                  <q-tooltip :delay="300">
                    Hierarchie nur ab diesem Node abwärts
                  </q-tooltip>
                </q-item>
              </template>
            </q-list>

          <template #footer>
            <div class="skill-learn-menu__footer">
              <q-btn
                class="toolbar-btn"
                flat
                dense
                round
                icon="mdi-chevron-left"
                :disable="!learningTour.active || learningTour.index <= 0"
                aria-label="Vorheriger Skill"
                @click="learningTourStep(-1)"
              >
                <q-tooltip>Vorheriger Skill der Tour</q-tooltip>
              </q-btn>

              <LearningTourAutoMenu />

              <q-btn
                class="toolbar-btn"
                flat
                dense
                round
                icon="mdi-skip-next"
                :disable="!learningTour.active ||
                  learningTour.index >= learningTourTotal - 1"
                aria-label="Nächster Skill"
                @click="learningTourStep(1)"
              >
                <q-tooltip>Nächster Skill der Tour</q-tooltip>
              </q-btn>

              <q-btn
                class="toolbar-btn"
                flat
                dense
                round
                icon="mdi-stop-circle-outline"
                :disable="!learningTour.active"
                aria-label="Tour beenden"
                @click="stopLearningTour"
              >
                <q-tooltip>Tour beenden (auch Esc)</q-tooltip>
              </q-btn>
            </div>
          </template>
        </QMenuWrapper>
      </SkillTreeToolbarButton>

      <!-- HERVORHEBUNG -->
      <SkillTreeToolbarButton
        icon="mdi-filter-variant"
        :aria-label="isHighlightActive
          ? 'Hervorhebung aktiv – Filter öffnen'
          : 'Hervorhebung'"
        :aria-pressed="isHighlightActive" :variant="isHighlightActive ? 'active' : 'default'"
      >
        <q-tooltip>
          {{ isHighlightActive
            ? 'Hervorhebung aktiv – Filter'
            : 'Hervorhebung' }}
        </q-tooltip>

        <q-menu
          class="skill-tree-filter-menu"
          anchor="bottom left"
          self="top left"
        >
          <div class="skill-tree-filter-menu__body">
            <BtnTabs
              v-model="skillTreeSettingsStore.nodeTitleVisible"
              :options="titleVisibilityOptions"
              spread
              no-caps
              dense
              flat
              unelevated
              toggle-color="primary"
              class="skill-tree-filter-menu__title-tabs"
            />

            <div class="skill-tree-filter-menu__section-title">
              Hervorhebung
            </div>

            <q-select
              v-model="skillTreeSettingsStore.skillHighlightMode"
              :options="highlightModeOptions"
              emit-value
              map-options
              dense
              outlined
              label="System"
              class="skill-tree-filter-menu__select"
            />

            <q-select
              v-model="skillTreeSettingsStore.skillHighlightStyle"
              :options="highlightStyleOptions"
              emit-value
              map-options
              dense
              outlined
              label="Darstellung"
              class="skill-tree-filter-menu__select"
              :disable="skillTreeSettingsStore.skillHighlightMode === 'off'"
            />

            <BtnTabs
              v-if="highlightUsesRange"
              v-model="skillTreeSettingsStore.skillHighlightRange"
              :options="highlightRangeOptions"
              spread
              no-caps
              unelevated
              toggle-color="primary"
              class="skill-tree-filter-menu__range"
            />

            <div class="skill-tree-filter-menu__hint">
              {{ highlightHint }}
            </div>

            <q-toggle
              v-model="skillTreeSettingsStore.skillUnlockAnimation"
              dense
              label="Freischalt-Animation"
              class="skill-tree-filter-menu__toggle"
            />

            <div class="skill-tree-filter-menu__hint">
              Neu verfügbare Skills nach dem Aktivieren nacheinander
              zeigen (max. 10).
            </div>
          </div>
        </q-menu>
      </SkillTreeToolbarButton>

      <div class="skill-tree-settings">
        <SkillTreeToolbarButton
          icon="mdi-cog-outline"
          :aria-label="t('SkillTree.settings.menuTitle')"
        >
          <q-tooltip>{{ t('SkillTree.settings.menuTitle') }}</q-tooltip>

          <q-menu
            ref="settingsMenuRef"
            anchor="bottom left"
            self="top left"
            class="skill-tree-settings__menu"
            :style="settingsMenuStyle"
            @show="handleSettingsMenuShow"
            @hide="settingsPanelMaxHeight = 0"
          >
            <q-list class="skill-tree-settings__list">
              <div class="skill-tree-settings__head">
                <div class="skill-tree-settings__title">
                  {{ t('SkillTree.settings.menuTitle') }}
                </div>

                <q-btn
                  class="toolbar-btn"
                  flat
                  dense
                  round
                  icon="mdi-earth"
                  :aria-label="t('SkillTree.settings.global')"
                  v-close-popup
                  @click="showGlobalSettingsDialog = true"
                >
                  <q-tooltip>{{ t('SkillTree.settings.global') }}</q-tooltip>
                </q-btn>
              </div>

              <div class="skill-tree-settings__scope-line">
                <span class="skill-tree-settings__scope-name">
                  {{ activeSkillTreeTitle }}
                </span>
                <span class="skill-tree-settings__scope-badge">{{ t('SkillTree.settings.scopeBadge') }}</span>
              </div>

              <q-separator/>

              <!-- DIESER TREE -->
              <q-expansion-item
                :key="`settings-tree-${settingsMenuVersion}`"
                group="skilltree-settings"
                dense
                expand-icon="mdi-chevron-right"
                expanded-icon="mdi-chevron-down"
                icon="mdi-file-tree-outline"
                :label="t('SkillTree.settings.thisTree')"
                @after-show="handleSettingsAfterShow"
              >
                <q-separator inset/>

                <q-list dense class="skill-tree-settings__section skill-tree-settings__section--tight">
                  <div class="skill-tree-settings__info-row">
                    <MiniInfoIcon
                      text="Alle Einstellungen hier gelten nur für diesen Tree."
                    />

                    <span>Nur dieser Tree</span>
                  </div>

                  <div class="skill-tree-settings__field skill-tree-settings__field--tight">
                    <div class="skill-tree-settings__label">
                      Standard-Ansicht beim Laden
                    </div>

                    <BtnTabs
                      v-model="defaultTreeView"
                      :options="defaultTreeViewOptions"
                      no-caps
                      dense
                      flat
                      unelevated
                      toggle-color="primary"
                    />
                  </div>

                  <div class="skill-tree-settings__field skill-tree-settings__field--tight">
                    <div class="skill-tree-settings__control-row">
                      <q-select
                        v-model="imageEditMode"
                        :options="imageEditModeOptions"
                        emit-value
                        map-options
                        dense
                        outlined
                        options-dense
                        hide-bottom-space
                        label="Bild verschieben & zoomen"
                        class="skill-tree-settings__select"
                      />

                      <MiniInfoIcon
                        text="Auto: Bilder lassen sich im Edit-Modus direkt ziehen und zoomen; gespeichert wird automatisch. Die anderen Modi brauchen den Menüpunkt „Bild verschieben“."
                        class="skill-tree-settings__hint-icon"
                      />
                    </div>
                  </div>

                  <div class="skill-tree-settings__field skill-tree-settings__field--tight">
                    <div class="skill-tree-settings__label">
                      Bild-Auflösung beim Upload
                    </div>

                    <div class="skill-tree-settings__control-row">
                      <BtnTabs
                        v-model="imageUploadSize"
                        :options="imageUploadSizeOptions"
                        spread
                        class="skill-tree-settings__shape-toggle"
                      />

                      <MiniInfoIcon
                        text="Gilt für Skill-, Klassen- und Inhalte-Bilder. Standard 1024 px; 2K/4K nur bei Bedarf (mehr Speicher)."
                        class="skill-tree-settings__hint-icon"
                      />
                    </div>
                  </div>

                  <div
                    class="skill-tree-settings__field skill-tree-settings__field--inline skill-tree-settings__toggle-row"
                    @click="showNodeZoomButton = !showNodeZoomButton"
                  >
                    <div class="skill-tree-settings__label">
                      Vergrößern-Button am Node
                    </div>

                    <div class="skill-tree-settings__toggle-control">
                      <q-toggle
                        v-model="showNodeZoomButton"
                        dense
                        size="32px"
                        color="primary"
                        aria-label="Vergrößern-Button am Node anzeigen"
                        @click.stop
                      />

                      <MiniInfoIcon
                        text="Standard aus – Doppelklick oder Doppeltipp auf den Node vergrößert ihn auf 2×."
                        class="skill-tree-settings__hint-icon"
                        @click.stop
                      />
                    </div>
                  </div>

                  <div
                    v-if="treeMode === 'universe'"
                    class="skill-tree-settings__field skill-tree-settings__field--tight"
                  >
                    <div class="skill-tree-settings__label">
                      Node-Hintergrund
                    </div>

                    <BtnTabs
                      v-model="universeNodeBackground"
                      :options="universeNodeBackgroundOptions"
                      no-caps
                      dense
                      flat
                      unelevated
                      toggle-color="primary"
                    />
                  </div>

                  <BtnTabs
                    v-model="treeNodeShape"
                    :options="nodeShapeOptions"
                    no-caps
                    dense
                    flat
                    unelevated
                    toggle-color="primary"
                    :disable="treeMode === 'universe'"
                    class="skill-tree-settings__shape-toggle"
                  />

                  <div class="skill-tree-settings__field skill-tree-settings__field--tight">
                    <div class="skill-tree-settings__label">
                      Nodes mitwachsen
                    </div>

                    <BtnTabs
                      v-model="nodeGrowthEnabled"
                      :options="nodeGrowthOptions"
                      no-caps
                      dense
                      flat
                      unelevated
                      toggle-color="primary"
                    />

                    <template v-if="nodeGrowthEnabled">
                      <div class="skill-tree-settings__growth-row">
                        <q-input
                          v-model.number="nodeGrowthStartZoom"
                          type="number"
                          min="0"
                          max="5"
                          step="0.05"
                          dense
                          outlined
                          label="Zoom-Start (0 = Auto)"
                        />

                        <q-input
                          v-model.number="nodeGrowthMax"
                          type="number"
                          min="100"
                          max="400"
                          step="10"
                          dense
                          outlined
                          suffix="%"
                          label="Max. Wachstum"
                        />
                      </div>

                      <div class="skill-tree-settings__hint">
                        0 = Auto: Fit-Zoom nach dem Laden (aktuell
                        {{ growthBaselineZoom.toFixed(2) }}).
                      </div>
                    </template>
                  </div>

                  <div class="skill-tree-settings__appearance-preview">
                    {{ appearancePreview }}
                  </div>

                  <div class="skill-tree-settings__override-row">
                    <q-select
                      v-model="treeDesignOverride"
                      :options="treeDesignOptions"
                      emit-value
                      map-options
                      dense
                      outlined
                      options-dense
                      hide-bottom-space
                      :label="t('SkillTree.settings.designThisTree')"
                      class="skill-tree-settings__select"
                    />

                    <q-btn
                      flat
                      dense
                      round
                      size="sm"
                      icon="mdi-restore"
                      :disable="treeDesignOverride === 'default'"
                      :aria-label="t('SkillTree.settings.resetOverride')"
                      @click="resetTreeAppearanceField('design')"
                    />
                  </div>

                  <div class="skill-tree-settings__override-row">
                    <q-select
                      v-model="treeColorDesignOverride"
                      :options="treeColorDesignOptions"
                      emit-value
                      map-options
                      dense
                      outlined
                      options-dense
                      hide-bottom-space
                      :label="t('SkillTree.settings.colorThisTree')"
                      class="skill-tree-settings__select skill-color-select"
                    >
                      <template #selected>
                        <div class="skill-color-row">
                          <div class="skill-color-dots">
                            <span
                              v-for="(color, index) in colorDots(
                                treeColorDesignOverride === 'default'
                                  ? skillTreeSettingsStore.colorDesign
                                  : treeColorDesignOverride
                              )"
                              :key="`tree-color-${index}`"
                              class="skill-color-dot"
                              :style="{background: color}"
                            >
                              <q-tooltip>{{ colorTooltip(color) }}</q-tooltip>
                            </span>
                          </div>

                          <span class="skill-color-design-label">
                            {{ colorDesignLabel(treeColorDesignOverride) }}
                          </span>
                        </div>
                      </template>

                      <template #option="scope">
                        <q-item v-bind="scope.itemProps">
                          <q-item-section>
                            <div class="skill-color-row">
                              <div class="skill-color-dots">
                                <span
                                  v-for="(color, index) in colorDots(
                                    scope.opt.value === 'default'
                                      ? skillTreeSettingsStore.colorDesign
                                      : scope.opt.value
                                  )"
                                  :key="`tree-opt-${index}`"
                                  class="skill-color-dot"
                                  :style="{background: color}"
                                >
                                  <q-tooltip>{{ colorTooltip(color) }}</q-tooltip>
                                </span>
                              </div>

                              <span class="skill-color-design-label">
                                {{ scope.opt.label }}
                              </span>
                            </div>
                          </q-item-section>
                        </q-item>
                      </template>
                    </q-select>

                    <q-btn
                      flat
                      dense
                      round
                      size="sm"
                      icon="mdi-restore"
                      :disable="treeColorDesignOverride === 'default'"
                      :aria-label="t('SkillTree.settings.resetOverride')"
                      @click="resetTreeAppearanceField('colorDesign')"
                    />
                  </div>

                  <div class="skill-tree-settings__override-row">
                    <q-select
                      v-model="treeGlowOverride"
                      :options="glowSystemOptions"
                      emit-value
                      map-options
                      dense
                      outlined
                      options-dense
                      hide-bottom-space
                      :label="t('SkillTree.settings.glowThisTree')"
                      class="skill-tree-settings__select"
                    >
                      <template #option="scope">
                        <q-item v-bind="scope.itemProps">
                          <q-item-section>
                            <div class="skill-glow-option__row">
                              <span class="skill-color-dots">
                                <span
                                  v-for="(color, index) in glowDots(
                                    scope.opt.value === 'default'
                                      ? skillTreeSettingsStore.defaultGlowSystem
                                      : scope.opt.value,
                                    activeColorDesign
                                  )"
                                  :key="`tree-glow-opt-${index}`"
                                  class="skill-color-dot"
                                  :style="{background: color}"
                                />
                              </span>

                              <span class="skill-glow-option__label">
                                {{ scope.opt.label }}
                              </span>
                            </div>
                          </q-item-section>
                        </q-item>
                      </template>
                    </q-select>

                    <q-btn
                      flat
                      dense
                      round
                      size="sm"
                      icon="mdi-restore"
                      :disable="treeGlowOverride === 'default'"
                      :aria-label="t('SkillTree.settings.resetOverride')"
                      @click="resetTreeAppearanceField('glowSystem')"
                    />
                  </div>

                  <div class="skill-tree-settings__override-row">
                    <q-select
                      v-model="treeOtherNodeDesign"
                      :options="treeOtherNodeDesignOptions"
                      emit-value
                      map-options
                      dense
                      outlined
                      options-dense
                      hide-bottom-space
                      :label="t('SkillTree.settings.otherThisTree')"
                      class="skill-tree-settings__select"
                    >
                      <template #option="scope">
                        <q-item v-bind="scope.itemProps">
                          <q-item-section>
                            <div class="skill-other-option__row">
                              <span class="skill-other-option__icons">
                                <q-icon
                                  name="mdi-border-outside"
                                  size="13px"
                                  class="skill-other-option__icon"
                                  :class="{
                                    'skill-other-option__icon--off':
                                      !otherTraits(scope.opt.value).border
                                  }"
                                />

                                <q-icon
                                  name="mdi-lightbulb-on-outline"
                                  size="13px"
                                  class="skill-other-option__icon"
                                  :class="{
                                    'skill-other-option__icon--off':
                                      !otherTraits(scope.opt.value).glow
                                  }"
                                />

                                <span
                                  class="skill-other-option__surface"
                                  :class="{
                                    'skill-other-option__surface--off':
                                      !otherTraits(scope.opt.value).surface
                                  }"
                                  :style="otherSurfaceStyle(
                                    scope.opt.value,
                                    treeOtherNodeColor === 'default'
                                      ? skillTreeSettingsStore.otherNodeColor
                                      : treeOtherNodeColor
                                  )"
                                />
                              </span>

                              <span class="skill-other-option__label">
                                {{ scope.opt.label }}
                              </span>
                            </div>
                          </q-item-section>
                        </q-item>
                      </template>
                    </q-select>

                    <q-btn
                      flat
                      dense
                      round
                      size="sm"
                      icon="mdi-restore"
                      :disable="treeOtherNodeDesign === 'default'"
                      :aria-label="t('SkillTree.settings.resetOverride')"
                      @click="resetTreeAppearanceField('otherNodeDesign')"
                    />
                  </div>

                  <div class="skill-tree-settings__override-row">
                    <q-select
                      v-model="treeOtherNodeColor"
                      :options="treeOtherNodeColorOptions"
                      emit-value
                      map-options
                      dense
                      outlined
                      options-dense
                      hide-bottom-space
                      :label="t('SkillTree.settings.otherColorThisTree')"
                      class="skill-tree-settings__select"
                    />

                    <q-btn
                      flat
                      dense
                      round
                      size="sm"
                      icon="mdi-restore"
                      :disable="treeOtherNodeColor === 'default'"
                      :aria-label="t('SkillTree.settings.resetOverride')"
                      @click="resetTreeAppearanceField('otherNodeColor')"
                    />
                  </div>
                </q-list>
              </q-expansion-item>

              <q-separator/>

              <!-- DARSTELLUNG -->
              <q-expansion-item
                :key="`settings-display-${settingsMenuVersion}`"
                group="skilltree-settings"
                dense
                expand-icon="mdi-chevron-right"
                expanded-icon="mdi-chevron-down"
                icon="mdi-tune"
                :label="t('SkillTree.settings.display')"
                @after-show="handleSettingsAfterShow"
              >
                <q-separator inset/>

                <q-list dense class="skill-tree-settings__section">
                  <div
                    class="skill-tree-settings__field skill-tree-settings__field--inline skill-tree-settings__toggle-row"
                    @click="skillTreeSettingsStore.nodeHoverZoom = !skillTreeSettingsStore.nodeHoverZoom"
                  >
                    <div class="skill-tree-settings__label">{{ t('SkillTree.settings.zoomHover') }}</div>

                    <q-toggle
                      v-model="skillTreeSettingsStore.nodeHoverZoom"
                      dense
                      size="32px"
                      color="primary"
                      :aria-label="t('SkillTree.settings.zoomAria')"
                      @click.stop
                    />
                  </div>

                  <q-item
                    dense
                    class="skill-tree-settings__option skill-tree-settings__option--compact skill-tree-settings__toggle-row"
                    @click="skillTreeSettingsStore.coverLayout = !skillTreeSettingsStore.coverLayout"
                  >
                    <q-item-section>
                      <q-item-label>{{ t('SkillTree.settings.cover') }}</q-item-label>
                    </q-item-section>

                    <q-item-section side>
                      <q-toggle
                        v-model="skillTreeSettingsStore.coverLayout"
                        dense
                        size="32px"
                        @click.stop
                      />
                    </q-item-section>

                    <q-tooltip>{{ t('SkillTree.settings.coverHint') }}</q-tooltip>
                  </q-item>

                  <q-item
                    dense
                    class="skill-tree-settings__option skill-tree-settings__option--compact skill-tree-settings__toggle-row"
                    @click="skillTreeSettingsStore.transparentMode = !skillTreeSettingsStore.transparentMode"
                  >
                    <q-item-section>
                      <q-item-label>{{ t('SkillTree.settings.transparent') }}</q-item-label>
                    </q-item-section>

                    <q-item-section side>
                      <q-toggle
                        v-model="skillTreeSettingsStore.transparentMode"
                        dense
                        size="32px"
                        @click.stop
                      />
                    </q-item-section>

                    <q-tooltip>{{ t('SkillTree.settings.transparentHint') }}</q-tooltip>
                  </q-item>

                  <div class="skill-tree-settings__field">
                    <q-select
                      v-model="skillTreeSettingsStore.dimLevel"
                      :options="dimLevelOptions"
                      emit-value
                      map-options
                      dense
                      outlined
                      options-dense
                      hide-bottom-space
                      :label="t('SkillTree.settings.dim')"
                      class="skill-tree-settings__select"
                    />
                  </div>

                  <q-item
                    dense
                    class="skill-tree-settings__option skill-tree-settings__option--compact skill-tree-settings__toggle-row"
                    @click="skillTreeSettingsStore.hoverHighlight = !skillTreeSettingsStore.hoverHighlight"
                  >
                    <q-item-section>
                      <q-item-label>{{ t('SkillTree.settings.hover') }}</q-item-label>
                    </q-item-section>

                    <q-item-section side>
                      <q-toggle
                        v-model="skillTreeSettingsStore.hoverHighlight"
                        dense
                        size="32px"
                        @click.stop
                      />
                    </q-item-section>

                    <q-tooltip>{{ t('SkillTree.settings.hoverHint') }}</q-tooltip>
                  </q-item>

                  <div class="skill-tree-settings__field">
                    <q-select
                      v-model="skillTreeSettingsStore.focusMode"
                      :options="focusModeOptions"
                      emit-value
                      map-options
                      dense
                      outlined
                      options-dense
                      hide-bottom-space
                      :label="t('SkillTree.settings.focus')"
                      class="skill-tree-settings__select"
                    />
                  </div>
                </q-list>
              </q-expansion-item>

              <q-separator/>

              <!-- VERBINDUNGEN -->
              <q-expansion-item
                :key="`settings-connections-${settingsMenuVersion}`"
                group="skilltree-settings"
                dense
                expand-icon="mdi-chevron-right"
                expanded-icon="mdi-chevron-down"
                icon="mdi-vector-polyline"
                :label="t('SkillTree.settings.connections')"
                @after-show="handleSettingsAfterShow"
              >
                <q-separator inset/>

                <q-list dense class="skill-tree-settings__section">
                  <div class="skill-tree-settings__field">
                    <q-select
                      v-model="skillTreeSettingsStore.connectionStyle"
                      :options="connectionStyleOptions"
                      option-label="label"
                      option-value="value"
                      emit-value
                      map-options
                      dense
                      outlined
                      options-dense
                      :label="t('SkillTree.settings.connectionStyle')"
                      class="skill-tree-settings__select"
                    >
                      <template #option="scope">
                        <q-item v-bind="scope.itemProps" dense>
                          <q-item-section>
                            <q-item-label>{{ scope.opt.label }}</q-item-label>
                            
                          </q-item-section>
                        </q-item>
                      </template>
                    </q-select>
                  </div>

                  <q-item
                    dense
                    class="skill-tree-settings__option skill-tree-settings__option--compact skill-tree-settings__toggle-row"
                    @click="skillTreeSettingsStore.connectionArrows = !skillTreeSettingsStore.connectionArrows"
                  >
                    <q-item-section>
                      <q-item-label>{{ t('SkillTree.settings.arrows') }}</q-item-label>
                    </q-item-section>

                    <q-item-section side>
                      <q-toggle
                        v-model="skillTreeSettingsStore.connectionArrows"
                        dense
                        size="32px"
                        @click.stop
                      />
                    </q-item-section>

                    <q-tooltip>{{ t('SkillTree.settings.arrowsHint') }}</q-tooltip>
                  </q-item>

                </q-list>
              </q-expansion-item>

              <q-separator/>

              <!-- UI -->
              <q-expansion-item
                :key="`settings-ui-${settingsMenuVersion}`"
                group="skilltree-settings"
                dense
                expand-icon="mdi-chevron-right"
                expanded-icon="mdi-chevron-down"
                icon="mdi-monitor-dashboard"
                label="UI"
                @after-show="handleSettingsAfterShow"
              >
                <q-separator inset/>

                <q-list dense class="skill-tree-settings__section skill-tree-settings__section--dense">
                  <div class="skill-tree-settings__field">
                    <div class="skill-tree-settings__label">
                      Toolbar-Padding
                    </div>

                    <BtnTabs
                      v-model="skillTreeSettingsStore.uiToolbarPadding"
                      :options="uiPaddingOptions"
                      no-caps
                      dense
                      flat
                      unelevated
                      toggle-color="primary"
                    />

                    <div class="skill-tree-settings__hint">
                      Äußeres Padding der Button-Zeile in der Toolbar.
                    </div>
                  </div>

                  <div class="skill-tree-settings__field">
                    <div class="skill-tree-settings__label">
                      Abstand zwischen Buttons
                    </div>

                    <BtnTabs
                      v-model="skillTreeSettingsStore.uiToolbarGap"
                      :options="uiGapOptions"
                      no-caps
                      dense
                      flat
                      unelevated
                      toggle-color="primary"
                    />
                  </div>

                  <div class="skill-tree-settings__field">
                    <div class="skill-tree-settings__label">
                      Toolbar-Rahmen
                    </div>

                    <BtnTabs
                      v-model="skillTreeSettingsStore.uiToolbarBorder"
                      :options="uiBorderOptions"
                      no-caps
                      dense
                      flat
                      unelevated
                      toggle-color="primary"
                    />
                  </div>

                  <div class="skill-tree-settings__field">
                    <div class="skill-tree-settings__label">
                      Button-Rahmen
                    </div>

                    <BtnTabs
                      v-model="skillTreeSettingsStore.uiButtonBorder"
                      :options="uiBorderOptions"
                      no-caps
                      dense
                      flat
                      unelevated
                      toggle-color="primary"
                    />
                  </div>

                  <div class="skill-tree-settings__field">
                    <div class="skill-tree-settings__label">
                      Rahmen „Skilltree auswählen“
                    </div>

                    <BtnTabs
                      v-model="skillTreeSettingsStore.uiTreeSelectBorder"
                      :options="uiTreeSelectBorderOptions"
                      no-caps
                      dense
                      flat
                      unelevated
                      toggle-color="primary"
                    />

                    <div class="skill-tree-settings__hint">
                      Eigener Rahmen nur für den Tree-Select, unabhängig von
                      Toolbar- und Button-Rahmen.
                    </div>
                  </div>

                  <div class="skill-tree-settings__field">
                    <div class="skill-tree-settings__label">
                      Toolbar-Hintergrund
                    </div>

                    <BtnTabs
                      v-model="skillTreeSettingsStore.uiToolbarBackground"
                      :options="uiToolbarBackgroundOptions"
                      no-caps
                      dense
                      flat
                      unelevated
                      toggle-color="primary"
                    />
                  </div>

                  <div class="skill-tree-settings__field">
                    <div class="skill-tree-settings__label">
                      Toolbar-Blur
                    </div>

                    <BtnTabs
                      v-model="skillTreeSettingsStore.uiToolbarBlur"
                      :options="uiToolbarBlurOptions"
                      no-caps
                      dense
                      flat
                      unelevated
                      toggle-color="primary"
                    />
                  </div>

                  <div
                    class="skill-tree-settings__field skill-tree-settings__field--inline skill-tree-settings__toggle-row"
                    @click="skillTreeSettingsStore.subtreeLegacyDesign = !skillTreeSettingsStore.subtreeLegacyDesign"
                  >
                    <div class="skill-tree-settings__label">
                      Subtree-Button: Alt-Design
                    </div>

                    <q-toggle
                      v-model="skillTreeSettingsStore.subtreeLegacyDesign"
                      dense
                      size="32px"
                      color="primary"
                      aria-label="Subtree-Button im alten Grau-Design"
                      @click.stop
                    />
                  </div>

                  <div class="skill-tree-settings__hint">
                    Aus: Primary-Optik wie „Verbindungen umwandeln“. An: altes
                    Grau mit hellem Rahmen.
                  </div>
                </q-list>
              </q-expansion-item>

              <q-separator/>

              <!-- FORTSCHRITT -->
              <q-expansion-item
                :key="`settings-progress-${settingsMenuVersion}`"
                group="skilltree-settings"
                dense
                expand-icon="mdi-chevron-right"
                expanded-icon="mdi-chevron-down"
                icon="mdi-chart-timeline-variant"
                :label="t('SkillTree.settings.progress')"
                @after-show="handleSettingsAfterShow"
              >
                <q-separator inset/>

                <q-list dense class="skill-tree-settings__section">
                  <div class="skill-tree-settings__field">
                    <div class="skill-tree-settings__label">{{ t('SkillTree.settings.progressAtNode') }}</div>

                    <q-option-group
                      :model-value="skillTreeSettingsStore.nodeProgressModes"
                      :options="progressModeOptions"
                      type="checkbox"
                      dense
                      class="skill-tree-settings__progress-modes"
                      @update:model-value="
                        value => skillTreeSettingsStore.nodeProgressModes = value
                      "
                    />

                    <div
                      class="skill-tree-settings__subfield"
                      :class="{
                        'skill-tree-settings__subfield--disabled':
                          !badgeModeActive
                      }"
                    >
                      <div class="skill-tree-settings__label">{{ t('SkillTree.settings.badgePlacement') }}</div>

                      <BtnTabs
                        v-model="skillTreeSettingsStore.nodeBadgePlacement"
                        :options="badgePlacementOptions"
                        :disable="!badgeModeActive"
                        no-caps
                        dense
                        unelevated
                        toggle-color="primary"
                        class="skill-tree-settings__badge-placement"
                      />
                    </div>
                  </div>

                  <q-item
                    tag="label"
                    dense
                    class="skill-tree-settings__option"
                  >
                    <q-item-section>
                      <q-item-label>{{ t('SkillTree.settings.shine') }}</q-item-label>
                      
                    </q-item-section>

                    <q-item-section side>
                      <q-toggle
                        v-model="skillTreeSettingsStore.masteryShine"
                        dense
                      />
                    </q-item-section>
                  </q-item>

                  <div class="skill-tree-settings__field">
                    <q-select
                      v-model="skillTreeSettingsStore.skillProgressDefaultDisplay"
                      :options="masteryModeOptions"
                      behavior="menu"
                      emit-value
                      map-options
                      dense
                      outlined
                      :label="t('SkillTree.settings.masteryDisplay')"
                      class="skill-tree-settings__select"
                    />
                  </div>

                  <div class="skill-tree-settings__field">
                    <q-select
                      v-model="skillTreeSettingsStore.skillXpDefaultDisplay"
                      :options="xpModeOptions"
                      behavior="menu"
                      emit-value
                      map-options
                      dense
                      outlined
                      :label="t('SkillTree.settings.xpDisplay')"
                      class="skill-tree-settings__select"
                    />
                  </div>

                  <div class="skill-tree-settings__field">
                    <q-select
                      v-model="skillTreeSettingsStore.levelNamingStyle"
                      :options="levelNamingOptions"
                      emit-value
                      map-options
                      dense
                      outlined
                      :label="t('SkillTree.settings.levelNames')"
                      class="skill-tree-settings__select"
                    />
                  </div>
                </q-list>
              </q-expansion-item>

            </q-list>
          </q-menu>
        </SkillTreeToolbarButton>
      </div>

        <!-- AUSWAHLMODUS: Links-Drag zieht eine Auswahlbox.
             Bei aktivem Modus klappt darunter eine zweite Schaltfläche
             ("Drawer") für das kollektive Umwandeln der Verbindungen aus. -->
        <div class="skill-tree-toolbar__selection-stack skill-tree-toolbar__desktop-edit">
          <SkillTreeToolbarButton
            icon="mdi-selection"
            :aria-label="isSelectionMode ? 'Auswahlmodus beenden' : 'Auswahlmodus aktivieren'"
            :aria-pressed="isSelectionMode"
            @click="isSelectionMode = !isSelectionMode" :variant="isSelectionMode ? 'active' : 'default'"
      >
            <q-tooltip>
              {{ isSelectionMode
                ? 'Auswahlmodus aktiv: Links ziehen = Auswahlbox. Strg+Klick ergänzt. Pannen mit Leertaste. Modus endet beim Verschieben.'
                : 'Auswahlmodus: Box aufziehen oder Strg+Klick; endet automatisch beim Verschieben.' }}
            </q-tooltip>
          </SkillTreeToolbarButton>

          <q-btn
            v-if="isSelectionMode && isEditMode"
            class="skill-tree-toolbar__bulk-btn"
            :class="{'skill-tree-toolbar__bulk-btn--empty': !selectedBulkEdges.length}"
            icon="mdi-swap-horizontal"
            dense
            flat
            :aria-label="`Verbindungen der markierten Nodes umwandeln (${selectedBulkEdges.length})`"
          >
            <q-badge
              v-if="selectedBulkEdges.length"
              class="skill-tree-toolbar__bulk-badge"
              color="primary"
              floating
              rounded
            >
              {{ selectedBulkEdges.length }}
            </q-badge>

            <q-tooltip>
              Verbindungen der markierten Nodes gemeinsam umwandeln
            </q-tooltip>

            <q-menu
              anchor="bottom left"
              self="top left"
            >
              <q-list dense class="skill-bulk-edge-menu">
                <q-item-label header>
                  Verbindungen der Auswahl
                </q-item-label>

                <q-item v-if="!selectedBulkNodeCount">
                  <q-item-section class="skill-bulk-edge-menu__hint">
                    Zuerst Nodes mit der Auswahlbox markieren.
                  </q-item-section>
                </q-item>

                <template v-else>
                  <q-item v-if="selectedBulkNodeCount < 2">
                    <q-item-section class="skill-bulk-edge-menu__hint">
                      Für das Umwandeln mindestens zwei Nodes markieren.
                    </q-item-section>
                  </q-item>

                  <template v-if="selectedBulkEdges.length">
                    <q-item>
                      <q-item-section class="skill-bulk-edge-menu__hint">
                        {{ selectedBulkEdges.length }}
                        {{ selectedBulkEdges.length === 1 ? 'Verbindung' : 'Verbindungen' }}
                        zwischen {{ selectedBulkNodeCount }} Nodes
                      </q-item-section>
                    </q-item>

                    <q-separator/>

                    <q-item
                      v-for="option in edgeTypeOptions"
                      :key="option.value"
                      clickable
                      v-close-popup
                      @click="convertSelectedEdges(option.value)"
                    >
                      <q-item-section avatar>
                        <span
                          class="skill-edge-type-line"
                          :class="`skill-edge-type-line--${option.value}`"
                        />
                      </q-item-section>

                      <q-item-section>
                        Alle auf „{{ option.label }}“
                      </q-item-section>

                      <q-item-section
                        v-if="selectedBulkCommonType === option.value"
                        side
                      >
                        <q-icon
                          name="check"
                          size="16px"
                        />
                      </q-item-section>
                    </q-item>
                  </template>

                  <q-separator/>

                  <q-item-label header>
                    Verbindungen lösen
                  </q-item-label>

                  <q-item
                    v-for="action in bulkResolveActions"
                    :key="action.kind"
                    clickable
                    :disable="bulkEdgeBuckets[action.kind].length === 0"
                    v-close-popup
                    @click="requestBulkEdgeResolve(action.kind)"
                  >
                    <q-item-section avatar>
                      <q-icon
                        :name="action.icon"
                        size="18px"
                      />
                    </q-item-section>

                    <q-item-section>
                      {{ action.label }}
                    </q-item-section>

                    <q-item-section side>
                      {{ bulkEdgeBuckets[action.kind].length }}
                    </q-item-section>
                  </q-item>
                </template>
              </q-list>
            </q-menu>
          </q-btn>
        </div>

        <!-- VIEW: Undo/Redo fuer den zuletzt fokussierten Bereich (Canvas/Detail) -->
        <SkillTreeToolbarButton
          v-if="!isEditMode && canUndoActiveHistory"
          class="skill-tree-toolbar__undo"
          icon="mdi-undo"
          :aria-label="activeUndoHistoryLabel
            ? `Rückgängig: ${activeUndoHistoryLabel}`
            : 'Rückgängig'"
          @click="undoActiveHistory()"
        >
          <q-tooltip>
            {{ activeUndoHistoryLabel
              ? `Rückgängig: ${activeUndoHistoryLabel}`
              : 'Rückgängig' }}
            (Strg+Z)
          </q-tooltip>
        </SkillTreeToolbarButton>

        <SkillTreeToolbarButton
          v-if="!isEditMode && canRedoActiveHistory"
          class="skill-tree-toolbar__redo"
          icon="mdi-redo"
          :aria-label="activeRedoHistoryLabel
            ? `Wiederholen: ${activeRedoHistoryLabel}`
            : 'Wiederholen'"
          @click="redoActiveHistory()"
        >
          <q-tooltip>
            {{ activeRedoHistoryLabel
              ? `Wiederholen: ${activeRedoHistoryLabel}`
              : 'Wiederholen' }}
            (Strg+Y)
          </q-tooltip>
        </SkillTreeToolbarButton>

      <!-- VIEW / EDIT UMSCHALTER (rechts neben dem Filter) -->
      <div class="skill-tree-toolbar__mode-stack">
        <SkillTreeToolbarButton
          class="skill-tree-toolbar__edit-toggle"
          :class="{ 'skill-tree-toolbar__edit-toggle--editing': isEditMode }"
          icon="mdi-pencil-outline"
          :variant="isEditMode ? 'secondary' : 'default'"
          :aria-label="isEditMode ? 'Bearbeitung beenden' : 'Bearbeitung aktivieren'"
          :aria-pressed="isEditMode"
          @click="isEditMode = !isEditMode"
        >
          <q-tooltip>
            {{ isEditMode ? 'Bearbeitung beenden' : 'Bearbeitung aktivieren' }}
            <KeyHint id="skilltree.edit-toggle"/>
          </q-tooltip>
        </SkillTreeToolbarButton>

        <!-- AUSFAHRBARE EDIT-TOOLBAR -->
        <div
          v-if="isEditMode"
          class="skill-tree-toolbar__edit-subbar"
        >
          <q-btn
            class="skill-tree-toolbar__subtree-btn"
            icon="mdi-undo"
            dense
            flat
            :disable="!canUndoActiveHistory"
            :aria-label="activeUndoHistoryLabel
              ? `Rückgängig: ${activeUndoHistoryLabel}`
              : 'Rückgängig'"
            @click="undoActiveHistory()"
          >
            <q-tooltip>
              {{ activeUndoHistoryLabel
                ? `Rückgängig: ${activeUndoHistoryLabel}`
                : 'Rückgängig' }}
              (Strg+Z)
            </q-tooltip>
          </q-btn>

          <q-btn
            class="skill-tree-toolbar__subtree-btn"
            icon="mdi-redo"
            dense
            flat
            :disable="!canRedoActiveHistory"
            :aria-label="activeRedoHistoryLabel
              ? `Wiederholen: ${activeRedoHistoryLabel}`
              : 'Wiederholen'"
            @click="redoActiveHistory()"
          >
            <q-tooltip>
              {{ activeRedoHistoryLabel
                ? `Wiederholen: ${activeRedoHistoryLabel}`
                : 'Wiederholen' }}
              (Strg+Y)
            </q-tooltip>
          </q-btn>

          <q-btn
            class="skill-tree-toolbar__subtree-btn"
            :class="{ 'skill-tree-toolbar__subtree-btn--active': isSubtreeDragMode }"
            icon="mdi-file-tree"
            dense
            flat
            :aria-label="isSubtreeDragMode
              ? 'Subtree-Drag deaktivieren'
              : 'Subtree-Drag aktivieren'"
            :aria-pressed="isSubtreeDragMode"
            @click="isSubtreeDragMode = !isSubtreeDragMode"
          >
            <q-tooltip>
              {{ isSubtreeDragMode
                ? 'Subtree-Drag aktiv: alle folgenden Skills wandern mit.'
                : 'Subtree-Drag aus: nur dieser Skill wird gezogen, die folgenden bleiben stehen.' }}
            </q-tooltip>
          </q-btn>
        </div>
      </div>

      <!-- NUR IM EDIT-MODUS: STRUKTUR ÄNDERN -->
      <div
        v-if="isEditMode"
        class="skill-tree-toolbar__edit-row"
      >
        <!-- + HINZUFÜGEN: SKILLS UND SUB-TREES -->
        <SkillTreeToolbarButton
          icon="add"
          aria-label="Knotenpunkt hinzufügen"
          :variant="showAddMenu ? 'accent' : 'secondary'"
        >
          <q-tooltip>
            Knotenpunkt hinzufügen
            <KeyHint id="skilltree.add-menu"/>
          </q-tooltip>

          <q-menu
            v-model="showAddMenu"
            :auto-close="false"
            :persistent="persistAddMenu"
            anchor="bottom left"
            self="top left"
          >
            <q-list
              dense
              class="skill-add-menu"
              style="min-width: 300px"
            >
              <q-item class="skill-add-menu__header">
                <q-item-section>
                  <q-item-label class="text-weight-bold">
                    Hinzufügen
                  </q-item-label>
                </q-item-section>

                <q-item-section side>
                  <q-btn
                    class="toolbar-btn"
                    flat
                    round
                    dense
                    icon="close"
                    aria-label="Menü schließen"
                    @click.stop="showAddMenu = false"
                  />
                </q-item-section>
              </q-item>

              <div class="skill-add-menu__hint">
                W/S oder Pfeile · Enter · Esc
              </div>

              <q-separator/>

              <q-item dense class="skill-add-menu__persist">
                <q-item-section>
                  <q-item-label>Dialog persistieren</q-item-label>
                  <q-item-label caption>
                    Menü bleibt nach dem Anlegen offen, bis du es schließt.
                  </q-item-label>
                </q-item-section>

                <q-item-section side>
                  <q-toggle
                    v-model="persistAddMenu"
                    dense
                    @click.stop
                  />
                </q-item-section>
              </q-item>

              <q-separator/>

              <q-item
                clickable
                @click="runAddMenuAction(addHeaderNode)"
              >
                <q-item-section avatar>
                  <q-icon
                    name="mdi-format-header-1"
                    size="20px"
                  />
                </q-item-section>

                <q-item-section>
                  <q-item-label>Header</q-item-label>
                </q-item-section>
              </q-item>

              <q-item
                clickable
                @click="runAddMenuAction(addSkill)"
              >
                <q-item-section avatar>
                  <q-icon
                    name="add"
                    size="20px"
                  />
                </q-item-section>

                <q-item-section>
                  <q-item-label>Skill</q-item-label>
                </q-item-section>
              </q-item>

              <q-item
                clickable
                @click="runAddMenuAction(addTextNode)"
              >
                <q-item-section avatar>
                  <q-icon
                    name="mdi-card-text-outline"
                    size="20px"
                  />
                </q-item-section>

                <q-item-section>
                  <q-item-label>Text</q-item-label>
                </q-item-section>
              </q-item>

              <q-item
                clickable
                @click="runAddMenuAction(addContentNode)"
              >
                <q-item-section avatar>
                  <q-icon
                    name="mdi-image-multiple-outline"
                    size="20px"
                  />
                </q-item-section>

                <q-item-section>
                  <q-item-label>Inhalt</q-item-label>
                </q-item-section>
              </q-item>

              <q-item
                clickable
                @click="runAddMenuAction(openTeleportDialog)"
              >
                <q-item-section avatar>
                  <q-icon
                    name="mdi-door-open"
                    size="20px"
                  />
                </q-item-section>

                <q-item-section>
                  <q-item-label>Teleport</q-item-label>
                </q-item-section>
              </q-item>

              <q-item
                clickable
                @click="runAddMenuAction(addClassNode)"
              >
                <q-item-section avatar>
                  <q-icon
                    name="mdi-account-star"
                    size="20px"
                  />
                </q-item-section>

                <q-item-section>
                  <q-item-label>Klasse</q-item-label>
                </q-item-section>
              </q-item>

              <q-item
                v-if="hasSkillClipboard"
                clickable
                @click="runAddMenuAction(pasteSkill)"
              >
                <q-item-section avatar>
                  <q-icon
                    name="mdi-content-paste"
                    size="20px"
                  />
                </q-item-section>

                <q-item-section>
                  <q-item-label>{{ pasteMenuLabel }}</q-item-label>
                </q-item-section>
              </q-item>

              <q-item
                v-if="hasSkillClipboard"
                clickable
                :disable="skillClipboardTeleportCount === 0"
                @click="runAddMenuAction(pasteTeleportSkills)"
              >
                <q-item-section avatar>
                  <q-icon
                    name="mdi-door-open"
                    size="20px"
                  />
                </q-item-section>

                <q-item-section>
                  <q-item-label>{{ pasteTeleportMenuLabel }}</q-item-label>
                </q-item-section>
              </q-item>

              <q-separator/>

              <q-item
                clickable
                @click="runAddMenuAction(() => openSubtreePicker('reference'))"
              >
                <q-item-section avatar>
                  <q-icon
                    name="mdi-card-text-outline"
                    size="20px"
                  />
                </q-item-section>

                <q-item-section>
                  <q-item-label>Verlinkung zu Tree</q-item-label>
                </q-item-section>
              </q-item>

              <q-item
                clickable
                @click="runAddMenuAction(() => openSubtreePicker('embedded'))"
              >
                <q-item-section avatar>
                  <q-icon
                    name="mdi-file-tree-outline"
                    size="20px"
                  />
                </q-item-section>

                <q-item-section>
                  <q-item-label>Sub-Tree</q-item-label>
                </q-item-section>
              </q-item>

              <q-separator/>

              <q-item
                clickable
                @click="runAddMenuAction(() => openExternalLinkDialog())"
              >
                <q-item-section avatar>
                  <q-icon
                    name="mdi-link-variant"
                    size="20px"
                  />
                </q-item-section>

                <q-item-section>
                  <q-item-label>External Link</q-item-label>
                </q-item-section>
              </q-item>
            </q-list>
          </q-menu>
        </SkillTreeToolbarButton>

        <!-- LAYOUT (Menü am Button) -->
        <q-btn
          class="skill-tree-toolbar__action skill-tree-toolbar__desktop-edit"
          :class="{
            'skill-tree-toolbar__action--accent': showLayoutConfirm,
            'skill-tree-toolbar__action--applying': layoutButtonApplying
          }"
          dense
          flat
          no-caps
          aria-label="Skilltree automatisch layouten"
        >
          <span class="skill-tree-toolbar__label">
            ✨ Layout
          </span>

          <span class="skill-tree-toolbar__icon">
            ✨
          </span>

          <q-tooltip>Skilltree automatisch layouten</q-tooltip>

          <q-menu
            ref="layoutMenu"
            class="skill-layout-menu"
            anchor="bottom left"
            self="top left"
            @before-show="prepareLayoutMenu"
            @show="showLayoutConfirm = true"
            @hide="showLayoutConfirm = false"
          >
            <div class="skill-layout-menu__body">
              <div class="skill-layout-menu__scroll">
                <div class="skill-layout-menu__layers-head">
                  <div class="skill-layout-menu__title">
                    ✨ Layout
                  </div>

                  <q-btn
                    class="toolbar-btn"
                    flat
                    dense
                    round
                    size="sm"
                    :icon="layoutLayerDragUnlocked
                      ? 'mdi-lock-open-variant-outline'
                      : 'mdi-lock-outline'"
                    :aria-pressed="layoutLayerDragUnlocked"
                    :aria-label="layoutLayerDragUnlocked
                      ? 'Layout-Reihenfolge sperren'
                      : 'Layout-Reihenfolge bearbeiten'"
                    @click="layoutLayerDragUnlocked = !layoutLayerDragUnlocked"
                  >
                    <q-tooltip>
                      {{ layoutLayerDragUnlocked
                        ? 'Layout-Reihenfolge sperren'
                        : 'Layout-Reihenfolge bearbeiten' }}
                    </q-tooltip>
                  </q-btn>
                </div>

                <q-expansion-item
                  v-model="layoutLayersExpanded"
                  dense
                  class="skill-layout-menu__expansion"
                  icon="mdi-layers-outline"
                  expand-icon="mdi-chevron-right"
                  expanded-icon="mdi-chevron-down"
                  label="Layouts"
                  :caption="layoutActiveLayerLabel"
                >
                  <div class="skill-layout-menu__layers">
                    <q-item
                      v-for="layer in LAYOUT_FIXED_LAYER_ENTRIES"
                      :key="layer.value"
                      clickable
                      dense
                      class="skill-layout-menu__layer"
                      :class="{
                        'skill-layout-menu__layer--active':
                          layoutActiveLayer === layer.value
                      }"
                      @click="activateLayoutLayer(layer.value)"
                    >
                      <q-item-section avatar>
                        <q-icon :name="layer.icon" size="16px" />
                      </q-item-section>

                      <q-item-section>
                        {{ layer.label }}
                        <span
                          v-if="layoutActiveLayer === layer.value"
                          class="skill-layout-menu__layer-state"
                        >
                          (aktiv)
                        </span>
                      </q-item-section>

                      <q-item-section
                        v-if="layoutActiveLayer === layer.value"
                        side
                      >
                        <q-icon name="mdi-check" size="14px" />
                      </q-item-section>
                    </q-item>

                    <VueDraggable
                      v-model="layoutCustomLayers"
                      :animation="140"
                      :disabled="!layoutLayerDragUnlocked"
                      handle=".skill-layout-menu__layer-drag"
                      filter=".no-drag"
                      :prevent-on-filter="false"
                      :fallback-tolerance="4"
                      force-fallback
                      fallback-on-body
                      ghost-class="skill-layout-menu__layer--drag-ghost"
                      class="skill-layout-menu__layers skill-layout-menu__layers--custom"
                      @end="handleLayoutLayerReorder"
                    >
                      <q-item
                        v-for="layer in layoutCustomLayers"
                        :key="layer.id"
                        clickable
                        dense
                        class="skill-layout-menu__layer"
                        :class="{
                          'skill-layout-menu__layer--active':
                            layoutActiveLayer === layer.id
                        }"
                        @click="activateLayoutLayer(layer.id)"
                      >
                        <q-item-section
                          v-if="layoutLayerDragUnlocked"
                          avatar
                          class="skill-layout-menu__layer-drag no-drag"
                          @click.stop.prevent
                        >
                          <q-icon name="mdi-drag-vertical" size="16px" />
                        </q-item-section>

                        <q-item-section avatar>
                          <q-icon name="mdi-layers-outline" size="16px" />
                        </q-item-section>

                        <q-item-section>
                          {{ layer.label }}
                          <span
                            v-if="layoutActiveLayer === layer.id"
                            class="skill-layout-menu__layer-state"
                          >
                            ({{ layoutLayerDirty
                              ? 'aktuell geändert'
                              : 'aktiv' }})
                          </span>
                        </q-item-section>

                        <q-item-section
                          v-if="layoutActiveLayer === layer.id"
                          side
                        >
                          <q-icon name="mdi-check" size="14px" />
                        </q-item-section>

                        <q-item-section
                          side
                          class="skill-layout-menu__layer-actions"
                        >
                          <q-btn
                            class="toolbar-btn no-drag"
                            flat
                            dense
                            round
                            size="sm"
                            icon="mdi-pencil-outline"
                            aria-label="Layout umbenennen"
                            @click.stop="startLayoutRename(layer)"
                          />

                          <q-btn
                            class="toolbar-btn no-drag"
                            flat
                            dense
                            round
                            size="sm"
                            icon="mdi-trash-can-outline"
                            aria-label="Layout löschen"
                            @click.stop="requestLayoutDelete(layer)"
                          />
                        </q-item-section>
                      </q-item>
                    </VueDraggable>

                    <q-item
                      clickable
                      dense
                      class="skill-layout-menu__layer skill-layout-menu__layer--add"
                      @click="addLayoutLayer"
                    >
                      <q-item-section avatar>
                        <q-icon name="mdi-plus" size="16px" />
                      </q-item-section>

                      <q-item-section>
                        Layout hinzufügen
                      </q-item-section>
                    </q-item>
                  </div>

                  <q-item
                    clickable
                    dense
                    class="skill-layout-menu__layer"
                    @click="resetDefaultLayoutLayer"
                  >
                    <q-item-section avatar>
                      <q-icon name="mdi-auto-fix" size="16px" />
                    </q-item-section>

                    <q-item-section>
                      Default neu layouten
                    </q-item-section>
                  </q-item>

                  <q-item
                    v-if="layoutActiveLayer === 'manual'"
                    clickable
                    dense
                    class="skill-layout-menu__layer"
                    @click="showManualLayoutResetConfirm = true"
                  >
                    <q-item-section avatar>
                      <q-icon name="mdi-backup-restore" size="16px" />
                    </q-item-section>

                    <q-item-section>
                      Manuell auf Default zurücksetzen
                    </q-item-section>
                  </q-item>
                </q-expansion-item>

                <q-separator />

                <q-expansion-item
                  v-model="layoutConnectionsExpanded"
                  dense
                  class="skill-layout-menu__expansion"
                  icon="mdi-vector-polyline"
                  expand-icon="mdi-chevron-right"
                  expanded-icon="mdi-chevron-down"
                  label="Verbindungen"
                  :caption="layoutConnectionsCaption"
                >
                  <div class="skill-layout-menu__connections">
                    <div class="skill-layout-menu__field">
                      <q-toggle
                        v-model="layoutEdgeStrengthModel"
                        dense
                        :label="layoutEdgeStrengthLabel"
                        class="skill-layout-menu__toggle"
                      />
                    </div>

                    <div class="skill-layout-menu__field">
                      <div class="skill-layout-menu__label">Verbindungsmodus</div>

                      <BtnTabs
                        v-model="treeMode"
                        :options="treeModeOptions"
                        design="a"
                        spread
                        class="skill-layout-menu__mode-tabs"
                      />
                    </div>

                    <div class="skill-layout-menu__field">
                      <q-select
                        v-model="skillTreeSettingsStore.defaultEdgeType"
                        :options="edgeTypeOptions"
                        option-label="label"
                        option-value="value"
                        emit-value
                        map-options
                        dense
                        outlined
                        options-dense
                        label="Neue Verbindungen"
                      >
                        <template #selected>
                          <span class="skill-tree-settings__edge-value">
                            <span
                              class="skill-edge-type-line"
                              :class="`skill-edge-type-line--${skillTreeSettingsStore.defaultEdgeType}`"
                            />

                            <span class="skill-edge-type-code">
                              {{ defaultEdgeTypeCode }}
                            </span>

                            {{ defaultEdgeTypeLabel }}
                          </span>
                        </template>

                        <template #option="scope">
                          <q-item v-bind="scope.itemProps" dense>
                            <q-item-section avatar>
                              <span class="skill-edge-type-avatar">
                                <span
                                  class="skill-edge-type-line"
                                  :class="`skill-edge-type-line--${scope.opt.value}`"
                                />

                                <span class="skill-edge-type-code">
                                  {{ scope.opt.code }}
                                </span>
                              </span>
                            </q-item-section>

                            <q-item-section>
                              <q-item-label>{{ scope.opt.label }}</q-item-label>
                            </q-item-section>
                          </q-item>
                        </template>
                      </q-select>
                    </div>

                    <div class="skill-layout-menu__field">
                      <q-select
                        v-model="skillTreeSettingsStore.hauptpfadLayout"
                        :options="hauptpfadLayoutOptions"
                        option-label="label"
                        option-value="value"
                        emit-value
                        map-options
                        dense
                        outlined
                        label="Q-Nodes anordnen"
                      >
                        <template #option="scope">
                          <q-item v-bind="scope.itemProps">
                            <q-item-section>
                              <q-item-label>{{ scope.opt.label }}</q-item-label>
                              <q-item-label caption>
                                {{ scope.opt.caption }}
                              </q-item-label>
                            </q-item-section>
                          </q-item>
                        </template>
                      </q-select>

                      <div class="skill-layout-menu__caption">
                        {{ hauptpfadLayoutCaption }}
                      </div>

                      <div
                        v-if="hauptpfadComponents.count > 0 && hauptpfadComponents.components > 1"
                        class="skill-layout-menu__caption skill-layout-menu__caption--warn"
                      >
                        Q-Kette unterbrochen: {{ hauptpfadComponents.count }}
                        Q-Nodes in {{ hauptpfadComponents.components }} Gruppen.
                      </div>
                    </div>
                  </div>
                </q-expansion-item>

                <q-separator />

                <div class="skill-layout-menu__hint">
                  Ordnet alle <strong>sichtbaren</strong> Nodes neu an.
                  Eingeklappte/ausgeblendete bleiben, manuell verschobene
                  Positionen gehen verloren.
                </div>

                <q-select
                  v-model="pendingLayoutStrategy"
                  :options="layoutStrategyOptions"
                  option-label="label"
                  option-value="value"
                  emit-value
                  map-options
                  dense
                  outlined
                  label="Strategie"
                >
                  <template #option="scope">
                    <q-item v-bind="scope.itemProps">
                      <q-item-section>
                        <q-item-label>{{ scope.opt.label }}</q-item-label>
                        <q-item-label caption>
                          {{ scope.opt.caption }}
                        </q-item-label>
                      </q-item-section>
                    </q-item>
                  </template>
                </q-select>

                <div class="skill-layout-menu__caption">
                  {{ layoutStrategyCaption(pendingLayoutStrategy) }}
                </div>

                <div class="skill-layout-menu__field">
                  <div class="skill-layout-menu__label">Abstand</div>

                  <BtnTabs
                    v-model="skillTreeSettingsStore.layoutSpacing"
                    :options="layoutSpacingOptions"
                    dense
                    no-caps
                    unelevated
                    toggle-color="primary"
                  />
                </div>

                <div class="skill-layout-menu__field">
                  <div class="skill-layout-menu__label-row">
                    <div class="skill-layout-menu__label">Auto-Layout</div>

                    <MiniInfoIcon
                      text="Auto ordnet nach dem Ausklappen eines Zweigs oder einer neuen Verbindung neu an (nur im Edit-Modus, nie beim Einklappen)."
                    />
                  </div>

                  <BtnTabs
                    v-model="skillTreeSettingsStore.layoutAuto"
                    :options="layoutAutoOptions"
                    dense
                    no-caps
                    unelevated
                    toggle-color="primary"
                  />
                </div>

                <template v-if="pendingLayoutNeedsFocus">
                  <div
                    v-if="layoutFocusTargetLabel"
                    class="skill-layout-menu__caption"
                  >
                    Fokus: {{ layoutFocusTargetLabel }}
                  </div>
                  <div
                    v-else
                    class="skill-layout-menu__caption skill-layout-menu__caption--warn"
                  >
                    Zuerst einen Skill im Canvas auswählen.
                  </div>
                </template>
              </div>

              <q-separator />

              <div class="skill-layout-menu__actions">
                <q-btn
                  class="toolbar-btn"
                  flat
                  no-caps
                  label="Schließen"
                  v-close-popup
                />

                <q-space />

                <q-btn
                  unelevated
                  color="primary"
                  no-caps
                  label="Layout anwenden"
                  @click="confirmLayout"
                />
              </div>
            </div>
          </q-menu>
        </q-btn>
      </div>


      <!-- SETTINGS -->
      <!-- TRAININGS-PLAYLIST (Staging für den Workout Builder) -->
      <SkillTreeToolbarButton
        v-if="workoutSkillPlaylistCount > 0"
        class="skill-tree-toolbar__desktop-only"
        icon="mdi-playlist-play"
        :aria-label="t('SkillTree.playlist.title')"
      >
        <q-badge
          v-if="workoutSkillPlaylistCount > 0"
          class="skill-playlist-badge"
          color="primary"
          floating
          rounded
        >
          {{ workoutSkillPlaylistCount }}
        </q-badge>

        <q-tooltip>{{ t('SkillTree.playlist.title') }}</q-tooltip>

        <q-menu
          v-model="showPlaylistMenu"
          class="skill-playlist-menu"
          anchor="bottom right"
          self="top right"
        >
          <div class="skill-playlist-menu__body">
            <div class="skill-playlist-menu__title">
              {{ t('SkillTree.playlist.title') }}
            </div>

            <VueDraggable
              v-if="workoutSkillPlaylist.length"
              v-model="workoutSkillPlaylist"
              :animation="150"
              handle=".skill-playlist-menu__drag"
              class="skill-playlist-menu__list"
            >
              <div
                v-for="item in workoutSkillPlaylist"
                :key="item.key"
                class="skill-playlist-menu__row"
              >
                <span
                  class="skill-playlist-menu__drag"
                  @click.stop.prevent
                >
                  <q-icon name="mdi-drag-vertical" size="16px" />
                </span>

                <div class="skill-playlist-menu__text">
                  <div class="skill-playlist-menu__name">
                    {{ item.name }}
                  </div>

                  <div
                    v-if="workoutPlaylistItemMeta(item)"
                    class="skill-playlist-menu__meta"
                  >
                    {{ workoutPlaylistItemMeta(item) }}
                  </div>
                </div>

                <q-btn
                  class="toolbar-btn"
                  flat
                  dense
                  round
                  icon="mdi-close"
                  size="14px"
                  :aria-label="t('SkillTree.playlist.removeItem')"
                  @click.stop="removeWorkoutSkillPlaylistItem(item.key)"
                />
              </div>
            </VueDraggable>

            <div
              v-else
              class="skill-playlist-menu__empty"
            >
              {{ t('SkillTree.playlist.empty') }}
            </div>

            <div class="skill-playlist-menu__actions">
              <q-btn
                flat
                dense
                no-caps
                color="negative"
                class="skill-playlist-menu__clear toolbar-btn"
                :label="t('SkillTree.playlist.clear')"
                :disable="!workoutSkillPlaylist.length"
                @click="requestClearWorkoutSkillPlaylist"
              />

              <q-btn
                unelevated
                no-caps
                color="primary"
                icon="mdi-playlist-play"
                class="skill-playlist-menu__insert"
                :label="t('SkillTree.playlist.insert')"
                :disable="!workoutSkillPlaylist.length"
                @click="insertWorkoutSkillPlaylist"
              />
            </div>
          </div>
        </q-menu>
      </SkillTreeToolbarButton>

      <!-- MOBIL: Trainings-Playlist als Dialog (Button wandert ins Menü). -->
      <q-dialog v-model="showPlaylistDialog">
        <q-card class="skill-playlist-dialog">
          <q-card-section class="row items-center justify-between">
            <div class="text-subtitle1 text-weight-medium">
              {{ t('SkillTree.playlist.title') }}
            </div>

            <q-btn
              class="toolbar-btn"
              flat
              round
              dense
              icon="close"
              aria-label="Schließen"
              v-close-popup
            />
          </q-card-section>

          <q-separator/>

          <q-card-section class="skill-playlist-dialog__body">
            <VueDraggable
              v-if="workoutSkillPlaylist.length"
              v-model="workoutSkillPlaylist"
              :animation="150"
              handle=".skill-playlist-dialog__drag"
              class="skill-playlist-dialog__list"
            >
              <div
                v-for="item in workoutSkillPlaylist"
                :key="item.key"
                class="skill-playlist-dialog__row"
              >
                <span class="skill-playlist-dialog__drag">
                  <q-icon name="mdi-drag-vertical" size="16px" />
                </span>

                <div class="skill-playlist-dialog__text">
                  <div class="skill-playlist-dialog__name">
                    {{ item.name }}
                  </div>

                  <div
                    v-if="workoutPlaylistItemMeta(item)"
                    class="skill-playlist-dialog__meta"
                  >
                    {{ workoutPlaylistItemMeta(item) }}
                  </div>
                </div>

                <q-btn
                  class="toolbar-btn"
                  flat
                  dense
                  round
                  icon="mdi-close"
                  size="14px"
                  :aria-label="t('SkillTree.playlist.removeItem')"
                  @click.stop="removeWorkoutSkillPlaylistItem(item.key)"
                />
              </div>
            </VueDraggable>

            <div
              v-else
              class="skill-playlist-dialog__empty"
            >
              {{ t('SkillTree.playlist.empty') }}
            </div>
          </q-card-section>

          <q-card-actions align="between">
            <q-btn
              flat
              dense
              no-caps
              color="negative"
              class="toolbar-btn"
              :label="t('SkillTree.playlist.clear')"
              :disable="!workoutSkillPlaylist.length"
              @click="requestClearWorkoutSkillPlaylist"
            />

            <q-btn
              unelevated
              no-caps
              color="primary"
              icon="mdi-playlist-play"
              :label="t('SkillTree.playlist.insert')"
              :disable="!workoutSkillPlaylist.length"
              @click="insertWorkoutSkillPlaylist"
            />
          </q-card-actions>
        </q-card>
      </q-dialog>

      <!-- MOBIL: Die Toolbar-Aktionen in einem Menü bündeln, damit die
           Leiste auf schmalen Screens nicht überläuft. Vollbild ist auch
           außerhalb des Edit-Modus verfügbar. -->
      <SkillTreeToolbarButton
        v-if="workoutSkillPlaylistCount > 0 || AppFullscreen.isCapable"
        class="skill-tree-toolbar__mobile-menu"
        icon="mdi-dots-horizontal"
        :aria-label="workoutSkillPlaylistCount > 0
          ? `Weitere Optionen, ${workoutSkillPlaylistCount} Video${workoutSkillPlaylistCount === 1 ? '' : 's'} in der Trainings-Playlist`
          : 'Weitere Optionen'"
      >
        <q-badge
          v-if="workoutSkillPlaylistCount > 0"
          class="skill-playlist-badge"
          color="primary"
          floating
          rounded
        >
          {{ workoutSkillPlaylistCount }}
        </q-badge>

        <q-menu
          anchor="bottom right"
          self="top right"
        >
          <q-list dense style="min-width: 220px">
            <q-item
              v-if="workoutSkillPlaylistCount > 0"
              clickable
              v-close-popup
              @click="showPlaylistDialog = true"
            >
              <q-item-section avatar>
                <q-icon
                  name="mdi-playlist-play"
                  size="18px"
                />
              </q-item-section>

              <q-item-section>
                {{ t('SkillTree.playlist.title') }}
              </q-item-section>

              <q-item-section
                v-if="workoutSkillPlaylistCount > 0"
                side
              >
                <q-badge color="primary" rounded>
                  {{ workoutSkillPlaylistCount }}
                </q-badge>
              </q-item-section>
            </q-item>

            <q-separator v-if="workoutSkillPlaylistCount > 0 && AppFullscreen.isCapable"/>

            <q-item
              v-if="AppFullscreen.isCapable"
              clickable
              v-close-popup
              @click="toggleFullscreen"
            >
              <q-item-section avatar>
                <q-icon
                  :name="isFullscreen ? 'mdi-fullscreen-exit' : 'mdi-fullscreen'"
                  size="18px"
                />
              </q-item-section>

              <q-item-section>
                {{ isFullscreen ? 'Vollbild beenden' : 'Vollbild' }}
              </q-item-section>
            </q-item>
          </q-list>
        </q-menu>
      </SkillTreeToolbarButton>

    </div>

    <!-- RECHTE TOOLBAR: Ansicht & Layout, nur ohne Main-Header.
         Gleiche Karte/Optik wie links, eigener Rand rechts. -->
    <div
      v-if="!layoutHeaderStore.headerVisible"
      class="skill-tree-toolbar skill-tree-toolbar--right"
    >
      <SkillTreeToolbarButton
        icon="mdi-aspect-ratio"
        aria-label="Ansicht und Layout"
      >
        <q-tooltip>Ansicht &amp; Layout</q-tooltip>

        <q-menu
          anchor="bottom right"
          self="top right"
        >
          <q-list dense style="min-width: 260px">
            <q-item
              clickable
              v-close-popup
              @click="layoutHeaderStore.revealHeader(true)"
            >
              <q-item-section avatar>
                <q-icon
                  name="mdi-chevron-down"
                  size="18px"
                />
              </q-item-section>

              <q-item-section>Header anzeigen</q-item-section>
            </q-item>

            <q-item
              v-if="AppFullscreen.isCapable"
              clickable
              v-close-popup
              @click="toggleFullscreen"
            >
              <q-item-section avatar>
                <q-icon
                  :name="isFullscreen ? 'mdi-fullscreen-exit' : 'mdi-fullscreen'"
                  size="18px"
                />
              </q-item-section>

              <q-item-section>
                {{ isFullscreen ? 'Vollbild beenden' : 'Vollbild' }}
              </q-item-section>
            </q-item>

            <q-separator/>

            <div class="q-px-md q-py-sm">
              <ToolSwitcherSelect class="full-width"/>
            </div>
          </q-list>
        </q-menu>
      </SkillTreeToolbarButton>
    </div>

    <!-- LERN-TOUR: Schrittsteuerung über dem Canvas -->
    <div
      v-if="learningTour.active"
      class="skill-learn-bar"
    >
      <div class="skill-learn-bar__row">
      <q-btn
        class="toolbar-btn"
        flat
        dense
        round
        icon="mdi-chevron-left"
        :disable="learningTour.index <= 0"
        aria-label="Vorheriger Skill"
        @click="learningTourStep(-1)"
      >
        <q-tooltip>Vorheriger Skill</q-tooltip>
      </q-btn>

      <q-btn
        class="toolbar-btn"
        flat
        dense
        round
        icon="mdi-chevron-up"
        :disable="learningTour.index <= 0"
        aria-label="Vorheriger Skill (hoch)"
        @click="learningTourStep(-1)"
      >
        <q-tooltip>Hoch (vorheriger Skill)</q-tooltip>
      </q-btn>

      <div class="skill-learn-bar__meta">
        <span class="skill-learn-bar__count">
          {{ learningTourModeLabel }} · {{ learningTour.index + 1 }} / {{ learningTourTotal }}
        </span>
        <span class="skill-learn-bar__title">
          {{ learningTourTitle }}
        </span>
      </div>

      <LearningTourAutoMenu />

      <q-btn
        class="toolbar-btn"
        flat
        dense
        round
        icon="mdi-chevron-down"
        :disable="learningTour.index >= learningTourTotal - 1"
        aria-label="Nächster Skill (runter)"
        @click="learningTourStep(1)"
      >
        <q-tooltip>Runter (nächster Skill)</q-tooltip>
      </q-btn>

      <q-btn
        class="toolbar-btn"
        flat
        dense
        round
        icon="mdi-chevron-right"
        :disable="learningTour.index >= learningTourTotal - 1"
        aria-label="Nächster Skill"
        @click="learningTourStep(1)"
      >
        <q-tooltip>Nächster Skill</q-tooltip>
      </q-btn>

      <q-btn
        class="toolbar-btn"
        flat
        dense
        round
        icon="mdi-close"
        aria-label="Tour beenden"
        @click="stopLearningTour"
      >
        <q-tooltip>Tour beenden</q-tooltip>
      </q-btn>
      </div>

      <q-linear-progress
        class="skill-learn-bar__progress"
        :value="learningTourProgress"
        size="3px"
        rounded
        color="primary"
        track-color="transparent"
        aria-label="Fortschritt der Lern-Tour"
      />
    </div>

    <!-- VERBINDUNGS-BUBBLE -->
    <!-- Nur im Edit-Modus und nur, solange der Zeiger über der Linie ist. -->
    <div
      v-if="isEditMode && hoveredEdge"
      class="skill-edge-bubble"
      :style="{left: `${hoveredEdge.x}px`, top: `${hoveredEdge.y}px`}"
      @pointerdown.stop="activateCanvasHistory"
      @mouseenter="cancelEdgeBubbleHide"
      @mouseleave="scheduleEdgeBubbleHide"
    >
      <q-btn
        class="skill-edge-bubble__btn"
        round
        dense
        flat
        icon="mdi-dots-horizontal"
        aria-label="Verbindung bearbeiten"
        :style="{
          width: `${hoveredEdge.size}px`,
          height: `${hoveredEdge.size}px`,
          minWidth: `${hoveredEdge.size}px`,
          minHeight: `${hoveredEdge.size}px`,
          fontSize: `${hoveredEdge.iconSize}px`
        }"
      >
        <q-menu
          anchor="bottom middle"
          self="top middle"
          :offset="[0, 0]"
          @show="onEdgeMenuShow"
          @hide="onEdgeMenuHide"
        >
          <q-list dense style="min-width: 200px">
            <q-item-label header>
              Verbindung
            </q-item-label>

            <template v-if="edgeTypeSelectionOptionVisible">
              <q-item dense>
                <q-item-section>
                  <q-checkbox
                    v-model="applyEdgeTypeToSelection"
                    dense
                    size="sm"
                    label="Auf Auswahl anwenden"
                  />

                  <div class="skill-edge-bubble__bulk-hint">
                    {{ selectedBulkNodeCount }} markierte Nodes ·
                    {{ selectedBulkEdges.length }}
                    {{ selectedBulkEdges.length === 1 ? 'Verbindung' : 'Verbindungen' }}
                  </div>
                </q-item-section>
              </q-item>

              <q-separator/>
            </template>

            <q-item
              v-for="option in hoveredEdgeTypeOptions"
              :key="option.value"
              clickable
              v-close-popup
              @click="setEdgeType(hoveredEdge.id, option.value)"
            >
              <q-item-section avatar>
                <span class="skill-edge-type-avatar">
                  <span
                    class="skill-edge-type-line"
                    :class="`skill-edge-type-line--${option.value}`"
                  />

                  <span class="skill-edge-type-code">
                    {{ option.code }}
                  </span>
                </span>
              </q-item-section>

              <q-item-section>
                <q-item-label>{{ option.label }}</q-item-label>
              </q-item-section>

              <q-item-section
                v-if="hoveredEdgeType === option.value"
                side
              >
                <q-icon
                  name="check"
                  size="16px"
                />
              </q-item-section>
            </q-item>

            <q-separator/>

            <q-item
              clickable
              v-close-popup
              class="text-negative"
              @click="deleteEdge(hoveredEdge.id)"
            >
              <q-item-section avatar>
                <q-icon
                  name="mdi-link-variant-off"
                  size="18px"
                />
              </q-item-section>

              <q-item-section>
                Verbindung löschen
              </q-item-section>
            </q-item>
          </q-list>
        </q-menu>
      </q-btn>
    </div>

    <!-- SKILL TREE -->
    <!-- Hinweis: min/max zoom noch woanders deklariert -->
    <VueFlow
      ref="vueFlow"
      :zoom-on-pinch="false"
      :zoom-on-double-click="false"
      @pointerdown.capture="activateCanvasHistory"
      @wheel.capture="handlePinchZoom"
      @viewport-change="handleViewportChange"
      :nodes="flowNodes"
      :edges="flowEdges"
      :node-types="nodeTypes"
      :edge-types="edgeTypes"
      :min-zoom="minZoom"
      :max-zoom="8"
      :only-render-visible-elements="!renderAllNodes && !layoutRenderLock && treeMode !== 'universe'"
      :select-nodes-on-drag="false"
      :elevate-nodes-on-select="false"
      :elevate-edges-on-select="false"
      :nodes-draggable="isEditMode"
      :nodes-connectable="isEditMode"
      :elements-selectable="isEditMode || isSelectionMode || multiSelectModifierActive"
      :delete-key-code="isEditMode ? 'Backspace' : null"
      :node-drag-threshold="nodeDragThreshold"
      :pane-click-distance="CLICK_TOLERANCE_PX"
      @node-click="handleNodeClick"
      @node-dblclick="handleNodeDoubleClick"
      @node-mouse-enter="handleNodeMouseEnter"
      @node-mouse-leave="handleNodeMouseLeave"
      @node-drag="handleSubtreeCardDrag"
      @node-drag-stop="handleNodeDragStop"
      @selection-drag-stop="handleSelectedNodesDragStop"
      @pane-click="onPaneClick"
      @nodes-change="handleNodesChange"
      @connect="handleConnect"
      @move-start="handleVueFlowMoveStart"
      @move="handleVueFlowMove"
      @move-end="handleVueFlowMoveEnd"
      :pan-on-drag="isSelectionMode && !isSpacePanning ? false : true"
      :selection-key-code="selectionKeyCode"
      multi-selection-key-code="Control"
      @selection-end="handleSelectionEnd"
      @node-drag-start="handleNodeDragStart"
      selection-mode="partial"
    >
      <!--      <Background/>-->
      <!-- Zoom + Fit View. Der Interaktions-Lock ist überflüssig: Im
           View-Modus sind Nodes nicht selektierbar/draggbar, im Edit-Modus
           steuert der Modus-Umschalter die Interaktion.
           Die ±-Buttons sind per Slot ersetzt: identische Optik, aber
           ×2/÷2 statt der 1,2-Schritte von Vue Flow. -->
      <Controls :show-interactive="false">
        <template #control-fit-view>
          <ControlButton
            class="vue-flow__controls-fitview"
            aria-label="Alles einpassen"
            title="Alles einpassen"
            @click="fitContentSmart"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 32 30"
            >
              <path d="M3.692 4.63c0-.53.4-.938.939-.938h5.215V0H4.708C2.13 0 0 2.054 0 4.63v5.216h3.692V4.631zM27.354 0h-5.2v3.692h5.17c.53 0 .984.4.984.939v5.215H32V4.631A4.624 4.624 0 0 0 27.354 0zm.954 24.83c0 .532-.4.94-.939.94h-5.215v3.768h5.215c2.577 0 4.631-2.13 4.631-4.707v-5.139h-3.692v5.139zm-23.677.94a.919.919 0 0 1-.939-.94v-5.138H0v5.139c0 2.577 2.13 4.707 4.708 4.707h5.138V25.77H4.631z" />
            </svg>
          </ControlButton>
        </template>

        <template #control-zoom-in>
          <ControlButton
            class="vue-flow__controls-zoomin"
            :disabled="zoomInDisabled"
            aria-label="Hineinzoomen (×2)"
            title="Hineinzoomen (×2)"
            @click="stepZoom(1)"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 32 32"
            >
              <path d="M32 18.133H18.133V32h-4.266V18.133H0v-4.266h13.867V0h4.266v13.867H32z" />
            </svg>
          </ControlButton>
        </template>

        <template #control-zoom-out>
          <ControlButton
            class="vue-flow__controls-zoomout"
            :disabled="zoomOutDisabled"
            aria-label="Herauszoomen (÷2)"
            title="Herauszoomen (÷2)"
            @click="stepZoom(-1)"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 32 5"
            >
              <path d="M0 0h32v4.2H0z" />
            </svg>
          </ControlButton>
        </template>
      </Controls>
    </VueFlow>

    <!-- SCHNELLREGEL (vertikal, links neben dem Vue-Flow-Menü) -->
    <q-card
      flat
      class="skill-tree-quick-sliders"
      aria-label="Zoom und Mitwachsen"
    >
      <div class="skill-tree-quick-sliders__col">
        <q-icon
          name="mdi-magnify"
          size="12px"
          class="skill-tree-quick-sliders__icon"
          aria-hidden="true"
        >
          <q-tooltip>Zoom</q-tooltip>
        </q-icon>

        <q-slider
          v-model="zoomSliderValue"
          vertical
          :min="0"
          :max="100"
          :step="1"
          class="skill-tree-quick-sliders__slider"
          color="primary"
          track-size="2px"
          thumb-size="10px"
          aria-label="Zoom"
        >
          <q-tooltip>{{ Math.round(viewportZoom * 100) }} %</q-tooltip>
        </q-slider>
      </div>

      <div class="skill-tree-quick-sliders__col">
        <q-btn
          class="skill-tree-quick-sliders__toggle"
          :class="{
            'skill-tree-quick-sliders__toggle--off': !nodeGrowthEnabled
          }"
          flat
          dense
          round
          size="10px"
          icon="mdi-arrow-expand-all"
          :aria-pressed="nodeGrowthEnabled"
          aria-label="Mitwachsen an oder aus"
          @click="nodeGrowthEnabled = !nodeGrowthEnabled"
        >
          <q-tooltip>
            Mitwachsen {{ nodeGrowthEnabled ? 'aus' : 'an' }}
          </q-tooltip>
        </q-btn>

        <q-slider
          v-model="growthSliderValue"
          vertical
          :min="100"
          :max="400"
          :step="5"
          class="skill-tree-quick-sliders__slider"
          color="primary"
          track-size="2px"
          thumb-size="10px"
          aria-label="Mitwachsen der Nodes"
        >
          <q-tooltip>
            Mitwachsen
            {{ nodeGrowthEnabled ? nodeGrowthMax : 100 }} %
          </q-tooltip>
        </q-slider>
      </div>
    </q-card>

    <!-- DETAIL PANEL -->
    <SkillDetailPanel
      v-if="selectedNode"
      :show="true"
      :show-footer="selectedNode.type === 'skill'"
      draggable
      :class="[
        isHeaderNode
          ? 'skill-detail-panel--header-node'
          : `skill-detail-panel--rarity-${selectedNode.data.rarity}`,
        {'skill-detail-panel--mastered': !isHeaderNode && stateChipMastered},
        {'skill-detail-panel--mobile-dragging': isMobileSheetDragging}]"
      :style="{'--mobile-sheet-height': `${mobileSheetHeight}vh`}"
      @pointerdown.capture="activatePanelHistory"
      @focusin.capture="activatePanelHistory"
      @focusout.capture="handlePanelHistoryFocusOut"
      @pointerdown="keepTreeMenuOpenOnPanelInteraction"
      @click="keepTreeMenuOpenOnPanelInteraction"
      @focusin="keepTreeMenuOpenOnPanelInteraction"
      @dragstart="startMobileSheetDrag"
      @dragmove="handleMobileSheetDrag"
      @dragend="endMobileSheetDrag"
    >
      <template #header>
      <!-- HEADER: Titel links (umbruchfähig), Edit/View rechts in Zeile 1 -->
      <div class="skill-detail-panel__header">
        <div class="skill-detail-panel__header-main">
          <div class="skill-detail-panel__heading">
            <div class="skill-detail-panel__title">
              {{ selectedNode.data.title }}
            </div>
          </div>

          <div
            v-if="detailPanelEditable"
            class="skill-detail-panel__header-actions"
          >
            <q-btn
              flat
              round
              dense
              class="toolbar-btn"
              :icon="detailEditMode ? 'visibility' : 'edit'"
              :aria-label="detailEditMode
                ? 'Detail-Ansicht anzeigen'
                : 'Detail-Bearbeitung aktivieren'"
              :aria-pressed="detailEditMode"
              @click="detailEditMode = !detailEditMode"
            >
              <q-tooltip>
                {{ detailEditMode ? 'Detail-Ansicht' : 'Detail bearbeiten' }}
              </q-tooltip>
            </q-btn>
          </div>
        </div>
      </div>
      </template>

      <template #content>
      <!-- INHALTE -->
        <!-- Cover/Icon: klickbar (Edit) → Icon/Bild-Menü. -->
        <IconImageMenu
          :icon="selectedNode.data.icon || ''"
          :image="selectedNode.data.image || ''"
          :alt="selectedNode.data.title"
          :round="treeNodeShape === 'round'"
          :editable="detailEditMode &&
            !selectedNodeIsEmbedded &&
            selectedNode.type === 'skill'"
          :uploading="isUploadingSkillImage"
          :upload-meta="uploadedSkillImageMeta"
          @update:icon="updateSkill('icon', $event)"
          @update:image="updateSkill('image', $event)"
          @upload="uploadSkillImageFile"
          @remove-image="removeSkillImage"
        />

        <!-- HEADER NODE: ONLY TITLE -->
        <template v-if="isHeaderNode">

          <!-- VIEW MODE -->
          <div
            v-if="!detailEditMode"
            class="skill-detail-panel__description"
          >
            Abschnitts-Header. Keine Werte, keine Inhalte – nur ein Titel.
            <template v-if="selectedNode.data.scopeRoot">
              <br>
              Wird im 3-Panel-View als eigener Teil-Tree angeboten.
            </template>
          </div>

          <!-- EDIT MODE -->
          <div
            v-else
            class="skill-detail-panel__field"
          >
            <div class="skill-detail-panel__label-row">
              <label>Titel</label>

              <TitleVariantsMenu
                :key="`title-variants-${selectedNode.id}`"
                :node-id="selectedNode.id"
                :title="selectedNode.data.title || ''"
                :variants="selectedNode.data.titleVariants || []"
                :disabled="selectedNodeIsEmbedded"
                @update="(titles, nodeId) => updateNodeTitles(nodeId || selectedNode.id, titles)"
              />
            </div>

            <textarea
              v-if="selectedNode.data.multiline"
              rows="2"
              class="skill-detail-panel__title-textarea"
              :value="selectedNode.data.title"
              @input="updateSkill('title', $event.target.value)"
            />

            <input
              v-else
              :value="selectedNode.data.title"
              type="text"
              @input="updateSkill('title', $event.target.value)"
            />

            <div class="skill-detail-panel__header-options">
              <div class="skill-detail-panel__header-option">
                <div class="skill-detail-panel__header-option-text">
                  <span class="skill-detail-panel__header-option-label">
                    Mehrzeilig
                  </span>
                  <span class="skill-detail-panel__header-option-hint">
                    Titel darf über mehrere Zeilen laufen.
                  </span>
                </div>

                <q-checkbox
                  dense
                  size="sm"
                  aria-label="Titel mehrzeilig"
                  :model-value="Boolean(selectedNode.data.multiline)"
                  @update:model-value="updateSkill('multiline', $event)"
                />
              </div>

              <q-separator class="skill-detail-panel__header-option-separator" />

              <div class="skill-detail-panel__header-option">
                <div class="skill-detail-panel__header-option-text">
                  <span class="skill-detail-panel__header-option-label">
                    Als Teil-Tree anbieten
                  </span>
                  <span class="skill-detail-panel__header-option-hint">
                    Erscheint im 3-Panel-View als eigener Eintrag unter
                    diesem Tree.
                  </span>
                </div>

                <q-toggle
                  dense
                  size="sm"
                  aria-label="Als Teil-Tree anbieten"
                  :model-value="Boolean(selectedNode.data.scopeRoot)"
                  @update:model-value="updateSkill('scopeRoot', $event)"
                />
              </div>
            </div>
          </div>

        </template>

        <!-- CLASS NODE: Name + Bild (Details im Bild-Menü) -->
        <template v-else-if="isClassNode">

          <!-- VIEW MODE -->
          <template v-if="!detailEditMode">
            <div class="skill-detail-panel__field">
              <label>Name</label>

              <div class="skill-detail-panel__class-name">
                {{ selectedNode.data.title || 'Ohne Namen' }}
              </div>
            </div>

            <div class="skill-detail-panel__field">
              <label>Bild</label>

              <img
                v-if="selectedNode.data.image"
                :src="selectedNode.data.image"
                class="skill-detail-panel__class-preview"
                alt=""
              >

              <div
                v-else
                class="skill-detail-panel__class-preview
                  skill-detail-panel__class-preview--empty"
              >
                Kein Bild
              </div>
            </div>
          </template>

          <!-- EDIT MODE -->
          <template v-else>
            <div class="skill-detail-panel__field">
              <div class="skill-detail-panel__label-row">
                <label>Name</label>

                <TitleVariantsMenu
                  :key="`title-variants-${selectedNode.id}`"
                :node-id="selectedNode.id"
                  heading="Name"
                  :title="selectedNode.data.title || ''"
                  :variants="selectedNode.data.titleVariants || []"
                  :disabled="selectedNodeIsEmbedded"
                  @update="(titles, nodeId) => updateNodeTitles(nodeId || selectedNode.id, titles)"
                />
              </div>

              <input
                :value="selectedNode.data.title"
                type="text"
                placeholder="Klassenname"
                @input="updateSkill('title', $event.target.value)"
              >
            </div>

            <div class="skill-detail-panel__field">
              <label>Bild</label>

              <q-btn
                class="skill-detail-panel__class-image"
                :class="{
                  'skill-detail-panel__class-image--filled':
                    Boolean(selectedNode.data.image)
                }"
                unelevated
                no-caps
                @pointerenter="flashClassImageTrashHint"
                @click="flashClassImageTrashHint"
              >
                <img
                  v-if="selectedNode.data.image"
                  :src="selectedNode.data.image"
                  class="skill-detail-panel__class-cover"
                  alt=""
                >

                <span
                  v-else
                  class="skill-detail-panel__class-image-empty"
                >
                  <q-icon name="mdi-image-plus-outline" size="15px" />
                  Bild +
                </span>

                <span
                  v-if="selectedNode.data.image"
                  class="skill-detail-panel__class-trash"
                  :class="{
                    'skill-detail-panel__class-trash--visible':
                      classImageTrashHint
                  }"
                >
                  <q-icon name="mdi-delete-outline" size="18px" />
                </span>

                <q-menu
                  anchor="bottom left"
                  self="top left"
                  class="skill-detail-panel__class-image-menu"
                >
                  <div
                    class="skill-detail-panel__class-menu"
                    @click.stop
                  >
                    <div class="skill-detail-panel__class-menu-title">
                      Klassenbild
                    </div>

                    <q-input
                      :model-value="classImageUrl"
                      dense
                      outlined
                      label="Bild-URL online"
                      placeholder="https://…"
                      @update:model-value="setClassImageUrl"
                    />

                    <q-input
                      dense
                      outlined
                      readonly
                      label="Lokales Bild"
                      placeholder="Klick zum Auswählen"
                      :model-value="classImageLocalPath"
                      class="skill-detail-panel__class-local-input"
                      @click="triggerClassImagePicker"
                    >
                      <template #append>
                        <q-icon name="mdi-folder-image" size="18px" />
                      </template>
                    </q-input>

                    <div class="skill-detail-panel__class-menu-hint">
                      Das Bild füllt den Klassenkreis 1:1 (object-fit: cover).
                    </div>

                    <q-separator />

                    <q-btn
                      flat
                      dense
                      no-caps
                      color="negative"
                      icon="mdi-delete-outline"
                      label="Bild löschen"
                      :disable="!selectedNode.data.image"
                      v-close-popup
                      @click="showClassImageDeleteConfirm = true"
                    />
                  </div>
                </q-menu>
              </q-btn>

              <q-file
                ref="classImageFileInput"
                class="skill-detail-panel__class-file-input"
                accept="image/*"
                @update:model-value="handleClassImageFile"
              />

              <div class="skill-detail-panel__class-image-hint">
                Klick öffnet URL, lokalen Upload und Löschen.
              </div>
            </div>
          </template>
        </template>

        <!-- SKILL NODE -->
        <template v-else>

          <!-- VIEW MODE -->
          <template v-if="!detailEditMode">

          <!-- FORTSCHRITT: MASTERY + XP IN EINEM BLOCK -->
          <div
            v-if="selectedMasteryDisplay !== 'off' || selectedXpDisplay !== 'off'"
            class="skill-detail-panel__bars-section"
            :class="{
              'skill-detail-panel__bars-section--no-divider':
                !hasDetailContentBelowProgress
            }"
          >
          <!-- MASTERY -->
          <div
            v-if="selectedMasteryDisplay !== 'off'"
            class="skill-detail-panel__field"
          >
            <!-- Binär: An/Aus-Button statt Balken (nur Anzeige). -->
            <div
              v-if="selectedMasteryDisplay === 'binary'"
              class="skill-detail-panel__mastery"
            >
              <SkillBinaryToggle
                :on="selectedMasteryBinaryOn"
                tone="mastery"
                :label="t('SkillTree.mastery.label')"
              />
            </div>

            <div
              v-else
              class="skill-detail-panel__mastery"
            >
              <!-- Stufen: Duo aus 5 Segmenten + Stufen-Bar -->
              <SkillMasteryBar
                v-if="selectedMasteryDisplay === 'levels'"
                variant="levels"
                tone="mastery"
                :percent="selectedMasteryLevelProgress"
                :level="selectedMasteryLevel"
                :bump="barBumps.mastery"
                :aria-label="`Level ${selectedMasteryLevel} von 5`"
              />

              <!-- Balken mit Inset-Labels (HP-Bar-Stil) -->
              <SkillMasteryBar
                v-else
                variant="stat"
                tone="mastery"
                :percent="selectedMasteryPercent"
                :title="t('SkillTree.mastery.label')"
                :value-text="selectedMasteryDisplay === 'percent'
                  ? `${selectedMasteryPercent} %`
                  : `${selectedNode.data.mastery} / ${activeMasteryMax}`"
                :bump="barBumps.mastery"
                :shine="skillTreeSettingsStore.masteryShine"
                :aria-label="t('SkillTree.mastery.label')"
                :aria-value-now="Number(selectedNode.data.mastery) || 0"
                :aria-value-min="0"
                :aria-value-max="activeMasteryMax"
              />

              <div
                v-if="selectedMasteryDisplay === 'levels'"
                class="mastery-value"
              >
                {{ selectedMasteryLevel > 0
                  ? `Level ${selectedMasteryLevel} · ${selectedMasteryLevelLabel}`
                  : 'Noch kein Level' }}
              </div>

              <div
                v-if="selectedMasteryDisplay === 'levels'"
                class="skill-detail-panel__level-caption"
              >
                {{ selectedMasteryLevelCaption }}
              </div>
            </div>
          </div>

          <!-- XP (WISSEN) -->
          <div
            v-if="selectedXpDisplay !== 'off'"
            class="skill-detail-panel__field"
          >
            <div
              v-if="selectedXpDisplay === 'binary'"
              class="skill-detail-panel__mastery"
            >
              <SkillBinaryToggle
                :on="selectedXpBinaryOn"
                tone="xp"
                :label="t('SkillTree.xp.label')"
              />
            </div>

            <template v-else>
              <!-- Stufen: Duo aus 5 Segmenten + Stufen-Bar -->
              <SkillMasteryBar
                v-if="selectedXpDisplay === 'levels'"
                variant="levels"
                tone="xp"
                :percent="selectedXpLevelProgress"
                :level="selectedXpLevel"
                :bump="barBumps.xp"
                :aria-label="`XP-Level ${selectedXpLevel} von 5`"
              />

              <!-- Balken mit Inset-Labels (HP-Bar-Stil) -->
              <SkillMasteryBar
                v-else
                variant="stat"
                tone="xp"
                :percent="selectedXpPercent"
                :title="t('SkillTree.xp.label')"
                :value-text="selectedXpDisplay === 'percent'
                  ? `${selectedXpPercent} %`
                  : `${selectedXpValue} / ${activeXpMax} XP`"
                :bump="barBumps.xp"
                :aria-label="t('SkillTree.xp.label')"
                :aria-value-now="selectedXpValue"
                :aria-value-min="0"
                :aria-value-max="activeXpMax"
              />

              <div
                v-if="selectedXpDisplay === 'levels'"
                class="mastery-value"
              >
                {{ selectedXpLevel > 0
                  ? `Level ${selectedXpLevel} · ${selectedXpLevelLabel}`
                  : 'Noch kein Level' }}
              </div>

              <div
                v-if="selectedXpDisplay === 'levels'"
                class="skill-detail-panel__level-caption"
              >
                {{ selectedXpLevelCaption }}
              </div>
            </template>

          </div>

          <!-- „Fortschritt loggen“ direkt unter Mastery/XP -->
          <SkillProgressDialog
            ref="skillProgressDialog"
            :skill-ref="trackSkillRef"
            :skill-title="selectedNode.data.title"
            :skill-state="selectedNode.data.state"
            :displays="{
              mastery: selectedMasteryDisplay,
              xp: selectedXpDisplay
            }"
            @logged="handleTrackProgressLogged"
          />

          </div>

          <!-- BESCHREIBUNG + PERSÖNLICHE NOTIZ (geteilte Komponente) -->
          <SkillDetailText
            v-if="selectedSkillHasText"
            class="skill-detail-panel__description-area"
            :skill="selectedNode.data"
          />

          <!-- TRAINING (nur bei heutigem Eintrag) -->
          <div
            v-if="!selectedNodeIsEmbedded && todaySkillEntry"
            class="skill-detail-panel__field"
          >
            <label>Training</label>

            <!-- Heute bereits getrackt: Schnellzähler + Minuten -->
            <div
              v-if="todaySkillEntry"
              class="skill-detail-panel__training"
            >
              <q-btn
                v-if="todaySkillReps > 0"
                flat
                dense
                no-caps
                class="skill-detail-panel__training-chip"
              >
                {{ todaySkillReps }} Reps
                <q-icon
                  name="expand_more"
                  size="16px"
                  class="q-ml-xs"
                />

                <!-- CounterPopup bringt die ±1-Reihe selbst mit;
                     steps ergänzen nur die Sprünge. -->
                <CounterPopup
                  :value="todaySkillReps"
                  :steps="[5, 10]"
                  :min="1"
                  @update:value="setTodaySkillReps"
                />
              </q-btn>

              <span
                v-if="todaySkillMinutes > 0"
                class="skill-detail-panel__training-minutes"
              >
                {{ todaySkillMinutes }} min Wissen
              </span>

              <span
                v-if="todaySkillWorkoutMinutes > 0"
                class="skill-detail-panel__training-minutes skill-detail-panel__training-minutes--workout"
              >
                {{ todaySkillWorkoutMinutes }} min Workout
              </span>

              <div class="skill-detail-panel__training-meta">
                <span v-if="todaySkillReps > 0">
                  {{ todaySkillEntry.duration }} s/Rep
                </span>
                <span
                  v-if="todaySkillReps > 0 && todaySkillEntry.weight != null"
                >
                  · {{ formatEntryWeight(todaySkillEntry) }} kg
                </span>
                <span v-if="todaySkillEntry.category">
                  {{ todaySkillReps > 0 ? '· ' : '' }}{{ todaySkillEntry.category }}
                </span>
              </div>
            </div>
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
                      <q-menu
                        anchor="bottom right"
                        self="top right"
                        @hide="closeTrackVideoPanel"
                      >
                        <q-list
                          v-if="!isTrackVideoPanelOpen(block)"
                          dense
                          style="min-width: 160px"
                        >
                          <q-item
                            v-if="trackCharacterPoints"
                            clickable
                            v-close-popup
                            @click.stop="openTrackProgressForVideo(block)"
                          >
                            <q-item-section avatar>
                              <q-icon name="mdi-chart-timeline-variant" />
                            </q-item-section>
                            <q-item-section>
                              Fortschritt loggen
                            </q-item-section>
                          </q-item>

                          <q-item
                            v-else
                            clickable
                            @click.stop="openTrackVideoPanel(block)"
                          >
                            <q-item-section avatar>
                              <q-icon name="fitness_center" />
                            </q-item-section>
                            <q-item-section>
                              Track video
                            </q-item-section>
                          </q-item>

                          <q-separator />

                          <q-item
                            clickable
                            v-close-popup
                            :disable="!resolveBlockVideo(block)"
                            @click.stop="toggleBlockVideoInPlaylist(block)"
                          >
                            <q-item-section avatar>
                              <q-icon
                                :name="isBlockVideoInPlaylist(block)
                                  ? 'mdi-playlist-check'
                                  : 'mdi-playlist-plus'"
                              />
                            </q-item-section>
                            <q-item-section>
                              {{ isBlockVideoInPlaylist(block)
                                ? t('SkillTree.playlist.remove')
                                : t('SkillTree.playlist.add') }}
                            </q-item-section>
                          </q-item>
                        </q-list>

                        <div
                          v-else
                          class="skill-video-track-panel"
                        >
                          <div class="skill-video-track-panel__title">
                            Video tracken
                          </div>

                          <q-select
                            v-model="trackVideoTrainingType"
                            :options="trackVideoUsageOptions"
                            emit-value
                            map-options
                            dense
                            outlined
                            label="Nutzung"
                            class="skill-video-track-panel__select"
                          />

                          <q-select
                            v-if="trackVideoTrainingType !== 'knowledge'"
                            v-model="trackVideoCategory"
                            :options="videoCategories"
                            dense
                            outlined
                            label="Kategorie"
                            class="skill-video-track-panel__select"
                          />

                          <div class="skill-video-track-panel__actions">
                            <q-btn
                              flat
                              dense
                              no-caps
                              label="Abbrechen"
                              v-close-popup
                              @click.stop="closeTrackVideoPanel"
                            />

                            <q-btn
                              unelevated
                              dense
                              no-caps
                              color="primary"
                              icon="send"
                              label="Senden"
                              v-close-popup
                              :disable="trackVideoTrainingType !== 'knowledge' && !trackVideoCategory"
                              @click.stop="submitTrackVideo(block, $event)"
                            />
                          </div>
                        </div>
                      </q-menu>
                    </q-btn>
                  </div>
                </div>

                <!-- ACTIVE PLAYER -->
                <VideoPlayer
                  v-else
                  :video="resolveSkillVideo(block.videoId || block.youtubeId)"
                  :autoplay="false"
                  @progress="event => handleSkillVideoProgress(block, event)"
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
                        <q-menu
                          anchor="bottom right"
                          self="top right"
                          @hide="closeTrackVideoPanel"
                        >
                          <q-list
                            v-if="!isTrackVideoPanelOpen(block)"
                            dense
                            style="min-width: 160px"
                          >
                            <q-item
                              v-if="trackCharacterPoints"
                              clickable
                              v-close-popup
                              @click.stop="openTrackProgressForVideo(block)"
                            >
                              <q-item-section avatar>
                                <q-icon name="mdi-chart-timeline-variant" />
                              </q-item-section>
                              <q-item-section>
                                Fortschritt loggen
                              </q-item-section>
                            </q-item>

                            <q-item
                              v-else
                              clickable
                              @click.stop="openTrackVideoPanel(block)"
                            >
                              <q-item-section avatar>
                                <q-icon name="fitness_center" />
                              </q-item-section>
                              <q-item-section>
                                Track video
                              </q-item-section>
                            </q-item>

                            <q-separator />

                            <q-item
                              clickable
                              v-close-popup
                              :disable="!resolveBlockVideo(block)"
                              @click.stop="toggleBlockVideoInPlaylist(block)"
                            >
                              <q-item-section avatar>
                                <q-icon
                                  :name="isBlockVideoInPlaylist(block)
                                    ? 'mdi-playlist-check'
                                    : 'mdi-playlist-plus'"
                                />
                              </q-item-section>
                              <q-item-section>
                                {{ isBlockVideoInPlaylist(block)
                                  ? t('SkillTree.playlist.remove')
                                  : t('SkillTree.playlist.add') }}
                              </q-item-section>
                            </q-item>
                          </q-list>

                          <div
                            v-else
                            class="skill-video-track-panel"
                          >
                            <div class="skill-video-track-panel__title">
                              Video tracken
                            </div>

                            <q-select
                              v-model="trackVideoTrainingType"
                              :options="trackVideoUsageOptions"
                              emit-value
                              map-options
                              dense
                              outlined
                              label="Nutzung"
                              class="skill-video-track-panel__select"
                            />

                            <q-select
                              v-if="trackVideoTrainingType !== 'knowledge'"
                              v-model="trackVideoCategory"
                              :options="videoCategories"
                              dense
                              outlined
                              label="Kategorie"
                              class="skill-video-track-panel__select"
                            />

                            <div class="skill-video-track-panel__actions">
                              <q-btn
                                flat
                                dense
                                no-caps
                                label="Abbrechen"
                                v-close-popup
                                @click.stop="closeTrackVideoPanel"
                              />

                              <q-btn
                                unelevated
                                dense
                                no-caps
                                color="primary"
                                icon="send"
                                label="Senden"
                                v-close-popup
                                :disable="trackVideoTrainingType !== 'knowledge' && !trackVideoCategory"
                                @click.stop="submitTrackVideo(block, $event)"
                              />
                            </div>
                          </div>
                        </q-menu>
                      </q-btn>
                    </div>
                  </template>
                </VideoPlayer>
              </div>

              <!-- QUELLE -->
              <div
                v-if="block.type === 'source'"
                class="skill-detail-panel__source"
              >
                <q-icon
                  name="mdi-link-variant"
                  size="16px"
                  class="skill-detail-panel__source-icon"
                />

                <div class="skill-detail-panel__source-body">
                  <a
                    v-if="resolveSkillSource(block)"
                    :href="resolveSkillSource(block).url"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="skill-detail-panel__source-link"
                    @click="markSkillSourceUsed(block)"
                  >
                    {{ resolveSkillSource(block).name }}
                  </a>

                  <span
                    v-else
                    class="skill-detail-panel__source-missing"
                  >
                    Quelle gelöscht
                  </span>

                  <div
                    v-if="block.note"
                    class="skill-detail-panel__source-note"
                  >
                    {{ block.note }}
                  </div>
                </div>
              </div>

            </div>
          </div>

        </template>

        <!-- EDIT MODE -->
        <template v-else>

          <!-- FORTSCHRITT: MASTERY + XP IN EINEM BLOCK -->
          <div class="skill-detail-panel__bars-section">
          <!-- MASTERY -->
          <div class="skill-detail-panel__field">
            <div
              v-if="selectedMasteryDisplay === 'off'"
              class="skill-detail-panel__field-head"
            >
              <span class="skill-detail-panel__bar-off">
                Deaktiviert
              </span>
            </div>

            <div class="skill-detail-panel__bar-row">
              <div class="skill-detail-panel__bar-row-main">
                <!-- Binär: An/Aus-Button statt Balken (nur Edit änderbar). -->
                <SkillBinaryToggle
                  v-if="selectedMasteryDisplay === 'binary'"
                  :on="selectedMasteryBinaryOn"
                  tone="mastery"
                  :label="t('SkillTree.mastery.label')"
                  :editable="canEditMastery"
                  @update:on="setMasteryBinary"
                />

                <template v-else-if="selectedMasteryDisplay !== 'off'">
                  <SkillMasteryBar
                    v-if="selectedMasteryDisplay !== 'levels'"
                    variant="stat"
                    tone="mastery"
                    :percent="selectedMasteryPercent"
                    :title="t('SkillTree.mastery.label')"
                    :value-text="selectedMasteryDisplay === 'percent'
                      ? `${selectedMasteryPercent} %`
                      : `${selectedNode.data.mastery} / ${activeMasteryMax}`"
                    :bump="barBumps.mastery"
                    :shine="skillTreeSettingsStore.masteryShine"
                    :editable="canEditMastery && !selectedNodeIsEmbedded"
                    :aria-label="t('SkillTree.mastery.label')"
                    @update:percent="onMasteryBarPercent"
                  />

                  <SkillMasteryBar
                    v-else
                    variant="levels"
                    tone="mastery"
                    :percent="selectedMasteryLevelProgress"
                    :level="selectedMasteryLevel"
                    :bump="barBumps.mastery"
                    :editable="canEditMastery && !selectedNodeIsEmbedded"
                    :selectable="canEditMastery && !selectedNodeIsEmbedded"
                    :aria-label="`Level ${selectedMasteryLevel} von 5`"
                    @update:percent="onMasteryBarPercent"
                    @select-level="setMasteryToLevel"
                  />

                  <div
                    v-if="selectedMasteryDisplay === 'levels'"
                    class="mastery-value"
                  >
                    {{ selectedMasteryLevel > 0
                      ? `Level ${selectedMasteryLevel} · ${selectedMasteryLevelLabel}`
                      : 'Noch kein Level' }}
                  </div>
                </template>

                <span
                  v-else
                  class="skill-detail-panel__bar-off"
                >
                  Anzeige deaktiviert – über das Zahnrad aktivieren.
                </span>
              </div>

              <SkillTreeToolbarButton
                icon="mdi-cog-outline"
                :size="28"
                :radius="8"
                tone="mastery"
                aria-label="Meisterschaft-Anzeige"
              >
                <q-tooltip>Meisterschaft-Anzeige</q-tooltip>

                <!-- Nur die Mastery-Auswahl, nicht die XP-Auswahl. -->
                <q-menu
                  anchor="bottom right"
                  self="top right"
                  class="skill-progress-menu"
                >
                  <div class="skill-progress-menu__body">
                    <div class="skill-progress-menu__title">
                      {{ t('SkillTree.mastery.label') }}
                    </div>

                    <q-select
                      :model-value="selectedMasteryDisplayOption"
                      :options="masteryDisplayOptions"
                      behavior="menu"
                      emit-value
                      map-options
                      dense
                      outlined
                      :label="t('SkillTree.mastery.style')"
                      :disable="selectedNodeIsEmbedded"
                      class="skill-detail-panel__mastery-style"
                      @update:model-value="setMasteryDisplay"
                    />

                    <!-- Tree-Cap: gilt für den ganzen Tree, deshalb im
                         Ansicht-Menü statt direkt im Panel; nur bei
                         Punkte-/Stufen-Anzeige relevant. -->
                    <div
                      v-if="!selectedNodeIsEmbedded &&
                        ['bar', 'levels'].includes(selectedMasteryDisplay)"
                      class="skill-detail-panel__mastery-cap"
                    >
                      <label class="skill-detail-panel__mastery-cap-label">
                        Mastery-Cap
                      </label>

                      <q-input
                        v-model="masteryCapDraft"
                        class="skill-detail-panel__mastery-cap-input"
                        type="number"
                        dense
                        outlined
                        :min="100"
                        :max="10000"
                        :step="100"
                        @blur="commitMasteryCap"
                        @keyup.enter="commitMasteryCap"
                      />

                      <span class="skill-detail-panel__mastery-cap-steps">
                        {{ activeMasteryThresholds.join(' · ') }}
                      </span>
                    </div>
                  </div>
                </q-menu>
              </SkillTreeToolbarButton>
            </div>

            <div
              v-if="!canEditMastery && !selectedNodeIsEmbedded"
              class="skill-detail-panel__hint"
            >
              <template v-if="selectedNode.data.state === 'locked'">
                Skill ist gesperrt – Meisterschaft ist erst nach dem
                Freischalten editierbar.
              </template>
              <template v-else>
                Meisterschaft ist erst ab Status „Aktiv“ editierbar.
                Aktiviere den Skill über den Orb unten.
              </template>
            </div>

            <div
              v-if="selectedMasteryDisplay === 'levels'"
              class="skill-detail-panel__level-caption"
            >
              {{ selectedMasteryLevelCaption }}
            </div>

            <template
              v-if="selectedMasteryDisplay !== 'binary' &&
                selectedMasteryDisplay !== 'off'"
            >
              <!-- SCHNELLE MASTERY-STEUERUNG (nur Edit) -->
              <SkillStepControls
                v-if="!selectedNodeIsEmbedded"
                tone="mastery"
                :steps-down="masteryDecreaseSteps"
                :steps-up="masteryIncreaseSteps"
                :percent="isPercentMastery"
                :disabled-down="!canEditMastery || selectedNode.data.mastery <= 0"
                :disabled-up="!canEditMastery || selectedNode.data.mastery >= activeMasteryMax"
                :aria-down="step => t('SkillTree.mastery.decrease', {
                  step: isPercentMastery ? `${step} %` : step
                })"
                :aria-up="step => t('SkillTree.mastery.increase', {
                  step: isPercentMastery ? `${step} %` : step
                })"
                @decrease="step => changeMasteryDisplay(-step)"
                @increase="step => changeMasteryDisplay(step)"
              />
            </template>
          </div>

          <!-- XP (WISSEN) -->
          <div class="skill-detail-panel__field">
            <div
              v-if="selectedXpDisplay === 'off'"
              class="skill-detail-panel__field-head"
            >
              <span class="skill-detail-panel__bar-off">
                Deaktiviert
              </span>
            </div>

            <div class="skill-detail-panel__bar-row">
              <div class="skill-detail-panel__bar-row-main">
                <!-- Binär: An/Aus-Button statt Balken (nur Edit änderbar). -->
                <SkillBinaryToggle
                  v-if="selectedXpDisplay === 'binary'"
                  :on="selectedXpBinaryOn"
                  tone="xp"
                  :label="t('SkillTree.xp.label')"
                  :editable="canEditXp"
                  @update:on="setXpBinary"
                />

                <template
                  v-else-if="selectedXpDisplay !== 'off'"
                >
                  <SkillMasteryBar
                    v-if="selectedXpDisplay !== 'levels'"
                    variant="stat"
                    tone="xp"
                    :percent="selectedXpPercent"
                    :title="t('SkillTree.xp.label')"
                    :value-text="selectedXpDisplay === 'percent'
                      ? `${selectedXpPercent} %`
                      : `${selectedXpValue} / ${activeXpMax} XP`"
                    :bump="barBumps.xp"
                    :editable="canEditXp && !selectedNodeIsEmbedded"
                    :aria-label="t('SkillTree.xp.label')"
                    @update:percent="onXpBarPercent"
                  />

                  <SkillMasteryBar
                    v-else
                    variant="levels"
                    tone="xp"
                    :percent="selectedXpLevelProgress"
                    :level="selectedXpLevel"
                    :bump="barBumps.xp"
                    :editable="canEditXp && !selectedNodeIsEmbedded"
                    :selectable="canEditXp && !selectedNodeIsEmbedded"
                    :aria-label="`XP-Level ${selectedXpLevel} von 5`"
                    @update:percent="onXpBarPercent"
                    @select-level="setXpToLevel"
                  />

                  <div
                    v-if="selectedXpDisplay === 'levels'"
                    class="mastery-value"
                  >
                    {{ selectedXpLevel > 0
                      ? `Level ${selectedXpLevel} · ${selectedXpLevelLabel}`
                      : 'Noch kein Level' }}
                  </div>
                </template>

                <span
                  v-else
                  class="skill-detail-panel__bar-off"
                >
                  Anzeige deaktiviert – über das Zahnrad aktivieren.
                </span>
              </div>

              <SkillTreeToolbarButton
                icon="mdi-cog-outline"
                :size="28"
                :radius="8"
                tone="xp"
                aria-label="XP-Anzeige"
              >
                <q-tooltip>XP-Anzeige</q-tooltip>

                <!-- Nur die XP-Auswahl, nicht die Mastery-Auswahl. -->
                <q-menu
                  anchor="bottom right"
                  self="top right"
                  class="skill-progress-menu"
                >
                  <div class="skill-progress-menu__body">
                    <div class="skill-progress-menu__title">
                      {{ t('SkillTree.xp.label') }}
                    </div>

                    <q-select
                      :model-value="selectedXpDisplayOption"
                      :options="xpOverrideOptions"
                      behavior="menu"
                      emit-value
                      map-options
                      dense
                      outlined
                      :label="t('SkillTree.xp.style')"
                      :disable="selectedNodeIsEmbedded"
                      class="skill-detail-panel__mastery-style"
                      @update:model-value="setXpDisplay"
                    />

                    <!-- XP-Cap: nur bei Punkte-/Stufen-Anzeige. -->
                    <div
                      v-if="!selectedNodeIsEmbedded &&
                        ['bar', 'levels'].includes(selectedXpDisplay)"
                      class="skill-detail-panel__mastery-cap"
                    >
                      <label class="skill-detail-panel__mastery-cap-label">
                        XP-Cap
                      </label>

                      <q-input
                        v-model="xpCapDraft"
                        class="skill-detail-panel__mastery-cap-input"
                        type="number"
                        dense
                        outlined
                        :min="100"
                        :max="10000"
                        :step="100"
                        @blur="commitXpCap"
                        @keyup.enter="commitXpCap"
                      />

                      <span class="skill-detail-panel__mastery-cap-steps">
                        {{ activeXpThresholds.join(' · ') }}
                      </span>
                    </div>
                  </div>
                </q-menu>
              </SkillTreeToolbarButton>
            </div>

            <div
              v-if="selectedXpDisplay === 'levels'"
              class="skill-detail-panel__level-caption"
            >
              {{ selectedXpLevelCaption }}
            </div>

            <template
              v-if="selectedXpDisplay !== 'off' && selectedXpDisplay !== 'binary'"
            >
              <!-- SCHNELLE XP-STEUERUNG (nur Edit) -->
              <SkillStepControls
                v-if="!selectedNodeIsEmbedded"
                tone="xp"
                :steps-down="xpDecreaseSteps"
                :steps-up="xpIncreaseSteps"
                :percent="isPercentXp"
                :disabled-down="!canEditXp || selectedXpValue <= 0"
                :disabled-up="!canEditXp || selectedXpValue >= activeXpMax"
                :aria-down="step => `XP um ${isPercentXp ? `${step} %` : step} verringern`"
                :aria-up="step => `XP um ${isPercentXp ? `${step} %` : step} erhöhen`"
                @decrease="onXpStepDecrease"
                @increase="onXpStepIncrease"
              />
            </template>
          </div>

          </div>

          <!-- TITLE -->
          <div class="skill-detail-panel__field">
            <div class="skill-detail-panel__label-row">
              <label>Titel</label>

              <TitleVariantsMenu
                :key="`title-variants-${selectedNode.id}`"
                :node-id="selectedNode.id"
                :title="selectedNode.data.title || ''"
                :variants="selectedNode.data.titleVariants || []"
                :disabled="selectedNodeIsEmbedded"
                @update="(titles, nodeId) => updateNodeTitles(nodeId || selectedNode.id, titles)"
              />
            </div>

            <textarea
              v-if="selectedNode.data.multiline"
              rows="2"
              class="skill-detail-panel__title-textarea"
              :value="selectedNode.data.title"
              @input="updateSkill('title', $event.target.value)"
            />

            <input
              v-else
              :value="selectedNode.data.title"
              type="text"
              @input="updateSkill('title', $event.target.value)"
            />

            <div class="skill-detail-panel__header-options">
              <div class="skill-detail-panel__header-option">
                <div class="skill-detail-panel__header-option-text">
                  <span class="skill-detail-panel__header-option-label">
                    Mehrzeilig
                  </span>
                  <span class="skill-detail-panel__header-option-hint">
                    Titel darf über mehrere Zeilen laufen.
                  </span>
                </div>

                <q-checkbox
                  dense
                  size="sm"
                  aria-label="Titel mehrzeilig"
                  :model-value="Boolean(selectedNode.data.multiline)"
                  @update:model-value="updateSkill('multiline', $event)"
                />
              </div>
            </div>
          </div>

          <!-- DESCRIPTION -->
          <div class="skill-detail-panel__field">
            <label>Beschreibung</label>

            <RichTextInput
              :model-value="selectedNode.data.description || ''"
              placeholder="Kurze Beschreibung …"
              @update:model-value="updateSkill('description', $event)"
            />
          </div>

          <!-- PERSÖNLICHE NOTIZ -->
          <div class="skill-detail-panel__field skill-detail-panel__note-edit">
            <div class="skill-detail-panel__label-row">
              <label>Persönliche Notiz</label>

              <MiniInfoIcon
                text="Nur für dich – wird standardmäßig nicht exportiert. Für Meinung und Erfahrung; die Beschreibung bleibt neutral und faktisch."
              />
            </div>

            <RichTextInput
              :model-value="selectedNode.data.personalNote || ''"
              placeholder="Eigene Meinung, Erfahrung, Vorbehalte …"
              @update:model-value="updateSkill('personalNote', $event)"
            />
          </div>

          <!-- CHARAKTERWERT -->
          <div class="skill-detail-panel__field">
            <label>Charakterwert</label>

            <q-select
              :model-value="selectedSkillPointStatOption"
              :options="skillPointStatOptions"
              emit-value
              map-options
              dense
              outlined
              label="Zählt zu"
              :disable="selectedNodeIsEmbedded"
              class="skill-detail-panel__mastery-style"
              @update:model-value="setSkillPointStat"
            />

            <div class="skill-detail-panel__hint">
              {{ selectedSkillPointHint }}
            </div>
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

          <!-- SKILL LÖSCHEN (nur im Bearbeiten-Modus) -->
          <div
            v-if="isEditMode"
            class="skill-detail-panel__field"
          >
            <q-btn
              class="toolbar-btn"
              icon="delete"
              label="Skill löschen"
              color="negative"
              @click="requestDeleteSkill(selectedNode.id)"
              no-caps
              unelevated
              style="width: 100%"
            />
          </div>

        </template>

        </template>
      </template>

      <template #footer>
          <div
            v-if="selectedNode.type === 'skill'"
            class="skill-detail-panel__badge-toolbar"
          >
            <!-- VIEW: fest. EDIT: Menü mit den 5 Stufen. -->
            <span
              v-if="!detailEditMode || selectedNodeIsEmbedded"
              class="skill-detail-panel__rarity-chip"
            >
              <q-icon
                name="mdi-diamond-stone"
                size="11px"
              />
              {{ rarityLabel }}
            </span>

            <span
              v-else
              class="skill-detail-panel__rarity-chip skill-detail-panel__rarity-chip--editable"
              role="button"
              tabindex="0"
              :aria-label="`Seltenheit ändern: ${rarityLabel}`"
              @keydown.enter.prevent="openRarityMenu"
              @keydown.space.prevent="openRarityMenu"
            >
              <q-icon
                name="mdi-diamond-stone"
                size="11px"
              />
              {{ rarityLabel }}
              <q-icon
                name="mdi-menu-down"
                size="12px"
                class="skill-detail-panel__chip-caret"
              />

              <q-menu
                ref="rarityMenuRef"
                anchor="bottom left"
                self="top left"
              >
                <q-list dense style="min-width: 180px">
                  <q-item-label header>
                    Seltenheit
                  </q-item-label>

                  <q-item
                    v-for="option in rarityOptions"
                    :key="`rarity-${option.value}`"
                    clickable
                    v-close-popup
                    @click="updateSkill('rarity', option.value)"
                  >
                    <q-item-section avatar>
                      <q-icon
                        name="mdi-diamond-stone"
                        size="14px"
                        :class="`skill-detail-panel__rarity-swatch--${option.value}`"
                      />
                    </q-item-section>

                    <q-item-section>
                      {{ option.label }}
                    </q-item-section>

                    <q-item-section
                      v-if="selectedNode.data.rarity === option.value"
                      side
                    >
                      <q-icon name="check" size="16px"/>
                    </q-item-section>
                  </q-item>
                </q-list>
              </q-menu>
            </span>

            <!-- STATUS-CHIP = AN/AUS-Schalter. Klick wechselt zwischen
                 „Aktiv“ und „Verfügbar“; „Gesperrt“ ist nicht klickbar,
                 „Gemeistert“ ergibt sich aus der Mastery und bleibt als
                 Look erhalten, auch wenn der Skill ausgeschaltet ist. -->
            <span
              class="skill-detail-panel__state-chip"
              :class="[
                `skill-detail-panel__state-chip--${selectedNode.data.state}`,
                {
                  'skill-detail-panel__state-chip--mastered': stateChipMastered,
                  'skill-detail-panel__state-chip--editable': stateChipClickable
                }
              ]"
              :title="stateActionTooltip"
              :role="stateChipClickable ? 'button' : null"
              :tabindex="stateChipClickable ? 0 : null"
              :aria-label="stateActionTooltip"
              :aria-pressed="stateChipClickable ? stateChipActive : null"
              @click.stop="handleStateChipClick"
              @keydown.enter.prevent="handleStateChipClick"
              @keydown.space.prevent="handleStateChipClick"
            >
              <q-icon
                :name="stateChipIcon"
                size="15px"
              />
            </span>

            <q-btn
              v-if="!isHeaderNode && !selectedNodeIsEmbedded && selectedNode.type === 'skill'"
              flat
              dense
              no-caps
              class="toolbar-btn skill-detail-panel__focus-btn"
              :class="`skill-detail-panel__focus-btn--${focusTierOf(selectedNode)}`"
              :aria-label="`Fokus: ${focusTierLabel(selectedNode)}`"
              @click.stop
            >
              <q-icon
                :name="focusTierOf(selectedNode) === 4
                  ? 'mdi-map-marker-path'
                  : 'mdi-target'"
                size="15px"
              />

              <span class="skill-detail-panel__focus-btn__label">
                {{ focusTierOf(selectedNode)
                  ? focusTierBadge(focusTierOf(selectedNode))
                  : 'Fokus' }}
              </span>

              <q-tooltip>{{ focusTierLabel(selectedNode) }}</q-tooltip>

              <q-menu
                anchor="bottom left"
                self="top left"
                class="skill-focus-menu"
              >
                <q-list dense style="min-width: 210px">
                  <q-item-label header class="skill-focus-menu__title">
                    Fokus-Level
                  </q-item-label>

                  <template
                    v-for="option in focusTierOptions"
                    :key="option.value"
                  >
                    <q-item
                      clickable
                      v-close-popup
                      @click="setFocusTier(selectedNode, option.value)"
                    >
                      <q-item-section avatar>
                        <!-- Gleiche Optik wie das Fokus-Badge am Skill-Node. -->
                        <span
                          class="skill-detail-panel__focus-badge"
                          :class="`skill-detail-panel__focus-badge--${option.value}`"
                        >
                          <q-icon
                            :name="option.value === 4
                              ? 'mdi-map-marker-path'
                              : (option.value ? 'mdi-target' : 'mdi-target-off')"
                            size="12px"
                          />

                          <span v-if="option.value">
                            {{ option.badge }}
                          </span>
                        </span>
                      </q-item-section>

                      <q-item-section>
                        {{ option.label }}
                      </q-item-section>

                      <q-item-section
                        v-if="focusTierOf(selectedNode) === option.value"
                        side
                      >
                        <q-icon name="check" size="16px"/>
                      </q-item-section>
                    </q-item>

                    <!-- Trenner: Hauptpfad steht über den Fokus-Stufen. -->
                    <q-separator
                      v-if="option.value === 4"
                      class="skill-focus-menu__separator"
                    />
                  </template>
                </q-list>
              </q-menu>
            </q-btn>
          </div>

        <q-btn
          v-if="selectedNodeIsEmbedded"
          flat
          round
          dense
          class="toolbar-btn skill-detail-panel__footer-btn"
          icon="mdi-arrow-top-right"
          aria-label="Im Original-Tree öffnen"
          @click="openSelectedEmbeddedNodeOwner"
        >
          <q-tooltip>Verweis: im Original-Tree öffnen</q-tooltip>
        </q-btn>
      </template>
    </SkillDetailPanel>

    <!-- CONTENT SETTINGS -->
    <q-dialog
      v-model="showContentSettings"
    >
      <SkillContentSettings
        v-if="selectedNode"
        :content="selectedNode.data.content"
        @update="applySkillContent"
        @close="showContentSettings = false"
      />
    </q-dialog>

    <!-- CONTENT-NODE: INHALT BEARBEITEN -->
    <ContentNodeDialog
      v-model="showContentNodeDialog"
      :data="contentNodeData"
      :file-link="contentNodeFileLink"
      :max-dimension="imageUploadSize"
      @save="saveContentNode"
      @create-file-link="createContentNodeFileLink(contentNodeId)"
      @select-file-link-asset="asset => selectContentNodeFileLinkAsset(contentNodeId, asset)"
    />

    <!-- CONTENT-NODE: VIDEO-PLAYER -->
    <q-dialog v-model="showContentVideo">
      <q-card style="width: min(960px, 94vw); max-width: 94vw">
        <VideoPlayer
          v-if="contentVideo"
          :video="contentVideo"
          @mini-player="showContentVideo = false"
          @mini-return="showContentVideo = true"
        />
      </q-card>
    </q-dialog>

    <!-- SUB-TREE HINZUFÜGEN -->
    <q-dialog v-model="showSubtreePicker">
      <q-card class="skill-subtree-picker">
        <q-card-section class="skill-subtree-picker__header">
          <div>
            <div class="text-subtitle1 text-weight-bold">
              {{ subtreeInsertMode === 'embedded'
                ? 'Subtree einfügen'
                : 'Verlinkung zu Tree einfügen' }}
            </div>
            <div class="text-caption">
              <template v-if="subtreeInsertMode === 'embedded'">
                Der Tree wird als aufklappbarer Bereich eingebettet. Die
                Nodes sind sichtbar und können angeklickt werden.
              </template>
              <template v-else>
                Der Tree wird nur als verlinkte Karte angezeigt – ohne
                Nodes im Main-Canvas.
              </template>
            </div>
          </div>

          <q-btn
            class="toolbar-btn"
            flat
            round
            dense
            icon="close"
            aria-label="Dialog schließen"
            @click="showSubtreePicker = false"
          />
        </q-card-section>

        <q-card-section>
          <q-select
            v-model="subtreeToAdd"
            :options="subtreeOptions"
            option-label="label"
            option-value="value"
            emit-value
            map-options
            outlined
            dense
            label="Skilltree auswählen"
            placeholder="Tree suchen…"
            :disable="subtreeOptions.length === 0"
          />

          <div
            v-if="subtreeOptions.length === 0"
            class="skill-subtree-picker__hint"
          >
            Kein geeigneter Tree vorhanden. Alle Trees sind bereits
            enthalten oder selbst Main-Trees.
          </div>
          <div
            v-else
            class="skill-subtree-picker__hint"
          >
            Nur Trees ohne eigene Sub-Trees können in v1 hinzugefügt werden.
          </div>
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            class="toolbar-btn"
            flat
            no-caps
            label="Abbrechen"
            @click="showSubtreePicker = false"
          />

          <q-btn
            unelevated
            color="primary"
            no-caps
            label="Hinzufügen"
            :disable="!subtreeToAdd"
            @click="confirmAddSubtree"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- EXTERNAL LINK (ANLEGEN / BEARBEITEN) -->
    <q-dialog v-model="showExternalLinkDialog">
      <q-card style="width: min(420px, 92vw)">
        <q-card-section class="row items-center justify-between">
          <div class="text-subtitle1 text-weight-bold">
            {{ externalLinkNodeId ? 'Link bearbeiten' : 'External Link' }}
          </div>

          <q-btn
            class="toolbar-btn"
            flat
            round
            dense
            icon="close"
            aria-label="Dialog schließen"
            @click="showExternalLinkDialog = false"
          />
        </q-card-section>

        <q-card-section class="q-gutter-y-md">
          <q-input
            v-model="externalLinkForm.title"
            dense
            outlined
            label="Titel"
            autofocus
            @keyup.enter="saveExternalLink"
          />

          <q-input
            v-model="externalLinkForm.url"
            dense
            outlined
            label="Link (URL)"
            placeholder="https://…"
            @keyup.enter="saveExternalLink"
          />

          <div
            v-if="externalLinkError"
            class="text-negative text-caption"
          >
            {{ externalLinkError }}
          </div>
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            class="toolbar-btn"
            flat
            no-caps
            label="Abbrechen"
            @click="showExternalLinkDialog = false"
          />

          <q-btn
            unelevated
            color="primary"
            no-caps
            :label="externalLinkNodeId ? 'Speichern' : 'Hinzufügen'"
            @click="saveExternalLink"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- BULK: VERBINDUNGEN LÖSEN — Bestätigung -->
    <q-dialog v-model="bulkEdgeResolve.open">
      <q-card style="width: min(420px, 92vw)">
        <q-card-section class="text-subtitle1 text-weight-bold">
          Verbindungen lösen
        </q-card-section>

        <q-card-section class="text-body2">
          {{ bulkEdgeResolve.count }}
          {{ bulkEdgeResolve.count === 1 ? 'Verbindung' : 'Verbindungen' }}
          lösen ({{ bulkEdgeResolve.scope }})? Die Aktion lässt sich danach
          rückgängig machen.
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            class="toolbar-btn"
            flat
            no-caps
            label="Abbrechen"
            @click="bulkEdgeResolve.open = false"
          />

          <q-btn
            unelevated
            color="negative"
            no-caps
            label="Lösen"
            @click="confirmBulkEdgeResolve"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- TELEPORT -->
    <DialogShell
      v-model="showTeleportDialog"
      title="Teleport"
      :width="420"
    >
      <div class="skill-tree-teleport-dialog">
        <q-select
          v-model="teleportTreeId"
          :options="teleportTreeOptions"
          emit-value
          map-options
          dense
          outlined
          options-dense
          label="Skilltree"
        />

        <q-select
          v-model="teleportNodeId"
          :options="teleportSkillOptions"
          emit-value
          map-options
          dense
          outlined
          options-dense
          label="Skill"
          :disable="teleportSkillOptions.length === 0"
        />

        <div class="skill-tree-teleport-dialog__hint">
          Zeigt genau diesen Skill als Fenster. Der Pfeil im Fenster öffnet
          den Tree mit ausgewähltem Skill; die Toolbar bietet „Zurück“.
        </div>
      </div>

      <template #actions>
        <q-btn
          class="toolbar-btn"
          flat
          no-caps
          label="Abbrechen"
          v-close-popup
        />

        <q-space />

        <q-btn
          unelevated
          color="primary"
          no-caps
          label="Anlegen"
          :disable="!teleportNodeId"
          @click="addTeleportNode"
        />
      </template>
    </DialogShell>

    <!-- GLOBALE EINSTELLUNGEN -->
    <DialogShell
      v-model="showGlobalSettingsDialog"
      :title="t('SkillTree.settings.global')"
      :width="420"
    >
      <div class="skill-tree-settings__dialog">
        <q-list dense class="skill-tree-settings__section">
          <div class="skill-tree-settings__field">
            <q-select
              v-model="skillTreeSettingsStore.design"
              :options="designOptions"
              emit-value
              map-options
              dense
              outlined
              options-dense
              hide-bottom-space
              :label="t('SkillTree.settings.nodeDesign')"
              class="skill-tree-settings__select"
            />
          </div>

          <div class="skill-tree-settings__field">
            <q-select
              v-model="skillTreeSettingsStore.colorDesign"
              :options="colorDesignOptions"
              emit-value
              map-options
              dense
              outlined
              options-dense
              hide-bottom-space
              :label="t('SkillTree.settings.colorDesign')"
              class="skill-tree-settings__select skill-color-select"
            >
              <template #selected>
                <div class="skill-color-dots">
                  <span
                    v-for="(color, index) in colorDots(skillTreeSettingsStore.colorDesign)"
                    :key="`global-color-${index}`"
                    class="skill-color-dot"
                    :style="{background: color}"
                  />
                </div>
              </template>

              <template #option="scope">
                <q-item v-bind="scope.itemProps">
                  <q-item-section>
                    <div class="skill-color-dots">
                      <span
                        v-for="(color, index) in colorDots(scope.opt.value)"
                        :key="`global-opt-${index}`"
                        class="skill-color-dot"
                        :style="{background: color}"
                      />
                    </div>
                  </q-item-section>
                </q-item>
              </template>
            </q-select>
          </div>

          <div class="skill-tree-settings__field">
            <q-select
              v-model="skillTreeSettingsStore.otherNodeDesign"
              :options="otherNodeDesignOptions"
              emit-value
              map-options
              dense
              outlined
              options-dense
              hide-bottom-space
              :label="t('SkillTree.settings.otherNodesDesign')"
              class="skill-tree-settings__select"
            >
              <template #option="scope">
                <q-item v-bind="scope.itemProps">
                  <q-item-section>
                    <div class="skill-other-option__row">
                      <span class="skill-other-option__icons">
                        <q-icon
                          name="mdi-border-outside"
                          size="13px"
                          class="skill-other-option__icon"
                          :class="{
                            'skill-other-option__icon--off':
                              !otherTraits(scope.opt.value).border
                          }"
                        />

                        <q-icon
                          name="mdi-lightbulb-on-outline"
                          size="13px"
                          class="skill-other-option__icon"
                          :class="{
                            'skill-other-option__icon--off':
                              !otherTraits(scope.opt.value).glow
                          }"
                        />

                        <span
                          class="skill-other-option__surface"
                          :class="{
                            'skill-other-option__surface--off':
                              !otherTraits(scope.opt.value).surface
                          }"
                          :style="otherSurfaceStyle(
                            scope.opt.value,
                            skillTreeSettingsStore.otherNodeColor
                          )"
                        />
                      </span>

                      <span class="skill-other-option__label">
                        {{ scope.opt.label }}
                      </span>
                    </div>
                  </q-item-section>
                </q-item>
              </template>
            </q-select>
          </div>

          <div class="skill-tree-settings__field">
            <q-select
              v-model="skillTreeSettingsStore.otherNodeColor"
              :options="otherNodeColorOptions"
              emit-value
              map-options
              dense
              outlined
              options-dense
              hide-bottom-space
              :label="t('SkillTree.settings.otherNodesColor')"
              class="skill-tree-settings__select"
            />
          </div>

          <div class="skill-tree-settings__field">
            <q-select
              v-model="skillTreeSettingsStore.defaultGlowSystem"
              :options="defaultGlowSystemOptions"
              emit-value
              map-options
              dense
              outlined
              options-dense
              hide-bottom-space
              :label="t('SkillTree.settings.defaultGlow')"
              class="skill-tree-settings__select"
            >
              <template #option="scope">
                <q-item v-bind="scope.itemProps">
                  <q-item-section>
                    <div class="skill-glow-option__row">
                      <span class="skill-color-dots">
                        <span
                          v-for="(color, index) in glowDots(
                            scope.opt.value,
                            skillTreeSettingsStore.colorDesign
                          )"
                          :key="`global-glow-opt-${index}`"
                          class="skill-color-dot"
                          :style="{background: color}"
                        />
                      </span>

                      <span class="skill-glow-option__label">
                        {{ scope.opt.label }}
                      </span>
                    </div>
                  </q-item-section>
                </q-item>
              </template>
            </q-select>
          </div>

          <div class="skill-tree-settings__field skill-tree-settings__field--inline">
            <div class="skill-tree-settings__label">{{ t('SkillTree.settings.buttonStyle') }}</div>

            <BtnTabs
              v-model="skillTreeSettingsStore.buttonDesign"
              :options="buttonDesignOptions"
              no-caps
              dense
              unelevated
              toggle-color="primary"
              class="skill-tree-settings__button-style"
            />
          </div>

          <div class="skill-tree-settings__field">
            <q-select
              v-model="skillTreeSettingsStore.toolbarDesign"
              :options="toolbarDesignOptions"
              emit-value
              map-options
              dense
              outlined
              options-dense
              hide-bottom-space
              :label="t('SkillTree.settings.toolbarDesign')"
              class="skill-tree-settings__select"
            />
          </div>
        </q-list>
      </div>

      <template #actions>
        <q-btn
          class="toolbar-btn"
          flat
          no-caps
          label="Schließen"
          v-close-popup
        />
      </template>
    </DialogShell>

    <!-- CLASS IMAGE DELETE -->
    <ConfirmDialog
      :visible="showClassImageDeleteConfirm"
      ok-label="Bild löschen"
      @update:visible="showClassImageDeleteConfirm = false"
      @onCloseEvent="showClassImageDeleteConfirm = false"
      @onOkEvent="confirmClassImageDelete"
    >
      <div class="q-pa-md">
        <div class="text-subtitle1 text-weight-bold q-mb-sm">
          Klassenbild löschen?
        </div>

        <div>
          Das Bild wird aus diesem Klassen-Node entfernt. Der Node selbst
          und seine Verbindungen bleiben bestehen.
        </div>
      </div>
    </ConfirmDialog>

    <!-- MANUAL LAYOUT RESET -->
    <ConfirmDialog
      :visible="showManualLayoutResetConfirm"
      ok-label="Zurücksetzen"
      @update:visible="showManualLayoutResetConfirm = false"
      @onCloseEvent="showManualLayoutResetConfirm = false"
      @onOkEvent="confirmManualLayoutReset"
    >
      <div class="q-pa-md">
        <div class="text-subtitle1 text-weight-bold q-mb-sm">
          Manuelles Layout zurücksetzen?
        </div>

        <div>
          Die manuelle Anordnung wird durch den aktuellen Default-Stand
          ersetzt. Default bleibt unverändert.
        </div>
      </div>
    </ConfirmDialog>

    <!-- LAYOUT RENAME -->
    <q-dialog v-model="showLayoutRenameDialog">
      <InputDialog
        title="Layout umbenennen"
        @onSave="confirmLayoutRename"
        @onCancel="showLayoutRenameDialog = false"
      >
        <div class="q-pa-md">
          <q-input
            v-model="layoutRenameValue"
            outlined
            dense
            autofocus
            label="Name"
            @keyup.enter="confirmLayoutRename"
          />
        </div>
      </InputDialog>
    </q-dialog>

    <!-- LAYOUT DELETE -->
    <ConfirmDialog
      :visible="showLayoutDeleteConfirm"
      ok-label="Löschen"
      @update:visible="showLayoutDeleteConfirm = false"
      @onCloseEvent="showLayoutDeleteConfirm = false"
      @onOkEvent="confirmLayoutDelete"
    >
      <div class="q-pa-md">
        <div class="text-subtitle1 text-weight-bold q-mb-sm">
          Layout löschen?
        </div>

        <div>
          Nur diese Positions-Ebene wird entfernt. Default und Manuell bleiben
          erhalten.
        </div>
      </div>
    </ConfirmDialog>

    <!-- EXPORT OPTIONS -->
    <ConfirmDialog
      :visible="showExportDialog"
      :ok-label="t('global.label.export')"
      @update:visible="showExportDialog = false"
      @onCloseEvent="showExportDialog = false"
      @onOkEvent="confirmExport"
    >
      <div class="q-pa-md">
        <div class="text-subtitle1 text-weight-bold q-mb-sm">
          Skilltree exportieren
        </div>

        <div class="q-mb-md">
          Wähle, welche persönlichen Daten in der JSON-Datei landen.
          Die Beschreibung bleibt immer enthalten.
        </div>

        <q-checkbox
          v-model="exportOptions.personalNotes"
          dense
          label="Persönliche Notizen"
          class="skill-export-option"
        />

        <div class="skill-export-option__hint">
          Enthält subjektive Meinungen und Erfahrungen.
        </div>

        <q-checkbox
          v-model="exportOptions.mastery"
          dense
          :label="t('SkillTree.mastery.level')"
          class="skill-export-option"
        />

        <div class="skill-export-option__hint">
          Persönlicher Fortschritt (0–{{ activeMasteryMax }}).
        </div>

        <q-checkbox
          v-model="exportOptions.state"
          dense
          label="Aktivierungsstatus"
          class="skill-export-option"
        />

        <div class="skill-export-option__hint">
          Ob ein Skill aktiv, verfügbar, gesperrt oder gemeistert ist.
        </div>

        <q-checkbox
          v-model="exportOptions.focusTiers"
          dense
          label="Fokus-Level"
          class="skill-export-option"
        />

        <div class="skill-export-option__hint">
          Persönliche Trainingsabsicht (Level 1–3).
        </div>

        <q-checkbox
          v-model="exportOptions.subtrees"
          dense
          label="Mit Sub-Trees & Links exportieren"
          class="skill-export-option"
        />

        <div class="skill-export-option__hint">
          Karten und Sub-Tree-Verweise (samt Titeln) werden mitgegeben.
          Fehlt der verlinkte Tree, bleibt die Karte als „Sub-Tree fehlt“.
        </div>

        <div class="skill-export-option__hint">
          Per-Tree-Designs (Design, Color, Glow, Form, Other Nodes) werden
          mit exportiert; globale User-Designs bleiben lokaler Standard.
        </div>

        <div class="text-caption q-mt-md" style="opacity: 0.65">
          Für geteilte Trees: Beschreibung neutral und faktisch halten,
          persönliche Einordnungen in die Notiz schreiben.
        </div>

        <div class="skill-export-titletree">
          <q-btn
            flat
            dense
            no-caps
            icon="mdi-file-tree-outline"
            label="Titelbaum anzeigen"
            class="toolbar-btn"
            @click="openTitleTreeDialog"
          >
            <q-tooltip>
              Nur Titel und Unterkategorien als JSON-Text anzeigen
            </q-tooltip>
          </q-btn>
        </div>
      </div>
    </ConfirmDialog>

    <!-- TITELBAUM-ANSICHT (nur lesen) -->
    <DialogShell
      v-model="showTitleTreeDialog"
      title="Titelbaum"
      :width="460"
    >
      <div class="skill-title-tree-dialog">
        <BtnTabs
          v-model="titleTreeViewMode"
          :options="titleTreeViewModeOptions"
          design="d"
        />

        <q-input
          :model-value="titleTreeJson"
          type="textarea"
          outlined
          readonly
          class="skill-title-tree-dialog__json"
          input-style="font-family: monospace; font-size: 12px; line-height: 1.45; min-height: 280px; height: 280px; resize: none;"
        />
      </div>
    </DialogShell>

    <!-- SKILL LÖSCHEN -->
    <ConfirmDialog
      :visible="showDeleteSkillConfirm"
      :ok-label="t('global.label.delete')"
      @update:visible="showDeleteSkillConfirm = false"
      @onCloseEvent="showDeleteSkillConfirm = false"
      @onOkEvent="confirmDeleteSkill"
    >
      <div class="q-pa-md">
        <div class="text-subtitle1 text-weight-bold q-mb-sm">
          Node löschen?
        </div>

        <div>
          „{{ nodeToDelete?.data.title }}“ wird aus dem Skilltree entfernt.
          Verbindungen zu diesem Node werden ebenfalls gelöscht.
          Das lässt sich nicht rückgängig machen.
        </div>
      </div>
    </ConfirmDialog>

    <!-- SKILLTREE LÖSCHEN -->
    <ConfirmDialog
      :visible="showDeleteTreeConfirm"
      :ok-label="t('global.label.delete')"
      @update:visible="showDeleteTreeConfirm = false"
      @onCloseEvent="showDeleteTreeConfirm = false"
      @onOkEvent="confirmDeleteSkillTree"
    >
      <div class="q-pa-md">
        <div class="text-subtitle1 text-weight-bold q-mb-sm">
          Skilltree löschen?
        </div>

        <div>
          „{{ treeToDelete?.title }}“ wird mit allen Skills endgültig
          gelöscht. Das lässt sich nicht rückgängig machen.
        </div>

        <div
          v-if="treeToDelete?.parents?.length"
          class="q-mt-sm"
        >
          Der Tree wird aktuell in
          <strong>
            {{ treeToDelete.parents
              .map(id => allSkillTrees[id]?.title ?? id)
              .join(', ') }}
          </strong>
          verwendet. Die Verknüpfungen werden dabei entfernt; die
          Main-Trees bleiben erhalten.
        </div>

        <div
          v-if="treeToDelete?.subtreeCount > 0"
          class="q-mt-sm"
        >
          Die {{ treeToDelete.subtreeCount }} enthaltenen Sub-Trees bleiben
          eigenständig erhalten.
        </div>

        <div
          v-if="treeToDelete?.sourcesToDelete > 0"
          class="q-mt-sm"
        >
          {{ treeToDelete.sourcesToDelete }}
          {{ treeToDelete.sourcesToDelete === 1 ? 'Quelle wird' : 'Quellen werden' }}
          mit entfernt (nur solche, die ausschließlich aus diesen Skills
          stammen).
        </div>
      </div>
    </ConfirmDialog>

    <!-- SHARE DIALOG -->
    <ShareDialog
      v-model="shareDialogVisible"
      kind="skilltree"
      :payload="sharePayload"
      :title="shareTitle"
    />

  </div>
</template>

<script setup>
// region IMPORTS
import {computed, h, markRaw, nextTick, onMounted, onUnmounted, provide, ref, watch} from 'vue'
import {useI18n} from 'vue-i18n'
import {useRoute, useRouter} from 'vue-router'
import {VueFlow, MarkerType, useVueFlow} from '@vue-flow/core'
// ControlButton wird für die eigenen ±-Buttons gebraucht: Sie übernehmen
// Optik/Position des Pakets, zoomen aber in ×2-Schritten statt ×1,2.
import {ControlButton, Controls} from '@vue-flow/controls'
import dagre from '@dagrejs/dagre'

import SkillNode from '@/components/skilltree/SkillNode.vue'
import SkillDetailText from '@/components/skilltree/SkillDetailText.vue'
import TitleVariantsMenu from '@/components/skilltree/TitleVariantsMenu.vue'
import {useSkillTrackingFeedback} from '@/composables/useSkillTrackingFeedback'
import {trackSkillProgress} from '@/services/tracking/trackSkillProgress'
import {registerKeybind} from '@/services/keybinds/keybindService'
import SkillHeaderNode from '@/components/skilltree/SkillHeaderNode.vue'
import SkillClassNode from '@/components/skilltree/SkillClassNode.vue'
import SkillExternalLinkNode from '@/components/skilltree/SkillExternalLinkNode.vue'
import SkillTextNode from '@/components/skilltree/SkillTextNode.vue'
import SkillContentNode from '@/components/skilltree/SkillContentNode.vue'
import ContentNodeDialog from '@/components/skilltree/ContentNodeDialog.vue'
import SkillSubtreeCard from '@/components/skilltree/SkillSubtreeCard.vue'
import SkillMasteryBar from '@/components/skilltree/SkillMasteryBar.vue'
import SkillBinaryToggle from '@/components/skilltree/SkillBinaryToggle.vue'
import SkillDetailPanel from '@/components/skilltree/SkillDetailPanel.vue'
import BtnTabs from '@/components/button/BtnTabs.vue'
import SkillStepControls from '@/components/skilltree/SkillStepControls.vue'
import SkillTeleportNode from '@/components/skilltree/SkillTeleportNode.vue'
import MiniInfoIcon from '@/components/general/MiniInfoIcon.vue'
import KeyHint from '@/components/general/KeyHint.vue'
import QMenuWrapper from '@/components/general/QMenuWrapper.vue'
import IconImageMenu from '@/components/general/IconImageMenu.vue'
import SkillTreeToolbarButton from '@/components/skilltree/SkillTreeToolbarButton.vue'
import SkillSubtreeFrame from '@/components/skilltree/SkillSubtreeFrame.vue'
import SkillEdge from '@/components/skilltree/SkillEdge.vue'
import SkillTreeMenu from '@/components/skilltree/SkillTreeMenu.vue'
import SkillContentSettings from '@/components/skilltree/SkillContentSettings.vue'
import SkillProgressDialog from '@/components/skilltree/SkillProgressDialog.vue'
import {mdiAxis, mdiSitemapOutline} from '@quasar/extras/mdi-v7'
import LearningTourAutoMenu from '@/components/skilltree/LearningTourAutoMenu.vue'
import ConfirmDialog from '@/components/dialog/ConfirmDialog.vue'
import InputDialog from '@/components/general/InputDialog.vue'
import DialogShell from '@/components/dialog/DialogShell.vue'
import ShareDialog from '@/components/share/ShareDialog.vue'
import VideoPlayer from '@/components/VideoPlayer.vue'
import VideoThumbnail from '@/components/VideoThumbnail.vue'
import {VueDraggable} from 'vue-draggable-plus'

// Gemeinsame Styles für Haupt- und Fokus-Ansicht. Sie liegen außerhalb
// dieser Komponente, weil die Fokus-Ansicht sie ohne SkillTree-Instanz
// laden muss.
import '@/css/skilltree-flow.css'
import '@/css/skilltree-node-designs.css'
import '@/css/skilltree-other-node-designs.css'

import {buildSkillTreeCatalog, seedSkillTrees, skillTreeDesigns} from '@/data/skilltree/catalog'
import {NODE_BADGE_PLACEMENTS, NODE_PROGRESS_MODES} from '@/data/skilltree/progressStyles'
import {OVERLAY_BUTTON_DESIGNS} from '@/data/skilltree/buttonStyles'
import {
  LAYOUT_STRATEGIES,
  layoutStrategyCaption,
  layoutStrategyNeedsFocus,
  normalizeLayoutStrategy
} from '@/data/skilltree/layoutStrategies'
import {
  adoptImportedSkillSources,
  countTreeSourceDeletions,
  releaseSkillSources,
  syncSkillSources
} from '@/services/skilltree/skillSources'
import {useStoreSources} from '@/stores/sources/storeSources'
import {useStoreFileLinks} from '@/stores/files/storeFileLinks'

import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {useLayoutHeaderStore} from '@/stores/layoutHeaderStore'
import {useStoreConfig} from '@/stores/storeConfig'
import {toggleWebsiteFullscreen} from '@/composables/useWebsiteFullscreen'

import {useStoreVideoLibrary} from "@/stores/workout/storeVideoLibrary";
import {useStoreMusicLibrary} from '@/stores/music/storeMusicLibrary'
import {useStoreWorkoutStatistics} from '@/stores/workout/storeWorkoutStatistics';
import {useStoreWorkoutBuilder} from '@/stores/workout/storeWorkoutBuilder';
import {createSkilltreeSharePayload} from '@/services/skilltree/skilltreeShare';
import {
  createSkillTreeId as buildSkillTreeId,
  createUniqueSkillTreeTitle as buildUniqueSkillTreeTitle
} from '@/services/skilltree/skillTreeIdentity';
import {dataVideoLibrary} from '@/data/workout/dataVideoLibrary'
import {videoMinutes} from '@/utils/skilltree/trackingRewards'
import {
  applyHistoryPatch,
  cloneHistoryValue,
  createHistoryPatch,
  estimateHistoryPatchBytes,
  historyPatchChangedFields
} from '@/utils/skilltree/historyPatch'
import {getTrackingRates} from '@/services/skilltree/trackingRewardSettings'
import {skillClipboardService} from '@/services/skilltree/skillClipboardService'
import {extractYouTubeId} from '@/utils/youtube'
import {getVideoKey} from '@/utils/videoIdentity'
import {readImageFileAsDataUrl, recompressImageDataUrl} from '@/utils/imageUtils'
import {
  applyAssetRefToContentData,
  contentDataAssetRef,
  resolveAssetRef,
  resolveFileLink
} from '@/services/files/fileLinkService'
import {getLocalDateKey} from '@/utils/dateUtils'
import {isRichTextEmpty} from '@/utils/richText'
import {
  createDefaultSkillProgress,
  getLevelLabels,
  MASTERY_MAX,
  masteryFromPercent,
  masteryLevelFromValue,
  masteryLevelMinValue,
  masteryThresholdsFor,
  normalizeMasteryMax,
  normalizeSkillProgressData,
  normalizeSkillProgressNodes,
  normalizeXpMax,
  percentFromMastery,
  PROGRESS_MODES,
  resolveMasteryDisplayMode,
  XP_DISPLAY_MODES,
  xpFromPercent,
  xpLevelFromValue,
  xpLevelMinValue,
  xpPercentFromValue,
  xpThresholdsFor
} from '@/utils/skilltree/skillProgress'
import {
  applyTitleList,
  normalizeNodeTitleData,
  normalizeNodeTitleVariants,
  titleListOf
} from '@/utils/skilltree/titleVariants'
import {resolveSkillPointStat} from '@/utils/skilltree/skillPoints'
import {
  buildTreeVisualForest,
  normalizeTreeVisualParents,
  removeTreeFromVisualParents,
  sortTreeVisualEntries
} from '@/utils/skilltree/treeHierarchy'
import {
  CHARACTER_POINT_NONE,
  CHARACTER_POINT_STATS,
  CHARACTER_POINT_STAT_IDS,
  normalizeCharacterPointStat,
  resolveCharacterPointStat
} from '@/data/profile/characterPoints'
import {DEFAULT_TRAINING_CATEGORY, videoCategories} from '@/data/workout/videoCategories'
import CounterPopup from '@/components/RLG/modules/assets/CounterPopup.vue'
import ToolSwitcherSelect from '@/components/layout/ToolSwitcherSelect.vue'
import RichTextInput from '@/components/general/RichTextInput.vue'
import {AppFullscreen, Notify, useQuasar} from 'quasar'
// endregion

// region VARIABLES

// STORES
const $q = useQuasar()
const {t} = useI18n()
const router = useRouter()
const route = useRoute()
const skillTreeSettingsStore = useSkillTreeSettingsStore()
const skillTreeStore = useSkillTreeStore()
const layoutHeaderStore = useLayoutHeaderStore()
const storeConfig = useStoreConfig()
const videoLibraryStore = useStoreVideoLibrary()
const workoutBuilderStore = useStoreWorkoutBuilder()
const workoutStatisticsStore = useStoreWorkoutStatistics()
const sourcesStore = useStoreSources()
const musicLibraryStore = useStoreMusicLibrary()
const fileLinksStore = useStoreFileLinks()

// Einheitliches Belohnungs-Feedback (Zahlen unten, Stufen am Button).
const {announce, pointFromEvent} = useSkillTrackingFeedback()

// SKILL TREES
const activeSkillTreeId = computed({
  get: () => skillTreeSettingsStore.activeSkillTreeId,
  set: value => {
    skillTreeSettingsStore.activeSkillTreeId = value
  }
})

// Seeds und Design-Presets liegen zentral in @/data/skilltree/catalog.
// Auswahl-Optionen für das Design-Select in den Einstellungen.
const designOptions = computed(() =>
  Object.values(skillTreeDesigns).map(design => ({
    label: design.name,
    value: design.id
  }))
)

// Fokus-Hervorhebung: Aus = bisheriges Verhalten, Fokus-Stufen = reine
// Staffel, Fokus + Default = Staffel plus State-Dämpfung.
const focusModeOptions = computed(() => [
  {label: t('SkillTree.settings.focusOff'), value: 'off'},
  {label: t('SkillTree.settings.focusTiers'), value: 'focus'},
  {label: t('SkillTree.settings.focusDefault'), value: 'focus-default'}
])

// Dämpfung inaktiver/gesperrter Nodes.
const dimLevelOptions = computed(() => [
  {label: t('SkillTree.settings.dimOff'), value: 'off'},
  {label: t('SkillTree.settings.dimSoft'), value: 'soft'},
  {label: t('SkillTree.settings.dimNormal'), value: 'normal'},
  {label: t('SkillTree.settings.dimStrong'), value: 'strong'}
])

// Farb-Glow-System (pro Tree): Override oben, Tree-Default unten.
const glowSystemOptions = [
  {label: 'Default Color System', value: 'default'},
  {label: 'Rarity', value: 'rarity'},
  {label: 'Little Light', value: 'little-light'},
  {label: 'Heaven/Hell', value: 'heaven-hell'}
]

const defaultGlowSystemOptions = glowSystemOptions.filter(
  option => option.value !== 'default'
)

const treeGlowOverride = computed({
  get: () => {
    const entry = skillTreeSettingsStore.treeAppearance?.[
      activeSkillTreeId.value
    ]

    return entry?.glowSystem ?? 'default'
  },
  set: value => {
    const treeId = activeSkillTreeId.value

    if (!treeId) {
      return
    }

    skillTreeSettingsStore.treeAppearance = {
      ...(skillTreeSettingsStore.treeAppearance ?? {}),
      [treeId]: {
        ...(skillTreeSettingsStore.treeAppearance?.[treeId] ?? {}),
        glowSystem: value
      }
    }
  }
})

// Pro-Tree-Overrides für Node-Design und Color Design. 'default' nutzt
// die globalen Einstellungen oben.
function treeAppearanceEntry() {
  return skillTreeSettingsStore.treeAppearance?.[activeSkillTreeId.value] ?? {}
}

/**
 * Modus robust auflösen: Per-Tree-Setting, sonst die Modus-Vorlage, aus der
 * der Tree angelegt wurde (Altbestand ohne gespeichertes `treeMode`).
 */
function resolveTreeModeFor(treeId) {
  const entry = skillTreeSettingsStore.treeAppearance?.[treeId] ?? {}

  // Explizite Auswahl gewinnt immer – auch „default“.
  if (
    entry.treeMode === 'default' ||
    ['compass', 'universe'].includes(entry.treeMode)
  ) {
    return entry.treeMode
  }

  // Nur ohne gespeicherten Modus aus der Modus-Vorlage ableiten.
  const templateId = skillTreeSettingsStore.customSkillTrees?.[treeId]?.templateId

  if (templateId === 'mode-universe') {
    return 'universe'
  }

  if (templateId === 'mode-compass') {
    return 'compass'
  }

  return 'default'
}

function resolveTreeMode() {
  return resolveTreeModeFor(activeSkillTreeId.value)
}

function setTreeAppearanceField(field, value) {
  const treeId = activeSkillTreeId.value

  if (!treeId) {
    return
  }

  skillTreeSettingsStore.treeAppearance = {
    ...(skillTreeSettingsStore.treeAppearance ?? {}),
    [treeId]: {
      ...(skillTreeSettingsStore.treeAppearance?.[treeId] ?? {}),
      [field]: value
    }
  }
}

function resetTreeAppearanceField(field) {
  const treeId = activeSkillTreeId.value
  const current = skillTreeSettingsStore.treeAppearance ?? {}
  const entry = {...(current[treeId] ?? {})}

  delete entry[field]

  const next = {...current}

  if (Object.keys(entry).length === 0) {
    delete next[treeId]
  } else {
    next[treeId] = entry
  }

  skillTreeSettingsStore.treeAppearance = next
}

const treeDesignOverride = computed({
  get: () => treeAppearanceEntry().design ?? 'default',
  set: value => setTreeAppearanceField('design', value)
})

const treeColorDesignOverride = computed({
  get: () => treeAppearanceEntry().colorDesign ?? 'default',
  set: value => setTreeAppearanceField('colorDesign', value)
})

const treeNodeShape = computed({
  get: () => {
    const entry = treeAppearanceEntry()

    // 360° ist immer rund, auch wenn das Shape-Feld fehlt/alt ist.
    return resolveTreeMode() === 'universe' || entry.nodeShape === 'round'
      ? 'round'
      : 'default'
  },
  set: value => setTreeAppearanceField('nodeShape', value)
})

// Baum-Modus: klassisch (oben/unten), 4 Himmelsrichtungen, 360° (Universum).
const treeMode = computed({
  get: () => resolveTreeMode(),
  set: value => {
    const treeId = activeSkillTreeId.value

    if (!treeId) {
      return
    }

    const mode = ['compass', 'universe'].includes(value) ? value : 'default'
    const entry = {...(skillTreeSettingsStore.treeAppearance?.[treeId] ?? {})}

    entry.treeMode = mode

    // 360° nutzt runde Nodes; beim Verlassen zurück auf die normale Form.
    if (mode === 'universe') {
      entry.nodeShape = 'round'
    } else if (entry.nodeShape === 'round') {
      entry.nodeShape = 'default'
    }

    skillTreeSettingsStore.treeAppearance = {
      ...(skillTreeSettingsStore.treeAppearance ?? {}),
      [treeId]: entry
    }

    // Kein Hierarchie-Einklappen in Compass/Universe: sonst könnten zyklische
    // Vault-Knoten komplett ausgeblendet bleiben.
    if (mode !== 'default') {
      collapsedNodeIds.value = []
      selfCollapsedNodeIds.value = []
      collapsedSnapshots.value = {}
      isolatedNodeId.value = null
      isolatedSnapshot.value = new Set()
    }
  }
})

const treeModeOptions = computed(() => [
  {label: 'Oben & unten', value: 'default', icon: 'mdi-arrow-up-down'},
  {label: '4 Richtungen', value: 'compass', icon: 'mdi-arrow-all'},
  {label: 'Frei 360°', value: 'universe', icon: 'mdi-orbit'}
])

const defaultTreeView = computed({
  get: () => treeAppearanceEntry().defaultView === 'first-skill'
    ? 'first-skill'
    : 'full',
  set: value => setTreeAppearanceField(
    'defaultView',
    value === 'first-skill' ? 'first-skill' : 'full'
  )
})

const defaultTreeViewOptions = [
  {label: 'Ganzer Tree', value: 'full'},
  {label: 'Erster Skill', value: 'first-skill'}
]

// Bild verschieben/Zoomen im Edit-Modus: Auto = ohne Menü, direkt gespeichert.
const imageEditMode = computed({
  get: () => {
    const value = treeAppearanceEntry().imageEditMode

    return ['menu-auto', 'menu-confirm'].includes(value) ? value : 'auto'
  },
  set: value => setTreeAppearanceField(
    'imageEditMode',
    ['menu-auto', 'menu-confirm'].includes(value) ? value : 'auto'
  )
})

const imageEditModeOptions = [
  {label: 'Auto – ohne Menü, direkt gespeichert', value: 'auto'},
  {label: 'Nur über Menü, automatisch gespeichert', value: 'menu-auto'},
  {label: 'Nur über Menü, mit Bestätigung', value: 'menu-confirm'}
]

const imageAutoEdit = computed(() => imageEditMode.value === 'auto')
const imageAutoSave = computed(() => imageEditMode.value !== 'menu-confirm')

// Overlay-Vergrößern-Button pro Tree (Default aus; Doppelklick/-tap reicht).
const showNodeZoomButton = computed({
  get: () => treeAppearanceEntry().showNodeZoomButton === true,
  set: value => setTreeAppearanceField('showNodeZoomButton', value === true)
})

const IMAGE_UPLOAD_SIZES = [512, 1024, 2048, 4096]

// Upload-Auflösung pro Tree: 512 px, 1024 px (Default) oder 2K.
const imageUploadSize = computed({
  get: () => {
    const value = Number(treeAppearanceEntry().imageUploadSize)

    return IMAGE_UPLOAD_SIZES.includes(value) ? value : 1024
  },
  set: value => {
    const size = Number(value)

    setTreeAppearanceField(
      'imageUploadSize',
      IMAGE_UPLOAD_SIZES.includes(size) ? size : 1024
    )
  }
})

const imageUploadSizeOptions = [
  {label: '512 px', value: 512},
  {label: '1024 px', value: 1024},
  {label: '2K', value: 2048},
  {label: '4K', value: 4096}
]

const uiPaddingOptions = [
  {label: 'Mit Padding', value: true},
  {label: 'Ohne', value: false}
]

const uiGapOptions = [
  {label: 'Normal', value: 'normal'},
  {label: 'Kleiner', value: 'small'},
  {label: 'Aus', value: 'off'}
]

const uiBorderOptions = [
  {label: 'An', value: true},
  {label: 'Aus', value: false}
]

const uiTreeSelectBorderOptions = [
  {label: 'Kein', value: 'none'},
  {label: 'Dünn', value: 'subtle'},
  {label: 'Primary', value: 'primary'}
]

const uiToolbarBackgroundOptions = [
  {label: 'Default', value: 'default'},
  {label: '50 %', value: 'half'},
  {label: '100 % transparent', value: 'transparent'}
]

const uiToolbarBlurOptions = [
  {label: '0', value: 0},
  {label: '2 px', value: 2},
  {label: '4 px', value: 4},
  {label: '6 px', value: 6}
]

// Universe: Node-Hintergrund durchlässig lassen oder Kanten dahinter blurren.
const UNIVERSE_BLUR_VALUES = ['blur-2', 'blur-4', 'blur-10']

const universeNodeBackground = computed({
  get: () => {
    const value = treeAppearanceEntry().universeNodeBackground

    if (value === 'transparent') {
      return 'transparent'
    }

    return UNIVERSE_BLUR_VALUES.includes(value) ? value : 'blur-4'
  },
  set: value => setTreeAppearanceField(
    'universeNodeBackground',
    value === 'transparent'
      ? 'transparent'
      : (UNIVERSE_BLUR_VALUES.includes(value) ? value : 'blur-4')
  )
})

const universeNodeBackgroundOptions = [
  {label: 'Durchlässig', value: 'transparent'},
  {label: 'Blur 2 px', value: 'blur-2'},
  {label: 'Blur 4 px (Default)', value: 'blur-4'},
  {label: 'Blur 10 px', value: 'blur-10'}
]

// Nodes wachsen ab einem Zoom-Start bis zu einem Maximal-Prozentwert mit.
const NODE_GROWTH_MIN = 100
const NODE_GROWTH_MAX = 400
const growthBaselineZooms = ref({})
const growthBaselineZoom = computed(
  () => growthBaselineZooms.value[activeSkillTreeId.value] ?? 1
)

const nodeGrowthEnabled = computed({
  get: () => treeAppearanceEntry().nodeGrowth === 'on',
  set: value => setTreeAppearanceField('nodeGrowth', value ? 'on' : 'off')
})

const nodeGrowthStartZoom = computed({
  get: () => {
    const value = Number(treeAppearanceEntry().nodeGrowthStartZoom)

    return Number.isFinite(value) && value > 0 ? value : 0
  },
  set: value => {
    const numeric = Number(value)

    setTreeAppearanceField(
      'nodeGrowthStartZoom',
      Number.isFinite(numeric) && numeric > 0
        ? Math.min(5, Math.round(numeric * 100) / 100)
        : 0
    )
  }
})

const nodeGrowthMax = computed({
  get: () => {
    const value = Number(treeAppearanceEntry().nodeGrowthMax)

    return Number.isFinite(value)
      ? Math.min(NODE_GROWTH_MAX, Math.max(NODE_GROWTH_MIN, Math.round(value)))
      : 200
  },
  set: value => {
    if (value === '' || value === null || value === undefined) {
      return
    }

    const numeric = Number(value)

    setTreeAppearanceField(
      'nodeGrowthMax',
      Number.isFinite(numeric)
        ? Math.min(NODE_GROWTH_MAX, Math.max(NODE_GROWTH_MIN, Math.round(numeric)))
        : 200
    )
  }
})

const nodeGrowthStart = computed(() => (
  nodeGrowthStartZoom.value > 0
    ? nodeGrowthStartZoom.value
    : (growthBaselineZoom.value || 1)
))

const nodeGrowthScale = computed(() => {
  if (!nodeGrowthEnabled.value) {
    return 1
  }

  const zoom = Number(viewportZoom.value) || 1
  const start = Math.max(0.05, nodeGrowthStart.value)

  if (zoom <= start) {
    return 1
  }

  const progress = Math.min(1, (zoom - start) / start)
  const max = nodeGrowthMax.value / 100

  return 1 + (max - 1) * progress
})

const nodeGrowthOptions = [
  {label: 'Aus', value: false},
  {label: 'Mitwachsen', value: true}
]

/*
 * Kompakter Vertikal-Slider am linken Rand (neben dem Vue-Flow-Menü).
 * Immer bedienbar; ein Wert über 100 % schaltet „Mitwachsen“ automatisch an.
 */
const growthSliderValue = computed({
  get: () => (
    nodeGrowthEnabled.value ? nodeGrowthMax.value : NODE_GROWTH_MIN
  ),
  set: value => {
    const numeric = Math.min(
      NODE_GROWTH_MAX,
      Math.max(NODE_GROWTH_MIN, Math.round(Number(value) || NODE_GROWTH_MIN))
    )

    nodeGrowthMax.value = numeric

    if (numeric > NODE_GROWTH_MIN && !nodeGrowthEnabled.value) {
      nodeGrowthEnabled.value = true
    }
  }
})

const treeOtherNodeDesign = computed({
  get: () => treeAppearanceEntry().otherNodeDesign ?? 'default',
  set: value => setTreeAppearanceField('otherNodeDesign', value)
})

const activeOtherNodeDesign = computed(() =>
  treeOtherNodeDesign.value === 'default'
    ? skillTreeSettingsStore.otherNodeDesign
    : treeOtherNodeDesign.value
)

const treeOtherNodeColor = computed({
  get: () => treeAppearanceEntry().otherNodeColor ?? 'default',
  set: value => setTreeAppearanceField('otherNodeColor', value)
})

const activeOtherNodeColor = computed(() =>
  treeOtherNodeColor.value === 'default'
    ? skillTreeSettingsStore.otherNodeColor
    : treeOtherNodeColor.value
)

const otherNodeColorOptions = [
  {label: 'Grey (Default)', value: 'grey'},
  {label: 'Primary', value: 'primary'}
]

const treeOtherNodeColorOptions = computed(() => [
  {label: t('SkillTree.settings.defaultGlobal'), value: 'default'},
  ...otherNodeColorOptions
])

const treeOtherNodeDesignOptions = computed(() => [
  {label: t('SkillTree.settings.defaultGlobal'), value: 'default'},
  ...otherNodeDesignOptions
])

const appearancePreview = computed(() => {
  const designLabel = designOptions.value.find(
    option => option.value === activeDesignId.value
  )?.label ?? activeDesignId.value
  const colorLabel = colorDesignOptions.find(
    option => option.value === activeColorDesign.value
  )?.label ?? activeColorDesign.value
  const glowLabel = glowSystemOptions.find(
    option => option.value === activeGlowSystem.value
  )?.label ?? activeGlowSystem.value
  const shapeLabel = t(
    treeNodeShape.value === 'round'
      ? 'SkillTree.settings.shapeRound'
      : 'SkillTree.settings.shapeNormal'
  )
  const otherLabel = otherNodeDesignOptions.find(
    option => option.value === activeOtherNodeDesign.value
  )?.label ?? activeOtherNodeDesign.value

  return [designLabel, colorLabel, glowLabel, shapeLabel, otherLabel].join(' · ')
})

const nodeShapeOptions = computed(() => [
  {label: t('SkillTree.settings.shapeNormal'), value: 'default'},
  {label: t('SkillTree.settings.shapeRound'), value: 'round'}
])

const activeDesignId = computed(() =>
  treeDesignOverride.value === 'default'
    ? skillTreeSettingsStore.design
    : treeDesignOverride.value
)

const activeColorDesign = computed(() =>
  treeColorDesignOverride.value === 'default'
    ? skillTreeSettingsStore.colorDesign
    : treeColorDesignOverride.value
)

const treeDesignOptions = computed(() => [
  {label: t('SkillTree.settings.defaultGlobal'), value: 'default'},
  ...designOptions.value
])

const treeColorDesignOptions = computed(() => [
  {label: t('SkillTree.settings.defaultGlobal'), value: 'default'},
  ...colorDesignOptions
])


const activeGlowSystem = computed(() => {
  const override = treeGlowOverride.value

  return override === 'default'
    ? skillTreeSettingsStore.defaultGlowSystem
    : override
})


// Farbsatz der Rarity-Farben (Default, Neon, Nico, Pastel, …).
const colorDesignOptions = [
  {label: 'Default (Rarity)', value: 'default'},
  {label: 'Neon', value: 'neon'},
  {label: 'Nico Extras (Air)', value: 'nico'},
  {label: 'Nico Extras (Earth)', value: 'nico-earth'},
  {label: 'Pastel', value: 'pastel'},
  {label: 'Inferno', value: 'inferno'},
  {label: 'Heatmap', value: 'heatmap'}
]

const otherNodeDesignOptions = [
  {label: 'Default (bestehend)', value: 'default'},
  {label: 'Modern', value: 'modern'},
  {label: 'Arcane (Ornamente)', value: 'arcane'},
  {label: 'Neon Outline', value: 'neon-outline'},
  {label: 'Neon Full', value: 'neon-full'},
  {label: 'Neon Full (ohne Rand)', value: 'neon-full-borderless'},
  {label: 'Neon Full (ohne Glow)', value: 'neon-full-no-glow'},
  {label: 'Nur Fläche', value: 'background'},
  {label: 'Nur Fläche (dunkler)', value: 'background-dark'},
  {label: 'Sanft (transparent)', value: 'soft'},
  {label: 'Gradient Glow (randlos)', value: 'gradient-glow'},
  {label: 'Sanft (dunkler, ohne Rand)', value: 'soft-dark'},
  {label: 'Sanft (ohne Rand)', value: 'soft-borderless'}
]

// Mini-Indikatoren je Other-Nodes-Design: Rand, äußerer Glow und Fläche.
// `surface` = Deckkraft der Fläche im Vorschau-Kreis (null = keine Fläche).
const OTHER_NODE_TRAITS = {
  default: {border: false, glow: false, surface: null},
  modern: {border: true, glow: false, surface: null},
  arcane: {border: true, glow: true, surface: null},
  'neon-outline': {border: true, glow: true, surface: null},
  'neon-full': {border: true, glow: true, surface: 26},
  'neon-full-borderless': {border: false, glow: true, surface: 24},
  'neon-full-no-glow': {border: true, glow: false, surface: 26},
  background: {border: false, glow: false, surface: 20},
  'background-dark': {border: false, glow: false, surface: 38},
  soft: {border: true, glow: false, surface: 8},
  'gradient-glow': {border: false, glow: false, surface: 30},
  'soft-dark': {border: false, glow: false, surface: 20},
  'soft-borderless': {border: false, glow: false, surface: 8}
}

function otherTraits(value) {
  return OTHER_NODE_TRAITS[value] ?? OTHER_NODE_TRAITS.default
}

function otherSurfaceStyle(value, colorMode) {
  const traits = otherTraits(value)
  if (!traits.surface) return null

  const base = colorMode === 'primary' ? 'var(--q-primary)' : 'currentColor'

  return {
    background: `color-mix(in srgb, ${base} ${traits.surface}%, transparent)`
  }
}

// Rarity-Punkte je Color-Design (common → legendary).
const COLOR_DESIGN_DOTS = {
  default: ['#d1d5db', '#22c55e', '#3b82f6', '#a855f7', '#f97316'],
  neon: ['#f1f5f9', '#39ff9e', '#38bdf8', '#c084fc', '#ffa94d'],
  nico: ['#d1d5db', '#4f9e2f', '#1de9ff', '#8a2be2', '#ff8c00'],
  'nico-earth': ['#e6d5b8', '#4f9e2f', '#24738c', '#8a3a99', '#d98b2b'],
  pastel: ['#f1f5f9', '#86efac', '#93c5fd', '#d8b4fe', '#fdba74'],
  inferno: ['#d6d3d1', '#65a30d', '#0891b2', '#a21caf', '#dc2626'],
  heatmap: ['#e8dcc8', '#b5d334', '#facc15', '#f97316', '#dc2626']
}

function colorDots(value) {
  return COLOR_DESIGN_DOTS[value] ?? COLOR_DESIGN_DOTS.default
}

// Farbwort je Palette-Hex (Tooltip an den Rarity-Punkten).
const COLOR_DESIGN_WORDS = {
  '#d1d5db': 'Grau',
  '#22c55e': 'Grün',
  '#3b82f6': 'Blau',
  '#a855f7': 'Violett',
  '#f97316': 'Orange',
  '#f1f5f9': 'Weiß',
  '#39ff9e': 'Neongrün',
  '#38bdf8': 'Himmelblau',
  '#c084fc': 'Hellviolett',
  '#ffa94d': 'Apricot',
  '#4f9e2f': 'Olivgrün',
  '#1de9ff': 'Cyan',
  '#8a2be2': 'Blauviolett',
  '#ff8c00': 'Dunkelorange',
  '#e6d5b8': 'Sand',
  '#24738c': 'Petrol',
  '#8a3a99': 'Pflaume',
  '#d98b2b': 'Ocker',
  '#86efac': 'Mint',
  '#93c5fd': 'Pastellblau',
  '#d8b4fe': 'Flieder',
  '#fdba74': 'Pfirsich',
  '#d6d3d1': 'Hellgrau',
  '#65a30d': 'Oliv',
  '#0891b2': 'Türkis',
  '#a21caf': 'Magenta',
  '#dc2626': 'Rot',
  '#e8dcc8': 'Creme',
  '#b5d334': 'Limette',
  '#facc15': 'Gelb'
}

function colorTooltip(color) {
  return `${String(color).toUpperCase()} · ${COLOR_DESIGN_WORDS[color] ?? 'Farbe'}`
}

function colorDesignLabel(value) {
  const id = value === 'default'
    ? skillTreeSettingsStore.colorDesign
    : value

  return colorDesignOptions.find(option => option.value === id)?.label ?? id
}

// Mini-Farbverläufe je Glow-System; „Rarity“ erbt die aktive Palette.
const GLOW_SYSTEM_DOTS = {
  'little-light': ['#fffdf5', '#fff8dc', '#fff3c4', '#ffe9a8', '#ffdc80'],
  'heaven-hell': ['#c0392b', '#e67e22', '#d4c418', '#4c9a2a', '#2ecc71']
}

function glowDots(value, colorDesign) {
  if (value === 'rarity') {
    return colorDots(colorDesign)
  }

  return GLOW_SYSTEM_DOTS[value] ?? colorDots(colorDesign)
}

// Stil der kleinen Overlay-Buttons (Rand vs. randlos).
const buttonDesignOptions = OVERLAY_BUTTON_DESIGNS.map(design => ({
  label: design.label,
  value: design.value
}))

// Hintergrund der Toolbar (Settings → Global → Toolbar-Design).
const toolbarDesignOptions = [
  {label: 'Default', value: 'default'},
  {label: '50 % Opazität', value: 'opacity'},
  {label: '50 % Opazität (randlos)', value: 'opacity-borderless'},
  {label: 'Transparent', value: 'transparent'},
  {label: 'Transparent (randlos)', value: 'transparent-borderless'}
]

// Border-Stil (Rahmen/Orb) und die kombinierbaren Fortschritts-Bausteine
// (Kreise/Balken/Striche/Rahmen) sind bewusst getrennt.
const progressModeOptions = computed(() =>
  NODE_PROGRESS_MODES.map(mode => ({
    label: mode.label,
    value: mode.id
  }))
)

const badgePlacementOptions = computed(() =>
  NODE_BADGE_PLACEMENTS.map(placement => ({
    label: placement.label,
    value: placement.id
  }))
)

const badgeModeActive = computed(
  () => skillTreeSettingsStore.nodeProgressModes.includes('badges')
)

// Verbindungs-Stile: Der Wert landet pro Kante in `data.connectionStyle`;
// SkillEdge erzeugt daraus den passenden SVG-Pfad.
const connectionStyleOptions = [
  {
    value: 'default',
    label: 'Klassisch',
    caption: 'Geschwungene Bézier-Kurven wie bisher.'
  },
  {
    value: 'game',
    label: 'Game-Look',
    caption: 'Rechtwinklig mit harten 90°-Ecken wie im Spiel.'
  },
  {
    value: 'futuristic',
    label: 'Futuristisch',
    caption: '45°-Schrägen – jede Ecke besteht aus zwei Gelenken.'
  },
  {
    value: 'direct',
    label: 'Spiderweb',
    caption: 'Direkte Luftlinie ohne Kurven oder Winkel.'
  }
]


// Vom Nutzer erstellte Skilltrees (nur Metadaten; Inhalte liegen im
// Skilltree-Store). Seeds kommen aus dem Code.
const customSkillTrees = computed(
  () => skillTreeSettingsStore.customSkillTrees ?? {}
)

const hiddenSkillTreeIds = computed(
  () => skillTreeSettingsStore.hiddenSkillTrees ?? []
)

// Alle Trees in der vom Nutzer festgelegten Reihenfolge. Unbekannte IDs
// (neue Seeds, frisch importierte Trees) hängen hinten an.
const allSkillTrees = computed(() => buildSkillTreeCatalog({
  customSkillTrees: customSkillTrees.value,
  skillTreeTitles: skillTreeSettingsStore.skillTreeTitles ?? {},
  skillTreeOrder: skillTreeSettingsStore.skillTreeOrder ?? [],
  removedSeedTrees: skillTreeSettingsStore.removedSeedTrees ?? [],
  savedTreeIds: Object.keys(skillTreeStore.savedTrees?.trees ?? {})
}))

const visibleSkillTrees = computed(() =>
  Object.fromEntries(
    Object.entries(allSkillTrees.value).filter(
      ([id]) => !hiddenSkillTreeIds.value.includes(id)
    )
  )
)

const activeSkillTreeTitle = computed(
  () => allSkillTrees.value[activeSkillTreeId.value]?.title ?? 'Skilltree'
)

// Toolbar-Select: lange Titel hart kürzen (kein Umbruch/Overflow).
const TREE_SELECT_TITLE_LIMIT = 40

const activeSkillTreeSelectLabel = computed(() => {
  const title = String(activeSkillTreeTitle.value ?? '').trim()
  const chars = Array.from(title)

  return chars.length > TREE_SELECT_TITLE_LIMIT
    ? `${chars.slice(0, TREE_SELECT_TITLE_LIMIT).join('')}…`
    : title
})

function isSkillTreeHidden(id) {
  return hiddenSkillTreeIds.value.includes(id)
}

function isCustomSkillTree(id) {
  return Boolean(customSkillTrees.value[id])
}

const showLayoutConfirm = ref(false)
// Globale Einstellungen liegen jetzt in einem eigenen Dialog.
const showGlobalSettingsDialog = ref(false)
// Einstellungs-Menü: jede Öffnung remountet die Sektionen (alle zu).
const settingsMenuVersion = ref(0)
const settingsMenuRef = ref(null)
// Dynamische Panel-Höhe: so viel Platz, wie unter dem Menü bis zum
// Viewport-Rand bleibt (16 px Luft), damit die Sektion nie überläuft.
const settingsPanelMaxHeight = ref(0)
let settingsMenuChromeHeight = 0

const settingsMenuStyle = computed(() => (
  settingsPanelMaxHeight.value > 0
    ? {'--skill-settings-panel-max': `${settingsPanelMaxHeight.value}px`}
    : {}
))

/**
 * Misst das offene Einstellungs-Menü und begrenzt den Scrollbereich der
 * aufgeklappten Sektion auf den sichtbaren Rest. Die feste Kopfhöhe
 * (Titel, Scope, Sektions-Header) wird beim Öffnen ohne offene Sektion
 * ermittelt; 16 px bleiben als Rand zum Viewport.
 */
function measureSettingsMenu() {
  const refEl = settingsMenuRef.value?.$el
  const element = refEl?.getBoundingClientRect
    ? refEl
    : document.querySelector('.skill-tree-settings__menu')

  if (!element?.getBoundingClientRect) {
    return
  }

  const rect = element.getBoundingClientRect()
  const viewportHeight = window.innerHeight || 0

  if (!viewportHeight) {
    return
  }

  if (
    !document.querySelector(
      '.skill-tree-settings__menu .q-expansion-item--expanded'
    )
  ) {
    settingsMenuChromeHeight = Math.max(0, rect.height)
  }

  // Platz unter dem Menü bis zum Viewport-Rand, abzüglich Kopfhöhe.
  // Zusätzlich auf den Viewport begrenzen, damit die Sektion nie
  // unterhalb des sichtbaren Bereichs weiterläuft.
  const available = Math.min(
    viewportHeight - 120,
    viewportHeight - rect.top - 16 - settingsMenuChromeHeight
  )

  settingsPanelMaxHeight.value = Math.max(120, Math.floor(available))
}

function handleSettingsMenuShow() {
  settingsMenuVersion.value++
  settingsPanelMaxHeight.value = 0
  settingsMenuChromeHeight = 0

  nextTick(() => requestAnimationFrame(measureSettingsMenu))
}

function handleSettingsMenuResize() {
  if (settingsMenuRef.value && settingsPanelMaxHeight.value > 0) {
    measureSettingsMenu()
  }
}

/** Nach dem Aufklappen: Panel an den Anfang + Header fokussieren. */
function focusExpandedSettingsSection() {
  const panel = document.querySelector(
    '.skill-tree-settings__menu ' +
    '.q-expansion-item--expanded .q-expansion-item__content'
  )

  if (panel) {
    panel.scrollTop = 0
  }

  const header = document.querySelector(
    '.skill-tree-settings__menu ' +
    '.q-expansion-item--expanded > .q-expansion-item__container > .q-item'
  )

  if (header && typeof header.focus === 'function') {
    header.focus({preventScroll: true})
  }
}

function handleSettingsAfterShow() {
  focusExpandedSettingsSection()
  nextTick(() => requestAnimationFrame(measureSettingsMenu))
}
const layoutMenu = ref(null)
// Nach „Layout anwenden“: Button färbt sich in 1,2 s von Primary nach Secondary.
const layoutButtonApplying = ref(false)
let layoutButtonFadeTimer = null
const LAYOUT_BUTTON_FADE_MS = 1200
const pendingLayoutStrategy = ref(skillTreeSettingsStore.skillLayoutPreset)

// Nur ein ausdrückliches false schaltet ab; fehlend/null = priorisieren.
const layoutEdgeStrengthModel = computed({
  get: () => skillTreeSettingsStore.layoutEdgeStrength !== false,
  set: value => {
    skillTreeSettingsStore.layoutEdgeStrength = value === true
  }
})

// Toggle-Label nennt den aktiven Zustand, statt einen Erklärtext zu brauchen.
const layoutEdgeStrengthLabel = computed(
  () => layoutEdgeStrengthModel.value
    ? 'Verbindungstyp priorisieren'
    : 'Verbindungstyp ignorieren'
)

// Caption der eingeklappten Verbindungs-Sektion: Modus + Typ-Priorität.
const layoutConnectionsCaption = computed(() => {
  const mode = treeModeOptions.value.find(
    option => option.value === treeMode.value
  )?.label ?? ''
  const strength = layoutEdgeStrengthModel.value
    ? 'Typ priorisieren'
    : 'Typ ignorieren'

  return mode ? `${mode} · ${strength}` : strength
})

// Zwei Positions-Ebenen pro Tree: Default (Auto-Layout) und Manuell.
const LAYOUT_LAYER_DEFAULT = 'default'
const LAYOUT_LAYER_MANUAL = 'manual'
const layoutActiveLayer = ref(LAYOUT_LAYER_DEFAULT)
// Layout-Vorlagenliste im ✨-Menü startet eingeklappt.
const layoutLayersExpanded = ref(false)
// Verbindungs-Sektion (Typ, Modus, neue Verbindungen) startet eingeklappt.
const layoutConnectionsExpanded = ref(false)
const layoutLayerSnapshots = ref({
  [LAYOUT_LAYER_DEFAULT]: null,
  [LAYOUT_LAYER_MANUAL]: null
})
const layoutCustomLayers = ref([])
const layoutLayerDirty = ref(false)
const layoutLayerDragUnlocked = ref(false)
let layoutLayerApplyUntil = 0
let layoutLayerSaveTimer = null
let layoutLayerCommitTimer = null

const LAYOUT_FIXED_LAYER_ENTRIES = [
  {value: LAYOUT_LAYER_DEFAULT, label: 'Default', icon: 'mdi-auto-fix'},
  {value: LAYOUT_LAYER_MANUAL, label: 'Manuell', icon: 'mdi-gesture'}
]

// Caption der eingeklappten Vorlagen-Sektion: zeigt die aktive Ebene.
const layoutActiveLayerLabel = computed(() => {
  const activeId = layoutActiveLayer.value
  const fixed = LAYOUT_FIXED_LAYER_ENTRIES.find(layer => layer.value === activeId)
  const label = fixed?.label ??
    layoutCustomLayers.value.find(layer => layer.id === activeId)?.label ??
    'Default'

  if (activeId === LAYOUT_LAYER_DEFAULT && layoutLayerDirty.value) {
    return `Aktiv: ${label} (geändert)`
  }

  return `Aktiv: ${label}`
})

// Abstand: zuletzt gewählter Wert liegt im Settings-Store (persistiert).
const layoutSpacingOptions = computed(() => [
  {label: 'Max', value: 'max'},
  {label: 'Dicht', value: 'dense'},
  {label: 'Schmal', value: 'narrow'},
  {label: 'Weit', value: 'wide'},
  {label: 'X-Weit', value: 'xwide'}
])

// Auto-Layout (Default aus): nur manuell oder nach Ausklappen/Verbinden.
const layoutAutoOptions = [
  {label: 'Aus', value: 'off'},
  {label: 'Auto', value: 'auto'}
]

const hauptpfadLayoutOptions = [
  {
    value: 'center',
    label: 'Mittig',
    caption: 'Q-Nodes mittig in der Reihe, Rest verteilt sich links/rechts.'
  },
  {
    value: 'first',
    label: 'Vorn',
    caption: 'Q-Nodes stehen vorn (links) in der Reihe.'
  },
  {
    value: 'off',
    label: 'Aus',
    caption: 'Q-Nodes werden nicht speziell angeordnet.'
  }
]

const hauptpfadLayoutCaption = computed(
  () => hauptpfadLayoutOptions.find(
    option => option.value === skillTreeSettingsStore.hauptpfadLayout
  )?.caption ?? ''
)
const showExportDialog = ref(false)
const shareDialogVisible = ref(false)
const sharePayload = ref(null)
const shareTitle = ref('')
const exportOptions = ref({
  personalNotes: false,
  mastery: true,
  state: true,
  focusTiers: false
})
const showTitleTreeDialog = ref(false)
const titleTreeViewMode = ref('visible')
const titleTreeViewModeOptions = [
  {label: 'Eingeblendet', value: 'visible'},
  {label: 'Alle', value: 'all'}
]

function titleTreeSkillCount(id) {
  const savedNodes = skillTreeStore.savedTrees?.trees?.[id]?.nodes

  if (Array.isArray(savedNodes)) {
    return savedNodes.length
  }

  return allSkillTrees.value[id]?.skills?.length ?? 0
}

function titleTreeLastUsed(id) {
  return Number(skillTreeSettingsStore.skillTreeLastUsed?.[id]) || 0
}

function toTitleTreeJsonNodes(nodes) {
  return (Array.isArray(nodes) ? nodes : []).map(node => ({
    title: node.title,
    children: toTitleTreeJsonNodes(node.children)
  }))
}

const titleTreeJson = computed(() => {
  const all = allSkillTrees.value
  const includeHidden = titleTreeViewMode.value === 'all'
  const entries = Object.entries(all)
    .filter(([id]) => includeHidden || !hiddenSkillTreeIds.value.includes(id))
    .map(([id, tree]) => ({id, title: tree.title}))
  const ordered = sortTreeVisualEntries(entries, {
    sortMode: skillTreeSettingsStore.skillTreeSort ?? 'manual',
    pins: skillTreeSettingsStore.skillTreePins ?? [],
    lastUsedOf: titleTreeLastUsed,
    skillCountOf: titleTreeSkillCount
  })
  const forest = buildTreeVisualForest(
    ordered,
    normalizeTreeVisualParents(
      skillTreeSettingsStore.skillTreeVisualParents,
      new Set(Object.keys(all))
    )
  )

  return JSON.stringify(toTitleTreeJsonNodes(forest), null, 2)
})

function openTitleTreeDialog() {
  titleTreeViewMode.value = 'visible'
  showTitleTreeDialog.value = true
}

const showDeleteSkillConfirm = ref(false)
const nodeToDelete = ref(null)

// SKILLTREE-VERWALTUNG
const showTreeMenu = ref(false)
const treeLibraryListKey = ref(0)

/**
 * Solange die Skilltree-Bibliothek offen ist, sollen Interaktionen im
 * Detail-Panel (Auswahl, Eingaben, Fokus) das Menü nicht schließen.
 * Klicks außerhalb laufen normal weiter und schließen es.
 */
function keepTreeMenuOpenOnPanelInteraction(event) {
  if (showTreeMenu.value) {
    event.stopPropagation()
  }
}
// Toolbar links oben ein-/ausklappen; nur der dünne Chevron bleibt stehen.
const isToolbarCollapsed = ref(false)

// Trainings-Playlist (Staging für den Workout Builder).
const showPlaylistMenu = ref(false)
const showPlaylistDialog = ref(false)

const workoutSkillPlaylist = computed({
  get: () => skillTreeSettingsStore.workoutSkillPlaylist ?? [],
  set: value => {
    skillTreeSettingsStore.workoutSkillPlaylist = Array.isArray(value)
      ? value
      : []
  }
})

const workoutSkillPlaylistCount = computed(
  () => workoutSkillPlaylist.value.length
)

// Bibliotheks-Menü: zwei Tabs (Trees/Skills). „3 x focus“ ist kein Tab,
// sondern ein eigener Icon-Button neben dem Bibliotheks-Pfeil.
const menuTabs = [
  {
    id: 'trees',
    icon: 'mdi-file-tree',
    label: 'Trees',
    tooltip: 'Skilltrees verwalten'
  },
  {
    id: 'skills',
    icon: 'mdi-lightning-bolt',
    label: 'Skills',
    tooltip: 'Skills aus allen Trees'
  }
]

const menuTab = ref('trees')

// DEMO: globale Skill-Liste im Bibliotheks-Menü. Die Liste rechnet nur,
// solange der Skills-Tab sichtbar ist.
const isGlobalSkillsOpen = computed(() => menuTab.value === 'skills')

function selectMenuTab(tabId) {
  menuTab.value = tabId
}

const globalSkillQuery = ref('')
const globalSkillSelectedKey = ref('')

const normalizedGlobalSkillQuery = computed(
  () => String(globalSkillQuery.value ?? '').trim().toLowerCase()
)
const treeToDelete = ref(null)
const showDeleteTreeConfirm = ref(false)

// MULTI-SKILLTREE (Schritt 2): Sub-Trees verwalten und einzeln öffnen.
const showSubtreePicker = ref(false)
const subtreeToAdd = ref(null)
const subtreeInsertMode = ref('reference')
const subtreeReturnTreeId = ref(null)

// External-Link-Node: Anlegen/Bearbeiten über einen kleinen Dialog.
const showExternalLinkDialog = ref(false)
const externalLinkNodeId = ref(null)
const externalLinkForm = ref({title: '', url: ''})
const externalLinkError = ref('')
const draggingSubtreeCardId = ref(null)
const showAddMenu = ref(false)

// „Dialog persistieren“ gilt nur für die aktuelle Menü-Sitzung: nach
// Aktionen schließt das Menü standardmäßig, mit Toggle bleibt es offen.
// Schließen (X, außen, Esc) setzt den Toggle wieder auf false; er wird
// bewusst nicht gespeichert.
const persistAddMenu = ref(false)

function runAddMenuAction(action) {
  action()

  if (!persistAddMenu.value) {
    showAddMenu.value = false
  }
}

const addMenuActiveIndex = ref(0)

function getAddMenuActions() {
  return [
    ...document.querySelectorAll(
      '.skill-add-menu .q-item[tabindex="0"]:not(.disabled)'
    )
  ]
}

function setAddMenuActive(index) {
  const actions = getAddMenuActions()

  if (!actions.length) {
    addMenuActiveIndex.value = 0
    return
  }

  const next = ((index % actions.length) + actions.length) % actions.length

  addMenuActiveIndex.value = next

  actions.forEach((element, actionIndex) => {
    const active = actionIndex === next

    element.classList.toggle('skill-add-menu__action--active', active)

    if (active) {
      element.scrollIntoView({block: 'nearest'})
    }
  })
}

function moveAddMenuActive(delta) {
  setAddMenuActive(addMenuActiveIndex.value + delta)
}

function runActiveAddMenuAction() {
  const actions = getAddMenuActions()
  const active = actions[addMenuActiveIndex.value]

  if (active) {
    active.click()
  }
}

function clearAddMenuActive() {
  document.querySelectorAll('.skill-add-menu__action--active').forEach(element => {
    element.classList.remove('skill-add-menu__action--active')
  })
}

watch(showAddMenu, open => {
  if (open) {
    addMenuActiveIndex.value = 0
    nextTick(() => setAddMenuActive(0))
    return
  }

  persistAddMenu.value = false
  clearAddMenuActive()
})

// Während des Auto-Layouts werden Karten/Subtree-Frames animiert. Die
// Ziel-Offsets liegen hier (treeId → frameOrigin), bis sie am Ende in den
// Store geschrieben werden.
const layoutSubtreeOrigins = ref({})

// Zwischenablage für Nodes (app-intern, `services/skilltree/skillClipboardService`).
// Bewusst NICHT in der Storage-Registry: flüchtiger UI-Zustand, kein
// Nutzerdokument (kein Backup, kein Sync).
const hasSkillClipboard = ref(false)
const skillClipboardCount = ref(0)
const skillClipboardTeleportCount = ref(0)

// Eintrag im „+“-Menü: Anzahl statt eines einzelnen Skill-Titels.
const pasteMenuLabel = computed(() => {
  if (skillClipboardCount.value > 1) {
    return `${skillClipboardCount.value} Nodes einfügen`
  }

  return 'Einfügen'
})

const pasteTeleportMenuLabel = computed(() => {
  if (skillClipboardTeleportCount.value > 1) {
    return `${skillClipboardTeleportCount.value} Teleports einfügen`
  }

  return 'Teleport einfügen'
})

// Ansicht vs. Bearbeiten: In der Ansicht ist der Graph nur lesbar
// (kein Verschieben, Anlegen, Verbinden oder Löschen). Details, Mastery
// und Videos bleiben nutzbar.
const isEditMode = ref(false)

// ── Multi-Skilltree (Schritt 2) ───────────────────────────────────────────

const treeUsageMap = computed(() => {
  const map = {}

  for (const id of Object.keys(allSkillTrees.value)) {
    map[id] = skillTreeStore.getTreeUsage(id)
  }

  return map
})

const activeTreeUsage = computed(
  () => treeUsageMap.value[activeSkillTreeId.value] ?? {
    treeId: activeSkillTreeId.value,
    parents: [],
    subtreeCount: 0,
    isMain: false,
    isSubtree: false
  }
)

const activeSubtreeEntries = computed(() => {
  const mainId = activeSkillTreeId.value
  const state = skillTreeStore.getSkillTree(mainId)
  const refs = [...(state?.composition?.subtrees ?? [])]
    .sort((a, b) => a.order - b.order)

  return refs.map(ref => {
    const meta = allSkillTrees.value[ref.treeId]
    const subState = skillTreeStore.getSkillTree(ref.treeId)
    const subNodes = subState?.nodes ?? (meta?.skills ?? []).map(skill => ({
      id: skill.id,
      type: normalizeNodeType(skill.type),
      position: {...skill.position},
      data: {...skill}
    }))
    const subEdges = subState?.edges ?? (meta?.connections ?? []).map(connection => ({
      id: connection.id,
      source: connection.source,
      target: connection.target,
      data: {type: connection.type}
    }))
    const skillNodes = subNodes.filter(node => node?.type !== 'header')
    const masteredCount = skillNodes.filter(
      node => isSkillMastered(node)
    ).length
    const progress = skillNodes.length > 0
      ? Math.round((masteredCount / skillNodes.length) * 100)
      : 0
    const mode = ref.mode === 'embedded' ? 'embedded' : 'reference'
    const viewKey = `${mainId}:${ref.treeId}`
    const expanded = mode === 'embedded' &&
      skillTreeSettingsStore.subtreeViewState?.[viewKey]?.expanded === true

    return {
      id: ref.treeId,
      title: meta?.title ?? ref.title ?? ref.treeId,
      exists: Boolean(meta),
      mode,
      expanded,
      viewKey,
      frameOrigin: ref.frameOrigin ?? {x: 0, y: 0},
      territory: subState?.territory ?? {
        x: -300,
        y: -200,
        width: 600,
        height: 400
      },
      nodes: subNodes,
      edges: subEdges,
      skillCount: skillNodes.length,
      masteredCount,
      progress
    }
  })
})

const subtreeOptions = computed(() => {
  const activeId = activeSkillTreeId.value
  const existingIds = new Set(
    activeSubtreeEntries.value.map(entry => entry.id)
  )

  return Object.entries(allSkillTrees.value)
    .filter(([id]) => id !== activeId && !existingIds.has(id))
    .map(([id, tree]) => ({
      label: tree.title,
      value: id
    }))
})

function subtreeOrigin(entry) {
  return layoutSubtreeOrigins.value[entry.id] ?? entry.frameOrigin
}

const subtreeCardNodes = computed(() =>
  activeSubtreeEntries.value
    // Fehlende eingebettete Referenzen werden als Karte gezeigt, damit
    // importierte/entkoppelte Sub-Trees mit Titel sichtbar bleiben.
    .filter(entry => entry.mode === 'reference' || !entry.exists)
    .map(entry => {
      const origin = subtreeOrigin(entry)
      const nodeId = `subtree-card-${entry.id}`

      return {
        id: nodeId,
        type: 'subtreeCard',
        position: {
          x: origin.x,
          y: origin.y
        },
        data: {
          treeId: entry.id,
          title: entry.title,
          missing: !entry.exists,
          skillCount: entry.skillCount,
          masteredCount: entry.masteredCount,
          progress: entry.progress,
          editable: isEditMode.value,
          // Einklapp-Chevrons: Karten sind eigenständige Knoten und
          // dürfen wie alle anderen Typen isoliert werden.
          canIsolate: true,
          canSelfFold: false,
          collapsed: false,
          descendantCount: 0,
          branchCollapsed: false,
          foldedDescendants: [],
          isolated: isolatedNodeId.value === nodeId,
          detailSelected: zoomFocusNodeId.value === nodeId
        },
        draggable: isEditMode.value,
        selectable: isEditMode.value,
        connectable: isEditMode.value,
        deletable: false
      }
    })
)

const subtreeReturnTitle = computed(
  () => allSkillTrees.value[subtreeReturnTreeId.value]?.title ?? ''
)

// Auswahlmodus (nur im Edit-Modus): Links-Drag zieht eine Auswahlbox.
// Pannen läuft dann über Leertaste + Ziehen. Ohne den Modus bleibt
// Links-Drag Pan; Strg+Drag zieht eine Auswahlbox (Shift nicht mehr).
const isSelectionMode = computed({
  get: () => skillTreeSettingsStore.skillSelectionMode === true,
  set: value => {
    skillTreeSettingsStore.skillSelectionMode = Boolean(value)
  }
})

// Subtree-Drag: beim Ziehen eines Skills wandern alle folgenden,
// stärker verbundenen Skills mit (related nur, wenn es nichts Stärkeres gibt).
const isSubtreeDragMode = ref(false)
let subtreePointerRootId = null

// Fokus-Stufen (Phase 2) dimmen nur, wenn der Tree sie überhaupt nutzt.
const hasFocusTiers = computed(() =>
  (nodes.value ?? []).some(
    node => normalizeFocusTier(node?.data?.focusTier) > 0
  )
)

// Strg/Cmd im Ansichtsmodus: Nodes werden nur währenddessen selektierbar,
// damit Mehrfachauswahl ohne Bearbeitungsmodus funktioniert.
const multiSelectModifierActive = ref(false)

function syncMultiSelectModifier(event) {
  multiSelectModifierActive.value = Boolean(event?.ctrlKey || event?.metaKey)
}

function handleMultiSelectKeyDown(event) {
  if (event.key === 'Control' || event.key === 'Meta') {
    multiSelectModifierActive.value = true
  }
}

function handleMultiSelectKeyUp(event) {
  if (event.key === 'Control' || event.key === 'Meta') {
    multiSelectModifierActive.value = false
  }
}

function resetMultiSelectModifier() {
  multiSelectModifierActive.value = false
}

// Strg+Drag = Auswahlbox, im aktiven Auswahlmodus immer.
const selectionKeyCode = computed(() => {
  if (isSelectionMode.value && !isSpacePanning.value) {
    return true
  }

  if (!isEditMode.value && !multiSelectModifierActive.value) {
    return null
  }

  return 'Control'
})

// Vollbild im mobilen Toolbar-Menü (gleiche Funktion wie im Header-Menü).
// Config-Merker statt AppFullscreen: F11 kennt die API nicht.
const isFullscreen = computed(() => storeConfig.fullscreen)

function toggleFullscreen() {
  toggleWebsiteFullscreen()
}

// Leertaste schaltet im Auswahlmodus temporär auf Pannen um. Nötig, weil
// Vue Flow bei aktivierter Auswahl (`panOnDrag=false`) kein Links-Pan mehr
// erlaubt; während Space wird deshalb auf `panOnDrag=true` umgeschaltet.
const isSpacePanning = ref(false)

// Die Nodes lesen den Modus per inject, damit der Toolbar-Umschalter
// sofort alle Node-Menüs ein-/ausblendet.
provide('skillTreeEditMode', isEditMode)

// DETAIL PANEL
const selectedNode = ref(null)
const detailEditMode = ref(false)

// Session-lokaler Anzeige-Index für Titel-Varianten (nicht persistiert):
// 0 = Main-Title (`data.title`), Reload/Tree-Wechsel beginnt immer bei 0.
const titleDisplayIndex = ref({})

// Zuletzt geklickter Node für „Zoom x2 on hover/select“. Auch Typen ohne
// Detail-Panel (Text/Inhalt/Link) sollen bei Einzelklick zoomen.
const zoomFocusNodeId = ref(null)

// Node, dessen Bildhintergrund gerade verschoben/gezoomt wird (Edit-Modus).
const imageEditNodeId = ref(null)

// Beim Wechsel in den View-Modus endet auch das Menü-basierte Bild-Verschieben.
// Der Node speichert vorher automatisch (Modus „menu-auto“/„auto“).
watch(isEditMode, active => {
  if (!active) {
    imageEditNodeId.value = null
  } else {
    // Im Edit-Modus zeigen Inline-Inputs (Text/Klasse) wieder den Main-Title.
    titleDisplayIndex.value = {}
  }
})
const showContentSettings = ref(false)
const showContentNodeDialog = ref(false)
const contentNodeId = ref('')
const contentNodeData = ref(null)
const contentNodeFileLink = computed(() =>
  resolveFileLink(fileLinksStore.getLink(contentNodeData.value?.fileLinkId))
)
const showContentVideo = ref(false)
const contentVideo = ref(null)
const activeSkillVideoId = ref(null)

// Kategorie-Auswahl vor dem Tracken eines Skill-Videos.
const trackVideoPanelBlockId = ref(null)
const trackVideoCategory = ref(DEFAULT_TRAINING_CATEGORY)
const trackVideoTrainingType = ref('follow')

// Nutzung im Skill-Panel: Workout gibt Mastery, Wissen gibt XP.
const trackVideoUsageOptions = [
  {label: 'Workout', value: 'follow'},
  {label: 'Wissen', value: 'knowledge'}
]

// Profil-Schalter (Tracking-Punkte): Videos öffnen das volle
// Fortschritts-Menü mit vorbelegter Dauer. Aus = einfacher Video-Track.
const trackCharacterPoints = computed(
  () => skillTreeSettingsStore.trackCharacterPoints !== false
)

// BILD IM DETAIL-PANEL
const detailImageError = ref(false)
const isUploadingSkillImage = ref(false)

// SKILL TREE DATA
const nodes = ref([])
const edges = ref([])

// Kanten-Overrides (gelöscht / Typ geändert), damit Seed-Migrationen
// Nutzeränderungen nicht zurücksetzen.
const edgeOverrides = ref({})

// Eingeklappte Nodes (nur UI-Zustand, pro Tree im Store gespeichert).
// Ein eingeklappter Node blendet seinen gesamten Zweig unter sich aus.
const collapsedNodeIds = ref([])

// Eingefrorener Stand je eingeklapptem Node: die Nachfahren, die beim
// Einklappen schon verbunden waren. Später neu verbundene Nodes stehen
// nicht darin und bleiben sichtbar (kein Nachrutschen in den Zweig).
const collapsedSnapshots = ref({})

// „Willentlich zugeklappt“: Nodes, die der Nutzer mit dem zweiten
// Chevron selbst in ihren Parent eingeklappt hat. Getrennt von
// `collapsedNodeIds` (dort klappt der Node seine Kinder zu). Pro Tree
// gespeichert, damit die Absicht Reloads überlebt.
const selfCollapsedNodeIds = ref([])

// Branch-Isolation: Alles außer diesem Node + Nachfahren wird ausgeblendet.
// Bewusst session-lokal; das Einklappen bleibt wie bisher pro Tree gespeichert.
const isolatedNodeId = ref(null)

// Beim Isolieren eingefrorener Hidden-Stand. Neu verbundene Nodes (auch
// oberhalb) sind nicht darin und bleiben sichtbar.
const isolatedSnapshot = ref(new Set())

// Tree, zu dem `nodes`/`edges` aktuell gehören. Speichern richtet sich
// bewusst nach DIESEM Wert, nicht nach der Auswahl im Dropdown – so kann
// ein Wechsel niemals den einen Tree unter dem anderen Key ablegen.
const loadedTreeId = ref(null)

// Editierbarer Mastery-Cap (nur Edit-Modus, gilt für den ganzen Tree).
// `null` = gespeicherter Tree bzw. Seed-Definition verwenden.
const masteryCapOverride = ref(null)

// Mastery-Skala des aktiven Trees: Seeds dürfen eine eigene, kleinere
// Skala definieren (Dance: 0–1000 in fünf 200er-Stufen). Die Nodes lesen
// den Cap per `provide`; Default bleibt `MASTERY_MAX`.
const activeMasteryMax = computed(
  () => normalizeMasteryMax(
    masteryCapOverride.value
      ?? skillTreeStore.getMasteryMax(
        loadedTreeId.value ?? activeSkillTreeId.value
      )
  )
)
const activeMasteryThresholds = computed(
  () => masteryThresholdsFor(activeMasteryMax.value)
)
provide('skillTreeMasteryMax', activeMasteryMax)

// Cap-Eingabe im Detail-Panel: Der Entwurf verhindert, dass schon beim
// Tippen normalisiert wird; übernommen wird bei Enter/Blur.
const masteryCapDraft = ref(String(activeMasteryMax.value))

watch(activeMasteryMax, value => {
  masteryCapDraft.value = String(value)
})

function commitMasteryCap() {
  const parsed = Number(String(masteryCapDraft.value).replace(',', '.'))

  if (!Number.isFinite(parsed)) {
    masteryCapDraft.value = String(activeMasteryMax.value)
    return
  }

  const next = normalizeMasteryMax(parsed)

  masteryCapDraft.value = String(next)

  if (next === activeMasteryMax.value) {
    return
  }

  setCanvasHistoryLabel('Mastery-Cap ändern')
  masteryCapOverride.value = next

  // Werte über dem neuen Cap kappen, damit nichts über 100 % steht.
  nodes.value = nodes.value.map(node => {
    const mastery = Number(node?.data?.mastery) || 0

    if (!node?.data || mastery <= next) {
      return node
    }

    return {...node, data: {...node.data, mastery: next}}
  })

  // „Gemeistert“ an den neuen Cap anpassen und sofort speichern.
  updateSkillAvailability()
  saveSkillTree()
  commitCanvasHistory('Mastery-Cap ändern')
}

// XP-Cap analog zur Mastery (Default 3.000, pro Tree änderbar).
const xpCapOverride = ref(null)

const activeXpMax = computed(
  () => normalizeXpMax(
    xpCapOverride.value
      ?? skillTreeStore.getXpMax(
        loadedTreeId.value ?? activeSkillTreeId.value
      )
  )
)

const activeXpThresholds = computed(
  () => xpThresholdsFor(activeXpMax.value)
)

provide('skillTreeXpMax', activeXpMax)

const xpCapDraft = ref(String(activeXpMax.value))

watch(activeXpMax, value => {
  xpCapDraft.value = String(value)
})

function commitXpCap() {
  const parsed = Number(String(xpCapDraft.value).replace(',', '.'))

  if (!Number.isFinite(parsed)) {
    xpCapDraft.value = String(activeXpMax.value)
    return
  }

  const next = normalizeXpMax(parsed)

  xpCapDraft.value = String(next)

  if (next === activeXpMax.value) {
    return
  }

  setCanvasHistoryLabel('XP-Cap ändern')
  xpCapOverride.value = next

  // Werte über dem neuen Cap kappen.
  nodes.value = nodes.value.map(node => {
    const xp = Number(node?.data?.xp) || 0

    if (!node?.data || xp <= next) {
      return node
    }

    return {...node, data: {...node.data, xp: next}}
  })

  saveSkillTree()
  commitCanvasHistory('XP-Cap ändern')
}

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

// Getrennte Tageswerte: Reps (Mastery) und Minuten (XP) liegen im selben
// Sammel-Eintrag, damit die Statistik eine Zeile bleibt.
const todaySkillReps = computed(
  () => Math.max(0, Math.floor(Number(todaySkillEntry.value?.count) || 0))
)

const todaySkillMinutes = computed(
  () => Math.max(0, Math.floor(Number(todaySkillEntry.value?.minutes) || 0))
)

const todaySkillWorkoutMinutes = computed(
  () => Math.max(
    0,
    Math.floor(Number(todaySkillEntry.value?.workoutMinutes) || 0)
  )
)

const titleVisibilityOptions = [
  {label: 'Titel anzeigen', value: true},
  {label: 'Titel ausblenden', value: false}
]

const highlightModeOptions = [
  {label: 'Aus', value: 'off'},
  {label: 'Fokus-Level', value: 'focus'},
  {label: 'Fokus × Nutzung', value: 'focusUsage'},
  {label: 'Nutzung (gewichtet)', value: 'usage'},
  {label: 'Zuletzt genutzt', value: 'recency'},
  {label: 'Vernachlässigt', value: 'neglect'},
  {label: 'Meisterschaft', value: 'mastery'},
  {label: 'Status', value: 'state'}
]

// Filter-Button markieren, sobald ein Hervorhebungs-System läuft.
const isHighlightActive = computed(
  () => skillTreeSettingsStore.skillHighlightMode !== 'off'
)

const highlightStyleOptions = [
  {label: 'Leuchten', value: 'glow'},
  {label: 'Abblenden', value: 'fade'},
  {label: 'Rahmen', value: 'ring'}
]

const highlightRangeOptions = [
  {label: '7 Tage', value: 7},
  {label: '30 Tage', value: 30},
  {label: '90 Tage', value: 90}
]

// Fokus-Stufen: manuelle Trainingsabsicht.
// Gespeichert bleiben die Werte 1–3 (3 = stärkster Fokus); die Anzeige
// läuft absteigend über die gemeinsame Registry.
import {
  FOCUS_TIER_OPTIONS as focusTierOptions,
  focusTierBadge,
  normalizeFocusTier
} from '@/data/skilltree/focusTiers'

function focusTierOf(node) {
  return normalizeFocusTier(node?.data?.focusTier)
}

function focusTierLabel(node) {
  return focusTierOptions.find(
    option => option.value === focusTierOf(node)
  )?.label ?? 'Kein Fokus'
}

function setFocusTier(node, tier) {
  if (!node?.id || node.type !== 'skill') {
    return
  }

  const value = normalizeFocusTier(tier)

  updateSkill('focusTier', value)
  updateSkill('focusUpdatedAt', value ? Date.now() : null)
}

const highlightHint = computed(() => {
  switch (skillTreeSettingsStore.skillHighlightMode) {
    case 'focus':
      return 'Hauptpfad (Q) leuchtet am stärksten, danach F1, F2 und F3; ohne Fokus bleibt der Node gedimmt.'
    case 'focusUsage':
      return 'Fokus-Level setzt die Grundhelligkeit, die tatsächliche Nutzung moduliert sie.'
    case 'usage':
      return 'Heller = häufiger genutzt. Ältere Einheiten zählen weniger (Abklingen).'
    case 'recency':
      return 'Heller = zuletzt genutzt; ältere Nutzung blendet über den Zeitraum ab.'
    case 'neglect':
      return 'Heller = länger nicht genutzt – gut zum Auffinden von Lücken.'
    case 'mastery':
      return `Heller = höhere Meisterschaft (0–${activeMasteryMax.value}).`
    case 'state':
      return 'Intensität nach Status: gemeistert > aktiv > verfügbar > gesperrt.'
    default:
      return 'Keine Hervorhebung aktiv.'
  }
})

const highlightUsesRange = computed(() =>
  ['usage', 'recency', 'neglect', 'focusUsage'].includes(
    skillTreeSettingsStore.skillHighlightMode
  )
)

/**
 * Nutzungs-Rohdaten für alle Trees (Key `treeId:nodeId`). Wird sowohl
 * für den aktiven Tree als auch für eingebettete Sub-Tree-Nodes genutzt.
 * Score = Reps mit exponentiellem Abklingen; Halbwertszeit ≈ Zeitraum/4.
 */
const skillHighlightUsage = computed(() => {
  const mode = skillTreeSettingsStore.skillHighlightMode
  const range = Number(skillTreeSettingsStore.skillHighlightRange) || 30
  const map = new Map()
  const treeMax = new Map()

  if (!['usage', 'recency', 'neglect', 'focusUsage'].includes(mode)) {
    return {map, treeMax}
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  for (const [dateKey, entries] of Object.entries(
    workoutStatisticsStore.statistics ?? {}
  )) {
    const date = new Date(`${dateKey}T00:00:00`)

    if (Number.isNaN(date.getTime())) {
      continue
    }

    const daysAgo = Math.floor((today - date) / 86400000)

    if (daysAgo < 0 || daysAgo > range) {
      continue
    }

    const decay = Math.pow(0.5, daysAgo / Math.max(1, range / 4))

    for (const entry of entries ?? []) {
      if (
        entry?.type !== 'skill' ||
        !entry.skillRef?.treeId ||
        !entry.skillRef?.nodeId
      ) {
        continue
      }

      const key = `${entry.skillRef.treeId}:${entry.skillRef.nodeId}`
      const record = map.get(key) ?? {score: 0, lastDays: null}

      record.score += (Number(entry.count) || 0) * decay

      if (record.lastDays == null || daysAgo < record.lastDays) {
        record.lastDays = daysAgo
      }

      map.set(key, record)
    }
  }

  for (const [key, record] of map) {
    const treeId = key.slice(0, key.indexOf(':'))

    treeMax.set(treeId, Math.max(treeMax.get(treeId) ?? 0, record.score))
  }

  return {map, treeMax}
})

/** Heat 0..1 eines Nodes; `null` = keine Hervorhebung für diesen Node. */
function highlightValueFor(treeId, nodeId, data) {
  const mode = skillTreeSettingsStore.skillHighlightMode

  if (mode === 'off' || !treeId || !nodeId) {
    return null
  }

  const {map, treeMax} = skillHighlightUsage.value
  const record = map.get(`${treeId}:${nodeId}`)
  const maxScore = treeMax.get(treeId) ?? 0
  const range = Number(skillTreeSettingsStore.skillHighlightRange) || 30
  const tier = normalizeFocusTier(data?.focusTier)
  let value = 0

  if (mode === 'focus') {
    value = tier / 4
  } else if (mode === 'focusUsage') {
    const usageHeat = maxScore > 0 && record
      ? Math.sqrt(record.score / maxScore)
      : 0
    value = (tier / 4) * (0.35 + usageHeat * 0.65)
  } else if (mode === 'usage') {
    value = maxScore > 0 && record
      ? Math.sqrt(record.score / maxScore)
      : 0
  } else if (mode === 'recency') {
    value = record?.lastDays != null
      ? 1 - Math.min(record.lastDays / range, 1)
      : 0
  } else if (mode === 'neglect') {
    value = record?.lastDays != null
      ? Math.min(record.lastDays / range, 1)
      : 1
  } else if (mode === 'mastery') {
    value = percentFromMastery(
    Number(data?.mastery) || 0,
    activeMasteryMax.value
  ) / 100
  } else if (mode === 'state') {
    value = {
      mastered: 1,
      active: 0.75,
      available: 0.4,
      locked: 0.12
    }[data?.state] ?? 0
  }

  return Math.max(0, Math.min(1, value))
}

const skillHighlightHeat = computed(() => {
  const heat = new Map()
  const mode = skillTreeSettingsStore.skillHighlightMode

  if (mode === 'off') {
    return heat
  }

  for (const node of nodes.value) {
    if (
      node.type === 'header' ||
      node.type === 'externalLink' ||
      node.type === 'class'
    ) {
      continue
    }

    const value = highlightValueFor(
      loadedTreeId.value,
      node.id,
      node.data
    )

    if (value != null) {
      heat.set(node.id, value)
    }
  }

  return heat
})

function heatStyleVars(heat) {
  const t = Math.max(0, Math.min(1, heat))
  const low = [56, 189, 248]
  const high = [251, 146, 60]
  const rgb = low.map((channel, index) =>
    Math.round(channel + (high[index] - channel) * t)
  )
  const alpha = 0.12 + t * 0.5

  return {
    '--skill-heat': t.toFixed(3),
    '--skill-heat-color': `rgba(${rgb.join(', ')}, ${alpha.toFixed(2)})`,
    '--skill-heat-color-strong': `rgba(${rgb.join(', ')}, ${(0.4 + t * 0.55).toFixed(2)})`,
    '--skill-heat-glow': `${Math.round(4 + t * 24)}px`
  }
}

// Strategien für den Layout-Dialog: eine gemeinsame Registry.
const layoutStrategyOptions = computed(() => {
  const universe = treeMode.value === 'universe'

  return LAYOUT_STRATEGIES.filter(
    strategy => Boolean(strategy.universeOnly) === universe
  )
})

const pendingLayoutNeedsFocus = computed(
  () => layoutStrategyNeedsFocus(pendingLayoutStrategy.value)
)

// Fokus-Strategie braucht einen ausgewählten Skill als Anker.
const layoutFocusTargetLabel = computed(() => {
  const node = selectedNode.value

  if (!node || node.type !== 'skill') {
    return ''
  }

  return node.data?.title || ''
})



// Wiederverwendbares Log-Menü (Skill-Detail + Skill-Inhalte).
const skillProgressDialog = ref(null)

const trackSkillRef = computed(() => {
  if (
    !selectedNode.value ||
    selectedNode.value.type === 'header' ||
    selectedNodeIsEmbedded.value
  ) {
    return null
  }

  return {
    treeId: loadedTreeId.value,
    nodeId: selectedNode.value.id
  }
})

/**
 * Ergebnis aus dem Log-Menü: lokale Node-Kopie + Belohnungs-Feedback.
 */
function handleTrackProgressLogged({result, skillRef} = {}) {
  if (!result) {
    return
  }

  // Belohnungen/Stufen meldet der Dialog selbst; hier nur die lokale
  // Node-Kopie und das offene Panel nachziehen.
  applyTrackedSkillValues(skillRef, result.skill)
}

// VUE FLOW
const vueFlow = ref(null)
const {getViewport, setViewport, setCenter, zoomTo, fitView, onNodesInitialized, updateNodeInternals, getSelectedNodes, addSelectedNodes, removeSelectedNodes, multiSelectionActive, userSelectionActive, userSelectionRect} = useVueFlow()

// Overlay-Buttons (3-Punkte, Node-Zoom, Auf-/Zuklappen, Kanten-Bubble)
// wachsen gemeinsam mit dem Canvas-Zoom: Bei 100 % sind sie 20 px (das
// sind ~12,5 % der Nodebreite) und werden beim Reinzoomen proportional
// größer. Beide Grenzen hängen am Viewport – die Buttons sind also immer
// ein bestimmter Anteil der Bildschirmbreite und verschwinden nie:
// - Untergrenze 1,15 % der Viewportbreite (1440 px ≈ 16,6 px),
// - Obergrenze 5 % der Viewportbreite (1440 px ≈ 72 px).
// Dazwischen gilt die node-relative Größe (20 px × Zoom). Beim
// Rauszoomen hört der Button dadurch früh auf zu schrumpfen und wächst
// relativ zum Node wieder (1440 px: ab ~0,83×).
// Die Skalierung passiert im Canvas – dort multipliziert der Zoom den
// Faktor, deshalb rechnet der Faktor gegen (`size / (base * zoom)`).
const MENU_BUTTON_BASE_SIZE = 20
const MENU_BUTTON_ICON_SIZE = 12
const OVERLAY_MIN_VIEWPORT_PERCENT = 1.15
const OVERLAY_MAX_VIEWPORT_PERCENT = 5

const viewportZoom = ref(1)

// Viewportbreite für die relative Größe. Wird beim Resize aktualisiert.
const viewportWidth = ref(
  typeof window === 'undefined' ? 1440 : window.innerWidth
)

function updateViewportWidth() {
  viewportWidth.value = window.innerWidth
}

function overlayMinSize() {
  return viewportWidth.value * (OVERLAY_MIN_VIEWPORT_PERCENT / 100)
}

function overlayMaxSize() {
  return viewportWidth.value * (OVERLAY_MAX_VIEWPORT_PERCENT / 100)
}

/**
 * Zielgröße in Bildschirm-Pixeln.
 *
 * @param {number} zoom Canvas-Zoom
 * @returns {number} px
 */
function overlaySizeForZoom(zoom) {
  if (!Number.isFinite(zoom) || zoom <= 0) {
    return MENU_BUTTON_BASE_SIZE
  }

  const min = overlayMinSize()
  const max = Math.max(min, overlayMaxSize())

  return Math.max(min, Math.min(max, MENU_BUTTON_BASE_SIZE * zoom))
}

/**
 * Gegenrechnung für Elemente, die im Canvas liegen und mitgezoomt werden.
 *
 * @param {number} zoom Canvas-Zoom
 * @returns {number} Faktor für `calc(20px * var(--skilltree-menu-scale))`
 */
function menuScaleForZoom(zoom) {
  if (!Number.isFinite(zoom) || zoom <= 0) {
    return 1
  }

  return overlaySizeForZoom(zoom) / (MENU_BUTTON_BASE_SIZE * zoom)
}

const menuScale = computed(() => menuScaleForZoom(viewportZoom.value))

const menuScaleStyle = computed(() => ({
  '--skilltree-menu-scale': menuScale.value.toFixed(3),
  // Bildschirmgröße für Elemente außerhalb des Canvas (Kanten-Bubble).
  '--skilltree-overlay-size': `${overlaySizeForZoom(viewportZoom.value)}px`,
  // Zoom-Mitwachsen der Nodes (1 = Basisgröße).
  '--node-growth-scale': String(nodeGrowthScale.value)
}))

function handleViewportChange(viewport) {
  if (Number.isFinite(viewport?.zoom) && viewport.zoom > 0) {
    viewportZoom.value = viewport.zoom
  }
}

const isVueFlowPanning = ref(false)

// Zoom (Wheel/Trackpad-Pinch) läuft nicht immer über zuverlässige
// move-start/move-end-Events. Deshalb ein kurzer Debounce: solange
// Wheel-Events eintreffen, gilt die Ansicht als "in Bewegung".
const isVueFlowZooming = ref(false)
let zoomInteractionTimer = null

// Ein während einer Drag-/Zoom-Geste eingetroffener Sync-Stand wird
// nach dem Loslassen übernommen (siehe adoptExternalTreeState).
let pendingExternalTreeReload = false

const isVueFlowNodeDragging = ref(false)

const isVueFlowInteracting = computed(
  () => isVueFlowPanning.value ||
    isVueFlowZooming.value ||
    isVueFlowNodeDragging.value
)

// VIRTUELLES SCROLLEN (Header-Auto-Hide)
//
// Die Skilltree-Seite ist nicht scrollbar, deshalb gibt es kein
// window-scroll. Stattdessen melden wir die Pan-Richtung der Canvas als
// "virtuelles Scrollen" an den Header-Store:
//   Inhalt wandert nach oben  → wie "runter scrollen"  → Header aus
//   Inhalt wandert nach unten → wie "hoch scrollen"    → Header ein
//
// Erst nach einer Mindeststrecke wird reagiert, damit Zoom-Zittern und
// Mini-Bewegungen nicht flackern.
const VIRTUAL_SCROLL_THRESHOLD = 24

let virtualScrollTracking = false
let virtualScrollLastY = null
let virtualScrollLastZoom = null
let virtualScrollAccumulator = 0
let virtualScrollDirection = 0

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

// Einheitliche Node-Größe für ALLE Trees: Breite/Höhe sind fest und
// unabhängig vom Titel. Lange Titel werden umgebrochen (max. 2 Zeilen),
// statt den Node zu verbreitern. Das gilt auch für eingebettete Sub-Trees.
const DEFAULT_NODE_SIZE = {
  width: 200,
  height: 150
}

// Maximale Mastery eines Skills (= 100 %). Ab hier wird ein aktiver Skill
// automatisch gemeistert. Wert kommt zentral aus `skillProgress`.

// Edit-Modus: Der Mastery-Slider rastet in 50er-Schritten ein (0,5 %), damit
// keine krummen Zwischenwerte entstehen. Bei kleineren Tree-Caps skaliert
// der Schritt mit (1000er-Cap → 5). Die ±1-Steuerung bleibt unberührt.
const MASTERY_SLIDER_STEP = 50

/**
 * Skaliert einen Schritt der 10.000er-Skala auf den aktiven Tree-Cap.
 *
 * @param {number} base
 * @returns {number}
 */
function scaleMasteryStep(base) {
  return Math.max(
    1,
    Math.round((base * activeMasteryMax.value) / MASTERY_MAX)
  )
}

const masterySliderStep = computed(
  () => scaleMasteryStep(MASTERY_SLIDER_STEP)
)

// Anzeige-Modus der Mastery: klassischer 0-10000-Balken oder XP-Stufen.
const masteryModeOptions = computed(() => [
  {label: t('SkillTree.mastery.styleOff'), value: 'off'},
  {label: t('SkillTree.mastery.styleBinary'), value: 'binary'},
  {label: t('SkillTree.mastery.stylePercent'), value: 'percent'},
  {label: t('SkillTree.mastery.styleBar'), value: 'bar'},
  {label: t('SkillTree.mastery.styleLevels'), value: 'levels'}
])

const masteryDisplayOptions = computed(() => masteryModeOptions.value)

const levelNamingOptions = computed(() => [
  {label: t('SkillTree.mastery.namingDreyfus'), value: 'dreyfus'},
  {label: t('SkillTree.mastery.namingGaming'), value: 'gaming'}
])

function resolveMasteryDisplay(data) {
  return resolveMasteryDisplayMode(
    data,
    skillTreeSettingsStore.skillProgressDefaultDisplay
  )
}

const selectedMasteryDisplay = computed(
  () => resolveMasteryDisplay(selectedNode.value?.data)
)

const selectedMasteryDisplayOption = computed(
  () => selectedMasteryDisplay.value
)

const selectedMasteryPercent = computed(
  () => percentFromMastery(
    selectedNode.value?.data?.mastery ?? 0,
    activeMasteryMax.value
  )
)

const selectedMasteryLevel = computed(
  () => masteryLevelFromValue(
    selectedNode.value?.data?.mastery ?? 0,
    activeMasteryThresholds.value
  )
)

const selectedMasteryLevelLabel = computed(() =>
  getLevelLabels(skillTreeSettingsStore.levelNamingStyle)[
    selectedMasteryLevel.value - 1
  ] ?? ''
)

const nextMasteryLevel = computed(
  () => (selectedMasteryLevel.value < 5 ? selectedMasteryLevel.value + 1 : null)
)

const selectedMasteryLevelCaption = computed(() => {
  if (selectedMasteryLevel.value >= 5) {
    return 'Maximal-Level erreicht'
  }

  const mastery = Number(selectedNode.value?.data?.mastery) || 0
  const nextLevel = nextMasteryLevel.value

  return `${mastery} / ${masteryLevelMinValue(
    nextLevel,
    activeMasteryThresholds.value
  )} bis ${
    getLevelLabels(skillTreeSettingsStore.levelNamingStyle)[nextLevel - 1]
  }`
})

const selectedMasteryLevelProgress = computed(() =>
  levelProgressPercent(
    selectedNode.value?.data?.mastery,
    selectedMasteryLevel.value,
    level => masteryLevelMinValue(level, activeMasteryThresholds.value),
    activeMasteryMax.value
  )
)

const isPercentMastery = computed(
  () => selectedMasteryDisplay.value === 'percent'
)

const masteryDecreaseSteps = computed(() =>
  isPercentMastery.value
    ? [10, 5]
    : [...new Set([500, 100, 50].map(scaleMasteryStep))]
)

const masteryIncreaseSteps = computed(() =>
  isPercentMastery.value
    ? [5, 10]
    : [...new Set([50, 100, 500].map(scaleMasteryStep))]
)

function onXpStepDecrease(step) {
  if (step === 1) {
    changeXp(-1)
    return
  }

  changeXpDisplay(-step)
}

function onXpStepIncrease(step) {
  if (step === 1) {
    changeXp(1)
    return
  }

  changeXpDisplay(step)
}

function changeMasteryDisplay(step) {
  changeMastery(
    isPercentMastery.value
      ? masteryFromPercent(step, activeMasteryMax.value)
      : step
  )
}

function setMasteryDisplay(value) {
  if (!selectedNode.value || selectedNodeIsEmbedded.value) {
    return
  }

  if (
    value !== 'default' &&
    value !== 'off' &&
    !PROGRESS_MODES.includes(value)
  ) {
    return
  }

  updateSkill('progressDisplay', {
    ...(selectedNode.value.data.progressDisplay ?? {}),
    mastery: value === 'default'
      ? null
      : (value === 'off' ? 'hidden' : value)
  })
}

// ─────────────────────────────────────────
// XP-ACHSE (Wissen)
// ─────────────────────────────────────────

const XP_SLIDER_STEP = 5

const xpModeOptions = computed(() => [
  {label: t('SkillTree.xp.styleOff'), value: 'off'},
  {label: t('SkillTree.xp.styleBinary'), value: 'binary'},
  {label: t('SkillTree.xp.stylePercent'), value: 'percent'},
  {label: t('SkillTree.xp.styleBar'), value: 'bar'},
  {label: t('SkillTree.xp.styleLevels'), value: 'levels'}
])

const xpOverrideOptions = computed(() => [
  {label: t('SkillTree.xp.styleOff'), value: 'off'},
  {label: t('SkillTree.xp.styleBinary'), value: 'binary'},
  {label: t('SkillTree.xp.stylePercent'), value: 'percent'},
  {label: t('SkillTree.xp.styleBar'), value: 'bar'},
  {label: t('SkillTree.xp.styleLevels'), value: 'levels'}
])

function resolveXpDisplay(data) {
  const override = data?.progressDisplay?.xp

  if (override === 'hidden') {
    return 'off'
  }

  if (PROGRESS_MODES.includes(override)) {
    return override
  }

  return XP_DISPLAY_MODES.includes(
    skillTreeSettingsStore.skillXpDefaultDisplay
  )
    ? skillTreeSettingsStore.skillXpDefaultDisplay
    : 'off'
}

const selectedXpDisplay = computed(
  () => resolveXpDisplay(selectedNode.value?.data)
)

const selectedXpDisplayOption = computed(
  () => selectedXpDisplay.value
)

const selectedXpValue = computed(
  () => Math.max(
    0,
    Math.min(
      activeXpMax.value,
      Number(selectedNode.value?.data?.xp) || 0
    )
  )
)

const selectedXpPercent = computed(
  () => xpPercentFromValue(selectedXpValue.value, activeXpMax.value)
)

const selectedXpLevel = computed(
  () => xpLevelFromValue(selectedXpValue.value, activeXpThresholds.value)
)

const selectedXpLevelLabel = computed(() =>
  getLevelLabels(skillTreeSettingsStore.levelNamingStyle)[
    selectedXpLevel.value - 1
  ] ?? ''
)

const nextXpLevel = computed(
  () => (selectedXpLevel.value < 5 ? selectedXpLevel.value + 1 : null)
)

const selectedXpLevelCaption = computed(() => {
  if (selectedXpLevel.value >= 5) {
    return 'Maximal-Level erreicht'
  }

  const nextLevel = nextXpLevel.value

  return `${selectedXpValue.value} / ${
    xpLevelMinValue(nextLevel, activeXpThresholds.value)
  } XP bis ${getLevelLabels(skillTreeSettingsStore.levelNamingStyle)[nextLevel - 1]}`
})

const selectedXpLevelProgress = computed(() =>
  levelProgressPercent(
    selectedXpValue.value,
    selectedXpLevel.value,
    level => xpLevelMinValue(level, activeXpThresholds.value),
    activeXpMax.value
  )
)

const isPercentXp = computed(
  () => selectedXpDisplay.value === 'percent'
)

const xpDecreaseSteps = computed(
  () => (isPercentXp.value ? [10, 5] : [50, 10, 5])
)

const xpIncreaseSteps = computed(
  () => (isPercentXp.value ? [5, 10] : [5, 10, 50])
)

function changeXpDisplay(step) {
  changeXp(
    isPercentXp.value
      ? Math.round((step / 100) * activeXpMax.value)
      : step
  )
}

function setXpDisplay(value) {
  if (!selectedNode.value || selectedNodeIsEmbedded.value) {
    return
  }

  if (
    value !== 'default' &&
    value !== 'hidden' &&
    value !== 'off' &&
    !PROGRESS_MODES.includes(value)
  ) {
    return
  }

  updateSkill('progressDisplay', {
    ...(selectedNode.value.data.progressDisplay ?? {}),
    xp: value === 'default'
      ? null
      : (value === 'off' ? 'hidden' : value)
  })
}

// ─────────────────────────────────────────
// CHARAKTERPUNKTE (Zuordnung)
// ─────────────────────────────────────────

const characterPointStatOptions = computed(() =>
  CHARACTER_POINT_STATS.map(stat => ({
    label: stat.label,
    value: stat.id
  }))
)

const selectedTreePointStat = computed(() => {
  const treeId =
    selectedNode.value?.data?.embeddedTreeId ||
    activeSkillTreeId.value
  const value = skillTreeSettingsStore.skillTreePointStats?.[treeId]

  return CHARACTER_POINT_STAT_IDS.includes(value) ? value : null
})

const skillPointStatOptions = computed(() => {
  const treeLabel = resolveCharacterPointStat(
    selectedTreePointStat.value
  )?.label

  return [
    {
      label: treeLabel
        ? `Tree-Standard (${treeLabel})`
        : 'Tree-Standard (kein Wert)',
      value: 'inherit'
    },
    {label: 'Kein Charakterwert', value: CHARACTER_POINT_NONE},
    ...characterPointStatOptions.value
  ]
})

const selectedSkillPointStatOption = computed(
  () => normalizeCharacterPointStat(
    selectedNode.value?.data?.pointStat
  ) ?? 'inherit'
)

const selectedEffectivePointStat = computed(
  () => resolveSkillPointStat(
    selectedNode.value?.data,
    selectedTreePointStat.value
  )
)

const selectedSkillPointHint = computed(() => {
  const statId = selectedEffectivePointStat.value

  if (!statId) {
    return 'Kein Charakterwert gesetzt – dieser Skill zählt nicht zu den Charakterpunkten.'
  }

  const label = resolveCharacterPointStat(statId)?.label ?? statId

  if (selectedMasteryDisplay.value !== 'levels') {
    return `${label}: zählt nur im Level-Modus.`
  }

  if (!['active', 'mastered'].includes(selectedNode.value?.data?.state)) {
    return `${label}: zählt ab Aktivierung.`
  }

  const level = masteryLevelFromValue(
    selectedNode.value?.data?.mastery ?? 0,
    activeMasteryThresholds.value
  )

  return `${label}: ${level} ${level === 1 ? 'Punkt' : 'Punkte'}.`
})

function setSkillPointStat(value) {
  if (!selectedNode.value || selectedNodeIsEmbedded.value) {
    return
  }

  if (
    value !== 'inherit' &&
    value !== CHARACTER_POINT_NONE &&
    !CHARACTER_POINT_STAT_IDS.includes(value)
  ) {
    return
  }

  updateSkill('pointStat', value === 'inherit' ? null : value)
}

const minZoom = 0.2
const maxZoom = 8
const pinchZoomFactor = 4

// Klick-Toleranz in Bildschirm-Pixeln: Kleine Mausbewegung beim Klicken darf
// weder einen Node-Drag noch einen Canvas-Pan starten und den Klick schlucken.
const CLICK_TOLERANCE_PX = 6
const nodeDragThreshold = computed(() => {
  const zoom = Math.min(
    maxZoom,
    Math.max(minZoom, Number(viewportZoom.value) || 1)
  )

  // Vue Flow rechnet den Threshold in Flow-Einheiten -> Zoom herausrechnen,
  // damit die Toleranz bei jedem Zoom gleich ~6 Bildschirm-Pixel bleibt.
  return Math.max(0.75, CLICK_TOLERANCE_PX / zoom)
})

// HYDRATION
const isHydrating = ref(false)

// MOBILE DETAIL SHEET
const mobileSheetHeight = ref(55)
const isMobileSheetDragging = ref(false)

let mobileSheetStartY = 0
let mobileSheetStartHeight = 55

const mobileSheetSnapPoints = [25, 55, 90]

// NODE / EDGE TYPES
// Fallback: Ein veralteter/unbekannter design-Wert im Store darf das
// Node-Rendering nicht crashen (design.orbStyle → undefined).
function resolveDesign() {
  return (
    skillTreeDesigns[activeDesignId.value] ||
    skillTreeDesigns.arcane
  )
}

/**
 * Gemeinsame Einklapp-Handler für alle Node-Typen (NodeBranchControls).
 * Eingebettete Sub-Trees sind read-only.
 *
 * @param {Object} props Vue-Flow-Node-Props
 * @returns {Object}
 */
function branchControlHandlers(props) {
  const embedded = Boolean(props.data?.embeddedTreeId)

  return {
    onToggleCollapse: nodeId => {
      if (!embedded) {
        toggleNodeCollapse(nodeId)
      }
    },
    onToggleIsolate: nodeId => {
      if (!embedded) {
        toggleNodeIsolation(nodeId)
      }
    },
    onToggleSelfCollapse: nodeId => {
      if (!embedded) {
        toggleNodeSelfCollapse(nodeId)
      }
    },
    onExpandAll: nodeId => {
      if (!embedded) {
        expandAllBelow(nodeId)
      }
    },
    onExpandOneLevel: nodeId => {
      if (!embedded) {
        expandOneLevelBelow(nodeId)
      }
    },
    onExpandKeepFolded: nodeId => {
      if (!embedded) {
        expandKeepFoldedBelow(nodeId)
      }
    },
    onExpandTree: () => {
      if (!embedded) {
        expandWholeTree()
      }
    },
    onExpandFolded: payload => {
      if (!embedded) {
        expandFoldedNode(payload)
      }
    }
  }
}

function SkillNodeWithDesign(props) {
  const embedded = Boolean(props.data?.embeddedTreeId)
  const designOverride = props.data?.designOverride
  const designId = skillTreeDesigns[designOverride] ? designOverride : ''

  return h(SkillNode, {
    ...props,
    design: designId ? skillTreeDesigns[designId] : resolveDesign(),
    designId,
    collapsed: Boolean(props.data?.collapsed),
    descendantCount: props.data?.descendantCount ?? 0,
    canIsolate: !embedded,
    canSelfFold: !embedded && primaryParentMap.value.has(props.data.id),
    branchCollapsed: Boolean(props.data?.branchCollapsed),
    foldedDescendants: props.data?.foldedDescendants ?? [],
    isolated: isolatedNodeId.value === props.data.id,
    imageEditing: imageEditNodeId.value === props.data.id ||
      (imageAutoEdit.value && isEditMode.value && Boolean(props.data?.image)),
    imageAutoSave: imageAutoSave.value,
    imageEditActionVisible: !imageAutoEdit.value,
    masteryShine: skillTreeSettingsStore.masteryShine,
    masteryDisplayMode: resolveMasteryDisplay(props.data),
    xpDisplayMode: resolveXpDisplay(props.data),
    progressModes: skillTreeSettingsStore.nodeProgressModes,
    badgePlacement: skillTreeSettingsStore.nodeBadgePlacement,
    levelNamingStyle: skillTreeSettingsStore.levelNamingStyle,
    coverLayout: skillTreeSettingsStore.coverLayout,
    treeMode: treeMode.value,
    zoom: viewportZoom.value,
    transparentMode: skillTreeSettingsStore.transparentMode,
    hoverHighlight: skillTreeSettingsStore.hoverHighlight,
    showNodeZoomButton: showNodeZoomButton.value,
    detailSelected: Boolean(props.data?.detailSelected),
    onSkillOrbClick: () => {
      if (!embedded) {
        toggleSkillOrb(props.data.id)
      }
    },
    // Direkt aus dem Node (nicht über Vue Flow): In der Ansicht ist der
    // Node nicht draggable, deshalb feuert Vue Flows nodeClick dort nicht.
    onSelect: (nodeId, event) => {
      if (embedded) {
        return
      }

      const node = nodes.value.find(item => item.id === nodeId)

      if (node) {
        handleNodeClick({node, event: event ?? {}})
      }
    },
    onSelectSubtree: nodeId => {
      if (!embedded) {
        selectNodeSubtree(nodeId)
      }
    },
    onCycleTitle: nodeId => {
      if (!embedded) {
        cycleNodeTitle(nodeId)
      }
    },
    onToggleCollapse: nodeId => {
      if (!embedded) {
        toggleNodeCollapse(nodeId)
      }
    },
    onToggleIsolate: nodeId => {
      if (!embedded) {
        toggleNodeIsolation(nodeId)
      }
    },
    onToggleSelfCollapse: nodeId => {
      if (!embedded) {
        toggleNodeSelfCollapse(nodeId)
      }
    },
    onExpandAll: nodeId => {
      if (!embedded) {
        expandAllBelow(nodeId)
      }
    },
    onExpandOneLevel: nodeId => {
      if (!embedded) {
        expandOneLevelBelow(nodeId)
      }
    },
    onExpandKeepFolded: nodeId => {
      if (!embedded) {
        expandKeepFoldedBelow(nodeId)
      }
    },
    onExpandTree: () => {
      if (!embedded) {
        expandWholeTree()
      }
    },
    onExpandFolded: payload => {
      if (!embedded) {
        expandFoldedNode(payload)
      }
    },
    onEditImage: nodeId => {
      if (!embedded) {
        imageEditNodeId.value = nodeId
      }
    },
    onSaveImageFit: (nodeId, fit) => {
      if (!embedded) {
        setNodeImageFit(nodeId, fit)
      }
    },
    onResetImageFit: nodeId => {
      if (!embedded) {
        resetNodeImageFit(nodeId)
      }
    },
    onFinishImageEdit: (nodeId, fit) => {
      if (!embedded) {
        finishNodeImageEdit(nodeId, fit)
      }
    },
    onResize: nodeResizeHandler(props.data.id, embedded),
    onDuplicateNode: nodeId => {
      if (!embedded) {
        duplicateSkill(nodeId)
      }
    },
    onCopyNode: nodeId => {
      if (!embedded) {
        copySkill(nodeId)
      }
    },
    onReplaceNode: nodeId => {
      if (!embedded) {
        replaceNodeType(nodeId)
      }
    },
    onDeleteNode: nodeId => {
      if (!embedded) {
        requestDeleteSkill(nodeId)
      }
    }
  })
}

function SkillClassNodeWithActions(props) {
  const embedded = Boolean(props.data?.embeddedTreeId)

  return h(SkillClassNode, {
    ...props,
    ...branchControlHandlers(props),
    editMode: isEditMode.value,
    zoom: viewportZoom.value,
    onUpdateData: patch => {
      if (!embedded) {
        updateTextNode(props.data.id, patch)
      }
    },
    onCycleTitle: nodeId => {
      if (!embedded) {
        cycleNodeTitle(nodeId)
      }
    },
    onDuplicateNode: nodeId => {
      if (!embedded) {
        duplicateSkill(nodeId)
      }
    },
    onResize: nodeResizeHandler(props.data.id, embedded),
    onDeleteNode: nodeId => {
      if (!embedded) {
        requestDeleteSkill(nodeId)
      }
    }
  })
}

function SkillTeleportNodeWithActions(props) {
  return h(SkillTeleportNode, {
    ...props,
    editMode: isEditMode.value,
    zoom: viewportZoom.value,
    onOpen: data => openTeleportTarget(data),
    onCycleTitle: nodeId => {
      if (!props.data?.embeddedTreeId) {
        cycleNodeTitle(nodeId)
      }
    },
    onDuplicate: nodeId => {
      if (!props.data?.embeddedTreeId) {
        duplicateSkill(nodeId)
      }
    },
    onResize: nodeResizeHandler(
      props.data.id,
      Boolean(props.data?.embeddedTreeId)
    ),
    onDelete: nodeId => {
      if (!props.data?.embeddedTreeId) {
        requestDeleteSkill(nodeId)
      }
    }
  })
}

function SkillHeaderNodeWithActions(props) {
  const embedded = Boolean(props.data?.embeddedTreeId)

  return h(SkillHeaderNode, {
    ...props,
    ...branchControlHandlers(props),
    collapsed: Boolean(props.data?.collapsed),
    descendantCount: props.data?.descendantCount ?? 0,    branchCollapsed: Boolean(props.data?.branchCollapsed),
    foldedDescendants: props.data?.foldedDescendants ?? [],
    detailSelected: Boolean(props.data?.detailSelected),
    zoom: viewportZoom.value,
    onToggleCollapse: nodeId => {
      if (!embedded) {
        toggleNodeCollapse(nodeId)
      }
    },
    onExpandAll: nodeId => {
      if (!embedded) {
        expandAllBelow(nodeId)
      }
    },
    onExpandOneLevel: nodeId => {
      if (!embedded) {
        expandOneLevelBelow(nodeId)
      }
    },
    onExpandKeepFolded: nodeId => {
      if (!embedded) {
        expandKeepFoldedBelow(nodeId)
      }
    },
    onExpandTree: () => {
      if (!embedded) {
        expandWholeTree()
      }
    },
    onExpandFolded: payload => {
      if (!embedded) {
        expandFoldedNode(payload)
      }
    },
    onCycleTitle: nodeId => {
      if (!embedded) {
        cycleNodeTitle(nodeId)
      }
    },
    onDuplicateNode: nodeId => {
      if (!embedded) {
        duplicateSkill(nodeId)
      }
    },
    onCopyNode: nodeId => {
      if (!embedded) {
        copySkill(nodeId)
      }
    },
    onResize: nodeResizeHandler(props.data.id, embedded),
    onReplaceNode: nodeId => {
      if (!embedded) {
        replaceNodeType(nodeId)
      }
    },
    onDeleteNode: nodeId => {
      if (!embedded) {
        requestDeleteSkill(nodeId)
      }
    }
  })
}

function SkillExternalLinkNodeWithActions(props) {
  const embedded = Boolean(props.data?.embeddedTreeId)

  return h(SkillExternalLinkNode, {
    ...props,
    ...branchControlHandlers(props),
    zoom: viewportZoom.value,
    onOpenLink: url => {
      const safeUrl = normalizeExternalUrl(url)

      if (safeUrl) {
        window.open(safeUrl, '_blank', 'noopener,noreferrer')
      }
    },
    onCycleTitle: nodeId => {
      if (!embedded) {
        cycleNodeTitle(nodeId)
      }
    },
    onEditNode: nodeId => {
      if (!embedded) {
        openExternalLinkDialog(nodeId)
      }
    },
    onResize: nodeResizeHandler(props.data.id, embedded),
    onDeleteNode: nodeId => {
      if (!embedded) {
        requestDeleteSkill(nodeId)
      }
    }
  })
}

function SkillTextNodeWithActions(props) {
  const embedded = Boolean(props.data?.embeddedTreeId)

  return h(SkillTextNode, {
    ...props,
    ...branchControlHandlers(props),
    editMode: isEditMode.value,
    zoom: viewportZoom.value,
    onUpdateTitle: value => {
      if (!embedded) {
        updateTextNode(props.data.id, {title: value})
      }
    },
    onUpdateDescription: value => {
      if (!embedded) {
        updateTextNode(props.data.id, {description: value})
      }
    },
    onCycleTitle: nodeId => {
      if (!embedded) {
        cycleNodeTitle(nodeId)
      }
    },
    onResize: nodeResizeHandler(props.data.id, embedded),
    onDuplicateNode: nodeId => {
      if (!embedded) {
        duplicateSkill(nodeId)
      }
    },
    onReplaceNode: payload => {
      if (!embedded) {
        replaceNodeType(payload)
      }
    },
    onDeleteNode: nodeId => {
      if (!embedded) {
        requestDeleteSkill(nodeId)
      }
    }
  })
}

function SkillContentNodeWithActions(props) {
  const embedded = Boolean(props.data?.embeddedTreeId)
  const videoKey = props.data?.videoSource === 'local'
    ? (props.data.videoId || props.data.videoUrl)
    : (props.data.videoUrl || props.data.videoId)

  return h(SkillContentNode, {
    ...props,
    ...branchControlHandlers(props),
    editMode: isEditMode.value,
    zoom: viewportZoom.value,
    video: videoKey ? resolveSkillVideo(videoKey) : null,
    fileLink: resolveFileLink(fileLinksStore.getLink(props.data?.fileLinkId)),
    track: props.data?.musicTrackId
      ? (musicLibraryStore.tracks.find(
        track => track.id === props.data.musicTrackId
      ) ?? null)
      : null,
    onSelectType: type => {
      if (!embedded) {
        updateTextNode(props.data.id, {contentType: type})
      }
    },
    onEditContent: nodeId => {
      if (!embedded) {
        openContentNodeDialog(nodeId)
      }
    },
    onCreateFileLink: nodeId => {
      if (!embedded) {
        createContentNodeFileLink(nodeId)
      }
    },
    onSelectFileLinkAsset: (nodeId, asset) => {
      if (!embedded) {
        selectContentNodeFileLinkAsset(nodeId, asset)
      }
    },
    onOpenVideo: video => {
      if (!embedded) {
        openContentVideo(video)
      }
    },
    onResize: nodeResizeHandler(props.data.id, embedded),
    onDuplicateNode: nodeId => {
      if (!embedded) {
        duplicateSkill(nodeId)
      }
    },
    onReplaceNode: payload => {
      if (!embedded) {
        replaceNodeType(payload)
      }
    },
    onDeleteNode: nodeId => {
      if (!embedded) {
        requestDeleteSkill(nodeId)
      }
    }
  })
}

function SkillSubtreeCardWithActions(props) {
  return h(SkillSubtreeCard, {
    ...props,
    ...branchControlHandlers(props),
    onOpen: treeId => {
      // Nach einem Drag darf der abschließende Klick die Karte nicht öffnen.
      if (draggingSubtreeCardId.value) {
        return
      }

      openSubtreeStandalone(treeId)
    },
    onRemove: treeId => removeSubtreeFromActive(treeId),
    onEmbed: treeId => setSubtreeModeForActive(treeId, 'embedded')
  })
}

function SkillSubtreeFrameWithActions(props) {
  return h(SkillSubtreeFrame, {
    ...props,
    ...branchControlHandlers(props),
    onToggle: treeId => toggleSubtreeExpanded(treeId),
    onOpen: treeId => openSubtreeStandalone(treeId),
    onRemove: treeId => removeSubtreeFromActive(treeId),
    onReference: treeId => setSubtreeModeForActive(treeId, 'reference')
  })
}

const nodeTypes = {
  skill: SkillNodeWithDesign,
  class: SkillClassNodeWithActions,
  header: markRaw(SkillHeaderNodeWithActions),
  externalLink: markRaw(SkillExternalLinkNodeWithActions),
  text: markRaw(SkillTextNodeWithActions),
  content: markRaw(SkillContentNodeWithActions),
  teleport: markRaw(SkillTeleportNodeWithActions),
  subtreeCard: markRaw(SkillSubtreeCardWithActions),
  subtreeFrame: markRaw(SkillSubtreeFrameWithActions)
}

const KNOWN_NODE_TYPES = new Set(Object.keys(nodeTypes))

// Struktur-Nodes verweisen per `treeId` auf komplette Trees – beim Kopieren
// würden doppelte Referenzen im selben Canvas entstehen.
const NON_COPYABLE_NODE_TYPES = new Set(['subtreeFrame', 'subtreeCard'])

/**
 * Unbekannte/fehlende Node-Typen fallen auf `skill` zurück – alle
 * bekannten (auch `class`, `text`, `content`) bleiben erhalten.
 *
 * @param {string|undefined} type
 * @returns {string}
 */
function normalizeNodeType(type) {
  return KNOWN_NODE_TYPES.has(type) ? type : 'skill'
}

const edgeTypes = {
  skill: markRaw(SkillEdge)
}

// endregion

// region COMPUTED

const RARITY_VALUES = ['common', 'uncommon', 'rare', 'epic', 'legendary']

function rarityText(rarity) {
  return RARITY_VALUES.includes(rarity)
    ? t(`SkillTree.rarity.${rarity}`)
    : ''
}

const rarityLabel = computed(
  () => rarityText(selectedNode.value?.data.rarity)
)

const rarityOptions = computed(() =>
  ['common', 'uncommon', 'rare', 'epic', 'legendary'].map(value => ({
    value,
    label: t(`SkillTree.rarity.${value}`)
  }))
)

const rarityMenuRef = ref(null)

function openRarityMenu() {
  rarityMenuRef.value?.show()
}

// ─────────────────────────────────────────
// GLOBALE SKILL-LISTE (DEMO)
// ─────────────────────────────────────────

/**
 * Skill-Daten eines Trees:
 * - aktiver Tree: In-Memory-Nodes (auch ungespeicherte Änderungen)
 * - sonst: gespeicherter Stand, sonst Seed-Definition
 */
function getTreeSkillData(treeId, tree) {
  const sourceNodes = treeId === activeSkillTreeId.value && nodes.value.length
    ? nodes.value
    : skillTreeStore.getSkillTree(treeId)?.nodes

  if (Array.isArray(sourceNodes) && sourceNodes.length) {
    return sourceNodes
      .filter(node => node.type === 'skill')
      .map(node => node.data ?? {})
  }

  return (tree.skills ?? []).filter(
    skill => !['header', 'externalLink', 'class', 'text', 'content', 'teleport'].includes(skill.type)
  )
}

const globalSkills = computed(() => {
  if (!isGlobalSkillsOpen.value) {
    return []
  }

  const grouped = new Map()

  for (const [treeId, tree] of Object.entries(allSkillTrees.value)) {
    for (const skill of getTreeSkillData(treeId, tree)) {
      const title = String(skill.title ?? '').trim()

      if (!title) {
        continue
      }

      const key = title.toLowerCase()
      let entry = grouped.get(key)

      if (!entry) {
        entry = {
          key,
          title,
          icon: skill.icon || '•',
          rarity: skill.rarity ?? 'common',
          treeIds: [],
          treeTitles: [],
          occurrences: []
        }
        grouped.set(key, entry)
      }

      if (!entry.treeIds.includes(treeId)) {
        entry.treeIds.push(treeId)
        entry.treeTitles.push(tree.title)
      }

      if (
        skill.id &&
        !entry.occurrences.some(
          item => item.treeId === treeId && item.nodeId === skill.id
        )
      ) {
        entry.occurrences.push({
          treeId,
          treeTitle: tree.title,
          nodeId: skill.id
        })
      }
    }
  }

  return [...grouped.values()].sort(
    (a, b) => a.title.localeCompare(b.title, 'de')
  )
})

const globalSkillMatches = computed(() => {
  const query = normalizedGlobalSkillQuery.value

  if (!query) {
    return globalSkills.value
  }

  return globalSkills.value.filter(
    skill => skill.title.toLowerCase().includes(query)
  )
})

const globalSkillSuggestions = computed(() => {
  const query = normalizedGlobalSkillQuery.value

  if (!query) {
    return []
  }

  if (globalSkills.value.some(skill => skill.title.toLowerCase() === query)) {
    return []
  }

  return globalSkillMatches.value.slice(0, 6)
})

const globalSkillList = computed(
  () => globalSkillMatches.value.slice(0, 100)
)

// ─────────────────────────────────────────
// BIBLIOTHEKSSUCHE: Trees · Skills · Inhalte
// ─────────────────────────────────────────

const searchMenuOpen = ref(false)
const searchQuery = ref('')

const searchSources = computed(
  () => storeConfig.settings.librarySearchSources
)

function stripSearchHtml(value) {
  return String(value ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function normalizeSearchValue(value) {
  return String(value ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function searchNodesOfTree(treeId) {
  if (treeId === loadedTreeId.value) {
    return nodes.value
  }

  const saved = skillTreeStore.getSkillTree(treeId)

  if (saved?.nodes?.length) {
    return saved.nodes
  }

  return (allSkillTrees.value[treeId]?.skills ?? []).map(skill => ({
    id: skill.id ?? skill.data?.id,
    type: skill.type ?? skill.data?.type ?? 'skill',
    data: skill.data ?? skill
  }))
}

const searchIndex = computed(() => {
  const entries = []
  const hidden = new Set(hiddenSkillTreeIds.value)

  for (const [treeId, tree] of Object.entries(allSkillTrees.value)) {
    if (!searchSources.value.hidden && hidden.has(treeId)) {
      continue
    }

    entries.push({
      key: `tree:${treeId}`,
      type: 'tree',
      treeId,
      treeTitle: tree.title,
      title: tree.title
    })

    if (!searchSources.value.skills && !searchSources.value.contents) {
      continue
    }

    for (const node of searchNodesOfTree(treeId)) {
      const data = node.data ?? node
      const type = node.type ?? data.type ?? 'skill'

      if (
        !['skill', 'class'].includes(type) ||
        !data.title ||
        data.embeddedTreeId ||
        String(node.id).startsWith('subtree-node:')
      ) {
        continue
      }

      if (searchSources.value.skills) {
        entries.push({
          key: `skill:${treeId}:${node.id}`,
          type: 'skill',
          treeId,
          nodeId: node.id,
          treeTitle: tree.title,
          title: data.title
        })
      }

      if (searchSources.value.contents) {
        const textParts = []

        if (data.description) {
          textParts.push(stripSearchHtml(data.description))
        }

        if (data.personalNote) {
          textParts.push(stripSearchHtml(data.personalNote))
        }

        for (const block of data.content ?? []) {
          const blockText = block?.type === 'text'
            ? block.content
            : block?.note || block?.title || block?.description

          if (blockText) {
            textParts.push(stripSearchHtml(blockText))
          }
        }

        const contentText = textParts.filter(Boolean).join(' · ')

        if (contentText) {
          entries.push({
            key: `content:${treeId}:${node.id}`,
            type: 'content',
            treeId,
            nodeId: node.id,
            treeTitle: tree.title,
            title: data.title,
            text: contentText
          })
        }
      }
    }
  }

  return entries
})

function searchSnippet(text, query) {
  const index = normalizeSearchValue(text).indexOf(query)

  if (index < 0) {
    return text.slice(0, 90)
  }

  const start = Math.max(0, index - 30)
  const end = Math.min(text.length, index + query.length + 60)

  return `${start > 0 ? '…' : ''}${text.slice(start, end)}${
    end < text.length ? '…' : ''
  }`
}

const searchResults = computed(() => {
  const query = normalizeSearchValue(searchQuery.value.trim())

  if (!query) {
    return []
  }

  const results = []

  for (const entry of searchIndex.value) {
    const titleMatch = normalizeSearchValue(entry.title).includes(query)

    if (entry.type === 'content') {
      const textMatch = normalizeSearchValue(entry.text).includes(query)

      if (!titleMatch && !textMatch) {
        continue
      }

      results.push({
        ...entry,
        typeLabel: 'Inhalt',
        snippet: searchSnippet(entry.text, query)
      })
    } else {
      if (!titleMatch) {
        continue
      }

      results.push({
        ...entry,
        typeLabel: entry.type === 'tree' ? 'Tree' : 'Skill'
      })
    }

    if (results.length >= 40) {
      break
    }
  }

  return results
})

function openFirstSearchResult() {
  if (searchResults.value.length > 0) {
    void openSearchResult(searchResults.value[0])
  }
}

async function openSearchResult(result) {
  searchMenuOpen.value = false
  searchQuery.value = ''

  if (result.type === 'tree') {
    loadSkillTreeFromMenu(result.treeId)
    return
  }

  if (isSkillTreeHidden(result.treeId)) {
    skillTreeSettingsStore.hiddenSkillTrees = hiddenSkillTreeIds.value.filter(
      id => id !== result.treeId
    )
  }

  if (activeSkillTreeId.value !== result.treeId) {
    switchSkillTree(result.treeId)
    await nextTick()
  }

  const node = nodes.value.find(item => item.id === result.nodeId)

  if (!node) {
    return
  }

  expandAncestorsOf(node.id)
  releaseLearningTourFolds(node.id)
  await nextTick()

  cancelPendingTreeFit()
  handleNodeClick({node})

  const zoom = Math.max(getViewport().zoom || 1, 0.9)

  setCenter(node.position.x, node.position.y, {
    zoom,
    duration: 300
  })

  showTreeMenu.value = false
}

function applyGlobalSkillSuggestion(skill) {
  globalSkillQuery.value = skill.title
  globalSkillSelectedKey.value = skill.key
}

/**
 * Springt zum ersten Vorkommen eines globalen Skills:
 * Tree laden (falls nötig), Node auswählen und zentrieren.
 * Desktop: Bibliotheks-Menü bleibt offen. Mobil: schließen,
 * weil Menü + Detail-Sheet sonst zu viel Fläche belegen.
 */
async function jumpToGlobalSkill(skill) {
  const occurrence = skill?.occurrences?.[0]

  if (!occurrence) {
    return
  }

  if (isSkillTreeHidden(occurrence.treeId)) {
    skillTreeSettingsStore.hiddenSkillTrees = hiddenSkillTreeIds.value.filter(
      id => id !== occurrence.treeId
    )
  }

  if (activeSkillTreeId.value !== occurrence.treeId) {
    switchSkillTree(occurrence.treeId)
  }

  await nextTick()

  const node = nodes.value.find(item => item.id === occurrence.nodeId)

  if (!node) {
    return
  }

  expandAncestorsOf(node.id)
  await nextTick()

  // Der Tree-Ladevorgang hat einen Fit vorgemerkt; der Deep-Link zentriert
  // selbst, also den Fit verwerfen.
  cancelPendingTreeFit()
  handleNodeClick({node})

  const width = node.dimensions?.width || 160
  const height = node.dimensions?.height || 148
  const zoom = Math.max(getViewport().zoom || 1, 0.8)

  setCenter(
    node.position.x + width / 2,
    node.position.y + height / 2,
    {zoom, duration: 300}
  )

  if ($q.screen.lt.sm) {
    showTreeMenu.value = false
  }
}

// ─────────────────────────────────────────
// TRAININGS-PLAYLIST (STAGING FÜR WORKOUT BUILDER)
// ─────────────────────────────────────────

function isSkillVideoInPlaylist(video) {
  const key = getVideoKey(video)

  return (
    Boolean(key) &&
    workoutSkillPlaylist.value.some(item => item.key === key)
  )
}

function buildWorkoutPlaylistEntry(video, block = null) {
  const key = getVideoKey(video)

  if (!key || !selectedNode.value) {
    return null
  }

  const title = selectedNode.value.data.title || video.name || ''

  return {
    key,
    videoId: video.id ?? null,
    youtubeId: video.youtubeId ?? null,
    localFilePath: video.localFilePath ?? null,
    localFileMatchType: video.localFileMatchType ?? null,
    name: title,
    videoName: video.name ?? '',
    sourceTreeTitle: activeSkillTreeTitle.value ?? '',
    // Skill-Node-Referenz: wird von Workout-Speicherung/Statistik
    // genutzt, um Reps als Mastery zu buchen und die Verbindung
    // wiederzufinden (treeId + nodeId, keine Kopie der Skill-Daten).
    skillRef: {
      treeId: loadedTreeId.value ?? activeSkillTreeId.value,
      nodeId: selectedNode.value.id
    },
    category: block?.category ?? video.category ?? '',
    trainingType: block?.trainingType ?? video.trainingType ?? 'follow',
    duration: block?.duration ?? video.duration ?? null,
    description: video.description ?? '',
    type: video.type ?? (video.youtubeId ? 'youtube' : 'local'),
    addedAt: Date.now()
  }
}

/**
 * Toggle ein Skill-Video in der Trainings-Playlist.
 * Identität = videoKey (YouTube-ID bzw. lokale UUID), damit dasselbe
 * Video aus mehreren Skills nur einmal enthalten ist.
 */
function toggleSkillVideoInPlaylist(video, block = null) {
  const key = getVideoKey(video)

  if (!key) {
    return
  }

  const list = [...workoutSkillPlaylist.value]
  const index = list.findIndex(item => item.key === key)

  if (index >= 0) {
    const [removed] = list.splice(index, 1)
    workoutSkillPlaylist.value = list

    Notify.create({
      type: 'info',
      message: t('SkillTree.playlist.removedToast', {
        title: removed?.name ?? ''
      })
    })

    return
  }

  const entry = buildWorkoutPlaylistEntry(video, block)

  if (!entry) {
    return
  }

  list.push(entry)
  workoutSkillPlaylist.value = list

  Notify.create({
    type: 'positive',
    message: t('SkillTree.playlist.addedToast', {title: entry.name})
  })
}

function removeWorkoutSkillPlaylistItem(key) {
  workoutSkillPlaylist.value = workoutSkillPlaylist.value.filter(
    item => item.key !== key
  )
}

function resolveBlockVideo(block) {
  return resolveSkillVideo(block?.videoId || block?.youtubeId)
}

function isBlockVideoInPlaylist(block) {
  return isSkillVideoInPlaylist(resolveBlockVideo(block))
}

function toggleBlockVideoInPlaylist(block) {
  toggleSkillVideoInPlaylist(resolveBlockVideo(block), block)
}

function workoutPlaylistItemMeta(item) {
  const parts = []

  if (item.videoName && item.videoName !== item.name) {
    parts.push(item.videoName)
  }

  if (item.sourceTreeTitle) {
    parts.push(item.sourceTreeTitle)
  }

  return parts.join(' · ')
}

function resolveStagedVideo(item) {
  let live = null

  if (item.videoId) {
    live = videoLibraryStore.videos.find(
      video => video.id === item.videoId
    ) ?? null
  }

  if (!live && item.youtubeId) {
    const youtubeId = extractYouTubeId(item.youtubeId)

    if (youtubeId) {
      live = videoLibraryStore.videos.find(
        video => extractYouTubeId(video.youtubeId) === youtubeId
      ) ?? null
    }
  }

  const merged = {
    ...item,
    ...(live ?? {})
  }

  // Name bleibt bewusst der Skill-Titel, nicht der Video-Titel.
  merged.name = item.name
  merged.youtubeId = merged.youtubeId ?? item.youtubeId ?? null
  merged.localFilePath = merged.localFilePath ?? item.localFilePath ?? null
  merged.localFileMatchType =
    merged.localFileMatchType ?? item.localFileMatchType ?? null

  if (!merged.youtubeId && !merged.localFilePath) {
    return null
  }

  return merged
}

function toWorkoutBuilderItem(item) {
  const video = resolveStagedVideo(item)

  if (!video) {
    return null
  }

  return {
    id: crypto.randomUUID(),
    name: item.name || video.name || '',
    type: video.type || (video.youtubeId ? 'youtube' : 'local'),
    category: video.category || item.sourceTreeTitle || t('SkillTree.playlist.badge'),
    youtubeId: video.youtubeId ?? null,
    duration: video.duration ?? null,
    description: video.description || item.description || '',
    playbackRate: 1,
    repetitions: 1,
    trainingType: video.trainingType ?? 'follow',
    sets: 3,
    reps: 10,
    // Marker für die Builder-Playlist (Badge). Kein Schema-Bruch.
    source: 'skill',
    skillTitle: item.name || '',
    skillVideoKey: item.key || '',
    // Echte Referenz auf den Skill-Node (für Mastery + Backlink).
    skillRef: item.skillRef ?? null,
    localFilePath: video.localFilePath ?? null,
    localFileMatchType: video.localFileMatchType ?? null
  }
}

function requestClearWorkoutSkillPlaylist() {
  if (!workoutSkillPlaylist.value.length) {
    return
  }

  $q.dialog({
    title: t('SkillTree.playlist.clearTitle'),
    message: t('SkillTree.playlist.clearMessage'),
    cancel: t('SkillTree.playlist.cancel'),
    ok: t('SkillTree.playlist.clearOk'),
    color: 'negative',
    persistent: true
  }).onOk(() => {
    workoutSkillPlaylist.value = []
  })
}

async function insertWorkoutSkillPlaylist() {
  const staging = workoutSkillPlaylist.value

  if (!staging.length) {
    return
  }

  const insert = async () => {
    await workoutBuilderStore.ready

    const items = []
    let skipped = 0

    for (const entry of staging) {
      const item = toWorkoutBuilderItem(entry)

      if (item) {
        items.push(item)
      } else {
        skipped++
      }
    }

    if (!items.length) {
      Notify.create({
        type: 'negative',
        message: t('SkillTree.playlist.skipped', {count: skipped})
      })

      return
    }

    workoutBuilderStore.setPlaylist(items)
    workoutBuilderStore.startSession()
    // Staging nach erfolgreichem Einfügen leeren – die Videos liegen jetzt
    // in der Builder-Playlist und sollen nicht erneut angeboten werden.
    workoutSkillPlaylist.value = []
    showPlaylistMenu.value = false

    Notify.create({
      type: 'positive',
      message: t('SkillTree.playlist.inserted', {count: items.length}),
      caption: skipped > 0
        ? t('SkillTree.playlist.skipped', {count: skipped})
        : undefined,
      actions: [
        {
          label: t('SkillTree.playlist.goToBuilder'),
          color: 'white',
          handler: () => router.push('/builder')
        }
      ]
    })
  }

  if (!workoutBuilderStore.playlist?.length) {
    await insert()

    return
  }

  $q.dialog({
    title: t('SkillTree.playlist.replaceTitle'),
    message: t('SkillTree.playlist.replaceMessage'),
    cancel: t('SkillTree.playlist.cancel'),
    ok: t('SkillTree.playlist.replaceOk'),
    persistent: true
  }).onOk(insert)
}

const isHeaderNode = computed(() => {
  return selectedNode.value?.type === 'header'
})

const isClassNode = computed(() => {
  return selectedNode.value?.type === 'class'
})

// Eingebettete Sub-Tree-Nodes sind in Step 3 read-only. Änderungen bleiben
// dem eigenständig geöffneten Sub-Tree vorbehalten.
const selectedNodeIsEmbedded = computed(
  () => Boolean(selectedNode.value?.data?.embeddedTreeId)
)

// Detail-Panel kann nur echte Skill-/Header-Nodes bearbeiten. Frames und
// Karten sind reine Verknüpfungen (Titel gehören dem verlinkten Tree).
const detailPanelEditable = computed(
  () => Boolean(selectedNode.value) &&
    !selectedNodeIsEmbedded.value &&
    !['subtreeFrame', 'subtreeCard', 'externalLink'].includes(
      selectedNode.value.type
    )
)

// Beschreibung/Notiz nur rendern, wenn sichtbarer Rich-Text übrig bleibt.
const selectedSkillHasText = computed(() => {
  const data = selectedNode.value?.data

  return !isRichTextEmpty(data?.description) ||
    !isRichTextEmpty(data?.personalNote)
})

// Gibt es unter dem Fortschrittsblock noch sichtbaren Inhalt (Beschreibung,
// Notiz, heutiger Trainingseintrag, Content-Blöcke)? Nur dann braucht die
// Progress-Section eine Trennlinie.
const hasDetailContentBelowProgress = computed(() => (
  selectedSkillHasText.value ||
  Boolean(todaySkillEntry.value) ||
  (selectedNode.value?.data?.content?.length ?? 0) > 0
))

const isUploadedSkillImage = computed(() => {
  const image = selectedNode.value?.data.image

  return typeof image === 'string' && image.startsWith('data:')
})

// Kompakte Info unter dem URL-Feld: Format + MIME-Typ des Uploads.
const uploadedSkillImageMeta = computed(() => {
  if (!isUploadedSkillImage.value) {
    return ''
  }

  const image = selectedNode.value?.data.image ?? ''
  const match = /^data:([^;,]+)[;,]/.exec(image)

  if (!match) {
    return 'Upload'
  }

  const mime = match[1].toLowerCase()
  const format = mime.split('/')[1] || ''
  const label = format ? format.toUpperCase() : ''

  return [label, mime].filter(Boolean).join(' · ')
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
  return !selectedNodeIsEmbedded.value &&
    ['active', 'mastered'].includes(
      selectedNode.value?.data.state
    )
})

// XP ist Wissen und darf früher erfasst werden als die Umsetzung:
// auch bei `available`. `locked` bleibt gesperrt.
const canEditXp = computed(() => {
  return !selectedNodeIsEmbedded.value &&
    ['available', 'active', 'mastered'].includes(
      selectedNode.value?.data.state
    )
})

// „Gemeistert“ hängt nur an der Mastery, nicht am An/Aus-Zustand: Ein
// ausgeschalteter Skill behält den Gold-Look (Node und Chip).
const stateChipMastered = computed(
  () => (Number(selectedNode.value?.data?.mastery) || 0) >=
    activeMasteryMax.value
)

// Icon-only Status: gesperrt, aus, an, gemeistert.
const stateChipIcon = computed(() => {
  const state = selectedNode.value?.data?.state

  if (state === 'locked') {
    return 'mdi-lock-outline'
  }

  if (stateChipMastered.value) {
    return 'mdi-trophy-outline'
  }

  if (['active', 'mastered'].includes(state)) {
    return 'mdi-check-circle-outline'
  }

  // Aus = roter Kreis mit X (siehe state-chip--available).
  return 'mdi-close-circle-outline'
})

// Der Chip ist der einzige Status-Schalter: „gesperrt“ bleibt gesperrt,
// eingebettete Sub-Tree-Nodes bleiben read-only.
const stateChipClickable = computed(
  () => Boolean(selectedNode.value) &&
    !selectedNodeIsEmbedded.value &&
    selectedNode.value.data.state !== 'locked'
)

const stateChipActive = computed(
  () => ['active', 'mastered'].includes(selectedNode.value?.data.state)
)

const stateLabel = computed(() => {
  const state = selectedNode.value?.data.state

  if (state === 'locked') {
    return 'Gesperrt'
  }

  // AN/AUS ist die einzige Nutzer-Entscheidung. Ein gemeisterter Skill
  // bleibt gemeistert, auch wenn er ausgeschaltet ist.
  if (stateChipMastered.value) {
    return stateChipActive.value ? 'Gemeistert (AN)' : 'Gemeistert (AUS)'
  }

  return stateChipActive.value ? 'Aktiv (AN)' : 'Verfügbar (AUS)'
})

function handleStateChipClick() {
  if (!stateChipClickable.value) {
    return
  }

  toggleSkill(selectedNode.value.id)
}

const stateActionTooltip = computed(() => {
  const node = selectedNode.value

  if (!node) {
    return ''
  }

  if (node.data.state === 'locked') {
    return 'Gesperrt – Voraussetzungen fehlen'
  }

  if (!stateChipClickable.value) {
    return stateLabel.value
  }

  if (!stateChipActive.value) {
    return 'Skill inaktiv – einschalten'
  }

  return canDeactivateSkill(node.id)
    ? 'Skill aktiviert – ausschalten'
    : 'Skill aktiviert – kann nicht ausgeschaltet werden, solange andere Skills davon abhängen.'
})

// Bei einem Design-Wechsel kurzzeitig ALLE Nodes rendern, damit auch die
// außerhalb des Viewports neu vermessen werden (nodeDimensions) und danach
// korrekt positioniert sind. Danach wieder Viewport-Culling aktivieren.
const renderAllNodes = ref(false)
// Während „Layout anwenden“/Fit: alle Nodes rendern, damit auch Nodes
// außerhalb des Viewports live mitwandern (danach wieder Culling).
const layoutRenderLock = ref(false)

// ── Eingebettete Sub-Trees (Step 3, read-only) ───────────────────────────

const embeddedSubtreeEntries = computed(() =>
  activeSubtreeEntries.value.filter(
    entry => entry.mode === 'embedded' && entry.exists
  )
)

const subtreeFrameNodes = computed(() =>
  embeddedSubtreeEntries.value.map(entry => {
    const origin = subtreeOrigin(entry)
    const nodeId = `subtree-frame-${entry.id}`

    return {
      id: nodeId,
      type: 'subtreeFrame',
      position: {
        x: origin.x,
        y: origin.y
      },
      data: {
        treeId: entry.id,
        title: entry.title,
        expanded: entry.expanded,
        width: entry.expanded ? entry.territory.width : 300,
        height: entry.expanded ? entry.territory.height : 64,
        skillCount: entry.skillCount,
        masteredCount: entry.masteredCount,
        editable: isEditMode.value,
        // Einklapp-Chevrons: Frames dürfen isoliert werden; ein Parent-
        // Einklappen ergibt für Composition-Frames keinen Sinn.
        canIsolate: true,
        canSelfFold: false,
        collapsed: false,
        descendantCount: 0,
        branchCollapsed: false,
        foldedDescendants: [],
        isolated: isolatedNodeId.value === nodeId,
        detailSelected: zoomFocusNodeId.value === nodeId
      },
      draggable: isEditMode.value,
      selectable: isEditMode.value,
      connectable: isEditMode.value,
      deletable: false,
      // Geöffnet legt sich der Sub-Canvas über den Hauptbaum; zugeklappt
      // bleibt der Header hinter den Nodes.
      zIndex: entry.expanded ? 2 : 0
    }
  })
)

const embeddedSubtreeNodes = computed(() => {
  const result = []

  for (const entry of embeddedSubtreeEntries.value) {
    if (!entry.expanded) {
      continue
    }

    for (const node of entry.nodes) {
      const viewId = `subtree-node:${entry.id}:${node.id}`
      const size = nodeDimensions.value[viewId] || DEFAULT_NODE_SIZE
      const localCenter = node.position ?? {x: 0, y: 0}
      const origin = subtreeOrigin(entry)
      const worldCenter = {
        x: origin.x + (localCenter.x - entry.territory.x),
        y: origin.y + (localCenter.y - entry.territory.y)
      }

      const heat = ['header', 'externalLink', 'class'].includes(node.type)
        ? null
        : highlightValueFor(entry.id, node.id, node.data)
      const heatStyle = skillTreeSettingsStore.skillHighlightStyle

      result.push({
        ...node,
        id: viewId,
        type: normalizeNodeType(node.type),
        position: {
          x: worldCenter.x - size.width / 2,
          y: worldCenter.y - size.height / 2
        },
        class: heat != null
          ? `skill-heat skill-heat--${heatStyle}`
          : node.class,
        style: heat != null
          ? {...(node.style && typeof node.style === 'object' ? node.style : {}), ...heatStyleVars(heat)}
          : node.style,
        data: {
          ...node.data,
          embeddedTreeId: entry.id,
          embeddedNodeId: node.id
        },
        draggable: false,
        selectable: false,
        connectable: false,
        deletable: false,
        zIndex: 3
      })
    }
  }

  return result
})

const embeddedSubtreeEdges = computed(() => {
  const result = []

  for (const entry of embeddedSubtreeEntries.value) {
    if (!entry.expanded) {
      continue
    }

    for (const edge of entry.edges) {
      result.push({
        ...edge,
        id: `subtree-edge:${entry.id}:${edge.id}`,
        source: `subtree-node:${entry.id}:${edge.source}`,
        target: `subtree-node:${entry.id}:${edge.target}`,
        data: {
          ...edge.data,
          embeddedTreeId: entry.id
        },
        zIndex: 0
      })
    }
  }

  return result
})

// Vue-Flow-Nodes: Mittelpunkt (unsere Position) → obere linke Ecke.
// Sub-Tree-Karten liegen bereits in Weltkoordinaten (frameOrigin) und
// werden nur angehängt – ihre Nodes werden in Schritt 3 folgen.
/*
 * EINKLAPPEN VON ZWEIGEN
 *
 * "Unter" einem Node hängt alles, was über gerichtete Kanten (source →
 * target) erreichbar ist – unabhängig vom Kantentyp. Gerade selbst
 * angelegte Trees nutzen oft "Verwandt" als Verbindung; würde man das
 * ignorieren, gäbe es dort gar keinen Einklapp-Button. Karten/Frames
 * gehören zur Composition und zählen nicht mit.
 *
 * Ein eingeklappter Node blendet seinen kompletten Zweig aus. Der Node
 * selbst bleibt sichtbar und zeigt die Anzahl der ausgeblendeten Nodes.
 */
const collapseChildMap = computed(() => {
  const map = new Map()

  for (const edge of edges.value) {
    if (
      isSubtreeEndpoint(edge.source) ||
      isSubtreeEndpoint(edge.target)
    ) {
      continue
    }

    if (!map.has(edge.source)) {
      map.set(edge.source, new Set())
    }

    map.get(edge.source).add(edge.target)
  }

  return map
})

// Alle erreichbaren Nachfahren je Node. Iterativ und zyklensicher, weil
// Altdaten theoretisch Zyklen enthalten können.
// Bewusst nur über die Kind-Map (also über die Kanten): Beim Node-Drag
// ändern sich die Positionen, nicht die Hierarchie – so bleibt das
// Ergebnis zwischen zwei Drag-Frames unverändert.
const collapseDescendantsByNode = computed(() => {
  const result = new Map()

  for (const nodeId of collapseChildMap.value.keys()) {
    const visited = new Set()
    const stack = [...(collapseChildMap.value.get(nodeId) ?? [])]

    while (stack.length) {
      const id = stack.pop()

      if (id === nodeId || visited.has(id)) {
        continue
      }

      visited.add(id)

      const children = collapseChildMap.value.get(id)

      if (children) {
        stack.push(...children)
      }
    }

    if (visited.size) {
      result.set(nodeId, visited)
    }
  }

  return result
})

/**
 * Primärer Eltern-Node je Node – dieselbe Gewichtung wie das Baum-Layout
 * (Prerequisite > Empfohlen > Möglichkeit > Verwandt, Gleichstand = erste
 * Kante). Grundlage für „diesen Skill am Parent einklappen“: der Parent
 * zeigt den eingeklappten Node an und klappt ihn wieder auf.
 */
const primaryParentMap = computed(() => {
  const parentOf = new Map()
  const priorityOf = new Map()

  for (const edge of edges.value) {
    if (
      isSubtreeEndpoint(edge.source) ||
      isSubtreeEndpoint(edge.target)
    ) {
      continue
    }

    const priority = rawLayoutEdgePriority(edge)

    if (!priority) {
      continue
    }

    if (priority > (priorityOf.get(edge.target) ?? 0)) {
      priorityOf.set(edge.target, priority)
      parentOf.set(edge.target, edge.source)
    }
  }

  return parentOf
})

const selfCollapsedNodeIdSet = computed(
  () => new Set(selfCollapsedNodeIds.value)
)

// Sichtbar verborgener Block je willentlich zugeklapptem Node: der Node
// selbst plus sein aktueller Zweig. Roots ohne Parent werden ignoriert –
// dort gäbe es keinen Parent-Chevron zum Wiederaufklappen.
const selfCollapsedHiddenByNode = computed(() => {
  const result = new Map()

  for (const id of selfCollapsedNodeIdSet.value) {
    if (
      !primaryParentMap.value.has(id) ||
      !nodes.value.some(node => node.id === id)
    ) {
      continue
    }

    const descendants = collapseDescendantsByNode.value.get(id) ?? new Set()

    result.set(id, new Set([id, ...descendants]))
  }

  return result
})

// Auf den Parent aggregiert, damit dessen Chevron die Zahl der
// eingeklappten (willentlich zugeklappten) Nodes zeigt.
const selfCollapsedHiddenByParent = computed(() => {
  const result = new Map()

  for (const id of selfCollapsedNodeIdSet.value) {
    const parentId = primaryParentMap.value.get(id)
    const hidden = selfCollapsedHiddenByNode.value.get(id)

    if (!parentId || !hidden) {
      continue
    }

    if (!result.has(parentId)) {
      result.set(parentId, new Set())
    }

    const target = result.get(parentId)

    for (const hiddenId of hidden) {
      target.add(hiddenId)
    }
  }

  return result
})

const collapsedNodeIdSet = computed(
  () => new Set(collapsedNodeIds.value)
)

/**
 * Wirksame Nachfahren je eingeklapptem Node. Maßgeblich ist der Snapshot
 * vom Einklapp-Zeitpunkt – aber nur für Nodes, die heute noch existieren
 * und noch Nachfahren sind. Dadurch:
 * - neu verbundene Nodes (nicht im Snapshot) bleiben sichtbar,
 * - getrennte Alt-Nachfahren tauchen wieder auf,
 * - Altbestand ohne Snapshot nutzt weiterhin die Live-Nachfahren.
 */
const collapsedHiddenDescendantsByNode = computed(() => {
  const result = new Map()

  for (const id of collapsedNodeIdSet.value) {
    const live = collapseDescendantsByNode.value.get(id)
    const stored = collapsedSnapshots.value?.[id]

    if (Array.isArray(stored)) {
      const frozen = live
        ? [...stored].filter(childId => live.has(childId))
        : []

      result.set(id, new Set(frozen))
      continue
    }

    if (live) {
      result.set(id, live)
    }
  }

  return result
})

// Branch-Isolation: sichtbar bleiben der gewählte Node und alle Nachfahren.
const isolatedNodeIdSet = computed(() => {
  const id = isolatedNodeId.value

  if (!id || !nodes.value.some(node => node.id === id)) {
    return null
  }

  const descendants = collapseDescendantsByNode.value.get(id)

  return new Set([id, ...(descendants ?? [])])
})

// Sichtbarkeit: Ein Node verschwindet, sobald er Nachfahre eines
// eingeklappten Nodes ist. Der eingeklappte Node selbst bleibt sichtbar.
// Bei aktiver Branch-Isolation bleibt nur dieser Branch sichtbar.
const hiddenNodeIds = computed(() => {
  const hidden = new Set()

  for (const id of collapsedNodeIdSet.value) {
    const descendants = collapsedHiddenDescendantsByNode.value.get(id)

    if (!descendants) {
      continue
    }

    for (const childId of descendants) {
      hidden.add(childId)
    }
  }

  // Willentlich zugeklappte Nodes: Node + Zweig ausblenden. Der Parent
  // zeigt sie über seinen Chevron als eingeklappt an.
  for (const ids of selfCollapsedHiddenByNode.value.values()) {
    for (const id of ids) {
      hidden.add(id)
    }
  }

  const isolated = isolatedNodeIdSet.value

  if (isolated) {
    const snapshot = isolatedSnapshot.value

    for (const node of nodes.value) {
      if (isolated.has(node.id)) {
        continue
      }

      // Ohne Snapshot (Altfall) wie bisher alles außerhalb des Branches.
      if (snapshot.size > 0 && !snapshot.has(node.id)) {
        continue
      }

      hidden.add(node.id)
    }
  }

  return hidden
})

// Sicherheitsnetz: Flache Modi dürfen niemals alle Nodes ausblenden.
watch([hiddenNodeIds, treeMode], () => {
  if (treeMode.value === 'default' || nodes.value.length === 0) {
    return
  }

  if (hiddenNodeIds.value.size < nodes.value.length) {
    return
  }

  collapsedNodeIds.value = []
  selfCollapsedNodeIds.value = []
  collapsedSnapshots.value = {}
  isolatedNodeId.value = null
  isolatedSnapshot.value = new Set()
}, {flush: 'post'})

function toggleNodeCollapse(nodeId) {
  const next = new Set(collapsedNodeIds.value)
  const nextSnapshots = {...collapsedSnapshots.value}
  const foldedDirectIds = selfCollapsedNodeIds.value.filter(
    id => primaryParentMap.value.get(id) === nodeId
  )
  const clearFolded = () => {
    if (foldedDirectIds.length === 0) {
      return
    }

    const foldedSet = new Set(foldedDirectIds)

    selfCollapsedNodeIds.value = selfCollapsedNodeIds.value.filter(
      id => !foldedSet.has(id)
    )
  }

  let opened = false

  if (next.has(nodeId)) {
    next.delete(nodeId)
    delete nextSnapshots[nodeId]
    // Aufklappen zeigt auch die willentlich zugeklappten Kinder wieder.
    clearFolded()
    opened = true
  } else if (
    (selfCollapsedHiddenByParent.value.get(nodeId)?.size ?? 0) > 0
  ) {
    // Nur willentlich zugeklappte Kinder: Der Chevron klappt sie auf,
    // statt den ganzen Zweig zuzumachen.
    clearFolded()
    opened = true
  } else {
    next.add(nodeId)

    // Nur die JETZT verbundenen Nachfahren einfrieren. Nodes, die später
    // an diesen Parent gehängt werden, bleiben sichtbar und zählen nicht
    // in das Badge.
    const live = collapseDescendantsByNode.value.get(nodeId)
    nextSnapshots[nodeId] = live ? [...live] : []
  }

  collapsedNodeIds.value = [...next]
  collapsedSnapshots.value = nextSnapshots

  setCanvasHistoryLabel(opened ? 'Zweig ausklappen' : 'Zweig einklappen')

  if (opened) {
    scheduleAutoLayout()
    commitCanvasHistory('Zweig ausklappen')
  } else {
    commitCanvasHistory('Zweig einklappen')
  }

  // Das Detail-Panel darf keinen gerade ausgeblendeten Node anzeigen.
  if (
    selectedNode.value &&
    hiddenNodeIds.value.has(selectedNode.value.id)
  ) {
    selectedNode.value = null
    detailEditMode.value = false
  }

  hoveredEdge.value = null
}

/**
 * „Willentlich zugeklappt“: Genau diesen Skill in seinen übergeordneten
 * Node einklappen. Setzt ausschließlich diesen Tag – die normale
 * Zweig-Einklappung (`collapsedNodeIds`) bleibt unberührt.
 */
function toggleNodeSelfCollapse(nodeId) {
  if (!primaryParentMap.value.has(nodeId)) {
    return
  }

  if (!selfCollapsedNodeIdSet.value.has(nodeId)) {
    selfCollapsedNodeIds.value = [...selfCollapsedNodeIds.value, nodeId]
  }

  if (selectedNode.value?.id === nodeId) {
    selectedNode.value = null
    detailEditMode.value = false
  }

  hoveredEdge.value = null
}

/**
 * Entfernt das Zweig-Einklappen eines Parents (ohne willentliche Tags
 * anzufassen). Wird von allen drei Ausklapp-Optionen genutzt.
 */
function expandNodeBranch(nodeId) {
  if (!collapsedNodeIdSet.value.has(nodeId)) {
    return
  }

  const next = new Set(collapsedNodeIds.value)
  const nextSnapshots = {...collapsedSnapshots.value}

  next.delete(nodeId)
  delete nextSnapshots[nodeId]

  collapsedNodeIds.value = [...next]
  collapsedSnapshots.value = nextSnapshots

  scheduleAutoLayout()
}

/** „Alles ausklappen“: Zweig und ALLE Ebenen darunter öffnen. */
function expandAllBelow(nodeId) {
  const descendants = collapseDescendantsByNode.value.get(nodeId)

  expandNodeBranch(nodeId)

  if (!descendants?.size) {
    commitCanvasHistory('Alles ausklappen')
    return
  }

  // Auch verschachtelte Zweig-Einklappungen lösen – sonst bleiben
  // Enkel/Kinder unter einem anderen Chevron zu.
  const nextCollapsed = collapsedNodeIds.value.filter(
    id => !descendants.has(id)
  )
  const nextSnapshots = {...collapsedSnapshots.value}

  for (const id of descendants) {
    delete nextSnapshots[id]
  }

  if (nextCollapsed.length !== collapsedNodeIds.value.length) {
    collapsedNodeIds.value = nextCollapsed
  }

  collapsedSnapshots.value = nextSnapshots

  const nextSelf = selfCollapsedNodeIds.value.filter(
    id => !descendants.has(id)
  )

  if (nextSelf.length !== selfCollapsedNodeIds.value.length) {
    selfCollapsedNodeIds.value = nextSelf
  }

  scheduleAutoLayout()
  commitCanvasHistory('Alles ausklappen')
}

/** „Gesamten Tree ausklappen“: alle Einklapp-Zustände im Tree lösen. */
function expandWholeTree() {
  collapsedNodeIds.value = []
  collapsedSnapshots.value = {}
  selfCollapsedNodeIds.value = []

  if (
    selectedNode.value &&
    hiddenNodeIds.value.has(selectedNode.value.id)
  ) {
    selectedNode.value = null
    detailEditMode.value = false
  }

  hoveredEdge.value = null

  scheduleAutoLayout()
  commitCanvasHistory('Gesamten Tree ausklappen')
}

/** „Nur die nicht willentlichen ausklappen“: Tags bleiben bestehen. */
function expandKeepFoldedBelow(nodeId) {
  expandNodeBranch(nodeId)
  commitCanvasHistory('Zweig ausklappen')
}

/**
 * „Eine Ebene ausklappen“: Den Node selbst öffnen, die direkten Kinder
 * sichtbar machen, aber deren Nachfahren wieder zuklappen. So erscheint
 * genau die nächste Ebene, nicht der ganze Zweig.
 */
function expandOneLevelBelow(nodeId) {
  const next = new Set(collapsedNodeIds.value)
  const nextSnapshots = {...collapsedSnapshots.value}
  const liveChildren = [...(collapseChildMap.value.get(nodeId) ?? [])]
  const foldedDirectIds = selfCollapsedNodeIds.value.filter(
    id => primaryParentMap.value.get(id) === nodeId
  )

  // Immer den Node selbst öffnen – egal ob Branch- oder Fold-Zustand.
  next.delete(nodeId)
  delete nextSnapshots[nodeId]

  const directChildren = [...new Set([...liveChildren, ...foldedDirectIds])]
  const directSet = new Set(directChildren)

  // Direkte Kinder auf jeden Fall sichtbar machen.
  selfCollapsedNodeIds.value = selfCollapsedNodeIds.value.filter(
    id => !directSet.has(id)
  )

  // Deren Nachfahren wieder zuklappen: genau eine Ebene bleibt sichtbar.
  for (const childId of directChildren) {
    const descendants = collapseDescendantsByNode.value.get(childId)

    if (!descendants?.size) {
      continue
    }

    next.add(childId)
    nextSnapshots[childId] = [...descendants]
  }

  collapsedNodeIds.value = [...next]
  collapsedSnapshots.value = nextSnapshots

  if (
    selectedNode.value &&
    hiddenNodeIds.value.has(selectedNode.value.id)
  ) {
    selectedNode.value = null
    detailEditMode.value = false
  }

  hoveredEdge.value = null

  scheduleAutoLayout()
  commitCanvasHistory('Eine Ebene ausklappen')
}

/**
 * Einen einzelnen willentlich zugeklappten Node zeigen: Parent-Zweig
 * öffnen, den eigenen Tag und die Tags gefalteter Vorfahren bis zum
 * Parent lösen (sonst bliebe er unter einem anderen Fold verborgen).
 */
function expandFoldedNode({parentId, nodeId}) {
  expandNodeBranch(parentId)

  const next = new Set(selfCollapsedNodeIds.value)
  next.delete(nodeId)

  let cursor = primaryParentMap.value.get(nodeId)
  let guard = 0

  while (cursor && cursor !== parentId && guard < 64) {
    next.delete(cursor)
    cursor = primaryParentMap.value.get(cursor)
    guard++
  }

  selfCollapsedNodeIds.value = [...next]

  scheduleAutoLayout()
  commitCanvasHistory('Node ausklappen')
}

/**
 * Alles außer dem Branch unter `nodeId` ausblenden. Erneutes Auslösen
 * auf demselben Node hebt die Isolation wieder auf.
 */
function toggleNodeIsolation(nodeId) {
  const nextId = isolatedNodeId.value === nodeId ? null : nodeId

  if (!nextId) {
    isolatedSnapshot.value = new Set()
  } else {
    // Hidden-Stand beim Isolieren einfrieren: neu verbundene Nodes (auch
    // oberhalb des Branches) werden dadurch nicht mit ausgeblendet.
    const branch = new Set([
      nextId,
      ...(collapseDescendantsByNode.value.get(nextId) ?? [])
    ])
    const snapshot = new Set()

    for (const node of nodes.value) {
      if (!branch.has(node.id)) {
        snapshot.add(node.id)
      }
    }

    isolatedSnapshot.value = snapshot
  }

  isolatedNodeId.value = nextId

  if (
    selectedNode.value &&
    hiddenNodeIds.value.has(selectedNode.value.id)
  ) {
    selectedNode.value = null
    detailEditMode.value = false
  }

  hoveredEdge.value = null
}

/*
 * Zoom x2 (Setting „Zoom x2 on hover/select“): nur EINZELauswahl.
 * - Detail-Auswahl (Klick im View-Modus) → genau ein Node.
 * - Mehrfachauswahl (Strg/Box, `getSelectedNodes`) → nie zoomen.
 */
const zoomSelectedNodeIds = computed(() => {
  if (!skillTreeSettingsStore.nodeHoverZoom) {
    return new Set()
  }

  const multiSelected = getSelectedNodes.value ?? []

  if (multiSelected.length > 1) {
    return new Set()
  }

  if (multiSelected.length === 1) {
    return new Set([multiSelected[0].id])
  }

  const focusedId = selectedNode.value?.id ?? zoomFocusNodeId.value

  return focusedId ? new Set([focusedId]) : new Set()
})

// 2×-Ansicht per Doppelklick für alle Node-Typen (SkillNode schaltet lokal
// über `.skill-node--expanded`; alle übrigen über die Wrapper-Klasse).
const expandedZoomNodeIds = ref(new Set())

function toggleNodeZoom(nodeId) {
  if (!nodeId) {
    return
  }

  const next = new Set(expandedZoomNodeIds.value)

  if (next.has(nodeId)) {
    next.delete(nodeId)
  } else {
    next.add(nodeId)
  }

  expandedZoomNodeIds.value = next
}

watch(loadedTreeId, () => {
  expandedZoomNodeIds.value = new Set()
})

const flowNodes = computed(() => {
  const heatMap = skillHighlightHeat.value
  const heatStyle = skillTreeSettingsStore.skillHighlightStyle
  const hierarchicalMode = treeMode.value === 'default'
  const nodeById = new Map(nodes.value.map(node => [node.id, node]))
  const nodeOrder = new Map(
    nodes.value.map((node, index) => [node.id, index])
  )
  const selectedFocusId = selectedNode.value?.id ?? null
  const zoomFocusId = zoomFocusNodeId.value

  const skillNodes = nodes.value.map(node => {
    const size = nodeDimensions.value[node.id] || DEFAULT_NODE_SIZE
    const nodeTitles = titleListOf(node.data)
    const titleCycleCount = nodeTitles.length
    const rawTitleCycleIndex = Number(titleDisplayIndex.value[node.id]) || 0
    const titleCycleIndex = titleCycleCount > 1
      ? ((rawTitleCycleIndex % titleCycleCount) + titleCycleCount) % titleCycleCount
      : 0
    const displayedTitle = titleCycleIndex > 0
      ? nodeTitles[titleCycleIndex]
      : node.data?.title
    const collapsed = collapsedNodeIdSet.value.has(node.id)
    const foldedHidden = selfCollapsedHiddenByParent.value.get(node.id)
    const folded = !collapsed && (foldedHidden?.size ?? 0) > 0
    const collapsedForUi = collapsed || folded
    const hiddenForNode = new Set()
    const descendants = collapseDescendantsByNode.value.get(node.id)

    if (collapsed) {
      for (const id of collapsedHiddenDescendantsByNode.value.get(node.id) ?? []) {
        hiddenForNode.add(id)
      }
    }

    if (folded) {
      for (const id of foldedHidden) {
        hiddenForNode.add(id)
      }
    }

    // Ausklapp-Menü: Nur DIREKT unter diesem Node willentlich zugeklappte
    // Nodes. Weiter unten liegende Tags gehören zu ihrem jeweiligen Parent
    // und haben hier nichts zu suchen (sonst erscheint „Alles ausklappen“
    // ohne echte Auswahl).
    const foldedDescendants = []

    for (const id of selfCollapsedNodeIdSet.value) {
      if (
        primaryParentMap.value.get(id) !== node.id ||
        !selfCollapsedHiddenByNode.value.has(id)
      ) {
        continue
      }

      const target = nodeById.get(id)

      if (target) {
        foldedDescendants.push({
          id,
          title: target.data?.title || 'Unbenannter Skill',
          order: nodeOrder.get(id) ?? 0
        })
      }
    }

    foldedDescendants.sort((a, b) => a.order - b.order)

    // Ausgewählte Skills bleiben in normaler Ansicht: Der Hervorhebungs-/
    // Fokusfilter (Glow/Fade/Ring) wirkt nur auf nicht ausgewählte Nodes.
    const isDetailSelected = selectedFocusId === node.id ||
      zoomFocusId === node.id
    const heat = isDetailSelected ? null : heatMap.get(node.id)
    const hasHeat = heat != null &&
      node.type !== 'header' &&
      node.type !== 'externalLink' &&
      node.type !== 'class'

    return {
      ...node,
      // Ansichtsmodus: Der geöffnete Skill bekommt denselben Auswahl-Ring
      // wie im Edit-Modus – rein visuell, ohne Vue-Flow-Selektion.
      class: [
        node.class,
        isDetailSelected
          ? 'detail-selected'
          : '',
        zoomSelectedNodeIds.value.has(node.id)
          ? 'node-zoom2x--selected'
          : '',
        hasHeat ? `skill-heat skill-heat--${heatStyle}` : ''
      ].filter(Boolean).join(' ') || undefined,
      style: hasHeat
        ? {...(node.style && typeof node.style === 'object' ? node.style : {}), ...heatStyleVars(heat)}
        : node.style,
      // Eingeklappte Zweige bleiben im Store/State, werden aber nicht
      // gerendert. `hidden` statt Entfernen aus dem Array: Positionen und
      // Messungen bleiben erhalten, und Vue Flow meldet keine Löschung.
      hidden: hiddenNodeIds.value.has(node.id),
      position: {
        x: node.position.x - size.width / 2,
        y: node.position.y - size.height / 2
      },
      data: {
        ...node.data,
        ...(titleCycleIndex > 0 ? {title: displayedTitle} : {}),
        titleCycleCount,
        titleCycleIndex,
        // Stabile Node-ID für Overlay-Aktionen (Einklapp-Chevrons).
        id: node.data?.id ?? node.id,
        collapsed: hierarchicalMode && collapsedForUi,
        // Anzahl der Nodes unterhalb (Badge): bei eingeklappten Nodes der
        // eingefrorene Stand, bei willentlich zugeklappten Kindern deren
        // verborgener Block, sonst die aktuellen Nachfahren (nötig, damit
        // der Einklapp-Chevron erscheint).
        descendantCount: hierarchicalMode
          ? (collapsedForUi ? hiddenForNode.size : (descendants?.size ?? 0))
          : 0,
        // Ausklapp-Menü: Roh-Zustand (nicht `collapsedForUi`) steuert, ob
        // „nur die nicht willentlichen“ eine echte Option ist.
        branchCollapsed: hierarchicalMode && collapsed,
        foldedDescendants: hierarchicalMode
          ? foldedDescendants.map(({id, title}) => ({id, title}))
          : [],
        // Gemeinsame Einklapp-Steuerung für ALLE Node-Typen
        // (`NodeBranchControls`): Isolieren nur im Haupt-Tree, Selbst-
        // Einklappen nur mit Parent.
        canIsolate: hierarchicalMode && !node.data?.embeddedTreeId,
        canSelfFold: hierarchicalMode &&
          !node.data?.embeddedTreeId &&
          primaryParentMap.value.has(node.id),
        isolated: isolatedNodeId.value === node.id,
        // Für die Hover-Hervorhebung im Node selbst. Ein normaler Klick
        // (auch Tap) hält die Einklapp-Chevrons sichtbar – wichtig für
        // Node-Typen ohne Detail-Panel (Text/Inhalt/Link/Klasse).
        detailSelected: isDetailSelected
      }
    }
  })

  const allNodes = [
    ...subtreeFrameNodes.value,
    ...skillNodes,
    ...embeddedSubtreeNodes.value,
    ...subtreeCardNodes.value
  ]

  if (expandedZoomNodeIds.value.size === 0) {
    return allNodes
  }

  return allNodes.map(node => {
    if (!expandedZoomNodeIds.value.has(node.id)) {
      return node
    }

    const currentClass = typeof node.class === 'string'
      ? node.class
      : (Array.isArray(node.class) ? node.class.join(' ') : '')

    return {
      ...node,
      class: [currentClass, 'node-zoom2x--expanded'].filter(Boolean).join(' ')
    }
  })
})


/*
 * Kanten-Design nach Ziel-Node
 *
 * Die Linie richtet sich immer nach dem "nächsten" Node, also dem
 * abhängigen Ziel-Skill – nicht nach dem Ausgangs-Node:
 *
 *   Ziel mastered   → Gold, wie der Mastered-Rahmen des Nodes
 *   Ziel active     → Rarity-Farbe des Ziel-Nodes
 *   Ziel available  → neutrales Grau, leicht transparent (wie der
 *                     Verfügbar-Filter der Nodes)
 *   Ziel locked     → neutrales Grau, stärker transparent
 *
 * Der Linientyp bestimmt nur noch die Strichart (durchgezogen,
 * gestrichelt, gepunktet) – nicht mehr die Farbe.
 */
const EDGE_RARITY_COLORS = {
  common: 'var(--skill-node-color-common, #d1d5db)',
  uncommon: 'var(--skill-node-color-uncommon, #22c55e)',
  rare: 'var(--skill-node-color-rare, #3b82f6)',
  epic: 'var(--skill-node-color-epic, #a855f7)',
  legendary: 'var(--skill-node-color-legendary, #f97316)'
}

const EDGE_MASTERED_COLOR = 'var(--skill-node-color-mastered, #f6c453)'
const EDGE_INACTIVE_COLOR = '#d1d5db'
// Im Light Mode ist #d1d5db auf weißem Canvas kaum sichtbar.
const EDGE_INACTIVE_COLOR_LIGHT = '#94a3b8'
const EDGE_AVAILABLE_OPACITY = 0.5
const EDGE_LOCKED_OPACITY = 0.2
const EDGE_LOCKED_OPACITY_SOLID = 0.45
// "Verwandt" ist ohne Fokus kaum sichtbar (aber nicht entfernt) und
// leuchtet erst auf, wenn einer der Endpunkte anvisiert ist.
const EDGE_RELATED_OPACITY = 0.06
// Cross-/360°-Kanten tragen die Struktur und bleiben sichtbar.
const EDGE_CROSS_OPACITY = 0.6

const edgeInactiveColor = computed(() =>
  $q.dark.isActive ? EDGE_INACTIVE_COLOR : EDGE_INACTIVE_COLOR_LIGHT
)

// Rarity "common" nutzt denselben neutralen Grauton – außer ein
// Farb-/Glow-System (z. B. Heaven/Hell) setzt `--skill-node-edge-common`.
const edgeCommonColor = computed(() => {
  const fallback = $q.dark.isActive ? '#d1d5db' : '#94a3b8'

  return `var(--skill-node-edge-common, ${fallback})`
})

// Fokus für "Verwandt": Hover über einem Node oder der im Detail-Panel
// geöffnete Node.
const hoveredNodeId = ref(null)

const focusedNodeIds = computed(() => {
  const ids = new Set()

  if (hoveredNodeId.value) {
    ids.add(hoveredNodeId.value)
  }

  if (selectedNode.value?.id) {
    ids.add(selectedNode.value.id)
  }

  return ids
})

// Kanten, die einen "Branch" definieren. "Verwandt" ist nur eine
// Querverbindung und zählt weder für die Farb-Durchreichung noch für
// den Mastered-Status eines Headers. "Möglichkeit" ist dagegen ein
// echter Weg und wird durchgereicht.
const BRANCH_EDGE_TYPES = ['prerequisite', 'recommended', 'possibility']

/**
 * Hauptpfad-Kette (Q) für die Darstellung. Dieselbe Logik wie im Layout:
 * längste zusammenhängende Q-Kette über gerichtete Kanten, Prerequisite
 * zuerst. Ohne Q bleibt die Liste leer.
 */
const hauptpfadChainIds = computed(() => {
  const tierMap = buildFocusTierMap()

  if (![...tierMap.values()].includes(4)) {
    return []
  }

  return findHauptpfadChain(
    new Map(nodes.value.map(node => [node.id, true]))
  )
})

/** Kanten zwischen zwei aufeinanderfolgenden Q-Nodes der Kette. */
const hauptpfadEdgeIds = computed(() => {
  const chain = hauptpfadChainIds.value

  if (chain.length < 2) {
    return new Set()
  }

  const pairs = new Set()

  for (let index = 1; index < chain.length; index++) {
    pairs.add(`${chain[index - 1]}=>${chain[index]}`)
  }

  return new Set(
    edges.value
      .filter(edge => pairs.has(`${edge.source}=>${edge.target}`))
      .map(edge => edge.id)
  )
})

/**
 * Zusammenhängende Q-Gruppen (ungerichtet): 1 = eine Kette, >1 = unterbrochen.
 * Nur ein Hinweis im Layout-Dialog, keine Sperre.
 */
const hauptpfadComponents = computed(() => {
  const qIds = new Set(
    nodes.value
      .filter(node => normalizeFocusTier(node?.data?.focusTier) === 4)
      .map(node => node.id)
  )

  if (qIds.size === 0) {
    return {count: 0, components: 0}
  }

  const adjacency = new Map([...qIds].map(id => [id, []]))

  for (const edge of edges.value) {
    if (
      !qIds.has(edge.source) ||
      !qIds.has(edge.target) ||
      isSubtreeEndpoint(edge.source) ||
      isSubtreeEndpoint(edge.target)
    ) {
      continue
    }

    adjacency.get(edge.source).push(edge.target)
    adjacency.get(edge.target).push(edge.source)
  }

  const seen = new Set()
  let components = 0

  for (const id of qIds) {
    if (seen.has(id)) {
      continue
    }

    components++
    const stack = [id]

    while (stack.length > 0) {
      const current = stack.pop()

      if (seen.has(current)) {
        continue
      }

      seen.add(current)
      stack.push(...(adjacency.get(current) ?? []))
    }
  }

  return {count: qIds.size, components}
})

const flowEdges = computed(() => {
  const allNodes = [...nodes.value, ...embeddedSubtreeNodes.value]
  const targetNodes = {}

  for (const node of allNodes) {
    targetNodes[node.id] = node
  }

  // Karten/Frames können gelöscht/umgeschaltet werden; Kanten zu nicht
  // (mehr) existierenden Nodes würden sonst als Geisterkanten hängen.
  // Bewusst nicht ueber `flowNodes` (Positionen): So loest ein Node-Drag
  // keine Neuberechnung aller Kanten aus.
  const validNodeIds = new Set([
    ...nodes.value.map(node => node.id),
    ...embeddedSubtreeNodes.value.map(node => node.id),
    ...subtreeFrameNodes.value.map(node => node.id),
    ...subtreeCardNodes.value.map(node => node.id)
  ])

  const allEdges = [...edges.value, ...embeddedSubtreeEdges.value].filter(
    edge => validNodeIds.has(edge.source) && validNodeIds.has(edge.target)
  )

  /*
   * Header sind nur strukturell. Für die Linienfarbe zählt der nächste
   * echte Skill hinter dem Header – die Farbe wird also durch einen
   * oder mehrere Header hindurch "durchgereicht".
   *
   * Bei mehreren Zweigen wird der erste Branch-Zweig verwendet
   * (prerequisite vor recommended, "verwandt" zählt nicht).
   */
  const resolvedHeaderTargets = new Map()

  const resolveColorTarget = (nodeId, visited = new Set()) => {
    const node = targetNodes[nodeId]

    if (!node) {
      return null
    }

    if (
      node.type !== 'header' &&
      node.type !== 'externalLink' &&
      node.type !== 'class'
    ) {
      return node
    }

    if (resolvedHeaderTargets.has(nodeId)) {
      return resolvedHeaderTargets.get(nodeId)
    }

    if (visited.has(nodeId)) {
      return null
    }

    visited.add(nodeId)

    const branchEdges = allEdges.filter(edge =>
      edge.source === nodeId &&
      BRANCH_EDGE_TYPES.includes(edge.data?.type)
    )

    const candidateEdges = branchEdges.length
      ? branchEdges
      : allEdges.filter(edge =>
        edge.source === nodeId &&
        edge.data?.type !== 'related'
      )

    let resolved = null

    for (const edge of candidateEdges) {
      resolved = resolveColorTarget(edge.target, visited)

      if (resolved) {
        break
      }
    }

    resolvedHeaderTargets.set(nodeId, resolved)

    return resolved
  }

  const transparent = skillTreeSettingsStore.transparentMode

  // Ansicht: Kanten enden am Node-Rahmen (Anker).
  // Edit: Kanten laufen von Greifpunkt zu Greifpunkt, weil diese außerhalb
  // des Nodes sitzen und sonst neben der Linie stünden.
  const editing = isEditMode.value
  const mode = treeMode.value

  return allEdges.map(edge => {
    const isEmbeddedEdge = edge.id.startsWith('subtree-edge:')

    const sourceCenter = mode === 'universe' &&
      targetNodes[edge.source]?.type === 'skill'
    const targetCenter = mode === 'universe' &&
      targetNodes[edge.target]?.type === 'skill'
    const centerMode = mode === 'universe'

    const sideFor = (kind, field) => {
      if (mode === 'universe') {
        const isCenter = kind === 'source' ? sourceCenter : targetCenter

        // Skill-Nodes: Center-Handle. Alle anderen Node-Typen: ihr oberer
        // Handle, der im Universe-Modus per CSS ebenfalls mittig sitzt.
        return isCenter ? 'center' : 'top'
      }

      if (mode !== 'compass' || isEmbeddedEdge) {
        return kind === 'source' ? 'bottom' : 'top'
      }

      const stored = edge.data?.[field]

      return ['top', 'bottom', 'left', 'right'].includes(stored)
        ? stored
        : (kind === 'source' ? 'bottom' : 'top')
    }

    const sourceHandle = `${editing && !isEmbeddedEdge ? 'grab' : 'anchor'}-${sideFor('source', 'sourceSide')}`
    const targetHandle = `${editing && !isEmbeddedEdge ? 'grab' : 'anchor'}-${sideFor('target', 'targetSide')}`

    // Header-Ziele liefern den nächsten echten Skill (rekursiv).
    const targetNode =
      resolveColorTarget(edge.target) ?? targetNodes[edge.target]

    const targetState = targetNode?.data?.state ?? 'locked'
    const targetRarity = targetNode?.data?.rarity ?? 'common'

    let edgeColor = edgeInactiveColor.value
    let edgeOpacity = 1

    const touchesSubtree =
      isSubtreeEndpoint(edge.source) ||
      isSubtreeEndpoint(edge.target)

    if (touchesSubtree) {
      // Reine Verknüpfung: neutral, voll sichtbar – kein State-Fluss.
      edgeColor = edgeInactiveColor.value
      edgeOpacity = 1
    } else if (isSkillMastered(targetNode)) {
      // Gemeistert bleibt golden, auch wenn der Skill ausgeschaltet ist –
      // dann wie „verfügbar“ gedämpft.
      edgeColor = EDGE_MASTERED_COLOR
      edgeOpacity = targetState === 'available'
        ? EDGE_AVAILABLE_OPACITY
        : 1
    } else if (targetState === 'active') {
      edgeColor = targetRarity === 'common'
        ? edgeCommonColor.value
        : (EDGE_RARITY_COLORS[targetRarity] ?? edgeCommonColor.value)
    } else if (targetState === 'available') {
      edgeOpacity = EDGE_AVAILABLE_OPACITY
    } else if (
      targetNode?.type === 'externalLink' ||
      targetNode?.type === 'text' ||
      targetNode?.type === 'content' ||
      targetNode?.type === 'teleport'
    ) {
      // Info-Nodes ohne eigenen Status: neutrale Linie, voll sichtbar.
      edgeColor = edgeInactiveColor.value
      edgeOpacity = 1
    } else {
      edgeOpacity = transparent ? EDGE_LOCKED_OPACITY : EDGE_LOCKED_OPACITY_SOLID
    }

    // "Verwandt" ist dauerhaft dezent und leuchtet nur beim Fokus auf.
    const isRelatedEdge = edge.data?.type === 'related'
    const crossConnection = mode !== 'default' ||
      ['left', 'right', 'center'].includes(edge.data?.sourceSide) ||
      ['left', 'right', 'center'].includes(edge.data?.targetSide)
    const relatedFocused = isRelatedEdge && (
      focusedNodeIds.value.has(edge.source) ||
      focusedNodeIds.value.has(edge.target)
    )

    if (isRelatedEdge) {
      // Cross-/360°-Verbindungen sind die eigentliche Struktur → sichtbar.
      edgeOpacity = crossConnection
        ? (relatedFocused ? 1 : EDGE_CROSS_OPACITY)
        : (relatedFocused ? 1 : EDGE_RELATED_OPACITY)
    }

    const isHauptpfadEdge = hauptpfadEdgeIds.value.has(edge.id)

    // Hauptpfad bleibt immer voll sichtbar, auch bei "Verwandt".
    if (isHauptpfadEdge) {
      edgeOpacity = 1
    }

    const flowEdge = {
      ...edge,
      sourceHandle,
      targetHandle,
      // Kante verschwindet mit einem eingeklappten Endpunkt.
      hidden:
        hiddenNodeIds.value.has(edge.source) ||
        hiddenNodeIds.value.has(edge.target),
      data: {
        ...edge.data,
        // Sub-Tree-/Karten-Kanten sind nur Verweise: „Voraussetzung“ ist
        // dort nie erlaubt, auch bei Altbeständen.
        type: (
          (edge.source?.startsWith('subtree-card-') ||
            edge.source?.startsWith('subtree-frame-') ||
            edge.target?.startsWith('subtree-card-') ||
            edge.target?.startsWith('subtree-frame-')) &&
          edge.data?.type === 'prerequisite'
        )
          ? 'related'
          : edge.data?.type,
        targetState,
        targetRarity,
        edgeColor,
        edgeOpacity,
        relatedFocused,
        hauptpfad: isHauptpfadEdge,
        // Path-Stil: SkillEdge wählt danach Bézier, 90°-, 45°- oder
        // direkte Linienführung. 360° verbindet immer direkt.
        connectionStyle: centerMode
          ? 'direct'
          : skillTreeSettingsStore.connectionStyle
      }
    }

    // Pfeilspitzen an sehr dezenten Verwandtschaften würden nur stören;
    // sie erscheinen erst mit dem Fokus.
    if (
      skillTreeSettingsStore.connectionArrows &&
      (!isRelatedEdge || relatedFocused)
    ) {
      flowEdge.markerEnd = {
        type: MarkerType.ArrowClosed,
        color: edgeColor
      }
    } else {
      // Beim Ausschalten explizit überschreiben: Ein per `...edge`
      // übernommener Alt-Marker würde sonst stehen bleiben.
      flowEdge.markerEnd = undefined
    }

    return flowEdge
  })
})

// endregion

// region LIFECYCLE HOOKS

// Nach einer Drag-/Zoom-Geste Animationen erst kurz später neu starten:
// verhindert Flackern/Pop-Effekte bei schnellen Gesten (Wheel, Pan, Drag).
const ANIMATION_RESTART_DEBOUNCE_MS = 200
let animationRestartTimer = null

watch(isVueFlowInteracting, async (interacting) => {
  if (interacting) {
    clearTimeout(animationRestartTimer)
    animationRestartTimer = null
    document.documentElement.classList.add('is-vueflow-interacting')
    setNodeAnimationsPaused(true)
    return
  }

  // Pause bis zum Ende des Debounce halten, dann alles gemeinsam starten.
  if (animationRestartTimer !== null) {
    clearTimeout(animationRestartTimer)
  }

  animationRestartTimer = setTimeout(async () => {
    animationRestartTimer = null

    document.documentElement.classList.remove('is-vueflow-interacting')
    setNodeAnimationsPaused(false)

    await nextTick()
    restartOrbAnimations()

    // Ein während der Geste eingetroffener Sync-Stand wird jetzt übernommen.
    if (pendingExternalTreeReload) {
      await adoptExternalTreeState()
    }
  }, ANIMATION_RESTART_DEBOUNCE_MS)
}, { immediate: true })

// Ansicht ↔ Edit: Die Greifpunkte sitzen im Edit-Modus außerhalb des Nodes.
// Vue Flow muss die Handle-Bounds danach neu messen, sonst hängen die
// Kanten noch an der alten (Anker-)Position.
watch(isEditMode, async () => {
  hoveredEdge.value = null
  isEdgeMenuOpen = false
  clearTimeout(edgeBubbleHideTimer)
  showAddMenu.value = false

  // Globaler Bearbeiten-Modus und Detail-Panel synchron halten: Beim
  // Aktivieren ist der Node direkt editierbar, beim Verlassen wieder
  // reine Ansicht. Das Auge im Panel erlaubt weiterhin einen kurzen
  // Blick in die Ansicht, ohne den globalen Modus zu verlassen.
  detailEditMode.value = isEditMode.value && detailPanelEditable.value

  // Außerhalb des Edit-Modus keine Subtree-Drags; der Auswahlmodus bleibt
  // aktiv, damit Mehrfachauswahl auch in der Ansicht funktioniert.
  if (!isEditMode.value) {
    isSubtreeDragMode.value = false
    subtreePointerRootId = null

    if (!isSelectionMode.value) {
      clearNodeSelection()
    }
  }

  // Bild-Verschieben gehört zum Edit-Modus.
  imageEditNodeId.value = null

  await nextTick()
  updateNodeInternals()
})

/**
 * IDs aller Nodes, die beim Subtree-Drag mitwandern.
 * Folgekanten: prerequisite/recommended/possibility; `related` nur dann,
 * wenn ein Node ausschließlich related-Ausgänge hat. External Links und
 * Subtree-Karten bleiben außen vor.
 */
function collectSubtreeDragNodeIds(rootId) {
  const nodeById = new Map(nodes.value.map(node => [node.id, node]))
  const outgoing = new Map()

  for (const edge of edges.value) {
    if (!nodeById.has(edge.source) || !nodeById.has(edge.target)) {
      continue
    }

    if (!outgoing.has(edge.source)) {
      outgoing.set(edge.source, [])
    }

    outgoing.get(edge.source).push({
      id: edge.target,
      type: edge.data?.type ?? 'related'
    })
  }

  const result = new Set()
  const queue = [rootId]

  while (queue.length > 0) {
    const nodeId = queue.shift()
    const links = outgoing.get(nodeId) ?? []
    const strongLinks = links.filter(link => link.type !== 'related')
    const follow = strongLinks.length > 0 ? strongLinks : links

    for (const link of follow) {
      if (link.id === rootId || result.has(link.id)) {
        continue
      }

      const target = nodeById.get(link.id)

      if (!target || target.type === 'externalLink') {
        continue
      }

      result.add(link.id)
      queue.push(link.id)
    }
  }

  return result
}

// Strg+Drag: Vor dem Box-Start die bestehende Auswahl sichern, weil
// Vue Flow sie beim Aufziehen der Box leert. Nach dem Loslassen wird die
// alte Gruppe wieder ergänzt (Datei-Manager-Verhalten).
let selectionPointerSnapshot = null
let canvasPointerDown = null

// „Rausklicken“: Rechtsklick oder Halten (Maus/Touch) ≥ 1,75 s beendet den
// Auswahlmodus. Linker Klick/Drag bleibt Drag/Auswahl.
const SELECTION_EXIT_HOLD_MS = 1750
let selectionExitHold = null

const SELECTION_EXIT_IGNORE = [
  'button',
  'a',
  'input',
  'textarea',
  'select',
  '[contenteditable="true"]',
  '.q-btn',
  '.q-menu',
  '.q-dialog',
  '.skill-detail-panel',
  '.skill-tree-toolbar',
  '.skill-learn-bar',
  '.skill-tree-quick-sliders',
  '.node-resize-handle'
].join(', ')

function selectionExitBlocked(target) {
  return Boolean(target?.closest?.(SELECTION_EXIT_IGNORE))
}

function cancelSelectionExitHold() {
  if (!selectionExitHold) {
    return
  }

  clearTimeout(selectionExitHold.timer)
  window.removeEventListener('pointermove', handleSelectionExitHoldMove)
  window.removeEventListener('pointerup', cancelSelectionExitHold)
  window.removeEventListener('pointercancel', cancelSelectionExitHold)
  selectionExitHold = null
}

function handleSelectionExitHoldMove(event) {
  if (!selectionExitHold) {
    return
  }

  if (
    Math.hypot(
      event.clientX - selectionExitHold.x,
      event.clientY - selectionExitHold.y
    ) > 8
  ) {
    cancelSelectionExitHold()
  }
}

function startSelectionExitHold(event) {
  if (!isSelectionMode.value || event?.button !== 0) {
    return
  }

  if (selectionExitBlocked(event.target)) {
    return
  }

  cancelSelectionExitHold()

  selectionExitHold = {
    x: event.clientX,
    y: event.clientY,
    timer: setTimeout(() => {
      cancelSelectionExitHold()

      if (isSelectionMode.value) {
        isSelectionMode.value = false
      }
    }, SELECTION_EXIT_HOLD_MS)
  }

  window.addEventListener('pointermove', handleSelectionExitHoldMove, {
    passive: true
  })
  window.addEventListener('pointerup', cancelSelectionExitHold, {once: true})
  window.addEventListener('pointercancel', cancelSelectionExitHold, {
    once: true
  })
}

function handleSelectionExitContextMenu(event) {
  if (!isSelectionMode.value) {
    return
  }

  event.preventDefault()
  event.stopPropagation()
  cancelSelectionExitHold()
  isSelectionMode.value = false
}

function handleSelectionPointerDown(event) {
  const historyTargetEl = event?.target
  const historyPanel = historyTargetEl?.closest?.('.skill-detail-panel')

  if (historyPanel) {
    activatePanelHistory()
  } else if (historyTargetEl?.closest?.('.vue-flow, .skill-edge-bubble')) {
    activateCanvasHistory(event)
  }

  if (event?.button !== 0) {
    return
  }

  canvasPointerDown = {x: event.clientX, y: event.clientY}
  startSelectionExitHold(event)

  subtreePointerRootId = null

  // Subtree-Drag: schon beim Pointerdown die ganze Folgegruppe
  // selektieren, damit Vue Flow sie als Gruppe mitzieht.
  if (isSubtreeDragMode.value && isEditMode.value) {
    const nodeElement = event.target?.closest?.('.vue-flow__node')
    const nodeId = nodeElement?.getAttribute('data-id')
    const rootNode = nodes.value.find(node => node.id === nodeId)

    if (rootNode && rootNode.type !== 'externalLink') {
      const descendantIds = collectSubtreeDragNodeIds(rootNode.id)
      const selection = [
        rootNode,
        ...nodes.value.filter(node => descendantIds.has(node.id))
      ]
      const previousMultiState = multiSelectionActive.value

      multiSelectionActive.value = false
      addSelectedNodes(selection)
      multiSelectionActive.value = previousMultiState

      subtreePointerRootId = rootNode.id
    }
  }

  selectionPointerSnapshot = {
    nodes: [...(getSelectedNodes.value ?? [])],
    additive: Boolean(
      event.ctrlKey ||
      event.metaKey ||
      isSelectionMode.value
    ),
    x: event.clientX,
    y: event.clientY
  }
}

function handleSelectionEnd(event) {
  const snapshot = selectionPointerSnapshot
  selectionPointerSnapshot = null

  if (!snapshot?.additive || snapshot.nodes.length === 0) {
    return
  }

  // Reiner Strg+Klick auf die Fläche (ohne Ziehen) soll wie ein
  // Hintergrundklick die Auswahl leeren, nicht wiederherstellen.
  const moved = Math.hypot(
    (event?.clientX ?? snapshot.x) - snapshot.x,
    (event?.clientY ?? snapshot.y) - snapshot.y
  )

  if (moved < 4) {
    return
  }

  const currentIds = new Set(
    (getSelectedNodes.value ?? []).map(node => node.id)
  )
  const missing = snapshot.nodes.filter(
    node => !currentIds.has(node.id) && !node.data?.embeddedTreeId
  )

  if (missing.length === 0) {
    return
  }

  const previousMultiState = multiSelectionActive.value
  multiSelectionActive.value = true
  addSelectedNodes(missing)
  multiSelectionActive.value = previousMultiState
}

/*
 * Additive Box-Auswahl: Vue Flow ersetzt beim Aufziehen die Auswahl in
 * jedem Pointermove durch die Nodes im Rechteck. Dadurch verschwinden
 * bereits per Strg+Klick gewählte Nodes kurzzeitig (und sind beim
 * Loslassen nur über den Snapshot wieder da).
 *
 * Solange die Box aktiv ist, die gesicherte Auswahl nach jedem
 * Auswahl-Update wieder ergänzen. `flush: 'post'` sorgt dafür, dass die
 * Node-Flags von Vue Flow bereits aktualisiert sind; der zusätzliche
 * Paint-Schritt dazwischen entfällt.
 */
watch(
  [() => getSelectedNodes.value.map(node => node.id), userSelectionActive],
  () => {
    const snapshot = selectionPointerSnapshot
    const rect = userSelectionRect.value

    if (!snapshot?.additive || !userSelectionActive.value) {
      return
    }

    // Winzige Bewegung (Strg+Klick mit Jitter) soll weiterhin als
    // Hintergrundklick die Auswahl leeren, nicht wiederherstellen.
    if (!rect || Math.max(rect.width, rect.height) < 4) {
      return
    }

    const currentIds = new Set(
      (getSelectedNodes.value ?? []).map(node => node.id)
    )
    const missing = snapshot.nodes.filter(
      node => !currentIds.has(node.id) && !node.data?.embeddedTreeId
    )

    if (missing.length === 0) {
      return
    }

    const previousMultiState = multiSelectionActive.value
    multiSelectionActive.value = true
    addSelectedNodes(missing)
    multiSelectionActive.value = previousMultiState
  },
  {flush: 'post'}
)

// Toolbar-Auswahlmodus ist einmalig: Sobald die ausgewählten Skills
// tatsächlich verschoben werden, fällt er automatisch aus. Erst beim
// Drag-Stop umschalten, damit mitten im Drag keine Vue-Flow-Props wechseln.
let selectionModeDisablePending = false

function handleNodeDragStart() {
  isVueFlowNodeDragging.value = true

  if (isSelectionMode.value) {
    selectionModeDisablePending = true
  }
}

function handleNodeDragStop(payload) {
  isVueFlowNodeDragging.value = false
  setCanvasHistoryLabel('Node verschieben')
  handleSubtreeCardDragStop(payload)
  handleLayoutNodeDragStop()

  if (selectionModeDisablePending) {
    selectionModeDisablePending = false

    if (isSelectionMode.value) {
      isSelectionMode.value = false
    }
  }

  flushScheduledSkillTreeSave()
  commitCanvasHistory('Node verschieben', {force: true})
}

// Falls Drag-Stop ausbleibt (Pointer-Cancel, Fensterfokus weg), darf der
// Drag-Zustand nicht haengen bleiben (wuerde Animationen dauerhaft pausieren
// und externe Sync-Reloads zurueckhalten).
function abortVueFlowNodeDrag() {
  if (!isVueFlowNodeDragging.value) {
    return
  }

  handleNodeDragStop({})
}

function handleWindowBlur() {
  handleTreePointerLeave()
  abortVueFlowNodeDrag()
}

function handleBeforeUnload() {
  flushScheduledSkillTreeSave()
}

// Auswahlmodus aus → Space-Pan zurücksetzen (sonst bliebe der Zustand
// hängen, wenn man Space beim Umschalten noch hält).
watch(isSelectionMode, enabled => {
  if (!enabled) {
    isSpacePanning.value = false
  }
})

// Library-Menü: immer auf dem Skilltree-Tab starten, schmal.
watch(showTreeMenu, open => {
  if (!open) {
    return
  }

  menuTab.value = 'trees'
})

onUnmounted(() => {
  flushScheduledSkillTreeSave()
  cancelSelectionExitHold()
  clearTimeout(layoutLayerSaveTimer)
  clearTimeout(layoutLayerCommitTimer)
  document.documentElement.classList.remove('is-vueflow-interacting')
  clearTimeout(zoomInteractionTimer)
  clearTimeout(animationRestartTimer)
  clearTimeout(layoutButtonFadeTimer)
  layoutButtonFadeTimer = null
  animationRestartTimer = null
  setNodeAnimationsPaused(false)

  virtualScrollTracking = false
  resetVirtualScroll()

  cancelAnimationFrame(edgeHoverFrame)

  window.removeEventListener('wheel', preventBrowserZoom, {capture: true})
  window.removeEventListener('keydown', preventBrowserZoomKeys, {capture: true})
  disposeSkillTreeKeybinds()
  window.removeEventListener('keydown', handleSelectionPanKeyDown)
  window.removeEventListener('keyup', handleSelectionPanKeyUp)
  window.removeEventListener('keydown', handleMultiSelectKeyDown)
  window.removeEventListener('keyup', handleMultiSelectKeyUp)
  clearTimeout(canvasHistoryTimer)
  clearTimeout(nodeHistoryTimer)
  window.removeEventListener('pointermove', syncMultiSelectModifier)
  window.removeEventListener('blur', resetMultiSelectModifier)
  window.removeEventListener('blur', handleWindowBlur)
  window.removeEventListener('blur', resetSelectionPanning)
  window.removeEventListener('beforeunload', handleBeforeUnload)
  window.removeEventListener('resize', updateViewportWidth)
  window.removeEventListener('resize', handleSettingsMenuResize)

  stopLearningTour()
})

/*
 * Browser-Zoom auf der Skilltree-Seite unterbinden.
 *
 * Vue Flow zoomt selbst; wenn der Browser ein Ctrl/Cmd-Wheel (bzw.
 * Trackpad-Pinch) als Seiten-Zoom interpretiert, "springt" die komplette
 * Seite (Header/Toolbar weg). Der Guard greift seitenweit, solange die
 * Komponente gemountet ist – inkl. Menüs, die in ein Portal gerendert
 * werden.
 */
function preventBrowserZoom (event) {
  if (event.ctrlKey || event.metaKey) {
    event.preventDefault()
  }
}

function preventBrowserZoomKeys (event) {
  if (!(event.ctrlKey || event.metaKey)) {
    return
  }

  if (['+', '-', '=', '_', '0'].includes(event.key)) {
    event.preventDefault()
  }
}

/*
 * Leertaste = temporär pannen.
 *
 * Im Auswahlmodus ist `panOnDrag` deaktiviert, damit Links-Drag die Box
 * aufzieht. Vue Flow erlaubt dann auch kein Links-Pan mehr – deshalb
 * schalten wir während Space auf `panOnDrag=true`
 * um und deaktivieren gleichzeitig die Auswahlbox.
 */
function isTypingTarget (target) {
  const tag = target?.tagName

  return tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    tag === 'BUTTON' ||
    Boolean(target?.isContentEditable)
}

const skillTreeKeybindDisposers = []

function addSkillTreeKeybind(definition) {
  skillTreeKeybindDisposers.push(registerKeybind({
    scope: 'skilltree',
    group: 'Skilltree',
    ...definition
  }))
}

function disposeSkillTreeKeybinds() {
  while (skillTreeKeybindDisposers.length) {
    skillTreeKeybindDisposers.pop()()
  }
}

function handleSkillTreeCopyKeybind() {
  if (isHydrating.value) {
    return false
  }

  // Eine echte Textauswahl gehört dem Browser (Text kopieren).
  const selection = window.getSelection()

  if (selection && !selection.isCollapsed && selection.toString().trim()) {
    return false
  }

  copySelectedNodes()
  return true
}

function handleSkillTreePasteKeybind() {
  pasteSkill()
  return true
}

function isHistoryTextEntryTarget(target) {
  const tag = target?.tagName

  return tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    Boolean(target?.isContentEditable)
}

function handleHistoryKeybind(direction, event) {
  const target = event?.target
  const insidePanel = Boolean(target?.closest?.('.skill-detail-panel'))

  // Texteingaben ausserhalb des Detail-Panels behalten das native Undo.
  if (isHistoryTextEntryTarget(target) && !insidePanel) {
    return false
  }

  if (insidePanel && selectedNode.value) {
    historyTarget.value = 'panel'
  }

  if (direction === 'undo') {
    undoActiveHistory()
  } else {
    redoActiveHistory()
  }

  return true
}

function nodeHistoryMetaForProperty(property) {
  switch (property) {
    case 'title':
      return {key: 'title', label: 'Titel bearbeiten', fields: ['title']}
    case 'multiline':
      return {key: 'multiline', label: 'Titelzeilen ändern', fields: ['multiline']}
    case 'scopeRoot':
      return {key: 'scopeRoot', label: 'Teil-Tree-Option ändern', fields: ['scopeRoot']}
    case 'description':
      return {key: 'description', label: 'Beschreibung bearbeiten', fields: ['description']}
    case 'personalNote':
      return {
        key: 'personalNote',
        label: 'Notiz bearbeiten',
        fields: ['personalNote', 'personalNoteOrigin']
      }
    case 'content':
      return {key: 'content', label: 'Inhalt bearbeiten', fields: ['content']}
    case 'image':
    case 'imageName':
      return {
        key: 'image',
        label: 'Bild ändern',
        fields: ['image', 'imageName']
      }
    case 'icon':
      return {key: 'icon', label: 'Icon ändern', fields: ['icon']}
    case 'rarity':
      return {key: 'rarity', label: 'Seltenheit ändern', fields: ['rarity']}
    case 'mastery':
      return {key: 'mastery', label: 'Mastery ändern', fields: ['mastery']}
    case 'xp':
      return {key: 'xp', label: 'XP ändern', fields: ['xp']}
    case 'pointStat':
      return {key: 'pointStat', label: 'Charakterwert ändern', fields: ['pointStat']}
    case 'progressDisplay':
      return {
        key: 'progressDisplay',
        label: 'Fortschritts-Anzeige ändern',
        fields: ['progressDisplay']
      }
    case 'focusTier':
    case 'focusUpdatedAt':
      return {
        key: 'focus',
        label: 'Fokus ändern',
        fields: ['focusTier', 'focusUpdatedAt']
      }
    case 'imageFit':
      return {key: 'imageFit', label: 'Bildausschnitt ändern', fields: ['imageFit']}
    default:
      return {key: property, label: 'Node bearbeiten', fields: [property]}
  }
}

function registerSkillTreeKeybinds() {
  addSkillTreeKeybind({
    id: 'skilltree.edit-toggle',
    keys: ['e'],
    shift: false,
    label: 'Bearbeitung umschalten',
    priority: 20,
    ignoreRepeat: true,
    enabled: () => !isHydrating.value,
    handler: () => {
      isEditMode.value = !isEditMode.value
    }
  })

  addSkillTreeKeybind({
    id: 'skilltree.add-menu',
    keys: ['+'],
    label: 'Hinzufügen-Menü öffnen',
    priority: 20,
    ignoreRepeat: true,
    enabled: () => !isHydrating.value && isEditMode.value,
    handler: () => {
      showAddMenu.value = true
    }
  })

  addSkillTreeKeybind({
    id: 'skilltree.add-menu-prev',
    keys: ['ArrowUp', 'w'],
    label: 'Menü: vorheriger Eintrag',
    priority: 40,
    allowInMenu: true,
    enabled: () => showAddMenu.value,
    handler: () => moveAddMenuActive(-1)
  })

  addSkillTreeKeybind({
    id: 'skilltree.add-menu-next',
    keys: ['ArrowDown', 's'],
    label: 'Menü: nächster Eintrag',
    priority: 40,
    allowInMenu: true,
    enabled: () => showAddMenu.value,
    handler: () => moveAddMenuActive(1)
  })

  addSkillTreeKeybind({
    id: 'skilltree.add-menu-run',
    keys: ['Enter', 'Space'],
    label: 'Menü: Eintrag ausführen',
    priority: 40,
    allowInMenu: true,
    enabled: () => showAddMenu.value,
    handler: event => {
      if (event.target?.closest?.('.skill-add-menu__persist')) {
        return false
      }

      runActiveAddMenuAction()
      return true
    }
  })

  addSkillTreeKeybind({
    id: 'skilltree.add-menu-close',
    keys: ['Escape'],
    label: 'Menü schließen',
    priority: 40,
    allowInMenu: true,
    enabled: () => showAddMenu.value,
    handler: () => {
      showAddMenu.value = false
    }
  })

  addSkillTreeKeybind({
    id: 'skilltree.copy',
    keys: ['c'],
    mod: true,
    label: 'Auswahl kopieren',
    priority: 30,
    ignoreRepeat: true,
    handler: handleSkillTreeCopyKeybind
  })

  addSkillTreeKeybind({
    id: 'skilltree.paste',
    keys: ['v'],
    mod: true,
    label: 'Kopierte Nodes einfügen',
    priority: 30,
    ignoreRepeat: true,
    enabled: () => isEditMode.value,
    handler: handleSkillTreePasteKeybind
  })

  addSkillTreeKeybind({
    id: 'skilltree.undo',
    keys: ['z'],
    mod: true,
    shift: false,
    label: 'Rückgängig',
    priority: 30,
    ignoreRepeat: true,
    allowInInput: true,
    handler: event => handleHistoryKeybind('undo', event)
  })

  addSkillTreeKeybind({
    id: 'skilltree.redo-z',
    keys: ['z'],
    mod: true,
    shift: true,
    label: 'Wiederholen',
    priority: 30,
    ignoreRepeat: true,
    allowInInput: true,
    handler: event => handleHistoryKeybind('redo', event)
  })

  addSkillTreeKeybind({
    id: 'skilltree.redo-y',
    keys: ['y'],
    mod: true,
    shift: false,
    label: 'Wiederholen',
    priority: 30,
    ignoreRepeat: true,
    allowInInput: true,
    handler: event => handleHistoryKeybind('redo', event)
  })

  addSkillTreeKeybind({
    id: 'skilltree.tour-prev',
    keys: ['ArrowUp', 'ArrowLeft', 'w', 'a'],
    label: 'Tour: vorheriger Skill',
    priority: 15,
    enabled: () => learningTour.value.active,
    handler: () => {
      learningTourStep(-1)
    }
  })

  addSkillTreeKeybind({
    id: 'skilltree.tour-next',
    keys: ['ArrowDown', 'ArrowRight', 's', 'd'],
    label: 'Tour: nächster Skill',
    priority: 15,
    enabled: () => learningTour.value.active,
    handler: () => {
      learningTourStep(1)
    }
  })

  addSkillTreeKeybind({
    id: 'skilltree.tour-stop',
    keys: ['Escape'],
    label: 'Tour beenden',
    priority: 15,
    enabled: () => learningTour.value.active,
    handler: () => {
      stopLearningTour()
    }
  })
}

function handleSelectionPanKeyDown (event) {
  if (event.code !== 'Space' || !isSelectionMode.value) {
    return
  }

  if (isTypingTarget(event.target)) {
    return
  }

  // Verhindert, dass die Seite scrollt oder ein fokussierter Button
  // ausgelöst wird, während wir pannen.
  event.preventDefault()

  isSpacePanning.value = true
}

function handleSelectionPanKeyUp (event) {
  if (event.code === 'Space') {
    isSpacePanning.value = false
  }
}

function resetSelectionPanning () {
  isSpacePanning.value = false
}

// SMIL-Animationen (Partikel um den Node im Fortschritts-Stil "Rahmen")
// reagieren nicht auf animation-play-state, deshalb per SVG-API pausieren.
function setNodeAnimationsPaused(paused) {
  document.querySelectorAll('.skill-node__mastery-svg').forEach(svg => {
    if (typeof svg.pauseAnimations !== 'function') {
      return
    }

    if (paused) {
      svg.pauseAnimations()
    } else {
      svg.unpauseAnimations()
    }
  })
}

/**
 * Startet die CSS-Animationen der Skill-Orbs neu (currentTime = 0).
 *
 * Während Pan/Zoom sind sie pausiert und der Glow ist ausgeblendet. Ohne
 * Neustart würden sie an der alten Stelle weiterlaufen und der Glow würde
 * schlagartig in voller Größe erscheinen. Ab 0 läuft der Puls wieder sanft
 * von klein nach groß.
 */
function restartOrbAnimations () {
  const orbs = document.querySelectorAll(
    '.skill-tree .skill-orb, .skill-tree .skill-orb *'
  )

  orbs.forEach(element => {
    if (typeof element.getAnimations !== 'function') {
      return
    }

    // Laufende Einmal-Animation (Aktivieren/Deaktivieren) nicht neu starten.
    if (element.closest?.(
      '.skill-orb--animation-activate, .skill-orb--animation-deactivate'
    )) {
      return
    }

    element.getAnimations().forEach(animation => {
      // Nur echte CSS-Animationen, keine Transitions/Hover-Effekte.
      if (typeof animation.animationName === 'string') {
        animation.currentTime = 0
      }
    })
  })
}

function startZoomInteraction() {
  clearTimeout(zoomInteractionTimer)
  isVueFlowZooming.value = true

  zoomInteractionTimer = setTimeout(() => {
    zoomInteractionTimer = null
    isVueFlowZooming.value = false
  }, 160)
}

/*
 * Header-Auto-Hide auf der Canvas.
 *
 * Vue Flow liefert in `flowTransform` die aktuelle Viewport-Position
 * (`.y`) und den Zoom. Zwischen zwei move-Events vergleichen wir `.y`:
 * kleiner = Inhalt wandert nach oben = "runter scrollen".
 *
 * Zoom-Änderungen verändern `.y` ebenfalls, ohne dass gepannt wurde –
 * die werden anhand von `.zoom` erkannt und verworfen.
 */
function isPanSourceEvent(event) {
  const type = event?.sourceEvent?.type

  if (!type) {
    return false
  }

  return type.startsWith('mouse') ||
    type.startsWith('pointer') ||
    type.startsWith('touch')
}

function resetVirtualScroll(flowTransform) {
  virtualScrollLastY = typeof flowTransform?.y === 'number'
    ? flowTransform.y
    : null
  virtualScrollLastZoom = typeof flowTransform?.zoom === 'number'
    ? flowTransform.zoom
    : null
  virtualScrollAccumulator = 0
  virtualScrollDirection = 0
}

function handleVueFlowMoveStart(payload) {
  isVueFlowPanning.value = true

  // Nur echte Drag-Gesten (Maus/Finger) zählen. fitView/Programm-Zoom
  // darf den Header nicht versehentlich ausblenden.
  virtualScrollTracking = isPanSourceEvent(payload?.event)
  resetVirtualScroll(payload?.flowTransform)
}

function handleVueFlowMove(payload) {
  if (!virtualScrollTracking) {
    return
  }

  const flowTransform = payload?.flowTransform

  if (!flowTransform || typeof flowTransform.y !== 'number') {
    return
  }

  if (virtualScrollLastY === null) {
    resetVirtualScroll(flowTransform)
    return
  }

  // Zoom geändert → kein Pan, nur Skalierung um den Cursor.
  if (
    virtualScrollLastZoom !== null &&
    flowTransform.zoom !== virtualScrollLastZoom
  ) {
    resetVirtualScroll(flowTransform)
    return
  }

  const deltaY = flowTransform.y - virtualScrollLastY
  virtualScrollLastY = flowTransform.y

  if (!deltaY) {
    return
  }

  const direction = deltaY < 0 ? -1 : 1

  // Richtungswechsel beginnt eine neue Geste.
  if (direction !== virtualScrollDirection) {
    virtualScrollDirection = direction
    virtualScrollAccumulator = 0
  }

  virtualScrollAccumulator += Math.abs(deltaY)

  if (virtualScrollAccumulator < VIRTUAL_SCROLL_THRESHOLD) {
    return
  }

  virtualScrollAccumulator = 0

  // App-Modus: Pannen blendet den Header nur im Scroll-Modus aus, nie ein.
  // Einblenden läuft ausschließlich über den Edge-Handle.
  layoutHeaderStore.hideHeaderOnScroll()
}

function handleVueFlowMoveEnd() {
  isVueFlowPanning.value = false
  virtualScrollTracking = false
  resetVirtualScroll()
}

function handleVueFlowPointerUp(event) {
  cancelSelectionExitHold()
  // move-end ist bei einem Klick ohne Bewegung nicht verlässlich. Ohne
  // dieses Reset würde die Pan-Pause dauerhaft aktiv bleiben.
  isVueFlowPanning.value = false
  virtualScrollTracking = false
  resetVirtualScroll()

  // Touch/Pen kennt kein Hover: Ein Tipp auf die Linie zeigt die
  // Bearbeiten-Bubble genau an dieser Stelle.
  if (
    event?.pointerType &&
    event.pointerType !== 'mouse' &&
    isEditMode.value &&
    !isVueFlowInteracting.value
  ) {
    updateEdgeBubbleAt(event.clientX, event.clientY)
  }
}

function handleVueFlowPointerCancel() {
  cancelSelectionExitHold()
  isVueFlowPanning.value = false
  virtualScrollTracking = false
  resetVirtualScroll()
  abortVueFlowNodeDrag()
}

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

  // Nach einem Tree-Wechsel hier einpassen: Die Nodes sind jetzt gemessen.
  if (pendingTreeFit) {
    nextTick(runPendingTreeFit)
  }
})

onMounted(async () => {
  // Browser-Zoom innerhalb der Skilltree-Seite abschalten (Capture, damit
  // es auch bei gestoppter Propagation noch greift).
  window.addEventListener('wheel', preventBrowserZoom, {passive: false, capture: true})
  window.addEventListener('keydown', preventBrowserZoomKeys, {capture: true})
  registerSkillTreeKeybinds()
  window.addEventListener('keydown', handleSelectionPanKeyDown)
  window.addEventListener('keyup', handleSelectionPanKeyUp)
  window.addEventListener('keydown', handleMultiSelectKeyDown)
  window.addEventListener('keyup', handleMultiSelectKeyUp)
  window.addEventListener('pointermove', syncMultiSelectModifier)
  window.addEventListener('blur', resetMultiSelectModifier)
  window.addEventListener('blur', handleWindowBlur)
  window.addEventListener('blur', resetSelectionPanning)
  window.addEventListener('beforeunload', handleBeforeUnload)
  window.addEventListener('resize', updateViewportWidth)
  window.addEventListener('resize', handleSettingsMenuResize)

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

    // Alte Cross-Tree-Kopien (siehe isForeignTreeState) werden nur noch
    // erkannt/geloggt, nie automatisch durch Seeds ersetzt.
    repairForeignSkillTrees()

    // Zwischenablage-Status (überlebt Reloads) einsammeln.
    refreshSkillClipboard()

    // Falls der gespeicherte Tree nicht mehr existiert (z. B. entfernt),
    // auf den ersten verfügbaren Tree zurückfallen.
    const initialTreeId = visibleSkillTrees.value[activeSkillTreeId.value]
      ? activeSkillTreeId.value
      : Object.keys(visibleSkillTrees.value)[0]

    activeSkillTreeId.value = initialTreeId

    loadSkillTree(initialTreeId)

    // Deep-Link aus der Skills-Seite: `?tree=&node=` fokussieren.
    await focusNodeFromQuery()
  } finally {
    isHydrating.value = false
  }
})

// endregion

// region WATCHERS

// Persist skill tree state automatically. Gebuendelt, damit ein Node-Drag
// nicht pro Pointermove klont, hasht und den Store schreibt; beim Drag-Stop
// und Unmount wird sofort geflusht.
watch(
  [nodes, edges, edgeOverrides, collapsedNodeIds, collapsedSnapshots, selfCollapsedNodeIds],
  () => {
    scheduleSkillTreeSave()
  },
  {
    deep: true
  }
)

// Persist general skill tree settings laufen zentral im Store
// (`useSkillTreeSettingsStore`, entprellter Watcher) – hier kein
// zweiter Save-Watcher mehr.

// Der Skilltree-Store kann durch den Auto-Sync von außen neu geladen
// werden. Dann den aktiven Tree übernehmen, statt mit dem alten
// In-Memory-Stand weiterzuarbeiten – sonst würde der Save-Watcher den
// frisch zusammengeführten Serverstand überschreiben.
watch(
  () => skillTreeStore.loadGeneration,
  (generation, previous) => {
    if (!previous || isHydrating.value || !loadedTreeId.value) {
      return
    }

    // Mitten in einer Drag-/Zoom-Geste nicht unter dem Nutzer
    // wegspringen – nach dem Loslassen nachziehen.
    if (isVueFlowInteracting.value) {
      pendingExternalTreeReload = true
      return
    }

    void adoptExternalTreeState()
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
  () => `${activeDesignId.value}|${activeColorDesign.value}|${treeNodeShape.value}|${skillTreeSettingsStore.nodeProgressModes.join(',')}|${skillTreeSettingsStore.nodeBadgePlacement}|${skillTreeSettingsStore.coverLayout}`,
  () => {
    renderAllNodes.value = true

    clearTimeout(designRenderTimer)

    designRenderTimer = setTimeout(() => {
      renderAllNodes.value = false
    }, 600)
  }
)

// Design-Option "Pfeile an Verbindungen": Marker werden aus dem
// Kantentyp abgeleitet und müssen beim Umschalten sofort neu gesetzt
// bzw. entfernt werden.
watch(
  () => skillTreeSettingsStore.connectionArrows,
  () => {
    edges.value = normalizeEdges(edges.value)
  }
)

// endregion

// region FUNCTIONS

// region SKILL TREE

/**
 * Eingebettete Sub-Trees starten immer eingeklappt. Beim Laden eines Trees
 * werden gespeicherte Aufklapp-Zustaende seiner Sub-Trees deshalb
 * zurueckgesetzt; innerhalb der Sitzung bleibt Auf-/Zuklappen moeglich.
 */
function collapseSubtreesOfTree(skillTreeId) {
  const state = skillTreeSettingsStore.subtreeViewState ?? {}
  const prefix = `${skillTreeId}:`
  let changed = false
  const next = {...state}

  for (const [key, value] of Object.entries(state)) {
    if (!key.startsWith(prefix) || value?.expanded === false) {
      continue
    }

    next[key] = {...(value ?? {}), expanded: false}
    changed = true
  }

  if (changed) {
    skillTreeSettingsStore.subtreeViewState = next
  }
}

function treeImageUploadSize(treeId) {
  const value = Number(
    skillTreeSettingsStore.treeAppearance?.[treeId]?.imageUploadSize
  )

  return [512, 1024, 2048, 4096].includes(value) ? value : 1024
}

const imageRecompressRunning = new Set()

function isStoredImageDataUrl(value) {
  return typeof value === 'string' && value.startsWith('data:image/')
}

/**
 * Einmalige Migration alter Uploads: re-encodiert gespeicherte Data-URLs
 * mit der aktuellen Tree-Auflösung/Qualität. Kann keine verlorenen Pixel
 * zurückholen (alte 192-px-Uploads bleiben klein), verhindert aber
 * unnötigen Ballast und hebt die Qualität bei ausreichend großen Quellen.
 */
async function recompressTreeImages(treeId) {
  const target = treeImageUploadSize(treeId)
  const key = `v1:${target}`
  const entry = skillTreeSettingsStore.treeAppearance?.[treeId] ?? {}

  if (
    entry.imageCompression === key ||
    imageRecompressRunning.has(treeId) ||
    isEditMode.value ||
    loadedTreeId.value !== treeId
  ) {
    return
  }

  imageRecompressRunning.add(treeId)

  try {
    const patches = new Map()

    for (const node of nodes.value) {
      const data = node?.data

      if (!data) {
        continue
      }

      const patch = []

      for (const field of ['image', 'imageUrl']) {
        if (!isStoredImageDataUrl(data[field])) {
          continue
        }

        const from = data[field]
        const next = await recompressImageDataUrl(from, {
          maxDimension: target,
          quality: 0.9
        })

        if (next !== from) {
          patch.push({field, from, to: next})
        }
      }

      if (patch.length > 0) {
        patches.set(node.id, patch)
      }
    }

    if (loadedTreeId.value !== treeId) {
      return
    }

    if (patches.size > 0) {
      nodes.value = nodes.value.map(node => {
        const entries = patches.get(node.id)

        if (!entries) {
          return node
        }

        const data = {...node.data}

        for (const {field, from, to} of entries) {
          // Nur ersetzen, wenn der Node inzwischen nicht geändert wurde.
          if (data[field] === from) {
            data[field] = to
          }
        }

        return {...node, data}
      })
    }

    setTreeAppearanceField('imageCompression', key)
  } finally {
    imageRecompressRunning.delete(treeId)
  }
}

function scheduleTreeImageRecompression(treeId) {
  // Nach dem ersten Render starten, damit der Tree sichtbar wird.
  window.setTimeout(() => {
    recompressTreeImages(treeId)
  }, 700)
}

function loadSkillTree(skillTreeId) {
  const skillTree = allSkillTrees.value[skillTreeId]

  if (!skillTree) {
    return
  }

  const savedState = skillTreeStore.getSkillTree(skillTreeId)

  // Reparatur nach dem früheren Mount-Race: dort konnte der Inhalt des
  // Energy-Trees unter einem anderen Tree (z. B. Strength oder Dance)
  // gespeichert werden. Siehe isForeignTreeState.
  // WICHTIG: Nur warnen, niemals automatisch auf Seeds zurücksetzen.
  dropForeignState(skillTreeId, savedState)

  applyStoredTreeState(skillTreeId, savedState)

  // Altbestand ohne Ebenen: aktuellen Stand als Default-Basis merken.
  if (!layoutLayerSnapshots.value[LAYOUT_LAYER_DEFAULT]) {
    layoutLayerSnapshots.value = {
      ...layoutLayerSnapshots.value,
      [LAYOUT_LAYER_DEFAULT]: snapshotLayoutPositions()
    }
  }

  pruneLayoutLayerSnapshots()

  // Sub-Tree-/Karten-Kanten sind reine Verweise: „Voraussetzung“ aus
  // Altbeständen wird beim Laden auf „Verwandt“ normalisiert (auch fürs
  // Layout, das die rohen Kanten liest).
  const normalizedEdgeTypes = normalizeSubtreeEdgeTypes(edges.value)

  if (normalizedEdgeTypes !== edges.value) {
    edges.value = normalizedEdgeTypes
  }

  // Erst NACH dem Setzen der Daten umschalten: Der Save-Watcher läuft
  // asynchron und speichert damit garantiert unter dem geladenen Tree.
  loadedTreeId.value = skillTreeId

  // Sub-Trees eines frisch geladenen Trees beginnen eingeklappt.
  collapseSubtreesOfTree(skillTreeId)

  // Jeder Tree-Ladevorgang (Start, Wechsel) holt die Ansicht heran.
  // Deep-Links brechen den Fit direkt danach bewusst ab.
  scheduleTreeFit()
  scheduleTreeImageRecompression(skillTreeId)
}

/**
 * Setzt Nodes/Kanten/Overrides aus einem gespeicherten Stand (oder aus
 * den Seeds, wenn keiner existiert). Gemeinsam genutzt von
 * loadSkillTree() und der Übernahme eines per Sync aktualisierten
 * Stands.
 */
/**
 * Beim ersten Öffnen eines neuen/importierten Trees (noch kein
 * `collapsedNodes`): Einstieg offen lassen. Der erste Root-Header und der
 * erste Skill darunter werden nicht eingeklappt – sonst sieht man nur den
 * Header. Alles darunter startet wie gewohnt zugeklappt.
 */
function initialOpenEntryNodeIds() {
  const incoming = new Set()

  for (const edge of edges.value) {
    if (
      isSubtreeEndpoint(edge.source) ||
      isSubtreeEndpoint(edge.target)
    ) {
      continue
    }

    incoming.add(edge.target)
  }

  const nodeById = new Map(nodes.value.map(node => [node.id, node]))
  const entry = nodes.value.find(
    node => node.type === 'header' && !incoming.has(node.id)
  ) ?? nodes.value.find(
    node => node.type === 'skill' && !incoming.has(node.id)
  )

  if (!entry) {
    return new Set()
  }

  const open = new Set([entry.id])
  let cursor = entry.id

  // Dem ersten Zweig folgen, bis der erste Skill erreicht ist. Zwischen-
  // Header (z. B. Gruppen) werden dabei ebenfalls offen gelassen.
  for (let guard = 0; guard < 32; guard++) {
    const children = collapseChildMap.value.get(cursor)

    if (!children?.size) {
      break
    }

    const childIds = [...children]
    const next = childIds.find(id => nodeById.get(id)?.type === 'skill') ??
      childIds[0]

    open.add(next)

    if (nodeById.get(next)?.type === 'skill') {
      break
    }

    cursor = next
  }

  return open
}

/**
 * Setzt die Positions-Ebenen (Default/Manuell/custom + aktive) aus einem
 * gespeicherten Layout-Payload – genutzt beim Tree-Laden und bei Undo/Redo.
 */
function applyLayoutLayersPayload(storedLayers = {}) {
  const layers = storedLayers && typeof storedLayers === 'object' ? storedLayers : {}

  layoutLayerSnapshots.value = {
    [LAYOUT_LAYER_DEFAULT]: layers.default ?? null,
    [LAYOUT_LAYER_MANUAL]: layers.manual ?? null
  }
  layoutCustomLayers.value = (Array.isArray(layers.custom) ? layers.custom : [])
    .filter(layer => layer?.id && layer.snapshot)
    .map(layer => ({
      id: String(layer.id),
      label: String(layer.label || 'Layout'),
      snapshot: layer.snapshot
    }))

  const validLayerIds = new Set([
    LAYOUT_LAYER_DEFAULT,
    LAYOUT_LAYER_MANUAL,
    ...layoutCustomLayers.value.map(layer => layer.id)
  ])

  layoutActiveLayer.value = validLayerIds.has(layers.active)
    ? layers.active
    : LAYOUT_LAYER_DEFAULT
}

function applyStoredTreeState(skillTreeId, savedState) {
  const skillTree = allSkillTrees.value[skillTreeId]

  // Cap-Overrides sind tree-lokal: beim Tree-/Stand-Wechsel zurücksetzen,
  // sonst würde der Cap des vorherigen Trees auf den neuen überschreiben.
  masteryCapOverride.value = null
  xpCapOverride.value = null

  if (savedState) {
    nodes.value = JSON.parse(JSON.stringify(savedState.nodes ?? []))
    edges.value = normalizeEdges(
      JSON.parse(JSON.stringify(savedState.edges ?? []))
    )
    edgeOverrides.value = JSON.parse(
      JSON.stringify(savedState.edgeOverrides ?? {})
    )
  } else if (skillTree) {
    nodes.value = createNodes(skillTree.skills ?? [])
    edges.value = createEdges(skillTree.connections ?? [])
    edgeOverrides.value = {}
  } else {
    nodes.value = []
    edges.value = []
    edgeOverrides.value = {}
  }

  // Phase 1 Fortschritt: numerische Basis für XP/Anzeige-Modi ergänzen.
  // Idempotent und ohne sichtbare Änderung am bestehenden Mastery-Verhalten.
  nodes.value = normalizeSkillProgressNodes(nodes.value)
  nodes.value = normalizeNodeTitleVariants(nodes.value)

  // Titel-Cycling ist Session-Zustand und startet je Tree/Neuladen bei Main.
  titleDisplayIndex.value = {}

  // Positions-Ebenen (Default/Manuell) aus dem gespeicherten Tree laden.
  applyLayoutLayersPayload(savedState?.layoutLayers ?? {})
  layoutLayerDirty.value = false

  // Eingeklappte Zweige gehören zum gespeicherten UI-Zustand des Trees.
  // Unbekannte IDs (Node gelöscht) werden verworfen. Fehlt das Feld ganz,
  // ist der Tree neu/importiert und startet bis auf den Einstieg
  // (erster Header + erster Skill) eingeklappt; ein leeres Array bedeutet
  // dagegen „vom Nutzer alles aufgeklappt“.
  const knownNodeIds = new Set(nodes.value.map(node => node.id))
  const savedCollapsed = savedState?.collapsedNodes
  const treeModeForState = resolveTreeModeFor(skillTreeId)
  const autoCollapse = treeModeForState === 'default'
  const initialOpen = autoCollapse && !Array.isArray(savedCollapsed)
    ? initialOpenEntryNodeIds()
    : new Set()

  collapsedNodeIds.value = !autoCollapse
    ? []
    : (Array.isArray(savedCollapsed)
      ? savedCollapsed.filter(id => knownNodeIds.has(id))
      : [...collapseDescendantsByNode.value.keys()]
        .filter(id =>
          knownNodeIds.has(id) &&
          !initialOpen.has(id)
        ))

  // Snapshots vom Einklapp-Zeitpunkt: gespeicherte übernehmen (nur bekannte
  // IDs), für fehlende den aktuellen Zweig einfrieren. So bleibt Altbestand
  // ohne Snapshot exakt so sichtbar wie bisher; erst neue Verbindungen
  // fallen nicht mehr hinein.
  const storedSnapshots = savedState?.collapsedSnapshots
  const nextSnapshots = {}
  const collapsedIds = new Set(collapsedNodeIds.value)

  if (storedSnapshots && typeof storedSnapshots === 'object') {
    for (const [parentId, ids] of Object.entries(storedSnapshots)) {
      if (
        !collapsedIds.has(parentId) ||
        !knownNodeIds.has(parentId) ||
        !Array.isArray(ids)
      ) {
        continue
      }

      nextSnapshots[parentId] = [
        ...new Set(ids.filter(id => knownNodeIds.has(id)))
      ]
    }
  }

  for (const id of collapsedNodeIds.value) {
    if (!Array.isArray(nextSnapshots[id])) {
      const live = collapseDescendantsByNode.value.get(id)
      nextSnapshots[id] = live ? [...live] : []
    }
  }

  collapsedSnapshots.value = nextSnapshots

  // „Willentlich zugeklappt“: nur Nodes mit Parent wiederherstellen –
  // ein Root ohne Parent hätte keinen Chevron zum Wiederaufklappen.
  const savedSelfCollapsed = savedState?.selfCollapsedNodes
  const parentMap = primaryParentMap.value

  selfCollapsedNodeIds.value = !autoCollapse
    ? []
    : (Array.isArray(savedSelfCollapsed)
      ? [...new Set(
        savedSelfCollapsed.filter(
          id => knownNodeIds.has(id) && parentMap.has(id)
        )
      )]
      : [])

  // Branch-Isolation ist session-lokal und startet bei jedem Tree-Wechsel neu.
  isolatedNodeId.value = null
  isolatedSnapshot.value = new Set()

  hoveredEdge.value = null

  // States mit den Prerequisites abgleichen, damit migrierte oder
  // unter älteren Regeln entstandene Stände sofort konsistent sind.
  updateSkillAvailability()

  // Neuer Baum / externer Sync-Stand: Undo-Verlauf beginnt bei diesem Stand.
  resetTreeHistory()
}

/**
 * Übernimmt einen von außen (Auto-Sync) neu geladenen Store-Stand für
 * den gerade geöffneten Tree. Währenddessen ist der Save-Watcher
 * stummgeschaltet, damit der frische Stand nicht sofort wieder von
 * den alten In-Memory-Daten überschrieben wird.
 */
async function adoptExternalTreeState() {
  pendingExternalTreeReload = false

  let id = loadedTreeId.value

  if (!id) {
    return
  }

  // Der aktive Tree kann durch die Metadaten-Synchronisierung
  // verschwunden sein → auf den ersten verfügbaren Tree ausweichen.
  if (!allSkillTrees.value[id]) {
    const fallback = Object.keys(visibleSkillTrees.value)[0]

    if (!fallback) {
      return
    }

    id = fallback
    activeSkillTreeId.value = fallback
  }

  isHydrating.value = true

  try {
    const savedState = skillTreeStore.getSkillTree(id)
    // Nur warnen, niemals automatisch auf Seeds zurücksetzen.
    dropForeignState(id, savedState)

    applyStoredTreeState(id, savedState)
    loadedTreeId.value = id
    // Cap-Override gilt nur für den zuvor bearbeiteten Tree.
    masteryCapOverride.value = null
    xpCapOverride.value = null
    zoomFocusNodeId.value = null
  } finally {
    await nextTick()
    isHydrating.value = false
  }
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

  // Ein einzelner kopierter Skill darf keinen ganzen Tree als „fremd“
  // markieren (das blockierte Speichern und ersetzte Bäume durch Seeds).
  // Erst ab mehreren Treffern und klarer Mehrheit gilt der Stand als Kopie.
  return Object.entries(seedSkillTrees).some(
    ([otherId, otherTree]) => {
      if (otherId === skillTreeId) {
        return false
      }

      const matches = (otherTree.skills ?? []).filter(
        skill => nodeIds.has(skill.id)
      ).length

      return matches >= 3 && matches >= Math.ceil(nodeIds.size * 0.5)
    }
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
    `[Skilltree] Gespeicherter Stand von "${skillTreeId}" enthält Nodes ` +
    'eines anderen Trees. Er bleibt erhalten und wird NICHT automatisch ' +
    'durch Seeds ersetzt.'
  )

  return false
}

/**
 * Prüft ALLE gespeicherten Trees auf Cross-Tree-Kopien (nur Logging,
 * kein automatisches Zurücksetzen auf Seeds).
 */
function repairForeignSkillTrees() {
  Object.keys(seedSkillTrees).forEach(skillTreeId => {
    dropForeignState(
      skillTreeId,
      skillTreeStore.getSkillTree(skillTreeId)
    )
  })
}

function layoutLayersPayload() {
  return {
    active: layoutActiveLayer.value,
    [LAYOUT_LAYER_DEFAULT]: layoutLayerSnapshots.value[LAYOUT_LAYER_DEFAULT],
    [LAYOUT_LAYER_MANUAL]: layoutLayerSnapshots.value[LAYOUT_LAYER_MANUAL],
    custom: layoutCustomLayers.value.map(layer => ({
      id: layer.id,
      label: layer.label,
      snapshot: layer.snapshot
    }))
  }
}

const SAVE_SKILL_TREE_DEBOUNCE_MS = 180
let saveSkillTreeTimer = null

function cancelScheduledSkillTreeSave() {
  if (saveSkillTreeTimer !== null) {
    clearTimeout(saveSkillTreeTimer)
    saveSkillTreeTimer = null
  }
}

function scheduleSkillTreeSave() {
  if (isHydrating.value) {
    return
  }

  cancelScheduledSkillTreeSave()

  saveSkillTreeTimer = setTimeout(() => {
    saveSkillTreeTimer = null
    saveSkillTree()
  }, SAVE_SKILL_TREE_DEBOUNCE_MS)
}

function flushScheduledSkillTreeSave() {
  cancelScheduledSkillTreeSave()

  if (!isHydrating.value) {
    saveSkillTree()
  }
}

function saveSkillTree() {
  cancelScheduledSkillTreeSave()

  if (isHydrating.value) {
    return
  }

  const skillTreeId = loadedTreeId.value
  const skillTree = allSkillTrees.value[skillTreeId]

  if (!skillTree) {
    return
  }

  // Jede gespeicherte Änderung (auch Layout-Ebenen und Kappen) für den
  // Undo-Verlauf vormerken; Bursts werden gebündelt.
  scheduleTreeHistoryCommit()

  const nodesToSave = normalizeNodeTitleVariants(
    normalizeSkillProgressNodes(nodes.value)
  )

  // Letzte Sicherung: Wenn die Nodes stark wie ein anderer Seed aussehen,
  // nur warnen – aber niemals das Speichern blockieren (sonst gehen
  // Nutzeränderungen verloren). Der Mount-Race-Fix verhindert das
  // ursprüngliche Überschreiben bereits an der Quelle.
  if (isForeignTreeState({nodes: nodesToSave}, skillTreeId)) {
    console.warn(
      `[Skilltree] Speichern für "${skillTreeId}" enthält Nodes eines ` +
      'anderen Seed-Trees. Speichern läuft trotzdem weiter.'
    )
  }

  skillTreeStore.saveSkillTree(
    skillTreeId,
    nodesToSave,
    edges.value,
    skillTree.version || 1,
    edgeOverrides.value,
    collapsedNodeIds.value,
    collapsedSnapshots.value,
    selfCollapsedNodeIds.value,
    masteryCapOverride.value ?? undefined,
    xpCapOverride.value ?? undefined,
    layoutLayersPayload()
  )
}

// region UNDO / REDO (Canvas + Detail-Panel getrennte RAM-Verlaeufe)
/*
 * Phase B: Zwei getrennte, rein im RAM gehaltene Diff-/Patch-Verlaeufe.
 * - Canvas: 20 Schritte, max. 25 MB; Patch nur geaenderter Nodes/Felder/Kanten
 *   sowie Struktur/Ansicht (Expand/Collapse, Layout/Ebenen, Add/Delete/Convert,
 *   Drag/Resize, Kanten, Status/Orb, Text-/Content-Nodes).
 * - Detail-Panel/Node: 200 Schritte, max. 25 MB; Patch nur geaenderter Felder
 *   des offenen Nodes (Titel, Text, Bild, Mastery/XP, ...); Clear bei Panel
 *   zu/Node-Wechsel.
 * Strings (Bilder/Data-URLs) werden per Referenz in Patches gehalten, nicht
 * per JSON serialisiert/kopiert. Persistenz-Guard: RAM-only; vor einer
 * Store-/Sync-Persistenz weiterhin Sync-/Konfliktregeln klaeren.
 */
const CANVAS_HISTORY_LIMIT = 20
const NODE_HISTORY_LIMIT = 200
const CANVAS_HISTORY_MAX_BYTES = 25 * 1024 * 1024
const NODE_HISTORY_MAX_BYTES = 25 * 1024 * 1024
const TREE_HISTORY_GROUP_MS = 500
const NODE_HISTORY_GROUP_MS = 600

const historyTarget = ref('canvas')

const canvasUndoStack = ref([])
const canvasRedoStack = ref([])
let canvasHistoryCurrent = null
let canvasHistorySignature = ''
let canvasHistoryTimer = null
let canvasHistoryRestoring = false
let canvasHistoryDirty = false
let pendingCanvasHistoryLabel = ''

const nodeUndoStack = ref([])
const nodeRedoStack = ref([])
let nodeHistoryCurrent = null
let nodeHistoryNodeKey = null
let nodeHistoryTimer = null
let nodeHistoryRestoring = false
let nodeHistoryPending = null

function nodeSelectionKey(node) {
  return node?.id ? `${node.id}|${node.type ?? ''}` : ''
}

function takeNodeDataProjection(node) {
  return cloneHistoryValue(node?.data ?? {})
}

/*
 * Canvas-Projektion: alle aktuell relevanten Tree-Daten als Plain-Objekt.
 * Nodes/Edges liegen als Map nach ID (Diff trifft nur geaenderte Eintraege);
 * Layout-Layer werden als Map + Reihenfolge gehalten, damit ein Layer-Diff
 * nicht alle Snapshots kopiert.
 */
function takeCanvasProjection() {
  const nodeMap = {}
  const nodeOrder = []

  for (const node of nodes.value) {
    if (!node?.id) {
      continue
    }

    nodeOrder.push(node.id)
    nodeMap[node.id] = cloneHistoryValue(node)
  }

  const edgeMap = {}
  const edgeOrder = []

  for (const edge of edges.value) {
    if (!edge?.id) {
      continue
    }

    edgeOrder.push(edge.id)
    edgeMap[edge.id] = cloneHistoryValue(edge)
  }

  const layout = layoutLayersPayload()
  const customMap = {}
  const customOrder = []

  for (const layer of layout.custom ?? []) {
    if (!layer?.id) {
      continue
    }

    customOrder.push(layer.id)
    customMap[layer.id] = cloneHistoryValue(layer)
  }

  return {
    nodeOrder,
    nodes: nodeMap,
    edgeOrder,
    edges: edgeMap,
    edgeOverrides: cloneHistoryValue(edgeOverrides.value ?? {}),
    collapsedNodes: cloneHistoryValue(collapsedNodeIds.value ?? []),
    collapsedSnapshots: cloneHistoryValue(collapsedSnapshots.value ?? {}),
    selfCollapsedNodes: cloneHistoryValue(selfCollapsedNodeIds.value ?? []),
    layoutLayers: {
      active: layout.active,
      [LAYOUT_LAYER_DEFAULT]: cloneHistoryValue(
        layout[LAYOUT_LAYER_DEFAULT] ?? null
      ),
      [LAYOUT_LAYER_MANUAL]: cloneHistoryValue(
        layout[LAYOUT_LAYER_MANUAL] ?? null
      ),
      custom: customMap,
      customOrder
    },
    masteryCap: masteryCapOverride.value ?? null,
    xpCap: xpCapOverride.value ?? null
  }
}

/*
 * Canvas-relevante Signatur: Panel-Inhalte (Titel, Text, Bild, Mastery/XP)
 * zaehlen absichtlich nicht, damit sie den Canvas-Verlauf nicht ausloesen.
 * State wird nur ueber explizite Orb-/State-Aktionen (dirty) erfasst.
 */
function takeCanvasHistorySignature() {
  return JSON.stringify({
    nodes: nodes.value.map(node => ({
      id: node.id,
      type: node.type,
      position: node.position,
      size: node.data?.size ?? null
    })),
    edges: edges.value,
    edgeOverrides: edgeOverrides.value,
    collapsedNodes: collapsedNodeIds.value,
    collapsedSnapshots: collapsedSnapshots.value,
    selfCollapsedNodes: selfCollapsedNodeIds.value,
    layoutLayers: layoutLayersPayload(),
    masteryCap: masteryCapOverride.value ?? null,
    xpCap: xpCapOverride.value ?? null
  })
}

function trimHistoryStack(stack, maxEntries, maxBytes) {
  while (stack.length > maxEntries) {
    stack.shift()
  }

  let totalBytes = 0

  for (const entry of stack) {
    totalBytes += Number(entry?.bytes) || 0
  }

  while (stack.length > 0 && totalBytes > maxBytes) {
    const removed = stack.shift()
    totalBytes -= Number(removed?.bytes) || 0
  }
}

function trimCanvasHistoryStack(stack) {
  trimHistoryStack(stack, CANVAS_HISTORY_LIMIT, CANVAS_HISTORY_MAX_BYTES)
}

function trimNodeHistoryStack(stack) {
  trimHistoryStack(stack, NODE_HISTORY_LIMIT, NODE_HISTORY_MAX_BYTES)
}

function createHistoryEntry(label, before, after) {
  const ops = createHistoryPatch(before, after)

  if (!ops.length) {
    return null
  }

  return {
    label,
    ops,
    bytes: estimateHistoryPatchBytes(ops)
  }
}

function ensureCanvasHistoryBaseline() {
  if (canvasHistoryCurrent === null) {
    canvasHistoryCurrent = takeCanvasProjection()
    canvasHistorySignature = takeCanvasHistorySignature()
  }
}

function resetCanvasHistory() {
  if (canvasHistoryTimer !== null) {
    clearTimeout(canvasHistoryTimer)
    canvasHistoryTimer = null
  }

  canvasUndoStack.value.length = 0
  canvasRedoStack.value.length = 0
  canvasHistoryCurrent = takeCanvasProjection()
  canvasHistorySignature = takeCanvasHistorySignature()
  canvasHistoryDirty = false
  pendingCanvasHistoryLabel = ''
}

function resetNodeHistory() {
  if (nodeHistoryTimer !== null) {
    clearTimeout(nodeHistoryTimer)
    nodeHistoryTimer = null
  }

  nodeUndoStack.value.length = 0
  nodeRedoStack.value.length = 0
  nodeHistoryCurrent = null
  nodeHistoryNodeKey = null
  nodeHistoryPending = null
}

function resetTreeHistory() {
  resetCanvasHistory()
  resetNodeHistory()
  historyTarget.value = 'canvas'
}

function flushPendingCanvasContentHistory() {
  if (
    !canvasHistoryDirty ||
    canvasHistoryRestoring ||
    isHydrating.value ||
    isVueFlowNodeDragging.value
  ) {
    return false
  }

  return commitCanvasHistory(pendingCanvasHistoryLabel || 'Aenderung')
}

function setCanvasHistoryLabel(label) {
  if (label) {
    // Eine noch offene Canvas-Inhalts-Session (z. B. Text-Node) zuerst
    // abschliessen, damit sie nicht mit der neuen Aktion verschmilzt.
    flushPendingCanvasContentHistory()
    pendingCanvasHistoryLabel = label
  }

  // Eine offene Inhalts-Session im Panel endet vor der Canvas-Aktion.
  commitNodeHistory()
  syncCanvasBaselineFromContent()
}

function markCanvasHistoryDirty(label) {
  if (label) {
    pendingCanvasHistoryLabel = label
  }

  canvasHistoryDirty = true
  scheduleTreeHistoryCommit()
}

function scheduleTreeHistoryCommit() {
  if (canvasHistoryRestoring || isHydrating.value) {
    return
  }

  if (canvasHistoryTimer !== null) {
    clearTimeout(canvasHistoryTimer)
  }

  canvasHistoryTimer = setTimeout(() => {
    canvasHistoryTimer = null
    commitCanvasHistory()
  }, TREE_HISTORY_GROUP_MS)
}

function commitCanvasHistory(label = '', options = {}) {
  if (canvasHistoryTimer !== null) {
    clearTimeout(canvasHistoryTimer)
    canvasHistoryTimer = null
  }

  if (canvasHistoryRestoring || isHydrating.value) {
    return false
  }

  // Waehrend eines Drags keine Zwischenstaende als eigene Schritte sichern;
  // der Drag-Stop committet die Geste gebuendelt.
  if (isVueFlowNodeDragging.value && !options.force) {
    return false
  }

  ensureCanvasHistoryBaseline()

  const nextSignature = takeCanvasHistorySignature()
  const nextProjection = takeCanvasProjection()
  const dirty = canvasHistoryDirty ||
    Boolean(options.forceDirty) ||
    Boolean(label)
  const structureChanged = nextSignature !== canvasHistorySignature

  if (!structureChanged && !dirty) {
    // Reine Panel-Inhaltsaenderung: Canvas-Basis still nachziehen, ohne
    // einen Canvas-Schritt zu erzeugen.
    canvasHistoryCurrent = nextProjection
    canvasHistorySignature = nextSignature
    pendingCanvasHistoryLabel = ''
    return false
  }

  const actionLabel = label || pendingCanvasHistoryLabel || 'Aenderung'
  const entry = createHistoryEntry(
    actionLabel,
    canvasHistoryCurrent,
    nextProjection
  )

  if (!entry) {
    canvasHistoryCurrent = nextProjection
    canvasHistorySignature = nextSignature
    canvasHistoryDirty = false
    pendingCanvasHistoryLabel = ''
    return false
  }

  canvasUndoStack.value.push(entry)
  trimCanvasHistoryStack(canvasUndoStack.value)
  canvasRedoStack.value.length = 0
  canvasHistoryCurrent = nextProjection
  canvasHistorySignature = nextSignature
  canvasHistoryDirty = false
  pendingCanvasHistoryLabel = ''
  return true
}

function applyCanvasProjection(projection) {
  canvasHistoryRestoring = true

  // Alte Auswahl loest sich mit den ersetzten Node-Objekten auf.
  removeSelectedNodes([...(getSelectedNodes.value ?? [])])

  const nodeMap = projection.nodes ?? {}
  const nodeOrder = Array.isArray(projection.nodeOrder)
    ? projection.nodeOrder
    : []

  nodes.value = nodeOrder
    .map(id => nodeMap[id])
    .filter(Boolean)
    .map(node => cloneHistoryValue(node))

  const edgeMap = projection.edges ?? {}
  const edgeOrder = Array.isArray(projection.edgeOrder)
    ? projection.edgeOrder
    : []

  edges.value = edgeOrder
    .map(id => edgeMap[id])
    .filter(Boolean)
    .map(edge => cloneHistoryValue(edge))

  titleDisplayIndex.value = {}
  edgeOverrides.value = cloneHistoryValue(projection.edgeOverrides ?? {})
  collapsedNodeIds.value = cloneHistoryValue(projection.collapsedNodes ?? [])
  collapsedSnapshots.value = cloneHistoryValue(projection.collapsedSnapshots ?? {})
  selfCollapsedNodeIds.value = cloneHistoryValue(
    projection.selfCollapsedNodes ?? []
  )

  const layers = projection.layoutLayers ?? {}
  const customMap = layers.custom ?? {}
  const customOrder = Array.isArray(layers.customOrder)
    ? layers.customOrder
    : []

  applyLayoutLayersPayload({
    active: layers.active,
    [LAYOUT_LAYER_DEFAULT]: cloneHistoryValue(
      layers[LAYOUT_LAYER_DEFAULT] ?? null
    ),
    [LAYOUT_LAYER_MANUAL]: cloneHistoryValue(
      layers[LAYOUT_LAYER_MANUAL] ?? null
    ),
    custom: customOrder
      .map(id => customMap[id])
      .filter(Boolean)
      .map(layer => cloneHistoryValue(layer))
  })
  layoutLayerDirty.value = false
  masteryCapOverride.value = projection.masteryCap ?? null
  xpCapOverride.value = projection.xpCap ?? null

  updateSkillAvailability()

  const focusedId = selectedNode.value?.id ?? null

  selectedNode.value = focusedId
    ? (nodes.value.find(node => node.id === focusedId) ?? null)
    : null

  if (
    selectedNode.value &&
    hiddenNodeIds.value.has(selectedNode.value.id)
  ) {
    selectedNode.value = null
    detailEditMode.value = false
  }

  syncNodeHistoryBaselineToSelection()

  // Vue Flow misst die (wiederhergestellten) Nodes nach dem Render neu.
  nextTick(() => {
    try {
      updateNodeInternals()
    } catch {
      // Vue Flow noch nicht bereit - der naechste Render misst selbst.
    }

    nextTick(() => {
      canvasHistoryRestoring = false
      saveSkillTree()
    })
  })
}

/** @returns {boolean} true, wenn ein Canvas-Schritt zurueckgenommen wurde. */
function undoCanvasHistory() {
  commitNodeHistory()
  commitCanvasHistory()

  if (!canvasUndoStack.value.length) {
    return false
  }

  const entry = canvasUndoStack.value.pop()

  applyHistoryPatch(canvasHistoryCurrent, entry.ops, 'before')
  applyCanvasProjection(canvasHistoryCurrent)
  canvasHistorySignature = takeCanvasHistorySignature()

  canvasRedoStack.value.push(entry)
  trimCanvasHistoryStack(canvasRedoStack.value)
  return true
}

/** @returns {boolean} true, wenn ein Canvas-Schritt wiederhergestellt wurde. */
function redoCanvasHistory() {
  commitNodeHistory()
  commitCanvasHistory()

  if (!canvasRedoStack.value.length) {
    return false
  }

  const entry = canvasRedoStack.value.pop()

  applyHistoryPatch(canvasHistoryCurrent, entry.ops, 'after')
  applyCanvasProjection(canvasHistoryCurrent)
  canvasHistorySignature = takeCanvasHistorySignature()

  canvasUndoStack.value.push(entry)
  trimCanvasHistoryStack(canvasUndoStack.value)
  return true
}

function ensureNodeHistorySelection() {
  const node = selectedNode.value
  const key = nodeSelectionKey(node)

  if (!key) {
    if (nodeHistoryNodeKey !== null) {
      resetNodeHistory()
      historyTarget.value = 'canvas'
    }

    return null
  }

  if (key !== nodeHistoryNodeKey) {
    if (nodeHistoryTimer !== null) {
      clearTimeout(nodeHistoryTimer)
      nodeHistoryTimer = null
    }

    nodeUndoStack.value.length = 0
    nodeRedoStack.value.length = 0
    nodeHistoryPending = null
    nodeHistoryNodeKey = key
    nodeHistoryCurrent = takeNodeDataProjection(node)
  }

  return node
}

function nodeHistorySessionWaitsForBlur() {
  if (!nodeHistoryPending) {
    return false
  }

  if (!['title', 'description', 'personalNote'].includes(nodeHistoryPending.key)) {
    return false
  }

  if (typeof document === 'undefined') {
    return false
  }

  const active = document.activeElement

  return Boolean(
    active &&
    active.closest?.('.skill-detail-panel') &&
    (
      isHistoryTextEntryTarget(active) ||
      active.isContentEditable ||
      active.closest?.('[contenteditable="true"]')
    )
  )
}

function scheduleNodeHistoryCommit() {
  if (nodeHistoryTimer !== null) {
    clearTimeout(nodeHistoryTimer)
  }

  nodeHistoryTimer = setTimeout(() => {
    nodeHistoryTimer = null

    // Tipp-Session im selben Feld bleibt ein Schritt, bis Fokus/Blur endet.
    if (nodeHistorySessionWaitsForBlur()) {
      scheduleNodeHistoryCommit()
      return
    }

    commitNodeHistory()
  }, NODE_HISTORY_GROUP_MS)
}

/*
 * Vor einer Inhaltsaenderung im Detail-Panel aufrufen. Gleiche Session-Keys
 * (z. B. Titel-Tippen, Slider-Drag) werden gebuendelt; ein Wechsel committet
 * die vorherige Session zuerst, damit die Reihenfolge stimmt.
 */
function prepareNodeHistoryMutation(key, label) {
  if (nodeHistoryRestoring || isHydrating.value) {
    return
  }

  flushPendingCanvasContentHistory()

  const node = ensureNodeHistorySelection()

  if (!node || selectedNodeIsEmbedded.value) {
    return
  }

  if (nodeHistoryPending && nodeHistoryPending.key !== key) {
    commitNodeHistory()
  }

  if (!nodeHistoryPending) {
    nodeHistoryPending = {key, label}
  } else if (label) {
    nodeHistoryPending.label = label
  }

  scheduleNodeHistoryCommit()
}

function syncCanvasBaselineFromContent() {
  if (
    canvasHistoryRestoring ||
    isHydrating.value ||
    canvasHistoryCurrent === null ||
    canvasHistoryDirty
  ) {
    return
  }

  // Laufende Canvas-Struktur-Aenderungen nicht ueberschreiben.
  if (takeCanvasHistorySignature() !== canvasHistorySignature) {
    return
  }

  canvasHistoryCurrent = takeCanvasProjection()
}

function syncNodeHistoryBaselineToSelection() {
  if (nodeHistoryRestoring || nodeHistoryPending) {
    return
  }

  const node = selectedNode.value

  if (!node || !nodeHistoryNodeKey || nodeSelectionKey(node) !== nodeHistoryNodeKey) {
    return
  }

  nodeHistoryCurrent = takeNodeDataProjection(node)
}

function commitNodeHistory(labelOverride = '') {
  if (nodeHistoryTimer !== null) {
    clearTimeout(nodeHistoryTimer)
    nodeHistoryTimer = null
  }

  if (nodeHistoryRestoring || isHydrating.value || !nodeHistoryPending) {
    return false
  }

  const node = ensureNodeHistorySelection()

  if (!node || !nodeHistoryNodeKey) {
    return false
  }

  const nextData = takeNodeDataProjection(node)
  const actionLabel = labelOverride ||
    nodeHistoryPending.label ||
    'Node bearbeiten'
  const entry = createHistoryEntry(
    actionLabel,
    nodeHistoryCurrent ?? {},
    nextData
  )

  if (!entry) {
    nodeHistoryCurrent = nextData
    nodeHistoryPending = null
    return false
  }

  nodeUndoStack.value.push(entry)
  trimNodeHistoryStack(nodeUndoStack.value)
  nodeRedoStack.value.length = 0
  nodeHistoryCurrent = nextData
  nodeHistoryPending = null
  syncCanvasBaselineFromContent()
  return true
}

function applyNodeHistoryPatch(patch, direction) {
  const node = selectedNode.value
  const nodeId = node?.id

  if (!nodeId) {
    return false
  }

  const index = nodes.value.findIndex(item => item.id === nodeId)

  if (index < 0) {
    return false
  }

  const currentData = cloneHistoryValue(nodes.value[index].data ?? {})
  applyHistoryPatch(currentData, patch, direction)
  const changedFields = historyPatchChangedFields(patch)

  nodeHistoryRestoring = true

  nodes.value = nodes.value.map(item =>
    item.id === nodeId ? {...item, data: currentData} : item
  )

  if (changedFields.has('title') || changedFields.has('titleVariants')) {
    resetTitleCycle(nodeId)
  }

  // Mastery kann States/Verfuegbarkeit veraendern.
  if (changedFields.has('mastery')) {
    updateSkillAvailability()
  }

  refreshSelectedNode()

  if (
    selectedNode.value?.type === 'header' &&
    (changedFields.has('title') || changedFields.has('multiline'))
  ) {
    nextTick(() => updateNodeInternals())
  }

  nextTick(() => {
    nextTick(() => {
      nodeHistoryRestoring = false
      saveSkillTree()
    })
  })

  return true
}

/** @returns {boolean} true, wenn ein Detail-Panel-Schritt zurueckgenommen wurde. */
function undoNodeHistory() {
  flushPendingCanvasContentHistory()
  commitNodeHistory()
  ensureNodeHistorySelection()

  if (!nodeUndoStack.value.length || !selectedNode.value) {
    return false
  }

  const entry = nodeUndoStack.value.pop()

  if (!applyNodeHistoryPatch(entry.ops, 'before')) {
    nodeUndoStack.value.push(entry)
    return false
  }

  nodeHistoryCurrent = takeNodeDataProjection(selectedNode.value)
  syncCanvasBaselineFromContent()
  nodeRedoStack.value.push(entry)
  trimNodeHistoryStack(nodeRedoStack.value)
  return true
}

/** @returns {boolean} true, wenn ein Detail-Panel-Schritt wiederhergestellt wurde. */
function redoNodeHistory() {
  flushPendingCanvasContentHistory()
  commitNodeHistory()
  ensureNodeHistorySelection()

  if (!nodeRedoStack.value.length || !selectedNode.value) {
    return false
  }

  const entry = nodeRedoStack.value.pop()

  if (!applyNodeHistoryPatch(entry.ops, 'after')) {
    nodeRedoStack.value.push(entry)
    return false
  }

  nodeHistoryCurrent = takeNodeDataProjection(selectedNode.value)
  syncCanvasBaselineFromContent()
  nodeUndoStack.value.push(entry)
  trimNodeHistoryStack(nodeUndoStack.value)
  return true
}

const activeHistoryTarget = computed(() => (
  historyTarget.value === 'panel' && selectedNode.value ? 'panel' : 'canvas'
))

const canUndoCanvasHistory = computed(() => canvasUndoStack.value.length > 0)
const canRedoCanvasHistory = computed(() => canvasRedoStack.value.length > 0)
const canUndoNodeHistory = computed(() => nodeUndoStack.value.length > 0)
const canRedoNodeHistory = computed(() => nodeRedoStack.value.length > 0)

const canUndoActiveHistory = computed(() => (
  activeHistoryTarget.value === 'panel'
    ? canUndoNodeHistory.value
    : canUndoCanvasHistory.value
))

const canRedoActiveHistory = computed(() => (
  activeHistoryTarget.value === 'panel'
    ? canRedoNodeHistory.value
    : canRedoCanvasHistory.value
))

const activeUndoHistoryLabel = computed(() => {
  if (activeHistoryTarget.value === 'panel') {
    return nodeUndoStack.value[nodeUndoStack.value.length - 1]?.label ?? ''
  }

  return canvasUndoStack.value[canvasUndoStack.value.length - 1]?.label ?? ''
})

const activeRedoHistoryLabel = computed(() => {
  if (activeHistoryTarget.value === 'panel') {
    return nodeRedoStack.value[nodeRedoStack.value.length - 1]?.label ?? ''
  }

  return canvasRedoStack.value[canvasRedoStack.value.length - 1]?.label ?? ''
})

function undoActiveHistory() {
  if (activeHistoryTarget.value === 'panel') {
    return undoNodeHistory()
  }

  return undoCanvasHistory()
}

function redoActiveHistory() {
  if (activeHistoryTarget.value === 'panel') {
    return redoNodeHistory()
  }

  return redoCanvasHistory()
}

function activatePanelHistory() {
  if (selectedNode.value) {
    historyTarget.value = 'panel'
  }
}

function activateCanvasHistory(event) {
  const target = event?.target
  const typingTarget = Boolean(
    target && (
      isHistoryTextEntryTarget(target) ||
      target.isContentEditable ||
      target.closest?.('[contenteditable="true"]')
    )
  )

  if (!typingTarget) {
    flushPendingCanvasContentHistory()
  }

  commitNodeHistory()
  syncCanvasBaselineFromContent()
  historyTarget.value = 'canvas'
}

function handlePanelHistoryFocusOut() {
  if (nodeHistoryPending) {
    commitNodeHistory()
  }
}

watch(
  () => nodeSelectionKey(selectedNode.value),
  () => {
    ensureNodeHistorySelection()
  },
  {flush: 'sync'}
)
// endregion

let pendingTreeFit = false
let pendingTreeFitTimer = null

/**
 * Maximaler Fit-Zoom abhängig von den sichtbaren Nodes:
 * - 1 Node (alles eingeklappt): 80 %, damit er nicht bildschirmfüllend
 *   aufgeblasen wird, aber auch nicht winzig wirkt,
 * - mehrere Nodes: so viel wie möglich (bis 250 %).
 */
function treeFitMaxZoom() {
  const visibleCount = flowNodes.value.reduce(
    (count, node) => node.hidden ? count : count + 1,
    0
  )

  return visibleCount <= 1 ? 0.8 : 2.5
}

function fitContentSmart() {
  fitView({
    padding: 0.1,
    duration: 200,
    maxZoom: treeFitMaxZoom()
  })
}

/** Erstes Skill-Node (oberste Position als Startpunkt). */
function firstSkillNode() {
  const skills = nodes.value.filter(node => node.type === 'skill')

  if (skills.length === 0) {
    return null
  }

  return [...skills].sort((left, right) => (
    (left.position.y - right.position.y) ||
    (left.position.x - right.position.x)
  ))[0]
}

/**
 * Standard-Ansicht „Erster Skill“: zentriert den obersten Skill und zoomt
 * so, dass er höchstens ~20 % der Viewport-Breite/-Höhe einnimmt.
 */
function applyFirstSkillView() {
  const node = firstSkillNode()

  if (!node) {
    return false
  }

  const container = vueFlow.value?.$el ?? document.querySelector('.vue-flow')
  const bounds = container?.getBoundingClientRect?.()

  if (!bounds) {
    return false
  }

  const size = nodeDimensions.value[node.id] || DEFAULT_NODE_SIZE
  const maxWidth = bounds.width * 0.2
  const maxHeight = bounds.height * 0.2
  const zoom = Math.max(
    0.1,
    Math.min(4, Math.min(maxWidth / size.width, maxHeight / size.height))
  )

  setCenter(node.position.x, node.position.y, {zoom, duration: 0})

  return true
}

/** Passt den Viewport nach einem Tree-Wechsel auf die sichtbaren Nodes an. */
function runPendingTreeFit() {
  if (!pendingTreeFit) {
    return
  }

  pendingTreeFit = false
  clearTimeout(pendingTreeFitTimer)
  pendingTreeFitTimer = null

  const firstSkillView = defaultTreeView.value === 'first-skill' &&
    applyFirstSkillView()

  if (!firstSkillView) {
    fitView({padding: 0.1, duration: 0, maxZoom: treeFitMaxZoom()})
  }

  nextTick(() => {
    const zoom = getViewport().zoom || 1
    const treeId = activeSkillTreeId.value

    if (treeId) {
      growthBaselineZooms.value = {
        ...growthBaselineZooms.value,
        [treeId]: zoom
      }
    }
  })
}

/**
 * Wartet auf die Node-Messung nach einem Tree-Wechsel. `onNodesInitialized`
 * löst den Fit aus; der Timer greift, falls das Event nicht erneut feuert.
 */
function scheduleTreeFit() {
  pendingTreeFit = true
  clearTimeout(pendingTreeFitTimer)
  pendingTreeFitTimer = setTimeout(runPendingTreeFit, 320)
}

/** Bricht einen noch ausstehenden Fit ab (z. B. Deep-Link zentriert selbst). */
function cancelPendingTreeFit() {
  pendingTreeFit = false
  clearTimeout(pendingTreeFitTimer)
  pendingTreeFitTimer = null
}

function switchSkillTree(skillTreeId, options = {}) {
  if (!allSkillTrees.value[skillTreeId]) {
    return
  }

  isHydrating.value = true

  activeSkillTreeId.value = skillTreeId
  skillTreeSettingsStore.markSkillTreeUsed(skillTreeId)
  subtreeReturnTreeId.value = options.returnTo ?? null
  imageEditNodeId.value = null

  loadSkillTree(skillTreeId)

  selectedNode.value = null
  detailEditMode.value = false
  activeSkillVideoId.value = null
  showContentSettings.value = false
  showAddMenu.value = false
  mobileSheetHeight.value = 55

  isHydrating.value = false
}

/**
 * Klappt alle Vorfahren eines Nodes auf. Nötig für Deep-Links (Skills-Seite,
 * Storyline), weil ein Tree beim Öffnen eingeklappt startet und der Ziel-
 * Node sonst unsichtbar bliebe.
 */
function expandAncestorsOf(nodeId) {
  if (!nodeId || collapsedNodeIds.value.length === 0) {
    return
  }

  const parents = new Map()

  for (const edge of edges.value) {
    if (isSubtreeEndpoint(edge.source) || isSubtreeEndpoint(edge.target)) {
      continue
    }

    if (!parents.has(edge.target)) {
      parents.set(edge.target, [])
    }

    parents.get(edge.target).push(edge.source)
  }

  const collapsed = new Set(collapsedNodeIds.value)
  const queue = [...(parents.get(nodeId) ?? [])]
  const seen = new Set()

  while (queue.length > 0) {
    const parentId = queue.pop()

    if (seen.has(parentId)) {
      continue
    }

    seen.add(parentId)
    collapsed.delete(parentId)
    queue.push(...(parents.get(parentId) ?? []))
  }

  if (collapsed.size !== collapsedNodeIds.value.length) {
    const nextSnapshots = {...collapsedSnapshots.value}

    for (const id of collapsedNodeIds.value) {
      if (!collapsed.has(id)) {
        delete nextSnapshots[id]
      }
    }

    collapsedNodeIds.value = [...collapsed]
    collapsedSnapshots.value = nextSnapshots
  }
}

/**
 * Deep-Link (`?tree=&node=` aus der Skills-Seite, `?tree=` aus den
 * Heute-Modulen): öffnet den Tree; ist zusätzlich ein Node angegeben,
 * wird er selektiert und der Canvas darüber zentriert. Danach wird die
 * Query entfernt, damit ein Reload nicht erneut springt.
 */
async function focusNodeFromQuery() {
  const treeId = String(route.query.tree ?? '')
  const nodeId = String(route.query.node ?? '')

  if (!treeId || !allSkillTrees.value[treeId]) {
    return
  }

  if (hiddenSkillTreeIds.value.includes(treeId)) {
    skillTreeSettingsStore.hiddenSkillTrees =
      hiddenSkillTreeIds.value.filter(id => id !== treeId)
  }

  if (activeSkillTreeId.value !== treeId) {
    switchSkillTree(treeId)
  }

  if (!nodeId) {
    router.replace({query: {}})
    return
  }

  await nextTick()

  const node = nodes.value.find(item => String(item.id) === nodeId)

  if (node) {
    expandAncestorsOf(node.id)
    await nextTick()

    cancelPendingTreeFit()
    handleNodeClick({node})

    const width = node.dimensions?.width || 160
    const height = node.dimensions?.height || 148
    const zoom = Math.max(getViewport().zoom || 1, 0.8)

    setCenter(
      node.position.x + width / 2,
      node.position.y + height / 2,
      {zoom, duration: 300}
    )
  }

  router.replace({query: {}})
}

/**
 * Verweis-Button im Detail-Panel eingebetteter Sub-Tree-Nodes: öffnet den
 * Original-Tree des Nodes, klappt Vorfahren auf und zentriert/selektiert
 * den Skill dort. Die Einbettung selbst bleibt read-only.
 */
async function openNodeInTree(treeId, nodeId) {
  if (!treeId || !nodeId) {
    return
  }

  if (!allSkillTrees.value[treeId]) {
    Notify.create({
      type: 'warning',
      message: 'Der Original-Tree dieses Skills fehlt.',
      timeout: 2600
    })

    return
  }

  const returnTo = activeSkillTreeId.value

  if (activeSkillTreeId.value !== treeId) {
    switchSkillTree(treeId, {returnTo})
    await nextTick()
  }

  const node = nodes.value.find(item => String(item.id) === String(nodeId))

  if (!node) {
    Notify.create({
      type: 'warning',
      message: 'Der Skill wurde im Original-Tree nicht gefunden.'
    })

    return
  }

  expandAncestorsOf(node.id)

  // Auch willentliche Fold-Tags auf dem Weg dorthin lösen, sonst bleibt
  // der Ziel-Skill im Original-Tree unsichtbar.
  const nextSelf = new Set(selfCollapsedNodeIds.value)
  nextSelf.delete(node.id)
  let cursor = primaryParentMap.value.get(node.id)
  let guard = 0

  while (cursor && guard < 64) {
    nextSelf.delete(cursor)
    cursor = primaryParentMap.value.get(cursor)
    guard++
  }

  selfCollapsedNodeIds.value = [...nextSelf]

  await nextTick()

  cancelPendingTreeFit()
  handleNodeClick({node})

  const width = node.dimensions?.width || 160
  const height = node.dimensions?.height || 148
  const zoom = Math.max(getViewport().zoom || 1, 0.8)

  setCenter(
    node.position.x + width / 2,
    node.position.y + height / 2,
    {zoom, duration: 300}
  )
}

/**
 * Verweis-Button im Detail-Panel eingebetteter Sub-Tree-Nodes: öffnet den
 * Original-Tree des Nodes, klappt Vorfahren auf und zentriert/selektiert
 * den Skill dort. Die Einbettung selbst bleibt read-only.
 */
async function openSelectedEmbeddedNodeOwner() {
  const data = selectedNode.value?.data

  await openNodeInTree(data?.embeddedTreeId, data?.embeddedNodeId)
}

/** Teleport-Fenster: Ziel-Tree öffnen und den Skill dort selektieren. */
async function openTeleportTarget(data) {
  await openNodeInTree(data?.treeId, data?.nodeId)
}

// region SUB-TREE VERWALTUNG

/**
 * Sorgt dafür, dass ein Tree einen gespeicherten State besitzt.
 * Composition-Referenzen arbeiten bewusst nur mit gespeicherten IDs –
 * ein noch nie geöffneter Seed-Tree wird hier materialisiert.
 */
function ensureTreeState(treeId) {
  if (loadedTreeId.value === treeId) {
    saveSkillTree()
  }

  if (skillTreeStore.getSkillTree(treeId)) {
    return true
  }

  const meta = allSkillTrees.value[treeId]

  if (!meta) {
    return false
  }

  skillTreeStore.saveSkillTree(
    treeId,
    normalizeSkillProgressNodes(createNodes(meta.skills ?? [])),
    createEdges(meta.connections ?? []),
    meta.version ?? 1
  )

  return true
}

/**
 * Einfüge-Position für Referenzkarten und Sub-Tree-Header: exakt der
 * Mittelpunkt des sichtbaren Canvas-Bereichs – dieselbe Regel wie bei
 * Skill-, Text- und Content-Nodes. `frameOrigin` ist die linke obere Ecke,
 * deshalb wird hier die halbe Karten-Größe abgezogen.
 */
function getSubtreeInsertOrigin(mode = 'reference') {
  const center = getViewportCenterPosition()
  const size = mode === 'embedded'
    ? {width: 300, height: 64}
    : {width: 300, height: 90}

  return {
    x: center.x - size.width / 2,
    y: center.y - size.height / 2
  }
}

/**
 * Normalisiert eine eingegebene URL: ergänzt fehlendes https:// und
 * akzeptiert nur http(s). Leerer/ungültiger Wert → ''.
 */
function normalizeExternalUrl(raw) {
  const value = String(raw ?? '').trim()

  if (!value) {
    return ''
  }

  const candidate = /^[a-z][a-z0-9+.-]*:\/\//i.test(value)
    ? value
    : `https://${value}`

  try {
    const url = new URL(candidate)

    return ['http:', 'https:'].includes(url.protocol)
      ? url.toString()
      : ''
  } catch {
    return ''
  }
}

function openExternalLinkDialog(nodeId = null) {
  if (!isEditMode.value) {
    return
  }

  const node = nodeId
    ? nodes.value.find(item => item.id === nodeId)
    : null

  externalLinkNodeId.value = node?.id ?? null
  externalLinkForm.value = {
    title: node?.data?.title ?? '',
    url: node?.data?.url ?? ''
  }
  externalLinkError.value = ''
  showAddMenu.value = false
  showExternalLinkDialog.value = true
}

function saveExternalLink() {
  const title = externalLinkForm.value.title.trim()
  const safeUrl = normalizeExternalUrl(externalLinkForm.value.url)

  if (!title) {
    externalLinkError.value = 'Bitte einen Titel angeben.'
    return
  }

  if (!safeUrl) {
    externalLinkError.value = 'Bitte eine gültige http(s)-URL angeben.'
    return
  }

  const editingId = externalLinkNodeId.value

  const linkLabel = editingId
    ? 'Externen Link bearbeiten'
    : 'Externen Link hinzufügen'

  setCanvasHistoryLabel(linkLabel)
  markCanvasHistoryDirty(linkLabel)

  if (editingId) {
    nodes.value = nodes.value.map(node =>
      node.id === editingId
        ? {
          ...node,
          data: {
            ...node.data,
            title,
            url: safeUrl
          }
        }
        : node
    )
    refreshSelectedNode()
  } else {
    const id = crypto.randomUUID()

    nodes.value = [
      ...nodes.value,
      {
        id,
        type: 'externalLink',
        position: getViewportCenterPosition(),
        data: {
          id,
          title,
          url: safeUrl
        },
        draggable: isEditMode.value,
        selectable: isEditMode.value,
        connectable: true,
        deletable: false
      }
    ]
  }

  externalLinkError.value = ''
  externalLinkNodeId.value = null
  showExternalLinkDialog.value = false
  commitCanvasHistory(linkLabel)
}

function openSubtreePicker(mode = 'reference') {
  subtreeInsertMode.value = mode === 'embedded' ? 'embedded' : 'reference'
  showAddMenu.value = false
  showTreeMenu.value = false
  subtreeToAdd.value = null
  showSubtreePicker.value = true
}

async function confirmAddSubtree() {
  const subTreeId = subtreeToAdd.value
  const mainTreeId = activeSkillTreeId.value

  if (!subTreeId) {
    return
  }

  if (activeTreeUsage.value.isSubtree) {
    Notify.create({
      type: 'warning',
      message: 'Ein Sub-Tree kann in v1 keine eigenen Sub-Trees enthalten.'
    })

    return
  }

  if (
    !ensureTreeState(mainTreeId) ||
    !ensureTreeState(subTreeId)
  ) {
    Notify.create({
      type: 'negative',
      message: 'Der Skilltree konnte nicht vorbereitet werden.'
    })

    return
  }

  const result = skillTreeStore.addSubtree(
    mainTreeId,
    subTreeId,
    getSubtreeInsertOrigin(subtreeInsertMode.value),
    subtreeInsertMode.value
  )

  if (!result.ok) {
    const messages = {
      missing: 'Der gewählte Tree wurde nicht gefunden.',
      self: 'Ein Tree kann nicht sein eigener Sub-Tree sein.',
      container: 'Dieser Tree enthält bereits Sub-Trees und kann noch nicht als Sub-Tree verwendet werden.',
      nested: 'Ein Sub-Tree kann in v1 keine eigenen Sub-Trees enthalten.',
      duplicate: 'Dieser Tree ist bereits enthalten.',
      cycle: 'Diese Zuordnung würde einen Zyklus erzeugen.'
    }

    Notify.create({
      type: 'warning',
      message: messages[result.reason] ?? 'Der Sub-Tree konnte nicht hinzugefügt werden.'
    })

    return
  }

  const title = allSkillTrees.value[subTreeId]?.title ?? subTreeId

  if (subtreeInsertMode.value === 'embedded') {
    const viewKey = `${mainTreeId}:${subTreeId}`

    // Doppelt absichern: Auch wenn der Eintrag durch Alt-Daten oder einen
    // parallelen Tab noch als Referenz vorliegt, muss die Auswahl
    // „Subtree einfügen“ den Modus sicher setzen.
    skillTreeStore.setSubtreeMode(mainTreeId, subTreeId, 'embedded')

    skillTreeSettingsStore.subtreeViewState = {
      ...(skillTreeSettingsStore.subtreeViewState ?? {}),
      [viewKey]: {expanded: false}
    }
  }

  showSubtreePicker.value = false
  subtreeToAdd.value = null

  Notify.create({
    type: 'positive',
    message: subtreeInsertMode.value === 'embedded'
      ? `„${title}“ als Sub-Tree eingebettet.`
      : `„${title}“ verlinkt.`
  })

  await nextTick()

  // Nicht auf fitView() verlassen: Der neue Frame ist beim ersten Messen
  // oft noch nicht erfasst und landet dadurch außerhalb des Viewports.
  // Stattdessen deterministisch auf den neuen Eintrag zentrieren.
  setTimeout(() => {
    focusSubtreeEntry(subTreeId)
  }, 120)
}

/**
 * Zentriert den Viewport auf einen Sub-Tree-Eintrag. Maßgeblich ist der
 * Header (300 × 64); ein geöffneter Sub-Canvas ist nur ein Overlay und
 * wird nicht eingepasst.
 */
function focusSubtreeEntry(subTreeId) {
  const entry = activeSubtreeEntries.value.find(item => item.id === subTreeId)

  if (!entry) {
    return
  }

  const container = vueFlow.value?.$el ?? document.querySelector('.vue-flow')
  const bounds = container?.getBoundingClientRect?.()

  if (!bounds) {
    return
  }

  const padding = 72
  const target = entry.mode === 'embedded'
    ? {
      x: entry.frameOrigin.x,
      y: entry.frameOrigin.y,
      width: 300,
      height: 64
    }
    : {
      x: entry.frameOrigin.x,
      y: entry.frameOrigin.y,
      width: 300,
      height: 90
    }

  const zoom = Math.min(
    maxZoom,
    Math.max(
      minZoom,
      Math.min(
        (bounds.width - padding * 2) / target.width,
        (bounds.height - padding * 2) / target.height,
        1.2
      )
    )
  )

  setViewport({
    x: bounds.width / 2 - (target.x + target.width / 2) * zoom,
    y: bounds.height / 2 - (target.y + target.height / 2) * zoom,
    zoom
  })
}

function removeSubtreeFromActive(subTreeId) {
  const mainTreeId = activeSkillTreeId.value
  const title = allSkillTrees.value[subTreeId]?.title ?? subTreeId

  if (!skillTreeStore.removeSubtree(mainTreeId, subTreeId)) {
    return
  }

  // Verknüpfungen zur Karte/zum Frame mit entfernen.
  const removedNodeIds = new Set([
    `subtree-card-${subTreeId}`,
    `subtree-frame-${subTreeId}`
  ])

  edges.value = edges.value.filter(edge =>
    !removedNodeIds.has(edge.source) && !removedNodeIds.has(edge.target)
  )

  Notify.create({
    type: 'positive',
    message: `„${title}“ aus diesem Tree entfernt. Der Sub-Tree bleibt erhalten.`
  })
}

function toggleSubtreeExpanded(treeId) {
  const key = `${activeSkillTreeId.value}:${treeId}`
  const current = skillTreeSettingsStore.subtreeViewState?.[key]?.expanded === true

  skillTreeSettingsStore.subtreeViewState = {
    ...(skillTreeSettingsStore.subtreeViewState ?? {}),
    [key]: {
      ...(skillTreeSettingsStore.subtreeViewState?.[key] ?? {}),
      expanded: !current
    }
  }
}

function setSubtreeModeForActive(treeId, mode) {
  const mainId = activeSkillTreeId.value
  const title = allSkillTrees.value[treeId]?.title ?? treeId
  const previousMode = activeSubtreeEntries.value.find(
    entry => entry.id === treeId
  )?.mode

  if (!skillTreeStore.setSubtreeMode(mainId, treeId, mode)) {
    return
  }

  // Karte und Frame haben unterschiedliche Node-IDs – bestehende
  // Verknüpfungen auf die neue ID umziehen.
  if (previousMode && previousMode !== mode) {
    const fromId = `subtree-${previousMode === 'embedded' ? 'frame' : 'card'}-${treeId}`
    const toId = `subtree-${mode === 'embedded' ? 'frame' : 'card'}-${treeId}`

    edges.value = edges.value.map(edge => ({
      ...edge,
      source: edge.source === fromId ? toId : edge.source,
      target: edge.target === fromId ? toId : edge.target
    }))
  }

  if (mode === 'embedded') {
    const key = `${mainId}:${treeId}`

    // Regel: Sub-Trees starten IMMER eingeklappt – auch beim Umschalten
    // einer bestehenden Referenzkarte auf „eingebettet“.
    skillTreeSettingsStore.subtreeViewState = {
      ...(skillTreeSettingsStore.subtreeViewState ?? {}),
      [key]: {expanded: false}
    }
  }

  Notify.create({
    type: 'positive',
    message: mode === 'embedded'
      ? `„${title}“ wird jetzt eingebettet angezeigt.`
      : `„${title}“ wird jetzt als Link angezeigt.`
  })
}

function openSubtreeStandalone(treeId) {
  if (!allSkillTrees.value[treeId]) {
    Notify.create({
      type: 'warning',
      message: 'Dieser Sub-Tree fehlt – es ist nur der Link vorhanden.',
      timeout: 2600
    })

    return
  }

  if (!ensureTreeState(treeId)) {
    return
  }

  const returnTo = activeSkillTreeId.value

  showTreeMenu.value = false
  showSubtreePicker.value = false

  switchSkillTree(treeId, {returnTo})
}

function returnToParentTree() {
  const parentId = subtreeReturnTreeId.value

  if (parentId && allSkillTrees.value[parentId]) {
    switchSkillTree(parentId)
    return
  }

  subtreeReturnTreeId.value = null
}

function handleSubtreeCardDrag({node}) {
  if (node?.type !== 'subtreeCard') {
    return
  }

  // Erst bei echter Bewegung markieren. Ein reiner Klick auf die Karte
  // soll weiterhin den Sub-Tree öffnen.
  draggingSubtreeCardId.value = node.id
}

function handleSubtreeCardDragStop({node}) {
  // Auch wenn ein Skill-/Header-Node gezogen wurde: Eine Mehrfachauswahl
  // kann Karten/Frames enthalten, die mitgewandert sind.
  persistSelectedSubtreeOrigins(node)

  // Klick nach dem Drag unterdrücken; im nächsten Tick ist der Guard weg.
  setTimeout(() => {
    draggingSubtreeCardId.value = null
  }, 0)
}

/**
 * Schreibt die neue Position einer Karte/eines Frames in die Composition
 * und räumt den lokalen Drag-Override auf.
 */
function persistSubtreeOrigin (treeId, origin) {
  if (!treeId || !origin) {
    return
  }

  const entry = activeSubtreeEntries.value.find(item => item.id === treeId)
  const current = entry?.frameOrigin

  if (
    !current ||
    Math.round(current.x) !== Math.round(origin.x) ||
    Math.round(current.y) !== Math.round(origin.y)
  ) {
    skillTreeStore.moveSubtree(activeSkillTreeId.value, treeId, {
      x: origin.x,
      y: origin.y
    })
  }

  if (layoutSubtreeOrigins.value[treeId]) {
    const next = {...layoutSubtreeOrigins.value}
    delete next[treeId]
    layoutSubtreeOrigins.value = next
  }
}

/**
 * Persistiert alle ausgewählten Karten/Frames (plus optional den gerade
 * gezogenen Node). Skill-/Header-Nodes werden bereits über
 * handleNodesChange gespeichert.
 */
function persistSelectedSubtreeOrigins (extraNode = null) {
  const seen = new Set()
  const nodesToCheck = [
    ...(getSelectedNodes.value ?? []),
    extraNode
  ]

  nodesToCheck.forEach(node => {
    if (
      !node ||
      (node.type !== 'subtreeCard' && node.type !== 'subtreeFrame')
    ) {
      return
    }

    const treeId = node.data?.treeId

    if (!treeId || seen.has(treeId)) {
      return
    }

    seen.add(treeId)
    persistSubtreeOrigin(treeId, node.position)
  })
}

function handleSelectedNodesDragStop () {
  persistSelectedSubtreeOrigins()
  setCanvasHistoryLabel('Node verschieben')
  flushScheduledSkillTreeSave()
  commitCanvasHistory('Node verschieben', {force: true})
}

// endregion SUB-TREE VERWALTUNG

// region SKILLTREE-VERWALTUNG

/**
 * Erzeugt aus einem Titel eine freie, gut lesbare ID.
 */
function createSkillTreeId(title) {
  return buildSkillTreeId(title, [
    ...new Set([
      ...Object.keys(allSkillTrees.value),
      ...Object.keys(seedSkillTrees)
    ])
  ])
}

/**
 * Eindeutiger Anzeigename: Zwei Trees mit gleichem Titel wären im Select
 * und im Menü nicht unterscheidbar.
 */
function createUniqueSkillTreeTitle(baseTitle, suffix = '') {
  return buildUniqueSkillTreeTitle(
    baseTitle,
    Object.values(allSkillTrees.value).map(tree => tree.title),
    suffix
  )
}

/**
 * Der Manager legt den Tree an; der Tree-View wechselt direkt dorthin und
 * öffnet den Edit-Modus fürs Basis-Layout.
 *
 * @param {{id: string, title: string}} created
 */
function handleManagerCreated(created) {
  if (!created?.id) {
    return
  }

  showTreeMenu.value = false
  switchSkillTree(created.id)
  isEditMode.value = true
}

/**
 * Exportiert den aktuell geöffneten Skilltree als JSON-Datei.
 * Quelle ist bewusst der In-Memory-Stand (nodes/edges), damit auch die
 * letzte Änderung enthalten ist, die noch nicht gespeichert wurde.
 *
 * Persönliche Daten (Notizen, Mastery, Aktivierungsstatus) werden nur
 * aufgenommen, wenn die jeweilige Export-Option aktiv ist.
 */
function exportActiveSkillTree(options = {}) {
  const id = activeSkillTreeId.value
  const meta = allSkillTrees.value[id]

  const resolvedOptions = {
    personalNotes: Boolean(options.personalNotes),
    mastery: options.mastery !== false,
    state: options.state !== false,
    focusTiers: Boolean(options.focusTiers),
    // Sub-Trees & Referenzkarten sind opt-in (Default aus).
    subtrees: Boolean(options.subtrees)
  }

  if (!id || !meta) {
    Notify.create({
      type: 'warning',
      message: 'Kein Skilltree geöffnet.'
    })

    return false
  }

  const storedState = skillTreeStore.getSkillTree(id)

  const treeState = loadedTreeId.value === id
    ? {
      version: storedState?.version ?? meta.version ?? 1,
      nodes: nodes.value,
      edges: edges.value
    }
    : storedState

  if (!treeState) {
    Notify.create({
      type: 'warning',
      message: 'Für diesen Skilltree ist kein Stand vorhanden.'
    })

    return false
  }

  const exportedNodes = (treeState.nodes ?? []).map(node => {    const data = {...(node.data ?? {})}

    if (!resolvedOptions.personalNotes) {
      delete data.personalNote
      delete data.personalNoteOrigin
    }

    if (!resolvedOptions.mastery) {
      delete data.mastery
    }

    if (!resolvedOptions.state) {
      delete data.state
    }

    if (!resolvedOptions.focusTiers) {
      delete data.focusTier
      delete data.focusUpdatedAt
    }

    return {
      id: node.id,
      type: node.type,
      position: {
        x: Number(node.position?.x) || 0,
        y: Number(node.position?.y) || 0
      },
      ...(node.style && typeof node.style === 'object'
        ? {style: {...node.style}}
        : {}),
      data
    }
  })

  const viewState = {
    collapsedNodes: loadedTreeId.value === id
      ? [...collapsedNodeIds.value]
      : [...(storedState?.collapsedNodes ?? [])],
    selfCollapsedNodes: loadedTreeId.value === id
      ? [...selfCollapsedNodeIds.value]
      : [...(storedState?.selfCollapsedNodes ?? [])],
    collapsedSnapshots: loadedTreeId.value === id
      ? JSON.parse(JSON.stringify(collapsedSnapshots.value ?? {}))
      : JSON.parse(JSON.stringify(storedState?.collapsedSnapshots ?? {}))
  }

  const isSubtreeSceneNode = node =>
    node?.type === 'subtreeCard' || node?.type === 'subtreeFrame'
  const exportedNodeList = resolvedOptions.subtrees
    ? exportedNodes
    : exportedNodes.filter(node => !isSubtreeSceneNode(node))
  const keptNodeIds = new Set(exportedNodeList.map(node => node.id))
  const exportedEdgeList = (treeState.edges ?? []).filter(edge =>
    resolvedOptions.subtrees ||
    (keptNodeIds.has(edge.source) && keptNodeIds.has(edge.target))
  )

  const payload = {
    format: 'hgc-skilltree',
    // v3: saubere Nodes, Fokus-Option, Einklapp-Zustand, Composition.
    formatVersion: 3,
    id,
    title: meta.title,
    version: treeState.version ?? 1,
    masteryMax: skillTreeStore.getMasteryMax(id),
    xpMax: skillTreeStore.getXpMax(id),
    category: meta.category === 'class' ? 'class' : 'general',
    exportOptions: resolvedOptions,
    nodes: exportedNodeList,
    edges: exportedEdgeList,
    // Nur explizite Tree-Designs reisen mit; sonst greift der User-Default.
    ...(skillTreeSettingsStore.treeAppearance?.[id]
      ? {appearance: {...skillTreeSettingsStore.treeAppearance[id]}}
      : {}),
    pointStat: skillTreeSettingsStore.skillTreePointStats?.[id] ?? null,
    layoutLayers: loadedTreeId.value === id
      ? layoutLayersPayload()
      : (storedState?.layoutLayers ?? null),
    ...viewState
  }

  if (resolvedOptions.subtrees) {
    const refs = storedState?.composition?.subtrees ?? []

    payload.subtrees = refs.map(ref => ({
      treeId: ref.treeId,
      mode: ref.mode === 'embedded' ? 'embedded' : 'reference',
      order: Number(ref.order) || 0,
      frameOrigin: {
        x: Number(ref.frameOrigin?.x) || 0,
        y: Number(ref.frameOrigin?.y) || 0
      },
      // Titel mitnehmen: Fehlt der Tree beim Import, bleibt die Karte
      // sichtbar („Sub-Tree fehlt“).
      title: allSkillTrees.value[ref.treeId]?.title ?? ref.title ?? ref.treeId
    }))
  }

  const blob = new Blob(
    [JSON.stringify(payload, null, 2)],
    {type: 'application/json'}
  )

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = `${id}.json`

  document.body.appendChild(link)
  link.click()
  link.remove()

  // Verzögert freigeben: Manche Browser (v. a. Safari) brechen den Download
  // ab, wenn die Blob-URL im selben Tick widerrufen wird.
  setTimeout(() => URL.revokeObjectURL(url), 1000)

  showTreeMenu.value = false

  return true
}

/**
 * Öffnet den Share-Dialog mit dem aktuell sichtbaren Stand.
 * Sub-Trees (`composition`) und Fortschritt werden bewusst nicht
 * mitgegeben; die Registry sanitisiert zusätzlich.
 */
function openShareDialog() {
  const id = activeSkillTreeId.value
  const meta = allSkillTrees.value[id]
  const stored = skillTreeStore.getSkillTree(id)

  const treeState = loadedTreeId.value === id
    ? {
      version: stored?.version ?? meta?.version ?? 1,
      nodes: nodes.value,
      edges: edges.value
    }
    : stored

  if (!id || !meta || !treeState) {
    Notify.create({
      type: 'warning',
      message: 'Für diesen Skilltree ist noch kein Stand vorhanden.'
    })

    return
  }

  sharePayload.value = createSkilltreeSharePayload({
    title: meta.title,
    version: treeState.version,
    nodes: treeState.nodes,
    edges: treeState.edges
  })
  shareTitle.value = meta.title
  shareDialogVisible.value = true
  showTreeMenu.value = false
}

function openExportDialog() {
  exportOptions.value = {
    personalNotes: false,
    mastery: true,
    state: true,
    focusTiers: false,
    subtrees: false
  }
  showTreeMenu.value = false
  showExportDialog.value = true
}

function confirmExport() {
  if (exportActiveSkillTree(exportOptions.value)) {
    showExportDialog.value = false
  }
}

async function handleSkillTreeFile(event) {
  const file = event.target.files?.[0]

  // Zurücksetzen, damit dieselbe Datei erneut gewählt werden kann.
  event.target.value = ''

  if (!file) {
    return
  }

  try {
    const payload = JSON.parse(await file.text())

    importSkillTree(payload, file.name)
  } catch (error) {
    console.error('[Skilltree] Import fehlgeschlagen:', error)

    Notify.create({
      type: 'negative',
      message: 'Die Datei konnte nicht gelesen werden.'
    })
  }
}

/**
 * Bekannte Vue-Flow-Node-Typen des Skilltrees. Alles andere (auch alte
 * Dateien ohne `type`) fällt auf „skill“ zurück.
 */
const IMPORTED_NODE_TYPES = new Set([
  'skill',
  'class',
  'header',
  'externalLink',
  'text',
  'content',
  'teleport',
  'subtreeCard',
  'subtreeFrame'
])

/**
 * Felder eines „flachen“ Alt-Formats (Seed-Stil), die in `data` gehören.
 */
const FLAT_NODE_DATA_FIELDS = [
  'title',
  'icon',
  'description',
  'rarity',
  'mastery',
  'xp',
  'state',
  'content',
  'progressDisplay',
  'pointStat',
  'personalNote',
  'personalNoteOrigin',
  'focusTier',
  'focusUpdatedAt',
  'image',
  'multiline',
  'embeddedTreeId',
  'contentType',
  'contentSwitchable',
  'fileLinkId',
  'assetRef',
  'imageUrl',
  'linkUrl',
  'linkTitle',
  'url',
  'musicTrackId',
  'videoSource',
  'videoId',
  'videoUrl',
  'size',
  'treeId',
  'nodeId',
  'sourceTitle',
  'masteryMax',
  'mode',
  'expanded'
]

/**
 * Node-Daten einer Import-Datei: bevorzugt `node.data`; ältere Dateien
 * tragen die Felder direkt am Node (flach) und werden übernommen.
 *
 * @param {Object} node
 * @returns {Object}
 */
function importedNodeData(node) {
  if (node?.data && typeof node.data === 'object') {
    return {...node.data}
  }

  const data = {}

  for (const field of FLAT_NODE_DATA_FIELDS) {
    if (node?.[field] !== undefined) {
      data[field] = node[field]
    }
  }

  return data
}

/**
 * Ermittelt den Node-Typ einer Import-Datei. Neue Exporte tragen den
 * Vue-Flow-Typ direkt; Altbestände werden an den Daten erkannt.
 *
 * @param {Object} node
 * @returns {string}
 */
function resolveImportedNodeType(node) {
  if (IMPORTED_NODE_TYPES.has(node?.type)) {
    return node.type
  }

  const data = importedNodeData(node)

  if (data.contentType) {
    return 'content'
  }

  // Klassen-Nodes: Bild-Emblem ohne Mastery/State.
  if (data.image && data.mastery === undefined) {
    return 'class'
  }

  if (data.treeId) {
    return data.mode || data.expanded !== undefined
      ? 'subtreeFrame'
      : 'subtreeCard'
  }

  if (data.url) {
    return 'externalLink'
  }

  // Altbestände ohne Typ: Header erkennt man an `multiline`, Text-Nodes an
  // einer Beschreibung ohne Skill-Fortschritt.
  if (data.multiline !== undefined) {
    return 'header'
  }

  if (
    typeof data.description === 'string' &&
    data.mastery === undefined &&
    data.state === undefined &&
    data.rarity === undefined
  ) {
    return 'text'
  }

  return 'skill'
}

/**
 * Typgerechte Defaults: nur Skill-Nodes bekommen Rarity/Mastery/State.
 *
 * @param {string} type
 * @returns {Object}
 */
function importedNodeDefaults(type) {
  switch (type) {
    case 'header':
      return {title: 'Importierter Header', content: [], multiline: false}
    case 'externalLink':
      return {title: 'Importierter Link', url: '', content: []}
    case 'text':
      return {title: 'Importierter Text', description: '', content: []}
    case 'class':
      return {title: 'Importierte Klasse', icon: '🛡️', image: '', content: []}
    case 'content':
      return {
        contentType: 'link',
        contentSwitchable: true,
        linkUrl: '',
        linkTitle: '',
        imageUrl: '',
        musicTrackId: '',
        videoSource: 'youtube',
        videoId: '',
        videoUrl: '',
        size: {width: 300, height: 200},
        content: []
      }
    case 'subtreeCard':
      return {title: 'Importierter Subtree', content: []}
    case 'subtreeFrame':
      return {title: 'Importierter Subtree', mode: 'embedded', content: []}
    case 'teleport':
      return {
        title: 'Importierter Teleport',
        icon: '✨',
        treeId: '',
        nodeId: '',
        sourceTitle: ''
      }
    default:
      return {
        title: 'Importierter Skill',
        icon: '✨',
        description: '',
        rarity: 'common',
        mastery: 0,
        state: 'available',
        content: []
      }
  }
}

/**
 * Importiert einen Skilltree als NEUEN eigenen Tree.
 *
 * Bewusst kein Überschreiben: Der Import bekommt immer eine eigene ID.
 * Alle Node- und Edge-IDs werden neu vergeben, damit ein exportierter
 * Seed-Tree nicht als "fremder Tree" erkannt und beim Laden verworfen wird.
 */
function importSkillTree(payload, fileName = '') {
  if (!Array.isArray(payload?.nodes)) {
    Notify.create({
      type: 'negative',
      message: 'Ungültige Skilltree-Datei: "nodes" fehlt.'
    })

    return
  }

  const rawTitle = String(
    payload.title ||
    fileName.replace(/\.json$/i, '') ||
    'Importierter Skilltree'
  ).trim()

  const titleExists = Object.values(allSkillTrees.value).some(
    tree => tree.title === rawTitle
  )

  const title = titleExists
    ? createUniqueSkillTreeTitle(rawTitle, '(Import)')
    : rawTitle

  const id = createSkillTreeId(title)

  const idMap = new Map()
  const nodes = []
  const importedSubtreeRefs = new Map()
  let nodeIndex = 0
  let missingSubtrees = 0

  for (const node of payload.nodes) {
    if (!node || typeof node !== 'object') {
      continue
    }

    nodeIndex++

    const newId = `${id}-node-${nodeIndex}`
    const type = resolveImportedNodeType(node)
    const data = importedNodeData(node)

    // Sub-Tree-Karten/-Frames bleiben erhalten, auch wenn der verlinkte
    // Tree lokal fehlt: Die Karte zeigt dann nur den Titel („Sub-Tree
    // fehlt“). Die Composition wird unten aus den Referenzen aufgebaut.
    if (type === 'subtreeCard' || type === 'subtreeFrame') {
      const treeId = String(data.treeId ?? '').trim()

      if (!treeId) {
        continue
      }

      if (!allSkillTrees.value[treeId]) {
        missingSubtrees++
      }

      if (!importedSubtreeRefs.has(treeId)) {
        importedSubtreeRefs.set(treeId, {
          treeId,
          title: String(data.title ?? treeId).trim() || treeId,
          mode: type === 'subtreeFrame' && allSkillTrees.value[treeId]
            ? 'embedded'
            : 'reference',
          order: importedSubtreeRefs.size,
          frameOrigin: {
            x: Number(node.position?.x) || 0,
            y: Number(node.position?.y) || 0
          }
        })
      }

      // Karten/Frames werden aus der Composition gerendert – keine
      // doppelten Scene-Nodes anlegen. Alte Kanten auf Node-IDs werden
      // auf die virtuelle ID umgebogen.
      if (node.id != null) {
        idMap.set(
          String(node.id),
          allSkillTrees.value[treeId] && type === 'subtreeFrame'
            ? `subtree-frame-${treeId}`
            : `subtree-card-${treeId}`
        )
      }

      continue
    }

    if (node.id != null) {
      idMap.set(String(node.id), newId)
    }

    const safeData = {...data}

    // Fremde Sub-Tree-Bindung, File-Link-Referenzen des Exporteurs und
    // flüchtige Runtime-Felder nie mitnehmen.
    delete safeData.embeddedTreeId
    delete safeData.fileLinkId
    delete safeData.assetRef
    delete safeData.detailSelected
    delete safeData.selected

    nodes.push({
      id: newId,
      type,
      position: {
        x: Number(node.position?.x) || 0,
        y: Number(node.position?.y) || 0
      },
      data: {
        // Defaults je Node-Typ: Text-/Inhalts-/Header-Knoten dürfen keine
        // Skill-Felder (Rarity, Mastery, State) bekommen.
        ...importedNodeDefaults(type),
        ...(type === 'skill' ? createDefaultSkillProgress() : {}),
        ...safeData,
        // Mitgelieferte Notizen stammen vom Ersteller, nicht vom Importeur.
        personalNoteOrigin: safeData.personalNote ? 'imported' : undefined,
        id: newId
      },
      ...(node.style && typeof node.style === 'object'
        ? {style: {...node.style}}
        : {})
    })
  }

  const missingSubtreeIds = new Set([
    ...[...importedSubtreeRefs.values()]
      .filter(ref => !allSkillTrees.value[ref.treeId])
      .map(ref => ref.treeId),
    ...(Array.isArray(payload.subtrees) ? payload.subtrees : [])
      .filter(ref =>
        typeof ref?.treeId === 'string' &&
        ref.treeId &&
        !allSkillTrees.value[ref.treeId]
      )
      .map(ref => ref.treeId)
  ])

  const resolveEdgeEndpoint = raw => {
    const value = String(raw ?? '')

    // Szenen-Kanten hängen direkt an den virtuellen Karten-/Frame-IDs.
    if (value.startsWith('subtree-card-') || value.startsWith('subtree-frame-')) {
      const treeId = value.replace(/^subtree-(card|frame)-/, '')

      // Fehlt der Tree, wird er als Karte gerendert – Frame-ID umbiegen.
      if (missingSubtreeIds.has(treeId)) {
        return `subtree-card-${treeId}`
      }

      return value
    }

    return idMap.get(value)
  }

  const edges = (Array.isArray(payload.edges) ? payload.edges : [])
    .map((edge, index) => {
      const source = resolveEdgeEndpoint(edge?.source)
      const target = resolveEdgeEndpoint(edge?.target)

      if (!source || !target) {
        return null
      }

      return {
        ...edge,
        id: `${id}-edge-${index + 1}`,
        type: edge?.type ?? 'skill',
        source,
        target,
        data: {...(edge?.data ?? {})}
      }
    })
    .filter(Boolean)

  const masteryMax = Number(payload.masteryMax) > 0
    ? normalizeMasteryMax(payload.masteryMax)
    : undefined
  const xpMax = Number(payload.xpMax) >= 100
    ? normalizeXpMax(payload.xpMax)
    : undefined

  skillTreeSettingsStore.customSkillTrees = {
    ...customSkillTrees.value,
    [id]: {
      id,
      title,
      // Muss zur gespeicherten Version passen: saveSkillTree() stempelt
      // später mit dieser Metadaten-Version.
      version: Number(payload.version) || 1,
      ...(masteryMax ? {masteryMax} : {}),
      ...(payload.category === 'class' ? {category: 'class'} : {}),
      skills: [],
      connections: []
    }
  }

  // Quellen-Blöcke aus der Datei über ihre URL auflösen. Fremde `sourceId`s
  // existieren hier nicht und werden ersetzt; die neuen IDs bekommen ihren
  // eigenen Skill-Tag.
  for (const node of nodes) {
    if (!Array.isArray(node.data?.content) || node.data.content.length === 0) {
      continue
    }

    node.data = {
      ...node.data,
      content: adoptImportedSkillSources({
        skillId: node.id,
        content: node.data.content
      })
    }
  }

  // Titel-Varianten aus Importen bereinigen (leer/Limit; Duplikate bleiben).
  for (const node of nodes) {
    if (node?.data) {
      node.data = normalizeNodeTitleData(node.data)
    }
  }

  // Einklapp-Zustand (View-State) mitsamt remappten IDs übernehmen.
  const remapIds = list => [...new Set(
    (Array.isArray(list) ? list : [])
      .map(id => idMap.get(String(id)))
      .filter(Boolean)
  )]
  const importedCollapsed = remapIds(payload.collapsedNodes)
  const importedSelfCollapsed = remapIds(payload.selfCollapsedNodes)
  const importedSnapshots = {}

  for (const [nodeId, list] of Object.entries(
    payload.collapsedSnapshots ?? {}
  )) {
    const mappedId = idMap.get(String(nodeId))

    if (mappedId) {
      importedSnapshots[mappedId] = remapIds(list)
    }
  }

  const remapLayoutSnapshot = snapshot => {
    if (!snapshot || typeof snapshot !== 'object') {
      return null
    }

    const nodes = {}

    for (const [nodeId, position] of Object.entries(snapshot.nodes ?? {})) {
      const mappedId = idMap.get(String(nodeId))

      if (mappedId && position) {
        nodes[mappedId] = {
          x: Number(position.x) || 0,
          y: Number(position.y) || 0
        }
      }
    }

    return {
      nodes,
      subtrees: snapshot.subtrees && typeof snapshot.subtrees === 'object'
        ? {...snapshot.subtrees}
        : {}
    }
  }

  const importedLayoutLayers = payload.layoutLayers && typeof payload.layoutLayers === 'object'
    ? {
      active: String(payload.layoutLayers.active || LAYOUT_LAYER_DEFAULT),
      [LAYOUT_LAYER_DEFAULT]: remapLayoutSnapshot(payload.layoutLayers.default),
      [LAYOUT_LAYER_MANUAL]: remapLayoutSnapshot(payload.layoutLayers.manual),
      custom: (Array.isArray(payload.layoutLayers.custom)
        ? payload.layoutLayers.custom
        : [])
        .map(layer => ({
          id: String(layer?.id || ''),
          label: String(layer?.label || 'Layout'),
          snapshot: remapLayoutSnapshot(layer?.snapshot)
        }))
        .filter(layer => layer.id && layer.snapshot)
    }
    : undefined

  skillTreeStore.saveSkillTree(
    id,
    nodes,
    edges,
    Number(payload.version) || 1,
    {},
    importedCollapsed,
    importedSnapshots,
    importedSelfCollapsed,
    masteryMax,
    xpMax,
    importedLayoutLayers
  )

  // Composition übernehmen: neue Exporte tragen `subtrees`; Altdateien
  // liefern sie aus den Karten-/Frame-Nodes.
  const subtreeRefs = []

  if (Array.isArray(payload.subtrees)) {
    payload.subtrees.forEach((ref, index) => {
      const treeId = String(ref?.treeId ?? '').trim()

      if (!treeId) {
        return
      }

      subtreeRefs.push({
        treeId,
        title: String(ref?.title ?? allSkillTrees.value[treeId]?.title ?? treeId).trim(),
        mode: ref?.mode === 'embedded' && allSkillTrees.value[treeId]
          ? 'embedded'
          : 'reference',
        order: Number.isFinite(Number(ref?.order)) ? Number(ref.order) : index,
        frameOrigin: {
          x: Number(ref?.frameOrigin?.x) || 0,
          y: Number(ref?.frameOrigin?.y) || 0
        }
      })
    })
  }

  for (const ref of importedSubtreeRefs.values()) {
    if (!subtreeRefs.some(item => item.treeId === ref.treeId)) {
      subtreeRefs.push(ref)
    }
  }

  if (subtreeRefs.length > 0) {
    skillTreeStore.setImportedComposition(id, subtreeRefs)
  }

  // Per-Tree-Aussehen aus der Datei übernehmen (Override → sonst global).
  if (payload.appearance && typeof payload.appearance === 'object') {    const design = payload.appearance.design
    const colorDesign = payload.appearance.colorDesign
    const glowSystem = payload.appearance.glowSystem
    const safeDesign = design === 'default' ||
      Object.keys(skillTreeDesigns).includes(design)
      ? design
      : 'default'
    const safeColor = colorDesign === 'default' ||
      colorDesignOptions.some(option => option.value === colorDesign)
      ? colorDesign
      : 'default'
    const safeGlow = glowSystem === 'default' ||
      ['rarity', 'little-light', 'heaven-hell'].includes(glowSystem)
      ? glowSystem
      : 'default'
    const safeShape = payload.appearance.nodeShape === 'round'
      ? 'round'
      : 'default'
    const safeTreeMode = ['compass', 'universe'].includes(payload.appearance.treeMode)
      ? payload.appearance.treeMode
      : 'default'
    const safeUniverseBackground = [
      'transparent',
      'blur-2',
      'blur-4',
      'blur-10'
    ].includes(payload.appearance.universeNodeBackground)
      ? payload.appearance.universeNodeBackground
      : 'blur-4'
    const safeOtherNodes = otherNodeDesignOptions.some(
      option => option.value === payload.appearance.otherNodeDesign
    )
      ? payload.appearance.otherNodeDesign
      : 'default'
    const safeOtherColor = payload.appearance.otherNodeColor === 'primary'
      ? 'primary'
      : payload.appearance.otherNodeColor === 'grey'
        ? 'grey'
        : 'default'

    if (
      safeDesign !== 'default' ||
      safeColor !== 'default' ||
      safeGlow !== 'default' ||
      safeShape !== 'default' ||
      safeTreeMode !== 'default' ||
      safeUniverseBackground !== 'blur-4' ||
      safeOtherNodes !== 'default' ||
      safeOtherColor !== 'default'
    ) {
      skillTreeSettingsStore.treeAppearance = {
        ...(skillTreeSettingsStore.treeAppearance ?? {}),
        [id]: {
          design: safeDesign,
          colorDesign: safeColor,
          glowSystem: safeGlow,
          nodeShape: safeShape,
          treeMode: safeTreeMode,
          universeNodeBackground: safeUniverseBackground,
          otherNodeDesign: safeOtherNodes,
          otherNodeColor: safeOtherColor
        }
      }
    }
  }

  // Charakterwert des Trees aus der Datei (optional, additiv).
  if (payload.pointStat !== undefined) {
    const next = {...(skillTreeSettingsStore.skillTreePointStats ?? {})}
    const value = payload.pointStat

    if (
      value === CHARACTER_POINT_NONE ||
      CHARACTER_POINT_STAT_IDS.includes(value)
    ) {
      next[id] = value
    } else {
      delete next[id]
    }

    skillTreeSettingsStore.skillTreePointStats = next
  }

  showTreeMenu.value = false

  switchSkillTree(id)

  Notify.create({
    type: 'positive',
    message: `„${title}“ importiert (${nodes.length} Knoten, ${
      subtreeRefs.length
    } Sub-Tree-Referenzen${
      missingSubtrees > 0
        ? `, davon ${missingSubtrees} ohne lokalen Tree`
        : ''
    }).`
  })
}

/**
 * Lädt einen Tree direkt aus der Verwaltungsliste.
 * Ausgeblendete Trees sind im Select nicht wählbar und werden dabei
 * wieder eingeblendet.
 */
function loadSkillTreeFromMenu(id) {
  if (!allSkillTrees.value[id]) {
    return
  }

  if (isSkillTreeHidden(id)) {
    skillTreeSettingsStore.hiddenSkillTrees = hiddenSkillTreeIds.value.filter(
      item => item !== id
    )
  }

  switchSkillTree(id)
  showTreeMenu.value = false
}

/**
 * Öffnet die Fokus-Ansicht als eigene Full-Page-Route. Die drei Slots
 * werden dort aus `focusViewTreeIds` geladen und sind unabhängig vom
 * aktiven Tree der normalen Ansicht.
 */
function openFocusView() {
  showTreeMenu.value = false
  router.push('/skill-tree/focus')
}

function requestDeleteActiveSkillTree() {
  const id = activeSkillTreeId.value
  const usage = skillTreeStore.getTreeUsage(id)
  const treeNodes = id === activeSkillTreeId.value
    ? nodes.value
    : (skillTreeStore.getSkillTree(id)?.nodes ?? [])

  treeToDelete.value = {
    id,
    title: allSkillTrees.value[id]?.title ?? id,
    isCustom: isCustomSkillTree(id),
    parents: usage.parents,
    subtreeCount: usage.subtreeCount,
    sourcesToDelete: countTreeSourceDeletions(treeNodes)
  }

  showTreeMenu.value = false
  showDeleteTreeConfirm.value = true
}

function confirmDeleteSkillTree() {
  const target = treeToDelete.value

  showDeleteTreeConfirm.value = false

  if (!target) {
    return
  }

  const visibleCount = Object.keys(visibleSkillTrees.value).length
  const targetIsHidden = hiddenSkillTreeIds.value.includes(target.id)

  // Der letzte sichtbare Tree bleibt geschützt, sonst wäre die Auswahl leer.
  if (!targetIsHidden && visibleCount <= 1) {
    Notify.create({
      type: 'warning',
      message:
        'Der letzte sichtbare Skilltree kann nicht gelöscht werden. ' +
        'Lege zuerst einen weiteren an.'
    })

    treeToDelete.value = null

    return
  }

  // Referenzen aus Main-Trees lösen. Die Sub-Trees selbst bleiben dabei
  // unangetastet – hier wird nur der zu löschende Tree entfernt.
  for (const parentId of target.parents ?? []) {
    skillTreeStore.removeSubtree(parentId, target.id)
  }

  // Falls der aktive Tree betroffen ist: auch die In-Memory-Kanten säubern,
  // sonst schreibt der nächste Save die verwaisten Verknüpfungen zurück.
  if ((target.parents ?? []).includes(activeSkillTreeId.value)) {
    const removedNodeIds = new Set([
      `subtree-card-${target.id}`,
      `subtree-frame-${target.id}`
    ])

    edges.value = edges.value.filter(edge =>
      !removedNodeIds.has(edge.source) && !removedNodeIds.has(edge.target)
    )
  }

  // Quellen-Verlinkungen der Skills dieses Trees lösen. Dabei gilt die
  // normale Regel: nur Quellen, die ausschließlich hier hängen, verschwinden.
  const deletedTreeNodes = target.id === activeSkillTreeId.value
    ? nodes.value
    : (skillTreeStore.getSkillTree(target.id)?.nodes ?? [])

  for (const node of deletedTreeNodes) {
    releaseSkillSources({
      skillId: node.id,
      content: node.data?.content
    })
  }

  // Gespeicherten Stand in beiden Fällen entfernen.
  skillTreeStore.resetSkillTree(target.id)
  // Einen gesetzten Anzeigenamen ebenfalls verwerfen, damit ein neu
  // eingeblendeter Seed wieder seinen Originaltitel bekommt.
  const nextTitles = {...(skillTreeSettingsStore.skillTreeTitles ?? {})}

  if (nextTitles[target.id]) {
    delete nextTitles[target.id]
    skillTreeSettingsStore.skillTreeTitles = nextTitles
  }

  const withoutTreeKey = map => {
    if (!map || typeof map !== 'object' || !Object.prototype.hasOwnProperty.call(map, target.id)) {
      return map
    }

    const next = {...map}
    delete next[target.id]
    return next
  }

  if (target.isCustom) {
    const nextCustom = {...customSkillTrees.value}
    delete nextCustom[target.id]

    skillTreeSettingsStore.customSkillTrees = nextCustom
  } else {
    // Seed-Trees liegen im Code: Löschen wird als Tombstone gespeichert,
    // damit der Seed nicht bei Reload/Sync wieder auftaucht.
    skillTreeSettingsStore.removedSeedTrees = [...new Set([
      ...(skillTreeSettingsStore.removedSeedTrees ?? []),
      target.id
    ])]
  }

  skillTreeSettingsStore.hiddenSkillTrees =
    hiddenSkillTreeIds.value.filter(item => item !== target.id)
  skillTreeSettingsStore.skillTreeOrder =
    (skillTreeSettingsStore.skillTreeOrder ?? []).filter(
      item => item !== target.id
    )

  // Per-Tree-Einstellungen des gelöschten Trees mit entfernen, damit eine
  // später neu angelegte ID nicht alte Werte erbt.
  skillTreeSettingsStore.treeAppearance = withoutTreeKey(
    skillTreeSettingsStore.treeAppearance
  )
  skillTreeSettingsStore.skillTreePointStats = withoutTreeKey(
    skillTreeSettingsStore.skillTreePointStats
  )
  skillTreeSettingsStore.skillTreeCategories = withoutTreeKey(
    skillTreeSettingsStore.skillTreeCategories
  )
  skillTreeSettingsStore.skillTreeLastUsed = withoutTreeKey(
    skillTreeSettingsStore.skillTreeLastUsed
  )
  skillTreeSettingsStore.skillTreePins =
    (skillTreeSettingsStore.skillTreePins ?? []).filter(
      item => item !== target.id
    )

  const focusIds = skillTreeSettingsStore.focusViewTreeIds ?? []
  const focusScopes = skillTreeSettingsStore.focusViewScopeRoots ?? []
  const keptFocusIds = []
  const keptFocusScopes = []

  focusIds.forEach((id, index) => {
    if (id === target.id) {
      return
    }

    keptFocusIds.push(id)
    keptFocusScopes.push(focusScopes[index] ?? null)
  })

  skillTreeSettingsStore.focusViewTreeIds = keptFocusIds
  skillTreeSettingsStore.focusViewScopeRoots = keptFocusScopes

  const viewState = skillTreeSettingsStore.subtreeViewState ?? {}
  const prefix = `${target.id}:`
  const nextViewState = {}

  for (const [key, value] of Object.entries(viewState)) {
    if (!key.startsWith(prefix)) {
      nextViewState[key] = value
    }
  }

  skillTreeSettingsStore.subtreeViewState = nextViewState

  // Visuelle Listen-Hierarchie: Kinder rücken eine Ebene hoch.
  skillTreeSettingsStore.skillTreeVisualParents = removeTreeFromVisualParents(
    skillTreeSettingsStore.skillTreeVisualParents,
    target.id
  )

  if (activeSkillTreeId.value === target.id) {
    const returnId = subtreeReturnTreeId.value
    const nextId =
      (returnId && returnId !== target.id && allSkillTrees.value[returnId]
        ? returnId
        : null) ??
      Object.keys(visibleSkillTrees.value)[0] ??
      Object.keys(allSkillTrees.value)[0]

    if (nextId) {
      switchSkillTree(nextId)
    }
  }

  treeToDelete.value = null
}

// endregion

// region SKILL ACTIONS

function toggleSkill(nodeId, options = {}) {
  if (selectedNodeIsEmbedded.value || String(nodeId).startsWith('subtree-node:')) {
    return false
  }

  const node = nodes.value.find(
    node => node.id === nodeId
  )

  if (!node) {
    return false
  }

  // AN/AUS: "mastered" zählt als AN. Ein gemeisterter Skill lässt sich
  // also deaktivieren und behält dabei über die Mastery seinen Gold-Look.
  const isOn = node.data.state === 'active' || node.data.state === 'mastered'
  const canActivate = !isOn && node.data.state === 'available'
  const canDeactivate = isOn && canDeactivateSkill(nodeId)
  let changed = false

  if (!options.skipHistory && (canActivate || canDeactivate)) {
    setCanvasHistoryLabel('Status ändern')
    canvasHistoryDirty = true
  }

  // AVAILABLE -> ACTIVE (bei voller Mastery macht updateSkillAvailability
  // daraus sofort wieder "mastered").
  if (canActivate) {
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

    updateSkillAvailability({animateUnlocks: true})
    refreshSelectedNode()
    changed = true
  }

  // ACTIVE/MASTERED -> AVAILABLE
  else if (canDeactivate) {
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
    changed = true
  }

  if (changed && !options.skipHistory) {
    canvasHistoryDirty = true
    commitCanvasHistory('Status ändern')
    historyTarget.value = 'canvas'
  }

  return changed
}
/**
 * Orb-Klick: Bei Mehrfachauswahl schalten alle ausgewählten Skills auf den
 * Zustand, den der geklickte Skill einnimmt (Basis = geklickter Skill).
 * Ausschalten läuft von unten nach oben, damit Parents nicht blockiert
 * werden, solange ihre Kinder noch aktiv sind.
 */
function toggleSkillOrb(nodeId) {
  const selectedIds = (getSelectedNodes.value ?? [])
    .map(node => node.id)
    .filter(id =>
      id !== nodeId &&
      !String(id).startsWith('subtree-node:')
    )

  if (selectedIds.length === 0) {
    toggleSkill(nodeId)
    return
  }

  const base = nodes.value.find(node => node.id === nodeId)

  if (!base) {
    return
  }

  const baseState = base.data?.state
  const baseIsOn = baseState === 'active' || baseState === 'mastered'
  const targetOn = !baseIsOn
  const ids = [nodeId, ...selectedIds]

  if (!targetOn) {
    // Tiefer liegende Skills zuerst abschalten (sonst blockt ein noch
    // aktiver Nachfahre den Parent und der Lauf müsste neu starten).
    ids.sort((a, b) => (
      collectNodeDescendantIds(a).size - collectNodeDescendantIds(b).size
    ))
  }

  setCanvasHistoryLabel('Status ändern')

  let changed = false

  for (const id of ids) {
    const current = nodes.value.find(node => node.id === id)
    const state = current?.data?.state

    if (!['available', 'active', 'mastered'].includes(state)) {
      continue
    }

    const isOn = state === 'active' || state === 'mastered'

    if (targetOn === isOn) {
      continue
    }

    if (!targetOn && !canDeactivateSkill(id)) {
      continue
    }

    changed = toggleSkill(id, {skipHistory: true}) || changed
  }

  if (changed) {
    canvasHistoryDirty = true
    commitCanvasHistory('Status ändern')
    historyTarget.value = 'canvas'
  }
}
/**
 * Mittelpunkt des aktuell sichtbaren Canvas-Bereichs in Flow-Koordinaten.
 *
 * Unsere Node-Position ist der Mittelpunkt des Nodes – der Wert kann daher
 * direkt als position übernommen werden. Berücksichtigt Pan und Zoom.
 */
function getViewportCenterPosition() {
  const container =
    vueFlow.value?.$el ??
    document.querySelector('.vue-flow')

  const bounds = container?.getBoundingClientRect?.()
  const viewport = getViewport()
  const zoom = viewport.zoom || 1

  if (!bounds) {
    return {x: 400, y: 200}
  }

  return {
    x: (bounds.width / 2 - viewport.x) / zoom,
    y: (bounds.height / 2 - viewport.y) / zoom
  }
}

function addHeaderNode() {
  if (!isEditMode.value) {
    return
  }

  const id = crypto.randomUUID()
  const headerNode = {
    id,
    type: 'header',
    position: getViewportCenterPosition(),
    data: {
      id,
      title: 'Neuer Header',
      description: '',
      state: 'available',
      multiline: false,
      scopeRoot: false,
      content: []
    }
  }

  setCanvasHistoryLabel('Header hinzufügen')

  nodes.value = [
    ...nodes.value,
    headerNode
  ]

  selectedNode.value = headerNode
  detailEditMode.value = true
  commitCanvasHistory('Header hinzufügen')
}

function addSkill() {
  // Defensive Absicherung: Strukturänderungen nur im Edit-Modus.
  if (!isEditMode.value) {
    return
  }

  const id = crypto.randomUUID()

  const newSkill = {
    id,
    title: 'Neuer Skill',
    icon: '✨',
    description: '',
    rarity: 'common',
    mastery: 0,
    ...createDefaultSkillProgress(),
    state: 'available',
    position: getViewportCenterPosition(),
    content: []
  }

  const newNode = {
    id: newSkill.id,
    type: 'skill',
    position: newSkill.position,
    data: newSkill
  }

  setCanvasHistoryLabel('Skill hinzufügen')

  nodes.value = [
    ...nodes.value,
    newNode
  ]

  selectedNode.value = newNode
  commitCanvasHistory('Skill hinzufügen')
}

/**
 * Öffnet den Bestätigungsdialog für einen Node (aus dem Node-Menü oder
 * dem Detail-Panel).
 */
function addTextNode() {
  if (!isEditMode.value) {
    return
  }

  const id = crypto.randomUUID()

  const textNode = {
    id,
    type: 'text',
    position: getViewportCenterPosition(),
    data: {
      id,
      title: 'Neuer Text',
      description: '',
      size: {
        width: 300,
        height: 160
      }
    }
  }

  setCanvasHistoryLabel('Text hinzufügen')

  nodes.value = [
    ...nodes.value,
    textNode
  ]

  selectedNode.value = textNode
  commitCanvasHistory('Text hinzufügen')
}

function addClassNode() {
  if (!isEditMode.value) {
    return
  }

  const id = crypto.randomUUID()

  const classNode = {
    id,
    type: 'class',
    position: getViewportCenterPosition(),
    data: {
      id,
      title: 'Neue Klasse',
      icon: '🛡️',
      image: '',
      content: []
    }
  }

  setCanvasHistoryLabel('Klasse hinzufügen')

  nodes.value = [
    ...nodes.value,
    classNode
  ]

  // Kein Skill-Detail-Panel für Klassen-Nodes.
  selectedNode.value = null
  commitCanvasHistory('Klasse hinzufügen')
}

// ── TELEPORT ──────────────────────────────────────────────────────────────
const showTeleportDialog = ref(false)
const teleportTreeId = ref('')
const teleportNodeId = ref('')

const teleportTreeOptions = computed(() =>
  Object.entries(allSkillTrees.value).map(([id, tree]) => ({
    label: tree.title || id,
    value: id
  }))
)

const teleportSkillOptions = computed(() => {
  const tree = allSkillTrees.value[teleportTreeId.value]

  if (!tree) {
    return []
  }

  return getTreeSkillData(teleportTreeId.value, tree)
    .filter(skill => skill.id)
    .map(skill => ({
      label: String(skill.title || 'Skill'),
      value: String(skill.id)
    }))
})

watch(teleportTreeId, () => {
  teleportNodeId.value = teleportSkillOptions.value[0]?.value ?? ''
})

function openTeleportDialog() {
  if (!isEditMode.value) {
    return
  }

  teleportTreeId.value = activeSkillTreeId.value
  const selectedSkillId = selectedNode.value?.type === 'skill'
    ? String(selectedNode.value.data.id)
    : ''
  const options = teleportSkillOptions.value

  teleportNodeId.value = options.some(option => option.value === selectedSkillId)
    ? selectedSkillId
    : (options[0]?.value ?? '')
  showTeleportDialog.value = true
}

function addTeleportNode() {
  if (!isEditMode.value) {
    return
  }

  const treeId = teleportTreeId.value
  const tree = allSkillTrees.value[treeId]
  const skill = tree
    ? getTreeSkillData(treeId, tree).find(
      item => String(item.id) === String(teleportNodeId.value)
    )
    : null

  if (!skill) {
    Notify.create({
      type: 'warning',
      message: 'Bitte einen Tree und Skill auswählen.'
    })

    return
  }

  const id = crypto.randomUUID()

  const node = {
    id,
    type: 'teleport',
    position: getViewportCenterPosition(),
    data: {
      id,
      treeId,
      nodeId: String(skill.id),
      title: String(skill.title || 'Skill'),
      icon: skill.icon || '✨',
      rarity: skill.rarity || 'common',
      state: skill.state || 'available',
      mastery: Number(skill.mastery) || 0,
      masteryMax: skillTreeStore.getMasteryMax(treeId),
      sourceTitle: tree.title || treeId
    }
  }

  setCanvasHistoryLabel('Teleport hinzufügen')
  nodes.value = [...nodes.value, node]
  showTeleportDialog.value = false
  selectedNode.value = null
  commitCanvasHistory('Teleport hinzufügen')

  Notify.create({
    type: 'positive',
    message: 'Teleport angelegt.'
  })
}

/**
 * Aktualisiert Daten eines Text-/Inhalts-Nodes. `size` wird mitgespeichert
 * und beim nächsten Layout als gemessene Node-Größe verwendet.
 */
function updateTextNode(nodeId, patch) {
  const targetNode = nodes.value.find(node => node.id === nodeId)

  if (!canvasHistoryRestoring && !nodeHistoryRestoring) {
    let label = 'Inhalt bearbeiten'

    if (patch && Object.prototype.hasOwnProperty.call(patch, 'size')) {
      label = 'Node-Größe ändern'
    } else if (patch && Object.prototype.hasOwnProperty.call(patch, 'title')) {
      label = 'Text bearbeiten'
    } else if (patch && Object.prototype.hasOwnProperty.call(patch, 'description')) {
      label = 'Text bearbeiten'
    } else if (patch && Object.prototype.hasOwnProperty.call(patch, 'contentType')) {
      label = 'Inhaltstyp ändern'
    }

    markCanvasHistoryDirty(label)
  }

  nodes.value = nodes.value.map(node => {
    if (node.id !== nodeId) {
      return node
    }

    return {
      ...node,
      data: {
        ...node.data,
        ...patch
      }
    }
  })

  if (patch && Object.prototype.hasOwnProperty.call(patch, 'title')) {
    resetTitleCycle(nodeId)
  }

  if (selectedNode.value?.id === nodeId) {
    selectedNode.value = nodes.value.find(node => node.id === nodeId)
  }

  if (targetNode) {
    syncNodeHistoryBaselineToSelection()
  }
}

function updateNodeSize(nodeId, size) {
  updateTextNode(nodeId, {size})
  commitCanvasHistory('Node-Größe ändern')
}

function nodeResizeHandler(nodeId, embedded) {
  return size => {
    if (!embedded) {
      updateNodeSize(nodeId, size)
    }
  }
}

function addContentNode() {
  if (!isEditMode.value) {
    return
  }

  const id = crypto.randomUUID()

  const contentNode = {
    id,
    type: 'content',
    position: getViewportCenterPosition(),
    data: {
      id,
      contentType: 'image',
      contentSwitchable: true,
      fileLinkId: null,
      assetRef: null,
      imageUrl: '',
      musicTrackId: '',
      videoSource: 'youtube',
      videoUrl: '',
      videoId: '',
      linkUrl: '',
      linkTitle: '',
      size: {
        width: 300,
        height: 200
      }
    }
  }

  setCanvasHistoryLabel('Inhalt hinzufügen')

  nodes.value = [
    ...nodes.value,
    contentNode
  ]

  selectedNode.value = contentNode
  commitCanvasHistory('Inhalt hinzufügen')
}

function openContentNodeDialog(nodeId) {
  const node = nodes.value.find(item => item.id === nodeId)

  if (!node || !isEditMode.value) {
    return
  }

  contentNodeId.value = nodeId
  contentNodeData.value = {...node.data}
  showContentNodeDialog.value = true
}

async function createContentNodeFileLink(nodeId) {
  const node = nodes.value.find(item => item.id === nodeId)
  let ref = contentDataAssetRef(node?.data)

  if (!node || !ref) {
    Notify.create({
      type: 'info',
      message: 'Für diesen Inhalt gibt es noch kein verknüpfbares Asset.',
      timeout: 1800
    })

    return null
  }

  const resolved = resolveAssetRef(ref)

  if (
    ['video', 'audio', 'source'].includes(ref.store) &&
    !resolved.available
  ) {
    Notify.create({
      type: 'warning',
      message: 'Das Asset ist nicht in der Bibliothek und kann nicht verknüpft werden.',
      timeout: 2200
    })

    return null
  }

  if (resolved.available && resolved.asset) {
    ref = {
      ...ref,
      id: resolved.asset.id,
      assetKey: resolved.asset.assetKey,
      title: resolved.title,
      fingerprint: resolved.asset.fingerprint
    }
  }

  const existing = fileLinksStore.linksForAsset(ref.store, ref.id, ref.assetKey)
  const link = existing[0] ?? await fileLinksStore.createLink({
    title: node.data?.title || node.data?.linkTitle || 'File Link',
    assets: [{
      ...ref,
      title: node.data?.title || node.data?.linkTitle || '',
      fingerprint: node.data?.fingerprint ?? null
    }]
  })

  updateTextNode(nodeId, {
    fileLinkId: link.id,
    assetRef: ref
  })

  if (contentNodeId.value === nodeId) {
    contentNodeData.value = {
      ...(nodes.value.find(item => item.id === nodeId)?.data ?? {})
    }
  }

  Notify.create({
    type: 'positive',
    message: `File Link „${link.title || 'File Link'}“ verknüpft.`,
    timeout: 1800
  })

  return link
}

function selectContentNodeFileLinkAsset(nodeId, resolvedAsset) {
  const node = nodes.value.find(item => item.id === nodeId)

  if (!node || !resolvedAsset?.ref) {
    return
  }

  const patched = applyAssetRefToContentData(node.data, resolvedAsset)

  updateTextNode(nodeId, {
    ...patched,
    fileLinkId: node.data?.fileLinkId || '',
    assetRef: resolvedAsset.ref
  })

  if (contentNodeId.value === nodeId) {
    contentNodeData.value = {
      ...(nodes.value.find(item => item.id === nodeId)?.data ?? {})
    }
  }
}

function saveContentNode(payload) {
  if (contentNodeId.value) {
    updateTextNode(contentNodeId.value, payload)
    commitCanvasHistory('Inhalt bearbeiten')
  }

  showContentNodeDialog.value = false
  contentNodeId.value = ''
  contentNodeData.value = null
}

function openContentVideo(video) {
  if (!video) {
    return
  }

  contentVideo.value = video
  showContentVideo.value = true
}

function requestDeleteSkill(nodeId) {
  const node = nodes.value.find(item => item.id === nodeId)

  if (!node || !isEditMode.value) {
    return
  }

  nodeToDelete.value = node
  showDeleteSkillConfirm.value = true
}

/**
 * Entfernt den Node samt seiner Verbindungen.
 * Nur im Edit-Modus, Auslöser ist der Bestätigungsdialog.
 */
function confirmDeleteSkill() {
  const node = nodeToDelete.value

  showDeleteSkillConfirm.value = false
  nodeToDelete.value = null

  if (!node || !isEditMode.value) {
    return
  }

  // Quellen, die nur über diesen Skill hängen, mit aufräumen.
  releaseSkillSources({
    skillId: node.id,
    content: node.data?.content
  })

  setCanvasHistoryLabel('Node löschen')
  nodes.value = nodes.value.filter(item => item.id !== node.id)

  if (imageEditNodeId.value === node.id) {
    imageEditNodeId.value = null
  }

  edges.value = edges.value.filter(
    edge => edge.source !== node.id && edge.target !== node.id
  )

  if (selectedNode.value?.id === node.id) {
    selectedNode.value = null
    detailEditMode.value = false
    showContentSettings.value = false
    activeSkillVideoId.value = null
  }

  resetTitleCycle(node.id)

  // Ein gelöschter Skill kann einen Header-Branch unvollständig machen
  // (Gold muss ggf. wieder verschwinden).
  updateSkillAvailability()
  commitCanvasHistory('Node löschen')
}

/**
 * Dupliziert einen Node inklusive Inhalt, Mastery und State.
 * Die Kopie bekommt eine neue ID und wird leicht versetzt platziert;
 * Verbindungen werden bewusst nicht mitkopiert.
 */
function duplicateSkill(nodeId) {
  if (!isEditMode.value) {
    return
  }

  const source = nodes.value.find(item => item.id === nodeId)

  if (!source) {
    return
  }

  const newId = crypto.randomUUID()
  const clone = JSON.parse(JSON.stringify(source))

  clone.id = newId
  clone.data = {
    ...clone.data,
    id: newId
  }

  if (
    !['header', 'externalLink', 'text', 'content', 'class', 'teleport'].includes(
      clone.type
    )
  ) {
    clone.data = normalizeSkillProgressData(clone.data)
  }

  clone.position = {
    x: source.position.x + 40,
    y: source.position.y + 40
  }

  // Der Klon referenziert dieselben Quellen: eigener Skill-Tag muss dazu,
  // sonst fehlt die Referenz beim Aufräumen und in der Quellen-Seite.
  if (Array.isArray(clone.data?.content)) {
    syncSkillSources({
      skillId: newId,
      content: clone.data.content,
      previousContent: []
    })
  }

  setCanvasHistoryLabel('Node duplizieren')

  nodes.value = [
    ...nodes.value,
    clone
  ]

  selectedNode.value = clone
  commitCanvasHistory('Node duplizieren')
}

function firstVideoContentBlock(content) {
  return (Array.isArray(content) ? content : []).find(
    block => block?.type === 'youtube' || block?.type === 'video'
  ) || null
}

function contentVideoFields(data) {
  const block = firstVideoContentBlock(data?.content)

  if (block) {
    const isLocal = block.type === 'video'
    const id = block.videoId || block.youtubeId || ''

    return {
      videoSource: isLocal ? 'local' : 'youtube',
      videoId: id,
      videoUrl: isLocal
        ? (data?.videoUrl || '')
        : (id ? `https://www.youtube.com/watch?v=${id}` : '')
    }
  }

  return {
    videoSource: data?.videoSource === 'local' ? 'local' : 'youtube',
    videoId: data?.videoId || '',
    videoUrl: data?.videoUrl || ''
  }
}

function skillContentBlockFromContent(data) {
  if (!data?.videoUrl && !data?.videoId) {
    return null
  }

  if (data.videoSource === 'local' && data.videoId) {
    return {
      id: crypto.randomUUID(),
      type: 'video',
      videoId: data.videoId,
      category: data.category || null,
      trainingType: data.trainingType || 'follow'
    }
  }

  const youtubeId = extractYouTubeId(data.videoUrl || data.videoId)

  if (!youtubeId) {
    return null
  }

  return {
    id: crypto.randomUUID(),
    type: 'youtube',
    videoId: youtubeId,
    category: data.category || null,
    trainingType: data.trainingType || 'follow'
  }
}

/**
 * Wandelt einen Node an derselben Position in einen anderen Typ um.
 * ID, Titel und alle Verbindungen bleiben erhalten.
 *
 * Die vorhandenen Daten bleiben vollständig gespeichert — der neue Typ
 * blendet nur aus, was er nicht zeigt. Dadurch ist jede Umwandlung
 * verlustfrei umkehrbar (Bild bleibt Bild, Text bleibt Text, Header
 * behält seine Skill-Daten im Hintergrund).
 *
 * @param {{id: string, type: string, contentType?: string,
 *   contentSwitchable?: boolean}|string} payload Node-ID oder Ziel-Typ
 */
function replaceNodeType(payload) {
  if (!isEditMode.value) {
    return
  }

  const nodeId = typeof payload === 'string' ? payload : payload?.id
  const requestedType = typeof payload === 'object' ? payload?.type : null
  const requestedContentType = typeof payload === 'object' ? payload?.contentType : null
  const requestedSwitchable = typeof payload === 'object' ? payload?.contentSwitchable : null
  const source = nodes.value.find(item => item.id === nodeId)

  if (!source) {
    return
  }

  const nextType = requestedType || (source.type === 'header' ? 'skill' : 'header')
  const retargetContent = nextType === 'content' && source.type === 'content'

  if (
    !['skill', 'header', 'text', 'content'].includes(nextType) ||
    (nextType === source.type && !retargetContent)
  ) {
    return
  }

  const title = source.data?.title ?? ''
  const nextData = {
    ...source.data,
    id: source.id,
    title
  }

  if (nextType === 'skill') {
    // Aus Inhalt kommt das Cover-Bild, das erste Video wird zum ersten
    // Inhalts-Video; Titel/Beschreibung bleiben als Superset erhalten.
    if (source.type === 'content') {
      nextData.title = nextData.title || nextData.linkTitle || 'Skill'
      nextData.image = nextData.image || nextData.imageUrl || ''
      nextData.description = nextData.description ?? ''

      if (!Array.isArray(nextData.content) || nextData.content.length === 0) {
        const block = skillContentBlockFromContent(nextData)

        nextData.content = block ? [block] : []
      }
    }

    Object.assign(nextData, {
      description: nextData.description ?? '',
      icon: nextData.icon || '✨',
      image: nextData.image || nextData.imageUrl || '',
      rarity: nextData.rarity || 'common',
      state: nextData.state || 'available',
      content: Array.isArray(nextData.content) ? nextData.content : [],
      ...createDefaultSkillProgress(),
      xp: nextData.xp ?? 0,
      progressDisplay: nextData.progressDisplay ?? {
        mastery: null,
        xp: null
      }
    })
  }

  if (nextType === 'text') {
    nextData.description = nextData.description ?? ''
    nextData.size = nextData.size ?? {
      width: 300,
      height: 160
    }
  }

  if (nextType === 'content') {
    const video = contentVideoFields(nextData)
    const derivedType = nextData.image
      ? 'image'
      : (video.videoId ? 'video' : (nextData.linkUrl ? 'link' : 'image'))
    const contentType = requestedContentType || nextData.contentType || derivedType

    nextData.contentType = ['image', 'music', 'video', 'link'].includes(contentType)
      ? contentType
      : 'image'
    nextData.contentSwitchable = requestedSwitchable ?? nextData.contentSwitchable ?? true
    nextData.imageUrl = nextData.imageUrl || nextData.image || ''

    if (nextData.contentType === 'video') {
      Object.assign(nextData, video)
    }

    if (nextData.contentType === 'link' && !nextData.linkTitle) {
      nextData.linkTitle = nextData.title || ''
    }

    nextData.size = nextData.size ?? {
      width: 300,
      height: 200
    }
  }

  const replacement = {
    ...source,
    type: nextType,
    data: nextData
  }

  setCanvasHistoryLabel('Node umwandeln')

  nodes.value = nodes.value.map(node =>
    node.id === nodeId ? replacement : node
  )

  // Header-Status und Freischaltungen aus den (unveränderten) Kanten neu
  // berechnen. Kanten referenzieren nur die ID und bleiben dadurch gültig.
  updateSkillAvailability()
  resetTitleCycle(nodeId)
  refreshSelectedNode()
  commitCanvasHistory('Node umwandeln')

  // Andere Node-Komponente hat andere Handles → neu messen.
  nextTick(() => updateNodeInternals())

  const typeLabels = {
    skill: 'ein Skill',
    header: 'ein Header',
    text: 'ein Text',
    content: 'ein Inhalt'
  }

  Notify.create({
    type: 'positive',
    message: `„${title || 'Node'}“ ist jetzt ${typeLabels[nextType]}.`
  })
}

/**
 * Zwischenablage-Status einsammeln (überlebt Reloads und Tree-Wechsel).
 */
function refreshSkillClipboard() {
  const payload = skillClipboardService.read()
  const nodes = payload?.nodes ?? []
  const count = nodes.length
  const teleportCount = nodes.filter(
    node => node?.type === 'skill' && Boolean(node?.data)
  ).length

  skillClipboardCount.value = count
  skillClipboardTeleportCount.value = teleportCount
  hasSkillClipboard.value = count > 0
}

/**
 * Legt die übergebenen Nodes in der app-internen Zwischenablage ab (tiefe
 * Kopie inkl. Inhalt/Mastery/State). Kanten werden bewusst nicht mitkopiert.
 * Struktur-Nodes (Subtree-Rahmen/-Karte) und Nodes aus eingebetteten Trees
 * bleiben außen vor.
 *
 * @param {object[]} list
 * @returns {boolean} true, wenn etwas kopiert wurde.
 */
function copyNodesToClipboard(list) {
  const source = (Array.isArray(list) ? list : [list]).filter(node =>
    Boolean(node?.id) &&
    !node.data?.embeddedTreeId &&
    !NON_COPYABLE_NODE_TYPES.has(node.type)
  )

  if (!source.length) {
    return false
  }

  if (!skillClipboardService.write(source, {
    sourceTreeId: loadedTreeId.value
  })) {
    Notify.create({
      type: 'negative',
      message: 'Node konnte nicht kopiert werden (Speicher voll?).'
    })

    return false
  }

  refreshSkillClipboard()

  Notify.create({
    type: 'positive',
    message: source.length === 1
      ? `„${source[0]?.data?.title || 'Node'}“ kopiert.`
      : `${source.length} Nodes kopiert.`
  })

  return true
}

/**
 * Menü „Kopieren“: genau diesen Node in die Zwischenablage legen.
 */
function copySkill(nodeId) {
  const node = nodes.value.find(item => item.id === nodeId)

  if (node) {
    copyNodesToClipboard([node])
  }
}

/**
 * Strg/Cmd+C: die aktuelle Auswahl kopieren. Mehrfachauswahl (`getSelectedNodes`
 * aus Strg-Klick oder Auswahlbox) hat Vorrang, sonst der im Detail geöffnete
 * Node. Ohne Auswahl wird nichts kopiert.
 *
 * @returns {boolean} true, wenn etwas kopiert wurde.
 */
function copySelectedNodes() {
  const multiSelected = (getSelectedNodes.value ?? [])
    .map(selected => nodes.value.find(node => node.id === selected.id))
    .filter(Boolean)

  if (multiSelected.length) {
    return copyNodesToClipboard(multiSelected)
  }

  const focused = selectedNode.value
    ? nodes.value.find(node => node.id === selectedNode.value.id)
    : null

  return focused ? copyNodesToClipboard([focused]) : false
}

/**
 * Fügt die Zwischenablage ein – alle kopierten Nodes. Die Gruppe behält ihre
 * relative Anordnung und wird um den Viewport-Mittelpunkt platziert. Der
 * Storage-Key ist global, deshalb funktioniert das auch nach einem Tree-Wechsel.
 */
function pasteSkill() {
  if (!isEditMode.value) {
    return
  }

  const payload = skillClipboardService.read()

  if (!payload?.nodes.length) {
    refreshSkillClipboard()

    Notify.create({
      type: 'warning',
      message: 'Kein kopierter Inhalt vorhanden.'
    })

    return
  }

  const sources = payload.nodes.filter(node => Boolean(node?.id))

  if (!sources.length) {
    refreshSkillClipboard()
    return
  }

  // Gruppe zentriert einsetzen: Versatz vom Mittelpunkt der Kopie zum
  // sichtbaren Canvas-Mittelpunkt.
  const target = getViewportCenterPosition()
  const xs = sources.map(node => Number(node.position?.x) || 0)
  const ys = sources.map(node => Number(node.position?.y) || 0)
  const offset = {
    x: target.x - (Math.min(...xs) + Math.max(...xs)) / 2,
    y: target.y - (Math.min(...ys) + Math.max(...ys)) / 2
  }

  const clones = sources.map(source => {
    const newId = crypto.randomUUID()
    const clone = JSON.parse(JSON.stringify(source))

    clone.id = newId
    clone.type = normalizeNodeType(clone.type)
    clone.data = {
      ...clone.data,
      id: newId
    }

    // Eingebettete Herkunft nicht übernehmen: die Kopie gehört diesem Tree.
    delete clone.data.embeddedTreeId

    if (
      !['header', 'externalLink', 'text', 'content', 'class', 'teleport'].includes(
        clone.type
      )
    ) {
      clone.data = normalizeSkillProgressData(clone.data)
    }

    clone.position = {
      x: (Number(source.position?.x) || 0) + offset.x,
      y: (Number(source.position?.y) || 0) + offset.y
    }

    // Der Klon referenziert dieselben Quellen: eigener Skill-Tag muss dazu
    // (wie beim Duplizieren), sonst fehlt die Referenz beim Aufräumen.
    if (Array.isArray(clone.data?.content)) {
      syncSkillSources({
        skillId: newId,
        content: clone.data.content,
        previousContent: []
      })
    }

    return clone
  })

  setCanvasHistoryLabel('Nodes einfügen')

  nodes.value = [
    ...nodes.value,
    ...clones
  ]

  // Alte Auswahl lösen: der eingefügte Node ist der neue Fokus – sonst
  // würde das nächste Strg+C wieder die alte Auswahl kopieren.
  removeSelectedNodes([...(getSelectedNodes.value ?? [])])

  selectedNode.value = clones[0]
  commitCanvasHistory('Nodes einfügen')

  Notify.create({
    type: 'positive',
    message: clones.length === 1
      ? `„${clones[0]?.data?.title || 'Node'}“ eingefügt.`
      : `${clones.length} Nodes eingefügt.`
  })
}

/**
 * Fügt die kopierten Skill-Nodes als Teleport-Referenzen ein (gleicher
 * Copy-State, keine Kopie der Skill-Daten). Die Referenz zeigt auf den
 * Quell-Tree aus der Zwischenablage und funktioniert deshalb auch nach
 * Tree-Wechsel/Reload; mehrere Skills behalten ihre relative Anordnung.
 */
function pasteTeleportSkills() {
  if (!isEditMode.value) {
    return
  }

  const payload = skillClipboardService.read()

  if (!payload?.nodes.length) {
    refreshSkillClipboard()

    Notify.create({
      type: 'warning',
      message: 'Kein kopierter Inhalt vorhanden.'
    })

    return
  }

  const sourceTreeId = payload.sourceTreeId || loadedTreeId.value
  const sourceTree = sourceTreeId
    ? allSkillTrees.value[sourceTreeId]
    : null

  if (!sourceTreeId || !sourceTree) {
    Notify.create({
      type: 'warning',
      message: 'Quell-Tree der kopierten Skills ist nicht verfügbar.'
    })

    return
  }

  const sources = payload.nodes.filter(
    node => node?.type === 'skill' && Boolean(node?.data)
  )

  if (!sources.length) {
    Notify.create({
      type: 'warning',
      message: 'Keine kopierten Skills für Teleport vorhanden.'
    })

    return
  }

  const target = getViewportCenterPosition()
  const xs = sources.map(node => Number(node.position?.x) || 0)
  const ys = sources.map(node => Number(node.position?.y) || 0)
  const offset = {
    x: target.x - (Math.min(...xs) + Math.max(...xs)) / 2,
    y: target.y - (Math.min(...ys) + Math.max(...ys)) / 2
  }
  const sourceTitle = sourceTree.title || sourceTreeId
  const masteryMax = skillTreeStore.getMasteryMax(sourceTreeId)

  const teleports = sources.map(source => {
    const id = crypto.randomUUID()
    const sourceData = source.data ?? {}

    return {
      id,
      type: 'teleport',
      position: {
        x: (Number(source.position?.x) || 0) + offset.x,
        y: (Number(source.position?.y) || 0) + offset.y
      },
      data: {
        id,
        treeId: sourceTreeId,
        nodeId: String(sourceData.id ?? source.id),
        title: String(sourceData.title || 'Skill'),
        icon: sourceData.icon || '?',
        rarity: sourceData.rarity || 'common',
        state: sourceData.state || 'available',
        mastery: Number(sourceData.mastery) || 0,
        masteryMax,
        sourceTitle
      }
    }
  })

  setCanvasHistoryLabel('Teleports einfügen')
  nodes.value = [...nodes.value, ...teleports]

  // Alte Auswahl lösen; Teleport-Nodes haben kein Detail-Panel.
  removeSelectedNodes([...(getSelectedNodes.value ?? [])])
  selectedNode.value = null
  commitCanvasHistory('Teleports einfügen')

  Notify.create({
    type: 'positive',
    message: teleports.length === 1
      ? `Teleport für „${sources[0]?.data?.title || 'Skill'}“ eingefügt.`
      : `${teleports.length} Teleports eingefügt.`
  })
}

function resetTitleCycle(nodeId = null) {
  if (!nodeId) {
    if (Object.keys(titleDisplayIndex.value).length > 0) {
      titleDisplayIndex.value = {}
    }

    return
  }

  if (!Object.prototype.hasOwnProperty.call(titleDisplayIndex.value, nodeId)) {
    return
  }

  const next = {...titleDisplayIndex.value}
  delete next[nodeId]
  titleDisplayIndex.value = next
}

/** Klick auf ein Titel-Overlay: nächsten Titel der Session-Liste zeigen. */
function cycleNodeTitle(nodeId) {
  if (!nodeId) {
    return
  }

  const node = nodes.value.find(item => item.id === nodeId)
  const titles = titleListOf(node?.data)

  if (titles.length <= 1) {
    return
  }

  const current = Number(titleDisplayIndex.value[nodeId]) || 0
  const next = ((current % titles.length) + 1) % titles.length

  titleDisplayIndex.value = {
    ...titleDisplayIndex.value,
    [nodeId]: next
  }
}

/**
 * Schreibt die geordnete Titel-Liste atomar in den Node:
 * Top-Item wird `data.title`, der Rest `data.titleVariants`.
 */
function updateNodeTitles(nodeId, titles) {
  if (!nodeId) {
    return
  }

  if (selectedNode.value?.id === nodeId) {
    prepareNodeHistoryMutation('titleVariants', 'Titelvarianten bearbeiten')
  }

  let changed = false

  nodes.value = nodes.value.map(node => {
    if (node.id !== nodeId || !node.data) {
      return node
    }

    const nextData = applyTitleList(node.data, titles)
    const sameTitle = nextData.title === node.data.title
    const sameVariants = JSON.stringify(nextData.titleVariants ?? []) ===
      JSON.stringify(node.data.titleVariants ?? [])

    if (sameTitle && sameVariants) {
      return node
    }

    changed = true
    return {...node, data: nextData}
  })

  if (!changed) {
    return
  }

  resetTitleCycle(nodeId)
  refreshSelectedNode()
}

function updateSkill(property, value) {
  if (!selectedNode.value || selectedNodeIsEmbedded.value) {
    return
  }

  const selectedId = selectedNode.value.id
  const historyMeta = nodeHistoryMetaForProperty(property)

  prepareNodeHistoryMutation(historyMeta.key, historyMeta.label)

  if (property === 'title') {
    resetTitleCycle(selectedId)
  }

  nodes.value = nodes.value.map(node => {
    if (node.id !== selectedId) {
      return node
    }

    const nextData = {
      ...node.data,
      [property]: value
    }

    // Eine bearbeitete importierte Notiz wird zur eigenen Notiz.
    if (property === 'personalNote' && value) {
      nextData.personalNoteOrigin = 'own'
    }

    return {
      ...node,
      data: nextData
    }
  })

  // Mastery/State können die Verfügbarkeit bzw. die Meisterung verändern
  // (z. B. aktiver Skill erreicht 100% Mastery → gemeistert).
  if (['mastery', 'state'].includes(property)) {
    updateSkillAvailability({
      animateUnlocks: property === 'state' && value === 'active'
    })
  }

  selectedNode.value = nodes.value.find(
    node => node.id === selectedId
  )
  // Header-Größe hängt am Titel (ein-/mehrzeilig): Handles und Kanten
  // nach dem nächsten Render neu messen.
  if (
    selectedNode.value?.type === 'header' &&
    ['title', 'multiline'].includes(property)
  ) {
    nextTick(() => updateNodeInternals())
  }
}

/**
 * Speichert die Inhalte eines Skills und gleicht die Quellen-Blöcke mit dem
 * Quellen-Store ab (neue anlegen, entfernte Verknüpfungen lösen).
 * Läuft bewusst vor dem eigentlichen Speichern, damit die Blöcke ihre
 * `sourceId` schon tragen.
 */
function applySkillContent(blocks) {
  const node = selectedNode.value

  if (!node || selectedNodeIsEmbedded.value) {
    return
  }

  const previousContent = Array.isArray(node.data?.content)
    ? node.data.content
    : []
  const nextContent = (Array.isArray(blocks) ? blocks : [])
    .map(block => ({...block}))

  syncSkillSources({
    skillId: node.id,
    content: nextContent,
    previousContent
  })

  updateSkill('content', nextContent)

  showContentSettings.value = false
}

function resolveSkillSource(block) {
  return block?.sourceId ? sourcesStore.getSource(block.sourceId) : null
}

function markSkillSourceUsed(block) {
  const source = resolveSkillSource(block)

  if (source) {
    sourcesStore.markSourceUsed(source.id)
  }
}

/**
 * Speichert die Bildposition (Pan/Zoom) eines Nodes im Node-Datensatz.
 * `imageFit = {x, y, scale}` (Prozent/Scale) – dadurch reproduzierbar.
 */
function setNodeImageFit(nodeId, fit) {
  if (!canvasHistoryRestoring && !nodeHistoryRestoring) {
    markCanvasHistoryDirty('Bildausschnitt ändern')
  }

  nodes.value = nodes.value.map(node => {
    if (node.id !== nodeId) {
      return node
    }

    return {
      ...node,
      data: {
        ...node.data,
        imageFit: fit ? {...fit} : null
      }
    }
  })

  refreshSelectedNode()
}

function finishNodeImageEdit(nodeId, fit) {
  setNodeImageFit(nodeId, fit)
  commitCanvasHistory('Bildausschnitt ändern')

  if (imageEditNodeId.value === nodeId) {
    imageEditNodeId.value = null
  }
}

function resetNodeImageFit(nodeId) {
  setNodeImageFit(nodeId, null)
  commitCanvasHistory('Bildausschnitt zurücksetzen')

  if (imageEditNodeId.value === nodeId) {
    imageEditNodeId.value = null
  }
}

function removeSkillImage() {
  updateSkill('image', '')
  detailImageError.value = false
}

async function uploadSkillImageFile(file) {
  if (!file) {
    return
  }

  const targetNodeId = selectedNode.value?.id

  isUploadingSkillImage.value = true

  try {
    const dataUrl = await readImageFileAsDataUrl(file, {
      maxDimension: imageUploadSize.value,
      quality: 0.9
    })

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
  }
}

// endregion

// region CLASS NODE IMAGE

const showClassImageDeleteConfirm = ref(false)
const showManualLayoutResetConfirm = ref(false)
const showLayoutRenameDialog = ref(false)
const layoutRenameId = ref('')
const layoutRenameValue = ref('')
const showLayoutDeleteConfirm = ref(false)
const layoutDeleteId = ref('')
const classImageTrashHint = ref(false)
const classImageFileInput = ref(null)
let classImageTrashTimer = null

// URL-Feld getrennt vom eingebetteten Data-URL-Upload halten.
const classImageUrl = computed(() => {
  const image = String(selectedNode.value?.data?.image ?? '')

  return image.startsWith('data:') ? '' : image
})

const classImageLocalPath = computed(() => {
  const data = selectedNode.value?.data

  if (!data?.image) {
    return ''
  }

  const name = String(data.imageName ?? '').trim()

  if (name) {
    return name
  }

  return isUploadedSkillImage.value ? 'Lokales Bild (eingebettet)' : ''
})

function flashClassImageTrashHint() {
  classImageTrashHint.value = true

  clearTimeout(classImageTrashTimer)
  classImageTrashTimer = setTimeout(() => {
    classImageTrashHint.value = false
  }, 1100)
}

function triggerClassImagePicker() {
  classImageFileInput.value?.pickFiles()
}

function setClassImageUrl(value) {
  const next = String(value ?? '').trim()

  // Lokales Bild nicht durch ein leeres URL-Feld löschen.
  if (!next && isUploadedSkillImage.value) {
    return
  }

  updateSkill('image', next)
  updateSkill('imageName', '')
  detailImageError.value = false
}

async function handleClassImageFile(file) {
  if (!file) {
    return
  }

  const targetNodeId = selectedNode.value?.id

  try {
    const dataUrl = await readImageFileAsDataUrl(file, {
      maxDimension: imageUploadSize.value,
      quality: 0.9
    })

    if (selectedNode.value?.id !== targetNodeId) {
      return
    }

    updateSkill('image', dataUrl)
    updateSkill('imageName', file.name || '')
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
    // QFile-Modell leeren, damit dieselbe Datei erneut gewählt werden kann.
    classImageFileInput.value?.removeAtIndex?.(0)
  }
}

function confirmClassImageDelete() {
  updateSkill('image', '')
  updateSkill('imageName', '')
  detailImageError.value = false
  showClassImageDeleteConfirm.value = false
}

// endregion

// region NODE / EDGE ACTIONS

function handleNodesChange(changes) {
  changes.forEach(change => {
    if (change.type === 'position' && change.position) {
      setCanvasHistoryLabel('Node verschieben')
    } else if (change.type === 'remove') {
      setCanvasHistoryLabel(
        edges.value.some(edge => edge.id === change.id)
          ? 'Verbindung löschen'
          : 'Node löschen'
      )
    } else if (change.type === 'add') {
      setCanvasHistoryLabel('Node hinzufügen')
    }

    // Manuelles Ziehen in Default übernimmt die Manuell-Ebene; Layout- und
    // Snapshot-Anwendungen sind ausgenommen.
    if (
      change.type === 'position' &&
      change.position &&
      isEditMode.value &&
      !layoutRenderLock.value &&
      performance.now() >= layoutLayerApplyUntil
    ) {
      adoptManualLayoutLayer()

      if (layoutActiveLayer.value !== LAYOUT_LAYER_DEFAULT) {
        layoutLayerDirty.value = true
        scheduleLayoutLayerCommit()
      }
    }

    // Karten/Frames sind keine Skill-Nodes: Position/Größe werden separat
    // gepflegt. Beim (Multi-)Drag aktualisieren wir nur den lokalen
    // Override; in den Store schreibt erst der Drag-Stop.
    // Eingebettete Sub-Tree-Nodes dürfen ihre Größe melden, aber keine
    // Position ändern (read-only).
    if (
      change.id?.startsWith('subtree-card-') ||
      change.id?.startsWith('subtree-frame-')
    ) {
      if (change.type === 'position' && change.position) {
        const treeId = change.id.replace(/^subtree-(?:card|frame)-/, '')

        if (treeId) {
          layoutSubtreeOrigins.value = {
            ...layoutSubtreeOrigins.value,
            [treeId]: {
              x: change.position.x,
              y: change.position.y
            }
          }
        }
      }

      return
    }

    if (
      change.id?.startsWith('subtree-node:') &&
      change.type !== 'dimensions'
    ) {
      return
    }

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
    // In-place mutieren (Array-Identität bleibt), damit flowEdges nicht bei
    // jedem Drag-Frame alle Kanten neu aufbaut.
    const size = nodeDimensions.value[change.id] || DEFAULT_NODE_SIZE
    const targetNode = nodes.value.find(node => node.id === change.id)

    if (!targetNode) {
      return
    }

    const nextPosition = {
      x: change.position.x + size.width / 2,
      y: change.position.y + size.height / 2
    }

    if (targetNode.position) {
      targetNode.position.x = nextPosition.x
      targetNode.position.y = nextPosition.y
    } else {
      targetNode.position = nextPosition
    }
  })
}

function isSubtreeEndpoint(nodeId) {
  return typeof nodeId === 'string' &&
    (nodeId.startsWith('subtree-card-') || nodeId.startsWith('subtree-frame-'))
}

function isExternalLinkEndpoint(nodeId) {
  return nodes.value.some(
    node => node.id === nodeId && node.type === 'externalLink'
  )
}

// Diese Endpunkte sind reine Info-/Verknüpfungs-Nodes: keine
// Prerequisite-Kanten, kein State-Pass-Through.
function isTeleportEndpoint(nodeId) {
  return nodes.value.some(node => node.id === nodeId && node.type === 'teleport')
}

function isVisualOnlyEndpoint(nodeId) {
  return isSubtreeEndpoint(nodeId) ||
    isExternalLinkEndpoint(nodeId) ||
    isTeleportEndpoint(nodeId)
}

function normalizeSubtreeEdgeTypes(list) {
  let changed = false

  const next = (Array.isArray(list) ? list : []).map(edge => {
    const touchesScene =
      String(edge?.source ?? '').startsWith('subtree-card-') ||
      String(edge?.source ?? '').startsWith('subtree-frame-') ||
      String(edge?.target ?? '').startsWith('subtree-card-') ||
      String(edge?.target ?? '').startsWith('subtree-frame-')

    if (
      touchesScene &&
      edge?.data?.type === 'prerequisite'
    ) {
      changed = true

      return {
        ...edge,
        data: {
          ...(edge.data ?? {}),
          type: 'related'
        }
      }
    }

    return edge
  })

  return changed ? next : list
}

function edgeSideFromHandle(handleId) {
  const match = /^(?:grab|anchor|target)-(.+)$/.exec(String(handleId ?? ''))
  const side = match?.[1]

  return ['top', 'bottom', 'left', 'right', 'center'].includes(side)
    ? side
    : null
}

function handleConnect(connection) {
  if (connection.source === connection.target) {
    return
  }

  const source = connection.source
  const target = connection.target
  const sourceSide = edgeSideFromHandle(connection.sourceHandle)
  const targetSide = edgeSideFromHandle(connection.targetHandle)
  const crossMode = treeMode.value === 'universe' ||
    ['left', 'right', 'center'].includes(sourceSide) ||
    ['left', 'right', 'center'].includes(targetSide)

  // Zwischen zwei Nodes darf nur EINE Verbindung existieren – egal in
  // welche Richtung. Ein zweiter Versuch auf dasselbe Paar wird
  // abgelehnt, statt eine doppelte Kante anzulegen.
  const alreadyConnected = edges.value.some(edge =>
    (edge.source === source && edge.target === target) ||
    (edge.source === target && edge.target === source)
  )

  if (alreadyConnected) {
    Notify.create({
      message: 'Nicht möglich: Zwischen diesen beiden Nodes existiert bereits eine Verbindung.',
      color: 'negative'
    })

    return
  }

  const defaultType = ['prerequisite', 'recommended', 'possibility', 'related'].includes(
    skillTreeSettingsStore.defaultEdgeType
  )
    ? skillTreeSettingsStore.defaultEdgeType
    : 'related'

  // Referenzkarten, Sub-Trees und External-Link-Nodes sind nur visuell
  // verknüpft. Prerequisite würde den State-Fluss beeinflussen und wird
  // deshalb zu „Verwandt“.
  const blocksPrerequisite =
    isVisualOnlyEndpoint(source) || isVisualOnlyEndpoint(target)

  const resolvedType = crossMode
    ? 'related'
    : (blocksPrerequisite && defaultType === 'prerequisite'
      ? 'related'
      : defaultType)

  const newEdge = {
    id: `edge-${source}-${target}-${Date.now()}`,
    type: 'skill',
    source,
    target,
    data: {
      type: resolvedType,
      ...(sourceSide ? {sourceSide} : {}),
      ...(targetSide ? {targetSide} : {})
    }
  }

  if (
    resolvedType === 'prerequisite' &&
    wouldCreatePrerequisiteCycle(newEdge.id, newEdge)
  ) {
    Notify.create({
      message: 'Nicht möglich: Diese Verbindung würde einen Zyklus erzeugen.',
      color: 'negative'
    })

    return
  }

  setCanvasHistoryLabel('Verbindung hinzufügen')
  edges.value = normalizeEdges([
    ...edges.value,
    newEdge
  ])

  if (resolvedType === 'prerequisite') {
    updateSkillAvailability()
  }

  commitCanvasHistory('Verbindung hinzufügen')

  // Auto-Layout (Setting 'auto'): neue Verbindung einordnen.
  scheduleAutoLayout()
}

// Mastery im View-Modus um feste Beträge ändern (±1/±5/±10/±50).
function changeMastery(amount) {
  if (!selectedNode.value || !canEditMastery.value) {
    return
  }

  const current = Number(selectedNode.value.data.mastery) || 0

  const next = Math.max(
    0,
    Math.min(activeMasteryMax.value, current + amount)
  )

  updateSkill('mastery', next)
}

/**
 * Fortschritt innerhalb der aktuellen Stufe (0–100).
 * Am oberen Rand einer Stufe bewusst 100 %, damit der Slider beim
 * Herunterziehen wieder auf der vorherigen Stufe oben landet.
 */
function levelProgressPercent(value, level, minValue, maxValue) {
  const start = minValue(level)
  const next = level >= 5 ? maxValue : minValue(level + 1)

  if (next <= start) {
    return 100
  }

  const numeric = Math.max(start, Math.min(next, Number(value) || 0))

  return Math.ceil(((numeric - start) / (next - start)) * 100)
}

/**
 * Ziehen auf dem Mastery-Balken (Edit): Prozent-Modus und Wert-Modus
 * landen im selben Setter; im Stufen-Modus bleibt der Wert innerhalb der
 * aktuellen Stufe (Stufenwechsel über die Stufen-Buttons).
 */
function onMasteryBarPercent(percent) {
  if (!canEditMastery.value) {
    return
  }

  const numeric = Math.max(0, Math.min(100, Math.round(Number(percent) || 0)))

  if (selectedMasteryDisplay.value === 'levels') {
    const level = selectedMasteryLevel.value
    const start = masteryLevelMinValue(level, activeMasteryThresholds.value)
    const next = level >= 5
      ? activeMasteryMax.value
      : masteryLevelMinValue(level + 1, activeMasteryThresholds.value)

    if (next <= start) {
      return
    }

    const value = start + Math.round(((next - start) * numeric) / 100)

    updateSkill('mastery', Math.min(next - 1, Math.max(start, value)))
    return
  }

  setMasterySlider(
    isPercentMastery.value
      ? numeric
      : masteryFromPercent(numeric, activeMasteryMax.value)
  )
}

/**
 * Ziehen auf dem XP-Balken (Edit): gleiche Logik wie Mastery, aber im
 * Stufen-Modus innerhalb der aktuellen XP-Stufe.
 */
function onXpBarPercent(percent) {
  if (!canEditXp.value) {
    return
  }

  const numeric = Math.max(0, Math.min(100, Math.round(Number(percent) || 0)))

  if (selectedXpDisplay.value === 'levels') {
    const level = selectedXpLevel.value
    const start = xpLevelMinValue(level, activeXpThresholds.value)
    const next = level >= 5
      ? activeXpMax.value
      : xpLevelMinValue(level + 1, activeXpThresholds.value)

    if (next <= start) {
      return
    }

    const value = start + Math.round(((next - start) * numeric) / 100)

    updateSkill('xp', Math.min(next - 1, Math.max(start, value)))
    return
  }

  setXpSlider(
    isPercentXp.value
      ? numeric
      : xpFromPercent(numeric, activeXpMax.value)
  )
}

/**
 * Mastery im Edit-Modus setzen: Prozent- und Wert-Modus teilen sich
 * denselben Setter; der Balken liefert je nach Modus 0–100 oder 0–max.
 */
function setMasterySlider(value) {
  if (!canEditMastery.value) {
    return
  }

  updateSkill(
    'mastery',
    isPercentMastery.value
      ? masteryFromPercent(Number(value), activeMasteryMax.value)
      : snapMasteryToStep(Number(value))
  )
}

/**
 * Klick auf ein Stufen-Segment: setzt Mastery exakt auf die Zielstufe.
 * Stufe 5 bedeutet Maximalwert (gemeistert).
 */
function setMasteryToLevel(level) {
  if (!selectedNode.value || !canEditMastery.value) {
    return
  }

  const targetLevel = Math.max(1, Math.min(5, Math.round(Number(level) || 0)))

  updateSkill(
    'mastery',
    targetLevel >= 5
      ? activeMasteryMax.value
      : masteryLevelMinValue(targetLevel, activeMasteryThresholds.value)
  )
}

/**
 * Binär-Anzeige der Mastery: an = ein High-Wert (Standard 8), aus = 0.
 * Der Toggle ersetzt im Binär-Modus den Balken und schreibt – wie die
 * Stufen-Buttons – direkt den Achsenwert (nur Edit über canEditMastery).
 */
const selectedMasteryBinaryOn = computed(
  () => (Number(selectedNode.value?.data?.mastery) || 0) > 0
)

function setMasteryBinary(on) {
  if (!canEditMastery.value) {
    return
  }

  updateSkill(
    'mastery',
    on ? getTrackingRates().masteryPerMinuteHigh : 0
  )
}

/**
 * Rundet einen Slider-Wert auf den nächsten 5er-Schritt und klemmt ihn
 * in den gültigen Bereich. Der Slider selbst hat `step=5`; das Runden
 * hier ist die Absicherung für programmatische/ältere Werte.
 */
function snapMasteryToStep(value) {
  const rounded =
    Math.round(value / masterySliderStep.value) * masterySliderStep.value

  return Math.max(0, Math.min(activeMasteryMax.value, rounded))
}

// XP im View-Modus um feste Beträge ändern (Wissen, 0–XP-Cap).
function changeXp(amount) {
  if (!selectedNode.value || !canEditXp.value) {
    return
  }

  const current = Number(selectedNode.value.data.xp) || 0

  updateSkill(
    'xp',
    Math.max(0, Math.min(activeXpMax.value, current + amount))
  )
}

/**
 * XP im Edit-Modus setzen: Prozent- und Wert-Modus teilen sich denselben
 * Setter; der Balken liefert je nach Modus 0–100 oder 0–Cap.
 */
function setXpSlider(value) {
  if (!canEditXp.value) {
    return
  }

  updateSkill(
    'xp',
    isPercentXp.value
      ? xpFromPercent(Number(value), activeXpMax.value)
      : snapXpToStep(Number(value))
  )
}

/** Klick auf ein XP-Stufen-Segment; Stufe 5 = XP-Cap. */
function setXpToLevel(level) {
  if (!selectedNode.value || !canEditXp.value) {
    return
  }

  const targetLevel = Math.max(1, Math.min(5, Math.round(Number(level) || 0)))

  updateSkill(
    'xp',
    targetLevel >= 5
      ? activeXpMax.value
      : xpLevelMinValue(targetLevel, activeXpThresholds.value)
  )
}

/**
 * Binär-Anzeige der XP: an = ein High-Wert (Standard 8), aus = 0.
 * Gleiche Regel wie bei der Mastery; nur im Edit-Modus bedienbar.
 */
const selectedXpBinaryOn = computed(() => selectedXpValue.value > 0)

function setXpBinary(on) {
  if (!canEditXp.value) {
    return
  }

  updateSkill('xp', on ? getTrackingRates().pointsPerMinuteHigh : 0)
}

function snapXpToStep(value) {
  const rounded = Math.round(value / XP_SLIDER_STEP) * XP_SLIDER_STEP

  return Math.max(0, Math.min(activeXpMax.value, rounded))
}

// endregion

// region LAYOUT

let autoLayoutTimer = null

/**
 * Auto-Layout (Setting `layoutAuto` = 'auto'): ordnet nach dem Ausklappen
 * eines Zweigs oder einer neuen Verbindung den sichtbaren Tree neu an.
 * Bewusst nur im Edit-Modus und nie beim Einklappen – im View-Modus bleibt
 * die Karte beim Lesen stehen. Kurz entprellt, damit mehrere Aktionen
 * (Ausklappen + Verbinden) nur ein Layout auslösen.
 */
function scheduleAutoLayout() {
  if (
    skillTreeSettingsStore.layoutAuto !== 'auto' ||
    !isEditMode.value ||
    layoutActiveLayer.value !== LAYOUT_LAYER_DEFAULT
  ) {
    return
  }

  if (autoLayoutTimer) {
    clearTimeout(autoLayoutTimer)
  }

  autoLayoutTimer = setTimeout(() => {
    autoLayoutTimer = null

    if (
      skillTreeSettingsStore.layoutAuto !== 'auto' ||
      !isEditMode.value ||
      layoutActiveLayer.value !== LAYOUT_LAYER_DEFAULT
    ) {
      return
    }

    layoutNodes()
  }, 400)
}

function snapshotLayoutPositions() {
  const positions = {}
  const subtrees = {}

  for (const node of nodes.value) {
    positions[node.id] = {
      x: node.position.x,
      y: node.position.y
    }
  }

  for (const entry of activeSubtreeEntries.value) {
    if (entry.frameOrigin) {
      subtrees[entry.id] = {
        x: entry.frameOrigin.x,
        y: entry.frameOrigin.y
      }
    }
  }

  return {nodes: positions, subtrees}
}

/** Verwaiste Node-IDs (gelöschte Nodes) aus den Snapshots entfernen. */
function pruneLayoutSnapshot(snapshot, knownIds) {
  if (!snapshot?.nodes) {
    return snapshot
  }

  const nodes = {}

  for (const [nodeId, position] of Object.entries(snapshot.nodes)) {
    if (knownIds.has(nodeId)) {
      nodes[nodeId] = position
    }
  }

  return {nodes, subtrees: snapshot.subtrees ?? {}}
}

function pruneLayoutLayerSnapshots() {
  const knownIds = new Set(nodes.value.map(node => node.id))

  layoutLayerSnapshots.value = {
    [LAYOUT_LAYER_DEFAULT]: pruneLayoutSnapshot(
      layoutLayerSnapshots.value[LAYOUT_LAYER_DEFAULT],
      knownIds
    ),
    [LAYOUT_LAYER_MANUAL]: pruneLayoutSnapshot(
      layoutLayerSnapshots.value[LAYOUT_LAYER_MANUAL],
      knownIds
    )
  }

  layoutCustomLayers.value = layoutCustomLayers.value.map(layer => ({
    ...layer,
    snapshot: pruneLayoutSnapshot(layer.snapshot, knownIds)
  }))
}

function customLayoutLayer(layerId) {
  return layoutCustomLayers.value.find(layer => layer.id === layerId) ?? null
}

function layoutSnapshotOf(layerId) {
  return customLayoutLayer(layerId)?.snapshot ??
    layoutLayerSnapshots.value[layerId] ??
    null
}

function layoutLayerExists(layerId) {
  return layerId === LAYOUT_LAYER_DEFAULT ||
    layerId === LAYOUT_LAYER_MANUAL ||
    Boolean(customLayoutLayer(layerId))
}

function setLayoutSnapshot(layerId, snapshot) {
  const custom = customLayoutLayer(layerId)

  if (custom) {
    layoutCustomLayers.value = layoutCustomLayers.value.map(layer =>
      layer.id === layerId ? {...layer, snapshot} : layer
    )

    return
  }

  layoutLayerSnapshots.value = {
    ...layoutLayerSnapshots.value,
    [layerId]: snapshot
  }
}

function scheduleLayoutLayersSave() {
  if (layoutLayerSaveTimer) {
    clearTimeout(layoutLayerSaveTimer)
  }

  layoutLayerSaveTimer = setTimeout(() => {
    layoutLayerSaveTimer = null
    saveSkillTree()
  }, 250)
}

function scheduleLayoutLayerCommit() {
  if (layoutLayerCommitTimer) {
    clearTimeout(layoutLayerCommitTimer)
  }

  layoutLayerCommitTimer = setTimeout(() => {
    layoutLayerCommitTimer = null

    if (layoutActiveLayer.value !== LAYOUT_LAYER_DEFAULT) {
      commitLayoutLayer(layoutActiveLayer.value)
    }
  }, 200)
}

/** Aktuelle Positionen in die angegebene Ebene schreiben. */
function commitLayoutLayer(layer = layoutActiveLayer.value, markClean = false) {
  setLayoutSnapshot(layer, snapshotLayoutPositions())

  if (markClean && layoutActiveLayer.value === layer) {
    layoutLayerDirty.value = false
  }

  scheduleLayoutLayersSave()
}

function applyLayoutSnapshot(snapshot) {
  if (!snapshot?.nodes) {
    return
  }

  // Positions-Updates aus dem Snapshot sind kein manueller Drag.
  layoutLayerApplyUntil = performance.now() + 250

  nodes.value = nodes.value.map(node => {
    const target = snapshot.nodes[node.id]

    return target
      ? {...node, position: {x: target.x, y: target.y}}
      : node
  })

  const mainTreeId = activeSkillTreeId.value

  if (mainTreeId) {
    for (const [subTreeId, target] of Object.entries(snapshot.subtrees ?? {})) {
      skillTreeStore.moveSubtree(mainTreeId, subTreeId, {
        x: target.x,
        y: target.y
      })
    }
  }

  nextTick(updateNodeInternals)
}

/** Zwischen Default, Manuell und eigenen Layouts umschalten. */
function activateLayoutLayer(layer, options = {}) {
  const target = layoutLayerExists(layer) ? layer : LAYOUT_LAYER_DEFAULT

  if (target === layoutActiveLayer.value) {
    return
  }

  // Beim Verlassen einer bearbeitbaren Ebene den letzten Stand sichern.
  if (layoutActiveLayer.value !== LAYOUT_LAYER_DEFAULT) {
    if (layoutLayerCommitTimer) {
      clearTimeout(layoutLayerCommitTimer)
      layoutLayerCommitTimer = null
    }

    commitLayoutLayer(layoutActiveLayer.value, true)
  }

  // Erste Nutzung: aktuelle Positionen als Ausgangspunkt übernehmen.
  if (!layoutSnapshotOf(target)) {
    setLayoutSnapshot(target, snapshotLayoutPositions())
  }

  layoutActiveLayer.value = target
  layoutLayerDirty.value = false
  applyLayoutSnapshot(layoutSnapshotOf(target))
  scheduleLayoutLayersSave()
  saveSkillTree()

  if (!options.skipHistory) {
    commitCanvasHistory('Layout wechseln')
  }
}

/**
 * Erster manueller Positions-Drag in Default: Manuell-Ebene übernehmen,
 * Default bleibt unangetastet.
 */
function adoptManualLayoutLayer() {
  if (
    layoutActiveLayer.value !== LAYOUT_LAYER_DEFAULT ||
    performance.now() < layoutLayerApplyUntil
  ) {
    return
  }

  if (!layoutLayerSnapshots.value[LAYOUT_LAYER_MANUAL]) {
    layoutLayerSnapshots.value = {
      ...layoutLayerSnapshots.value,
      [LAYOUT_LAYER_MANUAL]: snapshotLayoutPositions()
    }
  }

  layoutActiveLayer.value = LAYOUT_LAYER_MANUAL
  layoutLayerDirty.value = true
  scheduleLayoutLayersSave()

  Notify.create({
    type: 'info',
    message: 'Manuelles Layout aktiv – Änderungen werden dort gespeichert.',
    timeout: 1600
  })
}

function handleLayoutNodeDragStop() {
  if (layoutActiveLayer.value !== LAYOUT_LAYER_DEFAULT) {
    commitLayoutLayer(layoutActiveLayer.value, true)
  }
}

/** Eigenes Layout hinzufügen (ab Layout 2, Default = 0, Manuell = 1). */
function addLayoutLayer() {
  const id = `layout-${Date.now().toString(36)}`
  const label = `Layout ${layoutCustomLayers.value.length + 2}`

  if (layoutActiveLayer.value !== LAYOUT_LAYER_DEFAULT) {
    commitLayoutLayer(layoutActiveLayer.value, true)
  }

  setCanvasHistoryLabel('Layout hinzufügen')
  layoutCustomLayers.value = [
    ...layoutCustomLayers.value,
    {id, label, snapshot: snapshotLayoutPositions()}
  ]
  layoutActiveLayer.value = id
  layoutLayerDirty.value = false
  scheduleLayoutLayersSave()
  saveSkillTree()
  commitCanvasHistory('Layout hinzufügen')
}

function startLayoutRename(layer) {
  layoutRenameId.value = layer.value
  layoutRenameValue.value = layer.label
  showLayoutRenameDialog.value = true
}

function confirmLayoutRename() {
  const label = layoutRenameValue.value.trim()

  if (label) {
    setCanvasHistoryLabel('Layout umbenennen')
    layoutCustomLayers.value = layoutCustomLayers.value.map(layer =>
      layer.id === layoutRenameId.value ? {...layer, label} : layer
    )
    scheduleLayoutLayersSave()
    saveSkillTree()
    commitCanvasHistory('Layout umbenennen')
  }

  showLayoutRenameDialog.value = false
  layoutRenameId.value = ''
  layoutRenameValue.value = ''
}

function requestLayoutDelete(layer) {
  layoutDeleteId.value = layer.value
  showLayoutDeleteConfirm.value = true
}

function confirmLayoutDelete() {
  const id = layoutDeleteId.value

  if (id && customLayoutLayer(id)) {
    setCanvasHistoryLabel('Layout löschen')
    if (layoutActiveLayer.value === id) {
      activateLayoutLayer(LAYOUT_LAYER_DEFAULT, {skipHistory: true})
    }

    layoutCustomLayers.value = layoutCustomLayers.value.filter(
      layer => layer.id !== id
    )

    scheduleLayoutLayersSave()
    saveSkillTree()
    commitCanvasHistory('Layout löschen')
  }

  showLayoutDeleteConfirm.value = false
  layoutDeleteId.value = ''
}

/** Manuell auf den Default-Stand zurücksetzen. */
function resetManualLayoutLayer() {
  const snapshot = layoutSnapshotOf(LAYOUT_LAYER_DEFAULT) ??
    snapshotLayoutPositions()

  setCanvasHistoryLabel('Manuell-Layout zurücksetzen')
  setLayoutSnapshot(LAYOUT_LAYER_MANUAL, snapshot)
  layoutActiveLayer.value = LAYOUT_LAYER_MANUAL
  layoutLayerDirty.value = false
  applyLayoutSnapshot(snapshot)
  scheduleLayoutLayersSave()
  saveSkillTree()
  commitCanvasHistory('Manuell-Layout zurücksetzen')
}

function confirmManualLayoutReset() {
  showManualLayoutResetConfirm.value = false
  resetManualLayoutLayer()
}

/** Default-Ebene mit dem aktuell gewählten Layout-Preset neu erzeugen. */
function resetDefaultLayoutLayer() {
  confirmLayout()
}

function handleLayoutLayerReorder() {
  setCanvasHistoryLabel('Layout-Reihenfolge ändern')
  scheduleLayoutLayersSave()
  saveSkillTree()
  commitCanvasHistory('Layout-Reihenfolge ändern')
}

function confirmLayout() {
  const strategy = normalizeLayoutStrategy(pendingLayoutStrategy.value)

  // Fokus braucht einen Anker; der Dialog bleibt dann offen.
  if (layoutStrategyNeedsFocus(strategy) && !layoutFocusTargetLabel.value) {
    Notify.create({
      type: 'warning',
      message: 'Für den Fokus-Layout zuerst einen Skill auswählen.',
      timeout: 2200
    })
    return
  }

  layoutMenu.value?.hide()
  skillTreeSettingsStore.skillLayoutPreset = strategy
  layoutNodes(strategy)

  // Button weich von Primary nach Secondary faden (Gradient läuft links→rechts).
  if (layoutButtonFadeTimer) {
    clearTimeout(layoutButtonFadeTimer)
  }

  layoutButtonApplying.value = false
  nextTick(() => {
    layoutButtonApplying.value = true
    layoutButtonFadeTimer = setTimeout(() => {
      layoutButtonFadeTimer = null
      layoutButtonApplying.value = false
    }, LAYOUT_BUTTON_FADE_MS)
  })
}

function prepareLayoutMenu() {
  layoutLayersExpanded.value = false
  layoutConnectionsExpanded.value = false

  const allowed = layoutStrategyOptions.value.map(option => option.value)
  const current = normalizeLayoutStrategy(
    skillTreeSettingsStore.skillLayoutPreset
  )
  const fallback = treeMode.value === 'universe' ? 'universe-focus' : 'tree'

  pendingLayoutStrategy.value = allowed.includes(current)
    ? current
    : normalizeLayoutStrategy(fallback)
}

/**
 * Adjazenz aller am Layout beteiligten Nodes (ungerichtet). Referenzkarten
 * und Sub-Tree-Header sind echte Teilnehmer, damit ihre Kante sie in der
 * normalen Reihenfolge hält (früher wurden sie nachträglich heuristicch
 * neben den Anker gelegt und sprangen bei Platzmangel weit weg).
 */
function buildLayoutAdjacency(layoutNodes = nodes.value) {
  const adjacency = new Map(layoutNodes.map(node => [node.id, []]))

  for (const edge of edges.value) {
    if (!adjacency.has(edge.source) || !adjacency.has(edge.target)) {
      continue
    }

    adjacency.get(edge.source).push(edge.target)
    adjacency.get(edge.target).push(edge.source)
  }

  return adjacency
}

/**
 * Fokus-Layout: der gewählte Skill bleibt an seiner Position, alle
 * anderen Nodes werden nach Graph-Abstand in geraden Reihen darunter
 * verteilt (Breite zentriert unter dem Fokus).
 */
function buildFocusTargets(focusId, spacing, layoutNodes = nodes.value) {
  const focusNode = layoutNodes.find(node => node.id === focusId)

  if (!focusNode) {
    return null
  }

  const tierMap = buildFocusTierMap()
  const mode = layoutHauptpfadMode(tierMap)
  const nodeById = new Map(layoutNodes.map(node => [node.id, node]))

  const adjacency = buildLayoutAdjacency(layoutNodes)
  const distance = new Map([[focusId, 0]])
  const queue = [focusId]

  while (queue.length > 0) {
    const id = queue.shift()

    for (const next of adjacency.get(id) ?? []) {
      if (distance.has(next)) {
        continue
      }

      distance.set(next, distance.get(id) + 1)
      queue.push(next)
    }
  }

  const groups = new Map()

  for (const node of layoutNodes) {
    const d = distance.has(node.id)
      ? distance.get(node.id)
      : Number.MAX_SAFE_INTEGER

    if (!groups.has(d)) {
      groups.set(d, [])
    }

    groups.get(d).push(node)
  }

  const anchor = focusNode.position ?? {x: 0, y: 0}
  const targets = new Map()
  const distances = [...groups.keys()].sort((a, b) => a - b)

  let y = anchor.y
  let previousHeight = 0

  distances.forEach((d, index) => {
    const row = orderIdsByFocusPriority(
      groups.get(d).map(node => node.id),
      tierMap,
      id => nodeById.get(id)?.position?.x ?? 0,
      mode
    ).map(id => nodeById.get(id))
    const sizes = row.map(node => nodeSizeOf(node.id))
    const rowHeight = Math.max(...sizes.map(size => size.height))
    const totalWidth = sizes.reduce((sum, size) => sum + size.width, 0) +
      spacing.nodesep * Math.max(0, row.length - 1)

    if (index > 0) {
      y += previousHeight / 2 + spacing.ranksep + rowHeight / 2
    }

    let x = anchor.x - totalWidth / 2

    row.forEach((node, i) => {
      const size = sizes[i]
      targets.set(node.id, {
        x: x + size.width / 2,
        y
      })
      x += size.width + spacing.nodesep
    })

    previousHeight = rowHeight
  })

  return targets
}

/**
 * Prerequisite-Mitte: behält das Dagre-Layout, verschiebt aber jede
 * Rang-Zeile so, dass der Knoten der längsten Prerequisite-Kette exakt
 * in der Mitte (x = 0) liegt. Zweige bleiben dadurch links/rechts.
 */
function centerSpineRows(targets, chain) {
  if (!Array.isArray(chain) || chain.length < 2) {
    return false
  }

  const chainSet = new Set(chain)
  const ranks = new Map()

  for (const [id, position] of targets) {
    const key = Math.round(position.y)

    if (!ranks.has(key)) {
      ranks.set(key, [])
    }

    ranks.get(key).push(id)
  }

  for (const idsAtRank of ranks.values()) {
    const spineId = idsAtRank.find(id => chainSet.has(id))

    if (!spineId) {
      continue
    }

    const offset = -targets.get(spineId).x

    for (const id of idsAtRank) {
      targets.get(id).x += offset
    }
  }

  return true
}

/**
 * Längste Kette in einem gerichteten Kantensatz (Topo-Sort + Longest-Path,
 * zyklensicher). Die Reihenfolge der Kanten entscheidet bei Gleichstand:
 * zuerst übergebene Kanten gewinnen.
 */
function findLongestChain(targets, chainEdges) {
  const ids = [...targets.keys()]
  const adjacency = new Map(ids.map(id => [id, []]))
  const indegree = new Map(ids.map(id => [id, 0]))

  for (const edge of chainEdges) {
    if (!adjacency.has(edge.source) || !adjacency.has(edge.target)) {
      continue
    }

    adjacency.get(edge.source).push(edge.target)
    indegree.set(edge.target, indegree.get(edge.target) + 1)
  }

  const queue = ids.filter(id => indegree.get(id) === 0)
  const order = []

  while (queue.length > 0) {
    const id = queue.shift()
    order.push(id)

    for (const next of adjacency.get(id)) {
      indegree.set(next, indegree.get(next) - 1)

      if (indegree.get(next) === 0) {
        queue.push(next)
      }
    }
  }

  if (order.length === 0) {
    return []
  }

  const distance = new Map(ids.map(id => [id, 0]))
  const previous = new Map()

  for (const id of order) {
    for (const next of adjacency.get(id)) {
      if (distance.get(id) + 1 > distance.get(next)) {
        distance.set(next, distance.get(id) + 1)
        previous.set(next, id)
      }
    }
  }

  let endId = order[0]

  for (const id of order) {
    if (distance.get(id) > distance.get(endId)) {
      endId = id
    }
  }

  const chain = []

  while (endId) {
    chain.unshift(endId)
    endId = previous.get(endId)
  }

  return chain
}

function findPrerequisiteChain(targets) {
  const chainEdges = edges.value
    .filter(edge =>
      edge.data?.type === 'prerequisite' &&
      targets.has(edge.source) &&
      targets.has(edge.target) &&
      !isSubtreeEndpoint(edge.source) &&
      !isSubtreeEndpoint(edge.target)
    )
    .map(edge => ({source: edge.source, target: edge.target}))

  return findLongestChain(targets, chainEdges)
}

/**
 * Hauptpfad-Kette: zusammenhängende Q-Nodes über gerichtete Kanten.
 * Prerequisite-Kanten werden zuerst eingereiht, damit der Hauptpfad
 * hierarchisch bleibt und nicht über eine "Verwandt"-Kante abbiegt.
 */
function findHauptpfadChain(targets) {
  const tierMap = buildFocusTierMap()
  const chainEdges = edges.value
    .filter(edge =>
      targets.has(edge.source) &&
      targets.has(edge.target) &&
      tierMap.get(edge.source) === 4 &&
      tierMap.get(edge.target) === 4 &&
      !isSubtreeEndpoint(edge.source) &&
      !isSubtreeEndpoint(edge.target)
    )
    .map(edge => ({
      source: edge.source,
      target: edge.target,
      priority: layoutEdgePriority(edge)
    }))
    .sort((a, b) => b.priority - a.priority)

  return findLongestChain(targets, chainEdges)
}

/**
 * Prerequisite-Mitte: bevorzugt die Hauptpfad-Kette (Q), sonst die längste
 * Prerequisite-Kette; die jeweilige Zeile wird mittig (x = 0) ausgerichtet.
 */
function centerPrerequisiteSpine(targets) {
  if (centerSpineRows(targets, findHauptpfadChain(targets))) {
    return true
  }

  return centerSpineRows(targets, findPrerequisiteChain(targets))
}

const LAYOUT_EDGE_PRIORITY = {
  prerequisite: 4,
  recommended: 3,
  possibility: 2,
  related: 1
}

function rawLayoutEdgePriority(edge) {
  return LAYOUT_EDGE_PRIORITY[edge.data?.type] ?? 0
}

/**
 * Layout-Priorität: Mit „Verbindungstyp priorisieren“ (Default an) zählt der
 * Kantentyp (Voraussetzung > Empfohlen > Möglichkeit > Verwandt); aus
 * („Verbindungstyp ignorieren“) = alle Verbindungen gleich stark.
 */
function layoutEdgePriority(edge) {
  const priority = rawLayoutEdgePriority(edge)

  if (!priority) {
    return 0
  }

  return skillTreeSettingsStore.layoutEdgeStrength === false ? 1 : priority
}

/**
 * Referenzkarten und Sub-Tree-Header hängen im Layout immer UNTER ihrem
 * Anker – unabhängig davon, in welche Richtung die Kante gezeichnet wurde.
 * Sonst würden sie als Wurzel über dem Baum landen.
 */
function orientLayoutEdge(edge) {
  if (
    isSubtreeEndpoint(edge.source) &&
    !isSubtreeEndpoint(edge.target)
  ) {
    return {
      source: edge.target,
      target: edge.source,
      data: edge.data
    }
  }

  return {
    source: edge.source,
    target: edge.target,
    data: edge.data
  }
}

// Zusatz-Nodes des Layouts (Referenzkarten + Sub-Tree-Header). Ihre
// gemessene Größe ist für eingebettete Frames (Territorium) unbrauchbar,
// deshalb setzt die Layout-Runde hier die echte Kasten-Größe.
const layoutExtraSizes = new Map()

// Gespeicherte Größen von Text-/Content-Nodes (`data.size`). Vor der ersten
// Messung ist das die einzige verlässliche Größe – sonst rechnet das Layout
// mit DEFAULT_NODE_SIZE und die Nodes überlappen.
const layoutStoredSizes = new Map()

function nodeSizeOf(nodeId) {
  return layoutExtraSizes.get(nodeId) ||
    nodeDimensions.value[nodeId] ||
    layoutStoredSizes.get(nodeId) ||
    DEFAULT_NODE_SIZE
}

function layoutSpacingSettings() {
  const presets = {
    max: {nodesep: 24, ranksep: 56},
    dense: {nodesep: 40, ranksep: 72},
    narrow: {nodesep: 60, ranksep: 100},
    wide: {nodesep: 140, ranksep: 180},
    xwide: {nodesep: 220, ranksep: 280}
  }

  return presets[skillTreeSettingsStore.layoutSpacing] ?? presets.narrow
}

/**
 * Fokus-Stufe je Node im Layout (4 = Hauptpfad). Wird einmal pro Layout-Lauf
 * gebaut, damit die Sortier-Helfer nicht pro Vergleich im Node-Array suchen.
 */
function buildFocusTierMap() {
  const map = new Map()

  for (const node of nodes.value) {
    map.set(node.id, normalizeFocusTier(node?.data?.focusTier))
  }

  return map
}

/**
 * 'off' = Layout unverändert · 'first' = Hauptpfad zuerst ·
 * 'center' = Hauptpfad in die Mitte, Rest drumherum.
 */
function layoutHauptpfadMode(tierMap) {
  for (const tier of tierMap.values()) {
    if (tier !== 4) {
      continue
    }

    const mode = skillTreeSettingsStore.hauptpfadLayout

    return mode === 'off'
      ? 'off'
      : (mode === 'first' ? 'first' : 'center')
  }

  return 'off'
}

/**
 * Sortiert eine Reihe nach Fokus-Priorität. `center` stellt die höchste
 * Stufe in die Mitte und verteilt den Rest links/rechts (X-Reihenfolge).
 */
function orderIdsByFocusPriority(ids, tierMap, xOf, mode) {
  const base = ids.slice().sort(
    (a, b) => xOf(a) - xOf(b) || a.localeCompare(b)
  )

  if (mode === 'off' || base.length < 2) {
    return base
  }

  const tierOf = id => tierMap.get(id) ?? 0

  // Nur Reihen mit Hauptpfad umsortieren – alles andere bleibt wie bisher.
  if (!base.some(id => tierOf(id) === 4)) {
    return base
  }

  const maxTier = Math.max(...base.map(tierOf))

  if (maxTier <= 0) {
    return base
  }

  if (mode === 'first') {
    return base.slice().sort(
      (a, b) => tierOf(b) - tierOf(a) || xOf(a) - xOf(b) || a.localeCompare(b)
    )
  }

  const head = base.filter(id => tierOf(id) === maxTier)
  const rest = base.filter(id => tierOf(id) !== maxTier)
  const leftCount = Math.floor(rest.length / 2)

  return [
    ...rest.slice(0, leftCount),
    ...head,
    ...rest.slice(leftCount)
  ]
}

/**
 * Dagre kennt keine Gewichte. Nach dem Lauf werden die Zeilen mit
 * Hauptpfad-Nodes neu geordnet und um ihre bisherige Mitte gepackt; alle
 * anderen Zeilen bleiben unangetastet.
 */
function orderRanksByFocusPriority(targets, spacing, tierMap, mode) {
  const ranks = new Map()

  for (const [id, position] of targets) {
    const key = Math.round(position.y)

    if (!ranks.has(key)) {
      ranks.set(key, [])
    }

    ranks.get(key).push(id)
  }

  for (const ids of ranks.values()) {
    if (!ids.some(id => (tierMap.get(id) ?? 0) === 4)) {
      continue
    }

    const ordered = orderIdsByFocusPriority(
      ids,
      tierMap,
      id => targets.get(id).x,
      mode
    )
    const widths = ordered.map(id => nodeSizeOf(id).width)
    const totalWidth = widths.reduce((sum, width) => sum + width, 0) +
      spacing.nodesep * Math.max(0, ordered.length - 1)
    const centerX = ids.reduce(
      (sum, id) => sum + targets.get(id).x,
      0
    ) / ids.length

    let x = centerX - totalWidth / 2

    ordered.forEach((id, index) => {
      const width = widths[index]

      targets.set(id, {
        x: x + width / 2,
        y: targets.get(id).y
      })

      x += width + spacing.nodesep
    })
  }
}

/**
 * Prüft, ob `ancestorId` oberhalb von `nodeId` im Primär-Wald liegt. Wird
 * beim Aufbau als Zyklus-Schutz genutzt (z. B. zwei „verwandte" Skills, die
 * sich gegenseitig als Eltern wählen würden).
 */
function isForestAncestor(ancestorId, nodeId, parentOf) {
  let cursor = nodeId
  let guard = 0

  while (cursor && guard <= nodes.value.length + layoutExtraSizes.size + 1) {
    if (cursor === ancestorId) {
      return true
    }

    cursor = parentOf.get(cursor)
    guard++
  }

  return false
}

/**
 * Primär-Eltern-Regel des Baum-Layouts:
 * - stärkste Kante gewinnt (Prerequisite > Empfohlen > Möglichkeit > Verwandt),
 * - bei Gleichstand die zuerst angelegte Kante,
 * - Kanten, die einen Zyklus schließen würden, werden übersprungen.
 * Die übrigen Kanten bleiben sichtbar, hängen den Node aber nicht um.
 */
function buildPrimaryForest(tierMap = new Map(), mode = 'off', layoutNodes = nodes.value) {
  const nodeById = new Map(layoutNodes.map(node => [node.id, node]))
  const parentOf = new Map()
  const parentPriority = new Map()

  for (const edge of edges.value) {
    if (!nodeById.has(edge.source) || !nodeById.has(edge.target)) {
      continue
    }

    const layoutEdge = orientLayoutEdge(edge)
    const priority = layoutEdgePriority(layoutEdge)

    if (!priority || priority <= (parentPriority.get(layoutEdge.target) ?? 0)) {
      continue
    }

    // Der neue Eltern-Node darf nicht selbst Nachfahre des Kindes sein.
    if (isForestAncestor(layoutEdge.target, layoutEdge.source, parentOf)) {
      continue
    }

    parentOf.set(layoutEdge.target, layoutEdge.source)
    parentPriority.set(layoutEdge.target, priority)
  }

  const xOf = id => nodeById.get(id)?.position?.x ?? 0
  const sortIds = ids => orderIdsByFocusPriority(ids, tierMap, xOf, mode)

  const childrenOf = new Map(layoutNodes.map(node => [node.id, []]))
  const roots = []

  for (const node of layoutNodes) {
    const parentId = parentOf.get(node.id)

    if (parentId) {
      childrenOf.get(parentId).push(node.id)
    } else {
      roots.push(node.id)
    }
  }

  for (const [parentId, ids] of childrenOf) {
    childrenOf.set(parentId, sortIds(ids))
  }

  return {
    childrenOf,
    roots: sortIds(roots)
  }
}

/**
 * Abstand zwischen zwei Geschwistern: Blätter rücken mit `nodesep`
 * zusammen, sobald ein Zweig Nachfahren hat, wächst die Lücke, damit
 * Familien als Block erkennbar bleiben.
 */
function treeSiblingGap(previousId, nextId, childrenOf, spacing) {
  const previousHasKids = (childrenOf.get(previousId) ?? []).length > 0
  const nextHasKids = (childrenOf.get(nextId) ?? []).length > 0

  return previousHasKids || nextHasKids
    ? spacing.nodesep * 1.8
    : spacing.nodesep
}

/**
 * Zentriert die fertige Baum-Bounding-Box um x = 0. Die Anker-Positionen
 * werden dadurch unabhängig von der Startposition reproduzierbar.
 */
function centerTreePositions(positions) {
  if (positions.size === 0) {
    return positions
  }

  let minX = Infinity
  let maxX = -Infinity

  for (const position of positions.values()) {
    minX = Math.min(minX, position.x)
    maxX = Math.max(maxX, position.x)
  }

  const offset = (minX + maxX) / 2
  const centered = new Map()

  for (const [id, position] of positions) {
    centered.set(id, {x: position.x - offset, y: position.y})
  }

  return centered
}

/**
 * Anker-Layout: Eltern-/Haupt-Nodes bleiben dicht beieinander, ihre
 * Position hängt nicht von der Breite der Unterbäume ab. Kinder werden
 * unter dem Eltern-Node platziert und weichen bei Platzmangel nach
 * rechts aus („suchen sich Platz“), statt die Eltern auseinanderzuziehen.
 */
function buildAnchoredTargets(spacing, layoutNodes = nodes.value) {
  if (layoutNodes.length === 0) {
    return new Map()
  }

  const tierMap = buildFocusTierMap()
  const mode = layoutHauptpfadMode(tierMap)
  const {childrenOf, roots} = buildPrimaryForest(tierMap, mode, layoutNodes)
  const sizes = new Map(
    layoutNodes.map(node => [node.id, nodeSizeOf(node.id)])
  )
  const gapX = Math.max(50, spacing.nodesep)
  const rowStep = DEFAULT_NODE_SIZE.height + spacing.ranksep
  const childStep = Math.max(190, spacing.nodesep + 130)
  const positions = new Map()
  const depthRight = new Map()

  const place = (nodeId, desiredX, depth) => {
    const size = sizes.get(nodeId) ?? DEFAULT_NODE_SIZE
    const prevRight = depthRight.get(depth) ?? -Infinity
    let x = desiredX

    if (x - size.width / 2 < prevRight + gapX / 2) {
      x = prevRight + gapX / 2 + size.width / 2
    }

    positions.set(nodeId, {x, y: depth * rowStep})
    depthRight.set(depth, x + size.width / 2)

    const children = childrenOf.get(nodeId) ?? []

    children.forEach((childId, index) => {
      const offset = (index - (children.length - 1) / 2) * childStep

      place(childId, x + offset, depth + 1)
    })
  }

  let cursor = 0

  roots.forEach(rootId => {
    const size = sizes.get(rootId) ?? DEFAULT_NODE_SIZE
    const desiredX = cursor + size.width / 2

    place(rootId, desiredX, 0)

    const placed = positions.get(rootId)

    cursor = (placed?.x ?? desiredX) + size.width / 2 + gapX * 1.5
  })

  // Gesamten Block um 0 zentrieren (wie die anderen Layouts).
  let minX = Infinity
  let maxX = -Infinity

  for (const position of positions.values()) {
    minX = Math.min(minX, position.x)
    maxX = Math.max(maxX, position.x)
  }

  const offset = (minX + maxX) / 2

  return new Map(
    [...positions].map(([id, position]) => [
      id,
      {x: position.x - offset, y: position.y}
    ])
  )
}

/**
 * Baum / Zweige: echte Tidy-Tree-Anordnung. Jeder Node hängt an genau
 * einem primären Eltern-Node, die Kinder eines Nodes bilden einen
 * zusammenhängenden Block, Eltern sitzen mittig über ihren Kindern.
 * Geschwister behalten die Reihenfolge ihrer aktuellen X-Position – wer
 * einen Zweig nach links zieht, sortiert ihn beim nächsten Layout nach links.
 */
function buildTreeTargets(spacing, layoutNodes = nodes.value) {
  const tierMap = buildFocusTierMap()
  const mode = layoutHauptpfadMode(tierMap)
  const {childrenOf, roots} = buildPrimaryForest(tierMap, mode, layoutNodes)
  const sizes = new Map(
    layoutNodes.map(node => [node.id, nodeSizeOf(node.id)])
  )

  if (layoutNodes.length === 0) {
    return new Map()
  }

  const blockWidth = new Map()
  const depthOf = new Map()

  const measure = (nodeId, depth) => {
    depthOf.set(nodeId, depth)

    const children = childrenOf.get(nodeId) ?? []
    const ownWidth = sizes.get(nodeId)?.width ?? DEFAULT_NODE_SIZE.width

    if (children.length === 0) {
      blockWidth.set(nodeId, ownWidth)
      return blockWidth.get(nodeId)
    }

    let width = 0

    children.forEach((childId, index) => {
      const childWidth = measure(childId, depth + 1)

      width += childWidth

      if (index > 0) {
        width += treeSiblingGap(
          children[index - 1],
          childId,
          childrenOf,
          spacing
        )
      }
    })

    // Ein Eltern-Node ist mindestens so breit wie er selbst, auch wenn
    // seine Kind-Blöcke schmaler sind.
    blockWidth.set(nodeId, Math.max(width, ownWidth))

    return blockWidth.get(nodeId)
  }

  roots.forEach(rootId => measure(rootId, 0))

  // Reihenhöhe je Tiefe: Header und Skills können unterschiedlich hoch sein.
  const rowHeight = []

  layoutNodes.forEach(node => {
    const depth = depthOf.get(node.id)

    if (depth == null) {
      return
    }

    const height = sizes.get(node.id)?.height ?? DEFAULT_NODE_SIZE.height

    rowHeight[depth] = Math.max(rowHeight[depth] ?? 0, height)
  })

  const rowY = []

  rowHeight.forEach((height, depth) => {
    if (depth === 0) {
      rowY[0] = 0
      return
    }

    const previousHeight = rowHeight[depth - 1] ?? height

    rowY[depth] = rowY[depth - 1] +
      previousHeight / 2 + spacing.ranksep + height / 2
  })

  const positions = new Map()

  const place = (nodeId, left, depth) => {
    const total = blockWidth.get(nodeId)

    positions.set(nodeId, {
      x: left + total / 2,
      y: rowY[depth] ?? 0
    })

    const children = childrenOf.get(nodeId) ?? []

    if (children.length === 0) {
      return
    }

    let childrenWidth = 0

    children.forEach((childId, index) => {
      childrenWidth += blockWidth.get(childId)

      if (index > 0) {
        childrenWidth += treeSiblingGap(
          children[index - 1],
          childId,
          childrenOf,
          spacing
        )
      }
    })

    let x = left + (total - childrenWidth) / 2

    children.forEach((childId, index) => {
      if (index > 0) {
        x += treeSiblingGap(
          children[index - 1],
          childId,
          childrenOf,
          spacing
        )
      }

      place(childId, x, depth + 1)
      x += blockWidth.get(childId)
    })
  }

  let rootX = 0

  roots.forEach((rootId, index) => {
    if (index > 0) {
      // Eigene Wurzeln bekommen deutlich mehr Luft als Geschwister.
      rootX += spacing.nodesep * 2
    }

    place(rootId, rootX, 0)
    rootX += blockWidth.get(rootId)
  })

  return centerTreePositions(positions)
}

/**
 * Hierarchie: alle Verbindungen als Rang-Kante, aber ohne Zyklen. Starke
 * Typen werden zuerst aufgenommen; eine Kante, die einen Kreis schließen
 * würde (z. B. „verwandt“ zurück zu einem Vorfahren), wird übersprungen
 * statt umgedreht. Dadurch liegt kein Node über seinem Voraussetzungs-
 * Elternteil – anders als beim Dagre-`acyclicer`, der Kanten umdreht.
 */
function buildHierarchyEdges(isLayoutEdge, layoutNodes = nodes.value) {
  const candidates = edges.value
    .map(orientLayoutEdge)
    .filter(edge => isLayoutEdge(edge) && layoutEdgePriority(edge) > 0)
    .sort((a, b) => layoutEdgePriority(b) - layoutEdgePriority(a))

  const adjacency = new Map(layoutNodes.map(node => [node.id, []]))

  const reaches = (fromId, toId) => {
    const seen = new Set([fromId])
    const queue = [fromId]

    while (queue.length > 0) {
      const id = queue.shift()

      if (id === toId) {
        return true
      }

      for (const next of adjacency.get(id) ?? []) {
        if (!seen.has(next)) {
          seen.add(next)
          queue.push(next)
        }
      }
    }

    return false
  }

  const kept = []

  for (const edge of candidates) {
    // Schließt die Kante einen Kreis? Dann nur zeichnen, nicht ranken.
    if (reaches(edge.target, edge.source)) {
      continue
    }

    kept.push(edge)
    adjacency.get(edge.source).push(edge.target)
  }

  return kept
}

/**
 * Dagre-Anordnungen:
 * - hierarchy: jede Verbindung schiebt das Ziel nach unten (Mehrfach-Eltern
 *   erlaubt). Das ist der reparierte „Hierarchie“-Modus; Nodes ohne Kante
 *   bleiben nicht mehr alle auf Rang 0.
 * - compact: nur die stärkste Kante je Ziel bestimmt den Rang.
 */
function buildDagreTargets(mode, spacing, layoutNodes = nodes.value) {
  const graph = new dagre.graphlib.Graph()

  graph.setDefaultEdgeLabel(() => ({}))

  graph.setGraph({
    rankdir: 'TB',
    ...spacing
  })

  layoutNodes.forEach(node => {
    const size = nodeSizeOf(node.id)

    graph.setNode(node.id, {
      width: size.width,
      height: size.height
    })
  })

  const layoutEdges = edges.value.map(orientLayoutEdge)

  const isLayoutEdge = edge =>
    graph.hasNode(edge.source) &&
    graph.hasNode(edge.target)

  if (mode === 'hierarchy') {
    buildHierarchyEdges(isLayoutEdge, layoutNodes).forEach(edge => {
      graph.setEdge(edge.source, edge.target)
    })
  } else {
    const bestIncomingPriority = new Map()

    layoutEdges.forEach(edge => {
      if (!isLayoutEdge(edge)) {
        return
      }

      const priority = layoutEdgePriority(edge)

      if (priority > (bestIncomingPriority.get(edge.target) ?? 0)) {
        bestIncomingPriority.set(edge.target, priority)
      }
    })

    // Ohne Verbindungsstärke gibt es keine „stärkste“ Kante: Je Ziel zählt
    // dann nur die zuerst angelegte, sonst wären alle Kanten gleichwertig.
    const respectStrength = skillTreeSettingsStore.layoutEdgeStrength !== false
    const rankedTargets = new Set()

    layoutEdges.forEach(edge => {
      if (!isLayoutEdge(edge)) {
        return
      }

      const priority = layoutEdgePriority(edge)

      // Nur die stärkste Kante je Ziel geht ins Ranking. Gleich starke
      // Kanten bleiben beide drin (Mehrfach-Eltern bleiben sichtbar).
      if (!priority || priority !== bestIncomingPriority.get(edge.target)) {
        return
      }

      if (!respectStrength) {
        if (rankedTargets.has(edge.target)) {
          return
        }

        rankedTargets.add(edge.target)
      }

      graph.setEdge(edge.source, edge.target)
    })
  }

  dagre.layout(graph)

  const targets = new Map(
    layoutNodes.map(node => {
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

  const tierMap = buildFocusTierMap()
  const hauptpfadMode = layoutHauptpfadMode(tierMap)

  if (hauptpfadMode !== 'off') {
    orderRanksByFocusPriority(targets, spacing, tierMap, hauptpfadMode)
  }

  return targets
}

function layoutUniverseNodes(strategy) {
  const list = nodes.value

  if (list.length === 0) {
    return
  }

  const gap = Math.max(70, layoutSpacingSettings().nodesep + 50)
  const sizeOf = node => nodeDimensions.value[node.id] || DEFAULT_NODE_SIZE
  const maxWidth = Math.max(...list.map(node => sizeOf(node).width), 160)
  const maxHeight = Math.max(...list.map(node => sizeOf(node).height), 160)
  const positions = new Map()
  const selectedSkillId = selectedNode.value?.type === 'skill' &&
    list.some(node => node.id === selectedNode.value.id)
    ? selectedNode.value.id
    : null
  const viewCenter = getViewportCenterPosition()

  if (strategy === 'universe-focus') {
    const selectedId = selectedSkillId ?? list[0].id
    const centerNode = list.find(node => node.id === selectedId) ?? list[0]
    const center = selectedSkillId
      ? {x: centerNode.position.x, y: centerNode.position.y}
      : viewCenter
    const others = list.filter(node => node.id !== selectedId)
    const ringStep = Math.max(maxWidth, maxHeight) + gap
    let index = 0
    let ring = 1

    positions.set(centerNode.id, center)

    while (index < others.length) {
      const radius = ringStep * ring
      const capacity = Math.max(
        6,
        Math.floor((2 * Math.PI * radius) / (maxWidth + gap))
      )
      const offset = -Math.PI / 2 + (ring % 2 ? 0 : Math.PI / capacity)

      for (let slot = 0; slot < capacity && index < others.length; slot++) {
        const angle = offset + (slot / capacity) * Math.PI * 2
        const node = others[index]

        positions.set(node.id, {
          x: Math.round(center.x + Math.cos(angle) * radius),
          y: Math.round(center.y + Math.sin(angle) * radius)
        })
        index += 1
      }

      ring += 1
    }
  } else if (strategy === 'universe-radial') {
    // Path-of-Exile-Radial: ein Zentrum, Äste wachsen nach außen.
    const nodeIds = new Set(list.map(node => node.id))
    const parentOf = new Map()
    const priorityOf = new Map()
    const degree = new Map(list.map(node => [node.id, 0]))

    for (const edge of edges.value) {
      if (
        !nodeIds.has(edge.source) ||
        !nodeIds.has(edge.target) ||
        edge.source === edge.target
      ) {
        continue
      }

      degree.set(edge.source, (degree.get(edge.source) ?? 0) + 1)
      degree.set(edge.target, (degree.get(edge.target) ?? 0) + 1)

      const priority = layoutEdgePriority(edge) || 1

      if (priority > (priorityOf.get(edge.target) ?? 0)) {
        priorityOf.set(edge.target, priority)
        parentOf.set(edge.target, edge.source)
      }
    }

    // Zentrum: gewählter Skill, sonst der Node mit den meisten Verbindungen
    // (bevorzugt ohne eingehende Kante).
    let rootId = selectedSkillId

    if (!rootId) {
      const roots = list.filter(node => !parentOf.has(node.id))
      const pool = roots.length ? roots : list

      rootId = pool.reduce((best, node) => (
        (degree.get(node.id) ?? 0) > (degree.get(best.id) ?? 0) ? node : best
      ), pool[0]).id
    }

    parentOf.delete(rootId)

    for (const node of list) {
      if (node.id !== rootId && !parentOf.has(node.id)) {
        parentOf.set(node.id, rootId)
      }
    }

    const children = new Map()

    for (const [childId, parentId] of parentOf.entries()) {
      if (!children.has(parentId)) {
        children.set(parentId, [])
      }

      children.get(parentId).push(childId)
    }

    // Breitensuche vom Zentrum; Zyklen werden zu Direktkindern des Zentrums.
    const order = []
    const visited = new Set([rootId])
    const queue = [rootId]

    while (queue.length) {
      const id = queue.shift()

      order.push(id)

      for (const childId of children.get(id) ?? []) {
        if (visited.has(childId)) {
          continue
        }

        visited.add(childId)
        queue.push(childId)
      }
    }

    for (const node of list) {
      if (visited.has(node.id)) {
        continue
      }

      visited.add(node.id)
      order.push(node.id)

      if (!children.has(rootId)) {
        children.set(rootId, [])
      }

      children.get(rootId).push(node.id)
    }

    // Blattanzahl je Ast für die Winkelaufteilung.
    const leaves = new Map()

    for (let index = order.length - 1; index >= 0; index--) {
      const id = order[index]
      const kids = children.get(id) ?? []

      leaves.set(
        id,
        kids.reduce((sum, childId) => sum + (leaves.get(childId) ?? 1), 0) || 1
      )
    }

    const centerNode = list.find(node => node.id === rootId) ?? list[0]
    const center = selectedSkillId
      ? {x: centerNode.position.x, y: centerNode.position.y}
      : viewCenter
    const ringStep = Math.max(maxWidth, maxHeight) + gap

    positions.set(rootId, center)

    const assignSector = (id, depth, startAngle, endAngle) => {
      if (id !== rootId) {
        const angle = (startAngle + endAngle) / 2
        const radius = ringStep * depth

        positions.set(id, {
          x: Math.round(center.x + Math.cos(angle) * radius),
          y: Math.round(center.y + Math.sin(angle) * radius)
        })
      }

      const kids = children.get(id) ?? []

      if (kids.length === 0) {
        return
      }

      const total = kids.reduce(
        (sum, childId) => sum + (leaves.get(childId) ?? 1),
        0
      ) || 1
      let cursor = startAngle

      for (const childId of kids) {
        const span = (endAngle - startAngle) *
          ((leaves.get(childId) ?? 1) / total)

        assignSector(childId, depth + 1, cursor, cursor + span)
        cursor += span
      }
    }

    assignSector(rootId, 0, -Math.PI / 2, Math.PI * 1.5)
  }

  nodes.value = nodes.value.map(node => positions.has(node.id)
    ? {...node, position: positions.get(node.id)}
    : node
  )

  nextTick(() => {
    if (selectedSkillId) {
      fitContentSmart()
    }
  })
}

async function layoutNodes(strategy = skillTreeSettingsStore.skillLayoutPreset) {
  let selected = normalizeLayoutStrategy(strategy)
  const previousRenderLock = layoutRenderLock.value

  layoutRenderLock.value = true

  const releaseLayoutRender = () => {
    // Erst nach dem Fit wieder culling aktivieren.
    window.requestAnimationFrame(() => {
      layoutRenderLock.value = previousRenderLock
    })
  }

  // Offscreen-Nodes waren nie gemountet → erst alle rendern, dann messen.
  // Sonst rechnet das Layout mit DEFAULT_NODE_SIZE und die Nodes überlappen.
  await nextTick()
  await new Promise(resolve => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(resolve)
    })
  })
  updateNodeInternals()
  await nextTick()

  // Vor dem Layout die aktive Manuell-/Custom-Ebene sichern, damit die
  // Animation nicht in deren Snapshot geschrieben wird.
  if (layoutActiveLayer.value !== LAYOUT_LAYER_DEFAULT) {
    if (layoutLayerCommitTimer) {
      clearTimeout(layoutLayerCommitTimer)
      layoutLayerCommitTimer = null
    }

    commitLayoutLayer(layoutActiveLayer.value, true)
  }

  if (selected.startsWith('universe-')) {
    if (treeMode.value === 'universe') {
      layoutUniverseNodes(selected)
      layoutActiveLayer.value = LAYOUT_LAYER_DEFAULT
      nextTick(() => {
        commitLayoutLayer(LAYOUT_LAYER_DEFAULT)
        commitCanvasHistory('Layout anwenden')
      })
      releaseLayoutRender()

      return
    }

    // Universe-Strategie außerhalb des Universe-Modus → normales Baum-Layout.
    selected = 'tree'
  }

  const spacing = layoutSpacingSettings()

  // Auswahl vor der Animation sichern: Nach dem Layout soll der Viewport
  // auf genau diese Nodes zentriert werden (statt auf den ganzen Tree).
  const selectedIdsAtStart = selectedLayoutNodeIds()
  const hasSelectedSkill = selectedNode.value?.type === 'skill'

  // Layout rechnet nur mit eingeklappten Sub-Trees. Ausgeklappte
  // Embedded-Referenzen werden dafür geschlossen, damit Anker, Karten und
  // Hauptbaum dieselbe Geometrie sehen.
  const expandedEmbedded = activeSubtreeEntries.value.filter(
    entry => entry.mode === 'embedded' && entry.expanded
  )

  if (expandedEmbedded.length > 0) {
    const nextState = {...(skillTreeSettingsStore.subtreeViewState ?? {})}

    for (const entry of expandedEmbedded) {
      nextState[entry.viewKey] = {
        ...(nextState[entry.viewKey] ?? {}),
        expanded: false
      }
    }

    skillTreeSettingsStore.subtreeViewState = nextState
  }

  // Referenzkarten und Sub-Tree-Header nehmen als echte Nodes am Layout
  // teil. Damit bleiben sie bei ihrem Anker, statt nachträglich in eine
  // Lücke gedrängt (und bei Platzmangel weit weg) zu springen.
  const subtreeIdFromNodeId = nodeId => {
    if (nodeId?.startsWith('subtree-card-')) {
      return nodeId.slice('subtree-card-'.length)
    }

    if (nodeId?.startsWith('subtree-frame-')) {
      return nodeId.slice('subtree-frame-'.length)
    }

    return null
  }

  // Nur verbundene Einträge gehen ins Layout. Unverbundene würden dort
  // Platz reservieren, den niemand sieht – sie bleiben in der Fallback-Spalte.
  const mainNodeIds = new Set(nodes.value.map(node => node.id))
  const connectedTreeIds = new Set()

  for (const edge of edges.value) {
    const sourceTreeId = subtreeIdFromNodeId(edge.source)
    const targetTreeId = subtreeIdFromNodeId(edge.target)

    if (sourceTreeId && mainNodeIds.has(edge.target)) {
      connectedTreeIds.add(sourceTreeId)
    }

    if (targetTreeId && mainNodeIds.has(edge.source)) {
      connectedTreeIds.add(targetTreeId)
    }
  }

  layoutExtraSizes.clear()
  layoutStoredSizes.clear()

  nodes.value.forEach(node => {
    const size = node?.data?.size

    if (size?.width > 0 && size?.height > 0) {
      layoutStoredSizes.set(node.id, size)
    }
  })

  const extraNodes = activeSubtreeEntries.value
    .filter(entry => connectedTreeIds.has(entry.id))
    .map(entry => {
      const id = entry.mode === 'embedded'
        ? `subtree-frame-${entry.id}`
        : `subtree-card-${entry.id}`
      // Layout rechnet IMMER mit der eingeklappten Karte/Leiste – auch
      // wenn der Sub-Tree gerade ausgeklappt ist. Sonst ziehen die
      // virtuellen Inner-Nodes das Layout auseinander.
      const size = entry.mode === 'embedded'
        ? {width: 300, height: 64}
        : (nodeDimensions.value[id] || {width: 300, height: 90})
      const origin = subtreeOrigin(entry) ?? {x: 0, y: 0}

      layoutExtraSizes.set(id, size)

      return {
        id,
        type: entry.mode === 'embedded' ? 'subtreeFrame' : 'subtreeCard',
        position: {
          x: origin.x + size.width / 2,
          y: origin.y + size.height / 2
        },
        data: {}
      }
    })

  // Eingebettete Sub-Tree-Nodes (nur im aufgeklappten Zustand vorhanden)
  // nehmen NICHT am Layout teil: Sie liegen im Sub-Canvas und würden als
  // eigene Graphen-Knoten die Referenzkarte weit weg schieben.
  const mainLayoutNodes = nodes.value.filter(
    node => !String(node.id).startsWith('subtree-node:')
  )

  // Layout rechnet nur mit SICHTBAREN Nodes. Eingeklappte/ausgeblendete
  // Nodes bleiben an ihrer Position (hidden) und werden nicht mitgezählt.
  const layoutNodes = [
    ...mainLayoutNodes.filter(node => !hiddenNodeIds.value.has(node.id)),
    ...extraNodes
  ]

  const startPositions = new Map(
    mainLayoutNodes.map(node => [
      node.id,
      {...node.position}
    ])
  )

  let targetPositions

  if (selected === 'anchored') {
    targetPositions = buildAnchoredTargets(spacing, layoutNodes)
  } else if (selected === 'tree') {
    targetPositions = buildTreeTargets(spacing, layoutNodes)
  } else {
    targetPositions = buildDagreTargets(
      selected === 'hierarchy' ? 'hierarchy' : 'compact',
      spacing,
      layoutNodes
    )

    if (selected === 'focus') {
      const focusTargets = buildFocusTargets(
        selectedNode.value?.id,
        spacing,
        layoutNodes
      )

      if (focusTargets) {
        targetPositions = focusTargets
      }
    } else if (selected === 'spine') {
      const centered = centerPrerequisiteSpine(targetPositions)

      if (!centered) {
        Notify.create({
          type: 'info',
          message: 'Keine Prerequisite-Kette gefunden – Standard-Layout bleibt.',
          timeout: 2200
        })
      }
    }
  }

  /*
   * Karten und Subtree-Frames sind echte Layout-Nodes (siehe oben) und
   * übernehmen ihre Position direkt aus `targetPositions` – damit bleiben
   * sie bei ihrem Anker, statt nachträglich in eine Lücke gedrängt zu
   * werden. Nur komplett unverbundene Einträge landen in der
   * Fallback-Spalte rechts. frameOrigin ist die linke obere Ecke,
   * Layout-Targets sind Mitten.
   */
  const subtreeTargets = new Map()
  const subtreeSizes = new Map()
  const entries = activeSubtreeEntries.value

  let mainMinX = Infinity
  let mainMinY = Infinity
  let mainMaxX = -Infinity
  let mainMaxY = -Infinity

  const mainRects = []

  if (nodes.value.length > 0) {
    nodes.value.forEach(node => {
      const target = targetPositions.get(node.id)

      // Ausgeblendete Nodes bleiben stehen (kein Layout-Ziel).
      if (!target) {
        return
      }

      const size = nodeSizeOf(node.id)

      const rect = {
        x: target.x - size.width / 2,
        y: target.y - size.height / 2,
        width: size.width,
        height: size.height
      }

      mainRects.push(rect)

      // Eingeklappte Zweige nicht in die Fit-Bounds aufnehmen: sonst
      // zoomt "Layout" auf unsichtbare Nodes heraus und lässt Leerraum.
      if (hiddenNodeIds.value.has(node.id)) {
        return
      }

      mainMinX = Math.min(mainMinX, rect.x)
      mainMinY = Math.min(mainMinY, rect.y)
      mainMaxX = Math.max(mainMaxX, rect.x + rect.width)
      mainMaxY = Math.max(mainMaxY, rect.y + rect.height)
    })
  }

  const placedRects = [...mainRects]
  const fallbackEntries = []

  const entryLayoutRect = entry => {
    const id = entry.mode === 'embedded'
      ? `subtree-frame-${entry.id}`
      : `subtree-card-${entry.id}`
    const target = targetPositions.get(id)
    const size = layoutExtraSizes.get(id)

    if (!target || !size) {
      return null
    }

    return {
      x: target.x - size.width / 2,
      y: target.y - size.height / 2,
      width: size.width,
      height: size.height
    }
  }

  for (const entry of entries) {
    // Eingebettete Sub-Trees werden ausschließlich über ihren Header
    // (300 × 64) einsortiert. Der aufgeklappte Sub-Canvas legt sich als
    // temporäres Overlay über den Hauptbaum und darf Kollisionen/Fit
    // nicht aufblähen.
    const size = entry.mode === 'embedded'
      ? {width: 300, height: 64}
      : (nodeDimensions.value[`subtree-card-${entry.id}`] || {
        width: 300,
        height: 90
      })

    subtreeSizes.set(entry.id, size)

    const hasConnection = connectedTreeIds.has(entry.id)
    const placement = hasConnection ? entryLayoutRect(entry) : null

    if (!placement) {
      fallbackEntries.push(entry)
      continue
    }

    subtreeTargets.set(entry.id, {
      x: placement.x,
      y: placement.y
    })
    placedRects.push(placement)
  }

  if (fallbackEntries.length > 0) {
    const gapX = 200
    const gapY = 120
    const columnLimit = Number.isFinite(mainMaxY - mainMinY)
      ? Math.max(mainMaxY - mainMinY, 900)
      : 900
    const rightEdge = placedRects.reduce(
      (max, rect) => Math.max(max, rect.x + rect.width),
      Number.isFinite(mainMaxX) ? mainMaxX : 0
    )
    const startY = Number.isFinite(mainMinY) ? mainMinY : 0

    let columnX = rightEdge + gapX
    let columnWidth = 0
    let cursorY = startY

    for (const entry of fallbackEntries) {
      const size = subtreeSizes.get(entry.id)

      if (
        cursorY > startY &&
        cursorY + size.height > startY + columnLimit
      ) {
        columnX += columnWidth + gapX
        columnWidth = 0
        cursorY = startY
      }

      subtreeTargets.set(entry.id, {
        x: columnX,
        y: cursorY
      })

      columnWidth = Math.max(columnWidth, size.width)
      cursorY += size.height + gapY
    }
  }

  // Gesamte Ziel-Bounding-Box (Hauptbaum + Karten/Frames) für den Fit.
  const contentBounds = Number.isFinite(mainMinX)
    ? entries.reduce(
      (bounds, entry) => {
        const target = subtreeTargets.get(entry.id)
        const size = subtreeSizes.get(entry.id)

        if (!target || !size) {
          return bounds
        }

        bounds.left = Math.min(bounds.left, target.x)
        bounds.top = Math.min(bounds.top, target.y)
        bounds.right = Math.max(bounds.right, target.x + size.width)
        bounds.bottom = Math.max(bounds.bottom, target.y + size.height)

        return bounds
      },
      {
        left: mainMinX,
        top: mainMinY,
        right: mainMaxX,
        bottom: mainMaxY
      }
    )
    : null

  /*
   * Ohne ausgewählten Skill bleibt der Viewport stehen. Das Layout wird
   * stattdessen um den sichtbaren Mittelpunkt zentriert, damit man die
   * Verschiebung live sieht, ohne dass die Kamera mitwandert.
   */
  if (!hasSelectedSkill && contentBounds) {
    const center = getViewportCenterPosition()
    const dx = center.x - (contentBounds.left + contentBounds.right) / 2
    const dy = center.y - (contentBounds.top + contentBounds.bottom) / 2

    for (const target of targetPositions.values()) {
      target.x += dx
      target.y += dy
    }

    for (const target of subtreeTargets.values()) {
      target.x += dx
      target.y += dy
    }

    contentBounds.left += dx
    contentBounds.right += dx
    contentBounds.top += dy
    contentBounds.bottom += dy
  }

  const startSubtreeOrigins = new Map(
    entries.map(entry => [
      entry.id,
      {...entry.frameOrigin}
    ])
  )

  setCanvasHistoryLabel('Layout anwenden')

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

      // Embedded Sub-Tree-Nodes nehmen nicht am Layout teil.
      if (!start || !target) {
        return node
      }

      return {
        ...node,
        position: {
          x: start.x + (target.x - start.x) * eased,
          y: start.y + (target.y - start.y) * eased
        }
      }
    })

    if (subtreeTargets.size > 0) {
      const nextOrigins = {...layoutSubtreeOrigins.value}

      entries.forEach(entry => {
        const start = startSubtreeOrigins.get(entry.id)
        const target = subtreeTargets.get(entry.id)

        if (!start || !target) {
          return
        }

        nextOrigins[entry.id] = {
          x: start.x + (target.x - start.x) * eased,
          y: start.y + (target.y - start.y) * eased
        }
      })

      layoutSubtreeOrigins.value = nextOrigins
    }

    if (progress < 1) {
      requestAnimationFrame(animate)
      return
    }

    // Endpositionen der Karten/Frames dauerhaft speichern und die
    // Animations-Overrides entfernen.
    if (subtreeTargets.size > 0) {
      const mainTreeId = activeSkillTreeId.value

      entries.forEach(entry => {
        const target = subtreeTargets.get(entry.id)

        if (!target) {
          return
        }

        const current = entry.frameOrigin

        if (
          Math.round(current.x) !== Math.round(target.x) ||
          Math.round(current.y) !== Math.round(target.y)
        ) {
          skillTreeStore.moveSubtree(mainTreeId, entry.id, target)
        }
      })

      layoutSubtreeOrigins.value = {}
    }

    // Layout-Ergebnis immer als Ganzes in den Blick holen („Alles anpassen“).
    const selectedBounds = layoutBoundsForNodes(
      selectedIdsAtStart,
      targetPositions
    )

    if (contentBounds) {
      fitLayoutContent(contentBounds)
    } else if (hasSelectedSkill && selectedBounds) {
      fitLayoutContent(selectedBounds)
    } else {
      scheduleTreeFit()
    }

    layoutActiveLayer.value = LAYOUT_LAYER_DEFAULT
    nextTick(() => {
      commitLayoutLayer(LAYOUT_LAYER_DEFAULT)
      commitCanvasHistory('Layout anwenden')
    })
    releaseLayoutRender()
  }

  requestAnimationFrame(animate)
}

/**
 * IDs der aktuell ausgewählten Nodes (Mehrfachauswahl + Detail-Panel-Node).
 * Wird vor dem Layout gesichert, damit der Viewport danach dorthin springt.
 */
function selectedLayoutNodeIds() {
  const ids = new Set(
    (getSelectedNodes.value ?? []).map(node => node.id)
  )

  if (selectedNode.value?.id) {
    ids.add(selectedNode.value.id)
  }

  return [...ids]
}

/**
 * Bounding-Box der ausgewählten Nodes anhand der Layout-Zielpositionen.
 * Liefert null, wenn keine der Nodes am Layout teilnimmt.
 */
function layoutBoundsForNodes(ids, targetPositions) {
  let left = Infinity
  let top = Infinity
  let right = -Infinity
  let bottom = -Infinity

  for (const id of ids ?? []) {
    const target = targetPositions?.get?.(id)

    if (!target) {
      continue
    }

    const size = nodeSizeOf(id)

    left = Math.min(left, target.x - size.width / 2)
    top = Math.min(top, target.y - size.height / 2)
    right = Math.max(right, target.x + size.width / 2)
    bottom = Math.max(bottom, target.y + size.height / 2)
  }

  if (!Number.isFinite(left)) {
    return null
  }

  return {left, top, right, bottom}
}

/**
 * Setzt den Viewport so, dass die gesamte Layout-Bounding-Box (Hauptbaum
 * plus Karten/Subtree-Frames) mit Rand sichtbar ist. Deterministisch über
 * Weltkoordinaten – unabhängig davon, wann Vue Flow die Nodes neu misst.
 */
function fitLayoutContent(bounds) {
  const container = vueFlow.value?.$el ?? document.querySelector('.vue-flow')
  const rect = container?.getBoundingClientRect?.()

  if (!rect || !bounds) {
    return
  }

  const paddingX = 80
  const paddingTop = 120
  const paddingBottom = 80
  const width = Math.max(bounds.right - bounds.left, 1)
  const height = Math.max(bounds.bottom - bounds.top, 1)
  const zoom = Math.min(
    maxZoom,
    Math.max(
      minZoom,
      Math.min(
        (rect.width - paddingX * 2) / width,
        (rect.height - paddingTop - paddingBottom) / height,
        treeFitMaxZoom()
      )
    )
  )

  setViewport({
    x: (rect.width - width * zoom) / 2 - bounds.left * zoom,
    y: paddingTop + ((rect.height - paddingTop - paddingBottom) - height * zoom) / 2 - bounds.top * zoom,
    zoom
  })
}

// endregion

// region DETAIL PANEL

function handleNodeClick({node, event}) {
  // Absichtlicher Klick auf einen ANDEREN Node beendet die Lern-Tour.
  const learningTourCurrentId =
    learningTour.value.ids[learningTour.value.index]

  if (
    learningTour.value.active &&
    !learningTourNavigating &&
    node?.id !== learningTourCurrentId
  ) {
    stopLearningTour()
  }

  const keepSubtreeSelection = isSubtreeDragMode.value &&
    subtreePointerRootId === node?.id

  subtreePointerRootId = null

  // Zoom-Fokus für alle Node-Typen (Strg/Klick = Mehrfachauswahl, kein Zoom).
  const additiveClick = Boolean(event?.ctrlKey || event?.metaKey)

  if (!additiveClick) {
    zoomFocusNodeId.value = node?.id ?? null
  }

  // Sub-Tree-Karten sind reine Navigation und öffnen den Tree selbst.
  if (node?.type === 'subtreeCard') {
    return
  }

  // Ohne Strg/Cmd: Jeder Node-Klick reduziert eine bestehende Mehrfach-
  // auswahl auf diesen einen Node (auch im Ansichtsmodus ohne Edit).
  if (!additiveClick && !keepSubtreeSelection) {
    collapseSelectionToNode(node)
  }

  // External-Link-Nodes öffnen beim Klick die URL (im Node selbst) und
  // haben kein Detail-Panel mit State/Mastery.
  if (node?.type === 'externalLink') {
    return
  }

  // Text-Nodes werden direkt in der Bubble bearbeitet, kein Skill-Panel.
  if (node?.type === 'text') {
    return
  }

  // Content-Nodes werden über ihren Dialog bearbeitet, kein Skill-Panel.
  if (node?.type === 'content') {
    return
  }

  // Teleport-Fenster öffnet den Ziel-Skill direkt über den Pfeil-Button.
  if (node?.type === 'teleport') {
    return
  }

  // Strg+Klick ändert nur die Auswahl (Datei-Manager-Verhalten) und
  // lässt das Detail-Panel unangetastet.
  if (additiveClick) {
    return
  }

  // Subtree-Frames sind reine Verknüpfungen: Panel zeigt nur Info,
  // keine Bearbeitung (Titel gehört zum verlinkten Tree).
  if (node?.type === 'subtreeFrame') {
    selectedNode.value = node
    detailEditMode.value = false
    mobileSheetHeight.value = 55
    activeSkillVideoId.value = null
    return
  }

  // Eingebettete Sub-Tree-Nodes: auswählen, aber read-only.
  if (node?.data?.embeddedTreeId) {
    selectedNode.value = node
    detailEditMode.value = false
    mobileSheetHeight.value = 55
    activeSkillVideoId.value = null
    return
  }

  selectedNode.value = node

  // Globaler Bearbeiten-Modus hat Vorrang. Im View-Modus bleibt der
  // zuletzt explizit gewählte Panel-Modus erhalten (sticky), damit man
  // mehrere Skills nacheinander bearbeiten kann, ohne jedes Mal neu
  // umzuschalten. Ein Klick auf die Canvas-Fläche setzt ihn zurück.
  detailEditMode.value = isEditMode.value
    ? true
    : detailEditMode.value

  mobileSheetHeight.value = 55
  activeSkillVideoId.value = null
}

/**
 * Alle Nodes unterhalb von `rootId` (gerichtete Kanten source → target,
 * quer durch Nicht-Skill-Nodes). Referenzkarten und Frames bleiben außen
 * vor, weil sie eigene Tree-Verweise sind.
 */
function collectNodeDescendantIds(rootId) {
  const nodeById = new Map(nodes.value.map(node => [node.id, node]))
  const outgoing = new Map()

  for (const edge of edges.value) {
    if (!nodeById.has(edge.source) || !nodeById.has(edge.target)) {
      continue
    }

    if (!outgoing.has(edge.source)) {
      outgoing.set(edge.source, [])
    }

    outgoing.get(edge.source).push(edge.target)
  }

  const result = new Set()
  const queue = [rootId]

  while (queue.length > 0) {
    const id = queue.shift()

    for (const targetId of outgoing.get(id) ?? []) {
      if (targetId === rootId || result.has(targetId)) {
        continue
      }

      result.add(targetId)
      queue.push(targetId)
    }
  }

  return result
}

/**
 * Triple-Click: Node + alle gerichteten Nachfahren gemeinsam auswählen.
 * Nutzt dieselben Nachfahren wie der Subtree-Drag (alle Node-Typen, ohne
 * eingebettete Sub-Tree-Kopien) und setzt die Auswahl als Einzelgruppe.
 */
function selectNodeSubtree(nodeId) {
  const node = nodes.value.find(item => item.id === nodeId)

  if (!node) {
    return
  }

  const selectionIds = collectNodeDescendantIds(nodeId)

  selectionIds.add(nodeId)

  const selection = nodes.value.filter(item => selectionIds.has(item.id))
  const previousMultiState = multiSelectionActive.value

  multiSelectionActive.value = false
  addSelectedNodes(selection)
  multiSelectionActive.value = previousMultiState

  zoomFocusNodeId.value = nodeId
  selectedNode.value = node
  detailEditMode.value = isEditMode.value ? true : detailEditMode.value
  mobileSheetHeight.value = 55
  activeSkillVideoId.value = null
}

/**
 * Doppelklick auf einen Node: 2×-Ansicht toggeln. SkillNodes schalten ihre
 * lokale Vergrößerung selbst; alle anderen Node-Typen (Header, Klasse, Text,
 * Inhalt, External Link, Teleport, Subtree-Karten/-Frames) laufen über die
 * Wrapper-Klasse `node-zoom2x--expanded`. Controls/Eingaben bleiben außen vor.
 */
function isNodeDoubleClickControl(target) {
  return Boolean(target?.closest?.(
    'button, .q-btn, input, textarea, select, [contenteditable="true"], ' +
    '.q-menu, .q-dialog, .skill-node__menu, .node-resize-handle, ' +
    '.vue-flow__handle, .nodrag, ' +
    '.skill-node__title--cyclable, .skill-header-node__bubble--cyclable, ' +
    '.skill-class-node__title--cyclable, .skill-text-node__title--cyclable, ' +
    '.skill-external-link-node__title--cyclable, ' +
    '.skill-teleport-node__title--cyclable'
  ))
}

function handleNodeDoubleClick({node, event}) {
  if (!node || node.type === 'skill' || isNodeDoubleClickControl(event?.target)) {
    return
  }

  toggleNodeZoom(node.id)
}

// ─────────────────────────────────────────
// LERN-TOUR (Automatik): Skills nacheinander auswählen und zentrieren
// ─────────────────────────────────────────

const learningTourModes = [
  {
    value: 'hierarchy',
    label: 'Hierarchie',
    hint: 'Strang für Strang, Layer für Layer abwärts',
    icon: 'mdi-file-tree-outline'
  },
  {
    value: 'focus',
    label: 'Fokus',
    hint: 'Nur Skills mit gesetztem Fokus-Level',
    icon: 'mdi-target'
  },
  {
    value: 'shuffle',
    label: 'Shuffle',
    hint: 'Zufällige Skills zum Reflektieren',
    icon: 'mdi-shuffle-variant'
  }
]

const learningTourNameKeys = [
  'SkillTree.learningTour.name',
  'SkillTree.learningTour.altName'
]

// Kopfzeile im Play-Menü: Klick wechselt zyklisch zwischen beiden Namen.
const learningTourNameIndex = ref(0)

function cycleLearningTourName() {
  learningTourNameIndex.value =
    (learningTourNameIndex.value + 1) % learningTourNameKeys.length
}

const learningTourEdgeTypeOptions = [
  {label: 'Voraussetzung', value: 'prerequisite'},
  {label: 'Empfohlen', value: 'recommended'},
  {label: 'Möglichkeit', value: 'possibility'},
  {label: 'Verwandt', value: 'related'}
]

// Welche Verbindungen die Hierarchie-Reihenfolge bilden (Default: die drei
// Lern-Kanten; „Verwandt“ ist optional).
const learningTourEdgeTypes = ref([
  'prerequisite',
  'recommended',
  'possibility'
])

const learningTour = ref({
  active: false,
  mode: 'hierarchy',
  ids: [],
  index: 0
})

// Play-Button-Menü: Modi + Tour-Steuerung. Öffnet per Klick, außer
// wenn genau ein Skill mit Unterknoten ausgewählt ist (dann startet
// die Hierarchie sofort ab diesem Skill).
const learningTourMenuOpen = ref(false)

let learningTourTimer = null
let learningTourNavigating = false

const learningTourTotal = computed(() => learningTour.value.ids.length)

// Fortschritt der laufenden Tour als Anteil 0–1 (QLinearProgress erwartet
// einen Wert zwischen 0 und 1, nicht Prozent). 4/5 füllt den Balken zu 80 %.
const learningTourProgress = computed(() => {
  const total = learningTourTotal.value

  if (total <= 0) {
    return 0
  }

  return (learningTour.value.index + 1) / total
})

const learningTourNode = computed(() => {
  const id = learningTour.value.ids[learningTour.value.index]

  return id ? nodes.value.find(node => node.id === id) ?? null : null
})

const learningTourTitle = computed(
  () => learningTourNode.value?.data?.title || 'Unbenannter Skill'
)

const learningTourModeLabel = computed(
  () => learningTourModes.find(
    mode => mode.value === learningTour.value.mode
  )?.label ?? ''
)

/**
 * Oberster Node eines Strangs: ausgewählter Skill mit mindestens einem
 * verbundenen Skill darunter. Nur dann bietet das Play-Menü den
 * Hierarchie-Lauf ab diesem Node an.
 */
const learningTourTopNode = computed(() => {
  const node = selectedNode.value

  if (!node || node.type !== 'skill' || node.data?.embeddedTreeId) {
    return null
  }

  const skillIds = new Set(
    learningTourCandidates().map(candidate => candidate.id)
  )

  if (!skillIds.has(node.id)) {
    return null
  }

  const childMap = learningTourChildMap(
    learningTourSkillMap()
  )

  return (childMap.get(node.id)?.size ?? 0) > 0 ? node : null
})

/**
 * Kandidaten der Tour: nur sichtbare Skill-Nodes des aktuellen Trees.
 * Eingebettete Sub-Tree-Nodes und Nicht-Skills bleiben außen vor.
 */
function learningTourCandidates() {
  return nodes.value.filter(node =>
    node.type === 'skill' &&
    !hiddenNodeIds.value.has(node.id) &&
    !node.data?.embeddedTreeId &&
    !String(node.id).startsWith('subtree-node:')
  )
}

function learningTourSkillMap() {
  return new Map(
    learningTourCandidates().map(node => [node.id, node])
  )
}

function learningTourChildMap(skillMap) {
  const adjacency = new Map()
  const allowedTypes = new Set(learningTourEdgeTypes.value)

  for (const edge of edges.value) {
    const type = edge.data?.type ?? 'related'

    if (!allowedTypes.has(type)) {
      continue
    }

    if (!adjacency.has(edge.source)) {
      adjacency.set(edge.source, new Set())
    }

    adjacency.get(edge.source).add(edge.target)
  }

  // Zwischen zwei Skills dürfen Header/Text/Nicht-Skill-Nodes liegen:
  // Der Strang läuft durch sie hindurch, zählt sie aber nicht als Station.
  const reachableSkills = sourceId => {
    const result = new Set()
    const queue = [...(adjacency.get(sourceId) ?? [])]
    const seen = new Set()

    while (queue.length > 0) {
      const id = queue.shift()

      if (seen.has(id) || id === sourceId) {
        continue
      }

      seen.add(id)

      if (skillMap.has(id)) {
        result.add(id)
        continue
      }

      queue.push(...(adjacency.get(id) ?? []))
    }

    return result
  }

  const childMap = new Map()

  for (const id of skillMap.keys()) {
    const children = reachableSkills(id)

    if (children.size > 0) {
      childMap.set(id, children)
    }
  }

  return childMap
}

/**
 * Hierarchie-Lauf: global Ebene für Ebene (Top-Down), innerhalb einer Ebene
 * in Leserichtung (oben → unten, links → rechts). Die Ebenen kommen aus den
 * in der Lern-Tour gewählten Verbindungstypen (Default: Voraussetzung,
 * Empfohlen, Möglichkeit). Mit Start-Node nur dessen Teilbaum.
 */
function buildLearningHierarchyQueue(startNodeId = null) {
  const skillMap = learningTourSkillMap()
  const childMap = learningTourChildMap(skillMap)
  const incoming = new Map([...skillMap.keys()].map(id => [id, 0]))

  for (const children of childMap.values()) {
    for (const id of children) {
      incoming.set(id, (incoming.get(id) ?? 0) + 1)
    }
  }

  // Ebene = längster Weg von einer Wurzel (Kahn, zyklensicher).
  const depth = new Map([...skillMap.keys()].map(id => [id, 0]))
  const queue = [...skillMap.keys()].filter(id => (incoming.get(id) ?? 0) === 0)

  for (let index = 0; index < queue.length; index++) {
    const id = queue[index]
    const nextDepth = (depth.get(id) ?? 0) + 1

    for (const childId of childMap.get(id) ?? []) {
      depth.set(childId, Math.max(depth.get(childId) ?? 0, nextDepth))
      incoming.set(childId, (incoming.get(childId) ?? 1) - 1)

      if ((incoming.get(childId) ?? 0) === 0) {
        queue.push(childId)
      }
    }
  }

  // Zyklische Reste erhalten die Tiefe ihrer Eltern (best effort).
  for (const id of skillMap.keys()) {
    if ((incoming.get(id) ?? 0) <= 0) {
      continue
    }

    let parentDepth = 0

    for (const [parentId, children] of childMap.entries()) {
      if (children.has(id)) {
        parentDepth = Math.max(parentDepth, (depth.get(parentId) ?? 0) + 1)
      }
    }

    depth.set(id, parentDepth)
  }

  let allowed = new Set(skillMap.keys())

  if (startNodeId && skillMap.has(startNodeId)) {
    allowed = new Set([startNodeId])

    const walk = [startNodeId]

    for (let index = 0; index < walk.length; index++) {
      for (const childId of childMap.get(walk[index]) ?? []) {
        if (!allowed.has(childId)) {
          allowed.add(childId)
          walk.push(childId)
        }
      }
    }
  }

  return [...allowed]
    .map(id => skillMap.get(id))
    .filter(Boolean)
    .sort(
      (a, b) =>
        ((depth.get(a.id) ?? 0) - (depth.get(b.id) ?? 0)) ||
        learningTourReadingOrder(a, b)
    )
}

function learningTourReadingOrder(a, b) {
  return (a.position.y - b.position.y) ||
    (a.position.x - b.position.x)
}

// Drei Tour-Modi: Hierarchie (Default) · Fokus · Shuffle.
function buildLearningTourQueue(mode, startNodeId = null) {
  if (mode === 'focus') {
    return learningTourCandidates()
      .filter(node => normalizeFocusTier(node.data?.focusTier) > 0)
      .sort(
        (a, b) =>
          (normalizeFocusTier(b.data?.focusTier) -
            normalizeFocusTier(a.data?.focusTier)) ||
          learningTourReadingOrder(a, b)
      )
  }

  if (mode === 'shuffle') {
    const shuffled = learningTourCandidates()

    for (let index = shuffled.length - 1; index > 0; index--) {
      const swap = Math.floor(Math.random() * (index + 1))
      const current = shuffled[index]

      shuffled[index] = shuffled[swap]
      shuffled[swap] = current
    }

    return shuffled
  }

  return buildLearningHierarchyQueue(startNodeId)
}

function clearLearningTourTimer() {
  if (learningTourTimer) {
    clearTimeout(learningTourTimer)
    learningTourTimer = null
  }
}

function scheduleLearningTourAdvance() {
  clearLearningTourTimer()

  const tour = learningTour.value

  if (!tour.active || !skillTreeSettingsStore.learningTourAuto) {
    return
  }

  const stepMs = Math.min(
    60000,
    Math.max(2000, Number(skillTreeSettingsStore.learningTourAutoMs) || 7000)
  )

  learningTourTimer = setTimeout(() => {
    if (!learningTour.value.active) {
      return
    }

    if (learningTour.value.index < learningTour.value.ids.length - 1) {
      goToLearningTourNode(learningTour.value.index + 1)
    }
  }, stepMs)
}

/**
 * Klappt willentliche Fold-Tags auf dem Weg zum Ziel-Skill auf, damit die
 * Automatik den Node wirklich sichtbar machen kann.
 */
function releaseLearningTourFolds(nodeId) {
  const next = new Set(selfCollapsedNodeIds.value)

  next.delete(nodeId)

  let cursor = primaryParentMap.value.get(nodeId)
  let guard = 0

  while (cursor && guard < 64) {
    next.delete(cursor)
    cursor = primaryParentMap.value.get(cursor)
    guard++
  }

  if (next.size !== selfCollapsedNodeIds.value.length) {
    selfCollapsedNodeIds.value = [...next]
  }
}

async function goToLearningTourNode(index) {
  const tour = learningTour.value

  if (!tour.active) {
    return
  }

  const id = tour.ids[index]
  const node = nodes.value.find(item => item.id === id)

  if (!node) {
    // Node inzwischen gelöscht/ausgeblendet: nächsten Eintrag versuchen.
    if (index + 1 < tour.ids.length) {
      return goToLearningTourNode(index + 1)
    }

    return
  }

  tour.index = index

  expandAncestorsOf(node.id)
  releaseLearningTourFolds(node.id)

  await nextTick()

  // Während des Aufklappens gestoppt/neu gestartet? Dann nicht mehr springen.
  if (!tour.active || learningTour.value !== tour) {
    return
  }

  cancelPendingTreeFit()

  learningTourNavigating = true

  try {
    handleNodeClick({node})
  } finally {
    learningTourNavigating = false
  }

  const zoom = Math.min(2, Math.max(1.05, getViewport().zoom || 1))

  setCenter(node.position.x, node.position.y, {
    zoom,
    duration: 420
  })

  scheduleLearningTourAdvance()
}

/**
 * Startpunkt der Hierarchie-Tour: genau ein ausgewählter, sichtbarer
 * Skill im aktuellen Tree. Sonst null → Start bei den Wurzeln.
 */
function singleSelectedTourStartId() {
  const selected = getSelectedNodes.value ?? []

  if (selected.length > 1) {
    return null
  }

  const node = selectedNode.value

  if (
    !node ||
    node.type !== 'skill' ||
    node.data?.embeddedTreeId ||
    hiddenNodeIds.value.has(node.id) ||
    String(node.id).startsWith('subtree-node:') ||
    !learningTourCandidates().some(candidate => candidate.id === node.id)
  ) {
    return null
  }

  return node.id
}

/**
 * Play-Klick der Lern-Tour:
 * - genau ein ausgewählter Skill MIT Unterknoten → Hierarchie startet
 *   direkt ab diesem Skill,
 * - sonst (oder während einer laufenden Tour) öffnet sich das Modi-Menü.
 */
function onLearningTourPlay() {
  if (learningTour.value.active) {
    learningTourMenuOpen.value = true
    return
  }

  const startNodeId = singleSelectedTourStartId()

  // `learningTourTopNode` verlangt bereits einen ausgewählten Skill mit
  // mindestens einem verbundenen Skill darunter.
  if (
    startNodeId &&
    learningTourTopNode.value?.id === startNodeId
  ) {
    learningTourMenuOpen.value = false
    startLearningTour('hierarchy', {startNodeId})
    return
  }

  learningTourMenuOpen.value = true
}

function startLearningTour(mode = 'hierarchy', options = {}) {
  clearLearningTourTimer()

  let startNodeId = options.startNodeId

  if (!startNodeId && mode === 'hierarchy') {
    startNodeId = singleSelectedTourStartId()
  }

  const queue = buildLearningTourQueue(mode, startNodeId)

  if (queue.length === 0) {
    const focusEmpty = mode === 'focus'
    const inlineIcon = path => (
      '<svg viewBox="0 0 24 24" width="14" height="14" ' +
      'style="vertical-align:-2px;margin-right:3px;fill:currentColor">' +
      `<path d="${path}"/></svg>`
    )

    Notify.create({
      type: focusEmpty ? 'warning' : 'info',
      html: focusEmpty,
      message: focusEmpty
        ? `Kein ${inlineIcon(mdiAxis)}Knoten in diesem ` +
          `${inlineIcon(mdiSitemapOutline)}Tree fokussiert`
        : 'Keine passenden Skills für diese Tour gefunden.',
      timeout: 2400
    })

    return
  }

  if (isEditMode.value) {
    isEditMode.value = false
  }

  detailEditMode.value = false

  learningTour.value = {
    active: true,
    mode,
    ids: queue.map(node => node.id),
    index: 0
  }

  goToLearningTourNode(0)
}

function learningTourStep(delta) {
  const tour = learningTour.value

  if (!tour.active) {
    return
  }

  const next = Math.min(
    tour.ids.length - 1,
    Math.max(0, tour.index + delta)
  )

  if (next !== tour.index) {
    goToLearningTourNode(next)
  }
}

function stopLearningTour() {
  clearLearningTourTimer()
  learningTour.value.active = false
}

/**
 * Autoplay-Einstellung (an/aus, Zeit pro Skill) aus der Tour-Leiste:
 * sofort anwenden, ohne die Tour neu zu starten.
 */
watch(
  () => [
    skillTreeSettingsStore.learningTourAuto,
    skillTreeSettingsStore.learningTourAutoMs
  ],
  () => {
    if (!learningTour.value.active) {
      return
    }

    if (skillTreeSettingsStore.learningTourAuto) {
      scheduleLearningTourAdvance()
    } else {
      clearLearningTourTimer()
    }
  }
)

watch(activeSkillTreeId, () => stopLearningTour())

// Handles wechseln mit dem Baum-Modus (links/rechts/center): Bounds neu messen.
watch(treeMode, () => {
  nextTick(() => updateNodeInternals())

  // Strategien hängen am Modus: ungültige Auswahl im offenen Layout-Menü ersetzen.
  const allowed = layoutStrategyOptions.value.map(option => option.value)

  if (!allowed.includes(pendingLayoutStrategy.value)) {
    pendingLayoutStrategy.value = treeMode.value === 'universe'
      ? 'universe-focus'
      : 'tree'
  }
})

// Mitwachsen: nach dem Zoom die Handle-Bounds neu messen, damit Kanten
// an den skalierten Node-Kanten bleiben (kurz entprellt).
let nodeGrowthRemeasureTimer = null

watch([viewportZoom, nodeGrowthScale], () => {
  if (!nodeGrowthEnabled.value) {
    return
  }

  clearTimeout(nodeGrowthRemeasureTimer)
  nodeGrowthRemeasureTimer = setTimeout(() => {
    updateNodeInternals()
  }, 120)
})
watch(isEditMode, value => {
  if (value) {
    stopLearningTour()
  }
})
watch(detailEditMode, value => {
  if (value) {
    stopLearningTour()
  }
})

/**
 * Reduziert eine bestehende (Mehrfach-)Auswahl auf genau `node` – auch wenn
 * gerade nur ein anderer Node selektiert war oder der View-Modus aktiv ist.
 * `multiSelectionActive` wird dabei kurz ausgesetzt, damit Vue Flow die
 * übrigen Nodes sicher abwählt.
 */
function collapseSelectionToNode (node) {
  if (!node?.id) {
    return
  }

  const selectedNodes = getSelectedNodes.value ?? []

  if (
    selectedNodes.length === 0 ||
    (selectedNodes.length === 1 && selectedNodes[0].id === node.id)
  ) {
    return
  }

  const previousMultiState = multiSelectionActive.value

  multiSelectionActive.value = false
  addSelectedNodes([node])
  multiSelectionActive.value = previousMultiState
}

/**
 * Leerer Canvas-Klick: Detail-Auswahl und Mehrfachauswahl immer auflösen
 * (auch wenn Vue Flow den Pane-Klick in Sonderfällen nicht auswertet).
 */
function handleCanvasEmptyClickCapture (event) {
  const pointerDown = canvasPointerDown

  canvasPointerDown = null

  if (
    event?.defaultPrevented ||
    event?.button !== 0 ||
    event?.ctrlKey ||
    event?.metaKey
  ) {
    return
  }

  // Nach Drag/Pan/Auswahlbox (Bewegung über Klick-Toleranz) nicht als
  // Leer-Klick werten; der normale Klick mit Jitter bleibt erlaubt.
  if (
    pointerDown &&
    Math.hypot(
      (event.clientX ?? pointerDown.x) - pointerDown.x,
      (event.clientY ?? pointerDown.y) - pointerDown.y
    ) > CLICK_TOLERANCE_PX
  ) {
    return
  }

  const target = event.target

  if (!(target instanceof Element) || !target.closest('.vue-flow__pane')) {
    return
  }

  if (target.closest(
    '.vue-flow__node, .vue-flow__edge, .vue-flow__handle, ' +
    '.vue-flow__controls, .vue-flow__panel, .vue-flow__minimap, ' +
    '.q-menu, .q-dialog, .skill-detail-panel, .skill-tree-toolbar, ' +
    '.skill-edge-bubble, .skill-tree-quick-sliders, .skill-learn-bar'
  )) {
    return
  }

  clearNodeSelection()
  onPaneClick()
}

function onPaneClick() {
  stopLearningTour()

  clearNodeSelection()
  selectedNode.value = null
  zoomFocusNodeId.value = null
  detailEditMode.value = false
  activeSkillVideoId.value = null
  showContentSettings.value = false
  mobileSheetHeight.value = 55
  hoveredNodeId.value = null
}

// Hover-Fokus für sehr dezente "Verwandt"-Kanten.
function handleNodeMouseEnter({node}) {
  hoveredNodeId.value = node?.id ?? null
}

function handleNodeMouseLeave({node}) {
  if (hoveredNodeId.value === (node?.id ?? null)) {
    hoveredNodeId.value = null
  }
}

/**
 * Hebt die Mehrfachauswahl auf (Nodes bleiben sonst in Vue Flow markiert,
 * auch wenn z. B. der Edit-Modus verlassen wird).
 */
function clearNodeSelection() {
  const selected = getSelectedNodes.value

  if (selected.length) {
    removeSelectedNodes(selected)
  }
}

function openSkillVideo(videoId) {
  activeSkillVideoId.value = videoId
}

// region SKILL TRACKING

// Detail-Panel-Balken: kurzer Schub, wenn die getrackte Achse steigt.
const barBumps = ref({mastery: false, xp: false})
const barBumpTimers = {mastery: null, xp: null}

/**
 * Startet die Bounce-Animation eines Balkens neu (Klasse kurz aus/an).
 *
 * @param {'mastery'|'xp'} axis
 */
function pulseBar(axis) {
  if (!(axis in barBumps.value)) {
    return
  }

  barBumps.value[axis] = false

  requestAnimationFrame(() => {
    barBumps.value[axis] = true

    clearTimeout(barBumpTimers[axis])
    barBumpTimers[axis] = setTimeout(() => {
      barBumps.value[axis] = false
    }, 560)
  })
}

/**
 * Die Seite arbeitet mit einer lokalen Kopie der Tree-Nodes; das Tracking
 * bucht im Store. Ohne diesen Abgleich blieben Detail-Panel und Node bis
 * zum Neuladen auf dem alten Stand.
 *
 * @param {{treeId: string, nodeId: string}} skillRef
 * @param {{mastery: number, xp: number, state: string|null}} skill
 */
function applyTrackedSkillValues(skillRef, skill) {
  if (!skillRef?.nodeId || !skill) {
    return
  }

  const local = nodes.value.find(node => node.id === skillRef.nodeId)

  if (local?.data) {
    const masteryBefore = Number(local.data.mastery) || 0
    const xpBefore = Number(local.data.xp) || 0

    local.data.mastery = skill.mastery
    local.data.xp = skill.xp

    if (skill.state) {
      local.data.state = skill.state
    }

    if (skill.mastery > masteryBefore) {
      pulseBar('mastery')
    }

    if (skill.xp > xpBefore) {
      pulseBar('xp')
    }
  }

  if (selectedNode.value?.id === skillRef.nodeId) {
    selectedNode.value.data = {
      ...selectedNode.value.data,
      mastery: skill.mastery,
      xp: skill.xp,
      ...(skill.state ? {state: skill.state} : {})
    }
  }

  syncNodeHistoryBaselineToSelection()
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

function formatWeight(value) {
  const number = Number(value)

  if (!Number.isFinite(number)) {
    return ''
  }

  return number.toLocaleString('de-DE', {
    maximumFractionDigits: 2
  })
}

function formatEntryWeight(entry) {
  if (!entry || entry.weight == null) {
    return ''
  }

  const value = formatWeight(entry.weight)
  const min = Number(entry.weightMin)
  const max = Number(entry.weightMax)
  const varied =
    Number.isFinite(min) &&
    Number.isFinite(max) &&
    min !== max

  return `${varied ? 'Ø ' : ''}${value}`
}

// endregion SKILL TRACKING

/**
 * Cache für `resolveSkillVideo()`.
 *
 * Die Funktion wird direkt im Template aufgerufen (Player + Offline-Icon).
 * Ohne Cache entsteht bei jedem Render ein neues Objekt, was den Player
 * (Identitäts-Vergleich) zum Neuladen bringt. Der Eintrag wird ungültig,
 * sobald der gefundene Store-/Seed-Eintrag selbst ersetzt wird.
 */
const resolvedVideoCache = new Map()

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

  // 1b. Alte IDs zusammengeführter Duplikate (Dedupe im Library-Store)
  if (!libraryVideo) {
    libraryVideo = videoLibraryStore.videos.find(
      video =>
        Array.isArray(video.legacyIds) &&
        video.legacyIds.includes(videoKey)
    )
  }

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

  const source = libraryVideo ?? null
  const youtubeId = source
    ? (source.youtubeId || extractYouTubeId(videoKey) || videoKey)
    : extractYouTubeId(videoKey)

  const cached = resolvedVideoCache.get(videoKey)

  if (cached && cached.source === source && cached.youtubeId === youtubeId) {
    return cached.video
  }

  let video = null

  if (source) {
    video = {
      ...source,
      youtubeId
    }
  } else {
    console.warn(
      `[Skilltree] Video nicht in der Video-Library gefunden: ${videoKey}`
    )

    if (youtubeId) {
      video = {
        id: videoKey,
        youtubeId
      }
    }
  }

  if (!video) {
    return null
  }

  resolvedVideoCache.set(videoKey, {source, youtubeId, video})

  return video
}

function isTrackVideoPanelOpen(block) {
  return trackVideoPanelBlockId.value === block?.id
}

/**
 * Cacht die echte Videolänge am Block. Reine YouTube-IDs haben keine
 * Metadaten; nach dem ersten Abspielen steht die Länge für XP/Mastery
 * und die Statistik bereit.
 */
function handleSkillVideoProgress(block, {duration} = {}) {
  const seconds = Number(duration)

  if (!block || !Number.isFinite(seconds) || seconds <= 0) {
    return
  }

  const rounded = Math.round(seconds)

  if (Math.abs((Number(block.duration) || 0) - rounded) < 1) {
    return
  }

  block.duration = rounded
}

function defaultTrackVideoCategory(video) {
  const category = video?.category

  return videoCategories.includes(category)
    ? category
    : DEFAULT_TRAINING_CATEGORY
}

function openTrackVideoPanel(block) {
  const video = resolveSkillVideo(block?.videoId || block?.youtubeId)

  if (!video) {
    Notify.create({
      type: 'warning',
      message: 'Kein Video zum Tracken gefunden.'
    })

    return
  }

  trackVideoPanelBlockId.value = block.id
  trackVideoCategory.value = block?.category ??
    defaultTrackVideoCategory(video)
  trackVideoTrainingType.value = block?.trainingType === 'knowledge'
    ? 'knowledge'
    : 'follow'
}

function openTrackProgressForVideo(block) {
  const video = resolveSkillVideo(block?.videoId || block?.youtubeId)

  if (!video || !skillProgressDialog.value) {
    Notify.create({
      type: 'warning',
      message: 'Kein Video zum Tracken gefunden.'
    })

    return
  }

  const duration = Number(video.duration) ||
    Number(block?.duration) ||
    null

  // Gleiches Menü wie im Training-Bereich: Duration vorbelegt mit der
  // Videolänge, Bereich aus dem Block (Wissen/Workout). „Loggen“ drückt
  // der Nutzer weiterhin selbst.
  skillProgressDialog.value.openWithPreset({
    kind: 'duration',
    domain: block?.trainingType === 'knowledge' ? 'knowledge' : 'workout',
    minutes: videoMinutes(duration),
    estimatedMinutes: !duration,
    category: block?.category ?? defaultTrackVideoCategory(video)
  })
}

function closeTrackVideoPanel() {
  trackVideoPanelBlockId.value = null
}

function submitTrackVideo(block, event) {
  const video = resolveSkillVideo(block?.videoId || block?.youtubeId)
  const trainingType = trackVideoTrainingType.value === 'knowledge'
    ? 'knowledge'
    : 'follow'
  // Wissen hat keine Workout-Kategorie.
  const category = trainingType === 'knowledge'
    ? null
    : trackVideoCategory.value

  if (!video || (trainingType !== 'knowledge' && !category)) {
    return
  }

  // Auswahl am Block merken: nächstes Mal ist sie vorbelegt.
  if (category) {
    block.category = category
  }
  block.trainingType = trainingType

  trackSkillVideo(video, {
    category,
    trainingType,
    block,
    point: pointFromEvent(event)
  })
  closeTrackVideoPanel()
}

/**
 * Video-Tracking über denselben Kern wie das Log-Menü. Dadurch gelten
 * identische Raten, Berechtigungen und Rückmeldungen (inkl. Animation).
 *
 * @param {Object} video
 * @param {Object} [options]
 * @param {string} [options.category]
 * @param {'follow'|'knowledge'} [options.trainingType]
 * @param {Object} [options.block] Content-Block (Dauer-Fallback)
 * @param {{x: number, y: number}|null} [options.point] Button-Mittelpunkt
 */
function trackSkillVideo(video, options = {}) {
  if (!video) {
    Notify.create({
      type: 'warning',
      message: 'Kein Video zum Tracken gefunden.'
    })
    return
  }

  const trainingType = options.trainingType === 'knowledge'
    ? 'knowledge'
    : 'follow'
  const duration = Number(video.duration) ||
    Number(options.block?.duration) ||
    null
  // Fortschritt nur auf echte Skill-Nodes buchen – nicht auf dem gerade
  // geöffneten Text-/Inhalts-/Header-Node, über den das Video getrackt wurde.
  const skillRef = selectedNode.value?.type === 'skill'
    ? {
      treeId: loadedTreeId.value ?? activeSkillTreeId.value,
      nodeId: selectedNode.value.id
    }
    : null

  const result = trackSkillProgress({
    kind: 'video',
    video,
    usage: trainingType,
    category: options.category,
    skillRef,
    duration
  })

  applyTrackedSkillValues(skillRef, result.skill)
  announce({
    result,
    point: options.point ?? null,
    displays: {
      mastery: selectedMasteryDisplay.value,
      xp: selectedXpDisplay.value
    }
  })

  const videoTitle = video.name && video.name !== '-' ? video.name : (video.originalTitle && video.originalTitle !== '-' ? video.originalTitle : 'Video')
  const category = options.category || video.category
  const reward = result.rewards.mastery > 0
    ? ` · +${result.rewards.mastery} Mastery`
    : (result.rewards.xp > 0 ? ` · +${result.rewards.xp} XP` : '')
  const label = trainingType === 'knowledge' ? 'Wissen' : 'Workout'

  Notify.create({
    type: 'positive',
    message: `${videoTitle} als ${label}${category ? ` (${category})` : ''} getrackt${reward}.`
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

// ±-Buttons: bewusst grobe Stufen. Vue Flow zoomt pro Klick nur um 1,2 -
// bei großen Trees braucht man damit viele Klicks, um die Ansicht zu
// wechseln. ×2 / ÷2 ist ein Sprung in eine klar andere Ansicht.
const ZOOM_STEP_FACTOR = 2

const zoomInDisabled = computed(
  () => viewportZoom.value >= maxZoom - 0.001
)

const zoomOutDisabled = computed(
  () => viewportZoom.value <= minZoom + 0.001
)

/**
 * Zoomt um eine feste Stufe relativ zum aktuellen Zoom.
 * @param {1|-1} direction 1 = verdoppeln, -1 = halbieren
 */
function stepZoom(direction) {
  const current = getViewport().zoom || 1
  const factor = direction > 0 ? ZOOM_STEP_FACTOR : 1 / ZOOM_STEP_FACTOR
  const target = Math.min(maxZoom, Math.max(minZoom, current * factor))

  if (Math.abs(target - current) < 0.001) {
    return
  }

  // Kurze Animation: Der Sprung bleibt nachvollziehbar, und die
  // Pan/Zoom-Pausen (Endlos-Effekte) greifen wie bei Wheel-Zoom.
  // 160 ms = dieselbe Fensterbreite wie der Zoom-Interaktions-Lock.
  startZoomInteraction()
  zoomTo(target, {duration: 160})
}

/*
 * Zoom-Slider (vertikal): logarithmisch, damit der Bereich um 100 %
 * (0,2–8 ist linear viel zu grob) fein genug bleibt. 0 = minZoom,
 * 100 = maxZoom.
 */
const ZOOM_SLIDER_MAX = 100

const zoomSliderValue = computed({
  get: () => {
    const zoom = Math.max(
      minZoom,
      Math.min(maxZoom, Number(viewportZoom.value) || 1)
    )
    const ratio = Math.log(zoom / minZoom) / Math.log(maxZoom / minZoom)

    return Math.round(Math.max(0, Math.min(1, ratio)) * ZOOM_SLIDER_MAX)
  },
  set: value => {
    const ratio = Math.max(
      0,
      Math.min(1, Number(value) / ZOOM_SLIDER_MAX)
    )
    const target = Math.min(
      maxZoom,
      Math.max(minZoom, minZoom * Math.pow(maxZoom / minZoom, ratio))
    )

    if (Math.abs(target - (viewportZoom.value || 1)) < 0.001) {
      return
    }

    zoomTo(target, {duration: 0})
  }
})

/**
 * Doppelklick/-tap auf der LEEREN Canvas-Fläche zoomt herein. Vue Flows
 * eingebauter Double-Click-Zoom ist abgeschaltet, damit er nicht bei
 * Nodes und Overlay-Buttons (z. B. dem Einklapp-Chevron) auslöst.
 * Nodes, Kanten, Toolbar, Menüs, Buttons und Eingaben sind ausgenommen.
 */
function handleCanvasDoubleClick(event) {
  const target = event.target

  if (!(target instanceof Element)) {
    return
  }

  // Nur echter Canvas-Hintergrund zoomt: Panels, Toolbar, Menüs, Dialoge
  // und Overlays liegen außerhalb der Vue-Flow-Pane.
  if (!target.closest('.vue-flow__pane')) {
    return
  }

  if (target.closest(
    '.vue-flow__node, .vue-flow__edge, .vue-flow__controls, ' +
    '.skill-tree-toolbar, .skill-edge-bubble, .skill-detail-panel, ' +
    '.skill-tree-quick-sliders, .skill-learn-bar, .q-menu, .q-dialog, ' +
    '.q-btn, button, a, input, textarea, select, [role="button"]'
  )) {
    return
  }

  const viewport = getViewport()
  const current = viewport.zoom || 1
  const next = Math.min(maxZoom, current * 1.5)

  if (next <= current + 0.001) {
    return
  }

  event.preventDefault()

  const rect = event.currentTarget.getBoundingClientRect()
  const x = event.clientX - rect.left
  const y = event.clientY - rect.top
  const flowX = (x - viewport.x) / current
  const flowY = (y - viewport.y) / current

  startZoomInteraction()
  setViewport({
    x: x - flowX * next,
    y: y - flowY * next,
    zoom: next
  })
}

function handlePinchZoom(event) {
  // Im Bild-Verschieben-Modus gehört das Mausrad/Pinch dem Bild, nicht
  // dem Canvas. (Capture-Listener läuft vor dem Handler am Node.)
  if (event.target?.closest?.('.skill-node__image-drag-layer')) {
    return
  }

  // Video im Vollbild: dort bleibt das Mausrad beim Player.
  if (event.target?.closest?.('.video-container--fullscreen')) {
    return
  }

  startZoomInteraction()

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
    // Seed-Einträge behalten ihren Node-Typ (header, class, text, …).
    type: normalizeNodeType(skill.type),
    position: {
      ...skill.position
    },
    data: {
      ...skill
    }
  }))
}

function createEdges(connections) {
  return normalizeEdges(
    connections.map(connection => ({
      id: connection.id,
      type: 'skill',
      source: connection.source,
      target: connection.target,
      data: {
        type: connection.type
      }
    }))
  )
}

/*
 * Pfeilspitzen an Verbindungen
 *
 * Standardmäßig aus – die Option im Settings-Menü schaltet sie ein.
 * Die Marker werden hier nur an-/abgeschaltet; die Farbe setzt flowEdges
 * pro Kante aus dem Ziel-Status (Rarity/Mastered/Grau) – dieselbe Farbe
 * wie die Linie.
 *
 * Sie werden beim Laden normalisiert: Ältere oder migrierte Stände
 * (z. B. Strength) enthalten kein `markerEnd`, weil sie nicht über
 * createEdges, sondern über die Store-Migrationen entstanden sind.
 */
function withEdgeMarker(edge) {
  if (!skillTreeSettingsStore.connectionArrows) {
    if (edge.markerEnd === undefined) {
      return edge
    }

    // Bewusst `undefined` statt Löschen: Vue Flow merged Edge-Props per
    // Object.assign in bestehende Objekte. Ein fehlender Key würde den
    // alten Marker stehen lassen, `undefined` überschreibt ihn.
    return {
      ...edge,
      markerEnd: undefined
    }
  }

  return edge
}

/*
 * Kanten-Anker
 *
 * Alle Kanten hängen an den unsichtbaren 0×0-Ankern der Nodes. Nur so
 * enden sie in jedem Modus exakt auf der Node-Kante – unabhängig davon,
 * wo die sichtbaren Greifpunkte im Edit-Modus sitzen.
 */
const EDGE_SOURCE_HANDLE = 'anchor-bottom'
const EDGE_TARGET_HANDLE = 'anchor-top'

function withEdgeAnchors(edge) {
  if (
    edge.sourceHandle === EDGE_SOURCE_HANDLE &&
    edge.targetHandle === EDGE_TARGET_HANDLE
  ) {
    return edge
  }

  return {
    ...edge,
    sourceHandle: EDGE_SOURCE_HANDLE,
    targetHandle: EDGE_TARGET_HANDLE
  }
}

function normalizeEdges(edgeList) {
  return (edgeList ?? []).map(edge => {
    const normalized = withEdgeMarker(withEdgeAnchors(edge))

    // Sicherheitsnetz: Altdaten/Importe dürfen keine Prerequisite-Kante
    // an Referenzkarten, Sub-Trees oder External Links enthalten.
    if (
      (isVisualOnlyEndpoint(edge.source) ||
        isVisualOnlyEndpoint(edge.target)) &&
      normalized.data?.type === 'prerequisite'
    ) {
      return {
        ...normalized,
        data: {
          ...normalized.data,
          type: 'related'
        }
      }
    }

    return normalized
  })
}

// region KANTEN-BEARBEITUNG (Edit-Modus)

const edgeTypeOptions = computed(() => [
  {value: 'prerequisite', code: 'V1', label: t('SkillTree.edgeTypes.prerequisite')},
  {value: 'recommended', code: 'V2', label: t('SkillTree.edgeTypes.recommended')},
  {
    value: 'possibility',
    code: 'V3',
    label: t('SkillTree.edgeTypes.possibility'),
    hint: 'Neutraler Weg – kein Muss, keine Empfehlung.'
  },
  {
    value: 'related',
    code: 'V4',
    label: t('SkillTree.edgeTypes.related'),
    hint: 'Nur assoziativ – sehr dezent.'
  }
])

const defaultEdgeTypeLabel = computed(
  () => edgeTypeOptions.value.find(
    option => option.value === skillTreeSettingsStore.defaultEdgeType
  )?.label ?? t('SkillTree.edgeTypes.related')
)

const defaultEdgeTypeCode = computed(
  () => edgeTypeOptions.value.find(
    option => option.value === skillTreeSettingsStore.defaultEdgeType
  )?.code ?? ''
)

// region KOLLEKTIVES KANTEN-UMWANDELN (Auswahlmodus)

const selectedBulkNodeCount = computed(
  () => (getSelectedNodes.value ?? []).length
)

// Nur Verbindungen, deren BEIDE Enden markiert sind.
const selectedBulkEdges = computed(() => {
  const selected = getSelectedNodes.value ?? []

  if (selected.length < 2) {
    return []
  }

  const ids = new Set(selected.map(node => node.id))

  return edges.value.filter(
    edge => ids.has(edge.source) && ids.has(edge.target)
  )
})

// Alle Verbindungen der Auswahl haben denselben Typ? Dann markiert das
// Menü die passende Zeile mit einem Haken.
const selectedBulkCommonType = computed(() => {
  const types = new Set(
    selectedBulkEdges.value.map(edge => edge.data?.type ?? 'related')
  )

  return types.size === 1 ? [...types][0] : null
})

const selectedBulkNodeIdSet = computed(
  () => new Set((getSelectedNodes.value ?? []).map(node => node.id))
)

/*
 * „Verbindungen lösen“: vier Sichten auf die Kanten der Auswahl.
 * Karten/Frames (Composition) bleiben ausgenommen – sie gehören zum
 * Layout, nicht zur Verkabelung.
 */
const bulkEdgeBuckets = computed(() => {
  const ids = selectedBulkNodeIdSet.value

  if (!ids.size) {
    return {incoming: [], outgoing: [], internal: [], both: []}
  }

  const relevant = edges.value.filter(
    edge => !isSubtreeEndpoint(edge.source) && !isSubtreeEndpoint(edge.target)
  )
  const incoming = relevant.filter(
    edge => ids.has(edge.target) && !ids.has(edge.source)
  )
  const outgoing = relevant.filter(
    edge => ids.has(edge.source) && !ids.has(edge.target)
  )
  const internal = relevant.filter(
    edge => ids.has(edge.source) && ids.has(edge.target)
  )

  return {
    incoming,
    outgoing,
    internal,
    both: [...incoming, ...outgoing, ...internal]
  }
})

const bulkResolveActions = [
  {
    kind: 'incoming',
    label: 'Eingehend lösen',
    scope: 'eingehend',
    icon: 'mdi-arrow-down-bold-box-outline'
  },
  {
    kind: 'outgoing',
    label: 'Ausgehend lösen',
    scope: 'ausgehend',
    icon: 'mdi-arrow-up-bold-box-outline'
  },
  {
    kind: 'both',
    label: 'Alle an der Auswahl lösen',
    scope: 'alle an der Auswahl',
    icon: 'mdi-link-variant-off'
  },
  {
    kind: 'internal',
    label: 'Nur innerhalb der Auswahl',
    scope: 'nur innerhalb der Auswahl',
    icon: 'mdi-content-cut'
  }
]

const bulkEdgeResolve = ref({open: false, kind: '', count: 0, scope: ''})

function requestBulkEdgeResolve(kind) {
  const list = bulkEdgeBuckets.value[kind] ?? []

  if (!isEditMode.value || !isSelectionMode.value || !list.length) {
    return
  }

  const action = bulkResolveActions.find(item => item.kind === kind)

  bulkEdgeResolve.value = {
    open: true,
    kind,
    count: list.length,
    scope: action?.scope ?? ''
  }
}

function confirmBulkEdgeResolve() {
  const {kind} = bulkEdgeResolve.value
  const list = bulkEdgeBuckets.value[kind] ?? []

  bulkEdgeResolve.value.open = false

  if (!isEditMode.value || !list.length) {
    return
  }

  const removedIds = new Set(list.map(edge => edge.id))
  const previousEdges = list.map(edge => ({...edge}))
  // Nur die betroffenen Override-Einträge sichern, damit ein späteres
  // Undo keine anderen, danach geänderten Kanten zurücksetzt.
  const previousOverrides = {}

  for (const edge of list) {
    previousOverrides[edge.id] = edgeOverrides.value[edge.id]
      ? JSON.parse(JSON.stringify(edgeOverrides.value[edge.id]))
      : null
  }

  setCanvasHistoryLabel('Verbindungen lösen')
  edges.value = edges.value.filter(edge => !removedIds.has(edge.id))

  const overrides = {...edgeOverrides.value}

  for (const edge of list) {
    overrides[edge.id] = {
      ...(overrides[edge.id] ?? {}),
      hidden: true
    }
  }

  edgeOverrides.value = overrides
  hoveredEdge.value = null

  updateSkillAvailability()
  commitCanvasHistory('Verbindungen lösen')

  Notify.create({
    message: `${list.length} Verbindung${list.length === 1 ? '' : 'en'} gelöst.`,
    color: 'dark',
    timeout: 6000,
    actions: [{
      label: 'Rückgängig',
      color: 'white',
      handler: () => {
        const existing = new Set(edges.value.map(edge => edge.id))

        edges.value = [
          ...edges.value,
          ...previousEdges.filter(edge => !existing.has(edge.id))
        ]

        // Nur die betroffenen Override-Einträge zurücksetzen.
        const overrides = {...edgeOverrides.value}

        for (const edge of list) {
          const previous = previousOverrides[edge.id]

          if (previous) {
            overrides[edge.id] = previous
          } else {
            delete overrides[edge.id]
          }
        }

        edgeOverrides.value = overrides

        updateSkillAvailability()
        setCanvasHistoryLabel('Verbindungen wiederherstellen')
        canvasHistoryDirty = true
        commitCanvasHistory('Verbindungen wiederherstellen')
      }
    }]
  })
}

/**
 * Wandelt alle übergebenen Verbindungen auf `type` um.
 *
 * - Prerequisite wird pro Kante geprüft (Zyklen, Karten/Frames/External
 *   Links, Links/360°) und ggf. übersprungen; die Prüfung sieht bereits
 *   umgestellte Kanten, weil `edges.value` schrittweise aktualisiert wird.
 * - Alles andere (Empfohlen/Möglichkeit/Verwandt) wird ohne Prüfung gesetzt.
 */
function convertEdgesToType (sourceEdges, type) {
  const candidates = (sourceEdges ?? []).filter(
    edge => edge && edge.data?.type !== type
  )

  if (candidates.length === 0) {
    Notify.create({
      message: 'Alle Verbindungen der Auswahl haben bereits diesen Typ.',
      color: 'info'
    })

    return
  }

  let converted = 0
  let skippedVisual = 0
  let skippedCross = 0
  let skippedCycle = 0

  setCanvasHistoryLabel('Verbindungen umwandeln')

  for (const edge of candidates) {
    if (
      type === 'prerequisite' &&
      (isVisualOnlyEndpoint(edge.source) ||
        isVisualOnlyEndpoint(edge.target))
    ) {
      skippedVisual++
      continue
    }

    if (
      type === 'prerequisite' &&
      (treeMode.value === 'universe' ||
        ['left', 'right', 'center'].includes(edge.data?.sourceSide) ||
        ['left', 'right', 'center'].includes(edge.data?.targetSide))
    ) {
      skippedCross++
      continue
    }

    if (
      type === 'prerequisite' &&
      wouldCreatePrerequisiteCycle(edge.id, edge)
    ) {
      skippedCycle++
      continue
    }

    edges.value = edges.value.map(item =>
      item.id === edge.id
        ? {...item, data: {...item.data, type}}
        : item
    )

    edgeOverrides.value = {
      ...edgeOverrides.value,
      [edge.id]: {
        ...(edgeOverrides.value[edge.id] ?? {}),
        type
      }
    }

    converted++
  }

  if (type === 'prerequisite' && converted > 0) {
    updateSkillAvailability()
  }

  if (converted > 0) {
    commitCanvasHistory('Verbindungen umwandeln')
  }

  const label = edgeTypeOptions.value.find(
    option => option.value === type
  )?.label ?? type

  const parts = []

  if (converted > 0) {
    parts.push(
      `${converted} Verbindung${converted === 1 ? '' : 'en'} ` +
      `auf „${label}“ umgestellt.`
    )
  }

  if (skippedVisual > 0) {
    const prerequisiteLabel = edgeTypeOptions.value.find(
      option => option.value === 'prerequisite'
    )?.label ?? t('SkillTree.edgeTypes.prerequisite')

    parts.push(
      `${skippedVisual} ohne ${prerequisiteLabel} (Karten/Links) übersprungen.`
    )
  }

  if (skippedCross > 0) {
    const prerequisiteLabel = edgeTypeOptions.value.find(
      option => option.value === 'prerequisite'
    )?.label ?? t('SkillTree.edgeTypes.prerequisite')

    parts.push(
      `${skippedCross} ohne ${prerequisiteLabel} (Links/360°) übersprungen.`
    )
  }

  if (skippedCycle > 0) {
    parts.push(
      `${skippedCycle} würde${skippedCycle === 1 ? '' : 'n'} einen Zyklus erzeugen.`
    )
  }

  Notify.create({
    message: parts.join(' ') || 'Keine Änderung möglich.',
    color: converted > 0 ? 'positive' : 'warning'
  })
}

/**
 * Wandelt alle Verbindungen innerhalb der aktuellen Auswahl auf `type` um.
 */
function convertSelectedEdges (type) {
  if (!isEditMode.value) {
    return
  }

  convertEdgesToType(selectedBulkEdges.value, type)
}

// endregion


// Kleine Bubble an der Verbindung: {id, x, y} in Viewport-Koordinaten.
const hoveredEdge = ref(null)
let edgeBubbleHideTimer = null
let isEdgeMenuOpen = false

// Checkbox im Kanten-Menü: nur bei mehreren markierten Nodes sichtbar und
// standardmäßig aus; ein Kantentyp-Klick wandelt dann alle Verbindungen der
// Auswahl (plus die angeklickte Kante) gemeinsam um.
const applyEdgeTypeToSelection = ref(false)
const edgeTypeSelectionOptionVisible = computed(() =>
  isEditMode.value &&
  selectedBulkNodeCount.value >= 2 &&
  selectedBulkEdges.value.length > 0
)

watch(edgeTypeSelectionOptionVisible, visible => {
  if (!visible) {
    applyEdgeTypeToSelection.value = false
  }
})

// Beim Zoomen die sichtbare Bubble mit derselben Regel nachziehen, damit
// sie nicht nur beim ersten Hover korrekt groß ist. Bei offenem Menü bleibt
// die Bubble samt Anker eingefroren.
watch(viewportZoom, zoom => {
  if (!hoveredEdge.value || isEdgeMenuOpen) {
    return
  }

  const scale = menuScaleForZoom(zoom)

  hoveredEdge.value = {
    ...hoveredEdge.value,
    size: Math.round(MENU_BUTTON_BASE_SIZE * scale * zoom),
    iconSize: Math.round(MENU_BUTTON_ICON_SIZE * scale * zoom)
  }
})

const hoveredEdgeType = computed(() => {
  const id = hoveredEdge.value?.id

  if (!id) {
    return ''
  }

  return edges.value.find(edge => edge.id === id)?.data?.type ?? ''
})

// Referenzkarten/Sub-Trees sind reine Verknüpfungen: nur „Empfohlen“ und
// „Verwandt“ sind erlaubt, kein Prerequisite/State-Pass-Through.
const hoveredEdgeBlocksPrerequisite = computed(() => {
  const id = hoveredEdge.value?.id

  if (!id) {
    return false
  }

  const edge = edges.value.find(item => item.id === id)

  if (!edge) {
    return false
  }

  // Referenzkarten/Sub-Trees: reine Verknüpfung.
  if (isVisualOnlyEndpoint(edge.source) || isVisualOnlyEndpoint(edge.target)) {
    return true
  }

  // Universe: alles nur Verbindung.
  if (treeMode.value === 'universe') {
    return true
  }

  // 4 Himmelsrichtungen: Kanten an links/rechts sind keine Voraussetzung.
  if (treeMode.value === 'compass') {
    return ['left', 'right', 'center'].includes(edge.data?.sourceSide) ||
      ['left', 'right', 'center'].includes(edge.data?.targetSide)
  }

  return false
})

const hoveredEdgeTypeOptions = computed(() =>
  hoveredEdgeBlocksPrerequisite.value
    ? edgeTypeOptions.value.filter(option => option.value !== 'prerequisite')
    : edgeTypeOptions.value
)

function showEdgeBubble (id, x, y) {
  if (!isEditMode.value || isEdgeMenuOpen) {
    return
  }

  // Die Node-Menü-Buttons liegen im gezoomten Canvas und skalieren mit.
  // Die Bubble liegt im Screen-Space - deshalb hier dieselbe Skalierung
  // anwenden, damit beide Buttons gleich groß wirken.
  const zoom = getViewport().zoom || 1
  const scale = menuScaleForZoom(zoom)

  clearTimeout(edgeBubbleHideTimer)
  hoveredEdge.value = {
    id,
    // Exakt der Punkt auf der Linie (von nearestPointOnEdge) – der Button
    // sitzt mittig darauf, ohne Versatz.
    x,
    y,
    size: Math.round(MENU_BUTTON_BASE_SIZE * scale * zoom),
    iconSize: Math.round(MENU_BUTTON_ICON_SIZE * scale * zoom)
  }
}

function cancelEdgeBubbleHide () {
  clearTimeout(edgeBubbleHideTimer)
}

function scheduleEdgeBubbleHide () {
  if (isEdgeMenuOpen) {
    return
  }

  clearTimeout(edgeBubbleHideTimer)

  edgeBubbleHideTimer = setTimeout(() => {
    if (!isEdgeMenuOpen) {
      hoveredEdge.value = null
    }
  }, 220)
}

function onEdgeMenuShow () {
  isEdgeMenuOpen = true
  pendingEdgePoint = null
  pendingEdgeOverBubble = false

  if (edgeHoverFrame) {
    cancelAnimationFrame(edgeHoverFrame)
    edgeHoverFrame = 0
  }

  cancelEdgeBubbleHide()
}

function onEdgeMenuHide () {
  isEdgeMenuOpen = false
  applyEdgeTypeToSelection.value = false
  scheduleEdgeBubbleHide()
}

// Höherrangige Verbindungen gewinnen, wenn mehrere Kanten unter dem Zeiger
// liegen (überlappende Linien). Reihenfolge siehe AI-README §9.3.
const EDGE_TYPE_PRIORITY = {
  prerequisite: 4,
  recommended: 3,
  possibility: 2,
  related: 1
}

function edgeTypePriority(edgeId) {
  const edge = edges.value.find(item => item.id === edgeId)

  return EDGE_TYPE_PRIORITY[edge?.data?.type] ?? 0
}

let edgeHoverFrame = 0
let pendingEdgePoint = null
let pendingEdgeOverBubble = false

/**
 * Nächstgelegener Punkt einer Kante zum Zeiger, in Bildschirm-Koordinaten.
 * Damit sitzt die Bubble exakt auf der Linie (nicht daneben/darüber).
 *
 * @param {Element} edgeEl `.vue-flow__edge`-Element
 * @param {number} clientX
 * @param {number} clientY
 * @returns {{x: number, y: number}|null}
 */
function nearestPointOnEdge(edgeEl, clientX, clientY) {
  const path = edgeEl?.querySelector('.vue-flow__edge-path')

  if (!path) {
    return null
  }

  const ctm = path.getScreenCTM()
  const total = path.getTotalLength?.() ?? 0

  if (!ctm || !Number.isFinite(total) || total <= 0) {
    return null
  }

  const toScreen = point => ({
    x: point.x * ctm.a + point.y * ctm.c + ctm.e,
    y: point.x * ctm.b + point.y * ctm.d + ctm.f
  })

  // Grob abtasten und im Umfeld des besten Treffers fein nachziehen.
  const steps = 64
  const stepLength = total / steps
  let best = null

  for (let index = 0; index <= steps; index += 1) {
    const length = stepLength * index
    const point = toScreen(path.getPointAtLength(length))
    const distance = Math.hypot(point.x - clientX, point.y - clientY)

    if (!best || distance < best.distance) {
      best = {distance, length}
    }
  }

  for (
    let offset = -stepLength;
    offset <= stepLength;
    offset += stepLength / 8
  ) {
    const length = Math.min(total, Math.max(0, best.length + offset))
    const point = toScreen(path.getPointAtLength(length))
    const distance = Math.hypot(point.x - clientX, point.y - clientY)

    if (distance < best.distance) {
      best = {distance, length}
    }
  }

  return toScreen(path.getPointAtLength(best.length))
}

/**
 * Sammelt alle Kanten unter dem Zeiger (auch gestapelte) und zeigt genau
 * eine Bubble – bevorzugt die Verbindung mit der höchsten Priorität.
 * Position = nächstgelegener Punkt auf deren Linie.
 */
// Elemente, die oberhalb einer Verbindungslinie liegen können und die
// Bubble verdecken: Nodes, Detail-Panel, Toolbar, Dialoge/Menüs, Header.
// Die Bubble selbst und die Canvas-Ebenen sind ausdrücklich erlaubt.
const EDGE_BUBBLE_OCCLUDER_SELECTOR = [
  '.vue-flow__node',
  '.skill-detail-panel',
  '.skill-tree-toolbar',
  '.skill-tree-filter-menu',
  '.q-dialog',
  '.q-menu',
  '.q-drawer',
  '.q-popup-proxy',
  '.q-header',
  '[role="dialog"]'
].join(', ')

function updateEdgeBubbleAt(x, y, overBubble = false) {
  if (isEdgeMenuOpen) {
    cancelEdgeBubbleHide()
    return
  }

  const elementsById = new Map()

  // Stack unter dem Zeiger (topmost zuerst) – deckt überlappende Linien ab.
  const stack = typeof document.elementsFromPoint === 'function'
    ? document.elementsFromPoint(x, y)
    : []

  let blocked = false

  for (const element of stack) {
    // Die Bubble selbst liegt immer über ihrem Linienpunkt.
    if (element?.closest?.('.skill-edge-bubble')) {
      continue
    }

    const edgeEl = element?.closest?.('.vue-flow__edge')

    if (edgeEl) {
      const id = edgeEl.getAttribute('data-id')

      if (id && !elementsById.has(id)) {
        elementsById.set(id, edgeEl)
      }

      continue
    }

    // Nach der obersten Kante zählt nur noch, was darüber liegt; alles
    // darunter (z. B. Nodes mit niedrigerem z-index) verdeckt nichts.
    if (elementsById.size) {
      break
    }

    if (element?.closest?.(EDGE_BUBBLE_OCCLUDER_SELECTOR)) {
      blocked = true
      break
    }
  }

  // Liegt ein Node/Panel/Toolbar über der Linie, keine Bubble anzeigen.
  if (blocked) {
    scheduleEdgeBubbleHide()
    return
  }

  // Über der Bubble selbst nie auf eine darunterliegende (parallele) Kante
  // umschalten; nur auf der aktuellen Linie mitsliden.
  if (overBubble && hoveredEdge.value?.id) {
    const currentId = hoveredEdge.value.id
    const currentEdgeEl = elementsById.get(currentId)

    if (currentEdgeEl) {
      const point = nearestPointOnEdge(currentEdgeEl, x, y)

      showEdgeBubble(currentId, point?.x ?? x, point?.y ?? y)
      return
    }

    if (edges.value.some(edge => edge.id === currentId)) {
      cancelEdgeBubbleHide()
      return
    }
  }

  if (!elementsById.size) {
    // Über der Bubble (deren Mitte auf der Linie liegt) bleibt sie stehen.
    if (overBubble) {
      cancelEdgeBubbleHide()
      return
    }

    scheduleEdgeBubbleHide()
    return
  }

  const bestId = [...elementsById.keys()].reduce((current, candidate) =>
    edgeTypePriority(candidate) > edgeTypePriority(current)
      ? candidate
      : current
  )

  const point = nearestPointOnEdge(elementsById.get(bestId), x, y)

  showEdgeBubble(bestId, point?.x ?? x, point?.y ?? y)
}

/**
 * Zeigt die Bubble exakt auf der Linie unter dem Zeiger. Läuft über
 * requestAnimationFrame, weil elementsFromPoint + Pfad-Sampling Layout
 * kosten.
 */
function handleEdgeHover (event) {
  if (isEdgeMenuOpen) {
    pendingEdgePoint = null
    pendingEdgeOverBubble = false
    cancelEdgeBubbleHide()
    return
  }

  if (!isEditMode.value || isVueFlowInteracting.value) {
    scheduleEdgeBubbleHide()
    return
  }

  pendingEdgePoint = {x: event.clientX, y: event.clientY}
  // Auf der Bubble selbst: weiter mitrechnen, damit der Button beim
  // Entlangfahren auf der Linie mitslidet (statt anzuhalten).
  pendingEdgeOverBubble = Boolean(
    event.target?.closest?.('.skill-edge-bubble')
  )

  if (edgeHoverFrame) {
    return
  }

  edgeHoverFrame = requestAnimationFrame(() => {
    edgeHoverFrame = 0

    if (isEdgeMenuOpen) {
      pendingEdgePoint = null
      pendingEdgeOverBubble = false
      return
    }

    const point = pendingEdgePoint
    const overBubble = pendingEdgeOverBubble

    pendingEdgePoint = null
    pendingEdgeOverBubble = false

    if (point) {
      updateEdgeBubbleAt(point.x, point.y, overBubble)
    }
  })
}

/**
 * Verlässt der Zeiger die Seite/den Canvas oder geht das Fenster in den
 * Hintergrund, darf die Hover-Bubble nicht mit dem letzten Frame stehen
 * bleiben. Ein offenes Menü bleibt dabei bewusst eingefroren.
 */
function handleTreePointerLeave () {
  pendingEdgePoint = null
  pendingEdgeOverBubble = false

  if (edgeHoverFrame) {
    cancelAnimationFrame(edgeHoverFrame)
    edgeHoverFrame = 0
  }

  scheduleEdgeBubbleHide()
}

/**
 * Prüft, ob eine Kante als "prerequisite" einen Zyklus erzeugen würde.
 * (A prerequisite B, B prerequisite A → Endlosschleife in der
 * Freischaltungs-Prüfung.)
 */
function wouldCreatePrerequisiteCycle (edgeId, edge) {
  const adjacency = new Map()

  for (const other of edges.value) {
    if (other.id === edgeId || other.data?.type !== 'prerequisite') {
      continue
    }

    if (!adjacency.has(other.source)) {
      adjacency.set(other.source, [])
    }

    adjacency.get(other.source).push(other.target)
  }

  const stack = [edge.target]
  const visited = new Set()

  while (stack.length) {
    const node = stack.pop()

    if (node === edge.source) {
      return true
    }

    if (visited.has(node)) {
      continue
    }

    visited.add(node)

    for (const next of adjacency.get(node) ?? []) {
      stack.push(next)
    }
  }

  return false
}

function setEdgeType (edgeId, type) {
  if (!isEditMode.value) {
    return
  }

  const edge = edges.value.find(item => item.id === edgeId)

  if (!edge) {
    return
  }

  if (
    applyEdgeTypeToSelection.value &&
    selectedBulkNodeCount.value >= 2 &&
    selectedBulkEdges.value.length > 0
  ) {
    const targets = new Map(
      selectedBulkEdges.value.map(item => [item.id, item])
    )

    // Auch die direkt angeklickte Kante umstellen, falls sie an der Auswahl
    // hängt, aber nicht zwischen zwei markierten Nodes liegt.
    targets.set(edge.id, edge)
    convertEdgesToType([...targets.values()], type)

    return
  }

  if (edge.data?.type === type) {
    return
  }

  // Referenzkarten, Sub-Trees und External Links: nur „Empfohlen“ und
  // „Verwandt“.
  if (
    type === 'prerequisite' &&
    (isVisualOnlyEndpoint(edge.source) || isVisualOnlyEndpoint(edge.target))
  ) {
    Notify.create({
      message:
        'External Links, Tree-Links und Sub-Trees unterstützen nur ' +
        '„Empfohlen“ und „Verwandt“.',
      color: 'negative'
    })

    return
  }

  // Links/rechts/360° sind reine Verbindungen – nie Voraussetzung.
  if (
    type === 'prerequisite' &&
    (treeMode.value === 'universe' ||
      ['left', 'right', 'center'].includes(edge.data?.sourceSide) ||
      ['left', 'right', 'center'].includes(edge.data?.targetSide))
  ) {
    Notify.create({
      message: 'Links/rechts/360°-Verbindungen sind nur Verbindungen (keine Voraussetzung).',
      color: 'negative'
    })

    return
  }

  if (type === 'prerequisite' && wouldCreatePrerequisiteCycle(edgeId, edge)) {
    Notify.create({
      message: 'Nicht möglich: Diese Verbindung würde einen Zyklus erzeugen.',
      color: 'negative'
    })

    return
  }

  setCanvasHistoryLabel('Verbindungstyp ändern')
  edges.value = edges.value.map(item =>
    item.id === edgeId
      ? {...item, data: {...item.data, type}}
      : item
  )

  edgeOverrides.value = {
    ...edgeOverrides.value,
    [edgeId]: {
      ...(edgeOverrides.value[edgeId] ?? {}),
      type
    }
  }

  // Prerequisite-Kanten beeinflussen die Freischaltung.
  updateSkillAvailability()
  commitCanvasHistory('Verbindungstyp ändern')
}

function deleteEdge (edgeId) {
  if (!isEditMode.value) {
    return
  }

  const edge = edges.value.find(item => item.id === edgeId)

  if (!edge) {
    return
  }

  setCanvasHistoryLabel('Verbindung löschen')
  edges.value = edges.value.filter(item => item.id !== edgeId)

  edgeOverrides.value = {
    ...edgeOverrides.value,
    [edgeId]: {
      ...(edgeOverrides.value[edgeId] ?? {}),
      hidden: true
    }
  }

  hoveredEdge.value = null

  updateSkillAvailability()
  commitCanvasHistory('Verbindung löschen')

  Notify.create({
    message: 'Verbindung gelöscht',
    color: 'dark',
    timeout: 5000,
    actions: [{
      label: 'Rückgängig',
      color: 'white',
      handler: () => {
        if (!edges.value.some(item => item.id === edgeId)) {
          edges.value = [...edges.value, edge]
        }

        const overrides = JSON.parse(
          JSON.stringify(edgeOverrides.value)
        )

        if (overrides[edgeId]) {
          delete overrides[edgeId].hidden

          if (Object.keys(overrides[edgeId]).length === 0) {
            delete overrides[edgeId]
          }
        }

        edgeOverrides.value = overrides
        updateSkillAvailability()
        setCanvasHistoryLabel('Verbindung wiederherstellen')
        canvasHistoryDirty = true
        commitCanvasHistory('Verbindung wiederherstellen')
      }
    }]
  })
}

// endregion KANTEN-BEARBEITUNG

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

    // HEADER/INFO-NODE: transparent - zählen ihre eigenen Prerequisites.
    if (PREREQUISITE_PASS_THROUGH_TYPES.has(prerequisiteNode?.type)) {
      return areSkillPrerequisitesActive(prerequisiteNode.id)
    }

    return ['active', 'mastered'].includes(
      prerequisiteNode?.data.state
    )
  })
}

/**
 * Sammelt alle Skill-Nodes unterhalb eines Headers (durch verschachtelte
 * Header hindurch). Für den Mastered-Status zählen nur
 * prerequisite-Kanten: "empfohlen" und "verwandt" sind optional und
 * dürfen Gold nicht blockieren.
 */
function collectPrerequisiteBranch (nodeId, nodeLookup, visited = new Set()) {
  const result = []

  for (const edge of edges.value) {
    if (
      edge.source !== nodeId ||
      edge.data?.type !== 'prerequisite'
    ) {
      continue
    }

    if (visited.has(edge.target)) {
      continue
    }

    visited.add(edge.target)

    const child = nodeLookup.get(edge.target)

    if (!child) {
      continue
    }

    if (PREREQUISITE_PASS_THROUGH_TYPES.has(child.type)) {
      result.push(...collectPrerequisiteBranch(child.id, nodeLookup, visited))
      continue
    }

    // Skill selbst gehört zum Branch – und seine eigenen prerequisite-
    // Nachfolger ebenfalls (komplette Kette bis zu den Blättern).
    result.push(child)
    result.push(...collectPrerequisiteBranch(child.id, nodeLookup, visited))
  }

  return result
}

// ─────────────────────────────────────────
// FREISCHALT-ANIMATION
// ─────────────────────────────────────────

let unlockSequenceActive = false
let unlockSequenceToken = 0

function unlockAnimationWait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function prefersReducedMotion() {
  return typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

function findRenderedSkillNode(nodeId) {
  const wrapper = [...document.querySelectorAll('.vue-flow__node')]
    .find(element => element.getAttribute('data-id') === nodeId)

  return wrapper?.querySelector('.skill-node') ?? null
}

function animateUnlockedNode(nodeId) {
  const element = findRenderedSkillNode(nodeId)

  if (!element?.animate) {
    return
  }

  const baseShadow = getComputedStyle(element).boxShadow
  const glowShadow = !baseShadow || baseShadow === 'none'
    ? '0 0 42px rgba(124, 58, 237, 0.85)'
    : `0 0 42px rgba(124, 58, 237, 0.85), ${baseShadow}`

  element.animate([
    {
      opacity: 0.45,
      filter: 'brightness(0.55) saturate(0.35)',
      transform: 'scale(0.92)',
      boxShadow: '0 0 0 rgba(124, 58, 237, 0)'
    },
    {
      opacity: 1,
      filter: 'brightness(1.35) saturate(1.35)',
      transform: 'scale(1.05)',
      boxShadow: glowShadow,
      offset: 0.42
    },
    {
      opacity: 1,
      filter: 'brightness(1) saturate(1)',
      transform: 'scale(1)',
      boxShadow: baseShadow
    }
  ], {
    duration: 850,
    easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)'
  })
}

/**
 * Zeigt frisch freigeschaltete Skills nacheinander: zentrieren, kurz
 * aufleuchten, weiter zum nächsten. Maximal 10 Stationen, danach wird
 * der ursprüngliche Viewport wiederhergestellt.
 */
async function playUnlockSequence(candidates) {
  if (
    unlockSequenceActive ||
    !candidates.length ||
    !skillTreeSettingsStore.skillUnlockAnimation ||
    prefersReducedMotion()
  ) {
    return
  }

  const sequenceTreeId = loadedTreeId.value
  const token = ++unlockSequenceToken
  const originalViewport = {...getViewport()}
  const originalRenderAll = renderAllNodes.value

  unlockSequenceActive = true
  renderAllNodes.value = true

  await nextTick()

  try {
    for (const node of candidates.slice(0, 10)) {
      if (
        token !== unlockSequenceToken ||
        loadedTreeId.value !== sequenceTreeId
      ) {
        break
      }

      const liveNode = nodes.value.find(item => item.id === node.id)

      if (!liveNode || liveNode.data?.state !== 'available') {
        continue
      }

      const size = nodeDimensions.value[node.id] || DEFAULT_NODE_SIZE
      const container =
        vueFlow.value?.$el ??
        document.querySelector('.vue-flow')
      const viewportWidth =
        container?.getBoundingClientRect?.().width ?? 1000
      const targetZoom = Math.max(
        1.2,
        Math.min(4, (viewportWidth * 0.4) / Math.max(1, size.width))
      )

      await setCenter(liveNode.position.x, liveNode.position.y, {
        zoom: targetZoom,
        duration: 350
      })
      await unlockAnimationWait(300)

      if (token !== unlockSequenceToken) {
        break
      }

      animateUnlockedNode(node.id)
      await unlockAnimationWait(1150)
    }
  } finally {
    if (loadedTreeId.value === sequenceTreeId) {
      await setViewport(originalViewport, {duration: 500})
      await unlockAnimationWait(550)
    }

    renderAllNodes.value = originalRenderAll

    if (token === unlockSequenceToken) {
      unlockSequenceActive = false
    }
  }
}

/**
 * Info-Nodes ohne eigenen Fortschritt, die Voraussetzungen transparent
 * weiterreichen (ein Header/Text-Inhalt blockiert nie selbst).
 */
const PREREQUISITE_PASS_THROUGH_TYPES = new Set([
  'header',
  'externalLink',
  'class',
  'text',
  'content'
])

/**
 * „Gemeistert“ ist eine Eigenschaft der Mastery, nicht des An/Aus-Zustands:
 * Ein ausgeschalteter Skill bleibt für Branch-Gold gemeistert.
 */
function isSkillMastered(node) {
  return node?.data?.state === 'mastered' ||
    (Number(node?.data?.mastery) || 0) >= activeMasteryMax.value
}

function updateSkillAvailability(options = {}) {
  const previousStates = options.animateUnlocks
    ? new Map(nodes.value.map(node => [node.id, node.data?.state]))
    : null

  // Pass 1: Skills. Header werden hier ausgelassen und erst danach
  // anhand der aktualisierten Skill-States berechnet.
  nodes.value = nodes.value.map(node => {
    if (
      node.type === 'header' ||
      node.type === 'externalLink' ||
      node.type === 'text' ||
      node.type === 'content' ||
      node.type === 'class' ||
      node.type === 'teleport'
    ) {
      return node
    }

    // Gemeistert ist kein endgültiger Meilenstein: Nur volle Mastery
    // (100 %) hält den Status. Sinkt die Mastery wieder darunter, wird
    // der Skill erneut "aktiv" und kann normal weiterbearbeitet werden.
    if (node.data.state === 'mastered') {
      if (Number(node.data.mastery) >= activeMasteryMax.value) {
        return node
      }

      return {
        ...node,
        data: {
          ...node.data,
          state: 'active'
        }
      }
    }

    // Aus aktiven Skills mit voller Mastery werden gemeisterte Skills.
    if (
      node.data.state === 'active' &&
      Number(node.data.mastery) >= activeMasteryMax.value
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

    // Volle Mastery bleibt erreichbar: Ein gemeisterter Skill wird nie
    // wieder gesperrt, auch wenn seine Voraussetzungen ausgeschaltet sind.
    return {
      ...node,
      data: {
        ...node.data,
        state: isSkillMastered(node) || areSkillPrerequisitesActive(node.id)
          ? 'available'
          : 'locked'
      }
    }
  })

  // Pass 2: Header. Ein Header wird nur dann "mastered" (Gold), wenn
  // sein kompletter prerequisite-Branch gemeistert ist.
  const nodeLookup = new Map(nodes.value.map(node => [node.id, node]))

  nodes.value = nodes.value.map(node => {
    if (node.type !== 'header') {
      return node
    }

    const branch = collectPrerequisiteBranch(node.id, nodeLookup)
    const branchMastered = branch.length > 0 &&
      branch.every(child => isSkillMastered(child))

    let state = areSkillPrerequisitesActive(node.id)
      ? 'available'
      : 'locked'

    if (branchMastered) {
      state = 'mastered'
    }

    return {
      ...node,
      data: {
        ...node.data,
        state
      }
    }
  })

  if (
    options.animateUnlocks &&
    previousStates &&
    skillTreeSettingsStore.skillUnlockAnimation
  ) {
    const unlocked = nodes.value
      .filter(node =>
        node.type !== 'header' &&
        node.type !== 'externalLink' &&
        node.type !== 'class' &&
        node.type !== 'text' &&
        node.type !== 'content' &&
        node.type !== 'teleport' &&
        node.data?.state === 'available' &&
        previousStates.get(node.id) !== 'available' &&
        !hiddenNodeIds.value.has(node.id)
      )
      .sort(
        (first, second) =>
          (first.position?.x ?? 0) - (second.position?.x ?? 0)
      )
      .slice(0, 10)

    if (unlocked.length > 0) {
      playUnlockSequence(unlocked).catch(error => {
        console.warn('[Skilltree] Freischalt-Animation abgebrochen:', error)
      })
    }
  }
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

    // HEADER/INFO-NODE: selbst nie aktiv - schau weiter nach unten.
    if (PREREQUISITE_PASS_THROUGH_TYPES.has(dependentNode?.type)) {
      return !canDeactivateSkill(dependentNode.id)
    }

    return ['active', 'mastered'].includes(
      dependentNode?.data.state
    )
  })
}

// endregion HELPER FUNCTIONS
</script>



<style scoped lang="scss">
.skill-tree {
  position: relative;
  width: 100%;
  height: 100%;
}

// Gemeinsame Optik der Overlay-Buttons (3-Punkte, Zoom, Auf-/Zuklappen,
// Kanten-Bubble). Die Komponenten lesen nur diese Variablen, damit der
// Button-Stil an einer Stelle umgeschaltet wird.
// `--sk-overlay-border` ist auch im „weichen“ Stil gesetzt (transparent),
// damit beide Varianten exakt dieselbe Box-Größe haben.
.skill-tree--buttons-soft {
  --sk-overlay-bg: rgba(255, 255, 255, 0.82);
  --sk-overlay-bg-hover: rgba(255, 255, 255, 0.95);
  --sk-overlay-border: 1px solid transparent;
}

.skill-tree--buttons-primary {
  --sk-overlay-bg: #ffffff;
  --sk-overlay-bg-hover: color-mix(in srgb, var(--q-primary) 12%, #ffffff);
  --sk-overlay-border: 1px solid var(--q-primary);
}

body.body--dark .skill-tree--buttons-soft {
  --sk-overlay-bg: rgba(34, 32, 42, 0.92);
  --sk-overlay-bg-hover: rgba(48, 45, 60, 0.96);
}

body.body--dark .skill-tree--buttons-primary {
  --sk-overlay-bg: #24212c;
  --sk-overlay-bg-hover: color-mix(in srgb, var(--q-primary) 22%, #24212c);
}

// Zoom-Buttons nutzen die SVG-Icons von Vue Flow (+, −, Fit) – die
// Bibliothek skaliert `.vue-flow__controls-button svg` auf max. 12 px.
// Textlabels (×2/½) wurden wieder durch die Icons ersetzt.

// SKILL DETAIL PANEL
.skill-detail-panel {
  position: absolute;
  top: 24px;
  right: 24px;
  z-index: 1000;

  display: flex;
  flex-direction: column;

  width: 360px;
  max-height: calc(100% - 48px);
  overflow: hidden;
  padding: 0;

  --skill-detail-pad-x: 16px;
  --skill-detail-pad-y: 12px;

  background: white;

  border: 2px solid var(--skill-detail-rarity-color);

  border-radius: 16px;

  box-shadow: var(--skill-detail-glow),
  0 8px 30px rgba(0, 0, 0, 0.15);

  color: #222;

  // Stats: feste Farben, nie Theme/Primary/Secondary.
  --skill-detail-rarity-color: var(--skill-node-color-common, #9ca3af);
  // Mastery-Balken/-Buttons im Panel folgen der Reward-Animation,
  // nicht der Rarity (Quelle: data/rewardStyles.js → mastery.color).
  --skill-stat-mastery-color: #ed4102;
  --skill-stat-xp-color: #38bdf8;

  // Optionsblock im Header-Panel: theme-aware, sehr zurückhaltend.
  --skill-detail-option-border: rgba(0, 0, 0, 0.12);
  --skill-detail-option-background: rgba(0, 0, 0, 0.035);

  transition: border-color 0.2s ease,
  box-shadow 0.2s ease;
}

// RARITY CORNERS
// DARK MODE
body.body--dark .skill-detail-panel {
  --skill-detail-option-border: rgba(255, 255, 255, 0.14);
  --skill-detail-option-background: rgba(255, 255, 255, 0.045);

  background: #1d1d1d;
  color: #ffffff;

  // Keep the rarity border and glow in dark mode.
  border-color: var(--skill-detail-rarity-color);

  box-shadow: var(--skill-detail-glow),
  0 8px 30px rgba(0, 0, 0, 0.5);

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

    // Rich-Text-Editor an die übrigen Feld-Inputs angleichen (#2a2a2a
    // statt Quasars q-dark-Schwarz, gleicher Radius wie Titel/Icon).
    :deep(.rich-text-input .q-editor) {
      border-color: #444;

      background: #2a2a2a;
      color: #ffffff;

      &:focus-within {
        border-color: #a78bfa;
        background: #333;
      }
    }

    :deep(.rich-text-input .q-editor__toolbar) {
      border-bottom-color: #444;
      background: transparent;
    }

    :deep(.rich-text-input .q-editor__content) {
      background: transparent;
      color: inherit;
    }
  }

  .skill-detail-panel__content-block {
    border-color: #444;
    background: #2a2a2a;
  }
}

.skill-detail-panel__header {
  display: flex;
  flex: 0 0 auto;
  flex-direction: column;
  justify-content: center;
  gap: 8px;

  min-height: 56px;
  padding: 8px var(--skill-detail-pad-x);
}

// Kopfzeile: Titel links (darf umbrechen), Edit/View rechts auf Zeile 1.
.skill-detail-panel__header-main {
  display: flex;
  align-items: center;
  gap: 12px;
}

.skill-detail-panel__header-actions {
  display: flex;
  flex: 0 0 auto;
  align-items: flex-start;
  justify-content: flex-end;
  gap: 8px;
}

.skill-detail-panel__heading {
  display: flex;
  flex: 1;
  align-items: center;

  min-width: 0;
  min-height: 28px;
}

.skill-detail-panel__badge-toolbar {
  flex: 1;
  min-width: 0;

  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 8px;

  margin-top: 0;

  > .skill-detail-panel__rarity-chip {
    justify-self: start;
  }

  > .skill-detail-panel__state-chip {
    justify-self: center;
  }

  > .skill-detail-panel__focus-btn {
    justify-self: end;
  }
}

.skill-detail-panel__rarity-chip,
.skill-detail-panel__state-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;

  height: 22px;
  padding: 0 8px;

  border-radius: 999px;

  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.06em;
  line-height: 1;
  text-transform: uppercase;
  white-space: nowrap;
}

.skill-detail-panel__rarity-chip {
  // Rarity-Text behält immer seine Rarity-Farbe – auch bei "mastered",
  // wo Rahmen/Glow des Panels auf Gold wechseln.
  color: var(--skill-detail-rarity-label-color, var(--skill-detail-rarity-color));

  // View: borderless. Nur im Edit-Modus (Menü-Anker) bekommt der Chip
  // einen Rahmen, damit klar ist: hier lässt sich die Rarity ändern.
  border: 0;
  background: transparent;

  text-shadow: var(--skill-detail-rarity-label-glow, var(--skill-detail-glow));
}

.skill-detail-panel__rarity-chip--editable {
  border: 1px solid currentColor;
}

// Edit-Modus: Chips sind Menü-Anker (Seltenheit / Status).
.skill-detail-panel__rarity-chip--editable,
.skill-detail-panel__state-chip--editable {
  cursor: pointer;
  user-select: none;

  transition: background-color 0.15s ease;

  &:hover {
    background: color-mix(in srgb, currentColor 10%, transparent);
  }
}

.skill-detail-panel__chip-caret {
  margin-left: 1px;

  opacity: 0.65;
}

// Farbpunkte im Seltenheits-Menü (gleiche Palette wie die Nodes).
.skill-detail-panel__rarity-swatch--common {
  color: #9ca3af;
}

.skill-detail-panel__rarity-swatch--uncommon {
  color: #22c55e;
}

.skill-detail-panel__rarity-swatch--rare {
  color: #3b82f6;
}

.skill-detail-panel__rarity-swatch--epic {
  color: #a855f7;
}

.skill-detail-panel__rarity-swatch--legendary {
  color: #f97316;
}

.skill-detail-panel__state-chip {
  color: var(--skill-detail-state-color, #64748b);

  border: 1px solid currentColor;
  background: var(--skill-detail-state-bg, rgba(100, 116, 139, 0.12));

  &--available {
    --skill-detail-state-color: #dc2626;
    --skill-detail-state-bg: rgba(220, 38, 38, 0.1);
  }

  &--active {
    --skill-detail-state-color: #0f766e;
    --skill-detail-state-bg: rgba(15, 118, 110, 0.1);
  }

  &--locked {
    --skill-detail-state-color: #64748b;
    --skill-detail-state-bg: rgba(100, 116, 139, 0.12);
  }

  &--mastered {
    --skill-detail-state-color: #b45309;
    --skill-detail-state-bg: rgba(180, 83, 9, 0.1);
  }
}

// FOKUS-MENÜ: kompakt – Titel ohne Extra-Abstand, Trenner randlos.
.skill-focus-menu .q-item {
  min-height: 32px;
}

.skill-focus-menu__title {
  padding-top: 6px;
  padding-bottom: 2px;
}

.skill-focus-menu__separator {
  margin: 0;
}

// FOKUS-BADGE IM MENÜ: gleiche Optik wie am Skill-Node (Pille mit
// Ziel-Icon + Anzeige-Stufe). Farbe folgt dem gespeicherten Wert:
// 3 = Primärer Fokus, 2 = Sekundär, 1 = Beobachten, 0 = aus.
.skill-detail-panel__focus-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 1px;

  min-width: 20px;
  height: 18px;
  padding: 0 4px;

  border: 1px solid currentColor;
  border-radius: 999px;

  background: #111827;
  color: #67e8f9;

  font-size: 9px;
  font-weight: 800;
  line-height: 1;
}

.skill-detail-panel__focus-badge--0 {
  color: #94a3b8;
}

.skill-detail-panel__focus-badge--2 {
  color: #fbbf24;
}

.skill-detail-panel__focus-badge--3 {
  color: #f9a8d4;
}

.skill-detail-panel__focus-badge--4 {
  color: #a78bfa;
}

// FOKUS-STUFE (Detail-Panel-Header)
.skill-detail-panel__focus-btn {
  --focus-color: #64748b;
  --focus-bg: rgba(100, 116, 139, 0.1);

  height: 22px !important;
  min-height: 22px !important;
  padding: 0 8px !important;

  border: 1px solid currentColor;
  border-radius: 999px;

  background: var(--focus-bg);
  color: var(--focus-color);

  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  white-space: nowrap;

  &--1 {
    --focus-color: #0891b2;
    --focus-bg: rgba(8, 145, 178, 0.12);
  }

  &--2 {
    --focus-color: #b45309;
    --focus-bg: rgba(180, 83, 9, 0.12);
  }

  &--3 {
    --focus-color: #be185d;
    --focus-bg: rgba(190, 24, 93, 0.14);

    box-shadow: 0 0 8px rgba(190, 24, 93, 0.35);
  }

  &--4 {
    --focus-color: #6d28d9;
    --focus-bg: rgba(124, 58, 237, 0.14);

    box-shadow: 0 0 8px rgba(124, 58, 237, 0.35);
  }
}

.skill-detail-panel__focus-btn__label {
  line-height: 1;
}

body.body--dark .skill-detail-panel__focus-btn {
  --focus-color: #94a3b8;
  --focus-bg: rgba(148, 163, 184, 0.12);

  &--1 {
    --focus-color: #67e8f9;
    --focus-bg: rgba(103, 232, 249, 0.14);
  }

  &--2 {
    --focus-color: #fbbf24;
    --focus-bg: rgba(251, 191, 36, 0.14);
  }

  &--3 {
    --focus-color: #f9a8d4;
    --focus-bg: rgba(249, 168, 212, 0.16);

    box-shadow: 0 0 10px rgba(249, 168, 212, 0.4);
  }

  &--4 {
    --focus-color: #a78bfa;
    --focus-bg: rgba(167, 139, 250, 0.16);

    box-shadow: 0 0 10px rgba(167, 139, 250, 0.4);
  }
}

body.body--dark .skill-detail-panel__state-chip {
  &--available {
    --skill-detail-state-color: #f87171;
    --skill-detail-state-bg: rgba(248, 113, 113, 0.12);
  }

  &--active {
    --skill-detail-state-color: #5eead4;
    --skill-detail-state-bg: rgba(94, 234, 212, 0.12);
  }

  &--locked {
    --skill-detail-state-color: #94a3b8;
    --skill-detail-state-bg: rgba(148, 163, 184, 0.12);
  }

  &--mastered {
    --skill-detail-state-color: #f6c453;
    --skill-detail-state-bg: rgba(246, 196, 83, 0.12);
  }
}

.skill-detail-panel__state-dot {
  width: 6px;
  height: 6px;

  border-radius: 50%;

  background: currentColor;
}


/* KLASSEN-NODE: Name + Bild, Details im Bild-Menü. */
.skill-detail-panel__class-name {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.skill-detail-panel__class-preview {
  display: block;

  width: 88px;
  height: 88px;

  border-radius: 14px;

  background: rgba(0, 0, 0, 0.06);

  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.18);

  object-fit: cover;
}

.skill-detail-panel__class-preview--empty {
  display: flex;
  align-items: center;
  justify-content: center;

  font-size: 11px;

  background: transparent;
  border: 1px dashed color-mix(in srgb, currentColor 25%, transparent);
  box-shadow: none;

  opacity: 0.55;
}

.skill-detail-panel__class-image {
  position: relative;

  width: 88px;
  height: 88px;
  min-height: 88px;
  padding: 0 !important;

  overflow: hidden;

  border: 1px dashed color-mix(in srgb, currentColor 25%, transparent);
  border-radius: 14px;

  background: color-mix(in srgb, currentColor 6%, transparent);

  &--filled {
    border-style: solid;
    border-color: color-mix(in srgb, currentColor 18%, transparent);
  }
}

.skill-detail-panel__class-cover {
  display: block;

  width: 100%;
  height: 100%;

  object-fit: cover;
}

.skill-detail-panel__class-image-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;

  width: 100%;
  height: 100%;

  font-size: 11px;

  opacity: 0.65;
}

/* Kurzer Mülleimer-Hinweis beim Hover/Klick, blendet wieder aus. */
.skill-detail-panel__class-trash {
  position: absolute;
  inset: 0;

  display: flex;
  align-items: center;
  justify-content: center;

  color: #fff;
  background: rgba(0, 0, 0, 0.45);

  opacity: 0;
  pointer-events: none;

  transition: opacity 0.35s ease;

  &--visible {
    opacity: 1;
  }
}

.skill-detail-panel__class-image-hint {
  margin-top: 6px;

  font-size: 10px;
  line-height: 1.35;

  opacity: 0.55;
}

/* Lokales Bild: das readonly Feld öffnet direkt den Datei-Dialog. */
.skill-detail-panel__class-local-input {
  cursor: pointer;

  :deep(.q-field__native) {
    cursor: pointer;
  }
}

.skill-detail-panel__class-file-input {
  display: none;
}

.skill-detail-panel__class-menu {
  display: flex;
  flex-direction: column;
  gap: 10px;

  width: 280px;
  padding: 12px;
}

.skill-detail-panel__class-menu-title {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;

  opacity: 0.7;
}

.skill-detail-panel__class-menu-hint {
  font-size: 10.5px;
  line-height: 1.35;

  opacity: 0.6;
}

.skill-detail-panel__hint {
  margin-top: 6px;

  font-size: 12px;
  line-height: 1.4;

  opacity: 0.55;
}

.skill-export-option {
  margin-top: 8px;
}

.skill-export-option__hint {
  margin: 2px 0 0 32px;

  font-size: 11px;
  line-height: 1.3;

  opacity: 0.55;
}

.skill-export-titletree {
  margin-top: 12px;
  padding-top: 8px;

  border-top: 1px solid color-mix(in srgb, currentColor 12%, transparent);
}

.skill-title-tree-dialog {
  display: flex;
  flex-direction: column;
  gap: 10px;

  padding: 8px 16px 16px;
}

.skill-title-tree-dialog__json {
  :deep(.q-field__native) {
    overflow-y: auto;

    white-space: pre;
  }
}

.skill-detail-panel__title {
  font-size: 20px;
  font-weight: 700;
  line-height: 1.25;

  overflow-wrap: anywhere;
}

/* Fortschritt (Mastery + XP) als ein Block. */
.skill-detail-panel__bars-section {
  display: flex;
  flex-direction: column;
  gap: 10px;

  margin-top: 0;
  padding-bottom: 12px;

  border-bottom: 1px dashed rgba(127, 127, 127, 0.3);

  &--no-divider {
    padding-bottom: 0;

    border-bottom: 0;
  }

  .skill-detail-panel__field {
    margin-top: 0;
  }

  .skill-detail-panel__field-head {
    margin-bottom: 4px;
  }

  label {
    margin-bottom: 4px;

    font-size: 11px;
  }

  .skill-detail-panel__level-caption {
    margin-top: 2px;

    font-size: 10px;
  }
}

.skill-detail-panel .mastery-value {
  margin-top: 2px;

  font-size: 11px;
  line-height: 1.2;
  letter-spacing: 0.01em;

  opacity: 0.62;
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

  // Rich-Text-Editor wie die übrigen Feld-Inputs aussehen lassen.
  :deep(.rich-text-input .q-editor) {
    border: 1px solid #ddd;
    border-radius: 8px;

    background: #fafafa;
    color: #222;

    &:focus-within {
      border-color: #7C3AED;
      background: white;
    }
  }

  :deep(.rich-text-input .q-editor__toolbar) {
    border-bottom-color: #ddd;
    background: transparent;
  }

  :deep(.rich-text-input .q-editor__content) {
    background: transparent;
    color: inherit;
  }

  textarea {
    resize: vertical;
  }
}

.skill-detail-panel__title-textarea {
  min-height: 58px;

  line-height: 1.35;
  white-space: pre-wrap;
}

// Label + MiniInfoIcon in einer Zeile (Icon direkt hinter dem Titel).
.skill-detail-panel__label-row {
  display: flex;
  align-items: center;
  gap: 6px;

  // Der 6-px-Abstand des Labels wandert auf die Zeile, sonst sitzt das
  // folgende Feld direkt am Titel.
  margin-bottom: 6px;

  label {
    margin-bottom: 0;
  }
}

// Header-Node: Darstellung und Teil-Tree als ruhiger Optionsblock.
.skill-detail-panel__header-options {
  margin-top: 10px;

  border: 1px solid var(--skill-detail-option-border);
  border-radius: 10px;

  background: var(--skill-detail-option-background);
  overflow: hidden;
}

.skill-detail-panel__header-option {
  display: flex;
  align-items: center;
  gap: 12px;

  padding: 9px 10px 9px 12px;
}

.skill-detail-panel__header-option-text {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;

  min-width: 0;
}

.skill-detail-panel__header-option-label {
  font-size: 12px;
  font-weight: 600;
  line-height: 1.25;
}

.skill-detail-panel__header-option-hint {
  font-size: 11px;
  line-height: 1.35;
  opacity: 0.55;
}

.skill-detail-panel__header-option-separator {
  opacity: 0.5;
}

// TOOLBAR
.skill-tree-toolbar {
  // Primärfarben-Ableitungen: folgen der Nutzerfarbe (--q-primary), nicht
  // dem Quasar-Standard. Hover/Rand sind leicht abgedunkelte Varianten.
  --skill-tree-toolbar-accent-hover: color-mix(in srgb, var(--q-primary) 82%, black);
  --skill-tree-toolbar-accent-border: color-mix(in srgb, var(--q-primary) 78%, black);
  // Sekundärfläche der Aktions-Buttons (+, Layout): Grundzustand.
  --skill-tree-toolbar-secondary-hover: color-mix(in srgb, var(--q-secondary) 82%, white);
  --skill-tree-toolbar-secondary-border: color-mix(in srgb, var(--q-secondary) 78%, black);
  --skill-tree-toolbar-active-border: var(--q-primary);
  --skill-tree-toolbar-active-text: var(--q-primary);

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

  // Dünner Ein-/Ausklapp-Chevron ganz links.
  &__collapse-btn {
    flex: 0 0 auto;

    width: 18px;
    min-width: 18px;
    height: 32px;
    padding: 0;

    border: 1px solid rgba(127, 127, 127, 0.25);
    border-radius: 6px;

    opacity: 0.65;

    transition: opacity 0.15s ease,
    background-color 0.15s ease;

    &:hover {
      opacity: 1;
      background: rgba(127, 127, 127, 0.12);
    }
  }

  // Eingeklappt: nur der Chevron bleibt stehen.
  &--collapsed {
    gap: 0;
    padding: 4px;

    // Auch der Toolbar-Rahmen schrumpft auf den Chevron.
    width: max-content;
    max-width: none;

    > *:not(.skill-tree-toolbar__collapse-btn) {
      display: none !important;
    }
  }

  &__label {
    white-space: nowrap;
  }

  // Emoji-Icon nur auf schmalen Screens (dort wird das Label ausgeblendet).
  &__icon {
    display: none;
  }
}

// Zweite Toolbar (nur ohne Main-Header): gleiche Karte, rechts am Rand.
.skill-tree-toolbar--right {
  left: auto;
  right: 24px;
}

/*
 * Stift-Umschalter (View ↔ Edit): immer dasselbe Pencil-Icon.
 * Aus = Default-Fläche + Secondary-Icon, An = Secondary-Fläche +
 * Primary-Icon.
 */
.skill-tree-toolbar__edit-toggle :deep(.q-icon) {
  color: var(--q-secondary);
}

.skill-tree-toolbar__edit-toggle--editing :deep(.q-icon) {
  color: var(--q-primary);
}

// Mobil liegt die linke Toolbar über die volle Breite → rechte Karte unten rechts.
@media (max-width: 600px) {
  .skill-tree-toolbar--right {
    top: auto;
    bottom: 24px;
    left: auto;
    right: 8px;
    width: auto;
    max-width: none;
    padding: 6px;
  }
}

/* ─────────────────────────────────────────────────────────────
 * SCHNELLREGEL LINKS (vertikal): Zoom + Mitwachsen
 * Zwei sehr schmale Slider nebeneinander, gleiche Design-Settings
 * wie die Toolbar (Rahmen/Hintergrund/Blur über die Root-Klassen).
 * ───────────────────────────────────────────────────────────── */
.skill-tree-quick-sliders {
  position: absolute;
  left: 15px;
  bottom: 15px;
  z-index: 900;

  display: flex;
  align-items: stretch;
  gap: 4px;

  padding: 4px;

  background: #fff;
  border: 1px solid #ddd;
  border-radius: 12px;

  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
}

.skill-tree-quick-sliders__col {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;

  width: 20px;
}

.skill-tree-quick-sliders__icon {
  opacity: 0.55;
}

.skill-tree-quick-sliders__toggle {
  width: 14px;
  min-width: 14px;
  height: 14px;
  min-height: 14px;
  padding: 0;

  opacity: 0.7;

  &--off {
    opacity: 0.3;
  }
}

.skill-tree-quick-sliders__slider {
  width: 20px;
  height: 84px;

  padding: 0;
}

/* Das Vue-Flow-Menü bleibt sichtbar: Es rutscht rechts neben die Karte. */
.skill-tree :deep(.vue-flow__controls) {
  left: 77px !important;
}

/* Design-Settings der Toolbar 1:1 übernehmen. */
.skill-tree--ui-toolbar-border-off .skill-tree-quick-sliders {
  border-color: transparent !important;
}

.skill-tree--ui-toolbar-bg-default .skill-tree-quick-sliders {
  background: #fff !important;
}

.skill-tree--ui-toolbar-bg-half .skill-tree-quick-sliders {
  background: rgba(255, 255, 255, 0.55) !important;
}

.skill-tree--ui-toolbar-bg-transparent .skill-tree-quick-sliders {
  background: transparent !important;
}

body.body--dark .skill-tree--ui-toolbar-bg-default .skill-tree-quick-sliders {
  background: #1f1f1f !important;
}

body.body--dark .skill-tree--ui-toolbar-bg-half .skill-tree-quick-sliders {
  background: rgba(31, 31, 31, 0.6) !important;
}

body.body--dark .skill-tree--ui-toolbar-bg-transparent .skill-tree-quick-sliders {
  background: transparent !important;
}

.skill-tree--ui-toolbar-blur-0 .skill-tree-quick-sliders {
  backdrop-filter: none !important;
}

.skill-tree--ui-toolbar-blur-2 .skill-tree-quick-sliders {
  backdrop-filter: blur(2px) !important;
}

.skill-tree--ui-toolbar-blur-4 .skill-tree-quick-sliders {
  backdrop-filter: blur(4px) !important;
}

.skill-tree--ui-toolbar-blur-6 .skill-tree-quick-sliders {
  backdrop-filter: blur(6px) !important;
}

/* Legacy-Toolbar-Designs (Opacity/Transparent) wirken genauso auf die Karte. */
.skill-tree--toolbar-opacity .skill-tree-quick-sliders {
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.62),
    rgba(255, 255, 255, 0.46)
  ) !important;

  backdrop-filter: blur(10px);
}

.skill-tree--toolbar-transparent .skill-tree-quick-sliders {
  background: transparent !important;

  backdrop-filter: none;
}

.skill-tree--toolbar-opacity-borderless .skill-tree-quick-sliders,
.skill-tree--toolbar-transparent-borderless .skill-tree-quick-sliders {
  border-color: transparent !important;
}

body.body--dark .skill-tree--toolbar-opacity .skill-tree-quick-sliders {
  background: linear-gradient(
    180deg,
    rgba(31, 31, 31, 0.72),
    rgba(31, 31, 31, 0.56)
  ) !important;
}

/* UI-Feinschliff (Settings → UI): Toolbar-Padding/Gap/Rahmen. */
.skill-tree--ui-toolbar-no-padding .skill-tree-toolbar {
  padding: 0;
}

.skill-tree--ui-gap-small .skill-tree-toolbar {
  gap: 4px;
}

.skill-tree--ui-gap-off .skill-tree-toolbar {
  gap: 0;
}

.skill-tree--ui-toolbar-border-off .skill-tree-toolbar {
  border-color: transparent !important;
}

.skill-tree--ui-button-border-off .skill-tree-toolbar
  :deep(.skilltree-toolbar-button),
.skill-tree--ui-button-border-off .skill-tree-toolbar
  :deep(.toolbar-btn) {
  border-color: transparent !important;
}

.skill-tree--ui-tree-select-subtle
  .skill-tree-toolbar .skill-tree-toolbar__tree-btn {
  border: 1px solid #ddd !important;
}

.skill-tree--ui-tree-select-primary
  .skill-tree-toolbar .skill-tree-toolbar__tree-btn {
  border: 1px solid var(--q-primary) !important;
}

body.body--dark.skill-tree--ui-tree-select-subtle
  .skill-tree-toolbar .skill-tree-toolbar__tree-btn {
  border-color: #3f3f3f !important;
}

/* Toolbar-Hintergrund (Settings → UI). */
.skill-tree--ui-toolbar-bg-default .skill-tree-toolbar {
  background: white !important;
}

.skill-tree--ui-toolbar-bg-half .skill-tree-toolbar {
  background: rgba(255, 255, 255, 0.55) !important;
}

.skill-tree--ui-toolbar-bg-transparent .skill-tree-toolbar {
  background: transparent !important;
}

body.body--dark .skill-tree--ui-toolbar-bg-default .skill-tree-toolbar {
  background: #1f1f1f !important;
}

body.body--dark .skill-tree--ui-toolbar-bg-half .skill-tree-toolbar {
  background: rgba(31, 31, 31, 0.6) !important;
}

body.body--dark .skill-tree--ui-toolbar-bg-transparent .skill-tree-toolbar {
  background: transparent !important;
}

.skill-tree--ui-toolbar-blur-0 .skill-tree-toolbar {
  backdrop-filter: none !important;
}

.skill-tree--ui-toolbar-blur-2 .skill-tree-toolbar {
  backdrop-filter: blur(2px) !important;
}

.skill-tree--ui-toolbar-blur-4 .skill-tree-toolbar {
  backdrop-filter: blur(4px) !important;
}

.skill-tree--ui-toolbar-blur-6 .skill-tree-toolbar {
  backdrop-filter: blur(6px) !important;
}

/* Toolbar-Hintergrund (Settings → Global → Toolbar-Design). */
.skill-tree--toolbar-opacity .skill-tree-toolbar {
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.62),
    rgba(255, 255, 255, 0.46)
  );

  backdrop-filter: blur(10px);
}

.skill-tree--toolbar-transparent .skill-tree-toolbar {
  background: transparent;

  backdrop-filter: none;
}

.skill-tree--toolbar-opacity-borderless .skill-tree-toolbar,
.skill-tree--toolbar-transparent-borderless .skill-tree-toolbar {
  border-color: transparent;
}

body.body--dark .skill-tree--toolbar-opacity .skill-tree-toolbar {
  background: linear-gradient(
    180deg,
    rgba(31, 31, 31, 0.72),
    rgba(31, 31, 31, 0.5)
  );
}

body.body--dark .skill-tree--toolbar-transparent .skill-tree-toolbar {
  background: transparent;
}

body.body--dark .skill-tree--toolbar-opacity-borderless .skill-tree-toolbar,
body.body--dark .skill-tree--toolbar-transparent-borderless .skill-tree-toolbar {
  border-color: transparent;
}

/* Lern-Tour-Menü: dünne Optionen, feste Steuerleiste unten. */
.skill-learn-menu__list {
  flex: 1 1 auto;

  width: 260px;
  min-height: 0;
  padding: 2px 0;

  overflow-y: auto;
}

.skill-learn-menu__list .q-item {
  min-height: 32px;
  padding: 3px 10px;

  border-radius: 6px;

  font-size: 12px;
}

.skill-learn-menu__edge-types {
  padding: 0 10px 6px;

  .q-option-group {
    gap: 0;
  }

  .q-checkbox {
    min-height: 26px;

    font-size: 12px;
  }
}

.skill-learn-menu__edge-hint {
  margin-top: 2px;

  font-size: 10px;
  line-height: 1.3;

  opacity: 0.55;
}

/* Kopfzeile ist ein Umschalter: beide Namen im Wechsel.
   Padding kommt aus der QMenuWrapper-Header-Section. */
.skill-learn-menu__name {
  display: block;

  padding: 0;

  font-size: 10px;
  line-height: 1.3;

  cursor: pointer;
  user-select: none;

  &:hover,
  &:focus-visible {
    color: var(--q-primary);
  }

  &:focus-visible {
    outline: 2px solid color-mix(in srgb, var(--q-primary) 55%, transparent);
    outline-offset: -2px;
  }
}

.skill-learn-menu__footer {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;
  gap: 2px;

  padding: 0;
}

.skill-learn-menu__footer .q-btn {
  width: 30px;
  min-width: 30px;
  height: 30px;
  min-height: 30px;
}

/* Lern-Tour: schwebende Schrittsteuerung, gleiche Karten-Optik wie Toolbar. */
.skill-learn-bar {
  position: absolute;
  bottom: 24px;
  left: 50%;
  z-index: 1000;

  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 6px;

  max-width: calc(100% - 48px);
  padding: 6px 8px;

  border: 1px solid #ddd;
  border-radius: 12px;

  background: white;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);

  color: #222;

  transform: translateX(-50%);
}

.skill-learn-bar__row {
  display: flex;
  align-items: center;
  gap: 4px;

  min-width: 0;
}

/* Dünner Fortschrittsbalken unter der Steuerzeile. */
.skill-learn-bar__progress {
  width: 100%;

  overflow: hidden;

  border-radius: 999px;

  background: rgba(0, 0, 0, 0.12);
}

.skill-learn-bar__meta {
  display: flex;
  flex-direction: column;

  min-width: 0;
  max-width: 240px;
  margin: 0 6px;
}

.skill-learn-bar__count {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.06em;

  opacity: 0.55;
}

.skill-learn-bar__title {
  overflow: hidden;

  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  text-overflow: ellipsis;
}

body.body--dark .skill-learn-bar {
  border-color: #444;

  background: #24212c;
  color: #fff;
}

body.body--dark .skill-learn-bar__progress {
  background: rgba(255, 255, 255, 0.16);
}

@media (max-width: 600px) {
  .skill-learn-bar {
    top: 86px;
    bottom: auto;

    max-width: calc(100% - 16px);
  }
}

// Mobile Bearbeitungsmenü: nur auf schmalen Screens sichtbar.
.skill-tree-toolbar__mobile-menu {
  display: none;
}

@media (max-width: 600px) {
  .skill-tree-toolbar {
    top: 8px;
    left: 8px;

    width: calc(100% - 16px);
    max-width: none;

    gap: 4px;
    padding: 6px;

    &__label {
      display: none;
    }

    &__icon {
      display: inline;
    }

    // Ansicht: eine Zeile wie vorher, Select bleibt kompakt.
    .skill-tree-toolbar__select,
    .skill-tree-toolbar__tree-btn {
      flex: 1 1 0;
      width: auto;
      min-width: 0 !important;
      max-width: 200px;
    }

    .skilltree-toolbar-button,
    .skill-tree-toolbar__action,
    .skill-tree-toolbar__mode-stack,
    .skill-tree-toolbar__collapse-btn {
      width: 32px !important;
      height: 32px !important;
      min-height: 32px !important;
    }

    .skill-tree-toolbar__action {
      padding: 0 !important;
    }

    .skill-tree-toolbar__mode-stack .skilltree-toolbar-button {
      width: 32px !important;
      height: 32px !important;
      min-height: 32px !important;
    }

    // Playlist wandert ins 3-Punkte-Menü.
    .skill-tree-toolbar__desktop-only {
      display: none !important;
    }

    .skill-tree-toolbar__mobile-menu {
      display: inline-flex;
    }
  }

  // Eingeklappt: auch mobil nur die Breite des Chevrons.
  .skill-tree-toolbar--collapsed {
    width: max-content;
    max-width: none;
    flex-wrap: nowrap;
  }

  // Edit: zweite Zeile nur mit den Edit-Aktionen.
  .skill-tree-toolbar--edit {
    flex-wrap: wrap;

    .skill-tree-toolbar__edit-row {
      display: flex;
      flex: 1 1 100%;
      gap: 4px;
      align-items: center;
      order: 20;

      width: 100%;
    }
  }
}

// TOOLBAR -> ICON-BUTTONS
// Optik kommt aus `SkillTreeToolbarButton` (Hintergrund, Rand, Radius).
// Hier bleiben nur die Layout-Ausnahmen pro Stelle.

// EDIT-MODUS: Drawer-Schaltfläche (Subtree-Drag) unter Auge/Stift
.skill-tree-toolbar__mode-stack {
  position: relative;

  display: inline-flex;
}

// Edit-Unterleiste: Undo/Redo + Subtree-Drag als Reihe unter dem Stift,
// rechtsbündig am Stift, damit sie auf schmalen Toolbars nicht überläuft.
.skill-tree-toolbar__edit-subbar {
  position: absolute;
  top: calc(100% + 4px);
  right: 0;
  z-index: 5;

  display: flex;
  gap: 4px;
}

.skill-tree-toolbar .skill-tree-toolbar__edit-subbar .skill-tree-toolbar__subtree-btn {
  position: static;

  transform: none;

  &:hover {
    transform: none;
  }
}

.skill-tree-toolbar__edit-subbar .q-btn--disabled,
.skill-tree-toolbar__edit-subbar .q-btn[disabled] {
  opacity: 0.35;
}

// Mobil: dezenter Trenner rechts von „Skilltrees verwalten“.
.skill-tree-toolbar__mobile-sep {
  align-self: center;

  height: 20px;
  min-height: 20px;
  margin: 0 2px;

  opacity: 0.28;
}

// Desktop: Wrapper verhält sich unsichtbar, die Kinder bleiben direkt in
// der Toolbar. Mobil wird daraus die zweite Zeile.
.skill-tree-toolbar__edit-row {
  display: contents;
}

.skill-tree-toolbar .skill-tree-toolbar__subtree-btn {
  position: absolute;
  top: calc(100% + 4px);
  left: 50%;
  z-index: 5;

  transform: translateX(-50%);

  width: 36px;
  height: 26px;
  min-height: 26px;
  padding: 0 !important;

  // Neues Default: gleiche Optik wie „Verbindungen umwandeln“ unter Auswahl.
  background: color-mix(in srgb, var(--q-primary) 38%, transparent) !important;
  color: rgba(255, 255, 255, 0.8) !important;

  border: 1px solid var(--skill-tree-toolbar-accent-border);
  border-radius: 0 0 10px 10px;

  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.25);

  &:hover {
    background: var(--skill-tree-toolbar-accent-hover) !important;
    color: #ffffff !important;
  }

  &--active {
    background: var(--q-primary) !important;
    color: #ffffff !important;

    border-color: var(--skill-tree-toolbar-accent-border);
  }
}

// Optionales Alt-Design (Settings → UI): grauer Rahmen/Hintergrund.
.skill-tree--subtree-legacy .skill-tree-toolbar .skill-tree-toolbar__subtree-btn {
  background: #f5f5f5 !important;
  color: #374151 !important;

  border-color: #d1d5db;

  &:hover {
    background: #ececec !important;
  }

  &--active {
    background: var(--q-primary) !important;
    color: #ffffff !important;

    border-color: var(--skill-tree-toolbar-accent-border);
  }
}

body.body--dark .skill-tree--subtree-legacy .skill-tree-toolbar .skill-tree-toolbar__subtree-btn {
  background: #2a2a2a !important;
  color: #f0f0f0 !important;

  border-color: #3f3f3f;

  &:hover {
    background: #333333 !important;
  }

  &--active {
    background: var(--q-primary) !important;
    color: #ffffff !important;

    border-color: var(--skill-tree-toolbar-accent-border);
  }
}

// AUSWAHLMODUS: Drawer-Schaltfläche unter dem Auswahl-Button
.skill-tree-toolbar__selection-stack {
  position: relative;

  display: inline-flex;
}

.skill-tree-toolbar .skill-tree-toolbar__bulk-btn {
  position: absolute;
  top: calc(100% + 4px);
  left: 50%;
  z-index: 5;

  transform: translateX(-50%);

  width: 36px;
  height: 26px;
  min-height: 26px;
  padding: 0 !important;

  background: var(--q-primary) !important;
  color: #ffffff !important;

  border: 1px solid var(--skill-tree-toolbar-accent-border);
  border-radius: 0 0 10px 10px;

  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.25);

  animation: skill-toolbar-drawer-in 0.16s ease-out;

  &:hover {
    background: var(--skill-tree-toolbar-accent-hover) !important;
  }

  // Ohne Verbindungen in der Auswahl: sichtbar, aber gedimmt.
  &.skill-tree-toolbar__bulk-btn--empty {
    background: color-mix(in srgb, var(--q-primary) 38%, transparent) !important;
    color: rgba(255, 255, 255, 0.8) !important;
  }
}

.skill-tree-toolbar__bulk-badge {
  font-size: 9px;
  font-weight: 700;
}

@keyframes skill-toolbar-drawer-in {
  from {
    opacity: 0;
    transform: translate(-50%, -6px);
  }

  to {
    opacity: 1;
    transform: translate(-50%, 0);
  }
}

.skill-bulk-edge-menu {
  min-width: 260px;

  &__hint {
    max-width: 240px;

    font-size: 12px;
    line-height: 1.35;

    opacity: 0.75;

    white-space: normal;
  }
}

// Aktionen im Edit-Modus: eingefärbt wie zuvor, aber als QBtn mit
// derselben Rahmen-Geometrie wie die Icon-Buttons.
.skill-tree-toolbar .skill-tree-toolbar__action {
  height: 36px;
  min-height: 36px;
  padding: 0 12px !important;

  background: var(--q-secondary) !important;
  color: #ffffff !important;

  border: 1px solid var(--skill-tree-toolbar-secondary-border);
  border-radius: 8px;

  font-size: 14px !important;
  font-weight: 600;

  &:hover {
    background: var(--skill-tree-toolbar-secondary-hover) !important;
  }

  // Dialog offen: Primary.
  &.skill-tree-toolbar__action--accent {
    background: var(--q-primary) !important;

    border-color: var(--skill-tree-toolbar-accent-border);

    &:hover {
      background: var(--skill-tree-toolbar-accent-hover) !important;
    }
  }

  // Nach „Layout anwenden“: Secondary-Fläche läuft als Gradient von links
  // nach rechts über den Button (1,2 s, breiter als der Button).
  &.skill-tree-toolbar__action--applying,
  &.skill-tree-toolbar__action--applying:hover {
    background-color: transparent !important;

    background-image: linear-gradient(
      90deg,
      var(--q-secondary) 0%,
      var(--q-secondary) 35%,
      var(--q-primary) 65%,
      var(--q-primary) 100%
    ) !important;
    background-repeat: no-repeat !important;
    background-position: 100% 0 !important;
    background-size: 300% 100% !important;

    border-color: var(--q-secondary) !important;

    animation: skill-layout-button-fade 1.2s ease-in-out forwards;
  }
}

@keyframes skill-layout-button-fade {
  from {
    background-position: 100% 0;
  }

  to {
    background-position: 0% 0;
  }
}

// VERBINDUNGS-BUBBLE
.skill-edge-bubble {
  position: fixed;
  z-index: 1200;

  transform: translate(-50%, -50%);

  pointer-events: auto;
}

.skill-edge-bubble__bulk-hint {
  margin-top: 2px;
  padding-left: 30px;

  font-size: 11px;
  line-height: 1.35;

  opacity: 0.65;
  white-space: normal;
}

.skill-edge-bubble__btn {
  // Bildschirmgröße: außerhalb des Canvas, daher direkt die Zielgröße.
  width: var(--skilltree-overlay-size, 20px);
  height: var(--skilltree-overlay-size, 20px);
  min-width: var(--skilltree-overlay-size, 20px);
  min-height: var(--skilltree-overlay-size, 20px);
  padding: 0 !important;

  background: var(--sk-overlay-bg, rgba(255, 255, 255, 0.82)) !important;
  color: #222222 !important;

  border: var(--sk-overlay-border, 1px solid transparent) !important;
  border-radius: 50%;

  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);

  font-size: 12px;

  transition: background 0.15s ease;

  &:hover {
    background: var(--sk-overlay-bg-hover, #ffffff) !important;
  }
}

// Die Bubble liegt außerhalb des Canvas und erbt keine Textfarbe.
body.body--dark .skill-edge-bubble__btn {
  color: #f0f0f0 !important;
}

// Kurz-Kürzel der Verbindungstypen (V1–V4) sitzen direkt rechts am
// Linien-Icon (feste Avatar-Spalte): dadurch stehen alle Codes untereinander
// auf gleicher Höhe, unabhängig von der Länge des Labels.
.skill-edge-type-avatar {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.skill-edge-type-code {
  flex: 0 0 auto;

  font-size: 10px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: 0.02em;
  font-variant-numeric: tabular-nums;

  opacity: 0.55;
}

// Linien-Vorschau im Kanten-Menü: zeigt die Strichart, nicht die Farbe.
.skill-edge-type-line {
  display: block;

  width: 22px;

  border-top: 2px solid currentColor;

  opacity: 0.8;

  &--prerequisite {
    border-top-style: solid;
  }

  &--recommended {
    border-top-style: dashed;
  }

  &--possibility {
    border-top-style: dotted;
    border-top-width: 2px;
  }

  &--related {
    border-top-style: dotted;
    border-top-width: 3px;
    opacity: 0.4;
  }
}

// Skilltree-Auswahl: bewusst ohne Rahmen.
.skill-tree-toolbar .skill-tree-toolbar__select {
  min-width: 140px;
  max-width: 200px;

  background: #f5f5f5;
  border: 0;
  border-radius: 8px;

  :deep(.q-field__control) {
    height: 36px;
    min-height: 36px;
    padding: 0 10px;
  }

  :deep(.q-field__native) {
    color: #222;
    font-size: 14px;
  }

  :deep(.q-field__append) {
    height: 36px;
    padding-left: 4px;
  }
}

// Toolbar-Auswahl als Button mit derselben Optik wie das frühere Select.
.skill-tree-toolbar .skill-tree-toolbar__tree-btn {
  min-width: 140px;
  max-width: 200px;
  height: 36px;
  padding: 0 8px 0 10px;

  overflow: hidden;

  background: #f5f5f5;
  border: 0 !important;
  border-radius: 8px;

  box-shadow: none !important;

  color: #222;

  font-size: 14px;
  text-transform: none;

  justify-content: space-between;

  :deep(.q-btn__content) {
    flex-wrap: nowrap;
    justify-content: flex-start;
    overflow: hidden;

    min-width: 0;
  }

  // Quasar legt den Label-Text in einen inneren `.block`-Span.
  :deep(.q-btn__content > .block) {
    display: block;
    flex: 0 1 auto;
    overflow: hidden;

    min-width: 0;

    white-space: nowrap;
    text-overflow: ellipsis;
  }

  // Chevron bleibt fest rechts und bricht nie in die nächste Zeile um.
  :deep(.q-btn__content > .q-icon) {
    flex: 0 0 auto;
  }
}

body.body--dark .skill-tree-toolbar .skill-tree-toolbar__tree-btn {
  background: #2a2a2a;
  color: #f0f0f0;
}

// Phone: Auswahl wird zum kompakten Verwaltungs-Icon (gleiches Menü).
.skill-tree-toolbar .skill-tree-toolbar__tree-btn--icon-only {
  flex: 0 0 32px;
  width: 32px;
  min-width: 32px !important;
  max-width: 32px;
  height: 32px;
  padding: 0 !important;

  justify-content: center;

  :deep(.q-btn__content) {
    justify-content: center;
  }
}

// HINZUFÜGEN-MENÜ
.skill-add-menu {
  padding: 4px 0;
}

.skill-add-menu__header {
  min-height: 40px;
}

.skill-add-menu__hint {
  padding: 0 16px 5px;

  font-size: 10px;
  opacity: 0.55;
}

.skill-add-menu .q-item.skill-add-menu__action--active {
  background: color-mix(in srgb, var(--q-primary) 12%, transparent);
  box-shadow: inset 2px 0 0 var(--q-primary);
}

// SKILLTREE-MENÜ
.skill-tree-menu__toolbar {
  display: flex;
  gap: 4px;

  padding: 8px 8px 4px;
}

/*
 * Zwei gleich breite Tabs (Trees/Skills). Der aktive Tab bekommt nur eine
 * dezente Primary-Tönung (kein Vollflächen-Verlauf), damit die Labels
 * lesbar bleiben. „3 x focus“ sitzt als Icon-Button in der Zeile darunter.
 */
.skill-tree-menu__tab {
  flex: 1 1 0;
  min-width: 0;

  padding: 0 4px;

  border-radius: 8px;

  font-size: 12px;
  color: color-mix(in srgb, currentColor 72%, transparent);

  &--active {
    color: var(--q-primary);

    background: color-mix(in srgb, var(--q-primary) 14%, transparent);
  }

  :deep(.q-btn__content) {
    flex-wrap: nowrap;
    gap: 4px;
    white-space: nowrap;
  }

  :deep(.q-icon) {
    font-size: 18px;
  }
}

/* Lupe links neben den Tabs: klein, dünn, nicht höher als die Tabs. */
.skill-tree-menu__search-btn {
  flex: 0 0 auto;

  width: 28px !important;
  min-width: 28px !important;
  height: 32px !important;
  min-height: 32px !important;
  padding: 0;
}

.skill-search {
  display: flex;
  flex-direction: column;
  gap: 6px;

  width: min(320px, 88vw);
  padding: 8px;
}

.skill-search__sources {
  display: flex;
  flex-wrap: wrap;
  gap: 0 8px;
}

.skill-search__sources :deep(.q-checkbox__label) {
  font-size: 10px;
}

.skill-search__input {
  font-size: 12px;
}

.skill-search__results {
  max-height: min(45vh, 320px);

  overflow-y: auto;
}

.skill-search__list {
  padding: 0;
}

.skill-search__title {
  overflow: hidden;

  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.skill-search__snippet {
  display: -webkit-box;

  overflow: hidden;

  font-size: 10px;
  line-height: 1.35;

  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.skill-search__empty {
  padding: 12px 4px;

  font-size: 11px;
  text-align: center;

  opacity: 0.6;
}

/* Sekundär-Icons rechts unter den Tabs (kontextabhängig + Menübreite). */
.skill-tree-menu__icons {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 2px;

  padding: 0 8px 4px;
}

.skill-tree-menu__body {
  width: var(--skill-tree-menu-width, 320px);
  max-height: min(55vh, 520px);

  padding: 12px;

  // Der Menü-Inhalt scrollt in der Section, nicht das ganze QMenu.
  // Dadurch bleibt der "Skills"-Header bei offener Skilltrees-Section
  // sichtbar.
  overflow-y: auto;
}

// Trees: nur die Liste scrollt; Anlegen/Import/Export/Löschen bleiben fest.
.skill-tree-menu__body--trees {
  display: flex;
  flex-direction: column;

  padding: 0;

  overflow: hidden;
}

// Kein Innenabstand: Kopf, Liste und Footer liegen bündig am Menürand.
.skill-tree-menu__body--trees :deep(.skill-tree-manager__toolbar) {
  padding: 4px 8px;
}

.skill-tree-menu__body--trees :deep(.skill-tree-manager__list-card) {
  padding: 0;
}

.skill-tree-menu__body--trees :deep(.skill-tree-manager__row) {
  padding-right: 0;
  padding-left: 6px;
}

.skill-tree-menu__body--trees :deep(.skill-tree-manager__create) {
  padding: 0;
}

.skill-tree-menu__body--trees :deep(.skill-tree-list) {
  display: flex;
  flex-direction: column;

  min-height: 0;
}

.skill-tree-menu__body--trees :deep(.skill-tree-manager) {
  flex: 1 1 auto;

  min-height: 0;
}

.skill-tree-menu__body--trees :deep(.skill-tree-manager__list-card) {
  flex: 1 1 auto;

  min-height: 0;
  max-height: none;
}

.skill-tree-menu__footer-row {
  flex-shrink: 0;

  padding: 0;
}

// TRAININGS-PLAYLIST
.skill-playlist-badge {
  font-size: 9px;
}

.skill-playlist-menu__body {
  width: 320px;
  padding: 12px;
}

.skill-playlist-menu__title {
  margin-bottom: 8px;

  font-size: 14px;
  font-weight: 700;
}

.skill-playlist-menu__list {
  display: flex;
  flex-direction: column;
  gap: 2px;

  max-height: min(45vh, 320px);
  overflow-y: auto;
}

.skill-playlist-menu__row {
  display: flex;
  align-items: center;
  gap: 6px;

  padding: 4px;

  border-radius: 8px;

  &:hover {
    background: rgba(127, 127, 127, 0.12);
  }
}

.skill-playlist-menu__drag {
  display: inline-flex;
  align-items: center;
  justify-content: center;

  flex-shrink: 0;

  opacity: 0.45;
  cursor: grab;

  &:active {
    cursor: grabbing;
  }
}

.skill-playlist-menu__text {
  flex: 1;
  min-width: 0;
}

.skill-playlist-menu__name {
  overflow: hidden;

  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.skill-playlist-menu__meta {
  overflow: hidden;

  font-size: 10px;

  opacity: 0.6;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.skill-playlist-menu__empty {
  padding: 14px 4px;

  font-size: 12px;
  text-align: center;

  opacity: 0.6;
}

.skill-playlist-menu__actions {
  display: flex;
  flex-direction: column;
  gap: 6px;

  margin-top: 10px;
}

// Mobile: Playlist als Dialog (statt Menü am Toolbar-Button).
.skill-playlist-dialog {
  width: min(420px, 92vw);
}

.skill-playlist-dialog__body {
  max-height: 55vh;
  overflow-y: auto;
  padding-top: 8px;
}

.skill-playlist-dialog__list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.skill-playlist-dialog__row {
  display: flex;
  align-items: center;
  gap: 6px;

  padding: 6px 4px;

  border-radius: 8px;

  &:hover {
    background: rgba(127, 127, 127, 0.12);
  }
}

.skill-playlist-dialog__drag {
  display: inline-flex;
  align-items: center;
  justify-content: center;

  flex-shrink: 0;

  opacity: 0.45;
  cursor: grab;

  &:active {
    cursor: grabbing;
  }
}

.skill-playlist-dialog__text {
  flex: 1;
  min-width: 0;
}

.skill-playlist-dialog__name {
  overflow: hidden;

  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.skill-playlist-dialog__meta {
  overflow: hidden;

  font-size: 10px;

  opacity: 0.6;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.skill-playlist-dialog__empty {
  padding: 14px 4px;

  font-size: 12px;
  text-align: center;

  opacity: 0.6;
}

.skill-playlist-menu__clear {
  align-self: flex-start;
}

.skill-playlist-menu__insert {
  width: 100%;
}

// SKILLS-DEMO (globale Liste)
.skill-tree-menu__body--skills {
  padding-top: 4px;
}

.skill-tree-menu__list {
  display: flex;
  flex-direction: column;
  gap: 2px;

  max-height: 320px;
  overflow-y: auto;
}

.skill-tree-menu__row {
  display: flex;
  flex-direction: column;
  gap: 2px;

  padding: 2px 4px;

  border-radius: 8px;

  cursor: default;

  &:hover {
    background: rgba(127, 127, 127, 0.12);
  }
}

.skill-tree-menu__row-main {
  display: flex;
  align-items: center;
  gap: 4px;
}

// Titel + Leitwert untereinander; der Leitwert ist nur Beschriftung,
// gepflegt wird er im Bearbeiten-Dialog.
.skill-tree-menu__name-block {
  display: flex;
  flex: 1;
  flex-direction: column;

  min-width: 0;
}

.skill-tree-menu__points-hint {
  padding-bottom: 2px;

  font-size: 10.5px;
  line-height: 1.25;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;

  opacity: 0.5;
}

.skill-tree-edit__hint {
  margin-top: 6px;

  font-size: 11px;
  line-height: 1.35;

  opacity: 0.55;
}

// Drag-Handle: nur hier greift das Sortieren, der Rest der Zeile bleibt
// für Checkbox und Tree-Auswahl klickbar.
.skill-tree-menu__drag {
  display: inline-flex;
  align-items: center;
  justify-content: center;

  flex-shrink: 0;

  margin-left: -2px;

  opacity: 0.45;
  cursor: grab;

  &:active {
    cursor: grabbing;
  }
}

.skill-tree-menu__name {
  flex: 1;
  min-width: 0;

  margin: 0;
  padding: 2px 0;

  border: 0;
  background: none;
  color: inherit;

  font: inherit;
  font-size: 13px;
  text-align: left;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;

  cursor: pointer;

  &:hover {
    color: var(--q-primary);
  }

  &:focus-visible {
    outline: 2px solid var(--q-primary);
    outline-offset: 2px;
    border-radius: 4px;
  }
}

// Umbenennen: kompakt, im Ruhezustand dezent, bei Hover/Fokus klar.
.skill-tree-menu__rename {
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  min-width: 24px;
  min-height: 24px;
  padding: 0;

  opacity: 0.55;
}

.skill-tree-menu__row:hover .skill-tree-menu__rename,
.skill-tree-menu__rename:focus-visible {
  opacity: 1;
}

.skill-tree-menu__row--active {
  background: rgba(127, 127, 127, 0.14);
}

.skill-tree-menu__row--active .skill-tree-menu__name {
  color: var(--q-primary);
  font-weight: 700;
}

.skill-tree-menu__row--hidden .skill-tree-menu__name {
  opacity: 0.5;
  text-decoration: line-through;
}

// Badges für Main-/Sub-Tree-Rollen
.skill-tree-menu__badge {
  flex-shrink: 0;

  padding: 1px 5px;

  border-radius: 999px;

  background: color-mix(in srgb, var(--q-primary) 16%, transparent);
  color: var(--q-primary);

  font-size: 9px;
  font-weight: 700;
  line-height: 1.6;
  letter-spacing: 0.02em;
  white-space: nowrap;

  &--sub {
    background: rgba(127, 127, 127, 0.14);
    color: inherit;
    opacity: 0.7;
  }
}

// Sub-Tree-Verwaltung im Menü
.skill-tree-menu__subtree-list {
  display: flex;
  flex-direction: column;
  gap: 2px;

  max-height: 220px;
  overflow-y: auto;
}

.skill-tree-menu__subtree-row {
  display: flex;
  align-items: center;
  gap: 4px;

  padding: 2px 4px;

  border-radius: 8px;

  &:hover {
    background: rgba(127, 127, 127, 0.12);
  }
}

.skill-tree-menu__subtree-count {
  flex-shrink: 0;

  min-width: 20px;

  font-size: 10px;
  text-align: right;
  opacity: 0.5;
}

.skill-tree-menu__hint {
  padding: 2px 4px 4px;

  font-size: 11px;
  opacity: 0.55;
}

.skill-tree-menu__subtree-add {
  margin-top: 2px;

  justify-content: flex-start;
}

.skill-subtree-picker {
  width: min(440px, 92vw);
}

.skill-subtree-picker__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.skill-subtree-picker__hint {
  margin-top: 8px;

  font-size: 11px;
  line-height: 1.4;
  opacity: 0.6;
}

.skill-tree-menu__create {
  display: flex;
  align-items: center;
  gap: 6px;

  margin-top: 8px;
  padding-top: 8px;

  border-top: 1px solid rgba(127, 127, 127, 0.25);

  .q-field {
    flex: 1;
  }
}

.skill-tree-menu__section {
  margin-top: 8px;
  padding-top: 8px;

  border-top: 1px solid rgba(127, 127, 127, 0.25);
}

.skill-tree-menu__section-title {
  margin-bottom: 4px;

  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  opacity: 0.55;
}

.skill-tree-menu__io {
  display: flex;
  gap: 4px;
}

.skill-tree-menu__io-btn {
  flex: 1;
}

.skill-tree-menu__file {
  display: none;
}

.skill-tree-menu__danger {
  padding: 0;
}

// Löschen-Button bleibt einzeilig; lange Tree-Titel werden gekürzt.
.skill-tree-menu__danger-btn :deep(.q-btn__content) {
  overflow: hidden;

  white-space: nowrap;
  text-overflow: ellipsis;
}

// SETTINGS
.skill-tree-settings {
  position: relative;
}

/* Layout-Menü: QMenu wird in ein Portal gerendert → global stylen. */
:global(.q-menu.skill-layout-menu) {
  max-width: calc(100vw - 24px);
  /* QMenu scrollt sonst selbst (65vh) und nimmt den Footer mit. */
  max-height: calc(100vh - 24px);

  overflow: hidden;

  border-radius: 12px;
}

:global(.skill-layout-menu__body) {
  display: flex;
  flex-direction: column;

  width: 320px;
  max-width: calc(100vw - 32px);
  max-height: calc(100vh - 120px);
}

/* Nur der Inhalt scrollt; der Footer (Schließen/Anwenden) bleibt stehen. */
:global(.skill-layout-menu__scroll) {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 10px;

  min-height: 0;
  padding: 14px;

  overflow-y: auto;
  overscroll-behavior: contain;
}

:global(.skill-layout-menu__title) {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;

  opacity: 0.7;
}

// Eingeklappte Layout-Vorlagen-Sektion im Layout-Menü (kompakter Kopf).
:global(.skill-layout-menu__expansion
  > .q-expansion-item__container > .q-item) {
  min-height: 32px;

  padding: 2px 6px;
}

:global(.skill-layout-menu__expansion .q-expansion-item__icon-section) {
  min-width: 24px;

  padding: 0;
}

:global(.skill-layout-menu__expansion
  .q-expansion-item__icon-section .q-icon) {
  font-size: 16px;
}

:global(.skill-layout-menu__expansion .q-item__label) {
  font-size: 12px;
  font-weight: 600;
  line-height: 1.2;
}

:global(.skill-layout-menu__expansion .q-item__label--caption) {
  margin-top: 1px;

  font-size: 10px;
  font-weight: 400;

  opacity: 0.55;
}

:global(.skill-layout-menu__expansion .q-expansion-item__toggle-section) {
  min-width: 20px;

  margin-left: auto;
}

:global(.skill-layout-menu__expansion .q-expansion-item__toggle-icon) {
  font-size: 18px;

  opacity: 0.65;
}

:global(.skill-layout-menu__expansion .q-expansion-item__content) {
  padding-top: 2px;
}

:global(.skill-layout-menu__connections) {
  display: flex;
  flex-direction: column;
  gap: 10px;

  padding-top: 2px;
}

:global(.skill-layout-menu__layers) {
  display: flex;
  flex-direction: column;
  gap: 1px;

  margin: 0 -6px;
}

:global(.skill-layout-menu__layers-head) {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

:global(.skill-layout-menu__layers--custom) {
  margin: 0;
}

:global(.skill-layout-menu__layer-drag) {
  cursor: grab;

  opacity: 0.55;

  touch-action: none;
  user-select: none;
  -webkit-touch-callout: none;
}

:global(.skill-layout-menu__layer--drag-ghost) {
  opacity: 0.35;
}

:global(.skill-layout-menu__layer) {
  min-height: 28px;
  border-radius: 6px;

  font-size: 12px;
}

:global(.skill-layout-menu__layer--active) {
  background: color-mix(in srgb, var(--q-primary) 12%, transparent);
}

:global(.skill-layout-menu__layer--add) {
  opacity: 0.65;
}

:global(.skill-layout-menu__layer-actions) {
  display: flex;
  flex-direction: row;
  gap: 0;
}

:global(.skill-layout-menu__layer-state) {
  margin-left: 3px;

  font-size: 10.5px;

  opacity: 0.6;
}

:global(.skill-layout-menu__hint),
:global(.skill-layout-menu__caption) {
  font-size: 11px;
  line-height: 1.35;

  opacity: 0.6;
}

:global(.skill-layout-menu__caption--warn) {
  color: var(--q-warning);

  opacity: 1;
}

:global(.skill-layout-menu__field) {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

:global(.skill-layout-menu__label-row) {
  display: flex;
  align-items: center;
  gap: 4px;
}

:global(.skill-layout-menu__label) {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;

  opacity: 0.55;
}

:global(.skill-layout-menu__toggle) {
  min-height: 28px;
  padding: 0;
}

:global(.skill-layout-menu__toggle .q-toggle__label) {
  font-size: 12px;
}

:global(.skill-layout-menu__mode-tabs) {
  width: 100%;
}

:global(.skill-layout-menu__mode-tabs .q-btn) {
  min-width: 0;
  padding: 0 3px;
  font-size: 10.5px;
  line-height: 1.15;
  letter-spacing: 0;
}

:global(.skill-layout-menu__mode-tabs .q-btn__content) {
  flex-wrap: nowrap;
  white-space: nowrap;
}

:global(.skill-layout-menu__mode-tabs .q-btn .q-icon) {
  font-size: 13px;
}

:global(.skill-layout-menu__mode-tabs .q-btn .q-icon.on-left) {
  margin-right: 4px;
}

:global(.skill-layout-menu__actions) {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 8px;

  padding: 10px 14px 14px;
}

// QMenu wird in ein Portal gerendert: Der Menü-Root trägt kein
// Scope-Attribut, deshalb :global.
:global(.skill-tree-settings__menu) {
  width: 340px;
  max-width: calc(100vw - 24px);
  max-height: calc(100vh - 24px);

  overflow: hidden;

  background: white;
  border: 1px solid #ddd;
  border-radius: 12px;

  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);

  color: #222;
}

/* Nur die aufgeklappte Sektion scrollt – nie das Menü selbst. Quasar
   kennt kein `content-class`; daher direkt den Content-Container stylen.
   Die Höhe kommt dynamisch aus `measureSettingsMenu()`. */
:global(.skill-tree-settings__menu .q-expansion-item__content) {
  max-height: var(--skill-settings-panel-max, calc(100vh - 320px));

  overflow-y: auto !important;
  overflow-x: hidden;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
}

/* Dünne Sektions-Köpfe: kompakte Höhe, Icon links, Chevron rechts. */
:global(.skill-tree-settings__menu
  .q-expansion-item > .q-expansion-item__container > .q-item) {
  min-height: 32px;

  padding: 0 8px;
}

:global(.skill-tree-settings__menu .q-expansion-item__icon-section) {
  min-width: 26px;

  padding: 0;
}

:global(.skill-tree-settings__menu .q-expansion-item__icon-section .q-icon) {
  font-size: 18px;
}

:global(.skill-tree-settings__menu .q-expansion-item .q-item__label) {
  font-size: 13px;
  font-weight: 600;
  line-height: 1.2;
}

:global(.skill-tree-settings__menu .q-expansion-item__toggle-section) {
  min-width: 22px;

  margin-left: auto;
}

:global(.skill-tree-settings__menu .q-expansion-item__toggle-icon) {
  font-size: 20px;

  opacity: 0.65;
}

.skill-tree-settings__list {
  display: flex;
  flex-direction: column;

  max-height: calc(100vh - 24px);

  overflow: hidden;
}

.skill-tree-settings__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;

  padding: 8px 10px 2px 16px;
}

.skill-tree-settings__title {
  padding-top: 0;

  font-size: 14px;
  font-weight: 700;
}

/* Globaler Einstellungs-Dialog: eigener Scrollbereich. */
.skill-tree-settings__dialog {
  max-height: min(70vh, 560px);

  padding: 4px 0 8px;

  overflow-y: auto;
  overscroll-behavior: contain;
}

.skill-tree-teleport-dialog {
  display: flex;
  flex-direction: column;
  gap: 10px;

  padding: 8px 16px 16px;
}

.skill-tree-teleport-dialog__hint {
  font-size: 11px;
  line-height: 1.35;

  opacity: 0.6;
}

.skill-tree-settings__section {
  padding: 6px 0 10px;

  // Kompakte Sektion: nur Selects, keine Beschreibungen.
  &--tight {
    padding-top: 2px;
    padding-bottom: 4px;

    display: flex;
    flex-direction: column;
    gap: 2px;
  }
}

.skill-tree-settings__field {
  padding: 6px 16px 12px;

  // Dünnes Feld ohne Hint (z. B. Dieser-Tree-Selects).
  &--tight {
    padding: 2px 16px;

    :deep(.q-field--dense .q-field__control) {
      min-height: 32px;
    }
  }

  // Einzeilige Felder: Label links, Bedienelement rechts.
  &--inline {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;

    padding-top: 4px;
    padding-bottom: 4px;
  }
}

.skill-tree-settings__button-style {
  flex: 0 0 auto;
}

// Kompakte Variante (UI-Sektion): engere Abstände, dichtere Toggles.
.skill-tree-settings__section--dense {
  padding: 2px 0 6px;

  .skill-tree-settings__field {
    padding: 2px 12px 6px;
  }

  .skill-tree-settings__label {
    margin-bottom: 2px;

    font-size: 11px;
  }

  .skill-tree-settings__hint {
    margin-top: 2px;

    font-size: 10px;
    line-height: 1.25;
  }

  :deep(.q-btn) {
    min-height: 22px !important;

    padding: 0 6px !important;

    font-size: 11px;
  }

  :deep(.q-btn-group) {
    gap: 2px;
  }
}

.skill-tree-settings__select {
  width: 100%;

  font-size: 13px;
}

/* Color-Design: fünf Rarity-Punkte statt Textlabel. */
.skill-color-select :deep(.q-field__control) {
  min-height: 28px;
}

.skill-color-dots {
  display: flex;
  align-items: center;
  gap: 4px;
}

.skill-color-row {
  display: flex;
  align-items: center;
  gap: 8px;

  min-width: 0;
}

.skill-color-design-label {
  overflow: hidden;

  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
  text-overflow: ellipsis;

  opacity: 0.8;
}

.skill-color-dot {
  display: inline-block;

  width: 10px;
  height: 10px;

  border-radius: 50%;

  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.18);
}

/* Other-Nodes-Designs: Rand-, Glow- und Flächenindikator je Option. */
.skill-other-option__row {
  display: flex;
  align-items: center;
  gap: 6px;

  min-width: 0;
}

.skill-other-option__icons {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  gap: 3px;
}

.skill-other-option__icon {
  color: inherit;
}

.skill-other-option__icon--off {
  opacity: 0.16;
}

.skill-other-option__surface {
  display: inline-block;

  width: 10px;
  height: 10px;

  border-radius: 50%;

  box-shadow: inset 0 0 0 1px rgba(127, 127, 127, 0.4);
}

.skill-other-option__surface--off {
  background: transparent;

  opacity: 0.18;
}

.skill-other-option__label {
  overflow: hidden;

  white-space: nowrap;
  text-overflow: ellipsis;
}

/* Glow-Systeme: Farbpunkte + Label in der Optionszeile. */
.skill-glow-option__row {
  display: flex;
  align-items: center;
  gap: 8px;

  min-width: 0;
}

.skill-glow-option__label {
  overflow: hidden;

  white-space: nowrap;
  text-overflow: ellipsis;
}

.skill-tree-settings__option {
  padding: 8px 16px;

  &--compact {
    padding-top: 4px;
    padding-bottom: 4px;
  }

  &--disabled {
    opacity: 0.45;
  }

  :deep(.q-item__label--caption) {
    font-size: 11px;
    line-height: 1.3;
  }
}

/* Einzeilige Toggle-Zeilen (Darstellung): Label links, Schalter rechts. */
.skill-tree-settings__toggle-row {
  min-height: 28px;
  padding-top: 1px;
  padding-bottom: 1px;

  cursor: pointer;

  :deep(.q-item__label) {
    font-size: 13px;
    line-height: 1.2;
  }

  :deep(.q-toggle) {
    min-height: 0;
    padding: 0;
  }
}

// Verbindungs-Vorschau im Select (gleiche Linien wie im Kantenmenü).
.skill-tree-settings__edge-value {
  display: flex;
  align-items: center;
  gap: 8px;

  .skill-edge-type-line {
    flex: 0 0 auto;
    color: currentColor;
  }
}

.skill-tree-settings__hint {
  margin-top: 6px;

  font-size: 11px;
  line-height: 1.35;

  opacity: 0.55;
}

// Einzeilige Steuerzeile: Control nimmt den Platz, MiniInfoIcon sitzt rechts
// daneben in derselben Zeile (ersetzt Beschreibungen unter dem Feld).
.skill-tree-settings__control-row {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;

  .skill-tree-settings__select {
    flex: 1 1 auto;
    min-width: 0;
  }

  .skill-tree-settings__shape-toggle {
    flex: 1 1 auto;
    min-width: 0;
    margin: 0;
  }
}

.skill-tree-settings__toggle-control {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 2px;
}

.skill-tree-settings__hint-icon {
  flex: 0 0 auto;
}

/* Kopf: Tree-Name + Scope-Badge. */
.skill-tree-settings__scope-line {
  display: flex;
  align-items: center;
  gap: 8px;

  padding: 0 16px 8px;

  font-size: 12px;
}

.skill-tree-settings__scope-name {
  overflow: hidden;

  font-weight: 600;

  white-space: nowrap;
  text-overflow: ellipsis;
}

.skill-tree-settings__scope-badge {
  padding: 1px 6px;

  border: 1px solid color-mix(in srgb, var(--q-primary) 50%, transparent);
  border-radius: 999px;

  background: color-mix(in srgb, var(--q-primary) 14%, transparent);
  color: var(--q-primary);

  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

/* Vorschau + Override-Zeilen im Dieser-Tree-Block. */
.skill-tree-settings__appearance-preview {
  padding: 0 16px 4px;

  font-size: 10px;
  line-height: 1.3;

  opacity: 0.62;
}

.skill-tree-settings__override-row {
  display: flex;
  align-items: center;
  gap: 4px;

  padding: 2px 12px 2px 16px;

  :deep(.q-field--dense .q-field__control) {
    min-height: 32px;
  }

  .skill-tree-settings__select {
    flex: 1 1 auto;
    min-width: 0;
  }
}

.skill-tree-settings__shape-toggle {
  display: flex;

  margin: 2px 16px 6px;

  border-radius: 8px;

  :deep(.q-btn) {
    flex: 1 1 0;

    min-height: 28px;
    padding: 0 8px;

    border-radius: 6px;

    font-size: 11px;
    font-weight: 600;
  }
}

// Kleine Überschrift für abgegliederte Settings-Sektionen.
.skill-tree-settings__growth-row {
  display: flex;
  gap: 6px;

  :deep(.q-field) {
    flex: 1;
    min-width: 0;
  }
}

.skill-tree-settings__info-row {
  display: flex;
  align-items: center;
  gap: 5px;

  padding: 0 16px 2px;

  font-size: 10px;

  opacity: 0.55;
}

.skill-tree-settings__section-title {
  margin-top: 10px;
  margin-bottom: 6px;

  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;

  opacity: 0.7;
}

// Charakterwerte pro Tree: scrollbare, kompakte Liste.
.skill-tree-settings__label {
  font-size: 12px;
  font-weight: 600;
}

// Vier kombinierbare Fortschritts-Bausteine als Checkboxen.
.skill-tree-settings__progress-modes {
  display: flex;
  flex-direction: column;
  gap: 2px;

  margin-top: 4px;
}

.skill-tree-settings__subfield {
  margin-top: 10px;
  padding: 10px 0 0 12px;

  border-left: 2px solid rgba(127, 127, 127, 0.18);

  &--disabled {
    opacity: 0.5;
  }
}

.skill-tree-settings__badge-placement {
  margin-top: 6px;
}

// DARK MODE: Toolbar + Settings-Menü
body.body--dark .skill-tree-toolbar {
  --skill-tree-toolbar-active-border: color-mix(in srgb, var(--q-primary) 55%, white);
  --skill-tree-toolbar-active-text: color-mix(in srgb, var(--q-primary) 70%, white);

  background: #1f1f1f;
  border-color: #3a3a3a;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
}

body.body--dark .skill-tree-toolbar .skill-tree-toolbar__action {
  background: var(--q-secondary) !important;
  color: #ffffff !important;

  border-color: var(--skill-tree-toolbar-secondary-border);

  &:hover {
    background: var(--skill-tree-toolbar-secondary-hover) !important;
  }

  &.skill-tree-toolbar__action--accent {
    background: var(--q-primary) !important;

    border-color: var(--skill-tree-toolbar-accent-border);

    &:hover {
      background: var(--skill-tree-toolbar-accent-hover) !important;
    }
  }

  &.skill-tree-toolbar__action--applying,
  &.skill-tree-toolbar__action--applying:hover {
    background-color: transparent !important;

    background-image: linear-gradient(
      90deg,
      var(--q-secondary) 0%,
      var(--q-secondary) 35%,
      var(--q-primary) 65%,
      var(--q-primary) 100%
    ) !important;
    background-repeat: no-repeat !important;
    background-position: 100% 0 !important;
    background-size: 300% 100% !important;

    border-color: var(--q-secondary) !important;

    animation: skill-layout-button-fade 1.2s ease-in-out forwards;
  }
}

body.body--dark .skill-tree-toolbar .skill-tree-toolbar__select {
  background: #2a2a2a;

  :deep(.q-field__native) {
    color: #f0f0f0;
  }

  :deep(.q-field__append) {
    color: #f0f0f0;
  }
}

:global(body.body--dark .skill-tree-settings__menu) {
  background: #1f1f1f;
  border-color: #3a3a3a;

  color: #f0f0f0;

  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55);
}

// Zwei Sections (Skilltrees/Skills) können höher werden als der Viewport.
:global(.skill-tree-menu) {
  max-height: min(82vh, 760px);
  overflow-y: auto;
}

// Optik (Background, Border, Schatten) kommt ausschließlich aus
// `QMenuWrapper`; hier keine eigenen Farben mehr, damit Lern-Tour- und
// Skilltree-Menü identisch aussehen.

// DETAIL VIEW
.skill-detail-panel__description {
  margin-top: 20px;

  font-size: 14px;
  line-height: 1.5;

  opacity: 0.8;
}

// Gemeinsame Textblöcke (Beschreibung + Notiz) – eigene Komponente.
.skill-detail-panel__description-area {
  margin-top: 16px;
}

.skill-detail-panel__note-edit {
  padding-top: 12px;

  border-top: 1px dashed rgba(127, 127, 127, 0.3);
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

/* Edit-Modus: Tree-Cap ändern (die fünf Stufen wachsen mit). */
.skill-detail-panel__mastery-cap {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;

  margin-top: 8px;
  padding-top: 8px;

  border-top: 1px solid color-mix(in srgb, currentColor 10%, transparent);
}

.skill-detail-panel__mastery-cap-label {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;

  opacity: 0.65;
}

.skill-detail-panel__mastery-cap-input {
  width: 110px;
}

.skill-detail-panel__mastery-cap-steps {
  flex: 1 1 100%;

  font-size: 10px;
  letter-spacing: 0.02em;

  opacity: 0.55;
}

.skill-detail-panel__level-caption {
  margin-top: 4px;

  font-size: 11px;
  text-align: center;

  opacity: 0.65;
}

.skill-detail-panel__level-progress {
  margin-top: 5px;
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

// QUELLEN-INHALT
.skill-detail-panel__source {
  display: flex;
  gap: 8px;
}

.skill-detail-panel__source-icon {
  flex: none;
  margin-top: 2px;

  color: var(--q-primary);
}

.skill-detail-panel__source-body {
  min-width: 0;
}

.skill-detail-panel__source-link {
  display: block;

  font-size: 14px;
  font-weight: 600;
  overflow-wrap: anywhere;

  color: var(--q-primary);
  text-decoration: none;
}

.skill-detail-panel__source-link:hover {
  text-decoration: underline;
}

.skill-detail-panel__source-missing {
  font-size: 14px;
  opacity: 0.6;
}

.skill-detail-panel__source-note {
  margin-top: 2px;

  font-size: 12px;
  white-space: pre-wrap;
  opacity: 0.75;
}

// MOBILE DETAIL SHEET
.skill-detail-panel__drag-handle {
  display: none;
}

.skill-detail-panel__scroll {
  flex: 1 1 auto;

  min-height: 0;

  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;

  padding: 16px var(--skill-detail-pad-x);
}

/*
 * Badges (Rarity/Status/Fokus) + Verweis sitzen als fixierter Footer
 * unten; nur der Inhalt darüber scrollt.
 */
.skill-detail-panel__footer {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 8px;

  padding: var(--skill-detail-pad-y) var(--skill-detail-pad-x);
}

.skill-detail-panel__footer .skill-detail-panel__badge-toolbar {
  flex: 1;
  min-width: 0;
}

// Footer-Iconbutton: gleiche Höhe wie die Chips.
.skill-detail-panel__footer-btn {
  width: 22px;
  min-width: 22px;
  height: 22px;
  min-height: 22px;
  padding: 0;
}

// Trennlinien: Header/Footer bleiben stehen, nur der Inhalt scrollt.
// Farbe folgt dynamisch der Panel-Border (Rarity); volle Panelbreite.
.skill-detail-panel__separator {
  flex: 0 0 1px;

  width: 100%;
  height: 1px;
  min-height: 1px;
  max-height: 1px;
  margin: 0;

  box-sizing: border-box;

  border: 0 !important;
  background: color-mix(
    in srgb,
    var(--skill-detail-rarity-color) 55%,
    transparent
  ) !important;

  opacity: 0.5;
}

// Default/Weiß (common): Trennlinie noch zurückhaltender; gemeisterte
// Common-Skills behalten den Gold-Trenner (mastered überschreibt Rarity).
.skill-detail-panel--rarity-common:not(.skill-detail-panel--mastered)
  .skill-detail-panel__separator {
  opacity: 0.3;
}

// MOBILE LAYOUT
@media (max-width: 600px) {
  .skill-detail-panel__separator {
    display: block;

    flex-shrink: 0;
  }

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
    justify-content: center;

    min-height: 52px;
    padding: 6px 16px;
  }

  // SCROLLABLE CONTENT
  .skill-detail-panel__scroll {
    flex: 1;

    min-height: 0;

    overflow-y: auto;
    overflow-x: hidden;

    padding: 16px;

    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch;
  }

  // FOOTER (fixiert)
  .skill-detail-panel__footer {
    margin-top: 0;
    padding: 12px 16px calc(12px + env(safe-area-inset-bottom, 0px));

    background: inherit;
  }

  // VIDEO SHOULD USE THE FULL AVAILABLE WIDTH
  .skill-detail-panel__content-block--video {
    margin-left: -16px;
    margin-right: -16px;

    width: calc(100% + 32px);
  }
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
.skill-detail-panel__mastery-style {
  margin-bottom: 8px;
}

// Kompaktes Menu hinter dem Zahnrad (je ein Select für Mastery bzw. XP).
.skill-progress-menu {
  min-width: 220px;
  max-width: min(280px, 90vw);
}

.skill-progress-menu__body {
  padding: 12px;
}

.skill-progress-menu__title {
  margin-bottom: 8px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.7;
}

.skill-detail-panel__field-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;

  label {
    margin-bottom: 0;
  }
}

/* Balken + Zahnrad in einer Zeile (nur Edit). Im View-Modus entfällt
   der Button, der Balken nutzt dort die volle Breite. */
.skill-detail-panel__bar-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.skill-detail-panel__bar-row-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;

  min-width: 0;
}

.skill-detail-panel__bar-off {
  font-size: 10px;
  letter-spacing: 0.02em;

  opacity: 0.6;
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

// Kategorie-Auswahl vor dem Tracken eines Skill-Videos
.skill-video-track-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;

  width: 240px;
  padding: 12px;
}

.skill-video-track-panel__title {
  font-size: 13px;
  font-weight: 600;
}

.skill-video-track-panel__select {
  width: 100%;
}

.skill-video-track-panel__actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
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

// Minuten-Tageswert (XP) neben dem Reps-Chip.
.skill-detail-panel__training-minutes {
  padding: 2px 10px;

  border: 1px solid rgba(96, 165, 250, 0.65);
  border-radius: 999px;

  font-size: 12px;
  font-weight: 600;
  color: rgba(96, 165, 250, 0.95);

  &--workout {
    border-color: rgba(245, 158, 11, 0.65);
    color: rgba(245, 158, 11, 0.95);
  }
}

.skill-detail-panel__training-log {
  width: 100%;
}

</style>
