<template>
  <div
    class="skill-tree-manager"
    :class="`skill-tree-manager--${variant}`"
  >
    <!-- LISTE (scrollt innerlich, damit „Anlegen“ sichtbar bleibt) -->
    <div class="skill-tree-manager__list-card">
      <VueDraggable
        v-model="orderedTrees"
        :animation="150"
        handle=".skill-tree-manager__drag"
        class="skill-tree-manager__list"
      >
        <div
          v-for="tree in orderedTrees"
          :key="tree.id"
          class="skill-tree-manager__row"
          :class="{
            'skill-tree-manager__row--hidden': isHidden(tree.id),
            'skill-tree-manager__row--active': tree.id === activeTreeId
          }"
        >
          <span
            class="skill-tree-manager__drag"
            @click.stop.prevent
          >
            <q-icon
              name="mdi-drag-vertical"
              size="16px"
            />
          </span>

          <q-checkbox
            :model-value="!isHidden(tree.id)"
            dense
            :aria-label="`${tree.title} ${isHidden(tree.id) ? 'einblenden' : 'ausblenden'}`"
            @update:model-value="setVisible(tree.id, $event)"
          />

          <span
            v-if="usageOf(tree.id).isMain"
            class="skill-tree-manager__badge"
            :title="`Enthält ${usageOf(tree.id).subtreeCount} Sub-Trees`"
          >
            {{ usageOf(tree.id).subtreeCount }} Sub
          </span>

          <span
            v-if="usageOf(tree.id).isSubtree"
            class="skill-tree-manager__badge skill-tree-manager__badge--sub"
            :title="`Wird in ${usageOf(tree.id).parents.length} Main-Tree(s) verwendet`"
          >
            Sub
          </span>

          <div class="skill-tree-manager__name-block">
            <button
              type="button"
              class="skill-tree-manager__name"
              :title="`${tree.title} laden`"
              @click="emit('select', tree.id)"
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

          <q-btn
            flat
            round
            dense
            :icon="isClassTree(tree.id)
              ? 'mdi-account-star'
              : 'mdi-account-star-outline'"
            :color="isClassTree(tree.id) ? 'primary' : undefined"
            class="toolbar-btn"
            :aria-label="isClassTree(tree.id)
              ? `${tree.title} ist ein Klassen-Tree (Markierung entfernen)`
              : `${tree.title} als Klassen-Tree markieren`"
            :aria-pressed="isClassTree(tree.id)"
            @click.stop="toggleClassTree(tree.id)"
          >
            <q-tooltip>
              {{ isClassTree(tree.id)
                ? 'Klassen-Markierung entfernen'
                : 'Als Klassen-Tree markieren' }}
            </q-tooltip>
          </q-btn>

          <q-btn
            flat
            round
            dense
            icon="mdi-pencil-outline"
            class="toolbar-btn"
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
    </div>

    <!-- ANLEGEN -->
    <div class="skill-tree-manager__create">
      <q-input
        v-model="newTitle"
        dense
        outlined
        placeholder="Neuer Skilltree"
        @keyup.enter="submitCreate"
      />

      <q-btn
        class="toolbar-btn"
        flat
        dense
        round
        icon="mdi-plus"
        aria-label="Skilltree anlegen"
        :disable="!newTitle.trim()"
        @click="submitCreate"
      >
        <q-tooltip>Skilltree anlegen</q-tooltip>
      </q-btn>
    </div>

    <slot name="extra" />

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

          <div
            v-if="renameError"
            class="text-negative text-caption"
          >
            {{ renameError }}
          </div>
        </q-card-section>

        <q-card-actions align="right">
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
import {
  CHARACTER_POINT_NONE,
  CHARACTER_POINT_STATS,
  CHARACTER_POINT_STAT_IDS,
  resolveCharacterPointStat
} from '@/data/profile/characterPoints'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {createSkillTree} from '@/services/skilltree/createSkillTree'
import {calculateTreeCharacterPoints} from '@/utils/skilltree/skillPoints'
import {normalizeMasteryMax} from '@/utils/skilltree/skillProgress'

defineProps({
  // menu = kompakt im q-menu, page = große Verwaltungsansicht
  variant: {
    type: String,
    default: 'menu',
    validator: value => ['menu', 'page'].includes(value)
  }
})

const emit = defineEmits(['select', 'created'])

const settings = useSkillTreeSettingsStore()
const skillTreeStore = useSkillTreeStore()

const catalog = computed(() => buildSkillTreeCatalog({
  customSkillTrees: settings.customSkillTrees ?? {},
  skillTreeTitles: settings.skillTreeTitles ?? {},
  skillTreeOrder: settings.skillTreeOrder ?? []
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

/**
 * Klassen-Trees (`skillTreeCategories[id] === 'class'`) erscheinen in der
 * zweiten Liste des Toolbar-Selects.
 *
 * @param {string} id
 * @returns {boolean}
 */
function isClassTree(id) {
  const override = settings.skillTreeCategories?.[id]

  if (override) {
    return override === 'class'
  }

  // Seeds dürfen sich selbst als Klasse markieren (`category: 'class'`).
  return catalog.value[id]?.category === 'class'
}

function toggleClassTree(id) {
  if (!id) {
    return
  }

  const next = {...(settings.skillTreeCategories ?? {})}
  const isClass = isClassTree(id)

  if (isClass) {
    // Explizit abwählen, damit ein Klassen-Seed nicht wieder greift.
    next[id] = 'general'
  } else {
    next[id] = 'class'
  }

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

const savedTrees = computed(() => skillTreeStore.savedTrees?.trees ?? {})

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
  const label = resolveCharacterPointStat(statId)?.label ?? statId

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

function submitCreate() {
  const created = createSkillTree(newTitle.value)

  if (!created) {
    return
  }

  newTitle.value = ''
  emit('created', created)
}

// endregion

// region UMBENENNEN

const showRenameDialog = ref(false)
const renameId = ref(null)
const renameTitle = ref('')
const renameError = ref('')

function openRename(treeId) {
  const tree = catalog.value[treeId]

  if (!tree) {
    return
  }

  renameId.value = treeId
  renameTitle.value = tree.title
  renameError.value = ''
  showRenameDialog.value = true
}

function closeRename() {
  showRenameDialog.value = false
  renameId.value = null
  renameTitle.value = ''
  renameError.value = ''
}

function saveRename() {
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

  const titles = {...(settings.skillTreeTitles ?? {})}
  titles[treeId] = nextTitle
  settings.skillTreeTitles = titles

  closeRename()

  Notify.create({
    type: 'positive',
    message: `Skilltree umbenannt in „${nextTitle}“.`,
    timeout: 1800
  })
}

// endregion
</script>

<style scoped lang="scss">
.skill-tree-manager {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.skill-tree-manager__list-card {
  padding: 4px;

  border: 1px solid rgba(128, 128, 128, 0.35);
  border-radius: 10px;

  background: color-mix(in srgb, currentColor 3%, transparent);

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

.skill-tree-manager__row {
  display: flex;
  align-items: center;
  gap: 6px;

  padding: 3px 6px 3px 2px;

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
}

.skill-tree-manager__drag {
  display: flex;
  align-items: center;

  opacity: 0.5;
  cursor: grab;

  &:active {
    cursor: grabbing;
  }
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

.skill-tree-manager__create {
  display: flex;
  align-items: center;
  gap: 6px;

  :deep(.q-field) {
    flex: 1;
  }
}
</style>
