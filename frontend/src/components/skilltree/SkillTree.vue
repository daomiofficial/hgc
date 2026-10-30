<template>
  <!-- SKILLTREE CANVAS -->
  <div
    class="skill-tree"
    :class="[
      `skill-tree--${skillTreeSettingsStore.design}`,
      {
        'skill-tree--selection-mode': isSelectionMode,
        'skill-tree--space-panning': isSpacePanning,
        'skill-tree--uniform-node-size': isUniformNodeSizeTree
      }
    ]"
    :style="uniformNodeSizeStyle"
    @pointerup="handleVueFlowPointerUp"
    @pointercancel="handleVueFlowPointerCancel"
    @pointermove.passive="handleEdgeHover"
    @wheel.passive="startZoomInteraction"
  >

    <!-- TOOLBAR -->
    <div class="skill-tree-toolbar">
      <!-- SKILLTREE-VERWALTUNG -->
      <q-btn
        class="skill-tree-toolbar__icon-btn"
        icon="mdi-library-outline"
        dense
        flat
        aria-label="Skilltrees verwalten"
      >
        <q-tooltip>Skilltrees verwalten</q-tooltip>

        <q-menu
          v-model="showTreeMenu"
          class="skill-tree-menu"
          anchor="bottom left"
          self="top left"
        >
          <div class="skill-tree-menu__body">
            <div class="skill-tree-menu__title">
              Skilltrees
            </div>

            <VueDraggable
              v-model="orderedSkillTreeEntries"
              :animation="150"
              handle=".skill-tree-menu__drag"
              class="skill-tree-menu__list"
            >
              <div
                v-for="tree in orderedSkillTreeEntries"
                :key="tree.id"
                class="skill-tree-menu__row"
                :class="{
                  'skill-tree-menu__row--hidden': isSkillTreeHidden(tree.id),
                  'skill-tree-menu__row--active': tree.id === activeSkillTreeId
                }"
              >
                <span
                  class="skill-tree-menu__drag"
                  @click.stop.prevent
                >
                  <q-icon
                    name="mdi-drag-vertical"
                    size="16px"
                  />
                </span>

                <q-checkbox
                  :model-value="!isSkillTreeHidden(tree.id)"
                  dense
                  :aria-label="`${tree.title} ${isSkillTreeHidden(tree.id) ? 'einblenden' : 'ausblenden'}`"
                  @update:model-value="setSkillTreeVisibility(tree.id, $event)"
                />

                <button
                  type="button"
                  class="skill-tree-menu__name"
                  :title="`${tree.title} laden`"
                  @click="loadSkillTreeFromMenu(tree.id)"
                >
                  {{ tree.title }}
                </button>
              </div>
            </VueDraggable>

            <!-- NEUER SKILLTREE -->
            <div class="skill-tree-menu__create">
              <q-input
                v-model="newSkillTreeTitle"
                dense
                outlined
                placeholder="Neuer Skilltree"
                @keyup.enter="createSkillTree"
              />

              <q-btn
                flat
                dense
                round
                icon="mdi-plus"
                aria-label="Skilltree anlegen"
                :disable="!newSkillTreeTitle.trim()"
                @click="createSkillTree"
              />
            </div>

            <!-- IMPORT / EXPORT -->
            <div class="skill-tree-menu__section">
              <div class="skill-tree-menu__section-title">
                Import / Export
              </div>

              <div class="skill-tree-menu__io">
                <q-btn
                  flat
                  dense
                  no-caps
                  icon="mdi-upload-outline"
                  label="Import"
                  class="skill-tree-menu__io-btn"
                  @click="triggerSkillTreeImport"
                >
                  <q-tooltip>Skilltree aus JSON importieren</q-tooltip>
                </q-btn>

                <q-btn
                  flat
                  dense
                  no-caps
                  icon="mdi-download-outline"
                  label="Export"
                  class="skill-tree-menu__io-btn"
                  @click="exportActiveSkillTree"
                >
                  <q-tooltip>Aktuellen Skilltree als JSON speichern</q-tooltip>
                </q-btn>

                <input
                  ref="skillTreeFileInput"
                  type="file"
                  accept=".json,application/json"
                  class="skill-tree-menu__file"
                  @change="handleSkillTreeFile"
                >
              </div>
            </div>

            <div class="skill-tree-menu__danger">
              <q-btn
                flat
                dense
                no-caps
                color="negative"
                icon="mdi-trash-can-outline"
                class="full-width"
                :label="`Aktuellen Skilltree löschen (${activeSkillTreeTitle})`"
                @click="requestDeleteActiveSkillTree"
              />
            </div>
          </div>
        </q-menu>
      </q-btn>

      <q-select
        :model-value="activeSkillTreeId"
        :options="skillTreeOptions"
        class="skill-tree-toolbar__select"
        dense
        borderless
        emit-value
        map-options
        options-dense
        aria-label="Skilltree auswählen"
        @update:model-value="switchSkillTree"
      />

      <!-- VIEW / EDIT UMSCHALTER -->
      <q-btn
        class="skill-tree-toolbar__icon-btn"
        :icon="isEditMode ? 'mdi-pencil-outline' : 'mdi-eye-outline'"
        dense
        flat
        :aria-label="isEditMode ? 'Zur Ansicht wechseln' : 'Bearbeiten aktivieren'"
        :aria-pressed="isEditMode"
        @click="isEditMode = !isEditMode"
      >
        <q-tooltip>
          {{ isEditMode ? 'Zur Ansicht wechseln' : 'Bearbeiten aktivieren' }}
        </q-tooltip>
      </q-btn>

      <!-- NUR IM EDIT-MODUS: STRUKTUR ÄNDERN -->
      <template v-if="isEditMode">
        <!-- AUSWAHLMODUS: Links-Drag zieht eine Auswahlbox -->
        <q-btn
          class="skill-tree-toolbar__icon-btn skill-tree-toolbar__desktop-edit"
          :class="{'skill-tree-toolbar__icon-btn--active': isSelectionMode}"
          icon="mdi-selection"
          dense
          flat
          :aria-label="isSelectionMode ? 'Auswahlmodus beenden' : 'Auswahlmodus aktivieren'"
          :aria-pressed="isSelectionMode"
          @click="isSelectionMode = !isSelectionMode"
        >
          <q-tooltip>
            {{ isSelectionMode
              ? 'Auswahlmodus aktiv: Links ziehen = Auswahlbox. Pannen mit Leertaste + Ziehen.'
              : 'Auswahlmodus: Mehrere Nodes per Box markieren' }}
          </q-tooltip>
        </q-btn>

        <!-- + SKILL BUTTON -->
        <q-btn
          class="skill-tree-toolbar__action skill-tree-toolbar__desktop-edit"
          dense
          flat
          no-caps
          aria-label="Neuen Skill anlegen"
          @click="addSkill"
        >
          <q-icon
            name="add"
            size="18px"
          />

          <span class="skill-tree-toolbar__label q-ml-xs">
            Neuer Skill
          </span>

          <q-tooltip>Neuen Skill anlegen</q-tooltip>
        </q-btn>

        <!-- + SKILL EINFÜGEN (nur wenn etwas kopiert wurde) -->
        <q-btn
          v-if="hasSkillClipboard"
          class="skill-tree-toolbar__action skill-tree-toolbar__desktop-edit"
          dense
          flat
          no-caps
          :aria-label="`„${skillClipboardLabel}“ einfügen`"
          @click="pasteSkill"
        >
          <q-icon
            name="mdi-content-paste"
            size="18px"
          />

          <span class="skill-tree-toolbar__label q-ml-xs">
            Skill einfügen
          </span>

          <q-tooltip>„{{ skillClipboardLabel }}“ einfügen</q-tooltip>
        </q-btn>

        <!-- LAYOUT -->
        <q-btn
          class="skill-tree-toolbar__action skill-tree-toolbar__desktop-edit"
          dense
          flat
          no-caps
          aria-label="Skilltree automatisch layouten"
          @click="showLayoutConfirm = true"
        >
          <span class="skill-tree-toolbar__label">
            ✨ Layout
          </span>

          <span class="skill-tree-toolbar__icon">
            ✨
          </span>

          <q-tooltip>Skilltree automatisch layouten</q-tooltip>
        </q-btn>

      </template>

      <!-- MOBIL: Die Toolbar-Aktionen in einem Menü bündeln, damit die
           Leiste auf schmalen Screens nicht überläuft. Vollbild ist auch
           außerhalb des Edit-Modus verfügbar. -->
      <q-btn
        class="skill-tree-toolbar__icon-btn skill-tree-toolbar__mobile-menu"
        icon="mdi-dots-horizontal"
        dense
        flat
        aria-label="Weitere Optionen"
      >
        <q-menu
          anchor="bottom right"
          self="top right"
        >
          <q-list dense style="min-width: 220px">
            <template v-if="isEditMode">
              <q-item
                clickable
                v-close-popup
                @click="isSelectionMode = !isSelectionMode"
              >
                <q-item-section avatar>
                  <q-icon
                    name="mdi-selection"
                    size="18px"
                  />
                </q-item-section>

                <q-item-section>Auswahlmodus</q-item-section>

                <q-item-section
                  v-if="isSelectionMode"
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
                @click="addSkill"
              >
                <q-item-section avatar>
                  <q-icon
                    name="add"
                    size="18px"
                  />
                </q-item-section>

                <q-item-section>Neuer Skill</q-item-section>
              </q-item>

              <q-item
                v-if="hasSkillClipboard"
                clickable
                v-close-popup
                @click="pasteSkill"
              >
                <q-item-section avatar>
                  <q-icon
                    name="mdi-content-paste"
                    size="18px"
                  />
                </q-item-section>

                <q-item-section>
                  „{{ skillClipboardLabel }}“ einfügen
                </q-item-section>
              </q-item>

              <q-item
                clickable
                v-close-popup
                @click="showLayoutConfirm = true"
              >
                <q-item-section avatar>
                  <q-icon
                    name="auto_awesome"
                    size="18px"
                  />
                </q-item-section>

                <q-item-section>Layout</q-item-section>
              </q-item>

              <q-separator v-if="AppFullscreen.isCapable"/>
            </template>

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
      </q-btn>

      <!-- SETTINGS -->
      <div class="skill-tree-settings">
        <q-btn
          class="skill-tree-toolbar__icon-btn"
          icon="mdi-cog-outline"
          dense
          flat
          aria-label="Skilltree-Einstellungen"
          @click="showSettings = !showSettings"
        >
          <q-tooltip>Skilltree-Einstellungen</q-tooltip>
        </q-btn>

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

          <label class="skill-tree-settings__option">
            <input
              v-model="skillTreeSettingsStore.transparentMode"
              type="checkbox"
            />

            <span>Transparentes Design</span>
          </label>

          <div class="skill-tree-settings__hint">
            Verfügbare und gesperrte Skills treten in den Hintergrund.
          </div>

          <label class="skill-tree-settings__option">
            <input
              v-model="skillTreeSettingsStore.connectionArrows"
              type="checkbox"
            />

            <span>Pfeile an Verbindungen</span>
          </label>

          <div class="skill-tree-settings__hint">
            Zeigt an jeder Verbindung eine Pfeilspitze in der Linienfarbe.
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

      <!-- HEADER- & SEITEN-MENÜ
           Nur sichtbar, wenn der Header ausgeblendet ist. Auf dem Canvas gibt
           es kein Scrollen, also braucht es hier einen direkten Zugang. -->
      <q-btn
        v-if="!layoutHeaderStore.headerVisible"
        class="skill-tree-toolbar__icon-btn"
        icon="mdi-dots-vertical"
        dense
        flat
        aria-label="Header anzeigen und Seite wechseln"
      >
        <q-tooltip>Header anzeigen / Seite wechseln</q-tooltip>

        <q-menu
          anchor="bottom right"
          self="top right"
        >
          <q-list dense style="min-width: 260px">
            <q-item
              clickable
              v-close-popup
              @click="layoutHeaderStore.revealHeader()"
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
      </q-btn>
    </div>

    <!-- VERBINDUNGS-BUBBLE -->
    <!-- Nur im Edit-Modus und nur, solange der Zeiger über der Linie ist. -->
    <div
      v-if="isEditMode && hoveredEdge"
      class="skill-edge-bubble"
      :style="{left: `${hoveredEdge.x}px`, top: `${hoveredEdge.y}px`}"
      @pointerdown.stop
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
          @show="onEdgeMenuShow"
          @hide="onEdgeMenuHide"
        >
          <q-list dense style="min-width: 200px">
            <q-item-label header>
              Verbindung
            </q-item-label>

            <q-item
              v-for="option in edgeTypeOptions"
              :key="option.value"
              clickable
              v-close-popup
              @click="setEdgeType(hoveredEdge.id, option.value)"
            >
              <q-item-section avatar>
                <span
                  class="skill-edge-type-line"
                  :class="`skill-edge-type-line--${option.value}`"
                />
              </q-item-section>

              <q-item-section>
                {{ option.label }}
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
      @wheel.capture="handlePinchZoom"
      :nodes="flowNodes"
      :edges="flowEdges"
      :node-types="nodeTypes"
      :edge-types="edgeTypes"
      fit-view-on-init
      :min-zoom="0.1"
      :max-zoom="8"
      :only-render-visible-elements="!renderAllNodes"
      :select-nodes-on-drag="false"
      :elevate-nodes-on-select="false"
      :elevate-edges-on-select="false"
      :nodes-draggable="isEditMode"
      :nodes-connectable="isEditMode"
      :elements-selectable="isEditMode"
      :delete-key-code="isEditMode ? 'Backspace' : null"
      @node-click="handleNodeClick"
      @pane-click="onPaneClick"
      @nodes-change="handleNodesChange"
      @connect="handleConnect"
      @move-start="handleVueFlowMoveStart"
      @move="handleVueFlowMove"
      @move-end="handleVueFlowMoveEnd"
      :pan-on-drag="isSelectionMode && !isSpacePanning ? false : true"
      :selection-key-code="isEditMode
        ? (isSelectionMode && !isSpacePanning ? true : 'Shift')
        : null"
      selection-mode="partial"
    >
      <!--      <Background/>-->
      <!-- Zoom + Fit View. Der Interaktions-Lock ist überflüssig: Im
           View-Modus sind Nodes nicht selektierbar/draggbar, im Edit-Modus
           steuert der Modus-Umschalter die Interaktion. -->
      <Controls :show-interactive="false"/>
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

    <!-- SKILL LÖSCHEN -->
    <ConfirmDialog
      :visible="showDeleteSkillConfirm"
      @update:visible="showDeleteSkillConfirm = false"
      @onCloseEvent="showDeleteSkillConfirm = false"
      @onOkEvent="confirmDeleteSkill"
    >
      <div class="q-pa-md" style="max-width: 360px">
        <div class="text-subtitle1 text-weight-bold q-mb-sm">
          Skill löschen?
        </div>

        <div>
          „{{ nodeToDelete?.data.title }}“ wird aus dem Skilltree entfernt.
          Verbindungen zu diesem Skill werden ebenfalls gelöscht.
          Das lässt sich nicht rückgängig machen.
        </div>
      </div>
    </ConfirmDialog>

    <!-- SKILLTREE LÖSCHEN / ZURÜCKSETZEN -->
    <ConfirmDialog
      :visible="showDeleteTreeConfirm"
      @update:visible="showDeleteTreeConfirm = false"
      @onCloseEvent="showDeleteTreeConfirm = false"
      @onOkEvent="confirmDeleteSkillTree"
    >
      <div class="q-pa-md" style="max-width: 380px">
        <div class="text-subtitle1 text-weight-bold q-mb-sm">
          {{ treeToDelete?.isCustom
            ? 'Skilltree löschen?'
            : 'Skilltree zurücksetzen?' }}
        </div>

        <div v-if="treeToDelete?.isCustom">
          „{{ treeToDelete?.title }}“ wird mit allen Skills endgültig
          gelöscht. Das lässt sich nicht rückgängig machen.
        </div>

        <div v-else>
          „{{ treeToDelete?.title }}“ ist ein Standard-Skilltree und kann
          nicht dauerhaft entfernt werden. Der gespeicherte Stand wird auf
          den Seed zurückgesetzt und der Tree ausgeblendet. Über das Auge
          im Skilltree-Menü lässt er sich wieder einblenden.
        </div>
      </div>
    </ConfirmDialog>

  </div>
</template>

<script setup>
// region IMPORTS
import {computed, h, markRaw, nextTick, onMounted, onUnmounted, provide, ref, watch} from 'vue'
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
import {VueDraggable} from 'vue-draggable-plus'

import {energySourcesConnections, energySourcesSkills} from '@/data/skilltree/energysources'
import {danceSkills, danceConnections} from '@/data/skilltree/dance'
// import {acrobaticsSkills, acrobaticsConnections} from '@/data/skilltree/acrobatics'
import {
  breathworkConnections,
  breathworkSkills,
  breathworkVersion
} from '@/data/skilltree/breathwork'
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
import {
  supplementsConnections,
  supplementsSkills,
  supplementsVersion
} from "@/data/skilltree/supplements";

import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {useLayoutHeaderStore} from '@/stores/layoutHeaderStore'

import {useStoreVideoLibrary} from "@/stores/workout/storeVideoLibrary";
import {useStoreWorkoutStatistics} from '@/stores/workout/storeWorkoutStatistics';
import {dataVideoLibrary} from '@/data/workout/dataVideoLibrary'
import {extractYouTubeId} from '@/utils/youtube'
import {readImageFileAsDataUrl} from '@/utils/imageUtils'
import {getLocalDateKey} from '@/utils/dateUtils'
import {videoCategories} from '@/data/workout/videoCategories'
import CounterPopup from '@/components/RLG/modules/assets/CounterPopup.vue'
import ToolSwitcherSelect from '@/components/layout/ToolSwitcherSelect.vue'
import {AppFullscreen, Notify} from 'quasar'
// endregion

// region VARIABLES

// STORES
const skillTreeSettingsStore = useSkillTreeSettingsStore()
const skillTreeStore = useSkillTreeStore()
const layoutHeaderStore = useLayoutHeaderStore()
const videoLibraryStore = useStoreVideoLibrary()
const workoutStatisticsStore = useStoreWorkoutStatistics()

// SKILL TREES
const activeSkillTreeId = computed({
  get: () => skillTreeSettingsStore.activeSkillTreeId,
  set: value => {
    skillTreeSettingsStore.activeSkillTreeId = value
  }
})

// Bäume, in denen alle Skill-Nodes dieselbe Größe wie ihr Root-Node
// haben (Tree-ID → Root-Node-ID). Die Maße werden zur Laufzeit vom
// Root-Node gemessen, damit sie zu Design/Cover-Layout passen.
const uniformNodeSizeRoots = {
  strength: 'dumbells',
  breathwork: 'box-breathing'
}

const seedSkillTrees = {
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

  breathwork: {
    title: 'Breathwork',
    version: breathworkVersion,
    skills: breathworkSkills,
    connections: breathworkConnections
  },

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
  },

  supplements: {
    title: 'Supplements',
    version: supplementsVersion,
    skills: supplementsSkills,
    connections: supplementsConnections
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
const allSkillTrees = computed(() => {
  const trees = {
    ...seedSkillTrees,
    ...customSkillTrees.value
  }

  const ordered = {}

  for (const id of skillTreeSettingsStore.skillTreeOrder ?? []) {
    if (trees[id]) {
      ordered[id] = trees[id]
    }
  }

  for (const [id, tree] of Object.entries(trees)) {
    if (!ordered[id]) {
      ordered[id] = tree
    }
  }

  return ordered
})

const visibleSkillTrees = computed(() =>
  Object.fromEntries(
    Object.entries(allSkillTrees.value).filter(
      ([id]) => !hiddenSkillTreeIds.value.includes(id)
    )
  )
)

// Optionen für das QSelect in der Toolbar (Wert = Tree-ID).
const skillTreeOptions = computed(() =>
  Object.entries(visibleSkillTrees.value).map(([id, tree]) => ({
    label: tree.title,
    value: id
  }))
)

// Liste für das Verwaltungsmenü: v-model schreibt die neue Reihenfolge
// direkt in die Settings, damit Select und Menü identisch sortiert sind.
const orderedSkillTreeEntries = computed({
  get: () => Object.entries(allSkillTrees.value).map(([id, tree]) => ({
    id,
    title: tree.title
  })),
  set: entries => {
    skillTreeSettingsStore.skillTreeOrder = entries.map(entry => entry.id)
  }
})

const activeSkillTreeTitle = computed(
  () => allSkillTrees.value[activeSkillTreeId.value]?.title ?? 'Skilltree'
)

function isSkillTreeHidden(id) {
  return hiddenSkillTreeIds.value.includes(id)
}

function isCustomSkillTree(id) {
  return Boolean(customSkillTrees.value[id])
}

const showSettings = ref(false)
const showLayoutConfirm = ref(false)
const showDeleteSkillConfirm = ref(false)
const nodeToDelete = ref(null)

// SKILLTREE-VERWALTUNG
const showTreeMenu = ref(false)
const newSkillTreeTitle = ref('')
const treeToDelete = ref(null)
const showDeleteTreeConfirm = ref(false)
const skillTreeFileInput = ref(null)

// Zwischenablage für einzelne Skills. Bewusst NICHT in der Storage-Registry:
// flüchtiger UI-Zustand, kein Nutzerdokument (kein Backup, kein Sync).
const SKILL_CLIPBOARD_KEY = 'hgc-skilltree-clipboard'
const hasSkillClipboard = ref(false)
const skillClipboardLabel = ref('')

// Ansicht vs. Bearbeiten: In der Ansicht ist der Graph nur lesbar
// (kein Verschieben, Anlegen, Verbinden oder Löschen). Details, Mastery
// und Videos bleiben nutzbar.
const isEditMode = ref(false)

// Auswahlmodus (nur im Edit-Modus): Links-Drag zieht eine Auswahlbox.
// Pannen läuft dann über Leertaste + Ziehen.
// Ohne den Modus bleibt alles beim Alten: Links-Drag pannt, Shift+Drag
// zieht eine Auswahlbox.
const isSelectionMode = ref(false)

// Vollbild im mobilen Toolbar-Menü (gleiche Funktion wie im Header-Menü).
const isFullscreen = computed(() => AppFullscreen.isActive)

function toggleFullscreen() {
  AppFullscreen.toggle().catch(() => {
    // Browser hat die Anfrage abgelehnt (z. B. kein User-Gesture-Kontext).
  })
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

// Kanten-Overrides (gelöscht / Typ geändert), damit Seed-Migrationen
// Nutzeränderungen nicht zurücksetzen.
const edgeOverrides = ref({})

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
const {getViewport, setViewport, onNodesInitialized, updateNodeInternals, getSelectedNodes, removeSelectedNodes} = useVueFlow()

const isVueFlowPanning = ref(false)

// Zoom (Wheel/Trackpad-Pinch) läuft nicht immer über zuverlässige
// move-start/move-end-Events. Deshalb ein kurzer Debounce: solange
// Wheel-Events eintreffen, gilt die Ansicht als "in Bewegung".
const isVueFlowZooming = ref(false)
let zoomInteractionTimer = null

// Ein während einer Drag-/Zoom-Geste eingetroffener Sync-Stand wird
// nach dem Loslassen übernommen (siehe adoptExternalTreeState).
let pendingExternalTreeReload = false

const isVueFlowInteracting = computed(
  () => isVueFlowPanning.value || isVueFlowZooming.value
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

const DEFAULT_NODE_SIZE = {
  width: 200,
  height: 150
}

// Einheitliche Node-Größe: Maße kommen vom Root-Node des aktiven Trees.
const isUniformNodeSizeTree = computed(
  () => Boolean(uniformNodeSizeRoots[activeSkillTreeId.value])
)

const uniformNodeSizeStyle = computed(() => {
  const rootId = uniformNodeSizeRoots[activeSkillTreeId.value]

  if (!rootId) {
    return null
  }

  const size = nodeDimensions.value[rootId]

  if (!size) {
    return null
  }

  return {
    '--skill-node-uniform-width': `${size.width}px`,
    '--skill-node-uniform-height': `${size.height}px`
  }
})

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
    transparentMode: skillTreeSettingsStore.transparentMode,
    onSkillOrbClick: () => toggleSkill(props.data.id),
    onDuplicateNode: nodeId => duplicateSkill(nodeId),
    onCopyNode: nodeId => copySkill(nodeId),
    onDeleteNode: nodeId => requestDeleteSkill(nodeId)
  })
}

function SkillHeaderNodeWithActions(props) {
  return h(SkillHeaderNode, {
    ...props,
    onDuplicateNode: nodeId => duplicateSkill(nodeId),
    onCopyNode: nodeId => copySkill(nodeId),
    onDeleteNode: nodeId => requestDeleteSkill(nodeId)
  })
}

const nodeTypes = {
  skill: SkillNodeWithDesign,
  header: markRaw(SkillHeaderNodeWithActions)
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
  common: '#d1d5db',
  uncommon: '#22c55e',
  rare: '#3b82f6',
  epic: '#a855f7',
  legendary: '#f97316'
}

const EDGE_MASTERED_COLOR = '#f6c453'
const EDGE_INACTIVE_COLOR = '#d1d5db'
const EDGE_AVAILABLE_OPACITY = 0.5
const EDGE_LOCKED_OPACITY = 0.2
const EDGE_LOCKED_OPACITY_SOLID = 0.45

// Kanten, die einen "Branch" definieren. "Verwandt" ist nur eine
// Querverbindung und zählt weder für die Farb-Durchreichung noch für
// den Mastered-Status eines Headers.
const BRANCH_EDGE_TYPES = ['prerequisite', 'recommended']

const flowEdges = computed(() => {
  const targetNodes = {}

  for (const node of nodes.value) {
    targetNodes[node.id] = node
  }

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

    if (node.type !== 'header') {
      return node
    }

    if (resolvedHeaderTargets.has(nodeId)) {
      return resolvedHeaderTargets.get(nodeId)
    }

    if (visited.has(nodeId)) {
      return null
    }

    visited.add(nodeId)

    const branchEdges = edges.value.filter(edge =>
      edge.source === nodeId &&
      BRANCH_EDGE_TYPES.includes(edge.data?.type)
    )

    const candidateEdges = branchEdges.length
      ? branchEdges
      : edges.value.filter(edge =>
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
  const sourceHandle = editing ? 'grab-bottom' : 'anchor-bottom'
  const targetHandle = editing ? 'grab-top' : 'anchor-top'

  return edges.value.map(edge => {
    // Header-Ziele liefern den nächsten echten Skill (rekursiv).
    const targetNode =
      resolveColorTarget(edge.target) ?? targetNodes[edge.target]

    const targetState = targetNode?.data?.state ?? 'locked'
    const targetRarity = targetNode?.data?.rarity ?? 'common'

    let edgeColor = EDGE_INACTIVE_COLOR
    let edgeOpacity = 1

    if (targetState === 'mastered') {
      edgeColor = EDGE_MASTERED_COLOR
    } else if (targetState === 'active') {
      edgeColor = EDGE_RARITY_COLORS[targetRarity] ?? EDGE_RARITY_COLORS.common
    } else if (targetState === 'available') {
      edgeOpacity = EDGE_AVAILABLE_OPACITY
    } else {
      edgeOpacity = transparent ? EDGE_LOCKED_OPACITY : EDGE_LOCKED_OPACITY_SOLID
    }

    const flowEdge = {
      ...edge,
      sourceHandle,
      targetHandle,
      data: {
        ...edge.data,
        targetState,
        targetRarity,
        edgeColor,
        edgeOpacity
      }
    }

    if (skillTreeSettingsStore.connectionArrows) {
      flowEdge.markerEnd = {
        type: MarkerType.ArrowClosed,
        color: edgeColor
      }
    }

    return flowEdge
  })
})

// endregion

// region LIFECYCLE HOOKS

watch(isVueFlowInteracting, async (interacting) => {
  document.documentElement.classList.toggle('is-vueflow-interacting', interacting)
  setNodeAnimationsPaused(interacting)

  if (interacting) {
    return
  }

  // Nach dem Loslassen die Orb-Animationen von vorne starten. Sonst würden
  // sie an der pausierten Stelle weiterlaufen und der wieder eingeblendete
  // Glow würde "groß" einsetzen (Pop-Effekt).
  await nextTick()
  restartOrbAnimations()

  // Ein während der Geste eingetroffener Sync-Stand wird jetzt übernommen.
  if (pendingExternalTreeReload) {
    await adoptExternalTreeState()
  }
}, { immediate: true })

// Ansicht ↔ Edit: Die Greifpunkte sitzen im Edit-Modus außerhalb des Nodes.
// Vue Flow muss die Handle-Bounds danach neu messen, sonst hängen die
// Kanten noch an der alten (Anker-)Position.
watch(isEditMode, async () => {
  hoveredEdge.value = null
  isEdgeMenuOpen = false
  clearTimeout(edgeBubbleHideTimer)
  isSelectionMode.value = false

  // Außerhalb des Edit-Modus macht eine Mehrfachauswahl keinen Sinn
  // (Nodes sind nicht draggable) – Markierungen deshalb aufheben.
  if (!isEditMode.value) {
    clearNodeSelection()
  }

  await nextTick()
  updateNodeInternals()
})

// Auswahlmodus aus → Space-Pan zurücksetzen (sonst bliebe der Zustand
// hängen, wenn man Space beim Umschalten noch hält).
watch(isSelectionMode, enabled => {
  if (!enabled) {
    isSpacePanning.value = false
  }
})

onUnmounted(() => {
  document.documentElement.classList.remove('is-vueflow-interacting')
  clearTimeout(zoomInteractionTimer)
  setNodeAnimationsPaused(false)

  virtualScrollTracking = false
  resetVirtualScroll()

  window.removeEventListener('wheel', preventBrowserZoom, {capture: true})
  window.removeEventListener('keydown', preventBrowserZoomKeys, {capture: true})
  window.removeEventListener('keydown', handleSelectionPanKeyDown)
  window.removeEventListener('keyup', handleSelectionPanKeyUp)
  window.removeEventListener('blur', resetSelectionPanning)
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

// SMIL-Animationen (Partikel um den Node bei "arcaneglow") reagieren nicht
// auf animation-play-state, deshalb müssen sie per SVG-API pausiert werden.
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

  // App-Modus: Pannen blendet den Header nur noch aus, nie ein.
  // Einblenden läuft ausschließlich über den Edge-Handle.
  layoutHeaderStore.hideHeader()
}

function handleVueFlowMoveEnd() {
  isVueFlowPanning.value = false
  virtualScrollTracking = false
  resetVirtualScroll()
}

function handleVueFlowPointerUp() {
  // move-end ist bei einem Klick ohne Bewegung nicht verlässlich. Ohne
  // dieses Reset würde die Pan-Pause dauerhaft aktiv bleiben.
  isVueFlowPanning.value = false
  virtualScrollTracking = false
  resetVirtualScroll()
}

function handleVueFlowPointerCancel() {
  isVueFlowPanning.value = false
  virtualScrollTracking = false
  resetVirtualScroll()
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
})

onMounted(async () => {
  // Browser-Zoom innerhalb der Skilltree-Seite abschalten (Capture, damit
  // es auch bei gestoppter Propagation noch greift).
  window.addEventListener('wheel', preventBrowserZoom, {passive: false, capture: true})
  window.addEventListener('keydown', preventBrowserZoomKeys, {capture: true})
  window.addEventListener('keydown', handleSelectionPanKeyDown)
  window.addEventListener('keyup', handleSelectionPanKeyUp)
  window.addEventListener('blur', resetSelectionPanning)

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

    // Zwischenablage-Status (überlebt Reloads) einsammeln.
    refreshSkillClipboard()

    // Falls der gespeicherte Tree nicht mehr existiert (z. B. entfernt),
    // auf den ersten verfügbaren Tree zurückfallen.
    const initialTreeId = visibleSkillTrees.value[activeSkillTreeId.value]
      ? activeSkillTreeId.value
      : Object.keys(visibleSkillTrees.value)[0]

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
  [nodes, edges, edgeOverrides],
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
  () => `${skillTreeSettingsStore.design}|${skillTreeSettingsStore.coverLayout}`,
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

function loadSkillTree(skillTreeId) {
  const skillTree = allSkillTrees.value[skillTreeId]

  if (!skillTree) {
    return
  }

  const savedState = skillTreeStore.getSkillTree(skillTreeId)

  // Reparatur nach dem früheren Mount-Race: dort konnte der Inhalt des
  // Energy-Trees unter einem anderen Tree (z. B. Strength oder Dance)
  // gespeichert werden. Siehe isForeignTreeState.
  const stateIsForeign = dropForeignState(skillTreeId, savedState)

  applyStoredTreeState(skillTreeId, stateIsForeign ? null : savedState)

  // Erst NACH dem Setzen der Daten umschalten: Der Save-Watcher läuft
  // asynchron und speichert damit garantiert unter dem geladenen Tree.
  loadedTreeId.value = skillTreeId
}

/**
 * Setzt Nodes/Kanten/Overrides aus einem gespeicherten Stand (oder aus
 * den Seeds, wenn keiner existiert). Gemeinsam genutzt von
 * loadSkillTree() und der Übernahme eines per Sync aktualisierten
 * Stands.
 */
function applyStoredTreeState(skillTreeId, savedState) {
  const skillTree = allSkillTrees.value[skillTreeId]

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

  hoveredEdge.value = null

  // States mit den Prerequisites abgleichen, damit migrierte oder
  // unter älteren Regeln entstandene Stände sofort konsistent sind.
  updateSkillAvailability()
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
    const stateIsForeign = dropForeignState(id, savedState)

    applyStoredTreeState(id, stateIsForeign ? null : savedState)
    loadedTreeId.value = id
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

  return Object.entries(seedSkillTrees).some(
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
  Object.keys(seedSkillTrees).forEach(skillTreeId => {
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
  const skillTree = allSkillTrees.value[skillTreeId]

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
    skillTree.version || 1,
    edgeOverrides.value
  )
}

function switchSkillTree(skillTreeId) {
  if (!allSkillTrees.value[skillTreeId]) {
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

// region SKILLTREE-VERWALTUNG

/**
 * Erzeugt aus einem Titel eine freie, gut lesbare ID.
 */
function createSkillTreeId(title) {
  const base = title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'skilltree'

  let id = base
  let suffix = 2

  while (allSkillTrees.value[id]) {
    id = `${base}-${suffix}`
    suffix++
  }

  return id
}

/**
 * Eindeutiger Anzeigename: Zwei Trees mit gleichem Titel wären im Select
 * und im Menü nicht unterscheidbar.
 */
function createUniqueSkillTreeTitle(baseTitle, suffix = '') {
  const titles = new Set(
    Object.values(allSkillTrees.value).map(tree => tree.title)
  )

  const base = suffix ? `${baseTitle} ${suffix}` : baseTitle

  if (!titles.has(base)) {
    return base
  }

  let index = 2
  let candidate = `${base} (${index})`

  while (titles.has(candidate)) {
    index++
    candidate = `${base} (${index})`
  }

  return candidate
}

function createSkillTree() {
  const rawTitle = newSkillTreeTitle.value.trim()

  if (!rawTitle) {
    return
  }

  const title = createUniqueSkillTreeTitle(rawTitle)
  const id = createSkillTreeId(title)

  // Template statt leerer Fläche: zwei verbundene Beispiel-Skills.
  // IDs sind tree-spezifisch, damit sie app-weit eindeutig bleiben.
  const startId = `${id}-start`
  const nextId = `${id}-next`

  const templateNodes = [
    {
      id: startId,
      type: 'skill',
      position: {x: 400, y: 120},
      data: {
        id: startId,
        title: 'Erster Skill',
        icon: '✨',
        description: 'Kurze Beschreibung – im Edit-Modus anpassen.',
        rarity: 'common',
        mastery: 0,
        state: 'available',
        content: []
      }
    },
    {
      id: nextId,
      type: 'skill',
      position: {x: 400, y: 360},
      data: {
        id: nextId,
        title: 'Zweiter Skill',
        icon: '✨',
        description: 'Kurze Beschreibung – im Edit-Modus anpassen.',
        rarity: 'common',
        mastery: 0,
        state: 'locked',
        content: []
      }
    }
  ]

  const templateEdges = createEdges([
    {
      id: `${id}-start-to-next`,
      source: startId,
      target: nextId,
      type: 'prerequisite'
    }
  ])

  skillTreeSettingsStore.customSkillTrees = {
    ...customSkillTrees.value,
    [id]: {
      id,
      title,
      version: 1,
      skills: [],
      connections: []
    }
  }

  // Beispiel-Stand direkt speichern, damit er beim Laden greift.
  skillTreeStore.saveSkillTree(id, templateNodes, templateEdges, 1)

  newSkillTreeTitle.value = ''
  showTreeMenu.value = false

  switchSkillTree(id)

  // Beim Anlegen direkt in den Edit-Modus, damit das Template angepasst
  // werden kann.
  isEditMode.value = true
}

/**
 * Exportiert den aktuell geöffneten Skilltree als JSON-Datei.
 * Quelle ist bewusst der In-Memory-Stand (nodes/edges), damit auch die
 * letzte Änderung enthalten ist, die noch nicht gespeichert wurde.
 */
function exportActiveSkillTree() {
  const id = activeSkillTreeId.value
  const meta = allSkillTrees.value[id]

  if (!id || !meta) {
    Notify.create({
      type: 'warning',
      message: 'Kein Skilltree geöffnet.'
    })

    return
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

    return
  }

  const payload = {
    format: 'hgc-skilltree',
    formatVersion: 1,
    id,
    title: meta.title,
    version: treeState.version ?? 1,
    nodes: treeState.nodes ?? [],
    edges: treeState.edges ?? []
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
}

function triggerSkillTreeImport() {
  skillTreeFileInput.value?.click()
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
  let nodeIndex = 0

  for (const node of payload.nodes) {
    if (!node || typeof node !== 'object') {
      continue
    }

    nodeIndex++

    const newId = `${id}-node-${nodeIndex}`

    if (node.id != null) {
      idMap.set(String(node.id), newId)
    }

    nodes.push({
      ...node,
      id: newId,
      type: node.type === 'header' ? 'header' : 'skill',
      position: {
        x: Number(node.position?.x) || 0,
        y: Number(node.position?.y) || 0
      },
      data: {
        // Defaults zuerst: Eine unvollständige Fremd-Datei darf keinen
        // Node ohne Titel/Rarity/State erzeugen.
        title: 'Importierter Skill',
        icon: '✨',
        description: '',
        rarity: 'common',
        mastery: 0,
        state: 'available',
        content: [],
        ...(node.data ?? {}),
        id: newId
      }
    })
  }

  const edges = (Array.isArray(payload.edges) ? payload.edges : [])
    .map((edge, index) => {
      const source = idMap.get(String(edge?.source))
      const target = idMap.get(String(edge?.target))

      if (!source || !target) {
        return null
      }

      return {
        ...edge,
        id: `${id}-edge-${index + 1}`,
        source,
        target
      }
    })
    .filter(Boolean)

  skillTreeSettingsStore.customSkillTrees = {
    ...customSkillTrees.value,
    [id]: {
      id,
      title,
      // Muss zur gespeicherten Version passen: saveSkillTree() stempelt
      // später mit dieser Metadaten-Version.
      version: Number(payload.version) || 1,
      skills: [],
      connections: []
    }
  }

  skillTreeStore.saveSkillTree(
    id,
    nodes,
    edges,
    Number(payload.version) || 1
  )

  showTreeMenu.value = false

  switchSkillTree(id)

  Notify.create({
    type: 'positive',
    message: `„${title}“ importiert (${nodes.length} Skills).`
  })
}

function setSkillTreeVisibility(id, visible) {
  const currentlyVisible = !isSkillTreeHidden(id)

  if (visible === currentlyVisible) {
    return
  }

  if (!visible && Object.keys(visibleSkillTrees.value).length <= 1) {
    Notify.create({
      type: 'warning',
      message: 'Der letzte sichtbare Skilltree kann nicht ausgeblendet werden.'
    })

    return
  }

  skillTreeSettingsStore.hiddenSkillTrees = visible
    ? hiddenSkillTreeIds.value.filter(item => item !== id)
    : [...hiddenSkillTreeIds.value, id]

  // Aktiven Tree nicht auf einem versteckten Stand stehen lassen.
  if (!visible && activeSkillTreeId.value === id) {
    const nextId = Object.keys(visibleSkillTrees.value)[0]

    if (nextId) {
      switchSkillTree(nextId)
    }
  }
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

function requestDeleteActiveSkillTree() {
  const id = activeSkillTreeId.value

  treeToDelete.value = {
    id,
    title: allSkillTrees.value[id]?.title ?? id,
    isCustom: isCustomSkillTree(id)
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

  // Ein eigener Tree ist danach weg – der letzte sichtbare darf nicht
  // gelöscht werden, sonst bliebe die Auswahl leer.
  if (target.isCustom && visibleCount <= 1) {
    Notify.create({
      type: 'warning',
      message:
        'Der letzte sichtbare Skilltree kann nicht gelöscht werden. ' +
        'Lege zuerst einen weiteren an oder blende einen Seed-Tree ein.'
    })

    treeToDelete.value = null

    return
  }

  // Gespeicherten Stand in beiden Fällen entfernen.
  skillTreeStore.resetSkillTree(target.id)

  if (target.isCustom) {
    const nextCustom = {...customSkillTrees.value}
    delete nextCustom[target.id]

    skillTreeSettingsStore.customSkillTrees = nextCustom
    skillTreeSettingsStore.hiddenSkillTrees =
      hiddenSkillTreeIds.value.filter(item => item !== target.id)
    skillTreeSettingsStore.skillTreeOrder =
      (skillTreeSettingsStore.skillTreeOrder ?? []).filter(
        item => item !== target.id
      )
  } else if (
    !isSkillTreeHidden(target.id) &&
    visibleCount > 1
  ) {
    // Seed-Trees liegen im Code: "Löschen" heißt zurücksetzen + ausblenden.
    // Über das Auge im Menü lassen sie sich wieder einblenden (frischer Seed).
    skillTreeSettingsStore.hiddenSkillTrees = [
      ...hiddenSkillTreeIds.value,
      target.id
    ]
  }

  if (activeSkillTreeId.value === target.id) {
    const nextId =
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
    description: 'Beschreibung des neuen Skills.',
    rarity: 'common',
    mastery: 0,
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

  nodes.value = [
    ...nodes.value,
    newNode
  ]

  selectedNode.value = newNode
}

/**
 * Öffnet den Bestätigungsdialog für einen Node (aus dem Node-Menü oder
 * dem Detail-Panel).
 */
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

  nodes.value = nodes.value.filter(item => item.id !== node.id)

  edges.value = edges.value.filter(
    edge => edge.source !== node.id && edge.target !== node.id
  )

  if (selectedNode.value?.id === node.id) {
    selectedNode.value = null
    detailEditMode.value = false
    showContentSettings.value = false
    activeSkillVideoId.value = null
  }

  // Ein gelöschter Skill kann einen Header-Branch unvollständig machen
  // (Gold muss ggf. wieder verschwinden).
  updateSkillAvailability()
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
  clone.position = {
    x: source.position.x + 40,
    y: source.position.y + 40
  }

  nodes.value = [
    ...nodes.value,
    clone
  ]

  selectedNode.value = clone
}

/**
 * Liest die Skill-Zwischenablage defensiv: Ein kaputter oder veralteter
 * Eintrag darf den Skilltree nicht blockieren.
 */
function readSkillClipboard() {
  try {
    const raw = localStorage.getItem(SKILL_CLIPBOARD_KEY)

    if (!raw) {
      return null
    }

    const payload = JSON.parse(raw)

    if (payload?.format !== 'hgc-skill-clipboard' || !payload.node) {
      return null
    }

    return payload
  } catch {
    return null
  }
}

function refreshSkillClipboard() {
  const payload = readSkillClipboard()

  hasSkillClipboard.value = Boolean(payload)
  skillClipboardLabel.value = payload?.node?.data?.title ?? ''
}

/**
 * Legt eine Kopie des Nodes in der Zwischenablage ab (ein fester Key).
 * Enthält bewusst den kompletten Node inkl. Inhalt/Mastery/State.
 */
function copySkill(nodeId) {
  if (!isEditMode.value) {
    return
  }

  const node = nodes.value.find(item => item.id === nodeId)

  if (!node) {
    return
  }

  const payload = {
    format: 'hgc-skill-clipboard',
    formatVersion: 1,
    copiedAt: Date.now(),
    sourceTreeId: loadedTreeId.value,
    node: JSON.parse(JSON.stringify(node))
  }

  try {
    // Gleicher Key: Es existiert immer nur EINE Kopie.
    localStorage.setItem(SKILL_CLIPBOARD_KEY, JSON.stringify(payload))
  } catch (error) {
    console.error('[Skilltree] Kopieren fehlgeschlagen:', error)

    Notify.create({
      type: 'negative',
      message: 'Skill konnte nicht kopiert werden (Speicher voll?).'
    })

    return
  }

  refreshSkillClipboard()

  Notify.create({
    type: 'positive',
    message: `„${node.data.title}“ kopiert. Über „+ Skill einfügen“ einsetzen.`
  })
}

function pasteSkill() {
  if (!isEditMode.value) {
    return
  }

  const payload = readSkillClipboard()

  if (!payload?.node) {
    refreshSkillClipboard()

    Notify.create({
      type: 'warning',
      message: 'Kein kopierter Skill vorhanden.'
    })

    return
  }

  const newId = crypto.randomUUID()
  const clone = JSON.parse(JSON.stringify(payload.node))

  clone.id = newId
  clone.type = clone.type === 'header' ? 'header' : 'skill'
  clone.data = {
    ...clone.data,
    id: newId
  }
  clone.position = getViewportCenterPosition()

  nodes.value = [
    ...nodes.value,
    clone
  ]

  selectedNode.value = clone

  Notify.create({
    type: 'positive',
    message: `„${clone.data.title}“ eingefügt.`
  })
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
  // Zwischen zwei Nodes darf nur EINE Verbindung existieren – egal in
  // welche Richtung. Ein zweiter Versuch auf dasselbe Paar wird
  // abgelehnt, statt eine doppelte Kante anzulegen.
  const alreadyConnected = edges.value.some(edge =>
    (edge.source === connection.source && edge.target === connection.target) ||
    (edge.source === connection.target && edge.target === connection.source)
  )

  if (alreadyConnected) {
    Notify.create({
      message: 'Nicht möglich: Zwischen diesen beiden Skills existiert bereits eine Verbindung.',
      color: 'negative'
    })

    return
  }

  edges.value = normalizeEdges([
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
  ])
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
  return (edgeList ?? []).map(edge =>
    withEdgeMarker(withEdgeAnchors(edge))
  )
}

// region KANTEN-BEARBEITUNG (Edit-Modus)

const edgeTypeOptions = [
  {value: 'prerequisite', label: 'Prerequisite'},
  {value: 'recommended', label: 'Empfohlen'},
  {value: 'related', label: 'Verwandt'}
]

// Kleine Bubble an der Verbindung: {id, x, y} in Viewport-Koordinaten.
const hoveredEdge = ref(null)
let edgeBubbleHideTimer = null
let isEdgeMenuOpen = false

const hoveredEdgeType = computed(() => {
  const id = hoveredEdge.value?.id

  if (!id) {
    return ''
  }

  return edges.value.find(edge => edge.id === id)?.data?.type ?? ''
})

function showEdgeBubble (id, x, y) {
  if (!isEditMode.value) {
    return
  }

  // Die Node-Menü-Buttons liegen im gezoomten Canvas und skalieren mit.
  // Die Bubble liegt im Screen-Space – deshalb hier dieselbe Skalierung
  // anwenden, damit beide Buttons gleich groß wirken.
  const zoom = getViewport().zoom || 1

  clearTimeout(edgeBubbleHideTimer)
  hoveredEdge.value = {
    id,
    x,
    y,
    size: Math.round(22 * zoom),
    iconSize: Math.round(12 * zoom)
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
  cancelEdgeBubbleHide()
}

function onEdgeMenuHide () {
  isEdgeMenuOpen = false
  scheduleEdgeBubbleHide()
}

/**
 * Zeigt die Bubble am Mittelpunkt der Kante, über der der Zeiger liegt.
 * Die Kante wird über die Vue-Flow-Hit-Fläche erkannt (breiter unsichtbarer
 * Pfad), daher reicht Nähe zur Linie.
 */
function handleEdgeHover (event) {
  if (!isEditMode.value || isVueFlowInteracting.value) {
    scheduleEdgeBubbleHide()
    return
  }

  // Zeiger liegt auf der Bubble selbst (z. B. weil sie unter dem Cursor
  // erschienen ist): offen halten, nicht ausblenden.
  if (event.target?.closest?.('.skill-edge-bubble')) {
    cancelEdgeBubbleHide()
    return
  }

  const edgeEl = event.target?.closest?.('.vue-flow__edge')

  if (!edgeEl) {
    scheduleEdgeBubbleHide()
    return
  }

  const id = edgeEl.getAttribute('data-id')
  const path = edgeEl.querySelector('.vue-flow__edge-path')

  if (!id || !path) {
    return
  }

  const ctm = path.getScreenCTM()

  if (!ctm) {
    return
  }

  const point = path.getPointAtLength(path.getTotalLength() / 2)

  showEdgeBubble(
    id,
    point.x * ctm.a + point.y * ctm.c + ctm.e,
    point.x * ctm.b + point.y * ctm.d + ctm.f
  )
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

  if (!edge || edge.data?.type === type) {
    return
  }

  if (type === 'prerequisite' && wouldCreatePrerequisiteCycle(edgeId, edge)) {
    Notify.create({
      message: 'Nicht möglich: Diese Verbindung würde einen Zyklus erzeugen.',
      color: 'negative'
    })

    return
  }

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
}

function deleteEdge (edgeId) {
  if (!isEditMode.value) {
    return
  }

  const edge = edges.value.find(item => item.id === edgeId)

  if (!edge) {
    return
  }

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

    // HEADER: transparent – zählen seine eigenen Prerequisites.
    if (prerequisiteNode?.type === 'header') {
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

    if (child.type === 'header') {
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

function updateSkillAvailability() {
  // Pass 1: Skills. Header werden hier ausgelassen und erst danach
  // anhand der aktualisierten Skill-States berechnet.
  nodes.value = nodes.value.map(node => {
    if (node.type === 'header') {
      return node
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

  // Pass 2: Header. Ein Header wird nur dann "mastered" (Gold), wenn
  // sein kompletter prerequisite-Branch gemeistert ist.
  const nodeLookup = new Map(nodes.value.map(node => [node.id, node]))

  nodes.value = nodes.value.map(node => {
    if (node.type !== 'header') {
      return node
    }

    const branch = collectPrerequisiteBranch(node.id, nodeLookup)
    const branchMastered = branch.length > 0 &&
      branch.every(child => child.data?.state === 'mastered')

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

/*
 * Verbindungspunkte (Handles)
 *
 * Etwas größer als der Vue-Flow-Standard (6 px), damit sie sichtbar und
 * per Maus/Touch gut greifbar sind. Die Trefferfläche wird zusätzlich per
 * Pseudo-Element vergrößert – das ändert die Optik nicht, nur das Ziel.
 */
.skill-tree .vue-flow__handle {
  width: 12px;
  height: 12px;
  min-width: 12px;
  min-height: 12px;

  border: 2px solid #fff;
  background: var(--skill-node-frame-color, #7c3aed);

  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.4);
}

.skill-tree .vue-flow__handle::after {
  content: '';

  position: absolute;
  inset: -6px;

  border-radius: 50%;
}

/*
 * DARK MODE: Skill- und Header-Nodes
 *
 * Dunkler, leicht violetter Hintergrund (nicht komplett schwarz, damit
 * sich die Nodes vom Seitenhintergrund abheben) und helle Schrift.
 *
 * Das Mastered-Design ist bewusst ausgenommen: Es behält seinen hellen
 * Untergrund und die Gold-Emblem-Schicht, damit der Gold-Look in beiden
 * Modi exakt gleich bleibt.
 */
body.body--dark .skill-node:not(.skill-node--mastered) {
  --skill-node-background: linear-gradient(
    135deg,
    #262330 0%,
    #201d28 50%,
    #262330 100%
  );
  --skill-node-inner-border: inset 0 0 0 1px rgba(255, 255, 255, 0.06);
  --skill-node-shadow: 0 6px 18px rgba(0, 0, 0, 0.55);

  color: #e9e6f2;
}

body.body--dark .skill-node:not(.skill-node--mastered) .skill-node__mastery-bar {
  background: rgba(255, 255, 255, 0.12);
}

body.body--dark .skill-node:not(.skill-node--mastered) .skill-node__image {
  background: rgba(255, 255, 255, 0.08);
}

body.body--dark .skill-node:not(.skill-node--mastered) .skill-node__title--pill {
  border-color: color-mix(
    in srgb,
    var(--skill-node-frame-color) 55%,
    #2b2836
  );
  background: color-mix(
    in srgb,
    var(--skill-node-frame-color) 18%,
    #1f1d27
  );
  color: #f2f0ff;
}

body.body--dark .skill-header-node {
  --skill-node-shadow: 0 4px 14px rgba(0, 0, 0, 0.55);

  background: #24212c;
  color: #e9e6f2;
}

/*
 * Während Pan/Zoom werden alle Endlos-Effekte der Nodes angehalten.
 * Das betrifft bewusst nur Animationszeit, nicht das Design: Nach dem
 * Loslassen läuft alles exakt dort weiter, wo es aufgehört hat.
 *
 * Grund: Filter- und Box-Shadow-Animationen müssen sonst jeden Frame neu
 * gerastert werden – zusammen mit dem Viewport-Transform reicht das
 * Compositing-Budget nicht mehr.
 */
.is-vueflow-interacting {
  .skill-orb,
  .skill-orb *,
  .skill-node__mastery-bar--shine .skill-node__mastery-bar-progress::after,
  .skill-node--mastered,
  .skill-node--mastered::after,
  .skill-header-node--mastered {
    animation-play-state: paused !important;
  }

  /*
   * Der Filter-Glow der Orbs (drop-shadow) bleibt auch im pausierten
   * Zustand eine eigene Raster-Ebene und ist beim Pan/Zoom der größte
   * Einzelposten. Während der Bewegung wird er deshalb entfernt.
   *
   * Stattdessen bekommen Gem und Crystal einen statischen, günstigen
   * Box-Shadow-Glow direkt auf der sichtbaren Form (nicht auf dem
   * transparenten Orb-Button – das erzeugte den abgesetzten Halo).
   * Die Orb-Animationen sind währenddessen pausiert.
   */
  .skill-orb,
  .skill-orb * {
    filter: none !important;
    text-shadow: none !important;
  }

  /*
   * Sanfter, statischer Glow während der Bewegung – exakt im Orb-Zentrum.
   *
   * Bewusst kein Box-Shadow (das erzeugt je nach Form einen abgesetzten
   * Halo/Ring) und kein Filter (Rasterkosten). Ein radialer Verlauf ist
   * günstig, mittig und ohne Kante.
   */
  .skill-orb--gem::before,
  .skill-orb--crystal::before {
    content: '';

    position: absolute;
    top: 50%;
    left: 50%;
    z-index: 0;

    width: 30px;
    height: 30px;

    transform: translate(-50%, -50%);

    border-radius: 50%;

    background: radial-gradient(
      circle,
      color-mix(in srgb, var(--skill-node-rarity-color) 55%, transparent) 0%,
      color-mix(in srgb, var(--skill-node-rarity-color) 25%, transparent) 35%,
      transparent 70%
    );

    pointer-events: none;
  }

  /*
   * Der Stern-Glow ist mit 1vw (~16 px bei 1600 px Breite) pro Stern sehr
   * teuer. Während der Bewegung wird er verkleinert, die Sterne bleiben
   * aber sichtbar.
   */
  .stars {
    box-shadow: 0 0 6px rgba(255, 255, 255, 0.9) !important;
  }
}

/*
 * MEHRFACHAUSWAHL
 * Ring am Node-Wrapper statt am .skill-node: dessen opacity/filter
 * (locked/available) würde den Ring sonst mit ausgrauen.
 */
.skill-tree .vue-flow__node.selected {
  outline: 2px solid var(--q-primary, #7c3aed);
  outline-offset: 4px;
  border-radius: 18px;
}

/*
 * Das automatische Rechteck um alle markierten Nodes bleibt unsichtbar –
 * die einzelnen Ringe reichen. Die Drag-Fläche bleibt erhalten.
 */
.skill-tree .vue-flow__nodesselection-rect {
  background: transparent;
  border: 0;
}

/* Auswahlbox beim Aufziehen */
.skill-tree .vue-flow__selection {
  background: rgba(124, 58, 237, 0.08);
  border: 1px dashed rgba(124, 58, 237, 0.8);
  border-radius: 6px;
}

/* Einheitliche Node-Größe (z. B. Strength): Breite/Höhe des Root-Nodes. */
.skill-tree--uniform-node-size .vue-flow__node .skill-node {
  box-sizing: border-box;

  width: var(--skill-node-uniform-width, 160px);
  height: var(--skill-node-uniform-height, 148px);

  padding: 10px 12px;

  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

/*
 * Etwas kompaktere Abstände, damit zwei Titelzeilen in die feste Höhe
 * des Root-Nodes passen.
 */
.skill-tree--uniform-node-size .skill-node__icon {
  margin-bottom: 4px;
  font-size: 28px;
}

.skill-tree--uniform-node-size .skill-node__state {
  margin-top: 4px;
}

/* Titel darf höchstens zwei Zeilen belegen; der Rest wird abgeschnitten. */
.skill-tree--uniform-node-size .skill-node__title:not(.skill-node__title--pill):not(.skill-node__title--sizer) {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  line-clamp: 2;

  flex: 0 0 auto;

  max-width: 100%;
  max-height: 2.5em;

  overflow: hidden;
  overflow-wrap: anywhere;

  font-size: 16px;
  line-height: 1.25;
}

/* Auswahlmodus: Fadenkreuz signalisiert „Box aufziehen“. */
.skill-tree--selection-mode .vue-flow__pane {
  cursor: crosshair;
}

/* Im View-Modus sind Nodes weder draggbar noch selektierbar. */
.skill-tree .vue-flow__node:not(.selectable) {
  cursor: default;
}

/* Leertaste gedrückt: Panning-Cursor. */
.skill-tree--selection-mode.skill-tree--space-panning .vue-flow__pane {
  cursor: grab;
}

.skill-tree--selection-mode.skill-tree--space-panning .vue-flow__pane.dragging {
  cursor: grabbing;
}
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

  &__label {
    white-space: nowrap;
  }

  // Emoji-Icon nur auf schmalen Screens (dort wird das Label ausgeblendet).
  &__icon {
    display: none;
  }
}

// Mobile Bearbeitungsmenü: nur auf schmalen Screens sichtbar.
.skill-tree-toolbar__mobile-menu {
  display: none;
}

@media (max-width: 600px) {
  .skill-tree-toolbar {
    top: 12px;
    left: 12px;

    max-width: calc(100% - 24px);

    gap: 4px;
    padding: 6px;

    &__label {
      display: none;
    }

    &__icon {
      display: inline;
    }

    // Die einzelnen Edit-Aktionen wandern in das Mobile-Menü.
    .skill-tree-toolbar__desktop-edit {
      display: none !important;
    }

    .skill-tree-toolbar__mobile-menu {
      display: inline-flex;
    }

    .skill-tree-toolbar__action {
      width: 36px;
      padding: 0 !important;
    }

    .skill-tree-toolbar__select {
      flex: 1;
      min-width: 0;
      width: auto;
    }
  }
}

// TOOLBAR -> ICON-BUTTONS
// Library, Ansicht/Bearbeiten und Settings teilen sich dieselbe Optik:
// quadratisch, sanfter Rand, gleiche Icon-Größe.
.skill-tree-toolbar .skill-tree-toolbar__icon-btn {
  width: 36px;
  height: 36px;
  min-height: 36px;
  padding: 0 !important;

  background: #f5f5f5 !important;
  color: #222 !important;

  border: 1px solid #e0e0e0;
  border-radius: 8px;

  font-size: 14px !important;

  &:hover {
    background: #ececec !important;
  }

  // Auswahlmodus aktiv: gleiche Geometrie, aber lila markiert.
  &.skill-tree-toolbar__icon-btn--active {
    border-color: #7c3aed;
    color: #7c3aed !important;
    box-shadow: inset 0 0 0 1px #7c3aed;
  }
}

// Aktionen im Edit-Modus: eingefärbt wie zuvor, aber als QBtn mit
// derselben Rahmen-Geometrie wie die Icon-Buttons.
.skill-tree-toolbar .skill-tree-toolbar__action {
  height: 36px;
  min-height: 36px;
  padding: 0 12px !important;

  background: #7c3aed !important;
  color: #ffffff !important;

  border: 1px solid #6d28d9;
  border-radius: 8px;

  font-size: 14px !important;
  font-weight: 600;

  &:hover {
    background: #6d28d9 !important;
  }
}

// VERBINDUNGS-BUBBLE
.skill-edge-bubble {
  position: fixed;
  z-index: 1200;

  transform: translate(-50%, -50%);

  pointer-events: auto;
}

.skill-edge-bubble__btn {
  width: 22px;
  height: 22px;
  min-width: 22px;
  min-height: 22px;
  padding: 0 !important;

  background: rgba(255, 255, 255, 0.92) !important;
  color: #222 !important;

  border: 0 !important;
  border-radius: 50%;

  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);

  font-size: 12px;

  transition: background 0.15s ease;

  &:hover {
    background: #ffffff !important;
  }
}

body.body--dark .skill-edge-bubble__btn {
  background: rgba(34, 32, 42, 0.92) !important;
  color: #f0f0f0 !important;

  &:hover {
    background: rgba(48, 45, 60, 0.96) !important;
  }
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

  &--related {
    border-top-style: dotted;
    border-top-width: 3px;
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

// SKILLTREE-MENÜ
.skill-tree-menu__body {
  width: 280px;
  padding: 12px;
}

.skill-tree-menu__title {
  margin-bottom: 8px;

  font-size: 14px;
  font-weight: 700;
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
  align-items: center;
  gap: 4px;

  padding: 2px 4px;

  border-radius: 8px;

  cursor: default;

  &:hover {
    background: rgba(127, 127, 127, 0.12);
  }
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
  margin-top: 8px;
  padding-top: 8px;

  border-top: 1px solid rgba(127, 127, 127, 0.25);
}

// SETTINGS
.skill-tree-settings {
  position: relative;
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

// DARK MODE: Toolbar + Settings-Menü
body.body--dark .skill-tree-toolbar {
  background: #1f1f1f;
  border-color: #3a3a3a;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
}

body.body--dark .skill-tree-toolbar .skill-tree-toolbar__icon-btn {
  background: #2a2a2a !important;
  color: #f0f0f0 !important;

  border-color: #3f3f3f;

  &:hover {
    background: #333333 !important;
  }

  &.skill-tree-toolbar__icon-btn--active {
    border-color: #a78bfa;
    color: #c4b5fd !important;
    box-shadow: inset 0 0 0 1px #7c3aed;
  }
}

body.body--dark .skill-tree-toolbar .skill-tree-toolbar__action {
  background: #7c3aed !important;
  color: #ffffff !important;

  border-color: #6d28d9;

  &:hover {
    background: #6d28d9 !important;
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

body.body--dark .skill-tree-settings__menu {
  background: #1f1f1f;
  border-color: #3a3a3a;

  color: #f0f0f0;

  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55);
}

// Das Q-Menü der Skilltree-Verwaltung nutzt Quasars Dark-Theme (Schwarz).
// Für eine einheitliche Optik an Toolbar/Settings angleichen.
// Als :global, weil QMenu in ein Portal gerendert wird und dort kein
// Scope-Attribut trägt.
:global(body.body--dark .skill-tree-menu) {
  background: #1f1f1f;
  color: #f0f0f0;

  border: 1px solid #3a3a3a;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55);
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
