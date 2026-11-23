<template>
  <!-- SKILLTREE CANVAS -->
  <div
    class="skill-tree"
    :class="[
      `skill-tree--${skillTreeSettingsStore.design}`,
      `skill-tree--buttons-${skillTreeSettingsStore.buttonDesign}`,
      'skill-tree--fixed-node-size',
      {
        'skill-tree--selection-mode': isSelectionMode,
        'skill-tree--space-panning': isSpacePanning
      }
    ]"
    :style="menuScaleStyle"
    @pointerup="handleVueFlowPointerUp"
    @pointercancel="handleVueFlowPointerCancel"
    @pointermove.passive="handleEdgeHover"
    @pointerdown.capture="handleSelectionPointerDown"
    @wheel.passive="startZoomInteraction"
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

      <!-- SKILLTREE-VERWALTUNG -->
      <q-btn
        v-if="$q.screen.gt.sm"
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
          :class="{'skill-tree-menu--wide': isTreeMenuWide}"
          anchor="bottom left"
          self="top left"
        >
          <!-- FOKUS-ANSICHT: eigene Toolbar ganz oben, ohne Expansion. -->
          <div class="skill-tree-menu__toolbar">
            <q-btn
              class="toolbar-btn skill-tree-menu__toolbar-btn"
              flat
              dense
              no-caps
              icon="mdi-view-column-outline"
              label="3 page view"
              @click="openFocusView"
            >
              <q-tooltip>Drei Skilltrees nebeneinander anzeigen</q-tooltip>
            </q-btn>

            <q-btn
              class="toolbar-btn skill-tree-menu__toolbar-btn skill-tree-menu__toolbar-btn--icon"
              flat
              dense
              round
              icon="mdi-open-in-new"
              aria-label="Skilltree-Verwaltungsseite Ã¶ffnen"
              @click="openSkillTreesPage"
            >
              <q-tooltip>GroÃŸe Verwaltungsansicht</q-tooltip>
            </q-btn>

            <q-space />

            <!-- Breite umschalten (doppelt / normal), bleibt oben rechts. -->
            <q-btn
              class="toolbar-btn"
              flat
              dense
              round
              :icon="isTreeMenuWide ? 'mdi-chevron-left' : 'mdi-chevron-right'"
              :aria-label="isTreeMenuWide
                ? 'MenÃ¼ schmaler'
                : 'MenÃ¼ breiter'"
              @click="isTreeMenuWide = !isTreeMenuWide"
            >
              <q-tooltip>
                {{ isTreeMenuWide ? 'MenÃ¼ schmaler' : 'MenÃ¼ breiter' }}
              </q-tooltip>
            </q-btn>
          </div>

          <q-separator />

          <q-expansion-item
            v-model="isSkillTreesOpen"
            class="skill-tree-menu__expansion"
            dense
            group="skill-tree-menu"
            icon="mdi-file-tree"
            label="Skilltrees"
          >
            <div class="skill-tree-menu__body">
              <SkillTreeManager
                @select="loadSkillTreeFromMenu"
                @created="handleManagerCreated"
              >
                <template #extra>
              <!-- SUB-TREES DES AKTIVEN TREES -->
              <div class="skill-tree-menu__section skill-tree-menu__subtrees">
                <div class="skill-tree-menu__section-title">
                  Sub-Trees von {{ activeSkillTreeTitle }}
                </div>

                <VueDraggable
                  v-if="activeSubtreeEntries.length > 0"
                  v-model="orderedSubtreeEntries"
                  :animation="150"
                  handle=".skill-tree-menu__subtree-drag"
                  class="skill-tree-menu__subtree-list"
                >
                  <div
                    v-for="subTree in orderedSubtreeEntries"
                    :key="subTree.id"
                    class="skill-tree-menu__subtree-row"
                  >
                    <span
                      class="skill-tree-menu__drag skill-tree-menu__subtree-drag"
                      @click.stop.prevent
                    >
                      <q-icon
                        name="mdi-drag-vertical"
                        size="16px"
                      />
                    </span>

                    <button
                      type="button"
                      class="skill-tree-menu__name"
                      :title="`${subTree.title} einzeln Ã¶ffnen`"
                      @click="openSubtreeStandalone(subTree.id)"
                    >
                      {{ subTree.title }}
                    </button>

                    <span
                      class="skill-tree-menu__badge"
                      :class="{'skill-tree-menu__badge--sub': subTree.mode === 'reference'}"
                    >
                      {{ subTree.mode === 'embedded' ? 'Tree' : 'Ref' }}
                    </span>

                    <span class="skill-tree-menu__subtree-count">
                      {{ subTree.skillCount }}
                    </span>

                    <q-btn
                      class="toolbar-btn"
                      flat
                      round
                      dense
                      icon="mdi-close"
                      :aria-label="`${subTree.title} entfernen`"
                      @click.stop="removeSubtreeFromActive(subTree.id)"
                    >
                      <q-tooltip>Sub-Tree entfernen</q-tooltip>
                    </q-btn>
                  </div>
                </VueDraggable>

                <div
                  v-else
                  class="skill-tree-menu__hint"
                >
                  Keine Sub-Trees
                </div>

                <div
                  v-if="activeTreeUsage.isSubtree"
                  class="skill-tree-menu__hint"
                >
                  Dieser Tree ist selbst ein Sub-Tree. Eigene Sub-Trees sind
                  in v1 nicht mÃ¶glich.
                </div>

                <q-btn
                  flat
                  dense
                  no-caps
                  icon="mdi-plus"
                  label="Referenzkarte hinzufÃ¼gen"
                  class="skill-tree-menu__subtree-add full-width toolbar-btn"
                  :disable="activeTreeUsage.isSubtree"
                  @click="openSubtreePicker('reference')"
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
                    class="skill-tree-menu__io-btn toolbar-btn"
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
                    class="skill-tree-menu__io-btn toolbar-btn"
                    @click="openExportDialog"
                  >
                    <q-tooltip>Aktuellen Skilltree als JSON speichern</q-tooltip>
                  </q-btn>

                  <q-btn
                    flat
                    dense
                    no-caps
                    icon="mdi-share-variant"
                    label="Teilen"
                    class="skill-tree-menu__io-btn toolbar-btn"
                    @click="openShareDialog"
                  >
                    <q-tooltip>Link zum aktuellen Skilltree erstellen</q-tooltip>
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
                  class="full-width toolbar-btn"
                  :label="`Aktuellen Skilltree lÃ¶schen (${activeSkillTreeTitle})`"
                  @click="requestDeleteActiveSkillTree"
                />
              </div>
                </template>
              </SkillTreeManager>
            </div>
          </q-expansion-item>

          <q-separator />

          <q-expansion-item
            v-model="isGlobalSkillsOpen"
            class="skill-tree-menu__expansion"
            dense
            group="skill-tree-menu"
          >
            <template #header>
              <q-item-section avatar class="q-expansion-item__icon-section">
                <q-icon name="mdi-lightning-bolt" />
              </q-item-section>

              <q-item-section>
                <q-item-label>Skills</q-item-label>
              </q-item-section>

              <q-item-section side class="skill-tree-menu__skills-head">
                <!-- Ã–ffnet die Skills-Seite; stoppt den Klick, damit die
                     Expansion nicht zusÃ¤tzlich auf-/zuklappt. -->
                <q-btn
                  class="toolbar-btn"
                  flat
                  round
                  dense
                  icon="mdi-arrow-top-right"
                  aria-label="Skills-Seite Ã¶ffnen"
                  @click.stop="openSkillsPage"
                >
                  <q-tooltip>Skills-Seite Ã¶ffnen</q-tooltip>
                </q-btn>
              </q-item-section>
            </template>
            <div class="skill-tree-menu__body skill-tree-menu__body--skills">
              <SkillList
                :items="globalSkillList"
                :suggestions="globalSkillSuggestions"
                :query="globalSkillQuery"
                :selected-key="globalSkillSelectedKey"
                hint="Demo: Skills aus allen Trees, nach Titel gruppiert."
                show-jump
                @update:query="globalSkillQuery = $event"
                @select="globalSkillSelectedKey = $event.key"
                @suggest="applyGlobalSkillSuggestion"
                @jump="jumpToGlobalSkill"
              />
            </div>
          </q-expansion-item>
        </q-menu>
      </q-btn>

      <!-- MOBIL: eigene Verwaltungsseite statt q-menu -->
      <q-btn
        v-else
        class="skill-tree-toolbar__icon-btn"
        icon="mdi-library-outline"
        dense
        flat
        aria-label="Skilltrees verwalten"
        @click="openSkillTreesPage"
      >
        <q-tooltip>Skilltrees verwalten</q-tooltip>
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
        aria-label="Skilltree auswÃ¤hlen"
        @update:model-value="switchSkillTree"
      />

      <!-- ZURÃœCK ZUM MAIN-TREE, wenn ein Sub-Tree einzeln geÃ¶ffnet wurde -->
      <q-btn
        v-if="subtreeReturnTreeId && subtreeReturnTitle"
        class="skill-tree-toolbar__icon-btn skill-tree-toolbar__back"
        icon="mdi-arrow-left"
        dense
        flat
        :aria-label="`ZurÃ¼ck zu ${subtreeReturnTitle}`"
        @click="returnToParentTree"
      >
        <q-tooltip>ZurÃ¼ck zu {{ subtreeReturnTitle }}</q-tooltip>
      </q-btn>

      <!-- VIEW / EDIT UMSCHALTER -->
      <div class="skill-tree-toolbar__mode-stack">
        <q-btn
          class="skill-tree-toolbar__icon-btn"
          :icon="isEditMode ? 'mdi-eye-outline' : 'mdi-pencil-outline'"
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

        <!-- AUSFAHRBARE EDIT-TOOLBAR -->
        <q-btn
          v-if="isEditMode"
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
              : 'Gesamten Subtree beim Ziehen mitnehmen' }}
          </q-tooltip>
        </q-btn>
      </div>

      <!-- HERVORHEBUNG -->
      <q-btn
        class="skill-tree-toolbar__icon-btn"
        :class="{'skill-tree-toolbar__icon-btn--active': isHighlightActive}"
        icon="mdi-filter-variant"
        dense
        flat
        :aria-label="isHighlightActive
          ? 'Hervorhebung aktiv â€“ Filter Ã¶ffnen'
          : 'Hervorhebung'"
        :aria-pressed="isHighlightActive"
      >
        <q-tooltip>
          {{ isHighlightActive
            ? 'Hervorhebung aktiv â€“ Filter'
            : 'Hervorhebung' }}
        </q-tooltip>

        <q-menu
          class="skill-tree-filter-menu"
          anchor="bottom left"
          self="top left"
        >
          <div class="skill-tree-filter-menu__body">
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

            <q-btn-toggle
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
              Neu verfÃ¼gbare Skills nach dem Aktivieren nacheinander
              zeigen (max. 10).
            </div>
          </div>
        </q-menu>
      </q-btn>

      <!-- NUR IM EDIT-MODUS: STRUKTUR Ã„NDERN -->
      <div
        v-if="isEditMode"
        class="skill-tree-toolbar__edit-row"
      >
        <!-- AUSWAHLMODUS: Links-Drag zieht eine Auswahlbox.
             Bei aktivem Modus klappt darunter eine zweite SchaltflÃ¤che
             ("Drawer") fÃ¼r das kollektive Umwandeln der Verbindungen aus. -->
        <div class="skill-tree-toolbar__selection-stack skill-tree-toolbar__desktop-edit">
          <q-btn
            class="skill-tree-toolbar__icon-btn"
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
                ? 'Auswahlmodus aktiv: Links ziehen = Auswahlbox. Strg+Klick ergÃ¤nzt. Pannen mit Leertaste. Modus endet beim Verschieben.'
                : 'Auswahlmodus: Box aufziehen oder Strg+Klick; endet automatisch beim Verschieben.' }}
            </q-tooltip>
          </q-btn>

          <q-btn
            v-if="isSelectionMode"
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

                <q-item v-else-if="selectedBulkNodeCount < 2">
                  <q-item-section class="skill-bulk-edge-menu__hint">
                    Mindestens zwei Nodes markieren.
                  </q-item-section>
                </q-item>

                <q-item v-else-if="!selectedBulkEdges.length">
                  <q-item-section class="skill-bulk-edge-menu__hint">
                    Zwischen den markierten Nodes gibt es keine
                    Verbindungen.
                  </q-item-section>
                </q-item>

                <template v-else>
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
                      Alle auf â€ž{{ option.label }}â€œ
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
              </q-list>
            </q-menu>
          </q-btn>
        </div>

        <!-- + HINZUFÃœGEN: SKILLS UND SUB-TREES -->
        <q-btn
          class="skill-tree-toolbar__icon-btn skill-tree-toolbar__icon-btn--accent"
          icon="add"
          dense
          flat
          aria-label="Skill oder Sub-Tree hinzufÃ¼gen"
        >
          <q-tooltip>
            Skill oder Sub-Tree hinzufÃ¼gen
          </q-tooltip>

          <q-menu
            v-model="showAddMenu"
            :auto-close="false"
            persistent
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
                    HinzufÃ¼gen
                  </q-item-label>
                </q-item-section>

                <q-item-section side>
                  <q-btn
                    class="toolbar-btn"
                    flat
                    round
                    dense
                    icon="close"
                    aria-label="MenÃ¼ schlieÃŸen"
                    @click.stop="showAddMenu = false"
                  />
                </q-item-section>
              </q-item>

              <q-separator/>

              <q-item
                clickable
                @click="addHeaderNode"
              >
                <q-item-section avatar>
                  <q-icon
                    name="mdi-format-header-1"
                    size="20px"
                  />
                </q-item-section>

                <q-item-section>
                  <q-item-label>Neuer Header</q-item-label>
                </q-item-section>
              </q-item>

              <q-item
                clickable
                @click="addSkill"
              >
                <q-item-section avatar>
                  <q-icon
                    name="add"
                    size="20px"
                  />
                </q-item-section>

                <q-item-section>
                  <q-item-label>Neuer Skill</q-item-label>
                </q-item-section>
              </q-item>

              <q-item
                clickable
                @click="addTextNode"
              >
                <q-item-section avatar>
                  <q-icon
                    name="mdi-card-text-outline"
                    size="20px"
                  />
                </q-item-section>

                <q-item-section>
                  <q-item-label>Neuer Text</q-item-label>
                </q-item-section>
              </q-item>

              <q-item
                clickable
                @click="addContentNode"
              >
                <q-item-section avatar>
                  <q-icon
                    name="mdi-image-multiple-outline"
                    size="20px"
                  />
                </q-item-section>

                <q-item-section>
                  <q-item-label>Neuer Inhalt</q-item-label>
                </q-item-section>
              </q-item>

              <q-item
                v-if="hasSkillClipboard"
                clickable
                @click="pasteSkill"
              >
                <q-item-section avatar>
                  <q-icon
                    name="mdi-content-paste"
                    size="20px"
                  />
                </q-item-section>

                <q-item-section>
                  <q-item-label>Skill einfÃ¼gen</q-item-label>
                </q-item-section>
              </q-item>

              <q-separator/>

              <q-item
                clickable
                @click="openSubtreePicker('reference')"
              >
                <q-item-section avatar>
                  <q-icon
                    name="mdi-card-text-outline"
                    size="20px"
                  />
                </q-item-section>

                <q-item-section>
                  <q-item-label>Tree-Referenz</q-item-label>
                </q-item-section>
              </q-item>

              <q-item
                clickable
                @click="openSubtreePicker('embedded')"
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
                @click="openExternalLinkDialog()"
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
        </q-btn>

        <!-- LAYOUT -->
        <q-btn
          class="skill-tree-toolbar__action skill-tree-toolbar__desktop-edit"
          dense
          flat
          no-caps
          aria-label="Skilltree automatisch layouten"
          @click="openLayoutDialog"
        >
          <span class="skill-tree-toolbar__label">
            âœ¨ Layout
          </span>

          <span class="skill-tree-toolbar__icon">
            âœ¨
          </span>

          <q-tooltip>Skilltree automatisch layouten</q-tooltip>
        </q-btn>
      </div>

      <!-- TRAININGS-PLAYLIST (Staging fÃ¼r den Workout Builder) -->
      <q-btn
        class="skill-tree-toolbar__icon-btn skill-tree-toolbar__desktop-only"
        icon="mdi-playlist-play"
        dense
        flat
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
      </q-btn>

      <!-- MOBIL: Trainings-Playlist als Dialog (Button wandert ins MenÃ¼). -->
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
              aria-label="SchlieÃŸen"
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

      <!-- MOBIL: Die Toolbar-Aktionen in einem MenÃ¼ bÃ¼ndeln, damit die
           Leiste auf schmalen Screens nicht Ã¼berlÃ¤uft. Vollbild ist auch
           auÃŸerhalb des Edit-Modus verfÃ¼gbar. -->
      <q-btn
        class="skill-tree-toolbar__icon-btn skill-tree-toolbar__mobile-menu"
        icon="mdi-dots-horizontal"
        dense
        flat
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

            <q-separator v-if="AppFullscreen.isCapable"/>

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
        >
          <q-tooltip>Skilltree-Einstellungen</q-tooltip>

          <q-menu
            anchor="bottom right"
            self="top right"
            class="skill-tree-settings__menu"
          >
            <q-list class="skill-tree-settings__list">
              <q-item-label header class="skill-tree-settings__title">
                Skilltree-Einstellungen
              </q-item-label>

              <!-- DESIGN -->
              <q-expansion-item
                group="skilltree-settings"
                icon="mdi-palette-outline"
                label="Design"
                caption="Look, Effekte und Verbindungen"
                default-opened
              >
                <q-separator inset/>

                <q-list dense class="skill-tree-settings__section">
                  <div class="skill-tree-settings__field">
                    <q-select
                      v-model="skillTreeSettingsStore.design"
                      :options="designOptions"
                      emit-value
                      map-options
                      dense
                      outlined
                      label="Border-Stil"
                      class="skill-tree-settings__select"
                    />

                    <div class="skill-tree-settings__hint">
                      Rahmen, Orb und Grundlook des Nodes.
                    </div>
                  </div>

                  <div
                    class="skill-tree-settings__field skill-tree-settings__field--inline"
                  >
                    <div class="skill-tree-settings__label">
                      Button-Stil
                    </div>

                    <q-btn-toggle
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
                    <div class="skill-tree-settings__label">
                      Fortschritt am Node
                    </div>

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

                    <div class="skill-tree-settings__hint">
                      Mehrfachauswahl: Kreise, Balken, Striche und Rahmen
                      lassen sich kombinieren. Ist XP aus, wird nur Mastery
                      gezeigt.
                    </div>

                    <div
                      class="skill-tree-settings__subfield"
                      :class="{
                        'skill-tree-settings__subfield--disabled':
                          !badgeModeActive
                      }"
                    >
                      <div class="skill-tree-settings__label">
                        Kreise platzieren
                      </div>

                      <q-btn-toggle
                        v-model="skillTreeSettingsStore.nodeBadgePlacement"
                        :options="badgePlacementOptions"
                        :disable="!badgeModeActive"
                        no-caps
                        dense
                        unelevated
                        toggle-color="primary"
                        class="skill-tree-settings__badge-placement"
                      />

                      <div class="skill-tree-settings__hint">
                        Inline = im Node. Am Rand = halb auÃŸen an den
                        unteren Ecken.
                      </div>
                    </div>
                  </div>

                  <q-item
                    tag="label"
                    dense
                    class="skill-tree-settings__option"
                  >
                    <q-item-section>
                      <q-item-label>Balken-Glanz</q-item-label>
                      <q-item-label caption>
                        Glanz-Effekt auf Fortschrittsbalken.
                      </q-item-label>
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
                      v-model="skillTreeSettingsStore.connectionStyle"
                      :options="connectionStyleOptions"
                      option-label="label"
                      option-value="value"
                      emit-value
                      map-options
                      dense
                      outlined
                      label="Connection Style"
                      class="skill-tree-settings__select"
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

                    <div class="skill-tree-settings__hint">
                      {{ connectionStyleHint }}
                    </div>
                  </div>
                </q-list>
              </q-expansion-item>

              <q-separator/>

              <!-- DARSTELLUNG -->
              <q-expansion-item
                group="skilltree-settings"
                icon="mdi-tune"
                label="Darstellung"
                caption="Bild, Transparenz und Pfeile"
              >
                <q-separator inset/>

                <q-list dense class="skill-tree-settings__section">
                  <q-item tag="label" dense class="skill-tree-settings__option">
                    <q-item-section>
                      <q-item-label>Bild-Cover</q-item-label>
                      <q-item-label caption>
                        Bild fÃ¼llt den ganzen Node, Titel sitzt oben.
                      </q-item-label>
                    </q-item-section>

                    <q-item-section side>
                      <q-toggle
                        v-model="skillTreeSettingsStore.coverLayout"
                        dense
                      />
                    </q-item-section>
                  </q-item>

                  <q-item tag="label" dense class="skill-tree-settings__option">
                    <q-item-section>
                      <q-item-label>Transparentes Design</q-item-label>
                      <q-item-label caption>
                        VerfÃ¼gbare und gesperrte Skills treten zurÃ¼ck.
                      </q-item-label>
                    </q-item-section>

                    <q-item-section side>
                      <q-toggle
                        v-model="skillTreeSettingsStore.transparentMode"
                        dense
                      />
                    </q-item-section>
                  </q-item>

                  <q-item tag="label" dense class="skill-tree-settings__option">
                    <q-item-section>
                      <q-item-label>Hover-Hervorhebung</q-item-label>
                      <q-item-label caption>
                        Ãœberfahrene Skills und der geÃ¶ffnete Skill in voller Farbe.
                      </q-item-label>
                    </q-item-section>

                    <q-item-section side>
                      <q-toggle
                        v-model="skillTreeSettingsStore.hoverHighlight"
                        dense
                      />
                    </q-item-section>
                  </q-item>

                  <q-item tag="label" dense class="skill-tree-settings__option">
                    <q-item-section>
                      <q-item-label>Pfeile an Verbindungen</q-item-label>
                      <q-item-label caption>
                        Pfeilspitze in der Linienfarbe am Kantenende.
                      </q-item-label>
                    </q-item-section>

                    <q-item-section side>
                      <q-toggle
                        v-model="skillTreeSettingsStore.connectionArrows"
                        dense
                      />
                    </q-item-section>
                  </q-item>
                </q-list>
              </q-expansion-item>

              <q-separator/>

              <!-- LAYOUT -->
              <q-expansion-item
                group="skilltree-settings"
                icon="mdi-view-dashboard-outline"
                label="Layout"
                caption="AbstÃ¤nde und neue Verbindungen"
              >
                <q-separator inset/>

                <q-list dense class="skill-tree-settings__section">
                  <q-item
                    tag="label"
                    dense
                    class="skill-tree-settings__option skill-tree-settings__option--compact"
                  >
                    <q-item-section>
                      <q-item-label>Narrow</q-item-label>
                      <q-item-label caption>
                        Kompakte AbstÃ¤nde im Auto-Layout.
                      </q-item-label>
                    </q-item-section>

                    <q-item-section side>
                      <q-radio
                        v-model="skillTreeSettingsStore.layoutSpacing"
                        val="narrow"
                        size="xs"
                        dense
                      />
                    </q-item-section>
                  </q-item>

                  <q-item
                    tag="label"
                    dense
                    class="skill-tree-settings__option skill-tree-settings__option--compact"
                  >
                    <q-item-section>
                      <q-item-label>Wide</q-item-label>
                      <q-item-label caption>
                        Mehr Luft zwischen den Nodes.
                      </q-item-label>
                    </q-item-section>

                    <q-item-section side>
                      <q-radio
                        v-model="skillTreeSettingsStore.layoutSpacing"
                        val="wide"
                        size="xs"
                        dense
                      />
                    </q-item-section>
                  </q-item>

                  <div class="skill-tree-settings__field">
                    <q-select
                      v-model="skillTreeSettingsStore.defaultEdgeType"
                      :options="edgeTypeOptions"
                      option-label="label"
                      option-value="value"
                      emit-value
                      map-options
                      dense
                      outlined
                      label="Neue Verbindungen"
                      class="skill-tree-settings__select"
                    >
                      <template #selected>
                        <span class="skill-tree-settings__edge-value">
                          <span
                            class="skill-edge-type-line"
                            :class="`skill-edge-type-line--${skillTreeSettingsStore.defaultEdgeType}`"
                          />

                          {{ defaultEdgeTypeLabel }}
                        </span>
                      </template>

                      <template #option="scope">
                        <q-item v-bind="scope.itemProps">
                          <q-item-section avatar>
                            <span
                              class="skill-edge-type-line"
                              :class="`skill-edge-type-line--${scope.opt.value}`"
                            />
                          </q-item-section>

                          <q-item-section>
                            <q-item-label>{{ scope.opt.label }}</q-item-label>
                            <q-item-label
                              v-if="scope.opt.hint"
                              caption
                            >
                              {{ scope.opt.hint }}
                            </q-item-label>
                          </q-item-section>
                        </q-item>
                      </template>
                    </q-select>
                  </div>
                </q-list>
              </q-expansion-item>

              <q-separator/>

              <!-- FORTSCHRITT -->
              <q-expansion-item
                group="skilltree-settings"
                icon="mdi-chart-timeline-variant"
                label="Fortschritt"
                caption="Standard-Anzeigen und Level-Namen"
              >
                <q-separator inset/>

                <q-list dense class="skill-tree-settings__section">
                  <div class="skill-tree-settings__field">
                    <q-select
                      v-model="skillTreeSettingsStore.skillProgressDefaultDisplay"
                      :options="masteryModeOptions"
                      emit-value
                      map-options
                      dense
                      outlined
                      label="Standard-Anzeige"
                      class="skill-tree-settings__select"
                    />

                    <div class="skill-tree-settings__hint">
                      Meisterschaft (Umsetzung), gilt fÃ¼r Skills ohne eigene
                      Anzeige.
                    </div>
                  </div>

                  <div class="skill-tree-settings__field">
                    <q-select
                      v-model="skillTreeSettingsStore.skillXpDefaultDisplay"
                      :options="xpModeOptions"
                      emit-value
                      map-options
                      dense
                      outlined
                      label="Standard-Anzeige XP"
                      class="skill-tree-settings__select"
                    />

                    <div class="skill-tree-settings__hint">
                      XP (Wissen), Standard fÃ¼r Skills ohne eigene XP-Anzeige.
                    </div>
                  </div>

                  <div class="skill-tree-settings__field">
                    <q-select
                      v-model="skillTreeSettingsStore.levelNamingStyle"
                      :options="levelNamingOptions"
                      emit-value
                      map-options
                      dense
                      outlined
                      label="Level-Namen"
                      class="skill-tree-settings__select"
                    />

                    <div class="skill-tree-settings__hint">
                      {{ levelNamingPreview }}
                    </div>
                  </div>
                </q-list>
              </q-expansion-item>

              <q-separator/>

              <!-- PRESETS -->
              <q-expansion-item
                group="skilltree-settings"
                icon="mdi-auto-fix"
                label="Presets"
                caption="Schnelle Verbindungs-Looks"
              >
                <q-separator inset/>

                <q-list dense>
                  <q-item
                    v-for="preset in connectionPresets"
                    :key="preset.id"
                    clickable
                    v-close-popup
                    @click="applyConnectionPreset(preset)"
                  >
                    <q-item-section avatar>
                      <q-icon
                        :name="preset.icon"
                        size="18px"
                      />
                    </q-item-section>

                    <q-item-section>
                      <q-item-label>{{ preset.label }}</q-item-label>
                      <q-item-label caption>{{ preset.caption }}</q-item-label>
                    </q-item-section>

                    <q-item-section
                      v-if="isConnectionPresetActive(preset)"
                      side
                    >
                      <q-icon name="check" size="16px"/>
                    </q-item-section>
                  </q-item>
                </q-list>
              </q-expansion-item>
            </q-list>
          </q-menu>
        </q-btn>
      </div>

    </div>

    <!-- RECHTE TOOLBAR: Ansicht & Layout, nur ohne Main-Header.
         Gleiche Karte/Optik wie links, eigener Rand rechts. -->
    <div
      v-if="!layoutHeaderStore.headerVisible"
      class="skill-tree-toolbar skill-tree-toolbar--right"
    >
      <q-btn
        class="skill-tree-toolbar__icon-btn"
        icon="mdi-aspect-ratio"
        dense
        flat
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
    <!-- Nur im Edit-Modus und nur, solange der Zeiger Ã¼ber der Linie ist. -->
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
              v-for="option in hoveredEdgeTypeOptions"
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
                Verbindung lÃ¶schen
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
      @viewport-change="handleViewportChange"
      :nodes="flowNodes"
      :edges="flowEdges"
      :node-types="nodeTypes"
      :edge-types="edgeTypes"
      :min-zoom="minZoom"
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
      @node-mouse-enter="handleNodeMouseEnter"
      @node-mouse-leave="handleNodeMouseLeave"
      @node-drag="handleSubtreeCardDrag"
      @node-drag-stop="handleSubtreeCardDragStop"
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
      <!-- Zoom + Fit View. Der Interaktions-Lock ist Ã¼berflÃ¼ssig: Im
           View-Modus sind Nodes nicht selektierbar/draggbar, im Edit-Modus
           steuert der Modus-Umschalter die Interaktion.
           Die Â±-Buttons sind per Slot ersetzt: identische Optik, aber
           Ã—2/Ã·2 statt der 1,2-Schritte von Vue Flow. -->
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

    <!-- DETAIL PANEL -->
    <div
      v-if="selectedNode"
      class="skill-detail-panel"
      :class="[
        isHeaderNode
          ? 'skill-detail-panel--header-node'
          : `skill-detail-panel--rarity-${selectedNode.data.rarity}`,
        {'skill-detail-panel--mastered': !isHeaderNode && stateChipMastered},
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

      <!-- HEADER -->
      <div class="skill-detail-panel__header">
        <div class="skill-detail-panel__header-main">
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

        <div class="skill-detail-panel__heading">
          <div class="skill-detail-panel__title">
            {{ selectedNode.data.title }}
          </div>
        </div>
        </div>

        <div class="skill-detail-panel__header-actions">
          <div
            v-if="selectedNode.type === 'skill'"
            class="skill-detail-panel__meta"
          >
            <!-- VIEW: fest. EDIT: MenÃ¼ mit den 5 Stufen. -->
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
              :aria-label="`Seltenheit Ã¤ndern: ${rarityLabel}`"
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
                 â€žAktivâ€œ und â€žVerfÃ¼gbarâ€œ; â€žGesperrtâ€œ ist nicht klickbar,
                 â€žGemeistertâ€œ ergibt sich aus der Mastery und bleibt als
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
              <span class="skill-detail-panel__state-dot"/>

              {{ stateLabel }}

              <q-icon
                v-if="selectedNode.data.state === 'locked'"
                name="mdi-lock"
                size="11px"
              />

              <q-icon
                v-else-if="stateChipMastered"
                name="mdi-star"
                size="11px"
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

              <q-menu anchor="bottom left" self="top left">
                <q-list dense style="min-width: 210px">
                  <q-item-label header>
                    Fokus-Stufe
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
                      spaced
                    />
                  </template>
                </q-list>
              </q-menu>
            </q-btn>
          </div>

          <q-btn
            v-if="detailPanelEditable"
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

      <q-separator
        inset
        class="skill-detail-panel__mobile-separator"
      />

      <!-- INHALTE -->
      <div class="skill-detail-panel__scroll">

        <!-- HEADER NODE: ONLY TITLE -->
        <template v-if="isHeaderNode">

          <!-- VIEW MODE -->
          <div
            v-if="!detailEditMode"
            class="skill-detail-panel__description"
          >
            Abschnitts-Header. Keine Werte, keine Inhalte â€“ nur ein Titel.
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
            <label>Titel</label>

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
                    Titel darf Ã¼ber mehrere Zeilen laufen.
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

        <!-- SKILL NODE -->
        <template v-else>

          <!-- VIEW MODE -->
          <template v-if="!detailEditMode">

          <!-- BESCHREIBUNG + PERSÃ–NLICHE NOTIZ (geteilte Komponente) -->
          <SkillDetailText
            v-if="selectedSkillHasText"
            class="skill-detail-panel__description-area"
            :skill="selectedNode.data"
          />

          <!-- MASTERY -->
          <div class="skill-detail-panel__field">
            <label>{{ t('SkillTree.mastery.label') }}</label>

            <div
              v-if="selectedMasteryDisplay !== 'binary'"
              class="skill-detail-panel__mastery"
            >
              <!-- Stufen: 5 diskrete Meilensteine statt Dauerbalken -->
              <div
                v-if="selectedMasteryDisplay === 'levels'"
                class="skill-detail-panel__level-track"
                :aria-label="`Stufe ${selectedMasteryLevel} von 5`"
              >
                <div
                  v-for="step in 5"
                  :key="`mastery-level-${step}`"
                  class="skill-detail-panel__level-segment"
                  :class="{
                    'skill-detail-panel__level-segment--filled':
                      step <= selectedMasteryLevel,
                    'skill-detail-panel__level-segment--gold':
                      selectedMasteryLevel === 5
                  }"
                />
              </div>

              <div
                v-else
                class="skill-detail-panel__mastery-bar"
                :class="{
                  'skill-detail-panel__mastery-bar--shine':
                    skillTreeSettingsStore.masteryShine,
                  'skill-detail-panel__mastery-bar--bump': barBumps.mastery
                }"
              >
                <div
                  class="skill-detail-panel__mastery-progress"
                  :style="{
                    width: `${Math.max(
                      0,
                      Math.min(100, percentFromMastery(selectedNode.data.mastery))
                    )}%`
                  }"
                />
              </div>

              <div
                v-if="selectedMasteryDisplay === 'levels'"
                class="skill-detail-panel__mastery-bar skill-detail-panel__level-progress"
                :class="{'skill-detail-panel__mastery-bar--bump': barBumps.mastery}"
              >
                <div
                  class="skill-detail-panel__mastery-progress"
                  :style="{width: `${selectedMasteryLevelProgress}%`}"
                />
              </div>

              <div class="mastery-value">
                <template v-if="selectedMasteryDisplay === 'percent'">
                  {{ selectedMasteryPercent }} %
                </template>
                <template v-else-if="selectedMasteryDisplay === 'levels'">
                  {{ selectedMasteryLevel > 0
                    ? `Level ${selectedMasteryLevel} Â· ${selectedMasteryLevelLabel}`
                    : 'Noch kein Level' }}
                </template>
                <template v-else>
                  {{ selectedNode.data.mastery }} / {{ MASTERY_MAX }}
                </template>
              </div>

              <div
                v-if="selectedMasteryDisplay === 'levels'"
                class="skill-detail-panel__level-caption"
              >
                {{ selectedMasteryLevelCaption }}
              </div>
            </div>

            <div
              v-else
              class="skill-detail-panel__hint"
            >
              BinÃ¤r: gelernt / nicht gelernt. Der Status-Chip oben schaltet
              den Skill.
            </div>
          </div>

          <!-- XP (WISSEN) -->
          <div class="skill-detail-panel__field">
            <label>{{ t('SkillTree.xp.label') }}</label>

            <div
              v-if="selectedXpDisplay === 'off'"
              class="skill-detail-panel__hint"
            >
              XP (Wissen) wird fÃ¼r diesen Skill nicht angezeigt.
            </div>

            <div
              v-else-if="selectedXpDisplay === 'binary'"
              class="skill-detail-panel__hint"
            >
              BinÃ¤r: XP vorhanden / kein XP (ab 1 XP).
            </div>

            <template v-else>
              <div
                v-if="selectedXpDisplay === 'levels'"
                class="skill-detail-panel__level-track skill-detail-panel__level-track--xp"
                :aria-label="`XP-Stufe ${selectedXpLevel} von 5`"
              >
                <div
                  v-for="step in 5"
                  :key="`xp-level-${step}`"
                  class="skill-detail-panel__level-segment"
                  :class="{
                    'skill-detail-panel__level-segment--filled':
                      step <= selectedXpLevel,
                    'skill-detail-panel__level-segment--max':
                      selectedXpLevel === 5
                  }"
                />
              </div>

              <div
                v-else
                class="skill-detail-panel__mastery-bar skill-detail-panel__mastery-bar--xp"
                :class="{'skill-detail-panel__mastery-bar--bump': barBumps.xp}"
              >
                <div
                  class="skill-detail-panel__mastery-progress"
                  :style="{width: `${selectedXpPercent}%`}"
                />
              </div>

              <div
                v-if="selectedXpDisplay === 'levels'"
                class="skill-detail-panel__mastery-bar skill-detail-panel__mastery-bar--xp skill-detail-panel__level-progress"
                :class="{'skill-detail-panel__mastery-bar--bump': barBumps.xp}"
              >
                <div
                  class="skill-detail-panel__mastery-progress"
                  :style="{width: `${selectedXpLevelProgress}%`}"
                />
              </div>

              <div class="mastery-value">
                <template v-if="selectedXpDisplay === 'percent'">
                  {{ selectedXpPercent }} %
                </template>
                <template v-else-if="selectedXpDisplay === 'levels'">
                  {{ selectedXpLevel > 0
                    ? `Level ${selectedXpLevel} Â· ${selectedXpLevelLabel}`
                    : 'Noch kein Level' }}
                </template>
                <template v-else>
                  {{ selectedXpValue }} / {{ XP_MAX }} XP
                </template>
              </div>

              <div
                v-if="selectedXpDisplay === 'levels'"
                class="skill-detail-panel__level-caption"
              >
                {{ selectedXpLevelCaption }}
              </div>
            </template>

          </div>

          <!-- TRAINING -->
          <div
            v-if="!selectedNodeIsEmbedded"
            class="skill-detail-panel__field"
          >
            <label>Training</label>

            <!-- Heute bereits getrackt: SchnellzÃ¤hler + Minuten -->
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

                <!-- CounterPopup bringt die Â±1-Reihe selbst mit;
                     steps ergÃ¤nzen nur die SprÃ¼nge. -->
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
                  Â· {{ formatEntryWeight(todaySkillEntry) }} kg
                </span>
                <span v-if="todaySkillEntry.category">
                  {{ todaySkillReps > 0 ? 'Â· ' : '' }}{{ todaySkillEntry.category }}
                </span>
              </div>
            </div>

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
                      <q-tooltip>Offline verfÃ¼gbar</q-tooltip>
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
                        <q-tooltip>Offline verfÃ¼gbar</q-tooltip>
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
                    Quelle gelÃ¶scht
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

            <RichTextInput
              :model-value="selectedNode.data.description || ''"
              placeholder="Kurze Beschreibung â€¦"
              @update:model-value="updateSkill('description', $event)"
            />
          </div>

          <!-- PERSÃ–NLICHE NOTIZ -->
          <div class="skill-detail-panel__field skill-detail-panel__note-edit">
            <label>PersÃ¶nliche Notiz</label>

            <div class="skill-detail-panel__hint">
              Nur fÃ¼r dich â€“ wird standardmÃ¤ÃŸig nicht exportiert.
              FÃ¼r Meinung und Erfahrung; die Beschreibung bleibt neutral
              und faktisch.
            </div>

            <RichTextInput
              :model-value="selectedNode.data.personalNote || ''"
              placeholder="Eigene Meinung, Erfahrung, Vorbehalte â€¦"
              @update:model-value="updateSkill('personalNote', $event)"
            />
          </div>

          <!-- ICON / BILD -->
          <div class="skill-detail-panel__field">
            <label>Icon / Bild</label>

            <div class="skill-detail-panel__icon-image-row">
              <input
                class="skill-detail-panel__icon-input"
                :value="selectedNode.data.icon"
                type="text"
                aria-label="Icon"
                @input="updateSkill('icon', firstIconGrapheme($event.target.value))"
              >

              <EmojiPickerButton
                :model-value="selectedNode.data.icon || ''"
                :show-current="false"
                @update:model-value="updateSkill('icon', $event)"
              />

              <q-btn
                class="skill-detail-panel__image-btn"
                :class="{
                  'skill-detail-panel__image-btn--empty':
                    !selectedNode.data.image
                }"
                flat
                dense
                round
                :aria-label="selectedNode.data.image
                  ? 'Bild Ã¤ndern'
                  : 'Bild hinzufÃ¼gen'"
              >
                <img
                  v-if="selectedNode.data.image && !detailImageError"
                  class="skill-detail-panel__image-thumb"
                  :src="selectedNode.data.image"
                  alt=""
                  @error="detailImageError = true"
                >

                <q-icon
                  v-else
                  :name="detailImageError
                    ? 'mdi-image-broken-variant'
                    : 'mdi-image-plus'"
                  size="20px"
                />

                <q-tooltip>
                  {{ selectedNode.data.image
                    ? 'Bild Ã¤ndern (URL oder Upload)'
                    : 'Bild statt Icon hinzufÃ¼gen' }}
                </q-tooltip>

                <!-- URL/Upload bleiben erreichbar, ohne die Icon-Zeile zu sprengen. -->
                <q-menu
                  anchor="bottom right"
                  self="top right"
                  class="skill-detail-panel__image-menu"
                  @show="detailImageError = false"
                >
                  <div class="skill-detail-panel__image-menu-body">
                    <div class="skill-detail-panel__image-menu-row">
                      <input
                        :value="isUploadedSkillImage ? '' : selectedNode.data.image"
                        type="text"
                        placeholder="Bild-URL einfÃ¼gen"
                        @input="updateSkill('image', $event.target.value.trim())"
                      >

                      <q-btn
                        outline
                        dense
                        round
                        icon="upload"
                        class="toolbar-btn"
                        aria-label="Bild hochladen"
                        :loading="isUploadingSkillImage"
                        @click="triggerSkillImageUpload"
                      >
                        <q-tooltip>Bild hochladen</q-tooltip>
                      </q-btn>
                    </div>

                    <div class="skill-detail-panel__hint">
                      Bild ersetzt das Icon. Uploads werden automatisch
                      verkleinert.
                    </div>
                  </div>
                </q-menu>
              </q-btn>

              <q-btn
                v-if="selectedNode.data.image"
                flat
                dense
                round
                icon="delete"
                class="toolbar-btn"
                aria-label="Bild entfernen"
                @click="removeSkillImage"
              >
                <q-tooltip>Bild entfernen</q-tooltip>
              </q-btn>
            </div>

            <input
              ref="skillImageInput"
              class="skill-image-editor__file"
              type="file"
              accept="image/*"
              @change="handleSkillImageUpload"
            >
          </div>

          <!-- MASTERY -->
          <div class="skill-detail-panel__field">
            <div class="skill-detail-panel__field-head">
              <label>{{ t('SkillTree.mastery.label') }}</label>

              <q-btn
                class="toolbar-btn"
                flat
                dense
                round
                icon="mdi-cog-outline"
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
                      emit-value
                      map-options
                      dense
                      outlined
                      :label="t('SkillTree.mastery.style')"
                      :disable="selectedNodeIsEmbedded"
                      class="skill-detail-panel__mastery-style"
                      @update:model-value="setMasteryDisplay"
                    />
                  </div>
                </q-menu>
              </q-btn>
            </div>

            <template v-if="selectedMasteryDisplay !== 'binary'">
              <div
                v-if="selectedMasteryDisplay === 'levels'"
                class="skill-detail-panel__level-track"
                :aria-label="`Stufe ${selectedMasteryLevel} von 5`"
              >
                <div
                  v-for="step in 5"
                  :key="`mastery-edit-level-${step}`"
                  class="skill-detail-panel__level-segment"
                  :class="{
                    'skill-detail-panel__level-segment--filled':
                      step <= selectedMasteryLevel,
                    'skill-detail-panel__level-segment--gold':
                      selectedMasteryLevel === 5
                  }"
                />
              </div>

              <q-slider
                v-if="selectedMasteryDisplay === 'percent'"
                :model-value="selectedMasteryPercent"
                :min="0"
                :max="100"
                :step="1"
                label
                :label-value="`${selectedMasteryPercent} %`"
                :disable="!canEditMastery"
                class="skill-detail-panel__mastery-slider skill-detail-panel__mastery-slider--mastery"
                @update:model-value="setMasterySlider"
              />

              <q-slider
                v-else-if="selectedMasteryDisplay === 'levels'"
                :model-value="selectedMasteryLevelProgress"
                :min="0"
                :max="100"
                :step="1"
                label
                :label-value="`${selectedMasteryLevelProgress} %`"
                :disable="!canEditMastery"
                class="skill-detail-panel__mastery-slider skill-detail-panel__level-progress skill-detail-panel__mastery-slider--mastery"
                @update:model-value="setMasteryLevelProgress"
                @change="resetMasteryLevelJumpLock"
              />

              <q-slider
                v-else
                :model-value="Number(selectedNode.data.mastery) || 0"
                :min="0"
                :max="MASTERY_MAX"
                :step="MASTERY_SLIDER_STEP"
                label
                :label-value="`${Number(selectedNode.data.mastery) || 0} / ${MASTERY_MAX}`"
                :disable="!canEditMastery"
                class="skill-detail-panel__mastery-slider skill-detail-panel__mastery-slider--mastery"
                @update:model-value="setMasterySlider"
              />

              <div class="mastery-value">
                {{ selectedMasteryDisplay === 'percent'
                  ? `${selectedMasteryPercent} %`
                  : `${selectedNode.data.mastery} / ${MASTERY_MAX}` }}
              </div>

              <div
                v-if="selectedMasteryDisplay === 'levels'"
                class="skill-detail-panel__level-caption"
              >
                {{ selectedMasteryLevelCaption }}
              </div>

              <!-- SCHNELLE MASTERY-STEUERUNG (nur Edit) -->
              <div
                v-if="!selectedNodeIsEmbedded"
                class="skill-detail-panel__mastery-controls"
              >
                <q-btn
                  v-for="step in masteryDecreaseSteps"
                  :key="`edit-mastery-minus-${step}`"
                  dense
                  flat
                  round
                  :label="masteryStepLabel(step, 'âˆ’')"
                  :aria-label="t('SkillTree.mastery.decrease', {
                    step: isPercentMastery ? `${step} %` : step
                  })"
                  class="toolbar-btn"
                  style="width: 32px; height: 32px; font-size: 10px"
                  :disable="!canEditMastery || selectedNode.data.mastery <= 0"
                  @click="changeMasteryDisplay(-step)"
                />

                <q-btn
                  dense
                  flat
                  icon="remove"
                  :aria-label="isPercentMastery
                    ? 'Meisterschaft um 1 % verringern'
                    : t('SkillTree.mastery.decrease', {step: 1})"
                  class="toolbar-btn"
                  :disable="!canEditMastery || selectedNode.data.mastery <= 0"
                  @click="changeMasteryDisplay(-1)"
                />

                <q-btn
                  dense
                  flat
                  icon="add"
                  :aria-label="isPercentMastery
                    ? 'Meisterschaft um 1 % erhÃ¶hen'
                    : t('SkillTree.mastery.increase', {step: 1})"
                  class="toolbar-btn"
                  :disable="!canEditMastery || selectedNode.data.mastery >= MASTERY_MAX"
                  @click="changeMasteryDisplay(1)"
                />

                <q-btn
                  v-for="step in masteryIncreaseSteps"
                  :key="`edit-mastery-plus-${step}`"
                  dense
                  flat
                  round
                  :label="masteryStepLabel(step, '+')"
                  :aria-label="t('SkillTree.mastery.increase', {
                    step: isPercentMastery ? `${step} %` : step
                  })"
                  class="toolbar-btn"
                  style="width: 32px; height: 32px; font-size: 10px"
                  :disable="!canEditMastery || selectedNode.data.mastery >= MASTERY_MAX"
                  @click="changeMasteryDisplay(step)"
                />
              </div>

              <div
                v-if="selectedMasteryDisplay === 'levels' && !selectedNodeIsEmbedded"
                class="skill-detail-panel__mastery-controls"
              >
                <q-btn
                  dense
                  outline
                  no-caps
                  icon="mdi-chevron-double-down"
                  label="Stufe zurÃ¼ck"
                  class="skill-detail-panel__level-jump"
                  :disable="!canEditMastery || selectedMasteryLevel <= 0"
                  @click="changeMasteryLevel(-1)"
                >
                  <q-tooltip>
                    Zur vorherigen Stufe ({{ previousMasteryLevelThreshold }})
                  </q-tooltip>
                </q-btn>

                <q-btn
                  dense
                  outline
                  no-caps
                  icon-right="mdi-chevron-double-up"
                  label="NÃ¤chste Stufe"
                  class="skill-detail-panel__level-jump"
                  :disable="!canEditMastery || selectedMasteryLevel >= 5"
                  @click="changeMasteryLevel(1)"
                >
                  <q-tooltip>
                    {{ nextMasteryLevelThreshold === null
                      ? 'Maximalstufe erreicht'
                      : `NÃ¤chste Stufe ab ${nextMasteryLevelThreshold} Mastery` }}
                  </q-tooltip>
                </q-btn>
              </div>
            </template>

            <div
              v-else
              class="skill-detail-panel__hint"
            >
              BinÃ¤r: gelernt / nicht gelernt. Der Status oben schaltet den
              Skill.
            </div>
          </div>

          <!-- XP (WISSEN) -->
          <div class="skill-detail-panel__field">
            <div class="skill-detail-panel__field-head">
              <label>{{ t('SkillTree.xp.label') }}</label>

              <q-btn
                class="toolbar-btn"
                flat
                dense
                round
                icon="mdi-cog-outline"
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
                      emit-value
                      map-options
                      dense
                      outlined
                      :label="t('SkillTree.xp.style')"
                      :disable="selectedNodeIsEmbedded"
                      class="skill-detail-panel__mastery-style"
                      @update:model-value="setXpDisplay"
                    />
                  </div>
                </q-menu>
              </q-btn>
            </div>

            <template
              v-if="selectedXpDisplay !== 'off' && selectedXpDisplay !== 'binary'"
            >
              <div
                v-if="selectedXpDisplay === 'levels'"
                class="skill-detail-panel__level-track skill-detail-panel__level-track--xp"
                :aria-label="`XP-Stufe ${selectedXpLevel} von 5`"
              >
                <div
                  v-for="step in 5"
                  :key="`xp-edit-level-${step}`"
                  class="skill-detail-panel__level-segment"
                  :class="{
                    'skill-detail-panel__level-segment--filled':
                      step <= selectedXpLevel,
                    'skill-detail-panel__level-segment--max':
                      selectedXpLevel === 5
                  }"
                />
              </div>

              <q-slider
                v-if="selectedXpDisplay === 'percent'"
                :model-value="selectedXpPercent"
                :min="0"
                :max="100"
                :step="1"
                label
                :label-value="`${selectedXpPercent} %`"
                :disable="!canEditXp"
                class="skill-detail-panel__mastery-slider skill-detail-panel__mastery-slider--xp"
                @update:model-value="setXpSlider"
              />

              <q-slider
                v-else-if="selectedXpDisplay === 'levels'"
                :model-value="selectedXpLevelProgress"
                :min="0"
                :max="100"
                :step="1"
                label
                :label-value="`${selectedXpLevelProgress} %`"
                :disable="!canEditXp"
                class="skill-detail-panel__mastery-slider skill-detail-panel__level-progress skill-detail-panel__mastery-slider--xp"
                @update:model-value="setXpLevelProgress"
                @change="resetXpLevelJumpLock"
              />

              <q-slider
                v-else
                :model-value="Number(selectedNode.data.xp) || 0"
                :min="0"
                :max="XP_MAX"
                :step="XP_SLIDER_STEP"
                label
                :label-value="`${Number(selectedNode.data.xp) || 0} / ${XP_MAX}`"
                :disable="!canEditXp"
                class="skill-detail-panel__mastery-slider skill-detail-panel__mastery-slider--xp"
                @update:model-value="setXpSlider"
              />

              <div class="mastery-value">
                <template v-if="selectedXpDisplay === 'percent'">
                  {{ selectedXpPercent }} %
                </template>
                <template v-else-if="selectedXpDisplay === 'levels'">
                  {{ selectedXpLevel > 0
                    ? `Level ${selectedXpLevel} Â· ${selectedXpLevelLabel}`
                    : 'Noch kein Level' }}
                </template>
                <template v-else>
                  {{ selectedNode.data.xp }} / {{ XP_MAX }} XP
                </template>
              </div>

              <div
                v-if="selectedXpDisplay === 'levels'"
                class="skill-detail-panel__level-caption"
              >
                {{ selectedXpLevelCaption }}
              </div>

              <!-- SCHNELLE XP-STEUERUNG (nur Edit) -->
              <div
                v-if="!selectedNodeIsEmbedded"
                class="skill-detail-panel__mastery-controls"
              >
                <q-btn
                  v-for="step in xpDecreaseSteps"
                  :key="`edit-xp-minus-${step}`"
                  dense
                  flat
                  round
                  :label="xpStepLabel(step, 'âˆ’')"
                  :aria-label="`XP um ${isPercentXp ? `${step} %` : step} verringern`"
                  class="toolbar-btn"
                  style="width: 32px; height: 32px; font-size: 10px"
                  :disable="!canEditXp || selectedXpValue <= 0"
                  @click="changeXpDisplay(-step)"
                />

                <q-btn
                  dense
                  flat
                  icon="remove"
                  aria-label="XP um 1 verringern"
                  class="toolbar-btn"
                  :disable="!canEditXp || selectedXpValue <= 0"
                  @click="changeXp(-1)"
                />

                <q-btn
                  dense
                  flat
                  icon="add"
                  aria-label="XP um 1 erhÃ¶hen"
                  class="toolbar-btn"
                  :disable="!canEditXp || selectedXpValue >= XP_MAX"
                  @click="changeXp(1)"
                />

                <q-btn
                  v-for="step in xpIncreaseSteps"
                  :key="`edit-xp-plus-${step}`"
                  dense
                  flat
                  round
                  :label="xpStepLabel(step, '+')"
                  :aria-label="`XP um ${isPercentXp ? `${step} %` : step} erhÃ¶hen`"
                  class="toolbar-btn"
                  style="width: 32px; height: 32px; font-size: 10px"
                  :disable="!canEditXp || selectedXpValue >= XP_MAX"
                  @click="changeXpDisplay(step)"
                />
              </div>

              <div
                v-if="selectedXpDisplay === 'levels' && !selectedNodeIsEmbedded"
                class="skill-detail-panel__mastery-controls"
              >
                <q-btn
                  dense
                  outline
                  no-caps
                  icon="mdi-chevron-double-down"
                  label="Stufe zurÃ¼ck"
                  class="skill-detail-panel__level-jump"
                  :disable="!canEditXp || selectedXpLevel <= 0"
                  @click="changeXpLevel(-1)"
                >
                  <q-tooltip>
                    Zur vorherigen Stufe ({{ previousXpLevelThreshold }} XP)
                  </q-tooltip>
                </q-btn>

                <q-btn
                  dense
                  outline
                  no-caps
                  icon-right="mdi-chevron-double-up"
                  label="NÃ¤chste Stufe"
                  class="skill-detail-panel__level-jump"
                  :disable="!canEditXp || selectedXpLevel >= 5"
                  @click="changeXpLevel(1)"
                >
                  <q-tooltip>
                    {{ nextXpLevelThreshold === null
                      ? 'Maximalstufe erreicht'
                      : `NÃ¤chste Stufe ab ${nextXpLevelThreshold} XP` }}
                  </q-tooltip>
                </q-btn>
              </div>
            </template>

            <div
              v-else-if="selectedXpDisplay === 'off'"
              class="skill-detail-panel__hint"
            >
              XP wird nicht angezeigt. Anzeige-Optionen oben Ã¶ffnen, um Wissen
              zu erfassen.
            </div>

            <div
              v-else
              class="skill-detail-panel__hint"
            >
              BinÃ¤r: XP vorhanden / kein XP (ab 1 XP).
            </div>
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
              label="ZÃ¤hlt zu"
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

          <!-- SKILL LÃ–SCHEN (nur im Bearbeiten-Modus) -->
          <div
            v-if="isEditMode"
            class="skill-detail-panel__field"
          >
            <q-btn
              class="toolbar-btn"
              icon="delete"
              label="Skill lÃ¶schen"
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
        @update="applySkillContent"
        @close="showContentSettings = false"
      />
    </q-dialog>

    <!-- CONTENT-NODE: INHALT BEARBEITEN -->
    <ContentNodeDialog
      v-model="showContentNodeDialog"
      :data="contentNodeData"
      @save="saveContentNode"
    />

    <!-- CONTENT-NODE: VIDEO-PLAYER -->
    <q-dialog v-model="showContentVideo">
      <q-card style="width: min(960px, 94vw); max-width: 94vw">
        <VideoPlayer
          v-if="contentVideo"
          :video="contentVideo"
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
                ? 'Subtree einfÃ¼gen'
                : 'Referenzkarte einfÃ¼gen' }}
            </div>
            <div class="text-caption">
              <template v-if="subtreeInsertMode === 'embedded'">
                Der Tree wird als aufklappbarer Bereich eingebettet. Die
                Nodes sind sichtbar und kÃ¶nnen angeklickt werden.
              </template>
              <template v-else>
                Der Tree wird nur als verlinkte Karte angezeigt â€“ ohne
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
            aria-label="Dialog schlieÃŸen"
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
            label="Skilltree auswÃ¤hlen"
            placeholder="Tree suchenâ€¦"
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
            Nur Trees ohne eigene Sub-Trees kÃ¶nnen in v1 hinzugefÃ¼gt werden.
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
            label="HinzufÃ¼gen"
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
            aria-label="Dialog schlieÃŸen"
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
            placeholder="https://â€¦"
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
            :label="externalLinkNodeId ? 'Speichern' : 'HinzufÃ¼gen'"
            @click="saveExternalLink"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- LAYOUT CONFIRMATION -->
    <ConfirmDialog
      :visible="showLayoutConfirm"
      :ok-label="t('global.label.apply')"
      @update:visible="showLayoutConfirm = false"
      @onCloseEvent="showLayoutConfirm = false"
      @onOkEvent="confirmLayout"
    >
      <div class="q-pa-md">
        <div class="text-subtitle1 text-weight-bold q-mb-sm">
          Skilltree automatisch layouten?
        </div>

        <div>
          Alle Nodes werden neu angeordnet. Manuell verschobene Positionen
          gehen dabei verloren.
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
          class="q-mt-md"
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

        <div class="text-caption q-mt-sm" style="opacity: 0.65">
          {{ layoutStrategyCaption(pendingLayoutStrategy) }}
        </div>

        <q-select
          v-model="skillTreeSettingsStore.hauptpfadLayout"
          :options="hauptpfadLayoutOptions"
          option-label="label"
          option-value="value"
          emit-value
          map-options
          dense
          outlined
          label="Hauptpfad (Q)"
          class="q-mt-md"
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

        <div class="text-caption q-mt-sm" style="opacity: 0.65">
          {{ hauptpfadLayoutCaption }}
        </div>

        <div
          v-if="hauptpfadComponents.count > 0 && hauptpfadComponents.components > 1"
          class="text-caption text-warning q-mt-sm"
        >
          Hauptpfad unterbrochen: {{ hauptpfadComponents.count }} Q-Nodes in
          {{ hauptpfadComponents.components }} getrennten Gruppen. Für die
          Spine-Mitte zählt nur die längste Gruppe.
        </div>

        <template v-if="pendingLayoutNeedsFocus">
          <div
            v-if="layoutFocusTargetLabel"
            class="text-caption q-mt-sm"
            style="opacity: 0.65"
          >
            Fokus: {{ layoutFocusTargetLabel }}
          </div>
          <div v-else class="text-caption text-warning q-mt-sm">
            Zuerst einen Skill im Canvas auswÃ¤hlen.
          </div>
        </template>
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
          WÃ¤hle, welche persÃ¶nlichen Daten in der JSON-Datei landen.
          Die Beschreibung bleibt immer enthalten.
        </div>

        <q-checkbox
          v-model="exportOptions.personalNotes"
          dense
          label="PersÃ¶nliche Notizen"
          class="skill-export-option"
        />

        <div class="skill-export-option__hint">
          EnthÃ¤lt subjektive Meinungen und Erfahrungen.
        </div>

        <q-checkbox
          v-model="exportOptions.mastery"
          dense
          :label="t('SkillTree.mastery.level')"
          class="skill-export-option"
        />

        <div class="skill-export-option__hint">
          PersÃ¶nlicher Fortschritt (0â€“{{ MASTERY_MAX }}).
        </div>

        <q-checkbox
          v-model="exportOptions.state"
          dense
          label="Aktivierungsstatus"
          class="skill-export-option"
        />

        <div class="skill-export-option__hint">
          Ob ein Skill aktiv, verfÃ¼gbar, gesperrt oder gemeistert ist.
        </div>

        <q-checkbox
          v-model="exportOptions.focusTiers"
          dense
          label="Fokus-Stufen"
          class="skill-export-option"
        />

        <div class="skill-export-option__hint">
          PersÃ¶nliche Trainingsabsicht (Stufen 1â€“3).
        </div>

        <div class="text-caption q-mt-md" style="opacity: 0.65">
          FÃ¼r geteilte Trees: Beschreibung neutral und faktisch halten,
          persÃ¶nliche Einordnungen in die Notiz schreiben.
        </div>
      </div>
    </ConfirmDialog>

    <!-- SKILL LÃ–SCHEN -->
    <ConfirmDialog
      :visible="showDeleteSkillConfirm"
      :ok-label="t('global.label.delete')"
      @update:visible="showDeleteSkillConfirm = false"
      @onCloseEvent="showDeleteSkillConfirm = false"
      @onOkEvent="confirmDeleteSkill"
    >
      <div class="q-pa-md">
        <div class="text-subtitle1 text-weight-bold q-mb-sm">
          Node lÃ¶schen?
        </div>

        <div>
          â€ž{{ nodeToDelete?.data.title }}â€œ wird aus dem Skilltree entfernt.
          Verbindungen zu diesem Node werden ebenfalls gelÃ¶scht.
          Das lÃ¤sst sich nicht rÃ¼ckgÃ¤ngig machen.
        </div>
      </div>
    </ConfirmDialog>

    <!-- SKILLTREE LÃ–SCHEN / ZURÃœCKSETZEN -->
    <ConfirmDialog
      :visible="showDeleteTreeConfirm"
      :ok-label="treeToDelete?.isCustom ? t('global.label.delete') : t('global.label.reset')"
      @update:visible="showDeleteTreeConfirm = false"
      @onCloseEvent="showDeleteTreeConfirm = false"
      @onOkEvent="confirmDeleteSkillTree"
    >
      <div class="q-pa-md">
        <div class="text-subtitle1 text-weight-bold q-mb-sm">
          {{ treeToDelete?.isCustom
            ? 'Skilltree lÃ¶schen?'
            : 'Skilltree zurÃ¼cksetzen?' }}
        </div>

        <div v-if="treeToDelete?.isCustom">
          â€ž{{ treeToDelete?.title }}â€œ wird mit allen Skills endgÃ¼ltig
          gelÃ¶scht. Das lÃ¤sst sich nicht rÃ¼ckgÃ¤ngig machen.
        </div>

        <div v-else>
          â€ž{{ treeToDelete?.title }}â€œ ist ein Standard-Skilltree und kann
          nicht dauerhaft entfernt werden. Der gespeicherte Stand wird auf
          den Seed zurÃ¼ckgesetzt und der Tree ausgeblendet. Ãœber das Auge
          im Skilltree-MenÃ¼ lÃ¤sst er sich wieder einblenden.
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
          verwendet. Die VerknÃ¼pfungen werden dabei entfernt; die
          Main-Trees bleiben erhalten.
        </div>

        <div
          v-if="treeToDelete?.subtreeCount > 0"
          class="q-mt-sm"
        >
          Die {{ treeToDelete.subtreeCount }} enthaltenen Sub-Trees bleiben
          eigenstÃ¤ndig erhalten.
        </div>

        <div
          v-if="treeToDelete?.sourcesToDelete > 0"
          class="q-mt-sm"
        >
          {{ treeToDelete.sourcesToDelete }}
          {{ treeToDelete.sourcesToDelete === 1 ? 'Quelle wird' : 'Quellen werden' }}
          mit entfernt (nur solche, die ausschlieÃŸlich aus diesen Skills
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
// ControlButton wird fÃ¼r die eigenen Â±-Buttons gebraucht: Sie Ã¼bernehmen
// Optik/Position des Pakets, zoomen aber in Ã—2-Schritten statt Ã—1,2.
import {ControlButton, Controls} from '@vue-flow/controls'
import dagre from '@dagrejs/dagre'

import SkillNode from '@/components/skilltree/SkillNode.vue'
import SkillList from '@/components/skilltree/SkillList.vue'
import SkillDetailText from '@/components/skilltree/SkillDetailText.vue'
import {useSkillTrackingFeedback} from '@/composables/useSkillTrackingFeedback'
import {trackSkillProgress} from '@/services/tracking/trackSkillProgress'
import SkillHeaderNode from '@/components/skilltree/SkillHeaderNode.vue'
import SkillExternalLinkNode from '@/components/skilltree/SkillExternalLinkNode.vue'
import SkillTextNode from '@/components/skilltree/SkillTextNode.vue'
import SkillContentNode from '@/components/skilltree/SkillContentNode.vue'
import ContentNodeDialog from '@/components/skilltree/ContentNodeDialog.vue'
import SkillSubtreeCard from '@/components/skilltree/SkillSubtreeCard.vue'
import SkillSubtreeFrame from '@/components/skilltree/SkillSubtreeFrame.vue'
import SkillEdge from '@/components/skilltree/SkillEdge.vue'
import SkillTreeManager from '@/components/skilltree/SkillTreeManager.vue'
import SkillContentSettings from '@/components/skilltree/SkillContentSettings.vue'
import SkillProgressDialog from '@/components/skilltree/SkillProgressDialog.vue'
import ConfirmDialog from '@/components/dialog/ConfirmDialog.vue'
import ShareDialog from '@/components/share/ShareDialog.vue'
import VideoPlayer from '@/components/VideoPlayer.vue'
import VideoThumbnail from '@/components/VideoThumbnail.vue'
import {VueDraggable} from 'vue-draggable-plus'

// Gemeinsame Styles fÃ¼r Haupt- und Fokus-Ansicht. Sie liegen auÃŸerhalb
// dieser Komponente, weil die Fokus-Ansicht sie ohne SkillTree-Instanz
// laden muss.
import '@/css/skilltree-flow.css'
import '@/css/skilltree-node-designs.css'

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

import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {useLayoutHeaderStore} from '@/stores/layoutHeaderStore'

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
import {extractYouTubeId} from '@/utils/youtube'
import {getVideoKey} from '@/utils/videoIdentity'
import {readImageFileAsDataUrl} from '@/utils/imageUtils'
import {getLocalDateKey} from '@/utils/dateUtils'
import {isRichTextEmpty} from '@/utils/richText'
import {
  createDefaultSkillProgress,
  getLevelLabels,
  MASTERY_MAX,
  masteryFromPercent,
  masteryLevelFromValue,
  masteryLevelMinValue,
  normalizeSkillProgressData,
  normalizeSkillProgressNodes,
  percentFromMastery,
  PROGRESS_MODES,
  resolveMasteryDisplayMode,
  XP_DISPLAY_MODES,
  XP_MAX,
  xpFromPercent,
  xpLevelFromValue,
  xpLevelMinValue,
  xpPercentFromValue
} from '@/utils/skilltree/skillProgress'
import {resolveSkillPointStat} from '@/utils/skilltree/skillPoints'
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
import EmojiPickerButton from '@/components/general/EmojiPickerButton.vue'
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
const videoLibraryStore = useStoreVideoLibrary()
const workoutBuilderStore = useStoreWorkoutBuilder()
const workoutStatisticsStore = useStoreWorkoutStatistics()
const sourcesStore = useStoreSources()
const musicLibraryStore = useStoreMusicLibrary()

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
// Auswahl-Optionen fÃ¼r das Design-Select in den Einstellungen.
const designOptions = computed(() =>
  Object.values(skillTreeDesigns).map(design => ({
    label: design.name,
    value: design.id
  }))
)

// Stil der kleinen Overlay-Buttons (Rand vs. randlos).
const buttonDesignOptions = OVERLAY_BUTTON_DESIGNS.map(design => ({
  label: design.label,
  value: design.value
}))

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
    label: 'Default',
    caption: 'Geschwungene BÃ©zier-Kurven wie bisher.'
  },
  {
    value: 'game',
    label: 'Game-Lookalike',
    caption: 'Rechtwinklig mit harten 90Â°-Ecken wie im Spiel.'
  },
  {
    value: 'futuristic',
    label: 'Futuristic',
    caption: '45Â°-SchrÃ¤gen â€“ jede Ecke besteht aus zwei Gelenken.'
  },
  {
    value: 'direct',
    label: 'Direct / Spiderweb',
    caption: 'Direkte Luftlinie ohne Kurven oder Winkel.'
  }
]

const connectionStyleHint = computed(
  () => connectionStyleOptions.find(
    option => option.value === skillTreeSettingsStore.connectionStyle
  )?.caption ?? ''
)

// Schnellwahl: setzt Verbindungsstil und Pfeile gemeinsam.
const connectionPresets = [
  {
    id: 'classic',
    label: 'Klassisch',
    caption: 'Weiche Kurven, ruhige Optik',
    icon: 'mdi-vector-curve',
    connectionStyle: 'default',
    connectionArrows: false
  },
  {
    id: 'game',
    label: 'Game-Look',
    caption: '90Â°-Ecken mit Pfeilspitzen',
    icon: 'mdi-vector-polyline',
    connectionStyle: 'game',
    connectionArrows: true
  },
  {
    id: 'futuristic',
    label: 'Futuristisch',
    caption: '45Â°-SchrÃ¤gen mit Pfeilspitzen',
    icon: 'mdi-vector-polyline-edit',
    connectionStyle: 'futuristic',
    connectionArrows: true
  },
  {
    id: 'spiderweb',
    label: 'Spiderweb',
    caption: 'Direkte Linien ohne Umwege',
    icon: 'mdi-vector-line',
    connectionStyle: 'direct',
    connectionArrows: false
  }
]

function applyConnectionPreset(preset) {
  skillTreeSettingsStore.connectionStyle = preset.connectionStyle
  skillTreeSettingsStore.connectionArrows = preset.connectionArrows
}

function isConnectionPresetActive(preset) {
  return (
    skillTreeSettingsStore.connectionStyle === preset.connectionStyle &&
    skillTreeSettingsStore.connectionArrows === preset.connectionArrows
  )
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
// (neue Seeds, frisch importierte Trees) hÃ¤ngen hinten an.
const allSkillTrees = computed(() => buildSkillTreeCatalog({
  customSkillTrees: customSkillTrees.value,
  skillTreeTitles: skillTreeSettingsStore.skillTreeTitles ?? {},
  skillTreeOrder: skillTreeSettingsStore.skillTreeOrder ?? []
}))

const visibleSkillTrees = computed(() =>
  Object.fromEntries(
    Object.entries(allSkillTrees.value).filter(
      ([id]) => !hiddenSkillTreeIds.value.includes(id)
    )
  )
)

// Optionen fÃ¼r das QSelect in der Toolbar (Wert = Tree-ID).
const skillTreeOptions = computed(() =>
  Object.entries(visibleSkillTrees.value).map(([id, tree]) => ({
    label: tree.title,
    value: id
  }))
)

const activeSkillTreeTitle = computed(
  () => allSkillTrees.value[activeSkillTreeId.value]?.title ?? 'Skilltree'
)

function isSkillTreeHidden(id) {
  return hiddenSkillTreeIds.value.includes(id)
}

function isCustomSkillTree(id) {
  return Boolean(customSkillTrees.value[id])
}

const showLayoutConfirm = ref(false)
const pendingLayoutStrategy = ref(skillTreeSettingsStore.skillLayoutPreset)

const hauptpfadLayoutOptions = [
  {
    value: 'center',
    label: 'Mitte',
    caption: 'Hauptpfad zentral, der Rest baut sich drumherum.'
  },
  {
    value: 'first',
    label: 'Zuerst',
    caption: 'Hauptpfad steht in der Reihe vorn (links).'
  },
  {
    value: 'off',
    label: 'Aus',
    caption: 'Kein Einfluss auf das Layout.'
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
const showDeleteSkillConfirm = ref(false)
const nodeToDelete = ref(null)

// SKILLTREE-VERWALTUNG
const showTreeMenu = ref(false)
// Breite des Bibliotheks-MenÃ¼s: halb (Standard) oder doppelt.
const isTreeMenuWide = ref(false)
// Toolbar links oben ein-/ausklappen; nur der dÃ¼nne Chevron bleibt stehen.
const isToolbarCollapsed = ref(false)

// Trainings-Playlist (Staging fÃ¼r den Workout Builder).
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

// DEMO: globale Skill-Liste im Bibliotheks-MenÃ¼.
const isGlobalSkillsOpen = ref(false)
const isSkillTreesOpen = ref(false)
const globalSkillQuery = ref('')
const globalSkillSelectedKey = ref('')

const normalizedGlobalSkillQuery = computed(
  () => String(globalSkillQuery.value ?? '').trim().toLowerCase()
)
const treeToDelete = ref(null)
const showDeleteTreeConfirm = ref(false)
const skillTreeFileInput = ref(null)

// MULTI-SKILLTREE (Schritt 2): Sub-Trees verwalten und einzeln Ã¶ffnen.
const showSubtreePicker = ref(false)
const subtreeToAdd = ref(null)
const subtreeInsertMode = ref('reference')
const subtreeReturnTreeId = ref(null)

// External-Link-Node: Anlegen/Bearbeiten Ã¼ber einen kleinen Dialog.
const showExternalLinkDialog = ref(false)
const externalLinkNodeId = ref(null)
const externalLinkForm = ref({title: '', url: ''})
const externalLinkError = ref('')
const draggingSubtreeCardId = ref(null)
const showAddMenu = ref(false)

// WÃ¤hrend des Auto-Layouts werden Karten/Subtree-Frames animiert. Die
// Ziel-Offsets liegen hier (treeId â†’ frameOrigin), bis sie am Ende in den
// Store geschrieben werden.
const layoutSubtreeOrigins = ref({})

// Zwischenablage fÃ¼r einzelne Skills. Bewusst NICHT in der Storage-Registry:
// flÃ¼chtiger UI-Zustand, kein Nutzerdokument (kein Backup, kein Sync).
const SKILL_CLIPBOARD_KEY = 'hgc-skilltree-clipboard'
const hasSkillClipboard = ref(false)
const skillClipboardLabel = ref('')

// Ansicht vs. Bearbeiten: In der Ansicht ist der Graph nur lesbar
// (kein Verschieben, Anlegen, Verbinden oder LÃ¶schen). Details, Mastery
// und Videos bleiben nutzbar.
const isEditMode = ref(false)

// â”€â”€ Multi-Skilltree (Schritt 2) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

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
      type: skill.type === 'header' ? 'header' : 'skill',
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
      title: meta?.title ?? ref.treeId,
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

const orderedSubtreeEntries = computed({
  get: () => activeSubtreeEntries.value,
  set: entries => {
    const currentIds = activeSubtreeEntries.value.map(entry => entry.id)
    const nextIds = entries.map(entry => entry.id)

    if (
      currentIds.length === nextIds.length &&
      currentIds.every((id, index) => id === nextIds[index])
    ) {
      return
    }

    skillTreeStore.reorderSubtrees(
      activeSkillTreeId.value,
      nextIds
    )
  }
})

const subtreeOptions = computed(() => {
  const activeId = activeSkillTreeId.value
  const existingIds = new Set(
    activeSubtreeEntries.value.map(entry => entry.id)
  )

  return Object.entries(allSkillTrees.value)
    .filter(([id]) => id !== activeId && !existingIds.has(id))
    .filter(([id]) => {
      const state = skillTreeStore.getSkillTree(id)

      return (state?.composition?.subtrees?.length ?? 0) === 0
    })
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
    .filter(entry => entry.mode === 'reference')
    .map(entry => {
      const origin = subtreeOrigin(entry)

      return {
        id: `subtree-card-${entry.id}`,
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
          editable: isEditMode.value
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
// Pannen lÃ¤uft dann Ã¼ber Leertaste + Ziehen. Ohne den Modus bleibt
// Links-Drag Pan; Strg+Drag zieht eine Auswahlbox (Shift nicht mehr).
const isSelectionMode = computed({
  get: () => skillTreeSettingsStore.skillSelectionMode === true,
  set: value => {
    skillTreeSettingsStore.skillSelectionMode = Boolean(value)
  }
})

// Subtree-Drag: beim Ziehen eines Skills wandern alle folgenden,
// stÃ¤rker verbundenen Skills mit (related nur, wenn es nichts StÃ¤rkeres gibt).
const isSubtreeDragMode = ref(false)
let subtreePointerRootId = null

// Strg+Drag = Auswahlbox, im aktiven Auswahlmodus immer.
const selectionKeyCode = computed(() => {
  if (!isEditMode.value) {
    return null
  }

  return isSelectionMode.value && !isSpacePanning.value
    ? true
    : 'Control'
})

// Vollbild im mobilen Toolbar-MenÃ¼ (gleiche Funktion wie im Header-MenÃ¼).
const isFullscreen = computed(() => AppFullscreen.isActive)

function toggleFullscreen() {
  AppFullscreen.toggle().catch(() => {
    // Browser hat die Anfrage abgelehnt (z. B. kein User-Gesture-Kontext).
  })
}

// Leertaste schaltet im Auswahlmodus temporÃ¤r auf Pannen um. NÃ¶tig, weil
// Vue Flow bei aktivierter Auswahl (`panOnDrag=false`) kein Links-Pan mehr
// erlaubt; wÃ¤hrend Space wird deshalb auf `panOnDrag=true` umgeschaltet.
const isSpacePanning = ref(false)

// Die Nodes lesen den Modus per inject, damit der Toolbar-Umschalter
// sofort alle Node-MenÃ¼s ein-/ausblendet.
provide('skillTreeEditMode', isEditMode)

// DETAIL PANEL
const selectedNode = ref(null)
const detailEditMode = ref(false)

// Node, dessen Bildhintergrund gerade verschoben/gezoomt wird (Edit-Modus).
const imageEditNodeId = ref(null)
const showContentSettings = ref(false)
const showContentNodeDialog = ref(false)
const contentNodeId = ref('')
const contentNodeData = ref(null)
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

// Profil-Schalter (Tracking-Punkte): Videos Ã¶ffnen das volle
// Fortschritts-MenÃ¼ mit vorbelegter Dauer. Aus = einfacher Video-Track.
const trackCharacterPoints = computed(
  () => skillTreeSettingsStore.trackCharacterPoints !== false
)

// BILD IM DETAIL-PANEL
const detailImageError = ref(false)
const skillImageInput = ref(null)
const isUploadingSkillImage = ref(false)

// SKILL TREE DATA
const nodes = ref([])
const edges = ref([])

// Kanten-Overrides (gelÃ¶scht / Typ geÃ¤ndert), damit Seed-Migrationen
// NutzerÃ¤nderungen nicht zurÃ¼cksetzen.
const edgeOverrides = ref({})

// Eingeklappte Nodes (nur UI-Zustand, pro Tree im Store gespeichert).
// Ein eingeklappter Node blendet seinen gesamten Zweig unter sich aus.
const collapsedNodeIds = ref([])

// Branch-Isolation: Alles auÃŸer diesem Node + Nachfahren wird ausgeblendet.
// Bewusst session-lokal; das Einklappen bleibt wie bisher pro Tree gespeichert.
const isolatedNodeId = ref(null)

// Tree, zu dem `nodes`/`edges` aktuell gehÃ¶ren. Speichern richtet sich
// bewusst nach DIESEM Wert, nicht nach der Auswahl im Dropdown â€“ so kann
// ein Wechsel niemals den einen Tree unter dem anderen Key ablegen.
const loadedTreeId = ref(null)

// Heutiger Statistik-Eintrag des ausgewÃ¤hlten Skills. Es gibt bewusst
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

const highlightModeOptions = [
  {label: 'Aus', value: 'off'},
  {label: 'Fokus-Stufen', value: 'focus'},
  {label: 'Fokus Ã— Nutzung', value: 'focusUsage'},
  {label: 'Nutzung (gewichtet)', value: 'usage'},
  {label: 'Zuletzt genutzt', value: 'recency'},
  {label: 'VernachlÃ¤ssigt', value: 'neglect'},
  {label: 'Meisterschaft', value: 'mastery'},
  {label: 'Status', value: 'state'}
]

// Filter-Button markieren, sobald ein Hervorhebungs-System lÃ¤uft.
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
// Gespeichert bleiben die Werte 1â€“3 (3 = stÃ¤rkster Fokus); die Anzeige
// lÃ¤uft absteigend Ã¼ber die gemeinsame Registry.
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
      return 'Fokus-Stufe setzt die Grundhelligkeit, die tatsÃ¤chliche Nutzung moduliert sie.'
    case 'usage':
      return 'Heller = hÃ¤ufiger genutzt. Ã„ltere Einheiten zÃ¤hlen weniger (Abklingen).'
    case 'recency':
      return 'Heller = zuletzt genutzt; Ã¤ltere Nutzung blendet Ã¼ber den Zeitraum ab.'
    case 'neglect':
      return 'Heller = lÃ¤nger nicht genutzt â€“ gut zum Auffinden von LÃ¼cken.'
    case 'mastery':
      return `Heller = hÃ¶here Meisterschaft (0â€“${MASTERY_MAX}).`
    case 'state':
      return 'IntensitÃ¤t nach Status: gemeistert > aktiv > verfÃ¼gbar > gesperrt.'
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
 * Nutzungs-Rohdaten fÃ¼r alle Trees (Key `treeId:nodeId`). Wird sowohl
 * fÃ¼r den aktiven Tree als auch fÃ¼r eingebettete Sub-Tree-Nodes genutzt.
 * Score = Reps mit exponentiellem Abklingen; Halbwertszeit â‰ˆ Zeitraum/4.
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

/** Heat 0..1 eines Nodes; `null` = keine Hervorhebung fÃ¼r diesen Node. */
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
    value = (Number(data?.mastery) || 0) / MASTERY_MAX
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
    if (node.type === 'header' || node.type === 'externalLink') {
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

// Strategien fÃ¼r den Layout-Dialog: eine gemeinsame Registry.
const layoutStrategyOptions = LAYOUT_STRATEGIES

const pendingLayoutNeedsFocus = computed(
  () => layoutStrategyNeedsFocus(pendingLayoutStrategy.value)
)

// Fokus-Strategie braucht einen ausgewÃ¤hlten Skill als Anker.
const layoutFocusTargetLabel = computed(() => {
  const node = selectedNode.value

  if (!node || node.type !== 'skill') {
    return ''
  }

  return node.data?.title || ''
})



// Wiederverwendbares Log-MenÃ¼ (Skill-Detail + Skill-Inhalte).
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
 * Ergebnis aus dem Log-MenÃ¼: lokale Node-Kopie + Belohnungs-Feedback.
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
// grÃ¶ÃŸer. Beide Grenzen hÃ¤ngen am Viewport â€“ die Buttons sind also immer
// ein bestimmter Anteil der Bildschirmbreite und verschwinden nie:
// - Untergrenze 1,15 % der Viewportbreite (1440 px â‰ˆ 16,6 px),
// - Obergrenze 5 % der Viewportbreite (1440 px â‰ˆ 72 px).
// Dazwischen gilt die node-relative GrÃ¶ÃŸe (20 px Ã— Zoom). Beim
// Rauszoomen hÃ¶rt der Button dadurch frÃ¼h auf zu schrumpfen und wÃ¤chst
// relativ zum Node wieder (1440 px: ab ~0,83Ã—).
// Die Skalierung passiert im Canvas â€“ dort multipliziert der Zoom den
// Faktor, deshalb rechnet der Faktor gegen (`size / (base * zoom)`).
const MENU_BUTTON_BASE_SIZE = 20
const MENU_BUTTON_ICON_SIZE = 12
const OVERLAY_MIN_VIEWPORT_PERCENT = 1.15
const OVERLAY_MAX_VIEWPORT_PERCENT = 5

const viewportZoom = ref(1)

// Viewportbreite fÃ¼r die relative GrÃ¶ÃŸe. Wird beim Resize aktualisiert.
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
 * ZielgrÃ¶ÃŸe in Bildschirm-Pixeln.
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
 * Gegenrechnung fÃ¼r Elemente, die im Canvas liegen und mitgezoomt werden.
 *
 * @param {number} zoom Canvas-Zoom
 * @returns {number} Faktor fÃ¼r `calc(20px * var(--skilltree-menu-scale))`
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
  // BildschirmgrÃ¶ÃŸe fÃ¼r Elemente auÃŸerhalb des Canvas (Kanten-Bubble).
  '--skilltree-overlay-size': `${overlaySizeForZoom(viewportZoom.value)}px`
}))

function handleViewportChange(viewport) {
  if (Number.isFinite(viewport?.zoom) && viewport.zoom > 0) {
    viewportZoom.value = viewport.zoom
  }
}

const isVueFlowPanning = ref(false)

// Zoom (Wheel/Trackpad-Pinch) lÃ¤uft nicht immer Ã¼ber zuverlÃ¤ssige
// move-start/move-end-Events. Deshalb ein kurzer Debounce: solange
// Wheel-Events eintreffen, gilt die Ansicht als "in Bewegung".
const isVueFlowZooming = ref(false)
let zoomInteractionTimer = null

// Ein wÃ¤hrend einer Drag-/Zoom-Geste eingetroffener Sync-Stand wird
// nach dem Loslassen Ã¼bernommen (siehe adoptExternalTreeState).
let pendingExternalTreeReload = false

const isVueFlowInteracting = computed(
  () => isVueFlowPanning.value || isVueFlowZooming.value
)

// VIRTUELLES SCROLLEN (Header-Auto-Hide)
//
// Die Skilltree-Seite ist nicht scrollbar, deshalb gibt es kein
// window-scroll. Stattdessen melden wir die Pan-Richtung der Canvas als
// "virtuelles Scrollen" an den Header-Store:
//   Inhalt wandert nach oben  â†’ wie "runter scrollen"  â†’ Header aus
//   Inhalt wandert nach unten â†’ wie "hoch scrollen"    â†’ Header ein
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
// Deshalb rechnen wir beim Rendern Mittelpunkt â†’ Ecke (flowNodes)
// und beim Draggen Ecke â†’ Mittelpunkt zurÃ¼ck (handleNodesChange).
//
// nodeDimensions hÃ¤lt die tatsÃ¤chlich von Vue Flow gemessenen
// Node-GrÃ¶ÃŸen. Vor der ersten Messung nutzen wir DEFAULT_NODE_SIZE.
const nodeDimensions = ref({})

// Einheitliche Node-GrÃ¶ÃŸe fÃ¼r ALLE Trees: Breite/HÃ¶he sind fest und
// unabhÃ¤ngig vom Titel. Lange Titel werden umgebrochen (max. 2 Zeilen),
// statt den Node zu verbreitern. Das gilt auch fÃ¼r eingebettete Sub-Trees.
const DEFAULT_NODE_SIZE = {
  width: 200,
  height: 150
}

// Maximale Mastery eines Skills (= 100 %). Ab hier wird ein aktiver Skill
// automatisch gemeistert. Wert kommt zentral aus `skillProgress`.

// Edit-Modus: Der Mastery-Slider rastet in 50er-Schritten ein (0,5 %), damit
// keine krummen Zwischenwerte entstehen. Die Â±1-Steuerung im View-Modus
// bleibt davon unberÃ¼hrt.
const MASTERY_SLIDER_STEP = 50

// Anzeige-Modus der Mastery: klassischer 0-10000-Balken oder XP-Stufen.
const masteryModeOptions = computed(() => [
  {label: t('SkillTree.mastery.styleBinary'), value: 'binary'},
  {label: t('SkillTree.mastery.stylePercent'), value: 'percent'},
  {label: t('SkillTree.mastery.styleBar'), value: 'bar'},
  {label: t('SkillTree.mastery.styleLevels'), value: 'levels'}
])

const masteryDisplayOptions = computed(() => [
  {label: t('SkillTree.mastery.styleDefault'), value: 'default'},
  ...masteryModeOptions.value
])

const levelNamingOptions = computed(() => [
  {label: t('SkillTree.mastery.namingDreyfus'), value: 'dreyfus'},
  {label: t('SkillTree.mastery.namingGaming'), value: 'gaming'}
])

const levelNamingPreview = computed(() =>
  getLevelLabels(skillTreeSettingsStore.levelNamingStyle).join(' â†’ ')
)

function resolveMasteryDisplay(data) {
  return resolveMasteryDisplayMode(
    data,
    skillTreeSettingsStore.skillProgressDefaultDisplay
  )
}

const selectedMasteryDisplay = computed(
  () => resolveMasteryDisplay(selectedNode.value?.data)
)

const selectedMasteryDisplayOption = computed(() => {
  const override = selectedNode.value?.data?.progressDisplay?.mastery

  return PROGRESS_MODES.includes(override)
    ? override
    : 'default'
})

const selectedMasteryPercent = computed(
  () => percentFromMastery(selectedNode.value?.data?.mastery ?? 0)
)

const selectedMasteryLevel = computed(
  () => masteryLevelFromValue(selectedNode.value?.data?.mastery ?? 0)
)

const selectedMasteryLevelLabel = computed(() =>
  getLevelLabels(skillTreeSettingsStore.levelNamingStyle)[
    selectedMasteryLevel.value - 1
  ] ?? ''
)

const nextMasteryLevel = computed(
  () => (selectedMasteryLevel.value < 5 ? selectedMasteryLevel.value + 1 : null)
)

const nextMasteryLevelThreshold = computed(() =>
  nextMasteryLevel.value === null
    ? null
    : masteryLevelMinValue(nextMasteryLevel.value)
)

const previousMasteryLevelThreshold = computed(() =>
  masteryLevelMinValue(Math.max(0, selectedMasteryLevel.value - 1))
)

const selectedMasteryLevelCaption = computed(() => {
  if (selectedMasteryLevel.value >= 5) {
    return 'Maximalstufe erreicht'
  }

  const mastery = Number(selectedNode.value?.data?.mastery) || 0
  const nextLevel = nextMasteryLevel.value

  return `${mastery} / ${masteryLevelMinValue(nextLevel)} bis ${
    getLevelLabels(skillTreeSettingsStore.levelNamingStyle)[nextLevel - 1]
  }`
})

const selectedMasteryLevelProgress = computed(() =>
  levelProgressPercent(
    selectedNode.value?.data?.mastery,
    selectedMasteryLevel.value,
    masteryLevelMinValue,
    MASTERY_MAX
  )
)

const isPercentMastery = computed(
  () => selectedMasteryDisplay.value === 'percent'
)

const masteryDecreaseSteps = computed(
  () => (isPercentMastery.value ? [10, 5] : [500, 100, 50])
)

const masteryIncreaseSteps = computed(
  () => (isPercentMastery.value ? [5, 10] : [50, 100, 500])
)

function masteryStepLabel(step, sign) {
  return isPercentMastery.value
    ? `${sign}${step} %`
    : `${sign}${step}`
}

function changeMasteryDisplay(step) {
  changeMastery(isPercentMastery.value ? masteryFromPercent(step) : step)
}

function setMasteryDisplay(value) {
  if (!selectedNode.value || selectedNodeIsEmbedded.value) {
    return
  }

  if (value !== 'default' && !PROGRESS_MODES.includes(value)) {
    return
  }

  updateSkill('progressDisplay', {
    ...(selectedNode.value.data.progressDisplay ?? {}),
    mastery: value === 'default' ? null : value
  })
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// XP-ACHSE (Wissen)
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const XP_SLIDER_STEP = 5

const xpModeOptions = computed(() => [
  {label: t('SkillTree.xp.styleOff'), value: 'off'},
  {label: t('SkillTree.xp.styleBinary'), value: 'binary'},
  {label: t('SkillTree.xp.stylePercent'), value: 'percent'},
  {label: t('SkillTree.xp.styleBar'), value: 'bar'},
  {label: t('SkillTree.xp.styleLevels'), value: 'levels'}
])

const xpOverrideOptions = computed(() => [
  {label: t('SkillTree.mastery.styleDefault'), value: 'default'},
  {label: t('SkillTree.xp.styleHidden'), value: 'hidden'},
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

const selectedXpDisplayOption = computed(() => {
  const override = selectedNode.value?.data?.progressDisplay?.xp

  if (override === 'hidden' || PROGRESS_MODES.includes(override)) {
    return override
  }

  return 'default'
})

const selectedXpValue = computed(
  () => Number(selectedNode.value?.data?.xp) || 0
)

const selectedXpPercent = computed(
  () => xpPercentFromValue(selectedXpValue.value)
)

const selectedXpLevel = computed(
  () => xpLevelFromValue(selectedXpValue.value)
)

const selectedXpLevelLabel = computed(() =>
  getLevelLabels(skillTreeSettingsStore.levelNamingStyle)[
    selectedXpLevel.value - 1
  ] ?? ''
)

const nextXpLevel = computed(
  () => (selectedXpLevel.value < 5 ? selectedXpLevel.value + 1 : null)
)

const nextXpLevelThreshold = computed(() =>
  nextXpLevel.value === null
    ? null
    : xpLevelMinValue(nextXpLevel.value)
)

const previousXpLevelThreshold = computed(() =>
  xpLevelMinValue(Math.max(0, selectedXpLevel.value - 1))
)

const selectedXpLevelCaption = computed(() => {
  if (selectedXpLevel.value >= 5) {
    return 'Maximalstufe erreicht'
  }

  const nextLevel = nextXpLevel.value

  return `${selectedXpValue.value} / ${
    xpLevelMinValue(nextLevel)
  } XP bis ${getLevelLabels(skillTreeSettingsStore.levelNamingStyle)[nextLevel - 1]}`
})

const selectedXpLevelProgress = computed(() =>
  levelProgressPercent(
    selectedXpValue.value,
    selectedXpLevel.value,
    xpLevelMinValue,
    XP_MAX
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

function xpStepLabel(step, sign) {
  return isPercentXp.value
    ? `${sign}${step} %`
    : `${sign}${step}`
}

function changeXpDisplay(step) {
  changeXp(
    isPercentXp.value
      ? Math.round((step / 100) * XP_MAX)
      : step
  )
}

function setXpDisplay(value) {
  if (!selectedNode.value || selectedNodeIsEmbedded.value) {
    return
  }

  if (value !== 'default' && value !== 'hidden' && !PROGRESS_MODES.includes(value)) {
    return
  }

  updateSkill('progressDisplay', {
    ...(selectedNode.value.data.progressDisplay ?? {}),
    xp: value === 'default' ? null : value
  })
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// CHARAKTERPUNKTE (Zuordnung)
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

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
    return 'Kein Charakterwert gesetzt â€“ dieser Skill zÃ¤hlt nicht zu den Charakterpunkten.'
  }

  const label = resolveCharacterPointStat(statId)?.label ?? statId

  if (selectedMasteryDisplay.value !== 'levels') {
    return `${label}: zÃ¤hlt nur im Stufen-Modus.`
  }

  if (!['active', 'mastered'].includes(selectedNode.value?.data?.state)) {
    return `${label}: zÃ¤hlt ab Aktivierung.`
  }

  const level = masteryLevelFromValue(
    selectedNode.value?.data?.mastery ?? 0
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
// Node-Rendering nicht crashen (design.orbStyle â†’ undefined).
function resolveDesign() {
  return (
    skillTreeDesigns[skillTreeSettingsStore.design] ||
    skillTreeDesigns.arcane
  )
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
    isolated: isolatedNodeId.value === props.data.id,
    imageEditing: imageEditNodeId.value === props.data.id,
    masteryShine: skillTreeSettingsStore.masteryShine,
    masteryDisplayMode: resolveMasteryDisplay(props.data),
    xpDisplayMode: resolveXpDisplay(props.data),
    progressModes: skillTreeSettingsStore.nodeProgressModes,
    badgePlacement: skillTreeSettingsStore.nodeBadgePlacement,
    levelNamingStyle: skillTreeSettingsStore.levelNamingStyle,
    coverLayout: skillTreeSettingsStore.coverLayout,
    transparentMode: skillTreeSettingsStore.transparentMode,
    hoverHighlight: skillTreeSettingsStore.hoverHighlight,
    detailSelected: Boolean(props.data?.detailSelected),
    onSkillOrbClick: () => {
      if (!embedded) {
        toggleSkill(props.data.id)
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
    onEditImage: nodeId => {
      if (!embedded) {
        imageEditNodeId.value = nodeId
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

function SkillHeaderNodeWithActions(props) {
  const embedded = Boolean(props.data?.embeddedTreeId)

  return h(SkillHeaderNode, {
    ...props,
    collapsed: Boolean(props.data?.collapsed),
    descendantCount: props.data?.descendantCount ?? 0,
    detailSelected: Boolean(props.data?.detailSelected),
    onToggleCollapse: nodeId => {
      if (!embedded) {
        toggleNodeCollapse(nodeId)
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
    onOpenLink: url => {
      const safeUrl = normalizeExternalUrl(url)

      if (safeUrl) {
        window.open(safeUrl, '_blank', 'noopener,noreferrer')
      }
    },
    onEditNode: nodeId => {
      if (!embedded) {
        openExternalLinkDialog(nodeId)
      }
    },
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
    onResize: size => {
      if (!embedded) {
        updateNodeSize(props.data.id, size)
      }
    },
    onDuplicateNode: nodeId => {
      if (!embedded) {
        duplicateSkill(nodeId)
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
    editMode: isEditMode.value,
    zoom: viewportZoom.value,
    video: videoKey ? resolveSkillVideo(videoKey) : null,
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
    onOpenVideo: video => {
      if (!embedded) {
        openContentVideo(video)
      }
    },
    onResize: size => {
      if (!embedded) {
        updateNodeSize(props.data.id, size)
      }
    },
    onDuplicateNode: nodeId => {
      if (!embedded) {
        duplicateSkill(nodeId)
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
    onOpen: treeId => {
      // Nach einem Drag darf der abschlieÃŸende Klick die Karte nicht Ã¶ffnen.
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
    onToggle: treeId => toggleSubtreeExpanded(treeId),
    onOpen: treeId => openSubtreeStandalone(treeId),
    onRemove: treeId => removeSubtreeFromActive(treeId),
    onReference: treeId => setSubtreeModeForActive(treeId, 'reference')
  })
}

const nodeTypes = {
  skill: SkillNodeWithDesign,
  header: markRaw(SkillHeaderNodeWithActions),
  externalLink: markRaw(SkillExternalLinkNodeWithActions),
  text: markRaw(SkillTextNodeWithActions),
  content: markRaw(SkillContentNodeWithActions),
  subtreeCard: markRaw(SkillSubtreeCardWithActions),
  subtreeFrame: markRaw(SkillSubtreeFrameWithActions)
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

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// GLOBALE SKILL-LISTE (DEMO)
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

/**
 * Skill-Daten eines Trees:
 * - aktiver Tree: In-Memory-Nodes (auch ungespeicherte Ã„nderungen)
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
    skill => skill.type !== 'header' && skill.type !== 'externalLink'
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
          icon: skill.icon || 'â€¢',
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

function applyGlobalSkillSuggestion(skill) {
  globalSkillQuery.value = skill.title
  globalSkillSelectedKey.value = skill.key
}

/**
 * Springt zum ersten Vorkommen eines globalen Skills:
 * Tree laden (falls nÃ¶tig), Node auswÃ¤hlen und zentrieren.
 * Desktop: Bibliotheks-MenÃ¼ bleibt offen. Mobil: schlieÃŸen,
 * weil MenÃ¼ + Detail-Sheet sonst zu viel FlÃ¤che belegen.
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

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// TRAININGS-PLAYLIST (STAGING FÃœR WORKOUT BUILDER)
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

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
 * IdentitÃ¤t = videoKey (YouTube-ID bzw. lokale UUID), damit dasselbe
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

  return parts.join(' Â· ')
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
    // Marker fÃ¼r die Builder-Playlist (Badge). Kein Schema-Bruch.
    source: 'skill',
    skillTitle: item.name || '',
    skillVideoKey: item.key || '',
    // Echte Referenz auf den Skill-Node (fÃ¼r Mastery + Backlink).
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
    // Staging nach erfolgreichem EinfÃ¼gen leeren â€“ die Videos liegen jetzt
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

// Eingebettete Sub-Tree-Nodes sind in Step 3 read-only. Ã„nderungen bleiben
// dem eigenstÃ¤ndig geÃ¶ffneten Sub-Tree vorbehalten.
const selectedNodeIsEmbedded = computed(
  () => Boolean(selectedNode.value?.data?.embeddedTreeId)
)

// Detail-Panel kann nur echte Skill-/Header-Nodes bearbeiten. Frames und
// Karten sind reine VerknÃ¼pfungen (Titel gehÃ¶ren dem verlinkten Tree).
const detailPanelEditable = computed(
  () => Boolean(selectedNode.value) &&
    !selectedNodeIsEmbedded.value &&
    !['subtreeFrame', 'subtreeCard', 'externalLink'].includes(
      selectedNode.value.type
    )
)

// Bild hat Vorrang vor dem Icon. SchlÃ¤gt das Laden fehl, greift wieder
// das Icon (z. B. bei einer ungÃ¼ltigen Bild-URL).
const selectedNodeImage = computed(() => {
  if (detailImageError.value) {
    return ''
  }

  return selectedNode.value?.data.image || ''
})

// Beschreibung/Notiz nur rendern, wenn sichtbarer Rich-Text Ã¼brig bleibt.
const selectedSkillHasText = computed(() => {
  const data = selectedNode.value?.data

  return !isRichTextEmpty(data?.description) ||
    !isRichTextEmpty(data?.personalNote)
})

const isUploadedSkillImage = computed(() => {
  const image = selectedNode.value?.data.image

  return typeof image === 'string' && image.startsWith('data:')
})

// Fehlerzustand zurÃ¼cksetzen, sobald ein anderer Node oder ein neues Bild
// angezeigt wird.
watch(
  () => `${selectedNode.value?.id ?? ''}|${selectedNode.value?.data.image ?? ''}`,
  () => {
    detailImageError.value = false
  }
)

// Sprung-Marker zurÃ¼cksetzen, sobald ein anderer Node gewÃ¤hlt wird.
watch(
  () => selectedNode.value?.id,
  () => {
    masteryLevelJumpUntil = 0
    xpLevelJumpUntil = 0
  }
)

// Mastery darf nur bei aktiven oder gemeisterten Skills geÃ¤ndert werden.
// Einmal gesetzte Werte bleiben erhalten, auch wenn ein Skill nicht aktiv ist.
const canEditMastery = computed(() => {
  return !selectedNodeIsEmbedded.value &&
    ['active', 'mastered'].includes(
      selectedNode.value?.data.state
    )
})

// XP ist Wissen und darf frÃ¼her erfasst werden als die Umsetzung:
// auch bei `available`. `locked` bleibt gesperrt.
const canEditXp = computed(() => {
  return !selectedNodeIsEmbedded.value &&
    ['available', 'active', 'mastered'].includes(
      selectedNode.value?.data.state
    )
})

// â€žGemeistertâ€œ hÃ¤ngt nur an der Mastery, nicht am An/Aus-Zustand: Ein
// ausgeschalteter Skill behÃ¤lt den Gold-Look (Node und Chip).
const stateChipMastered = computed(
  () => (Number(selectedNode.value?.data?.mastery) || 0) >= MASTERY_MAX
)

// Der Chip ist der einzige Status-Schalter: â€žgesperrtâ€œ bleibt gesperrt,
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

  return stateChipActive.value ? 'Aktiv (AN)' : 'VerfÃ¼gbar (AUS)'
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
    return 'Gesperrt â€“ Voraussetzungen fehlen'
  }

  if (!stateChipClickable.value) {
    return stateLabel.value
  }

  if (!stateChipActive.value) {
    return `${stateLabel.value} â€“ einschalten`
  }

  return canDeactivateSkill(node.id)
    ? `${stateLabel.value} â€“ ausschalten`
    : 'Kann nicht ausgeschaltet werden, solange andere Skills davon abhÃ¤ngen.'
})

// Bei einem Design-Wechsel kurzzeitig ALLE Nodes rendern, damit auch die
// auÃŸerhalb des Viewports neu vermessen werden (nodeDimensions) und danach
// korrekt positioniert sind. Danach wieder Viewport-Culling aktivieren.
const renderAllNodes = ref(false)

// â”€â”€ Eingebettete Sub-Trees (Step 3, read-only) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const embeddedSubtreeEntries = computed(() =>
  activeSubtreeEntries.value.filter(
    entry => entry.mode === 'embedded' && entry.exists
  )
)

const subtreeFrameNodes = computed(() =>
  embeddedSubtreeEntries.value.map(entry => {
    const origin = subtreeOrigin(entry)

    return {
      id: `subtree-frame-${entry.id}`,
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
        editable: isEditMode.value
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

      const heat = node.type === 'header' || node.type === 'externalLink'
        ? null
        : highlightValueFor(entry.id, node.id, node.data)
      const heatStyle = skillTreeSettingsStore.skillHighlightStyle

      result.push({
        ...node,
        id: viewId,
        type: node.type === 'header' ? 'header' : 'skill',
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

// Vue-Flow-Nodes: Mittelpunkt (unsere Position) â†’ obere linke Ecke.
// Sub-Tree-Karten liegen bereits in Weltkoordinaten (frameOrigin) und
// werden nur angehÃ¤ngt â€“ ihre Nodes werden in Schritt 3 folgen.
/*
 * EINKLAPPEN VON ZWEIGEN
 *
 * "Unter" einem Node hÃ¤ngt alles, was Ã¼ber gerichtete Kanten (source â†’
 * target) erreichbar ist â€“ unabhÃ¤ngig vom Kantentyp. Gerade selbst
 * angelegte Trees nutzen oft "Verwandt" als Verbindung; wÃ¼rde man das
 * ignorieren, gÃ¤be es dort gar keinen Einklapp-Button. Karten/Frames
 * gehÃ¶ren zur Composition und zÃ¤hlen nicht mit.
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
// Altdaten theoretisch Zyklen enthalten kÃ¶nnen.
// Bewusst nur Ã¼ber die Kind-Map (also Ã¼ber die Kanten): Beim Node-Drag
// Ã¤ndern sich die Positionen, nicht die Hierarchie â€“ so bleibt das
// Ergebnis zwischen zwei Drag-Frames unverÃ¤ndert.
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

const collapsedNodeIdSet = computed(
  () => new Set(collapsedNodeIds.value)
)

// Branch-Isolation: sichtbar bleiben der gewÃ¤hlte Node und alle Nachfahren.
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
    const descendants = collapseDescendantsByNode.value.get(id)

    if (!descendants) {
      continue
    }

    for (const childId of descendants) {
      hidden.add(childId)
    }
  }

  const isolated = isolatedNodeIdSet.value

  if (isolated) {
    for (const node of nodes.value) {
      if (!isolated.has(node.id)) {
        hidden.add(node.id)
      }
    }
  }

  return hidden
})

function toggleNodeCollapse(nodeId) {
  const next = new Set(collapsedNodeIds.value)

  if (next.has(nodeId)) {
    next.delete(nodeId)
  } else {
    next.add(nodeId)
  }

  collapsedNodeIds.value = [...next]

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
 * Alles auÃŸer dem Branch unter `nodeId` ausblenden. Erneutes AuslÃ¶sen
 * auf demselben Node hebt die Isolation wieder auf.
 */
function toggleNodeIsolation(nodeId) {
  isolatedNodeId.value = isolatedNodeId.value === nodeId ? null : nodeId

  if (
    selectedNode.value &&
    hiddenNodeIds.value.has(selectedNode.value.id)
  ) {
    selectedNode.value = null
    detailEditMode.value = false
  }

  hoveredEdge.value = null
}

const flowNodes = computed(() => {
  const heatMap = skillHighlightHeat.value
  const heatStyle = skillTreeSettingsStore.skillHighlightStyle

  const skillNodes = nodes.value.map(node => {
    const size = nodeDimensions.value[node.id] || DEFAULT_NODE_SIZE
    const collapsed = collapsedNodeIdSet.value.has(node.id)
    const heat = heatMap.get(node.id)
    const hasHeat = heat != null &&
      node.type !== 'header' &&
      node.type !== 'externalLink'

    return {
      ...node,
      // Ansichtsmodus: Der geÃ¶ffnete Skill bekommt denselben Auswahl-Ring
      // wie im Edit-Modus â€“ rein visuell, ohne Vue-Flow-Selektion.
      class: [
        node.class,
        selectedNode.value?.id === node.id ? 'detail-selected' : '',
        hasHeat ? `skill-heat skill-heat--${heatStyle}` : ''
      ].filter(Boolean).join(' ') || undefined,
      style: hasHeat
        ? {...(node.style && typeof node.style === 'object' ? node.style : {}), ...heatStyleVars(heat)}
        : node.style,
      // Eingeklappte Zweige bleiben im Store/State, werden aber nicht
      // gerendert. `hidden` statt Entfernen aus dem Array: Positionen und
      // Messungen bleiben erhalten, und Vue Flow meldet keine LÃ¶schung.
      hidden: hiddenNodeIds.value.has(node.id),
      position: {
        x: node.position.x - size.width / 2,
        y: node.position.y - size.height / 2
      },
      data: {
        ...node.data,
        collapsed,
        // Anzahl aller Nodes unterhalb (nur fÃ¼r den Badge relevant).
        descendantCount: collapseDescendantsByNode.value.get(node.id)?.size ?? 0,
        // FÃ¼r die Hover-Hervorhebung im Node selbst.
        detailSelected: selectedNode.value?.id === node.id
      }
    }
  })

  return [
    ...subtreeFrameNodes.value,
    ...skillNodes,
    ...embeddedSubtreeNodes.value,
    ...subtreeCardNodes.value
  ]
})


/*
 * Kanten-Design nach Ziel-Node
 *
 * Die Linie richtet sich immer nach dem "nÃ¤chsten" Node, also dem
 * abhÃ¤ngigen Ziel-Skill â€“ nicht nach dem Ausgangs-Node:
 *
 *   Ziel mastered   â†’ Gold, wie der Mastered-Rahmen des Nodes
 *   Ziel active     â†’ Rarity-Farbe des Ziel-Nodes
 *   Ziel available  â†’ neutrales Grau, leicht transparent (wie der
 *                     VerfÃ¼gbar-Filter der Nodes)
 *   Ziel locked     â†’ neutrales Grau, stÃ¤rker transparent
 *
 * Der Linientyp bestimmt nur noch die Strichart (durchgezogen,
 * gestrichelt, gepunktet) â€“ nicht mehr die Farbe.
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
// Im Light Mode ist #d1d5db auf weiÃŸem Canvas kaum sichtbar.
const EDGE_INACTIVE_COLOR_LIGHT = '#94a3b8'
const EDGE_AVAILABLE_OPACITY = 0.5
const EDGE_LOCKED_OPACITY = 0.2
const EDGE_LOCKED_OPACITY_SOLID = 0.45
// "Verwandt" ist ohne Fokus kaum sichtbar (aber nicht entfernt) und
// leuchtet erst auf, wenn einer der Endpunkte anvisiert ist.
const EDGE_RELATED_OPACITY = 0.06

const edgeInactiveColor = computed(() =>
  $q.dark.isActive ? EDGE_INACTIVE_COLOR : EDGE_INACTIVE_COLOR_LIGHT
)

// Rarity "common" nutzt denselben neutralen Grauton.
const edgeCommonColor = computed(() =>
  $q.dark.isActive ? EDGE_RARITY_COLORS.common : EDGE_INACTIVE_COLOR_LIGHT
)

// Fokus fÃ¼r "Verwandt": Hover Ã¼ber einem Node oder der im Detail-Panel
// geÃ¶ffnete Node.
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
// Querverbindung und zÃ¤hlt weder fÃ¼r die Farb-Durchreichung noch fÃ¼r
// den Mastered-Status eines Headers. "MÃ¶glichkeit" ist dagegen ein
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

  // Karten/Frames kÃ¶nnen gelÃ¶scht/umgeschaltet werden; Kanten zu nicht
  // (mehr) existierenden Nodes wÃ¼rden sonst als Geisterkanten hÃ¤ngen.
  const validNodeIds = new Set(flowNodes.value.map(node => node.id))

  const allEdges = [...edges.value, ...embeddedSubtreeEdges.value].filter(
    edge => validNodeIds.has(edge.source) && validNodeIds.has(edge.target)
  )

  /*
   * Header sind nur strukturell. FÃ¼r die Linienfarbe zÃ¤hlt der nÃ¤chste
   * echte Skill hinter dem Header â€“ die Farbe wird also durch einen
   * oder mehrere Header hindurch "durchgereicht".
   *
   * Bei mehreren Zweigen wird der erste Branch-Zweig verwendet
   * (prerequisite vor recommended, "verwandt" zÃ¤hlt nicht).
   */
  const resolvedHeaderTargets = new Map()

  const resolveColorTarget = (nodeId, visited = new Set()) => {
    const node = targetNodes[nodeId]

    if (!node) {
      return null
    }

    if (node.type !== 'header' && node.type !== 'externalLink') {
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
  // Edit: Kanten laufen von Greifpunkt zu Greifpunkt, weil diese auÃŸerhalb
  // des Nodes sitzen und sonst neben der Linie stÃ¼nden.
  const editing = isEditMode.value

  return allEdges.map(edge => {
    const isEmbeddedEdge = edge.id.startsWith('subtree-edge:')
    const sourceHandle =
      editing && !isEmbeddedEdge ? 'grab-bottom' : 'anchor-bottom'
    const targetHandle =
      editing && !isEmbeddedEdge ? 'grab-top' : 'anchor-top'

    // Header-Ziele liefern den nÃ¤chsten echten Skill (rekursiv).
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
      // Reine VerknÃ¼pfung: neutral, voll sichtbar â€“ kein State-Fluss.
      edgeColor = edgeInactiveColor.value
      edgeOpacity = 1
    } else if (isSkillMastered(targetNode)) {
      // Gemeistert bleibt golden, auch wenn der Skill ausgeschaltet ist â€“
      // dann wie â€žverfÃ¼gbarâ€œ gedÃ¤mpft.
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
      targetNode?.type === 'content'
    ) {
      // Info-Nodes ohne eigenen Status: neutrale Linie, voll sichtbar.
      edgeColor = edgeInactiveColor.value
      edgeOpacity = 1
    } else {
      edgeOpacity = transparent ? EDGE_LOCKED_OPACITY : EDGE_LOCKED_OPACITY_SOLID
    }

    // "Verwandt" ist dauerhaft dezent und leuchtet nur beim Fokus auf.
    const isRelatedEdge = edge.data?.type === 'related'
    const relatedFocused = isRelatedEdge && (
      focusedNodeIds.value.has(edge.source) ||
      focusedNodeIds.value.has(edge.target)
    )

    if (isRelatedEdge) {
      edgeOpacity = relatedFocused ? 1 : EDGE_RELATED_OPACITY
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
        targetState,
        targetRarity,
        edgeColor,
        edgeOpacity,
        relatedFocused,
        hauptpfad: isHauptpfadEdge,
        // Path-Stil: SkillEdge wÃ¤hlt danach BÃ©zier, 90Â°-, 45Â°- oder
        // direkte LinienfÃ¼hrung.
        connectionStyle: skillTreeSettingsStore.connectionStyle
      }
    }

    // Pfeilspitzen an sehr dezenten Verwandtschaften wÃ¼rden nur stÃ¶ren;
    // sie erscheinen erst mit dem Fokus.
    if (
      skillTreeSettingsStore.connectionArrows &&
      (!isRelatedEdge || relatedFocused)
    ) {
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

  // Nach dem Loslassen die Orb-Animationen von vorne starten. Sonst wÃ¼rden
  // sie an der pausierten Stelle weiterlaufen und der wieder eingeblendete
  // Glow wÃ¼rde "groÃŸ" einsetzen (Pop-Effekt).
  await nextTick()
  restartOrbAnimations()

  // Ein wÃ¤hrend der Geste eingetroffener Sync-Stand wird jetzt Ã¼bernommen.
  if (pendingExternalTreeReload) {
    await adoptExternalTreeState()
  }
}, { immediate: true })

// Ansicht â†” Edit: Die Greifpunkte sitzen im Edit-Modus auÃŸerhalb des Nodes.
// Vue Flow muss die Handle-Bounds danach neu messen, sonst hÃ¤ngen die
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
  masteryLevelJumpUntil = 0
  xpLevelJumpUntil = 0

  // AuÃŸerhalb des Edit-Modus macht eine Mehrfachauswahl keinen Sinn
  // (Nodes sind nicht draggable) â€“ Markierungen deshalb aufheben.
  // Der persistierte Auswahlmodus bleibt beim Wechsel in den Edit-Modus
  // erhalten und wird nur beim Verlassen zurÃ¼ckgesetzt.
  if (!isEditMode.value) {
    isSelectionMode.value = false
    isSubtreeDragMode.value = false
    subtreePointerRootId = null
    clearNodeSelection()
  }

  // Bild-Verschieben gehÃ¶rt zum Edit-Modus.
  imageEditNodeId.value = null

  await nextTick()
  updateNodeInternals()
})

/**
 * IDs aller Nodes, die beim Subtree-Drag mitwandern.
 * Folgekanten: prerequisite/recommended/possibility; `related` nur dann,
 * wenn ein Node ausschlieÃŸlich related-AusgÃ¤nge hat. External Links und
 * Subtree-Karten bleiben auÃŸen vor.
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
// alte Gruppe wieder ergÃ¤nzt (Datei-Manager-Verhalten).
let selectionPointerSnapshot = null

function handleSelectionPointerDown(event) {
  if (event?.button !== 0) {
    return
  }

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

  // Reiner Strg+Klick auf die FlÃ¤che (ohne Ziehen) soll wie ein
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
 * bereits per Strg+Klick gewÃ¤hlte Nodes kurzzeitig (und sind beim
 * Loslassen nur Ã¼ber den Snapshot wieder da).
 *
 * Solange die Box aktiv ist, die gesicherte Auswahl nach jedem
 * Auswahl-Update wieder ergÃ¤nzen. `flush: 'post'` sorgt dafÃ¼r, dass die
 * Node-Flags von Vue Flow bereits aktualisiert sind; der zusÃ¤tzliche
 * Paint-Schritt dazwischen entfÃ¤llt.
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

// Toolbar-Auswahlmodus ist einmalig: Sobald die ausgewÃ¤hlten Skills
// tatsÃ¤chlich verschoben werden, fÃ¤llt der Modus automatisch aus.
// Bis dahin dÃ¼rfen beliebig viele Auswahlversuche stattfinden.
function handleNodeDragStart() {
  if (!isSelectionMode.value) {
    return
  }

  isSelectionMode.value = false
}

// Auswahlmodus aus â†’ Space-Pan zurÃ¼cksetzen (sonst bliebe der Zustand
// hÃ¤ngen, wenn man Space beim Umschalten noch hÃ¤lt).
watch(isSelectionMode, enabled => {
  if (!enabled) {
    isSpacePanning.value = false
  }
})

// Library-MenÃ¼: Skilltree-Verwaltung direkt offen, globale Skill-Liste zu.
watch(showTreeMenu, open => {
  if (!open) {
    return
  }

  isSkillTreesOpen.value = true
  isGlobalSkillsOpen.value = false
  isTreeMenuWide.value = false
})

onUnmounted(() => {
  document.documentElement.classList.remove('is-vueflow-interacting')
  clearTimeout(zoomInteractionTimer)
  setNodeAnimationsPaused(false)

  virtualScrollTracking = false
  resetVirtualScroll()

  cancelAnimationFrame(edgeHoverFrame)

  window.removeEventListener('wheel', preventBrowserZoom, {capture: true})
  window.removeEventListener('keydown', preventBrowserZoomKeys, {capture: true})
  window.removeEventListener('keydown', handleSelectionPanKeyDown)
  window.removeEventListener('keyup', handleSelectionPanKeyUp)
  window.removeEventListener('blur', resetSelectionPanning)
  window.removeEventListener('resize', updateViewportWidth)
})

/*
 * Browser-Zoom auf der Skilltree-Seite unterbinden.
 *
 * Vue Flow zoomt selbst; wenn der Browser ein Ctrl/Cmd-Wheel (bzw.
 * Trackpad-Pinch) als Seiten-Zoom interpretiert, "springt" die komplette
 * Seite (Header/Toolbar weg). Der Guard greift seitenweit, solange die
 * Komponente gemountet ist â€“ inkl. MenÃ¼s, die in ein Portal gerendert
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
 * Leertaste = temporÃ¤r pannen.
 *
 * Im Auswahlmodus ist `panOnDrag` deaktiviert, damit Links-Drag die Box
 * aufzieht. Vue Flow erlaubt dann auch kein Links-Pan mehr â€“ deshalb
 * schalten wir wÃ¤hrend Space auf `panOnDrag=true`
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
  // ausgelÃ¶st wird, wÃ¤hrend wir pannen.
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
 * WÃ¤hrend Pan/Zoom sind sie pausiert und der Glow ist ausgeblendet. Ohne
 * Neustart wÃ¼rden sie an der alten Stelle weiterlaufen und der Glow wÃ¼rde
 * schlagartig in voller GrÃ¶ÃŸe erscheinen. Ab 0 lÃ¤uft der Puls wieder sanft
 * von klein nach groÃŸ.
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
 * Zoom-Ã„nderungen verÃ¤ndern `.y` ebenfalls, ohne dass gepannt wurde â€“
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

  // Nur echte Drag-Gesten (Maus/Finger) zÃ¤hlen. fitView/Programm-Zoom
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

  // Zoom geÃ¤ndert â†’ kein Pan, nur Skalierung um den Cursor.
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
  // Einblenden lÃ¤uft ausschlieÃŸlich Ã¼ber den Edge-Handle.
  layoutHeaderStore.hideHeaderOnScroll()
}

function handleVueFlowMoveEnd() {
  isVueFlowPanning.value = false
  virtualScrollTracking = false
  resetVirtualScroll()
}

function handleVueFlowPointerUp(event) {
  // move-end ist bei einem Klick ohne Bewegung nicht verlÃ¤sslich. Ohne
  // dieses Reset wÃ¼rde die Pan-Pause dauerhaft aktiv bleiben.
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
  isVueFlowPanning.value = false
  virtualScrollTracking = false
  resetVirtualScroll()
}

// Gemessene Node-GrÃ¶ÃŸen Ã¼bernehmen, sobald Vue Flow die Nodes initialisiert
// hat. Das korrigiert die anfÃ¤ngliche Positionierung (DEFAULT_NODE_SIZE).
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
  window.addEventListener('keydown', handleSelectionPanKeyDown)
  window.addEventListener('keyup', handleSelectionPanKeyUp)
  window.addEventListener('blur', resetSelectionPanning)
  window.addEventListener('resize', updateViewportWidth)

  isHydrating.value = true

  try {
    // Beide Stores kommen asynchron aus dem Storage. Erst warten, dann
    // den zuletzt aktiven Tree laden â€“ sonst steht beim Start noch der
    // Default ('energysources') und die Seeds Ã¼berschreiben den
    // gespeicherten Stand.
    await Promise.all([
      skillTreeSettingsStore.loadStore(),
      skillTreeStore.loadStore()
    ])

    // Alte Cross-Tree-Kopien (siehe isForeignTreeState) einmal aufrÃ¤umen,
    // bevor irgendein Tree angezeigt wird.
    repairForeignSkillTrees()

    // Zwischenablage-Status (Ã¼berlebt Reloads) einsammeln.
    refreshSkillClipboard()

    // Falls der gespeicherte Tree nicht mehr existiert (z. B. entfernt),
    // auf den ersten verfÃ¼gbaren Tree zurÃ¼ckfallen.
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

// Persist skill tree state automatically.
watch(
  [nodes, edges, edgeOverrides, collapsedNodeIds],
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

// Der Skilltree-Store kann durch den Auto-Sync von auÃŸen neu geladen
// werden. Dann den aktiven Tree Ã¼bernehmen, statt mit dem alten
// In-Memory-Stand weiterzuarbeiten â€“ sonst wÃ¼rde der Save-Watcher den
// frisch zusammengefÃ¼hrten Serverstand Ã¼berschreiben.
watch(
  () => skillTreeStore.loadGeneration,
  (generation, previous) => {
    if (!previous || isHydrating.value || !loadedTreeId.value) {
      return
    }

    // Mitten in einer Drag-/Zoom-Geste nicht unter dem Nutzer
    // wegspringen â€“ nach dem Loslassen nachziehen.
    if (isVueFlowInteracting.value) {
      pendingExternalTreeReload = true
      return
    }

    void adoptExternalTreeState()
  }
)

// Design-Wechsel: Ein anderes Design bzw. das Cover-Layout verÃ¤ndert die
// Node-GrÃ¶ÃŸen (Border, Ornamente, BildflÃ¤che). Mit Viewport-Culling
// (onlyRenderVisibleElements) wÃ¤ren die Nodes auÃŸerhalb des Sichtbereichs
// nicht gemountet und wÃ¼rden mit veralteten MaÃŸen positioniert. Deshalb
// beim Wechsel kurzzeitig alle Nodes rendern, neu vermessen lassen und
// danach wieder culling aktivieren.
let designRenderTimer = null

watch(
  () => `${skillTreeSettingsStore.design}|${skillTreeSettingsStore.nodeProgressModes.join(',')}|${skillTreeSettingsStore.nodeBadgePlacement}|${skillTreeSettingsStore.coverLayout}`,
  () => {
    renderAllNodes.value = true

    clearTimeout(designRenderTimer)

    designRenderTimer = setTimeout(() => {
      renderAllNodes.value = false
    }, 600)
  }
)

// Design-Option "Pfeile an Verbindungen": Marker werden aus dem
// Kantentyp abgeleitet und mÃ¼ssen beim Umschalten sofort neu gesetzt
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

function loadSkillTree(skillTreeId) {
  const skillTree = allSkillTrees.value[skillTreeId]

  if (!skillTree) {
    return
  }

  const savedState = skillTreeStore.getSkillTree(skillTreeId)

  // Reparatur nach dem frÃ¼heren Mount-Race: dort konnte der Inhalt des
  // Energy-Trees unter einem anderen Tree (z. B. Strength oder Dance)
  // gespeichert werden. Siehe isForeignTreeState.
  const stateIsForeign = dropForeignState(skillTreeId, savedState)

  applyStoredTreeState(
    skillTreeId,
    stateIsForeign ? null : savedState
  )

  // Erst NACH dem Setzen der Daten umschalten: Der Save-Watcher läuft
  // asynchron und speichert damit garantiert unter dem geladenen Tree.
  loadedTreeId.value = skillTreeId

  // Sub-Trees eines frisch geladenen Trees beginnen eingeklappt.
  collapseSubtreesOfTree(skillTreeId)

  // Jeder Tree-Ladevorgang (Start, Wechsel) holt die Ansicht heran.
  // Deep-Links brechen den Fit direkt danach bewusst ab.
  scheduleTreeFit()
}

/**
 * Setzt Nodes/Kanten/Overrides aus einem gespeicherten Stand (oder aus
 * den Seeds, wenn keiner existiert). Gemeinsam genutzt von
 * loadSkillTree() und der Ãœbernahme eines per Sync aktualisierten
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

  // Phase 1 Fortschritt: numerische Basis fÃ¼r XP/Anzeige-Modi ergÃ¤nzen.
  // Idempotent und ohne sichtbare Ã„nderung am bestehenden Mastery-Verhalten.
  nodes.value = normalizeSkillProgressNodes(nodes.value)

  // Eingeklappte Zweige gehören zum gespeicherten UI-Zustand des Trees.
  // Unbekannte IDs (Node gelöscht) werden verworfen. Fehlt das Feld ganz,
  // ist der Tree neu/importiert und startet beim ersten Öffnen eingeklappt;
  // ein leeres Array bedeutet dagegen „vom Nutzer alles aufgeklappt“.
  const knownNodeIds = new Set(nodes.value.map(node => node.id))
  const savedCollapsed = savedState?.collapsedNodes

  collapsedNodeIds.value = Array.isArray(savedCollapsed)
    ? savedCollapsed.filter(id => knownNodeIds.has(id))
    : [...collapseDescendantsByNode.value.keys()]
      .filter(id => knownNodeIds.has(id))

  // Branch-Isolation ist session-lokal und startet bei jedem Tree-Wechsel neu.
  isolatedNodeId.value = null

  hoveredEdge.value = null

  // States mit den Prerequisites abgleichen, damit migrierte oder
  // unter Ã¤lteren Regeln entstandene StÃ¤nde sofort konsistent sind.
  updateSkillAvailability()
}

/**
 * Ãœbernimmt einen von auÃŸen (Auto-Sync) neu geladenen Store-Stand fÃ¼r
 * den gerade geÃ¶ffneten Tree. WÃ¤hrenddessen ist der Save-Watcher
 * stummgeschaltet, damit der frische Stand nicht sofort wieder von
 * den alten In-Memory-Daten Ã¼berschrieben wird.
 */
async function adoptExternalTreeState() {
  pendingExternalTreeReload = false

  let id = loadedTreeId.value

  if (!id) {
    return
  }

  // Der aktive Tree kann durch die Metadaten-Synchronisierung
  // verschwunden sein â†’ auf den ersten verfÃ¼gbaren Tree ausweichen.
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
 * EnthÃ¤lt ein gespeicherter Stand Nodes aus einem ANDEREN Skilltree?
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
 * gehÃ¶rt. Danach greifen beim nÃ¤chsten Laden die Seeds.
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
    `[Skilltree] Gespeicherter Stand von "${skillTreeId}" gehÃ¶rt zu ` +
    'einem anderen Tree und wird durch die Seeds ersetzt.'
  )

  skillTreeStore.resetSkillTree(skillTreeId)

  return true
}

/**
 * PrÃ¼ft ALLE gespeicherten Trees auf Cross-Tree-Kopien und rÃ¤umt sie
 * auf. Wird beim Ã–ffnen der Seite aufgerufen.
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

  const nodesToSave = normalizeSkillProgressNodes(nodes.value)

  // Letzte Sicherung: Niemals Nodes eines fremden Trees unter diesem
  // Key speichern. Selbst wenn an anderer Stelle ein Fehler passiert,
  // kann so kein anderer Skilltree Ã¼berschrieben werden.
  if (isForeignTreeState({nodes: nodesToSave}, skillTreeId)) {
    console.error(
      `[Skilltree] Speichern fÃ¼r "${skillTreeId}" abgebrochen: ` +
      'Die Nodes gehÃ¶ren zu einem anderen Tree.'
    )

    return
  }

  skillTreeStore.saveSkillTree(
    skillTreeId,
    nodesToSave,
    edges.value,
    skillTree.version || 1,
    edgeOverrides.value,
    collapsedNodeIds.value
  )
}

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

/** Passt den Viewport nach einem Tree-Wechsel auf die sichtbaren Nodes an. */
function runPendingTreeFit() {
  if (!pendingTreeFit) {
    return
  }

  pendingTreeFit = false
  clearTimeout(pendingTreeFitTimer)
  pendingTreeFitTimer = null

  fitView({padding: 0.1, duration: 0, maxZoom: treeFitMaxZoom()})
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
    collapsedNodeIds.value = [...collapsed]
  }
}

/**
 * Deep-Link (z. B. aus der Skills-Seite): `?tree=&node=` öffnet den Tree,
 * selektiert den Node und zentriert den Canvas darüber. Danach wird die
 * Query entfernt, damit ein Reload nicht erneut springt.
 */
async function focusNodeFromQuery() {
  const treeId = String(route.query.tree ?? '')
  const nodeId = String(route.query.node ?? '')

  if (!treeId || !nodeId || !allSkillTrees.value[treeId]) {
    return
  }

  if (hiddenSkillTreeIds.value.includes(treeId)) {
    skillTreeSettingsStore.hiddenSkillTrees =
      hiddenSkillTreeIds.value.filter(id => id !== treeId)
  }

  if (activeSkillTreeId.value !== treeId) {
    switchSkillTree(treeId)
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

// region SUB-TREE VERWALTUNG

/**
 * Sorgt dafÃ¼r, dass ein Tree einen gespeicherten State besitzt.
 * Composition-Referenzen arbeiten bewusst nur mit gespeicherten IDs â€“
 * ein noch nie geÃ¶ffneter Seed-Tree wird hier materialisiert.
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

function getNextSubtreeFrameOrigin() {
  const state = skillTreeStore.getSkillTree(activeSkillTreeId.value)
  const territory = state?.territory
  const baseX = territory ? territory.x + territory.width + 240 : 1200
  let baseY = territory ? territory.y : 0

  // Untereinander platzieren: eingebettete Sub-Trees kÃ¶nnen sehr groÃŸ
  // werden, ein festes Raster wÃ¼rde sie Ã¼berlappen lassen.
  for (const entry of activeSubtreeEntries.value) {
    // Immer nur der Header zählt: Der geöffnete Sub-Canvas ist ein
    // temporäres Overlay und soll keine Layout-Höhe reservieren.
    const height = entry.mode === 'embedded' ? 64 : 120

    baseY = Math.max(
      baseY,
      entry.frameOrigin.y + height + 160
    )
  }

  return {
    x: baseX,
    y: baseY
  }
}

/**
 * Normalisiert eine eingegebene URL: ergÃ¤nzt fehlendes https:// und
 * akzeptiert nur http(s). Leerer/ungÃ¼ltiger Wert â†’ ''.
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
    externalLinkError.value = 'Bitte eine gÃ¼ltige http(s)-URL angeben.'
    return
  }

  const editingId = externalLinkNodeId.value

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
    getNextSubtreeFrameOrigin(),
    subtreeInsertMode.value
  )

  if (!result.ok) {
    const messages = {
      missing: 'Der gewÃ¤hlte Tree wurde nicht gefunden.',
      self: 'Ein Tree kann nicht sein eigener Sub-Tree sein.',
      container: 'Dieser Tree enthÃ¤lt bereits Sub-Trees und kann noch nicht als Sub-Tree verwendet werden.',
      nested: 'Ein Sub-Tree kann in v1 keine eigenen Sub-Trees enthalten.',
      duplicate: 'Dieser Tree ist bereits enthalten.',
      cycle: 'Diese Zuordnung wÃ¼rde einen Zyklus erzeugen.'
    }

    Notify.create({
      type: 'warning',
      message: messages[result.reason] ?? 'Der Sub-Tree konnte nicht hinzugefÃ¼gt werden.'
    })

    return
  }

  const title = allSkillTrees.value[subTreeId]?.title ?? subTreeId

  if (subtreeInsertMode.value === 'embedded') {
    const viewKey = `${mainTreeId}:${subTreeId}`

    // Doppelt absichern: Auch wenn der Eintrag durch Alt-Daten oder einen
    // parallelen Tab noch als Referenz vorliegt, muss die Auswahl
    // â€žSubtree einfÃ¼genâ€œ den Modus sicher setzen.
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
      ? `â€ž${title}â€œ als Sub-Tree eingebettet.`
      : `â€ž${title}â€œ als Referenzkarte hinzugefÃ¼gt.`
  })

  await nextTick()

  // Nicht auf fitView() verlassen: Der neue Frame ist beim ersten Messen
  // oft noch nicht erfasst und landet dadurch auÃŸerhalb des Viewports.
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

  // VerknÃ¼pfungen zur Karte/zum Frame mit entfernen.
  const removedNodeIds = new Set([
    `subtree-card-${subTreeId}`,
    `subtree-frame-${subTreeId}`
  ])

  edges.value = edges.value.filter(edge =>
    !removedNodeIds.has(edge.source) && !removedNodeIds.has(edge.target)
  )

  Notify.create({
    type: 'positive',
    message: `â€ž${title}â€œ aus diesem Tree entfernt. Der Sub-Tree bleibt erhalten.`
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

  // Karte und Frame haben unterschiedliche Node-IDs â€“ bestehende
  // VerknÃ¼pfungen auf die neue ID umziehen.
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

    skillTreeSettingsStore.subtreeViewState = {
      ...(skillTreeSettingsStore.subtreeViewState ?? {}),
      [key]: {expanded: true}
    }
  }

  Notify.create({
    type: 'positive',
    message: mode === 'embedded'
      ? `â€ž${title}â€œ wird jetzt eingebettet angezeigt.`
      : `â€ž${title}â€œ wird jetzt als Referenzkarte angezeigt.`
  })
}

function openSubtreeStandalone(treeId) {
  if (!allSkillTrees.value[treeId]) {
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
  // soll weiterhin den Sub-Tree Ã¶ffnen.
  draggingSubtreeCardId.value = node.id
}

function handleSubtreeCardDragStop({node}) {
  // Auch wenn ein Skill-/Header-Node gezogen wurde: Eine Mehrfachauswahl
  // kann Karten/Frames enthalten, die mitgewandert sind.
  persistSelectedSubtreeOrigins(node)

  // Klick nach dem Drag unterdrÃ¼cken; im nÃ¤chsten Tick ist der Guard weg.
  setTimeout(() => {
    draggingSubtreeCardId.value = null
  }, 0)
}

/**
 * Schreibt die neue Position einer Karte/eines Frames in die Composition
 * und rÃ¤umt den lokalen Drag-Override auf.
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
 * Persistiert alle ausgewÃ¤hlten Karten/Frames (plus optional den gerade
 * gezogenen Node). Skill-/Header-Nodes werden bereits Ã¼ber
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
}

// endregion SUB-TREE VERWALTUNG

// region SKILLTREE-VERWALTUNG

/**
 * Erzeugt aus einem Titel eine freie, gut lesbare ID.
 */
function createSkillTreeId(title) {
  return buildSkillTreeId(title, Object.keys(allSkillTrees.value))
}

/**
 * Eindeutiger Anzeigename: Zwei Trees mit gleichem Titel wÃ¤ren im Select
 * und im MenÃ¼ nicht unterscheidbar.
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
 * Ã¶ffnet den Edit-Modus fÃ¼rs Basis-Layout.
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
 * Exportiert den aktuell geÃ¶ffneten Skilltree als JSON-Datei.
 * Quelle ist bewusst der In-Memory-Stand (nodes/edges), damit auch die
 * letzte Ã„nderung enthalten ist, die noch nicht gespeichert wurde.
 *
 * PersÃ¶nliche Daten (Notizen, Mastery, Aktivierungsstatus) werden nur
 * aufgenommen, wenn die jeweilige Export-Option aktiv ist.
 */
function exportActiveSkillTree(options = {}) {
  const id = activeSkillTreeId.value
  const meta = allSkillTrees.value[id]

  const resolvedOptions = {
    personalNotes: Boolean(options.personalNotes),
    mastery: options.mastery !== false,
    state: options.state !== false
  }

  if (!id || !meta) {
    Notify.create({
      type: 'warning',
      message: 'Kein Skilltree geÃ¶ffnet.'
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
      message: 'FÃ¼r diesen Skilltree ist kein Stand vorhanden.'
    })

    return false
  }

  const exportedNodes = (treeState.nodes ?? []).map(node => {
    const data = {...(node.data ?? {})}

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
      ...node,
      data
    }
  })

  const payload = {
    format: 'hgc-skilltree',
    formatVersion: 2,
    id,
    title: meta.title,
    version: treeState.version ?? 1,
    exportOptions: resolvedOptions,
    nodes: exportedNodes,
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

  // VerzÃ¶gert freigeben: Manche Browser (v. a. Safari) brechen den Download
  // ab, wenn die Blob-URL im selben Tick widerrufen wird.
  setTimeout(() => URL.revokeObjectURL(url), 1000)

  showTreeMenu.value = false

  return true
}

/**
 * Ã–ffnet den Share-Dialog mit dem aktuell sichtbaren Stand.
 * Sub-Trees (`composition`) und Fortschritt werden bewusst nicht
 * mitgegeben; die Registry sanitisiert zusÃ¤tzlich.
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
      message: 'FÃ¼r diesen Skilltree ist noch kein Stand vorhanden.'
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
    focusTiers: false
  }
  showTreeMenu.value = false
  showExportDialog.value = true
}

function confirmExport() {
  if (exportActiveSkillTree(exportOptions.value)) {
    showExportDialog.value = false
  }
}

function triggerSkillTreeImport() {
  skillTreeFileInput.value?.click()
}

async function handleSkillTreeFile(event) {
  const file = event.target.files?.[0]

  // ZurÃ¼cksetzen, damit dieselbe Datei erneut gewÃ¤hlt werden kann.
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
 * Bewusst kein Ãœberschreiben: Der Import bekommt immer eine eigene ID.
 * Alle Node- und Edge-IDs werden neu vergeben, damit ein exportierter
 * Seed-Tree nicht als "fremder Tree" erkannt und beim Laden verworfen wird.
 */
function importSkillTree(payload, fileName = '') {
  if (!Array.isArray(payload?.nodes)) {
    Notify.create({
      type: 'negative',
      message: 'UngÃ¼ltige Skilltree-Datei: "nodes" fehlt.'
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
        // Defaults zuerst: Eine unvollstÃ¤ndige Fremd-Datei darf keinen
        // Node ohne Titel/Rarity/State erzeugen.
        title: 'Importierter Skill',
        icon: 'âœ¨',
        description: '',
        rarity: 'common',
        mastery: 0,
        ...(node.type === 'header' || node.type === 'externalLink'
          ? {}
          : createDefaultSkillProgress()),
        state: 'available',
        content: [],
        ...(node.data ?? {}),
        // Mitgelieferte Notizen stammen vom Ersteller, nicht vom Importeur.
        personalNoteOrigin: node.data?.personalNote ? 'imported' : undefined,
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
      // spÃ¤ter mit dieser Metadaten-Version.
      version: Number(payload.version) || 1,
      skills: [],
      connections: []
    }
  }

  // Quellen-BlÃ¶cke aus der Datei Ã¼ber ihre URL auflÃ¶sen. Fremde `sourceId`s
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
    message: `â€ž${title}â€œ importiert (${nodes.length} Skills).`
  })
}

/**
 * LÃ¤dt einen Tree direkt aus der Verwaltungsliste.
 * Ausgeblendete Trees sind im Select nicht wÃ¤hlbar und werden dabei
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
 * Ã–ffnet die Fokus-Ansicht als eigene Full-Page-Route. Die drei Slots
 * werden dort aus `focusViewTreeIds` geladen und sind unabhÃ¤ngig vom
 * aktiven Tree der normalen Ansicht.
 */
function openFocusView() {
  showTreeMenu.value = false
  router.push('/skill-tree/focus')
}

/**
 * Zweite Verwaltungsansicht (normale 800-px-Seite) mit demselben Manager.
 */
function openSkillTreesPage() {
  showTreeMenu.value = false
  router.push('/skill-tree/manage')
}

/**
 * Demo: eigene Skills-Seite (Einzelansicht). Aktueller Tree wird als
 * Kontext mitgegeben, damit dort ein Skill daraus gezeigt werden kann.
 */
function openSkillsPage() {
  showTreeMenu.value = false
  router.push({
    path: '/skills',
    query: {tree: activeSkillTreeId.value}
  })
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

  // Ein eigener Tree ist danach weg â€“ der letzte sichtbare darf nicht
  // gelÃ¶scht werden, sonst bliebe die Auswahl leer.
  if (target.isCustom && visibleCount <= 1) {
    Notify.create({
      type: 'warning',
      message:
        'Der letzte sichtbare Skilltree kann nicht gelÃ¶scht werden. ' +
        'Lege zuerst einen weiteren an oder blende einen Seed-Tree ein.'
    })

    treeToDelete.value = null

    return
  }

  // Referenzen aus Main-Trees lÃ¶sen. Die Sub-Trees selbst bleiben dabei
  // unangetastet â€“ hier wird nur der zu lÃ¶schende Tree entfernt.
  for (const parentId of target.parents ?? []) {
    skillTreeStore.removeSubtree(parentId, target.id)
  }

  // Falls der aktive Tree betroffen ist: auch die In-Memory-Kanten sÃ¤ubern,
  // sonst schreibt der nÃ¤chste Save die verwaisten VerknÃ¼pfungen zurÃ¼ck.
  if ((target.parents ?? []).includes(activeSkillTreeId.value)) {
    const removedNodeIds = new Set([
      `subtree-card-${target.id}`,
      `subtree-frame-${target.id}`
    ])

    edges.value = edges.value.filter(edge =>
      !removedNodeIds.has(edge.source) && !removedNodeIds.has(edge.target)
    )
  }

  // Quellen-Verlinkungen der Skills dieses Trees lÃ¶sen. Dabei gilt die
  // normale Regel: nur Quellen, die ausschlieÃŸlich hier hÃ¤ngen, verschwinden.
  const deletedTreeNodes = target.id === activeSkillTreeId.value
    ? nodes.value
    : (skillTreeStore.getSkillTree(target.id)?.nodes ?? [])

  for (const node of deletedTreeNodes) {
    releaseSkillSources({
      skillId: node.id,
      content: node.data?.content
    })
  }

  // Gespeicherten Stand in beiden FÃ¤llen entfernen.
  skillTreeStore.resetSkillTree(target.id)
  // Einen gesetzten Anzeigenamen ebenfalls verwerfen, damit ein neu
  // eingeblendeter Seed wieder seinen Originaltitel bekommt.
  const nextTitles = {...(skillTreeSettingsStore.skillTreeTitles ?? {})}

  if (nextTitles[target.id]) {
    delete nextTitles[target.id]
    skillTreeSettingsStore.skillTreeTitles = nextTitles
  }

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
    // Seed-Trees liegen im Code: "LÃ¶schen" heiÃŸt zurÃ¼cksetzen + ausblenden.
    // Ãœber das Auge im MenÃ¼ lassen sie sich wieder einblenden (frischer Seed).
    skillTreeSettingsStore.hiddenSkillTrees = [
      ...hiddenSkillTreeIds.value,
      target.id
    ]
  }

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

function toggleSkill(nodeId) {
  if (selectedNodeIsEmbedded.value || String(nodeId).startsWith('subtree-node:')) {
    return
  }

  const node = nodes.value.find(
    node => node.id === nodeId
  )

  if (!node) {
    return
  }

  // AN/AUS: â€žmasteredâ€œ zÃ¤hlt als AN. Ein gemeisterter Skill lÃ¤sst sich
  // also deaktivieren und behÃ¤lt dabei Ã¼ber die Mastery seinen Gold-Look.
  const isOn = node.data.state === 'active' || node.data.state === 'mastered'

  // AVAILABLE â†’ ACTIVE (bei voller Mastery macht updateSkillAvailability
  // daraus sofort wieder â€žmasteredâ€œ).
  if (!isOn && node.data.state === 'available') {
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
  }

  // ACTIVE/MASTERED â†’ AVAILABLE
  else if (isOn && canDeactivateSkill(nodeId)) {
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
 * Unsere Node-Position ist der Mittelpunkt des Nodes â€“ der Wert kann daher
 * direkt als position Ã¼bernommen werden. BerÃ¼cksichtigt Pan und Zoom.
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

  nodes.value = [
    ...nodes.value,
    headerNode
  ]

  selectedNode.value = headerNode
  detailEditMode.value = true
}

function addSkill() {
  // Defensive Absicherung: StrukturÃ¤nderungen nur im Edit-Modus.
  if (!isEditMode.value) {
    return
  }

  const id = crypto.randomUUID()

  const newSkill = {
    id,
    title: 'Neuer Skill',
    icon: 'âœ¨',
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

  nodes.value = [
    ...nodes.value,
    newNode
  ]

  selectedNode.value = newNode
}

/**
 * Ã–ffnet den BestÃ¤tigungsdialog fÃ¼r einen Node (aus dem Node-MenÃ¼ oder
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

  nodes.value = [
    ...nodes.value,
    textNode
  ]

  selectedNode.value = textNode
}

/**
 * Aktualisiert Daten eines Text-/Inhalts-Nodes. `size` wird mitgespeichert
 * und beim nächsten Layout als gemessene Node-Größe verwendet.
 */
function updateTextNode(nodeId, patch) {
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

  if (selectedNode.value?.id === nodeId) {
    selectedNode.value = nodes.value.find(node => node.id === nodeId)
  }
}

function updateNodeSize(nodeId, size) {
  updateTextNode(nodeId, {size})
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

  nodes.value = [
    ...nodes.value,
    contentNode
  ]

  selectedNode.value = contentNode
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

function saveContentNode(payload) {
  if (contentNodeId.value) {
    updateTextNode(contentNodeId.value, payload)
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
 * Nur im Edit-Modus, AuslÃ¶ser ist der BestÃ¤tigungsdialog.
 */
function confirmDeleteSkill() {
  const node = nodeToDelete.value

  showDeleteSkillConfirm.value = false
  nodeToDelete.value = null

  if (!node || !isEditMode.value) {
    return
  }

  // Quellen, die nur Ã¼ber diesen Skill hÃ¤ngen, mit aufrÃ¤umen.
  releaseSkillSources({
    skillId: node.id,
    content: node.data?.content
  })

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

  // Ein gelÃ¶schter Skill kann einen Header-Branch unvollstÃ¤ndig machen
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

  if (
    clone.type !== 'header' &&
    clone.type !== 'externalLink' &&
    clone.type !== 'text' &&
    clone.type !== 'content'
  ) {
    clone.data = normalizeSkillProgressData(clone.data)
  }

  clone.position = {
    x: source.position.x + 40,
    y: source.position.y + 40
  }

  // Der Klon referenziert dieselben Quellen: eigener Skill-Tag muss dazu,
  // sonst fehlt die Referenz beim AufrÃ¤umen und in der Quellen-Seite.
  if (Array.isArray(clone.data?.content)) {
    syncSkillSources({
      skillId: newId,
      content: clone.data.content,
      previousContent: []
    })
  }

  nodes.value = [
    ...nodes.value,
    clone
  ]

  selectedNode.value = clone
}

/**
 * Ersetzt einen Skill durch einen Header (oder umgekehrt) an derselben
 * Position. ID, Titel und alle Verbindungen bleiben erhalten.
 *
 * Skill â†’ Header: Alle Skill-Daten (Beschreibung, Icon, Bild, Rarity,
 * Mastery, Status, Inhalte) entfallen.
 * Header â†’ Skill: Frischer Skill mit Default-Werten, nur der Titel bleibt.
 */
function replaceNodeType(nodeId) {
  if (!isEditMode.value) {
    return
  }

  const source = nodes.value.find(item => item.id === nodeId)

  if (!source) {
    return
  }

  const isHeader = source.type === 'header'
  const title = source.data?.title ?? ''
  const nextType = isHeader ? 'skill' : 'header'

  // Skill â†’ Header verwirft die Inhalte: Quellen-Verlinkung vorher lÃ¶sen.
  if (!isHeader) {
    releaseSkillSources({
      skillId: source.id,
      content: source.data?.content
    })
  }
  const nextData = isHeader
    ? {
      id: source.id,
      title,
      description: '',
      icon: '',
      image: '',
      rarity: 'common',
      mastery: 0,
      state: 'available',
      content: []
    }
    : {
      id: source.id,
      title,
      state: 'available',
      scopeRoot: false,
      ...createDefaultSkillProgress(),
      content: []
    }

  const replacement = {
    ...source,
    type: nextType,
    data: nextData
  }

  nodes.value = nodes.value.map(node =>
    node.id === nodeId ? replacement : node
  )

  // Header-Status und Freischaltungen aus den (unverÃ¤nderten) Kanten neu
  // berechnen. Kanten referenzieren nur die ID und bleiben dadurch gÃ¼ltig.
  updateSkillAvailability()
  refreshSelectedNode()

  // Andere Node-Komponente (Header â†” Skill) hat andere Handles â†’ neu messen.
  nextTick(() => updateNodeInternals())

  Notify.create({
    type: 'positive',
    message: isHeader
      ? `â€ž${title}â€œ ist jetzt ein Skill.`
      : `â€ž${title}â€œ ist jetzt ein Header.`
  })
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
 * EnthÃ¤lt bewusst den kompletten Node inkl. Inhalt/Mastery/State.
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
    message: `â€ž${node.data.title}â€œ kopiert. Ãœber â€ž+ Skill einfÃ¼genâ€œ einsetzen.`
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

  if (
    clone.type !== 'header' &&
    clone.type !== 'externalLink' &&
    clone.type !== 'text' &&
    clone.type !== 'content'
  ) {
    clone.data = normalizeSkillProgressData(clone.data)
  }

  clone.position = getViewportCenterPosition()

  nodes.value = [
    ...nodes.value,
    clone
  ]

  selectedNode.value = clone

  Notify.create({
    type: 'positive',
    message: `â€ž${clone.data.title}â€œ eingefÃ¼gt.`
  })
}

function updateSkill(property, value) {
  if (!selectedNode.value || selectedNodeIsEmbedded.value) {
    return
  }

  const selectedId = selectedNode.value.id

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

  // Mastery/State kÃ¶nnen die VerfÃ¼gbarkeit bzw. die Meisterung verÃ¤ndern
  // (z. B. aktiver Skill erreicht 100% Mastery â†’ gemeistert).
  if (['mastery', 'state'].includes(property)) {
    updateSkillAvailability({
      animateUnlocks: property === 'state' && value === 'active'
    })
  }

  selectedNode.value = nodes.value.find(
    node => node.id === selectedId
  )
  // Header-GrÃ¶ÃŸe hÃ¤ngt am Titel (ein-/mehrzeilig): Handles und Kanten
  // nach dem nÃ¤chsten Render neu messen.
  if (
    selectedNode.value?.type === 'header' &&
    ['title', 'multiline'].includes(property)
  ) {
    nextTick(() => updateNodeInternals())
  }
}

/**
 * Speichert die Inhalte eines Skills und gleicht die Quellen-BlÃ¶cke mit dem
 * Quellen-Store ab (neue anlegen, entfernte VerknÃ¼pfungen lÃ¶sen).
 * LÃ¤uft bewusst vor dem eigentlichen Speichern, damit die BlÃ¶cke ihre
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
 * `imageFit = {x, y, scale}` (Prozent/Scale) â€“ dadurch reproduzierbar.
 */function setNodeImageFit(nodeId, fit) {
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

  if (imageEditNodeId.value === nodeId) {
    imageEditNodeId.value = null
  }
}

function resetNodeImageFit(nodeId) {
  setNodeImageFit(nodeId, null)

  if (imageEditNodeId.value === nodeId) {
    imageEditNodeId.value = null
  }
}

// Ein Icon-Feld = genau ein Graphem. Intl.Segmenter hÃ¤lt auch
// zusammengesetzte Emojis (Flags, ZWJ-Familien) zusammen.
const iconGraphemeSegmenter =
  typeof Intl !== 'undefined' && Intl.Segmenter
    ? new Intl.Segmenter(undefined, {granularity: 'grapheme'})
    : null

function firstIconGrapheme(value) {
  const text = String(value ?? '').trimStart()

  if (!text) {
    return ''
  }

  if (iconGraphemeSegmenter) {
    const first = iconGraphemeSegmenter
      .segment(text)[Symbol.iterator]()
      .next().value

    return first?.segment ?? ''
  }

  return Array.from(text)[0] ?? ''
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

    // WÃ¤hrend des Verkleinerns kann ein anderer Node ausgewÃ¤hlt worden
    // sein â€“ dann das Bild nicht am falschen Node landen lassen.
    if (selectedNode.value?.id !== targetNodeId) {
      return
    }

    updateSkill('image', dataUrl)
    detailImageError.value = false

    Notify.create({
      type: 'positive',
      message: 'Bild Ã¼bernommen.'
    })
  } catch (error) {
    Notify.create({
      type: 'negative',
      message: error?.message || 'Das Bild konnte nicht Ã¼bernommen werden.'
    })
  } finally {
    isUploadingSkillImage.value = false

    // Auswahl zurÃ¼cksetzen, damit dieselbe Datei erneut gewÃ¤hlt werden kann.
    event.target.value = ''
  }
}

// endregion

// region NODE / EDGE ACTIONS

function handleNodesChange(changes) {
  changes.forEach(change => {
    // Karten/Frames sind keine Skill-Nodes: Position/GrÃ¶ÃŸe werden separat
    // gepflegt. Beim (Multi-)Drag aktualisieren wir nur den lokalen
    // Override; in den Store schreibt erst der Drag-Stop.
    // Eingebettete Sub-Tree-Nodes dÃ¼rfen ihre GrÃ¶ÃŸe melden, aber keine
    // Position Ã¤ndern (read-only).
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

    // GeÃ¤nderte Node-GrÃ¶ÃŸe Ã¼bernehmen (z. B. nach Titel-/Content-Ã„nderung).
    // Der Mittelpunkt bleibt dabei unverÃ¤ndert; flowNodes positioniert neu.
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

      // WÃ¤hrend eines Design-Wechsels (alle Nodes gerendert) den Culling-
      // Timer zurÃ¼cksetzen, damit erst nach der letzten Messung wieder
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

    // Vue Flow liefert die obere linke Ecke â€“ wir speichern den Mittelpunkt.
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

function isSubtreeEndpoint(nodeId) {
  return typeof nodeId === 'string' &&
    (nodeId.startsWith('subtree-card-') || nodeId.startsWith('subtree-frame-'))
}

function isExternalLinkEndpoint(nodeId) {
  return nodes.value.some(
    node => node.id === nodeId && node.type === 'externalLink'
  )
}

// Diese Endpunkte sind reine Info-/VerknÃ¼pfungs-Nodes: keine
// Prerequisite-Kanten, kein State-Pass-Through.
function isVisualOnlyEndpoint(nodeId) {
  return isSubtreeEndpoint(nodeId) || isExternalLinkEndpoint(nodeId)
}

function handleConnect(connection) {
  if (connection.source === connection.target) {
    return
  }

  const source = connection.source
  const target = connection.target

  // Zwischen zwei Nodes darf nur EINE Verbindung existieren â€“ egal in
  // welche Richtung. Ein zweiter Versuch auf dasselbe Paar wird
  // abgelehnt, statt eine doppelte Kante anzulegen.
  const alreadyConnected = edges.value.some(edge =>
    (edge.source === source && edge.target === target) ||
    (edge.source === target && edge.target === source)
  )

  if (alreadyConnected) {
    Notify.create({
      message: 'Nicht mÃ¶glich: Zwischen diesen beiden Nodes existiert bereits eine Verbindung.',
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
  // verknÃ¼pft. Prerequisite wÃ¼rde den State-Fluss beeinflussen und wird
  // deshalb zu â€žVerwandtâ€œ.
  const blocksPrerequisite =
    isVisualOnlyEndpoint(source) || isVisualOnlyEndpoint(target)

  const resolvedType =
    blocksPrerequisite && defaultType === 'prerequisite'
      ? 'related'
      : defaultType

  const newEdge = {
    id: `edge-${source}-${target}-${Date.now()}`,
    type: 'skill',
    source,
    target,
    data: {
      type: resolvedType
    }
  }

  if (
    resolvedType === 'prerequisite' &&
    wouldCreatePrerequisiteCycle(newEdge.id, newEdge)
  ) {
    Notify.create({
      message: 'Nicht mÃ¶glich: Diese Verbindung wÃ¼rde einen Zyklus erzeugen.',
      color: 'negative'
    })

    return
  }

  edges.value = normalizeEdges([
    ...edges.value,
    newEdge
  ])

  if (resolvedType === 'prerequisite') {
    updateSkillAvailability()
  }
}

// Mastery im View-Modus um feste BetrÃ¤ge Ã¤ndern (Â±1/Â±5/Â±10/Â±50).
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

/**
 * Fortschritt innerhalb der aktuellen Stufe (0â€“100).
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
 * Setzt den stufenrelativen Fortschritt (0â€“100) mit Stufenwechsel:
 * 100 % â†’ nÃ¤chste Stufe (Slider bei 0), 0 % â†’ vorherige Stufe (Slider 100).
 */
function applyLevelProgress(progress, field, level, minValue, maxValue, canEdit) {
  if (!canEdit) {
    return false
  }

  const numeric = Math.max(0, Math.min(100, Number(progress) || 0))

  if (numeric >= 100) {
    if (level >= 5) {
      updateSkill(field, maxValue)
      return false
    }

    updateSkill(field, minValue(level + 1))
    return true
  }

  if (numeric <= 0) {
    if (level <= 0) {
      updateSkill(field, 0)
      return false
    }

    updateSkill(field, minValue(level) - 1)
    return true
  }

  const start = minValue(level)
  const next = level >= 5 ? maxValue : minValue(level + 1)

  if (next <= start) {
    updateSkill(field, maxValue)
    return false
  }

  const value = start + Math.round(((next - start) * numeric) / 100)

  updateSkill(field, Math.min(next - 1, Math.max(start, value)))
  return false
}

// WÃ¤hrend eines Drags nur EIN Stufenwechsel: Ein kurzer Zeit-Lock
// verhindert Ketten-SprÃ¼nge, falls der Zeiger am Rand bleibt.
let masteryLevelJumpUntil = 0
let xpLevelJumpUntil = 0

function setMasteryLevelProgress(value) {
  const now = Date.now()

  if (now < masteryLevelJumpUntil) {
    return
  }

  if (applyLevelProgress(
    value,
    'mastery',
    selectedMasteryLevel.value,
    masteryLevelMinValue,
    MASTERY_MAX,
    canEditMastery.value
  )) {
    masteryLevelJumpUntil = now + 500
  }
}

function setXpLevelProgress(value) {
  const now = Date.now()

  if (now < xpLevelJumpUntil) {
    return
  }

  if (applyLevelProgress(
    value,
    'xp',
    selectedXpLevel.value,
    xpLevelMinValue,
    XP_MAX,
    canEditXp.value
  )) {
    xpLevelJumpUntil = now + 500
  }
}

function resetMasteryLevelJumpLock() {
  masteryLevelJumpUntil = 0
}

function resetXpLevelJumpLock() {
  xpLevelJumpUntil = 0
}

/**
 * Slider im Edit-Modus: Prozent- und 1â€“MASTERY_MAX-Modus teilen sich denselben
 * Setter; der Slider liefert je nach Modus 0â€“100 oder 0â€“MASTERY_MAX.
 */
function setMasterySlider(value) {
  if (!canEditMastery.value) {
    return
  }

  updateSkill(
    'mastery',
    isPercentMastery.value
      ? masteryFromPercent(Number(value))
      : snapMasteryToStep(Number(value))
  )
}

/**
 * Stufen-Sprung: setzt die Mastery exakt auf die Untergrenze der Zielstufe.
 * `âˆ’1` von Level 2 fÃ¼hrt damit auf 200 (Level 1), nicht auf 399.
 */
function changeMasteryLevel(direction) {
  if (!selectedNode.value || !canEditMastery.value) {
    return
  }

  const targetLevel = selectedMasteryLevel.value + direction

  if (targetLevel < 0 || targetLevel > 5) {
    return
  }

  updateSkill('mastery', masteryLevelMinValue(targetLevel))
}

/**
 * Rundet einen Slider-Wert auf den nÃ¤chsten 5er-Schritt und klemmt ihn
 * in den gÃ¼ltigen Bereich. Der Slider selbst hat `step=5`; das Runden
 * hier ist die Absicherung fÃ¼r programmatische/Ã¤ltere Werte.
 */
function snapMasteryToStep(value) {
  const rounded =
    Math.round(value / MASTERY_SLIDER_STEP) * MASTERY_SLIDER_STEP

  return Math.max(0, Math.min(MASTERY_MAX, rounded))
}

// XP im View-Modus um feste BetrÃ¤ge Ã¤ndern (Wissen, 0-XP_MAX).
function changeXp(amount) {
  if (!selectedNode.value || !canEditXp.value) {
    return
  }

  const current = Number(selectedNode.value.data.xp) || 0

  updateSkill('xp', Math.max(0, Math.min(XP_MAX, current + amount)))
}

/**
 * XP-Slider im Edit-Modus: Prozent oder 1â€“XP_MAX.
 */
function setXpSlider(value) {
  if (!canEditXp.value) {
    return
  }

  updateSkill(
    'xp',
    isPercentXp.value
      ? xpFromPercent(Number(value))
      : snapXpToStep(Number(value))
  )
}

function changeXpLevel(direction) {
  if (!selectedNode.value || !canEditXp.value) {
    return
  }

  const targetLevel = selectedXpLevel.value + direction

  if (targetLevel < 0 || targetLevel > 5) {
    return
  }

  updateSkill('xp', xpLevelMinValue(targetLevel))
}

function snapXpToStep(value) {
  const rounded = Math.round(value / XP_SLIDER_STEP) * XP_SLIDER_STEP

  return Math.max(0, Math.min(XP_MAX, rounded))
}

// endregion

// region LAYOUT

function confirmLayout() {
  const strategy = normalizeLayoutStrategy(pendingLayoutStrategy.value)

  // Fokus braucht einen Anker; der Dialog bleibt dann offen.
  if (layoutStrategyNeedsFocus(strategy) && !layoutFocusTargetLabel.value) {
    Notify.create({
      type: 'warning',
      message: 'FÃ¼r den Fokus-Layout zuerst einen Skill auswÃ¤hlen.',
      timeout: 2200
    })
    return
  }

  showLayoutConfirm.value = false
  skillTreeSettingsStore.skillLayoutPreset = strategy
  layoutNodes(strategy)
}

function openLayoutDialog() {
  pendingLayoutStrategy.value = normalizeLayoutStrategy(
    skillTreeSettingsStore.skillLayoutPreset
  )
  showLayoutConfirm.value = true
}

/**
 * Adjazenz aller sichtbaren Skill-/Header-Nodes (ungerichtet, ohne
 * Sub-Tree-Endpunkte). Basis fÃ¼r das Fokus-Layout.
 */
function buildLayoutAdjacency() {
  const adjacency = new Map(nodes.value.map(node => [node.id, []]))

  for (const edge of edges.value) {
    if (
      !adjacency.has(edge.source) ||
      !adjacency.has(edge.target) ||
      isSubtreeEndpoint(edge.source) ||
      isSubtreeEndpoint(edge.target)
    ) {
      continue
    }

    adjacency.get(edge.source).push(edge.target)
    adjacency.get(edge.target).push(edge.source)
  }

  return adjacency
}

/**
 * Fokus-Layout: der gewÃ¤hlte Skill bleibt an seiner Position, alle
 * anderen Nodes werden nach Graph-Abstand in geraden Reihen darunter
 * verteilt (Breite zentriert unter dem Fokus).
 */
function buildFocusTargets(focusId, spacing) {
  const focusNode = nodes.value.find(node => node.id === focusId)

  if (!focusNode) {
    return null
  }

  const tierMap = buildFocusTierMap()
  const mode = layoutHauptpfadMode(tierMap)
  const nodeById = new Map(nodes.value.map(node => [node.id, node]))

  const adjacency = buildLayoutAdjacency()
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

  for (const node of nodes.value) {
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
    const sizes = row.map(node =>
      nodeDimensions.value[node.id] || DEFAULT_NODE_SIZE
    )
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
 * Prerequisite-Mitte: behÃ¤lt das Dagre-Layout, verschiebt aber jede
 * Rang-Zeile so, dass der Knoten der lÃ¤ngsten Prerequisite-Kette exakt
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

function layoutEdgePriority(edge) {
  return LAYOUT_EDGE_PRIORITY[edge.data?.type] ?? 0
}

function nodeSizeOf(nodeId) {
  return nodeDimensions.value[nodeId] || DEFAULT_NODE_SIZE
}

function layoutSpacingSettings() {
  return skillTreeSettingsStore.layoutSpacing === 'wide'
    ? {
      nodesep: 140,
      ranksep: 180
    }
    : {
      nodesep: 60,
      ranksep: 100
    }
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
 * PrÃ¼ft, ob `ancestorId` oberhalb von `nodeId` im PrimÃ¤r-Wald liegt. Wird
 * beim Aufbau als Zyklus-Schutz genutzt (z. B. zwei â€žverwandte" Skills, die
 * sich gegenseitig als Eltern wÃ¤hlen wÃ¼rden).
 */
function isForestAncestor(ancestorId, nodeId, parentOf) {
  let cursor = nodeId
  let guard = 0

  while (cursor && guard <= nodes.value.length) {
    if (cursor === ancestorId) {
      return true
    }

    cursor = parentOf.get(cursor)
    guard++
  }

  return false
}

/**
 * PrimÃ¤r-Eltern-Regel des Baum-Layouts:
 * - stÃ¤rkste Kante gewinnt (Prerequisite > Empfohlen > MÃ¶glichkeit > Verwandt),
 * - bei Gleichstand die zuerst angelegte Kante,
 * - Kanten, die einen Zyklus schlieÃŸen wÃ¼rden, werden Ã¼bersprungen.
 * Die Ã¼brigen Kanten bleiben sichtbar, hÃ¤ngen den Node aber nicht um.
 */
function buildPrimaryForest(tierMap = new Map(), mode = 'off') {
  const nodeById = new Map(nodes.value.map(node => [node.id, node]))
  const parentOf = new Map()
  const parentPriority = new Map()

  for (const edge of edges.value) {
    if (!nodeById.has(edge.source) || !nodeById.has(edge.target)) {
      continue
    }

    if (isSubtreeEndpoint(edge.source) || isSubtreeEndpoint(edge.target)) {
      continue
    }

    const priority = layoutEdgePriority(edge)

    if (!priority || priority <= (parentPriority.get(edge.target) ?? 0)) {
      continue
    }

    // Der neue Eltern-Node darf nicht selbst Nachfahre des Kindes sein.
    if (isForestAncestor(edge.target, edge.source, parentOf)) {
      continue
    }

    parentOf.set(edge.target, edge.source)
    parentPriority.set(edge.target, priority)
  }

  const xOf = id => nodeById.get(id)?.position?.x ?? 0
  const sortIds = ids => orderIdsByFocusPriority(ids, tierMap, xOf, mode)

  const childrenOf = new Map(nodes.value.map(node => [node.id, []]))
  const roots = []

  for (const node of nodes.value) {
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
 * Abstand zwischen zwei Geschwistern: BlÃ¤tter rÃ¼cken mit `nodesep`
 * zusammen, sobald ein Zweig Nachfahren hat, wÃ¤chst die LÃ¼cke, damit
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
 * werden dadurch unabhÃ¤ngig von der Startposition reproduzierbar.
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
 * Baum / Zweige: echte Tidy-Tree-Anordnung. Jeder Node hÃ¤ngt an genau
 * einem primÃ¤ren Eltern-Node, die Kinder eines Nodes bilden einen
 * zusammenhÃ¤ngenden Block, Eltern sitzen mittig Ã¼ber ihren Kindern.
 * Geschwister behalten die Reihenfolge ihrer aktuellen X-Position â€“ wer
 * einen Zweig nach links zieht, sortiert ihn beim nÃ¤chsten Layout nach links.
 */
function buildTreeTargets(spacing) {
  const tierMap = buildFocusTierMap()
  const mode = layoutHauptpfadMode(tierMap)
  const {childrenOf, roots} = buildPrimaryForest(tierMap, mode)
  const sizes = new Map(
    nodes.value.map(node => [node.id, nodeSizeOf(node.id)])
  )

  if (nodes.value.length === 0) {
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
    // seine Kind-BlÃ¶cke schmaler sind.
    blockWidth.set(nodeId, Math.max(width, ownWidth))

    return blockWidth.get(nodeId)
  }

  roots.forEach(rootId => measure(rootId, 0))

  // ReihenhÃ¶he je Tiefe: Header und Skills kÃ¶nnen unterschiedlich hoch sein.
  const rowHeight = []

  nodes.value.forEach(node => {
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
 * Typen werden zuerst aufgenommen; eine Kante, die einen Kreis schlieÃŸen
 * wÃ¼rde (z. B. â€žverwandtâ€œ zurÃ¼ck zu einem Vorfahren), wird Ã¼bersprungen
 * statt umgedreht. Dadurch liegt kein Node Ã¼ber seinem Voraussetzungs-
 * Elternteil â€“ anders als beim Dagre-`acyclicer`, der Kanten umdreht.
 */
function buildHierarchyEdges(isLayoutEdge) {
  const candidates = edges.value
    .filter(edge => isLayoutEdge(edge) && layoutEdgePriority(edge) > 0)
    .sort((a, b) => layoutEdgePriority(b) - layoutEdgePriority(a))

  const adjacency = new Map(nodes.value.map(node => [node.id, []]))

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
    // SchlieÃŸt die Kante einen Kreis? Dann nur zeichnen, nicht ranken.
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
 *   erlaubt). Das ist der reparierte â€žHierarchieâ€œ-Modus; Nodes ohne Kante
 *   bleiben nicht mehr alle auf Rang 0.
 * - compact: nur die stÃ¤rkste Kante je Ziel bestimmt den Rang.
 */
function buildDagreTargets(mode, spacing) {
  const graph = new dagre.graphlib.Graph()

  graph.setDefaultEdgeLabel(() => ({}))

  graph.setGraph({
    rankdir: 'TB',
    ...spacing
  })

  nodes.value.forEach(node => {
    const size = nodeSizeOf(node.id)

    graph.setNode(node.id, {
      width: size.width,
      height: size.height
    })
  })

  const isLayoutEdge = edge =>
    graph.hasNode(edge.source) &&
    graph.hasNode(edge.target) &&
    !isSubtreeEndpoint(edge.source) &&
    !isSubtreeEndpoint(edge.target)

  if (mode === 'hierarchy') {
    buildHierarchyEdges(isLayoutEdge).forEach(edge => {
      graph.setEdge(edge.source, edge.target)
    })
  } else {
    const bestIncomingPriority = new Map()

    edges.value.forEach(edge => {
      if (!isLayoutEdge(edge)) {
        return
      }

      const priority = layoutEdgePriority(edge)

      if (priority > (bestIncomingPriority.get(edge.target) ?? 0)) {
        bestIncomingPriority.set(edge.target, priority)
      }
    })

    edges.value.forEach(edge => {
      if (!isLayoutEdge(edge)) {
        return
      }

      const priority = layoutEdgePriority(edge)

      // Nur die stÃ¤rkste Kante je Ziel geht ins Ranking. Gleich starke
      // Kanten bleiben beide drin (Mehrfach-Eltern bleiben sichtbar).
      if (!priority || priority !== bestIncomingPriority.get(edge.target)) {
        return
      }

      graph.setEdge(edge.source, edge.target)
    })
  }

  dagre.layout(graph)

  const targets = new Map(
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

  const tierMap = buildFocusTierMap()
  const hauptpfadMode = layoutHauptpfadMode(tierMap)

  if (hauptpfadMode !== 'off') {
    orderRanksByFocusPriority(targets, spacing, tierMap, hauptpfadMode)
  }

  return targets
}

function layoutNodes(strategy = skillTreeSettingsStore.skillLayoutPreset) {
  const selected = normalizeLayoutStrategy(strategy)
  const spacing = layoutSpacingSettings()

  const startPositions = new Map(
    nodes.value.map(node => [
      node.id,
      {...node.position}
    ])
  )

  let targetPositions

  if (selected === 'tree') {
    targetPositions = buildTreeTargets(spacing)
  } else {
    targetPositions = buildDagreTargets(
      selected === 'hierarchy' ? 'hierarchy' : 'compact',
      spacing
    )

    if (selected === 'focus') {
      const focusTargets = buildFocusTargets(
        selectedNode.value?.id,
        spacing
      )

      if (focusTargets) {
        targetPositions = focusTargets
      }
    } else if (selected === 'spine') {
      const centered = centerPrerequisiteSpine(targetPositions)

      if (!centered) {
        Notify.create({
          type: 'info',
          message: 'Keine Prerequisite-Kette gefunden â€“ Standard-Layout bleibt.',
          timeout: 2200
        })
      }
    }
  }

  /*
   * Karten und Subtree-Frames hÃ¤ngen nicht am Dagre-Graph. Sie werden
   * bevorzugt direkt neben ihre verbundenen Nodes gelegt (die Kante ist
   * eine visuelle VerknÃ¼pfung). Nur ohne Verbindung â€“ oder wenn rund um
   * die Anker kein freier Platz ist â€“ landen sie in der Fallback-Spalte
   * rechts neben dem Hauptbaum. frameOrigin ist die linke obere Ecke.
   */
  const subtreeTargets = new Map()
  const subtreeSizes = new Map()
  const entries = activeSubtreeEntries.value

  let mainMinX = Infinity
  let mainMinY = Infinity
  let mainMaxX = -Infinity
  let mainMaxY = -Infinity

  const mainRects = []
  const mainRectById = new Map()

  if (nodes.value.length > 0) {
    nodes.value.forEach(node => {
      const target = targetPositions.get(node.id)
      const size = nodeDimensions.value[node.id] || DEFAULT_NODE_SIZE

      const rect = {
        x: target.x - size.width / 2,
        y: target.y - size.height / 2,
        width: size.width,
        height: size.height
      }

      mainRects.push(rect)
      mainRectById.set(node.id, rect)

      // Eingeklappte Zweige nicht in die Fit-Bounds aufnehmen: sonst
      // zoomt "Layout" auf unsichtbare Nodes heraus und lÃ¤sst Leerraum.
      if (hiddenNodeIds.value.has(node.id)) {
        return
      }

      mainMinX = Math.min(mainMinX, rect.x)
      mainMinY = Math.min(mainMinY, rect.y)
      mainMaxX = Math.max(mainMaxX, rect.x + rect.width)
      mainMaxY = Math.max(mainMaxY, rect.y + rect.height)
    })
  }

  const subtreeIdFromNodeId = nodeId => {
    if (nodeId?.startsWith('subtree-card-')) {
      return nodeId.slice('subtree-card-'.length)
    }

    if (nodeId?.startsWith('subtree-frame-')) {
      return nodeId.slice('subtree-frame-'.length)
    }

    return null
  }

  // Verbundene Haupt-Nodes je Karte/Frame (nur direkte Kanten) inkl.
  // Kanten-PrioritÃ¤t, damit die Karte am stÃ¤rksten Anker landet.
  const connectedMainNodes = new Map()
  const connectedMainPriority = new Map()

  const connectionPriority = edge => ({
    prerequisite: 4,
    recommended: 3,
    possibility: 2,
    related: 1
  }[edge.data?.type] ?? 0)

  const addConnection = (treeId, nodeId, priority) => {
    if (!connectedMainNodes.has(treeId)) {
      connectedMainNodes.set(treeId, new Set())
      connectedMainPriority.set(treeId, new Map())
    }

    connectedMainNodes.get(treeId).add(nodeId)

    const priorities = connectedMainPriority.get(treeId)
    priorities.set(
      nodeId,
      Math.max(priorities.get(nodeId) ?? 0, priority)
    )
  }

  for (const edge of edges.value) {
    const sourceTreeId = subtreeIdFromNodeId(edge.source)
    const targetTreeId = subtreeIdFromNodeId(edge.target)
    const priority = connectionPriority(edge)

    if (sourceTreeId && mainRectById.has(edge.target)) {
      addConnection(sourceTreeId, edge.target, priority)
    }

    if (targetTreeId && mainRectById.has(edge.source)) {
      addConnection(targetTreeId, edge.source, priority)
    }
  }

  const mainCenterX = Number.isFinite(mainMinX)
    ? mainMinX + (mainMaxX - mainMinX) / 2
    : 0

  const placementGap = 80
  const collisionPadding = 40
  const placedRects = [...mainRects]
  const fallbackEntries = []

  const overlaps = (a, b) =>
    a.x < b.x + b.width + collisionPadding &&
    a.x + a.width + collisionPadding > b.x &&
    a.y < b.y + b.height + collisionPadding &&
    a.y + a.height + collisionPadding > b.y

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

    const connectedIds = connectedMainNodes.get(entry.id)
    const priorities = connectedMainPriority.get(entry.id) ?? new Map()
    const anchors = connectedIds
      ? [...connectedIds]
        .map(nodeId => ({
          nodeId,
          rect: mainRectById.get(nodeId),
          priority: priorities.get(nodeId) ?? 0
        }))
        .filter(anchor => Boolean(anchor.rect))
      : []

    if (anchors.length === 0) {
      fallbackEntries.push(entry)
      continue
    }

    // StÃ¤rkste Verbindung zuerst; bei Gleichstand der Anker, der nÃ¤her
    // an der Baummitte liegt (verhindert AusreiÃŸer an den Rand).
    anchors.sort((a, b) => {
      if (b.priority !== a.priority) {
        return b.priority - a.priority
      }

      const centerA = a.rect.x + a.rect.width / 2
      const centerB = b.rect.x + b.rect.width / 2

      return Math.abs(centerA - mainCenterX) -
        Math.abs(centerB - mainCenterX)
    })

    const anchor = anchors[0].rect
    const anchorCenterX = anchor.x + anchor.width / 2
    const anchorCenterY = anchor.y + anchor.height / 2
    const belowY = anchor.y + anchor.height + placementGap
    const sideCenterY = anchorCenterY - size.height / 2
    const centerX = anchorCenterX - size.width / 2
    const rightX = anchor.x + anchor.width + placementGap
    const leftX = anchor.x - placementGap - size.width

    // Bewusst NUR lokale Kandidaten: unter dem Anker zuerst, dann direkt
    // daneben, dann in einer lokalen Spalte darunter. Keine globale
    // "rechts neben den ganzen Baum"-Position fÃ¼r verbundene Karten.
    const candidates = [
      {x: centerX, y: belowY},
      {x: rightX, y: belowY},
      {x: leftX, y: belowY},
      {x: rightX, y: sideCenterY},
      {x: leftX, y: sideCenterY}
    ]

    for (let step = 1; step <= 8; step++) {
      const stepY = belowY + step * (size.height + placementGap / 2)

      candidates.push({x: centerX, y: stepY})
      candidates.push({
        x: centerX - step * (size.width / 2 + placementGap / 2),
        y: stepY
      })
      candidates.push({
        x: centerX + step * (size.width / 2 + placementGap / 2),
        y: stepY
      })
    }

    let placement = candidates
      .map(candidate => ({
        ...candidate,
        width: size.width,
        height: size.height
      }))
      .find(candidate => !placedRects.some(rect => overlaps(rect, candidate)))

    // Letzter lokaler Ausweg: unterhalb des Baums, aber horizontal am
    // Anker ausgerichtet (nicht am anderen Ende der ZeichenflÃ¤che).
    if (!placement && Number.isFinite(mainMaxY)) {
      let y = mainMaxY + placementGap
      let guard = 0

      while (guard < 40) {
        const candidate = {
          x: centerX,
          y,
          width: size.width,
          height: size.height
        }

        if (!placedRects.some(rect => overlaps(rect, candidate))) {
          placement = candidate
          break
        }

        y += size.height + placementGap / 2
        guard++
      }
    }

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

  // Gesamte Ziel-Bounding-Box (Hauptbaum + Karten/Frames) fÃ¼r den Fit.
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

  const startSubtreeOrigins = new Map(
    entries.map(entry => [
      entry.id,
      {...entry.frameOrigin}
    ])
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

    // Ergebnis in den Blick holen â€“ inkl. der Karten/Subtree-Frames, die
    // jetzt rechts neben dem Hauptbaum liegen.
    if (contentBounds) {
      fitLayoutContent(contentBounds)
    }
  }

  requestAnimationFrame(animate)
}

/**
 * Setzt den Viewport so, dass die gesamte Layout-Bounding-Box (Hauptbaum
 * plus Karten/Subtree-Frames) mit Rand sichtbar ist. Deterministisch Ã¼ber
 * Weltkoordinaten â€“ unabhÃ¤ngig davon, wann Vue Flow die Nodes neu misst.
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
  const keepSubtreeSelection = isSubtreeDragMode.value &&
    subtreePointerRootId === node?.id

  subtreePointerRootId = null

  // Sub-Tree-Karten sind reine Navigation und Ã¶ffnen den Tree selbst.
  if (node?.type === 'subtreeCard') {
    return
  }

  // External-Link-Nodes Ã¶ffnen beim Klick die URL (im Node selbst) und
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

  // Strg+Klick Ã¤ndert nur die Auswahl (Datei-Manager-Verhalten) und
  // lÃ¤sst das Detail-Panel unangetastet.
  if (event?.ctrlKey || event?.metaKey) {
    return
  }

  // Subtree-Frames sind reine VerknÃ¼pfungen: Panel zeigt nur Info,
  // keine Bearbeitung (Titel gehÃ¶rt zum verlinkten Tree).
  if (node?.type === 'subtreeFrame') {
    selectedNode.value = node
    detailEditMode.value = false
    mobileSheetHeight.value = 55
    activeSkillVideoId.value = null
    return
  }

  // Eingebettete Sub-Tree-Nodes: auswÃ¤hlen, aber read-only.
  if (node?.data?.embeddedTreeId) {
    selectedNode.value = node
    detailEditMode.value = false
    mobileSheetHeight.value = 55
    activeSkillVideoId.value = null
    return
  }

  selectedNode.value = node

  // Ohne Strg: Ein Klick auf einen bereits mitselektierten Skill
  // reduziert die Gruppe auf genau diesen Skill.
  const selectedNodes = getSelectedNodes.value ?? []

  if (selectedNodes.length > 1 && !keepSubtreeSelection) {
    addSelectedNodes([node])
  }

  // Globaler Bearbeiten-Modus hat Vorrang. Im View-Modus bleibt der
  // zuletzt explizit gewÃ¤hlte Panel-Modus erhalten (sticky), damit man
  // mehrere Skills nacheinander bearbeiten kann, ohne jedes Mal neu
  // umzuschalten. Ein Klick auf die Canvas-FlÃ¤che setzt ihn zurÃ¼ck.
  detailEditMode.value = isEditMode.value
    ? true
    : detailEditMode.value

  mobileSheetHeight.value = 55
  activeSkillVideoId.value = null
}

function onPaneClick() {
  selectedNode.value = null
  detailEditMode.value = false
  activeSkillVideoId.value = null
  showContentSettings.value = false
  mobileSheetHeight.value = 55
  hoveredNodeId.value = null
}

// Hover-Fokus fÃ¼r sehr dezente "Verwandt"-Kanten.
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

  return `${varied ? 'Ã˜ ' : ''}${value}`
}

// endregion SKILL TRACKING

/**
 * Cache fÃ¼r `resolveSkillVideo()`.
 *
 * Die Funktion wird direkt im Template aufgerufen (Player + Offline-Icon).
 * Ohne Cache entsteht bei jedem Render ein neues Objekt, was den Player
 * (IdentitÃ¤ts-Vergleich) zum Neuladen bringt. Der Eintrag wird ungÃ¼ltig,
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

  // 1b. Alte IDs zusammengefÃ¼hrter Duplikate (Dedupe im Library-Store)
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
 * Cacht die echte VideolÃ¤nge am Block. Reine YouTube-IDs haben keine
 * Metadaten; nach dem ersten Abspielen steht die LÃ¤nge fÃ¼r XP/Mastery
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

  // Gleiches MenÃ¼ wie im Training-Bereich: Duration vorbelegt mit der
  // VideolÃ¤nge, Bereich aus dem Block (Wissen/Workout). â€žLoggenâ€œ drÃ¼ckt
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

  // Auswahl am Block merken: nÃ¤chstes Mal ist sie vorbelegt.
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
 * Video-Tracking Ã¼ber denselben Kern wie das Log-MenÃ¼. Dadurch gelten
 * identische Raten, Berechtigungen und RÃ¼ckmeldungen (inkl. Animation).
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
  const skillRef = selectedNode.value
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
    ? ` Â· +${result.rewards.mastery} Mastery`
    : (result.rewards.xp > 0 ? ` Â· +${result.rewards.xp} XP` : '')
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

// Â±-Buttons: bewusst grobe Stufen. Vue Flow zoomt pro Klick nur um 1,2 -
// bei groÃŸen Trees braucht man damit viele Klicks, um die Ansicht zu
// wechseln. Ã—2 / Ã·2 ist ein Sprung in eine klar andere Ansicht.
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

function handlePinchZoom(event) {
  // Im Bild-Verschieben-Modus gehÃ¶rt das Mausrad/Pinch dem Bild, nicht
  // dem Canvas. (Capture-Listener lÃ¤uft vor dem Handler am Node.)
  if (event.target?.closest?.('.skill-node__image-drag-layer')) {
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
    // Seed-EintrÃ¤ge mit type: 'header' werden als Header-Node angelegt.
    type: skill.type === 'header'
      ? 'header'
      : (skill.type === 'externalLink' ? 'externalLink' : 'skill'),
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
 * StandardmÃ¤ÃŸig aus â€“ die Option im Settings-MenÃ¼ schaltet sie ein.
 * Die Marker werden hier nur an-/abgeschaltet; die Farbe setzt flowEdges
 * pro Kante aus dem Ziel-Status (Rarity/Mastered/Grau) â€“ dieselbe Farbe
 * wie die Linie.
 *
 * Sie werden beim Laden normalisiert: Ã„ltere oder migrierte StÃ¤nde
 * (z. B. Strength) enthalten kein `markerEnd`, weil sie nicht Ã¼ber
 * createEdges, sondern Ã¼ber die Store-Migrationen entstanden sind.
 */
function withEdgeMarker(edge) {
  if (!skillTreeSettingsStore.connectionArrows) {
    if (edge.markerEnd === undefined) {
      return edge
    }

    // Bewusst `undefined` statt LÃ¶schen: Vue Flow merged Edge-Props per
    // Object.assign in bestehende Objekte. Ein fehlender Key wÃ¼rde den
    // alten Marker stehen lassen, `undefined` Ã¼berschreibt ihn.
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
 * Alle Kanten hÃ¤ngen an den unsichtbaren 0Ã—0-Ankern der Nodes. Nur so
 * enden sie in jedem Modus exakt auf der Node-Kante â€“ unabhÃ¤ngig davon,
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

    // Sicherheitsnetz: Altdaten/Importe dÃ¼rfen keine Prerequisite-Kante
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
  {value: 'prerequisite', label: t('SkillTree.edgeTypes.prerequisite')},
  {value: 'recommended', label: t('SkillTree.edgeTypes.recommended')},
  {
    value: 'possibility',
    label: t('SkillTree.edgeTypes.possibility'),
    hint: 'Neutraler Weg â€“ kein Muss, keine Empfehlung.'
  },
  {
    value: 'related',
    label: t('SkillTree.edgeTypes.related'),
    hint: 'Nur assoziativ â€“ sehr dezent.'
  }
])

const defaultEdgeTypeLabel = computed(
  () => edgeTypeOptions.value.find(
    option => option.value === skillTreeSettingsStore.defaultEdgeType
  )?.label ?? t('SkillTree.edgeTypes.related')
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
// MenÃ¼ die passende Zeile mit einem Haken.
const selectedBulkCommonType = computed(() => {
  const types = new Set(
    selectedBulkEdges.value.map(edge => edge.data?.type ?? 'related')
  )

  return types.size === 1 ? [...types][0] : null
})

/**
 * Wandelt alle Verbindungen innerhalb der aktuellen Auswahl auf `type` um.
 *
 * - Prerequisite wird pro Kante geprÃ¼ft (Zyklen, Karten/Frames/External
 *   Links) und ggf. Ã¼bersprungen; die PrÃ¼fung sieht bereits umgestellte
 *   Kanten, weil `edges.value` schrittweise aktualisiert wird.
 * - Alles andere (Empfohlen/Verwandt) wird ohne PrÃ¼fung gesetzt.
 */
function convertSelectedEdges (type) {
  if (!isEditMode.value || !isSelectionMode.value) {
    return
  }

  const candidates = selectedBulkEdges.value.filter(
    edge => edge.data?.type !== type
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
  let skippedCycle = 0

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

  const label = edgeTypeOptions.value.find(
    option => option.value === type
  )?.label ?? type

  const parts = []

  if (converted > 0) {
    parts.push(
      `${converted} Verbindung${converted === 1 ? '' : 'en'} ` +
      `auf â€ž${label}â€œ umgestellt.`
    )
  }

  if (skippedVisual > 0) {
    const prerequisiteLabel = edgeTypeOptions.value.find(
      option => option.value === 'prerequisite'
    )?.label ?? t('SkillTree.edgeTypes.prerequisite')

    parts.push(
      `${skippedVisual} ohne ${prerequisiteLabel} (Karten/Links) Ã¼bersprungen.`
    )
  }

  if (skippedCycle > 0) {
    parts.push(
      `${skippedCycle} wÃ¼rde${skippedCycle === 1 ? '' : 'n'} einen Zyklus erzeugen.`
    )
  }

  Notify.create({
    message: parts.join(' ') || 'Keine Ã„nderung mÃ¶glich.',
    color: converted > 0 ? 'positive' : 'warning'
  })
}

// endregion


// Kleine Bubble an der Verbindung: {id, x, y} in Viewport-Koordinaten.
const hoveredEdge = ref(null)
let edgeBubbleHideTimer = null
let isEdgeMenuOpen = false

// Beim Zoomen die sichtbare Bubble mit derselben Regel nachziehen, damit
// sie nicht nur beim ersten Hover korrekt groÃŸ ist.
watch(viewportZoom, zoom => {
  if (!hoveredEdge.value) {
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

// Referenzkarten/Sub-Trees sind reine VerknÃ¼pfungen: nur â€žEmpfohlenâ€œ und
// â€žVerwandtâ€œ sind erlaubt, kein Prerequisite/State-Pass-Through.
const hoveredEdgeBlocksPrerequisite = computed(() => {
  const id = hoveredEdge.value?.id

  if (!id) {
    return false
  }

  const edge = edges.value.find(item => item.id === id)

  return Boolean(edge) &&
    (isVisualOnlyEndpoint(edge.source) || isVisualOnlyEndpoint(edge.target))
})

const hoveredEdgeTypeOptions = computed(() =>
  hoveredEdgeBlocksPrerequisite.value
    ? edgeTypeOptions.value.filter(option => option.value !== 'prerequisite')
    : edgeTypeOptions.value
)

function showEdgeBubble (id, x, y) {
  if (!isEditMode.value) {
    return
  }

  // Die Node-MenÃ¼-Buttons liegen im gezoomten Canvas und skalieren mit.
  // Die Bubble liegt im Screen-Space - deshalb hier dieselbe Skalierung
  // anwenden, damit beide Buttons gleich groÃŸ wirken.
  const zoom = getViewport().zoom || 1
  const scale = menuScaleForZoom(zoom)

  clearTimeout(edgeBubbleHideTimer)
  hoveredEdge.value = {
    id,
    // Exakt der Punkt auf der Linie (von nearestPointOnEdge) â€“ der Button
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
  cancelEdgeBubbleHide()
}

function onEdgeMenuHide () {
  isEdgeMenuOpen = false
  scheduleEdgeBubbleHide()
}

// HÃ¶herrangige Verbindungen gewinnen, wenn mehrere Kanten unter dem Zeiger
// liegen (Ã¼berlappende Linien). Reihenfolge siehe AI-README Â§9.3.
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
 * NÃ¤chstgelegener Punkt einer Kante zum Zeiger, in Bildschirm-Koordinaten.
 * Damit sitzt die Bubble exakt auf der Linie (nicht daneben/darÃ¼ber).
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
 * eine Bubble â€“ bevorzugt die Verbindung mit der hÃ¶chsten PrioritÃ¤t.
 * Position = nÃ¤chstgelegener Punkt auf deren Linie.
 */
function updateEdgeBubbleAt(x, y, overBubble = false) {
  const elementsById = new Map()

  // Stack unter dem Zeiger (topmost zuerst) â€“ deckt Ã¼berlappende Linien ab.
  const stack = typeof document.elementsFromPoint === 'function'
    ? document.elementsFromPoint(x, y)
    : []

  for (const element of stack) {
    const edgeEl = element?.closest?.('.vue-flow__edge')
    const id = edgeEl?.getAttribute('data-id')

    if (id && !elementsById.has(id)) {
      elementsById.set(id, edgeEl)
    }
  }

  if (!elementsById.size) {
    // Ãœber der Bubble (deren Mitte auf der Linie liegt) bleibt sie stehen.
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
 * Zeigt die Bubble exakt auf der Linie unter dem Zeiger. LÃ¤uft Ã¼ber
 * requestAnimationFrame, weil elementsFromPoint + Pfad-Sampling Layout
 * kosten.
 */
function handleEdgeHover (event) {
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
 * PrÃ¼ft, ob eine Kante als "prerequisite" einen Zyklus erzeugen wÃ¼rde.
 * (A prerequisite B, B prerequisite A â†’ Endlosschleife in der
 * Freischaltungs-PrÃ¼fung.)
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

  // Referenzkarten, Sub-Trees und External Links: nur â€žEmpfohlenâ€œ und
  // â€žVerwandtâ€œ.
  if (
    type === 'prerequisite' &&
    (isVisualOnlyEndpoint(edge.source) || isVisualOnlyEndpoint(edge.target))
  ) {
    Notify.create({
      message:
        'External Links, Referenzkarten und Sub-Trees unterstÃ¼tzen nur ' +
        'â€žEmpfohlenâ€œ und â€žVerwandtâ€œ.',
      color: 'negative'
    })

    return
  }

  if (type === 'prerequisite' && wouldCreatePrerequisiteCycle(edgeId, edge)) {
    Notify.create({
      message: 'Nicht mÃ¶glich: Diese Verbindung wÃ¼rde einen Zyklus erzeugen.',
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
    message: 'Verbindung gelÃ¶scht',
    color: 'dark',
    timeout: 5000,
    actions: [{
      label: 'RÃ¼ckgÃ¤ngig',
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

    // HEADER/INFO-NODE: transparent - zÃ¤hlen ihre eigenen Prerequisites.
    if (['header', 'externalLink'].includes(prerequisiteNode?.type)) {
      return areSkillPrerequisitesActive(prerequisiteNode.id)
    }

    return ['active', 'mastered'].includes(
      prerequisiteNode?.data.state
    )
  })
}

/**
 * Sammelt alle Skill-Nodes unterhalb eines Headers (durch verschachtelte
 * Header hindurch). FÃ¼r den Mastered-Status zÃ¤hlen nur
 * prerequisite-Kanten: "empfohlen" und "verwandt" sind optional und
 * dÃ¼rfen Gold nicht blockieren.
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

    if (child.type === 'header' || child.type === 'externalLink') {
      result.push(...collectPrerequisiteBranch(child.id, nodeLookup, visited))
      continue
    }

    // Skill selbst gehÃ¶rt zum Branch â€“ und seine eigenen prerequisite-
    // Nachfolger ebenfalls (komplette Kette bis zu den BlÃ¤ttern).
    result.push(child)
    result.push(...collectPrerequisiteBranch(child.id, nodeLookup, visited))
  }

  return result
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// FREISCHALT-ANIMATION
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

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
 * aufleuchten, weiter zum nÃ¤chsten. Maximal 10 Stationen, danach wird
 * der ursprÃ¼ngliche Viewport wiederhergestellt.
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
 * â€žGemeistertâ€œ ist eine Eigenschaft der Mastery, nicht des An/Aus-Zustands:
 * Ein ausgeschalteter Skill bleibt fÃ¼r Branch-Gold gemeistert.
 */
function isSkillMastered(node) {
  return node?.data?.state === 'mastered' ||
    (Number(node?.data?.mastery) || 0) >= MASTERY_MAX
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
      node.type === 'content'
    ) {
      return node
    }

    // Gemeistert ist kein endgÃ¼ltiger Meilenstein: Nur volle Mastery
    // (100 %) hÃ¤lt den Status. Sinkt die Mastery wieder darunter, wird
    // der Skill erneut "aktiv" und kann normal weiterbearbeitet werden.
    if (node.data.state === 'mastered') {
      if (Number(node.data.mastery) >= MASTERY_MAX) {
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

    // Active Skills werden nie automatisch zurÃ¼ckgesetzt.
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
    if (['header', 'externalLink'].includes(dependentNode?.type)) {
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
// `--sk-overlay-border` ist auch im â€žweichenâ€œ Stil gesetzt (transparent),
// damit beide Varianten exakt dieselbe Box-GrÃ¶ÃŸe haben.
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

  width: 360px;
  max-height: calc(100% - 48px);
  overflow-y: auto;
  overflow-x: hidden;
  padding: 20px;

  background: white;

  border: 2px solid var(--skill-detail-rarity-color);

  border-radius: 16px;

  box-shadow: var(--skill-detail-glow),
  0 8px 30px rgba(0, 0, 0, 0.15);

  color: #222;

  // Optionsblock im Header-Panel: theme-aware, sehr zurÃ¼ckhaltend.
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

    // Rich-Text-Editor an die Ã¼brigen Feld-Inputs angleichen (#2a2a2a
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
  flex-direction: column;
  gap: 8px;
}

// Zeile 1: Bild/Icon + Titel. Zeile 2: Badges links, Edit rechts.
.skill-detail-panel__header-main {
  display: flex;
  align-items: center;
  gap: 12px;
}

.skill-detail-panel__header-actions {
  display: flex;
  align-items: flex-start;
  justify-content: flex-end;
  gap: 12px;
}

.skill-detail-panel__heading {
  flex: 1;
  min-width: 0;
}

.skill-detail-panel__meta {
  flex: 1;
  min-width: 0;

  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;

  margin-top: 0;
}

.skill-detail-panel__rarity-chip,
.skill-detail-panel__state-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;

  height: 20px;
  padding: 0 7px;

  border-radius: 999px;

  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.06em;
  line-height: 1;
  text-transform: uppercase;
  white-space: nowrap;
}

.skill-detail-panel__rarity-chip {
  // Rarity-Text behÃ¤lt immer seine Rarity-Farbe â€“ auch bei "mastered",
  // wo Rahmen/Glow des Panels auf Gold wechseln.
  color: var(--skill-detail-rarity-label-color, var(--skill-detail-rarity-color));

  border: 1px solid currentColor;
  background: transparent;

  text-shadow: var(--skill-detail-rarity-label-glow, var(--skill-detail-glow));
}

// Edit-Modus: Chips sind MenÃ¼-Anker (Seltenheit / Status).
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

// Farbpunkte im Seltenheits-MenÃ¼ (gleiche Palette wie die Nodes).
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
    --skill-detail-state-color: #0369a1;
    --skill-detail-state-bg: rgba(3, 105, 161, 0.1);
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

// FOKUS-BADGE IM MENÃœ: gleiche Optik wie am Skill-Node (Pille mit
// Ziel-Icon + Anzeige-Stufe). Farbe folgt dem gespeicherten Wert:
// 3 = PrimÃ¤rer Fokus, 2 = SekundÃ¤r, 1 = Beobachten, 0 = aus.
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
    --skill-detail-state-color: #7dd3fc;
    --skill-detail-state-bg: rgba(125, 211, 252, 0.12);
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

.skill-export-option {
  margin-top: 8px;
}

.skill-export-option__hint {
  margin: 2px 0 0 32px;

  font-size: 11px;
  line-height: 1.3;

  opacity: 0.55;
}

.skill-detail-panel__icon-image-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

// Icon-Feld: genau eine Icon-Breite, ein Graphem (Helper im Script).
.skill-detail-panel__icon-image-row .skill-detail-panel__icon-input {
  flex: 0 0 44px;

  width: 44px;
  min-width: 44px;

  padding: 6px 4px;

  font-size: 20px;
  line-height: 1;

  text-align: center;
}

.skill-detail-panel__image-btn {
  flex: 0 0 36px;

  width: 36px;
  height: 36px;
  min-width: 36px;
  padding: 0;

  border: 1px solid rgba(127, 127, 127, 0.35);
  border-radius: 8px;

  background: rgba(0, 0, 0, 0.06);

  overflow: hidden;
}

.skill-detail-panel__image-btn--empty {
  border-style: dashed;
}

.skill-detail-panel__image-thumb {
  display: block;

  width: 100%;
  height: 100%;

  object-fit: cover;
}

.skill-detail-panel__image-menu {
  min-width: 280px;
}

.skill-detail-panel__image-menu-body {
  display: flex;
  flex-direction: column;
  gap: 8px;

  padding: 10px;
}

.skill-detail-panel__image-menu-row {
  display: flex;
  align-items: center;
  gap: 6px;

  input {
    flex: 1 1 180px;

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

  // Rich-Text-Editor wie die Ã¼brigen Feld-Inputs aussehen lassen.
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

  // DÃ¼nner Ein-/Ausklapp-Chevron ganz links.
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

// Mobil liegt die linke Toolbar Ã¼ber die volle Breite â†’ rechte Karte unten rechts.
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

// Mobile BearbeitungsmenÃ¼: nur auf schmalen Screens sichtbar.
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
    .skill-tree-toolbar__select {
      flex: 1 1 0;
      width: auto;
      min-width: 0 !important;
      max-width: 200px;
    }

    .skill-tree-toolbar__icon-btn,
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

    .skill-tree-toolbar__mode-stack .skill-tree-toolbar__icon-btn {
      width: 32px !important;
      height: 32px !important;
      min-height: 32px !important;
    }

    // Playlist wandert ins 3-Punkte-MenÃ¼.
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
// Library, Ansicht/Bearbeiten und Settings teilen sich dieselbe Optik:
// quadratisch, sanfter Rand, gleiche Icon-GrÃ¶ÃŸe.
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

  // PrimÃ¤raktion (z. B. â€ž+â€œ): gleiche Optik wie der Layout-Button.
  &.skill-tree-toolbar__icon-btn--accent {
    background: #7c3aed !important;
    color: #ffffff !important;

    border-color: #6d28d9;

    &:hover {
      background: #6d28d9 !important;
    }
  }
}

// EDIT-MODUS: Drawer-SchaltflÃ¤che (Subtree-Drag) unter Auge/Stift
.skill-tree-toolbar__mode-stack {
  position: relative;

  display: inline-flex;
}

// Desktop: Wrapper verhÃ¤lt sich unsichtbar, die Kinder bleiben direkt in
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

  background: #f5f5f5 !important;
  color: #374151 !important;

  border: 1px solid #d1d5db;
  border-radius: 0 0 10px 10px;

  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.25);

  &:hover {
    background: #ececec !important;
  }

  &--active {
    background: #7c3aed !important;
    color: #ffffff !important;

    border-color: #6d28d9;
  }
}

body.body--dark .skill-tree-toolbar .skill-tree-toolbar__subtree-btn {
  background: #2a2a2a !important;
  color: #f0f0f0 !important;

  border-color: #3f3f3f;

  &:hover {
    background: #333333 !important;
  }

  &--active {
    background: #7c3aed !important;
    color: #ffffff !important;

    border-color: #6d28d9;
  }
}

// AUSWAHLMODUS: Drawer-SchaltflÃ¤che unter dem Auswahl-Button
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

  background: #7c3aed !important;
  color: #ffffff !important;

  border: 1px solid #6d28d9;
  border-radius: 0 0 10px 10px;

  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.25);

  animation: skill-toolbar-drawer-in 0.16s ease-out;

  &:hover {
    background: #6d28d9 !important;
  }

  // Ohne Verbindungen in der Auswahl: sichtbar, aber gedimmt.
  &.skill-tree-toolbar__bulk-btn--empty {
    background: rgba(124, 58, 237, 0.38) !important;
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

// Aktionen im Edit-Modus: eingefÃ¤rbt wie zuvor, aber als QBtn mit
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
  // BildschirmgrÃ¶ÃŸe: auÃŸerhalb des Canvas, daher direkt die ZielgrÃ¶ÃŸe.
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

// Die Bubble liegt auÃŸerhalb des Canvas und erbt keine Textfarbe.
body.body--dark .skill-edge-bubble__btn {
  color: #f0f0f0 !important;
}

// Linien-Vorschau im Kanten-MenÃ¼: zeigt die Strichart, nicht die Farbe.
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

// HINZUFÃœGEN-MENÃœ
.skill-add-menu {
  padding: 4px 0;
}

.skill-add-menu__header {
  min-height: 40px;
}

// SKILLTREE-MENÃœ
.skill-tree-menu__toolbar {
  display: flex;
  gap: 4px;

  padding: 8px;
}

.skill-tree-menu__toolbar-btn {
  flex: 1;
  justify-content: flex-start;

  font-size: 13px;

  // Reine Icon-Buttons (z. B. â€žGroÃŸe Verwaltungsansicht") nicht
  // mitwachsen lassen und das Icon zentrieren â€“ sonst wirkt der runde
  // Button breitgezogen.
  &--icon {
    flex: 0 0 auto;

    justify-content: center;
  }
}

.skill-tree-menu__body {
  width: var(--skill-tree-menu-width, 320px);
  max-height: min(55vh, 520px);

  padding: 12px;

  // Der MenÃ¼-Inhalt scrollt in der Section, nicht das ganze QMenu.
  // Dadurch bleibt der "Skills"-Header bei offener Skilltrees-Section
  // sichtbar.
  overflow-y: auto;
}

// Chevron oben rechts: doppelte Breite, auf kleinen Screens begrenzt.
// Breite lÃ¤uft Ã¼ber eine Variable, weil das QMenu im Portal kein Scope-Attribut
// trÃ¤gt â€“ ein verschachtelter Scoped-Selektor (`--wide .__body`) greift dort
// nicht und lieÃŸ den Inhalt bisher auf 320 px stehen.
:global(.skill-tree-menu) {
  --skill-tree-menu-width: 320px;
}

:global(.skill-tree-menu--wide) {
  --skill-tree-menu-width: min(640px, 96vw);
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

// Mobile: Playlist als Dialog (statt MenÃ¼ am Toolbar-Button).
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

.skill-tree-menu__expansion {
  :deep(.q-item) {
    min-height: 38px;
    padding: 0 4px;
  }

  :deep(.q-item__label) {
    font-size: 13px;
  }

  :deep(.q-item__label--caption) {
    font-size: 11px;
    opacity: 0.6;
  }

  :deep(.q-expansion-item__content) {
    padding-top: 2px;
  }
}

// Kopf der Skills-Section: nur der Sprung-Button; der Toggle-Chevron
// kommt von Quasar selbst und sitzt dadurch rechts wie bei den anderen
// Sections.
.skill-tree-menu__skills-head {
  flex: 0 0 auto;

  display: flex;
  flex-direction: row;
  align-items: center;

  // Quasar-Side-Sections stapeln ihre Kinder (column) â€“ hier nur eine
  // Zeile und kein zusÃ¤tzliches rechtes Padding (der Chevron folgt).
  padding: 0;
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
// fÃ¼r Checkbox und Tree-Auswahl klickbar.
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

// Badges fÃ¼r Main-/Sub-Tree-Rollen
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

// Sub-Tree-Verwaltung im MenÃ¼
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
  margin-top: 8px;
  padding-top: 8px;

  border-top: 1px solid rgba(127, 127, 127, 0.25);
}

// SETTINGS
.skill-tree-settings {
  position: relative;
}

// QMenu wird in ein Portal gerendert: Der MenÃ¼-Root trÃ¤gt kein
// Scope-Attribut, deshalb :global.
:global(.skill-tree-settings__menu) {
  width: 340px;
  max-width: calc(100vw - 24px);

  background: white;
  border: 1px solid #ddd;
  border-radius: 12px;

  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);

  color: #222;
}

.skill-tree-settings__list {
  max-height: min(75vh, 720px);
  overflow-y: auto;
}

.skill-tree-settings__title {
  padding-top: 12px;

  font-size: 14px;
  font-weight: 700;
}

.skill-tree-settings__section {
  padding: 6px 0 10px;
}

.skill-tree-settings__field {
  padding: 6px 16px 12px;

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

.skill-tree-settings__select {
  width: 100%;

  font-size: 13px;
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

// Verbindungs-Vorschau im Select (gleiche Linien wie im KantenmenÃ¼).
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

// DARK MODE: Toolbar + Settings-MenÃ¼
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

  &.skill-tree-toolbar__icon-btn--accent {
    background: #7c3aed !important;
    color: #ffffff !important;

    border-color: #6d28d9;

    &:hover {
      background: #6d28d9 !important;
    }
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

:global(body.body--dark .skill-tree-settings__menu) {
  background: #1f1f1f;
  border-color: #3a3a3a;

  color: #f0f0f0;

  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55);
}

// Zwei Sections (Skilltrees/Skills) kÃ¶nnen hÃ¶her werden als der Viewport.
:global(.skill-tree-menu) {
  max-height: min(82vh, 760px);
  overflow-y: auto;
}

// Das Q-MenÃ¼ der Skilltree-Verwaltung nutzt Quasars Dark-Theme (Schwarz).
// FÃ¼r eine einheitliche Optik an Toolbar/Settings angleichen.
// Als :global, weil QMenu in ein Portal gerendert wird und dort kein
// Scope-Attribut trÃ¤gt.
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

// Gemeinsame TextblÃ¶cke (Beschreibung + Notiz) â€“ eigene Komponente.
.skill-detail-panel__description-area {
  margin-top: 20px;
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

.skill-detail-panel__mastery-controls {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 4px;
  margin-top: 6px;
}

// Stufen-Modus: fÃ¼nf diskrete Meilensteine statt eines Dauerbalkens.
.skill-detail-panel__level-track {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 3px;
}

.skill-detail-panel__level-segment {
  height: 7px;

  border-radius: var(--skill-node-mastery-radius);

  background: rgba(0, 0, 0, 0.15);

  transition: background 0.25s ease, box-shadow 0.25s ease;
}

.skill-detail-panel__level-segment--filled {
  background: linear-gradient(
    90deg,
    var(--skill-detail-rarity-color),
    color-mix(in srgb, var(--skill-detail-rarity-color) 70%, white)
  );

  box-shadow: 0 0 4px var(--skill-detail-rarity-color);
}

// Level 5 ist der Meister-Abschluss und bleibt gold.
.skill-detail-panel__level-segment--gold {
  background: linear-gradient(90deg, #d9a441, #f6c453) !important;
  box-shadow: 0 0 6px rgba(246, 196, 83, 0.65) !important;
}

// XP-Variante (Wissen): gleiche Geometrie, eigene Farbe.
.skill-detail-panel__mastery-bar--xp .skill-detail-panel__mastery-progress {
  background: linear-gradient(90deg, #0284c7, #67e8f9);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.5),
  0 0 4px rgba(56, 189, 248, 0.55);
}

.skill-detail-panel__level-track--xp
.skill-detail-panel__level-segment--filled {
  background: linear-gradient(90deg, #0284c7, #67e8f9);
  box-shadow: 0 0 4px rgba(56, 189, 248, 0.6);
}

.skill-detail-panel__level-track--xp
.skill-detail-panel__level-segment--max {
  background: linear-gradient(90deg, #0ea5e9, #a5f3fc) !important;
  box-shadow: 0 0 8px rgba(103, 232, 249, 0.75) !important;
}

.skill-detail-panel__level-caption {
  margin-top: 4px;

  font-size: 11px;
  text-align: center;

  opacity: 0.65;
}

.skill-detail-panel__level-progress {
  margin-top: 8px;
}

.skill-detail-panel__level-jump {
  min-height: 32px;
  padding: 0 8px;

  font-size: 11px;
  font-weight: 600;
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
  min-height: 0;
}

// Trennlinie zwischen fixem Header und Scrollbereich: nur im mobilen
// Sheet (Android/Small Screen), auf Desktop bleibt sie unsichtbar.
.skill-detail-panel__mobile-separator {
  display: none;
}

// MOBILE LAYOUT
@media (max-width: 600px) {
  .skill-detail-panel__mobile-separator {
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

// Kompaktes Menu hinter dem Zahnrad (je ein Select fÃ¼r Mastery bzw. XP).
.skill-progress-menu {
  min-width: 220px;
  max-width: min(280px, 90vw);
}

.skill-progress-menu__body {
  padding: 12px 12px 4px;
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

.skill-detail-panel__mastery-slider {
  margin: 4px 0 8px;

  // Quasar fÃ¤rbt Track, Selection und Thumb Ã¼ber --q-primary.
  // Mastery nutzt die Rarity-/Segmentfarbe, XP das Hellblau der XP-Striche.
  &--mastery {
    --q-primary: var(--skill-detail-rarity-color, #7c3aed);
  }

  &--xp {
    --q-primary: #38bdf8;
  }
}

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

  transition: width 0.45s cubic-bezier(0.2, 0.9, 0.3, 1.25);
}

/* Kurzer Schub beim Hochgehen (Tracking): Balken wÃ¤chst nach und federt. */
.skill-detail-panel__mastery-bar--bump {
  animation: skill-detail-bar-bump 560ms cubic-bezier(0.2, 0.8, 0.3, 1);
}

@keyframes skill-detail-bar-bump {
  0% {
    transform: scaleY(1);
    box-shadow: none;
  }

  28% {
    transform: scaleY(1.5);
    box-shadow: 0 0 10px var(--skill-detail-rarity-color);
  }

  62% {
    transform: scaleY(0.92);
  }

  100% {
    transform: scaleY(1);
    box-shadow: none;
  }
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
