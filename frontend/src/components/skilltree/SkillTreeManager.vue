<template>
  <div
    class="skill-tree-manager"
    :class="[
      `skill-tree-manager--${variant}`,
      {'skill-tree-manager--drag-unlocked': dragUnlocked}
    ]"
  >
    <!-- TOOLBAR: Titel links, Filter mittig, Aktionen rechts -->
    <div class="skill-tree-manager__toolbar">
      <div class="skill-tree-manager__title">
        <template v-if="variant !== 'menu'">
          <slot name="title">Skilltrees</slot>
        </template>
      </div>

      <BtnTabs
        v-model="categoryFilter"
        :options="filterOptions"
        design="d"
        class="skill-tree-manager__filter"
      />

      <div class="skill-tree-manager__toolbar-actions">
        <q-btn
          class="toolbar-btn"
          flat
          dense
          round
          :icon="hasPins ? 'mdi-pin' : 'mdi-sort-variant'"
          :aria-label="`Sortierung: ${sortLabel}`"
        >
          <q-tooltip>Sortierung: {{ sortLabel }}</q-tooltip>

          <q-menu>
            <q-list dense style="min-width: 180px">
              <q-item
                v-for="option in sortOptions"
                :key="`sort-${option.value}`"
                clickable
                v-close-popup
                @click="setSkillTreeSort(option.value)"
              >
                <q-item-section avatar>
                  <q-icon
                    :name="sortMode === option.value
                      ? 'mdi-check'
                      : 'mdi-sort-variant'"
                    size="16px"
                  />
                </q-item-section>
                <q-item-section>{{ option.label }}</q-item-section>
              </q-item>
            </q-list>
          </q-menu>
        </q-btn>

        <q-btn
          class="toolbar-btn"
          flat
          dense
          round
          :class="{ 'text-primary': dragUnlocked }"
          :icon="dragUnlocked
            ? 'mdi-lock-open-variant-outline'
            : 'mdi-lock-outline'"
          :aria-pressed="dragUnlocked"
          :aria-label="dragUnlocked
            ? 'Reihenfolge sperren'
            : 'Reihenfolge bearbeiten'"
          @click="dragUnlocked = !dragUnlocked"
        >
          <q-tooltip>
            {{ dragUnlocked ? 'Reihenfolge sperren' : 'Reihenfolge bearbeiten' }}
          </q-tooltip>
        </q-btn>

        <!-- Anlegen ist immer sichtbar (unabhängig vom Drag-Lock). -->
        <q-btn
          class="toolbar-btn"
          flat
          dense
          round
          icon="mdi-plus"
          color="primary"
          aria-label="Neuen Skilltree anlegen"
          @click="openCreateDialog"
        >
          <q-tooltip>Neuen Skilltree anlegen</q-tooltip>
        </q-btn>
      </div>
    </div>

    <q-separator class="skill-tree-manager__separator" />

    <!-- LISTE (scrollt innerlich, damit „Anlegen“ sichtbar bleibt) -->
    <div class="skill-tree-manager__list-card">
      <VueDraggable
        v-model="visibleTrees"
        :animation="150"
        :disabled="!dragUnlocked"
        handle=".skill-tree-manager__drag"
        filter=".no-drag"
        :prevent-on-filter="false"
        :empty-insert-threshold="4"
        force-fallback
        fallback-on-body
        ghost-class="skill-tree-manager__drag-ghost"
        class="skill-tree-manager__list"
        :class="{'skill-tree-manager__list--drag': dragUnlocked}"
        @end="settings.saveStore()"
      >
        <div
          v-for="tree in visibleTrees"
          :key="tree.id"
          class="skill-tree-manager__row"
          :class="{
            'skill-tree-manager__row--hidden': isHidden(tree.id),
            'skill-tree-manager__row--active': tree.id === activeTreeId,
            'skill-tree-manager__row--clickable': rowSelectEnabled
          }"
          :role="rowSelectEnabled ? 'button' : undefined"
          :tabindex="rowSelectEnabled ? 0 : undefined"
          :aria-label="rowSelectEnabled ? `${tree.title} laden` : undefined"
          :style="recentHighlightStyle(tree.id)"
          @click="handleRowClick(tree.id)"
          @keydown.enter.prevent="handleRowClick(tree.id)"
          @keydown.space.prevent="handleRowClick(tree.id)"
        >
          <span
            v-if="dragUnlocked"
            class="skill-tree-manager__drag"
            @click.stop.prevent
          >
            <q-icon
              name="mdi-drag-vertical"
              size="16px"
            />
          </span>

          <q-checkbox
            v-if="props.visibilityControls && dragUnlocked"
            class="no-drag"
            :model-value="!isHidden(tree.id)"
            dense
            :aria-label="`${tree.title} ${isHidden(tree.id) ? 'einblenden' : 'ausblenden'}`"
            @click.stop
            @update:model-value="setVisible(tree.id, $event)"
          >
            <q-tooltip>
              {{ isHidden(tree.id)
                ? 'In der Ansicht einblenden'
                : 'In der Ansicht ausblenden (beim Bearbeiten sichtbar)' }}
            </q-tooltip>
          </q-checkbox>

          <span
            v-if="usageOf(tree.id).isMain"
            class="skill-tree-manager__badge"
            :title="`Enthält ${usageOf(tree.id).subtreeCount} Sub-Trees`"
          >
            {{ usageOf(tree.id).subtreeCount }} Sub
          </span>

          <div class="skill-tree-manager__name-block">
            <button
              type="button"
              class="skill-tree-manager__name"
              :title="`${tree.title} laden`"
              :tabindex="rowSelectEnabled ? -1 : undefined"
              @click.stop="emit('select', tree.id)"
            >
              {{ tree.title }}
            </button>
          </div>

          <q-badge
            v-if="treePointBadges[tree.id]"
            class="skill-tree-manager__stat"
            rounded
            outline
            color="primary"
          >
            {{ treePointBadges[tree.id].label }}
            {{ treePointBadges[tree.id].points }}
          </q-badge>

          <span
            v-if="usageOf(tree.id).isSubtree"
            class="skill-tree-manager__badge skill-tree-manager__badge--sub"
            :title="`Wird in ${usageOf(tree.id).parents.length} Main-Tree(s) verwendet`"
          >
            Sub
          </span>

          <q-btn
            v-if="!dragUnlocked"
            class="toolbar-btn skill-tree-manager__pin no-drag"
            :class="{
              'skill-tree-manager__pin--off': !isPinned(tree.id)
            }"
            flat
            round
            dense
            :icon="isPinned(tree.id) ? 'mdi-pin' : 'mdi-pin-outline'"
            :color="isPinned(tree.id) ? 'primary' : undefined"
            :aria-label="isPinned(tree.id)
              ? `${tree.title} nicht mehr anpinnen`
              : `${tree.title} anpinnen`"
            :aria-pressed="isPinned(tree.id)"
            @click.stop="togglePin(tree.id)"
          >
            <q-tooltip>
              {{ isPinned(tree.id) ? 'Pin lösen' : 'Anpinnen' }}
            </q-tooltip>
          </q-btn>

          <q-btn
            v-if="dragUnlocked"
            flat
            round
            dense
            icon="mdi-pencil-outline"
            class="toolbar-btn no-drag"
            :aria-label="`${tree.title} bearbeiten`"
            @click.stop="openRename(tree.id)"
          >
            <q-tooltip>Bearbeiten</q-tooltip>
          </q-btn>
        </div>
      </VueDraggable>

      <div
        v-if="orderedTrees.length === 0"
        class="skill-tree-manager__empty"
      >
        Noch kein Skilltree.
      </div>

      <div
        v-else-if="displayedTrees.length === 0"
        class="skill-tree-manager__empty"
      >
        Keine Klassen-Trees.
      </div>

      <div
        v-else-if="props.hideInactive && visibleTrees.length === 0"
        class="skill-tree-manager__empty"
      >
        Keine aktiven Trees.
      </div>

      <!-- Inaktive: Chevron am Listenende, standardmäßig eingeklappt. -->
      <q-btn
        v-if="props.hideInactive && inactiveCount > 0 && visibleTrees.length > 0"
        class="skill-tree-manager__inactive-toggle"
        flat
        dense
        no-caps
        :icon="showInactive ? 'mdi-chevron-up' : 'mdi-chevron-down'"
        :aria-expanded="showInactive"
        :aria-label="showInactive
          ? 'Inaktive Trees ausblenden'
          : `Inaktive Trees anzeigen (${inactiveCount})`"
        @click="showInactive = !showInactive"
      >
        <q-tooltip>
          {{ showInactive
            ? 'Inaktive Trees ausblenden'
            : `Inaktive Trees anzeigen (${inactiveCount})` }}
        </q-tooltip>
      </q-btn>

      <div
        v-if="props.hideInactive && inactiveCount > 0 &&
          (showInactive || visibleTrees.length === 0)"
        class="skill-tree-manager__inactive-list"
      >
        <div
          v-for="tree in inactiveTrees"
          :key="`inactive-${tree.id}`"
          class="skill-tree-manager__row skill-tree-manager__row--hidden"
        >
          <q-checkbox
            v-if="props.visibilityControls && dragUnlocked"
            class="no-drag"
            :model-value="false"
            dense
            :aria-label="`${tree.title} einblenden`"
            @click.stop
            @update:model-value="setVisible(tree.id, true)"
          />

          <button
            type="button"
            class="skill-tree-manager__name"
            :title="`${tree.title} laden`"
            @click="emit('select', tree.id)"
          >
            {{ tree.title }}
          </button>
        </div>
      </div>
    </div>

    <q-separator class="skill-tree-manager__separator" />

    <slot name="extra" />

    <!-- NEUER SKILLTREE: Name zuerst, dann Vorlage + Vorschau. -->
    <DialogShell
      v-model="showCreateDialog"
      title="Neuer Skilltree"
      :width="420"
    >
      <div class="skill-tree-manager__create-dialog">
        <q-input
          v-model="newTitle"
          class="skill-tree-manager__title-input"
          dense
          outlined
          autofocus
          label="Name"
          placeholder="Neuer Skilltree"
          @keyup.enter="submitCreate"
        />

        <q-input
          v-model="templateSearch"
          dense
          outlined
          clearable
          label="Vorlage suchen"
          class="skill-tree-manager__template-search"
        >
          <template #prepend>
            <q-icon name="mdi-magnify" size="18px" />
          </template>
        </q-input>

        <div class="skill-tree-manager__template-list">
          <div
            v-for="group in templateGroups"
            :key="group.key"
            class="skill-tree-manager__template-group"
          >
            <div class="skill-tree-manager__template-group-title">
              {{ group.title }}
            </div>

            <button
              v-for="option in group.options"
              :key="option.value"
              type="button"
              class="skill-tree-manager__template-row"
              :class="{
                'skill-tree-manager__template-row--active':
                  newTemplate === option.value
              }"
              :aria-pressed="newTemplate === option.value"
              @click="newTemplate = option.value"
            >
              <q-icon :name="option.icon" size="16px" />

              <span class="skill-tree-manager__template-label">
                {{ option.label }}
              </span>

              <span class="skill-tree-manager__template-desc">
                {{ option.description }}
              </span>

              <q-icon
                v-if="newTemplate === option.value"
                name="mdi-check"
                size="15px"
                class="skill-tree-manager__template-check"
              />
            </button>
          </div>

          <div
            v-if="templateGroups.length === 0"
            class="skill-tree-manager__template-empty"
          >
            Keine Vorlage gefunden.
          </div>
        </div>

        <SkillTreeTemplatePreview
          :template-id="newTemplate"
          class="skill-tree-manager__template-preview"
        />
      </div>

      <template #actions>
        <q-btn
          class="toolbar-btn"
          flat
          no-caps
          icon="mdi-folder-edit-outline"
          label="Vorlagen"
          @click="openManageTemplates"
        />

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
          :disable="!newTitle.trim()"
          @click="submitCreate"
        />
      </template>
    </DialogShell>

    <!-- EIGENE VORLAGEN VERWALTEN -->
    <DialogShell
      v-model="showManageTemplatesDialog"
      title="Eigene Vorlagen"
      :width="480"
    >
      <div class="skill-tree-manager__template-manage">
        <input
          ref="templateImportInput"
          type="file"
          accept="application/json,.json"
          class="skill-tree-manager__import-input"
          @change="handleTemplateImportFile"
        >

        <div
          v-if="userTemplates.length === 0"
          class="skill-tree-manager__template-empty"
        >
          Noch keine eigenen Vorlagen. Speichere einen Tree über
          „Bearbeiten → Als Vorlage“.
        </div>

        <div
          v-for="template in userTemplates"
          :key="template.id"
          class="skill-tree-manager__template-manage-row"
        >
          <template v-if="renamingTemplateId === template.id">
            <q-input
              v-model="renameTemplateDraft"
              dense
              outlined
              autofocus
              class="skill-tree-manager__template-rename-input"
              @keyup.enter="commitTemplateRename"
            />

            <q-btn
              class="toolbar-btn"
              flat
              dense
              round
              icon="mdi-check"
              aria-label="Umbenennen speichern"
              @click="commitTemplateRename"
            />

            <q-btn
              class="toolbar-btn"
              flat
              dense
              round
              icon="mdi-close"
              aria-label="Umbenennen abbrechen"
              @click="cancelTemplateRename"
            />
          </template>

          <template v-else>
            <div class="skill-tree-manager__template-manage-text">
              <div class="skill-tree-manager__template-manage-title">
                {{ template.title }}
              </div>

              <div class="skill-tree-manager__template-manage-meta">
                {{ template.nodeCount }} Nodes · v{{ template.version }} ·
                {{ formatTemplateDate(template.createdAt) }}
              </div>
            </div>

            <q-btn
              class="toolbar-btn"
              flat
              dense
              round
              icon="mdi-pencil-outline"
              aria-label="Vorlage umbenennen"
              @click="startTemplateRename(template)"
            />

            <q-btn
              class="toolbar-btn"
              flat
              dense
              round
              icon="mdi-download-outline"
              aria-label="Vorlage als JSON exportieren"
              @click="exportTemplate(template)"
            />

            <q-btn
              class="toolbar-btn"
              flat
              dense
              round
              icon="mdi-delete-outline"
              color="negative"
              aria-label="Vorlage löschen"
              @click="requestTemplateDelete(template)"
            />
          </template>
        </div>
      </div>

      <template #actions>
        <q-btn
          class="toolbar-btn"
          flat
          no-caps
          icon="mdi-upload-outline"
          label="Importieren"
          @click="triggerTemplateImport"
        />

        <q-space />

        <q-btn
          class="toolbar-btn"
          flat
          no-caps
          label="Schließen"
          v-close-popup
        />
      </template>
    </DialogShell>

    <ConfirmDialog
      :visible="showTemplateDeleteConfirm"
      ok-label="Vorlage löschen"
      @update:visible="showTemplateDeleteConfirm = false"
      @onCloseEvent="cancelTemplateDelete"
      @onOkEvent="confirmTemplateDelete"
    >
      <div class="q-pa-md">
        <div class="text-subtitle1 text-weight-bold q-mb-sm">
          Vorlage löschen?
        </div>

        <div>
          Die Vorlage wird aus der Liste entfernt. Bereits angelegte Trees
          bleiben unverändert.
        </div>
      </div>
    </ConfirmDialog>

    <!-- UMBENENNEN / CHARAKTERWERT -->
    <q-dialog v-model="showRenameDialog">
      <q-card style="width: min(400px, 92vw)">
        <q-card-section class="row items-center justify-between">
          <div class="text-subtitle1 text-weight-bold">
            Skilltree bearbeiten
          </div>

          <q-btn
            class="toolbar-btn"
            flat
            round
            dense
            icon="close"
            aria-label="Dialog schließen"
            @click="closeRename"
          />
        </q-card-section>

        <q-card-section class="q-gutter-y-md">
          <q-input
            v-model="renameTitle"
            dense
            outlined
            label="Name"
            maxlength="80"
            autofocus
            @keyup.enter="saveRename"
          />

          <div>
            <q-input
              v-model="renameIdDraft"
              dense
              outlined
              label="ID (Tag)"
              maxlength="80"
              :disable="isSeedSkillTreeId(renameId)"
              @keyup.enter="saveRename"
            />

            <div class="skill-tree-manager__hint-block">
              <template v-if="isSeedSkillTreeId(renameId)">
                Seed-ID: bleibt fest, weil Seeds aus dem Code geladen werden.
                Nur der Anzeigename ist änderbar.
              </template>
              <template v-else>
                Technische ID (Storage-Key). Ändern migriert den Tree samt
                Design, Punkten, Pins, Fokus, Sub-Tree- und eingebetteten
                Verweisen. Alte Exporte/Links mit der alten ID greifen danach
                nicht mehr.
              </template>
            </div>
          </div>

          <div>
            <q-select
              :model-value="pointStatOf(renameId)"
              :options="pointStatOptions"
              emit-value
              map-options
              dense
              outlined
              options-dense
              label="Charakterwert"
              @update:model-value="setPointStat(renameId, $event)"
            />

            <div class="skill-tree-manager__hint-block">
              Leitwert für alle Skills dieses Trees. Einzelne Skills können
              ihn im Detail-Panel übersteuern.
            </div>
          </div>

          <div>
            <q-toggle
              :model-value="isClassTree(renameId)"
              :disable="hasClassNode(renameId)"
              label="Als Klassentree markieren"
              @update:model-value="setClassTree(renameId, $event)"
            />

            <div class="skill-tree-manager__hint-block">
              {{ hasClassNode(renameId)
                ? 'Automatisch Klassen-Tree: Der Tree enthält mindestens einen Class-Node.'
                : 'Ohne Class-Node gilt der Tree nur über diese Markierung als Klasse.' }}
            </div>
          </div>

          <div
            v-if="renameError"
            class="text-negative text-caption"
          >
            {{ renameError }}
          </div>
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            class="toolbar-btn q-mr-auto"
            flat
            no-caps
            icon="mdi-content-save-outline"
            label="Als Vorlage"
            @click="saveAsTemplate"
          >
            <q-tooltip>Diesen Tree als wiederverwendbare Vorlage sichern</q-tooltip>
          </q-btn>

          <q-btn
            class="toolbar-btn"
            flat
            no-caps
            label="Abbrechen"
            @click="closeRename"
          />

          <q-btn
            unelevated
            color="primary"
            no-caps
            label="Speichern"
            :disable="!renameTitle.trim()"
            @click="saveRename"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </div>
</template>

<script setup>
import {computed, ref} from 'vue'
import {VueDraggable} from 'vue-draggable-plus'
import {Notify} from 'quasar'

import {buildSkillTreeCatalog} from '@/data/skilltree/catalog'
import SkillTreeTemplatePreview from '@/components/skilltree/SkillTreeTemplatePreview.vue'
import DialogShell from '@/components/dialog/DialogShell.vue'
import ConfirmDialog from '@/components/dialog/ConfirmDialog.vue'
import BtnTabs from '@/components/button/BtnTabs.vue'
import {
  CHARACTER_POINT_NONE,
  CHARACTER_POINT_STATS,
  CHARACTER_POINT_STAT_IDS,
  characterPointShort,
  resolveCharacterPointStat
} from '@/data/profile/characterPoints'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {
  buildUserTemplateExport,
  deleteUserTemplate,
  importUserTemplate,
  listSkillTreeTemplateOptions,
  listUserTemplates,
  renameUserTemplate,
  saveTreeAsUserTemplate
} from '@/services/skilltree/skillTreeTemplates'
import {createSkillTree} from '@/services/skilltree/createSkillTree'
import {
  isSeedSkillTreeId,
  normalizeSkillTreeId,
  renameSkillTreeId
} from '@/services/skilltree/renameSkillTreeId'
import {calculateTreeCharacterPoints} from '@/utils/skilltree/skillPoints'
import {normalizeMasteryMax} from '@/utils/skilltree/skillProgress'
import {useStoreConfig} from '@/stores/storeConfig'

const props = defineProps({
  // menu = kompakt im q-menu, page = große Verwaltungsansicht
  variant: {
    type: String,
    default: 'menu',
    validator: value => ['menu', 'page'].includes(value)
  },

  // Ganze Zeile lädt den Tree (Select-Liste). Buttons/Checkboxen stoppen
  // die Propagation selbst.
  rowClickable: {
    type: Boolean,
    default: false
  },

  // Inaktive (ausgeblendete) Trees standardmäßig aus der Liste nehmen.
  hideInactive: {
    type: Boolean,
    default: true
  },

  // Sichtbarkeits-Checkboxen pro Zeile (nur im Edit-Modus sichtbar).
  visibilityControls: {
    type: Boolean,
    default: true
  }
})

const emit = defineEmits(['select', 'created'])

const settings = useSkillTreeSettingsStore()
const skillTreeStore = useSkillTreeStore()
const configStore = useStoreConfig()

// Reihenfolge: gesperrt (Default) = feste Ordnung, entsperrt = Drag.
// Gerätespezifisch in hgc-config, damit auch das Menü (Resize/Chevron)
// denselben Zustand liest.
const dragUnlocked = computed({
  get: () => configStore.settings.skillTreeDragUnlocked === true,
  set: value => {
    configStore.settings.skillTreeDragUnlocked = value === true
    void configStore.saveStore?.()
  }
})

// Inaktive Trees: eingeklappt (Default), Chevron am Listenende öffnet sie.
const showInactive = ref(false)

// Zeilen-Klick nur in der Select-Liste und nicht im Umsortier-Modus.
const rowSelectEnabled = computed(() => props.rowClickable && !dragUnlocked.value)

// Zweite Liste: alle Trees oder nur Klassen-Trees.
const categoryFilter = ref('all')
const filterOptions = [
  {label: 'Alle', value: 'all'},
  {label: 'Klassen', value: 'class'}
]

// Sortierung (Phase 2): Manuell bleibt die Basis-Reihenfolge.
const sortOptions = [
  {label: 'Manuell', value: 'manual'},
  {label: 'A–Z', value: 'name'},
  {label: 'Zuletzt benutzt', value: 'recent'},
  {label: 'Größe', value: 'size'}
]

const sortMode = computed(() => settings.skillTreeSort ?? 'manual')
const sortLabel = computed(
  () => sortOptions.find(option => option.value === sortMode.value)?.label
    ?? 'Manuell'
)

const pins = computed(() => settings.skillTreePins ?? [])
const hasPins = computed(() => pins.value.length > 0)

const catalog = computed(() => buildSkillTreeCatalog({
  customSkillTrees: settings.customSkillTrees ?? {},
  skillTreeTitles: settings.skillTreeTitles ?? {},
  skillTreeOrder: settings.skillTreeOrder ?? [],
  savedTreeIds: Object.keys(skillTreeStore.savedTrees?.trees ?? {})
}))

const activeTreeId = computed(() => settings.activeSkillTreeId)

const orderedTrees = computed({
  get: () => Object.entries(catalog.value).map(([id, tree]) => ({
    id,
    title: tree.title
  })),
  set: entries => {
    settings.skillTreeOrder = entries.map(entry => entry.id)
  }
})

function treeSkillCount(id) {
  return catalog.value[id]?.skills?.length ?? 0
}

function lastUsedStamp(id) {
  return Number(settings.skillTreeLastUsed?.[id]) || 0
}

// Pins immer oben, danach der gewählte Sortiermodus.
const sortedTrees = computed(() => {
  const list = orderedTrees.value.slice()
  const mode = sortMode.value

  if (mode === 'name') {
    list.sort((a, b) => a.title.localeCompare(
      b.title,
      'de',
      {sensitivity: 'base'}
    ))
  } else if (mode === 'recent') {
    list.sort((a, b) => lastUsedStamp(b.id) - lastUsedStamp(a.id))
  } else if (mode === 'size') {
    list.sort((a, b) => treeSkillCount(b.id) - treeSkillCount(a.id))
  }

  const pinned = new Set(pins.value)

  return [
    ...list.filter(tree => pinned.has(tree.id)),
    ...list.filter(tree => !pinned.has(tree.id))
  ]
})

// Anzeige/Filter: „Klassen“ zeigt nur markierte Trees. Beim Drag wird
// die sichtbare Reihenfolge als manuelle Ordnung übernommen.
function writeTreeOrder(subsetIds, entries) {
  if (settings.skillTreeSort !== 'manual') {
    settings.skillTreeSort = 'manual'
  }

  const current = orderedTrees.value

  if (subsetIds.size === 0) {
    return
  }

  if (subsetIds.size >= current.length) {
    settings.skillTreeOrder = entries.map(entry => entry.id)
    return
  }

  const positions = []

  current.forEach((tree, index) => {
    if (subsetIds.has(tree.id)) {
      positions.push(index)
    }
  })

  const next = [...current]

  positions.forEach((position, index) => {
    if (entries[index]) {
      next[position] = entries[index]
    }
  })

  settings.skillTreeOrder = next.map(tree => tree.id)
}

const displayedTrees = computed({
  get: () => categoryFilter.value === 'class'
    ? sortedTrees.value.filter(tree => isClassTree(tree.id))
    : sortedTrees.value,
  set: entries => {
    const current = categoryFilter.value === 'class'
      ? sortedTrees.value.filter(tree => isClassTree(tree.id))
      : sortedTrees.value

    writeTreeOrder(new Set(current.map(tree => tree.id)), entries)
  }
})

// Aktive Liste im Drag-Container (inaktive standardmäßig ausgeblendet).
// Im Bearbeiten-Modus (Lock offen) bleiben ausgeblendete Trees sichtbar,
// damit man sie wieder einblenden kann.
const visibleTrees = computed({
  get: () => (props.hideInactive && !dragUnlocked.value)
    ? displayedTrees.value.filter(tree => !isHidden(tree.id))
    : displayedTrees.value,
  set: entries => {
    const current = (props.hideInactive && !dragUnlocked.value)
      ? displayedTrees.value.filter(tree => !isHidden(tree.id))
      : displayedTrees.value

    writeTreeOrder(new Set(current.map(tree => tree.id)), entries)
  }
})

const inactiveTrees = computed(
  () => dragUnlocked.value
    ? []
    : displayedTrees.value.filter(tree => isHidden(tree.id))
)

const inactiveCount = computed(() => inactiveTrees.value.length)

function setSkillTreeSort(value) {
  settings.skillTreeSort = value
}

/**
 * „Zuletzt benutzt“: Die fünf obersten Einträge bekommen eine sehr sanfte
 * Secondary-Tönung, von 100 % auf 20 % der Basis-Deckkraft abgestuft.
 */
function recentHighlightStyle(treeId) {
  if (sortMode.value !== 'recent') {
    return null
  }

  const index = visibleTrees.value.findIndex(tree => tree.id === treeId)

  if (index < 0 || index >= 5) {
    return null
  }

  const alphas = [10, 8, 6, 4, 2]
  const tint = `color-mix(in srgb, var(--q-secondary) ${alphas[index]}%, transparent)`

  return {
    backgroundImage: `linear-gradient(90deg, ${tint}, ${tint})`
  }
}

function isPinned(id) {
  return pins.value.includes(id)
}

function togglePin(id) {
  const next = new Set(pins.value)

  if (next.has(id)) {
    next.delete(id)
  } else {
    next.add(id)
  }

  settings.skillTreePins = [...next]
}

/**
 * Klick auf die Zeile (Select-Liste). Während des Umsortierens bewusst
 * aus, damit ein Drag nicht versehentlich lädt.
 *
 * @param {string} id
 */
function handleRowClick(id) {
  if (!rowSelectEnabled.value) {
    return
  }

  emit('select', id)
}

const hiddenIds = computed(() => settings.hiddenSkillTrees ?? [])

function isHidden(id) {
  return hiddenIds.value.includes(id)
}

function setVisible(id, visible) {
  const currentlyVisible = !isHidden(id)

  if (visible === currentlyVisible) {
    return
  }

  const next = new Set(hiddenIds.value)

  if (visible) {
    next.delete(id)
  } else {
    if (next.size + 1 >= Object.keys(catalog.value).length) {
      Notify.create({
        type: 'info',
        message: 'Mindestens ein Skilltree muss sichtbar bleiben.',
        timeout: 2200
      })
      return
    }

    next.add(id)
  }

  settings.hiddenSkillTrees = [...next]

  // Aktiven Tree nicht auf einem versteckten Stand stehen lassen.
  if (!visible && settings.activeSkillTreeId === id) {
    const nextId = Object.keys(catalog.value).find(treeId => !next.has(treeId))

    if (nextId) {
      emit('select', nextId)
    }
  }
}

function usageOf(id) {
  return skillTreeStore.getTreeUsage(id)
}

const savedTrees = computed(() => skillTreeStore.savedTrees?.trees ?? {})

/**
 * Enthält der Tree mindestens einen Class-Node? Dann gilt er automatisch
 * als Klassen-Tree (unabhängig von der manuellen Markierung).
 *
 * @param {string} id
 * @returns {boolean}
 */
function hasClassNode(id) {
  const saved = savedTrees.value[id]?.nodes
  const nodes = Array.isArray(saved) && saved.length
    ? saved
    : (catalog.value[id]?.skills ?? [])

  return nodes.some(node => (node?.type ?? node?.data?.type) === 'class')
}

/**
 * Klassen-Trees erscheinen in der zweiten Liste des Toolbar-Selects.
 * Automatisch bei mindestens einem Class-Node; ohne Class-Node entscheidet
 * die manuelle Markierung (`skillTreeCategories[id]`), Seeds dürfen
 * zusätzlich `category: 'class'` tragen.
 *
 * @param {string} id
 * @returns {boolean}
 */
function isClassTree(id) {
  if (hasClassNode(id)) {
    return true
  }

  const override = settings.skillTreeCategories?.[id]

  if (override) {
    return override === 'class'
  }

  // Seeds dürfen sich selbst als Klasse markieren (`category: 'class'`).
  return catalog.value[id]?.category === 'class'
}

/**
 * Manuelle Markierung aus dem Bearbeiten-Dialog. Bei vorhandenem
 * Class-Node ist sie gesperrt (automatisch Klasse).
 *
 * @param {string} id
 * @param {boolean} enabled
 */
function setClassTree(id, enabled) {
  if (!id || hasClassNode(id)) {
    return
  }

  const next = {...(settings.skillTreeCategories ?? {})}

  next[id] = enabled ? 'class' : 'general'
  settings.skillTreeCategories = next

  // Auch außerhalb der SkillTree-Seite (Verwaltungsseite) persistieren.
  settings.saveStore()
}

const pointStatOptions = CHARACTER_POINT_STATS.map(stat => ({
  label: stat.label,
  value: stat.id
}))

function pointStatOf(treeId) {
  const value = settings.skillTreePointStats?.[treeId]

  return CHARACTER_POINT_STAT_IDS.includes(value)
    ? value
    : CHARACTER_POINT_NONE
}

/**
 * Charakterwert + Punktzahl eines Trees für das Badge.
 * Seeds ohne gespeicherten Stand werden als flache Nodes normalisiert.
 *
 * @param {string} treeId
 * @returns {{label: string, points: number}|null}
 */
function treePointValue(treeId) {
  const statId = settings.skillTreePointStats?.[treeId]

  if (!CHARACTER_POINT_STAT_IDS.includes(statId)) {
    return null
  }

  const saved = savedTrees.value[treeId]
  const tree = {
    ...(saved ?? {
      nodes: (catalog.value[treeId]?.skills ?? []).map(skill => ({
        type: ['skill', 'class', 'header', 'externalLink', 'text', 'content']
          .includes(skill.type)
          ? skill.type
          : 'skill',
        data: skill.data ?? skill
      }))
    }),
    masteryMax: normalizeMasteryMax(
      saved?.masteryMax ?? catalog.value[treeId]?.masteryMax
    )
  }
  const totals = calculateTreeCharacterPoints({
    tree,
    treeStat: statId,
    masteryDefaultDisplay: settings.skillProgressDefaultDisplay
  })
  const stat = resolveCharacterPointStat(statId)
  const label = stat ? characterPointShort(stat) : statId

  return {
    label,
    points: totals[statId] ?? 0
  }
}

// Badge-Werte einmal je Render berechnen, nicht drei Mal pro Zeile.
const treePointBadges = computed(() => {
  const result = {}

  for (const tree of orderedTrees.value) {
    result[tree.id] = treePointValue(tree.id)
  }

  return result
})

function setPointStat(treeId, value) {
  if (!treeId) {
    return
  }

  const next = {...(settings.skillTreePointStats ?? {})}

  if (value === CHARACTER_POINT_NONE) {
    delete next[treeId]
  } else if (CHARACTER_POINT_STAT_IDS.includes(value)) {
    next[treeId] = value
  } else {
    return
  }

  settings.skillTreePointStats = next
}

// region ANLEGEN

const newTitle = ref('')
const newTemplate = ref('default')
const templateOptions = computed(() => listSkillTreeTemplateOptions())
const showCreateDialog = ref(false)
const templateSearch = ref('')

const showManageTemplatesDialog = ref(false)
const showTemplateDeleteConfirm = ref(false)
const pendingTemplateDeleteId = ref(null)
const renamingTemplateId = ref(null)
const renameTemplateDraft = ref('')
const templateImportInput = ref(null)

const userTemplates = computed(() => listUserTemplates())

const templateGroups = computed(() => {
  const query = templateSearch.value.trim().toLowerCase()
  const options = templateOptions.value.filter(option => {
    if (!query) {
      return true
    }

    return `${option.label} ${option.description}`
      .toLowerCase()
      .includes(query)
  })

  return [
    {key: 'mode', title: 'Modi'},
    {key: 'structure', title: 'Struktur'},
    {key: 'content', title: 'Inhalt'},
    {key: 'user', title: 'Eigene'}
  ]
    .map(group => ({
      ...group,
      options: options.filter(option => option.category === group.key)
    }))
    .filter(group => group.options.length > 0)
})

function openCreateDialog() {
  newTitle.value = ''
  templateSearch.value = ''
  showCreateDialog.value = true
}

function submitCreate() {
  const created = createSkillTree(newTitle.value, newTemplate.value)

  if (!created) {
    return
  }

  newTitle.value = ''
  showCreateDialog.value = false
  emit('created', created)
}

function openManageTemplates() {
  showCreateDialog.value = false
  showManageTemplatesDialog.value = true
}

function formatTemplateDate(stamp) {
  const date = new Date(Number(stamp) || 0)

  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleDateString('de-DE')
}

function startTemplateRename(template) {
  renamingTemplateId.value = template.id
  renameTemplateDraft.value = template.title
}

function cancelTemplateRename() {
  renamingTemplateId.value = null
  renameTemplateDraft.value = ''
}

function commitTemplateRename() {
  const id = renamingTemplateId.value
  const title = renameTemplateDraft.value.trim()

  if (!id || !title) {
    return
  }

  const renamed = renameUserTemplate(`user:${id}`, title)

  if (renamed) {
    Notify.create({
      message: `Vorlage umbenannt in „${renamed.title}“.`,
      color: 'positive'
    })
  }

  cancelTemplateRename()
}

function requestTemplateDelete(template) {
  pendingTemplateDeleteId.value = `user:${template.id}`
  showTemplateDeleteConfirm.value = true
}

function cancelTemplateDelete() {
  showTemplateDeleteConfirm.value = false
  pendingTemplateDeleteId.value = null
}

function confirmTemplateDelete() {
  const templateId = pendingTemplateDeleteId.value

  if (templateId) {
    deleteUserTemplate(templateId)

    if (newTemplate.value === templateId) {
      newTemplate.value = 'default'
    }
  }

  cancelTemplateDelete()
}

function exportTemplate(template) {
  const exported = buildUserTemplateExport(`user:${template.id}`)

  if (!exported) {
    return
  }

  const blob = new Blob([exported.content], {type: 'application/json'})
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = exported.filename
  document.body.appendChild(link)
  link.click()
  link.remove()

  URL.revokeObjectURL(url)
}

function triggerTemplateImport() {
  templateImportInput.value?.click()
}

async function handleTemplateImportFile(event) {
  const file = event.target?.files?.[0]

  if (!file) {
    return
  }

  try {
    const text = await file.text()
    const imported = importUserTemplate(text)

    newTemplate.value = imported.templateId
    templateSearch.value = ''

    Notify.create({
      message: `Vorlage „${imported.title}“ importiert.`,
      color: 'positive'
    })
  } catch (error) {
    Notify.create({
      message: error?.message || 'Vorlage konnte nicht importiert werden.',
      color: 'negative'
    })
  } finally {
    if (event.target) {
      event.target.value = ''
    }
  }
}

/**
 * Aktuell bearbeiteten Tree als eigene Vorlage sichern. Die Vorlage landet
 * im Vorlagen-Select und kann beliebig oft als neuer Tree angelegt werden.
 */
async function saveAsTemplate() {
  if (!renameTitle.value.trim()) {
    renameError.value = 'Bitte einen Namen eingeben.'
    return
  }

  const created = await saveTreeAsUserTemplate(
    renameId.value,
    renameTitle.value
  )

  if (!created) {
    Notify.create({
      message: 'Tree hat noch keine gespeicherten Skills.',
      caption: 'Erst speichern, dann als Vorlage sichern.',
      color: 'warning'
    })

    return
  }

  newTemplate.value = `user:${created.id}`

  Notify.create({
    message: `Vorlage „${created.title}“ gespeichert.`,
    color: 'positive'
  })

  closeRename()
}

// endregion

// region UMBENENNEN

const showRenameDialog = ref(false)
const renameId = ref(null)
const renameTitle = ref('')
const renameIdDraft = ref('')
const renameError = ref('')

function openRename(treeId) {
  const tree = catalog.value[treeId]

  if (!tree) {
    return
  }

  renameId.value = treeId
  renameTitle.value = tree.title
  renameIdDraft.value = treeId
  renameError.value = ''
  showRenameDialog.value = true
}

function closeRename() {
  showRenameDialog.value = false
  renameId.value = null
  renameTitle.value = ''
  renameIdDraft.value = ''
  renameError.value = ''
}

async function saveRename() {
  const treeId = renameId.value

  if (!treeId) {
    return
  }

  const nextTitle = renameTitle.value.trim()

  if (!nextTitle) {
    renameError.value = 'Bitte einen Namen eingeben.'
    return
  }

  const duplicate = Object.entries(catalog.value).some(
    ([id, tree]) =>
      id !== treeId &&
      tree.title.trim().toLowerCase() === nextTitle.toLowerCase()
  )

  if (duplicate) {
    renameError.value = 'Dieser Name ist bereits vergeben.'
    return
  }

  const nextId = normalizeSkillTreeId(renameIdDraft.value)
  const idChanges = nextId !== treeId

  if (idChanges && !nextId) {
    renameError.value = 'Bitte eine gültige ID angeben (a-z, 0-9, Bindestriche).'
    return
  }

  if (idChanges && isSeedSkillTreeId(treeId)) {
    renameError.value = 'Seed-IDs sind fest und können nicht geändert werden.'
    return
  }

  const titles = {...(settings.skillTreeTitles ?? {})}
  titles[treeId] = nextTitle
  settings.skillTreeTitles = titles

  if (idChanges) {
    try {
      await renameSkillTreeId(treeId, nextId)
    } catch (error) {
      renameError.value = error?.message || 'ID konnte nicht geändert werden.'
      return
    }
  }

  closeRename()

  if (idChanges) {
    // Aktiven Tree neu laden, damit Canvas/Autosave unter der neuen ID laufen.
    if (settings.activeSkillTreeId) {
      emit('select', settings.activeSkillTreeId)
    }
  }

  Notify.create({
    type: 'positive',
    message: idChanges
      ? `Skilltree umbenannt in „${nextTitle}“ (ID: ${nextId}).`
      : `Skilltree umbenannt in „${nextTitle}“.`,
    timeout: 1800
  })
}

// endregion
</script>

<style scoped lang="scss">
.skill-tree-manager {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.skill-tree-manager__toolbar {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 8px;

  padding: 10px 16px;

  flex-shrink: 0;
}

.skill-tree-manager__title {
  justify-self: start;

  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;

  opacity: 0.55;
}

.skill-tree-manager__filter {
  justify-self: center;

  :deep(.q-btn) {
    min-height: 24px;
    padding: 0 6px;

    font-size: 10px;
  }
}

.skill-tree-manager__toolbar-actions {
  display: flex;
  align-items: center;
  justify-self: end;
  gap: 2px;
}

.skill-tree-manager__separator {
  margin: 0;
}

.skill-tree-manager__pin {
  width: 28px;
  min-width: 28px;
  height: 28px;
  min-height: 28px;

  padding: 0;
}

// Aus = neutrales Grau (auch im Dark Mode nicht weiß).
.skill-tree-manager__pin--off {
  color: #8b8b8b !important;
}

.skill-tree-manager__list-card {
  padding: 0 8px;

  border: 0;
  border-radius: 0;

  background: transparent;

  overflow-y: auto;
  overflow-x: hidden;
}

.skill-tree-manager--menu .skill-tree-manager__list-card {
  // 2–3 Fünftel der Bildschirmhöhe; „Anlegen“ bleibt sichtbar.
  max-height: 45vh;
}

.skill-tree-manager--page .skill-tree-manager__list-card {
  max-height: 55vh;
}

.skill-tree-manager__list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

// Flacher, voller Chevron am Listenende.
.skill-tree-manager__inactive-toggle {
  width: 100%;
  min-height: 20px;
  height: 20px;
  margin: 0;
  padding: 0;

  border-radius: 0;

  opacity: 0.55;

  &:hover {
    opacity: 1;
  }
}

.skill-tree-manager__inactive-list {
  display: flex;
  flex-direction: column;
  gap: 2px;

  padding-top: 2px;
}

.skill-tree-manager__inactive-list .skill-tree-manager__name {
  flex: 1;

  text-align: left;
}

.skill-tree-manager__row {
  display: flex;
  align-items: center;
  gap: 6px;

  padding: 3px 6px;

  border-radius: 8px;

  &:hover {
    background: color-mix(in srgb, currentColor 5%, transparent);
  }

  &--active {
    background: color-mix(in srgb, var(--q-primary) 12%, transparent);
  }

  &--hidden {
    opacity: 0.55;
  }

  &--clickable {
    cursor: pointer;
  }

  &--clickable:focus-visible {
    outline: 2px solid color-mix(in srgb, var(--q-primary) 60%, transparent);
    outline-offset: -2px;
  }
}

.skill-tree-manager__list--drag .skill-tree-manager__row {
  cursor: grab;
}

.skill-tree-manager__list--drag .skill-tree-manager__row:active {
  cursor: grabbing;
}

.skill-tree-manager__drag {
  display: flex;
  flex: 0 0 auto;
  align-items: center;

  opacity: 0.5;
  cursor: grab;

  &:active {
    cursor: grabbing;
  }
}

.skill-tree-manager__drag-ghost {
  opacity: 0.4;
}

.skill-tree-manager__name-block {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;

  text-align: left;
}

.skill-tree-manager__name {
  padding: 0;

  // Globale Dark-Mode-Regel rahmt jeden <button> im .q-page.
  border: 0 !important;
  background: none;
  color: inherit;

  font-size: 13px;
  font-weight: 600;
  line-height: 1.25;
  text-align: left;

  cursor: pointer;

  &:hover {
    text-decoration: underline;
  }
}

/* Bei klickbarer Zeile ist die Zeile die Aktion, nicht der Name. */
.skill-tree-manager__row--clickable .skill-tree-manager__name:hover {
  text-decoration: none;
}

.skill-tree-manager__stat {
  flex-shrink: 0;

  padding: 1px 6px;

  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.02em;
  white-space: nowrap;
}

.skill-tree-manager__hint-block {
  margin-top: 4px;

  font-size: 12px;
  line-height: 1.35;
  opacity: 0.55;
}

.skill-tree-manager__badge {
  border-radius: 999px;
  padding: 1px 6px;

  background: color-mix(in srgb, currentColor 10%, transparent);

  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.02em;
  white-space: nowrap;

  &--sub {
    opacity: 0.7;
  }
}

.skill-tree-manager__empty {
  padding: 12px;

  font-size: 12px;
  text-align: center;
  opacity: 0.6;
}

.skill-tree-manager__create-dialog {
  display: flex;
  flex-direction: column;
  gap: 12px;

  padding: 8px 16px 16px;
}

.skill-tree-manager__template-search {
  :deep(.q-field__control) {
    min-height: 36px;
  }
}

.skill-tree-manager__template-list {
  display: flex;
  flex-direction: column;
  gap: 8px;

  max-height: 180px;
  padding-right: 2px;
  overflow-y: auto;
}

.skill-tree-manager__template-group {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.skill-tree-manager__template-group-title {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;

  opacity: 0.5;
}

.skill-tree-manager__template-row {
  display: grid;
  grid-template-columns: 16px minmax(0, 1fr) auto;
  align-items: center;
  gap: 4px 8px;

  padding: 6px 8px;

  border: 1px solid transparent;
  border-radius: 8px;

  background: transparent;
  color: inherit;

  text-align: left;

  cursor: pointer;

  &:hover {
    background: color-mix(in srgb, currentColor 6%, transparent);
  }

  &--active {
    border-color: color-mix(in srgb, var(--q-primary) 45%, transparent);

    background: color-mix(in srgb, var(--q-primary) 10%, transparent);
  }
}

.skill-tree-manager__template-label {
  overflow: hidden;

  font-size: 12px;
  font-weight: 600;

  white-space: nowrap;
  text-overflow: ellipsis;
}

.skill-tree-manager__template-desc {
  grid-column: 2 / -1;

  font-size: 10px;

  opacity: 0.55;
}

.skill-tree-manager__template-check {
  grid-row: 1 / span 2;
  grid-column: 3;

  color: var(--q-primary);
}

.skill-tree-manager__template-empty {
  padding: 10px 4px;

  font-size: 11px;

  opacity: 0.55;
}

.skill-tree-manager__template-manage {
  display: flex;
  flex-direction: column;
  gap: 4px;

  max-height: 320px;
  padding: 8px 16px 16px;

  overflow-y: auto;
}

.skill-tree-manager__template-manage-row {
  display: flex;
  align-items: center;
  gap: 2px;

  padding: 4px 0;

  border-bottom: 1px solid color-mix(in srgb, currentColor 8%, transparent);
}

.skill-tree-manager__template-manage-text {
  flex: 1;
  min-width: 0;
}

.skill-tree-manager__template-manage-title {
  overflow: hidden;

  font-size: 12px;
  font-weight: 600;

  white-space: nowrap;
  text-overflow: ellipsis;
}

.skill-tree-manager__template-manage-meta {
  font-size: 10px;

  opacity: 0.55;
}

.skill-tree-manager__template-rename-input {
  flex: 1;
}

.skill-tree-manager__import-input {
  display: none;
}

/* Runde Aktions-Buttons leicht hinterlegen, damit sie sich in der
   dichten Verwaltungsliste klarer voneinander absetzen. */
:deep(.q-btn--round) {
  background: color-mix(in srgb, currentColor 7%, transparent);
}

:deep(.q-btn--round:hover),
:deep(.q-btn--round:focus-visible) {
  background: color-mix(in srgb, currentColor 13%, transparent);
}
</style>
