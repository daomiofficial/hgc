<template>
  <div class="skill-tree-focus">
    <div class="skill-tree-focus__bar">
      <q-btn
        class="skill-tree-focus__back"
        icon="mdi-arrow-left"
        dense
        flat
        round
        aria-label="Zurück zum Skilltree"
        @click="backToSkillTree"
      >
        <q-tooltip>Zurück zum Skilltree</q-tooltip>
      </q-btn>

      <div class="skill-tree-focus__title">
        Fokus-Ansicht
      </div>

      <q-space/>

      <BtnWrapper
        icon="mdi-trophy-outline"
        :label="$t('Achievements.open')"
        :size="30"
        class="skill-tree-focus__achievements"
        @click="openAchievements"
      />
    </div>

    <div class="skill-tree-focus__columns">
      <q-card
        v-for="(treeId, index) in slotIds"
        :key="index"
        class="skill-tree-focus__column"
        flat
        bordered
      >
        <div class="skill-tree-focus__head">
          <q-select
            :model-value="selectionKeyForSlot(index)"
            :options="optionsFor(index)"
            class="skill-tree-focus__select"
            dense
            outlined
            emit-value
            map-options
            options-dense
            :aria-label="`Skilltree für Spalte ${index + 1}`"
            @update:model-value="setSlot(index, $event)"
          >
            <template #option="scope">
              <q-item v-bind="scope.itemProps">
                <q-item-section
                  v-if="scope.opt.scope"
                  avatar
                >
                  <q-icon
                    name="mdi-subdirectory-arrow-right"
                    size="18px"
                  />
                </q-item-section>

                <q-item-section>
                  <q-item-label
                    :class="{'skill-tree-focus__option--scope': scope.opt.scope}"
                  >
                    {{ scope.opt.label }}
                  </q-item-label>

                  <q-item-label
                    v-if="scope.opt.treeTitle"
                    caption
                  >
                    {{ scope.opt.treeTitle }}
                  </q-item-label>
                </q-item-section>
              </q-item>
            </template>
          </q-select>

          <q-btn
            class="toolbar-btn skill-tree-focus__jump"
            icon="mdi-arrow-top-right"
            dense
            flat
            round
            :disable="!treeId"
            aria-label="Im Skilltree öffnen"
            @click="jumpToTree(treeId)"
          >
            <q-tooltip>Im Skilltree öffnen</q-tooltip>
          </q-btn>
        </div>

        <div class="skill-tree-focus__flow">
          <SkillTreeMiniView
            :tree-id="treeId"
            :scope-root-id="slotScopeRootIds[index]"
          />
        </div>
      </q-card>
    </div>
  </div>
</template>

<script setup>
import {computed, onMounted, ref} from 'vue'
import {useRouter} from 'vue-router'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import SkillTreeMiniView from '@/components/skilltree/SkillTreeMiniView.vue'
import {buildSkillTreeCatalog, seedSkillTrees} from '@/data/skilltree/catalog'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'

const router = useRouter()
const skillTreeSettingsStore = useSkillTreeSettingsStore()
const skillTreeStore = useSkillTreeStore()

const slotIds = ref(['', '', ''])
const slotScopeRootIds = ref([null, null, null])

const allTrees = computed(() => buildSkillTreeCatalog({
  customSkillTrees: skillTreeSettingsStore.customSkillTrees ?? {},
  skillTreeTitles: skillTreeSettingsStore.skillTreeTitles ?? {},
  skillTreeOrder: skillTreeSettingsStore.skillTreeOrder ?? [],
  removedSeedTrees: skillTreeSettingsStore.removedSeedTrees ?? [],
}))

const hiddenTreeIds = computed(
  () => skillTreeSettingsStore.hiddenSkillTrees ?? []
)

function getTreeNodes(treeId) {
  const savedTree = skillTreeStore.getSkillTree(treeId)

  if (savedTree) {
    return savedTree.nodes ?? []
  }

  return seedSkillTrees[treeId]?.skills ?? []
}

// q-select-Werte sind Strings; darin stecken Tree-ID und optionaler Scope.
function selectionKey(treeId, scopeRootId = null) {
  return JSON.stringify({t: treeId, s: scopeRootId || null})
}

function parseSelectionKey(value) {
  if (typeof value !== 'string' || !value) {
    return {treeId: '', scopeRootId: null}
  }

  try {
    const parsed = JSON.parse(value)

    if (parsed && typeof parsed === 'object') {
      return {
        treeId: String(parsed.t ?? ''),
        scopeRootId: parsed.s || null
      }
    }
  } catch {
    // Alte Werte waren reine Tree-IDs.
  }

  return {treeId: value, scopeRootId: null}
}

function isScopeRoot(treeId, scopeRootId) {
  if (!treeId || !scopeRootId) {
    return false
  }

  return getTreeNodes(treeId).some(node =>
    node.id === scopeRootId &&
    node.type === 'header' &&
    (node.data ?? node).scopeRoot === true
  )
}

const treeEntries = computed(() => {
  const entries = []

  for (const [treeId, tree] of Object.entries(allTrees.value)) {
    entries.push({
      key: selectionKey(treeId),
      treeId,
      scopeRootId: null,
      label: tree.title,
      treeTitle: '',
      scope: false
    })

    const headers = getTreeNodes(treeId).filter(node =>
      node.type === 'header' &&
      (node.data ?? node).scopeRoot === true
    )

    for (const header of headers) {
      const scopeTitle = String(header.data?.title || 'Teil-Tree')
        .replace(/\s+/g, ' ')
        .trim()

      entries.push({
        key: selectionKey(treeId, header.id),
        treeId,
        scopeRootId: header.id,
        label: `${tree.title} › ${scopeTitle}`,
        treeTitle: '',
        scope: true
      })
    }
  }

  return entries
})

function selectionKeyForSlot(index) {
  return selectionKey(
    slotIds.value[index],
    slotScopeRootIds.value[index]
  )
}

function optionsFor(index) {
  const hidden = new Set(hiddenTreeIds.value)
  const selectedTreeId = slotIds.value[index]

  return treeEntries.value
    .filter(entry =>
      !hidden.has(entry.treeId) ||
      entry.treeId === selectedTreeId
    )
    .map(entry => ({
      label: entry.label,
      value: entry.key,
      treeTitle: entry.scope ? entry.treeTitle : '',
      scope: entry.scope
    }))
}

function persistSlots() {
  skillTreeSettingsStore.focusViewTreeIds = [...slotIds.value]
  skillTreeSettingsStore.focusViewScopeRoots = [...slotScopeRootIds.value]
  skillTreeSettingsStore.saveStore()
}

function setSlot(index, key) {
  const selection = parseSelectionKey(key)

  if (!selection.treeId) {
    return
  }

  const scopeRootId = isScopeRoot(
    selection.treeId,
    selection.scopeRootId
  )
    ? selection.scopeRootId
    : null

  if (
    slotIds.value[index] === selection.treeId &&
    slotScopeRootIds.value[index] === scopeRootId
  ) {
    return
  }

  const nextIds = [...slotIds.value]
  const nextScopes = [...slotScopeRootIds.value]

  nextIds[index] = selection.treeId
  nextScopes[index] = scopeRootId

  slotIds.value = nextIds
  slotScopeRootIds.value = nextScopes
  persistSlots()
}

/**
 * Füllt die drei Slots aus den gespeicherten IDs. Ungültige IDs werden
 * durch sichtbare Trees ersetzt; der aktive Tree steht dabei vorn.
 */
function initSlots() {
  const validIds = new Set(Object.keys(allTrees.value))
  const hidden = new Set(hiddenTreeIds.value)
  const visibleIds = Object.keys(allTrees.value).filter(
    id => !hidden.has(id)
  )

  const preferred = []

  if (
    visibleIds.includes(skillTreeSettingsStore.activeSkillTreeId)
  ) {
    preferred.push(skillTreeSettingsStore.activeSkillTreeId)
  }

  for (const id of visibleIds) {
    if (!preferred.includes(id)) {
      preferred.push(id)
    }
  }

  const stored = skillTreeSettingsStore.focusViewTreeIds ?? []
  const storedScopes = skillTreeSettingsStore.focusViewScopeRoots ?? []
  const next = [0, 1, 2].map(index => {
    const storedId = stored[index]

    if (storedId && validIds.has(storedId)) {
      return storedId
    }

    return preferred[index] ?? ''
  })
  const nextScopes = next.map((treeId, index) => {
    const scopeRootId = storedScopes[index]

    return isScopeRoot(treeId, scopeRootId) ? scopeRootId : null
  })

  slotIds.value = next
  slotScopeRootIds.value = nextScopes

  const treesChanged = next.some(
    (id, index) => id !== stored[index]
  )
  const scopesChanged = nextScopes.some(
    (id, index) => id !== (storedScopes[index] ?? null)
  )

  if (treesChanged || scopesChanged) {
    persistSlots()
  }
}

async function jumpToTree(treeId) {
  if (!treeId) {
    return
  }

  skillTreeSettingsStore.activeSkillTreeId = treeId

  // Explizit speichern: Die Zielseite lädt den Stand beim Mount aus dem
  // Storage und würde sonst noch die alte aktive Tree-ID sehen.
  await skillTreeSettingsStore.saveStore()

  router.push('/skill-tree')
}

function backToSkillTree() {
  router.push('/skill-tree')
}

function openAchievements() {
  router.push('/achievements')
}

onMounted(async () => {
  await Promise.all([
    skillTreeSettingsStore.loadStore(),
    skillTreeStore.loadStore()
  ])

  initSlots()
})
</script>

<style scoped>
.skill-tree-focus {
  display: flex;
  flex-direction: column;
  gap: 8px;

  width: 100%;
  height: 100%;

  padding: 10px 12px 12px;

  overflow: hidden;
}

.skill-tree-focus__bar {
  display: flex;
  align-items: center;
  gap: 6px;

  flex: 0 0 auto;
}

.skill-tree-focus__title {
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.02em;
}

.skill-tree-focus__achievements {
  flex: 0 0 auto;
}

.skill-tree-focus__columns {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;

  flex: 1 1 auto;

  min-height: 0;
}

.skill-tree-focus__column {
  display: flex;
  flex-direction: column;

  min-width: 0;
  height: 100%;

  overflow: hidden;
}

.skill-tree-focus__head {
  position: relative;

  display: flex;
  align-items: center;
  justify-content: center;

  flex: 0 0 auto;

  padding: 8px 44px;

  border-bottom: 1px solid rgba(127, 127, 127, 0.2);
}

.skill-tree-focus__select {
  width: min(260px, 100%);
}

/*
 * Weiche Anzeige-Felder wie im Charakterprofil: fast unsichtbarer
 * Ruhezustand, dezenter Hover/Fokus, kein harter Quasar-Outline.
 */
.skill-tree-focus__select :deep(.q-field__control) {
  min-height: 34px;
  height: 34px;

  border-radius: 10px;

  color: inherit;
  background: color-mix(in srgb, currentColor 5%, transparent);

  transition: background-color 0.16s ease;
}

.skill-tree-focus__select :deep(.q-field__marginal) {
  height: 34px;
}

.skill-tree-focus__select :deep(.q-field__control:before) {
  border: 1px solid transparent;

  transition: border-color 0.16s ease;
}

.skill-tree-focus__select :deep(.q-field__control:hover:before) {
  border-color: color-mix(in srgb, currentColor 16%, transparent);
}

.skill-tree-focus__select.q-field--highlighted
  :deep(.q-field__control:before) {
  border-color: color-mix(in srgb, currentColor 26%, transparent);
}

.skill-tree-focus__select.q-field--highlighted
  :deep(.q-field__control:after) {
  border-width: 1px;
  border-color: color-mix(in srgb, currentColor 32%, transparent);
}

.skill-tree-focus__select :deep(.q-field__native) {
  min-height: 30px;
  padding: 0;

  line-height: 1.2;

  align-items: center;
}

.skill-tree-focus__option--scope {
  font-weight: 500;
}

.skill-tree-focus__jump {
  position: absolute;
  top: 50%;
  right: 8px;

  transform: translateY(-50%);
}

.skill-tree-focus__flow {
  position: relative;

  flex: 1 1 auto;

  min-height: 0;
}
</style>
