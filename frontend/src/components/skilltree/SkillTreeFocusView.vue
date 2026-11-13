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
            :model-value="treeId"
            :options="optionsFor(index)"
            class="skill-tree-focus__select"
            dense
            outlined
            emit-value
            map-options
            options-dense
            :aria-label="`Skilltree für Spalte ${index + 1}`"
            @update:model-value="setSlot(index, $event)"
          />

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
          <SkillTreeMiniView :tree-id="treeId" />
        </div>
      </q-card>
    </div>
  </div>
</template>

<script setup>
import {computed, onMounted, ref} from 'vue'
import {useRouter} from 'vue-router'

import SkillTreeMiniView from '@/components/skilltree/SkillTreeMiniView.vue'
import {buildSkillTreeCatalog} from '@/data/skilltree/catalog'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'

const router = useRouter()
const skillTreeSettingsStore = useSkillTreeSettingsStore()
const skillTreeStore = useSkillTreeStore()

const slotIds = ref(['', '', ''])

const allTrees = computed(() => buildSkillTreeCatalog({
  customSkillTrees: skillTreeSettingsStore.customSkillTrees ?? {},
  skillTreeTitles: skillTreeSettingsStore.skillTreeTitles ?? {},
  skillTreeOrder: skillTreeSettingsStore.skillTreeOrder ?? []
}))

const hiddenTreeIds = computed(
  () => skillTreeSettingsStore.hiddenSkillTrees ?? []
)

function optionsFor(index) {
  const hidden = new Set(hiddenTreeIds.value)
  const selected = slotIds.value[index]

  return Object.entries(allTrees.value)
    .filter(([id]) => !hidden.has(id) || id === selected)
    .map(([id, tree]) => ({
      label: tree.title,
      value: id
    }))
}

function persistSlots() {
  skillTreeSettingsStore.focusViewTreeIds = [...slotIds.value]
  skillTreeSettingsStore.saveStore()
}

function setSlot(index, treeId) {
  if (!treeId || slotIds.value[index] === treeId) {
    return
  }

  const next = [...slotIds.value]
  next[index] = treeId
  slotIds.value = next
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
  const next = [0, 1, 2].map(index => {
    const storedId = stored[index]

    if (storedId && validIds.has(storedId)) {
      return storedId
    }

    return preferred[index] ?? ''
  })

  slotIds.value = next

  if (next.some((id, index) => id !== stored[index])) {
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
