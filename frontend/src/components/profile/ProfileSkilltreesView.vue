<template>
  <div class="profile-trees">
    <div
      v-for="tree in focusTrees"
      :key="tree.id"
      class="profile-trees__row"
    >
      <div class="profile-trees__head">
        <div class="profile-trees__title-row">
          <q-icon
            name="mdi-sitemap-outline"
            size="18px"
            class="profile-trees__icon"
          />

          <span class="profile-trees__title">
            {{ tree.title }}
          </span>

          <q-badge
            v-if="tree.isActive"
            color="primary"
            outline
            label="aktiv"
            class="profile-trees__active-badge"
          />
        </div>

        <q-btn
          class="toolbar-btn"
          flat
          round
          dense
          icon="mdi-arrow-top-right"
          aria-label="Im Skilltree öffnen"
          @click="openTree(tree.id)"
        >
          <q-tooltip>Im Skilltree öffnen</q-tooltip>
        </q-btn>
      </div>

      <div class="profile-trees__details">
        <div class="profile-trees__meta text-caption text-grey-7">
          {{ tree.mastered }} / {{ tree.total }} gemeistert
          · {{ tree.active }} aktiv
        </div>

        <q-linear-progress
          :value="tree.progress"
          color="primary"
          size="6px"
          rounded
          track-color="transparent"
          class="profile-trees__bar"
        />
      </div>
    </div>

    <div
      v-if="focusTrees.length === 0"
      class="text-caption text-grey-7"
    >
      Noch kein Skilltree vorhanden.
    </div>
  </div>
</template>

<script setup>
import {computed} from 'vue'
import {useRouter} from 'vue-router'

import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {buildSkillTreeCatalog} from '@/data/skilltree/catalog'
import {normalizeMasteryMax} from '@/utils/skilltree/skillProgress'

const NON_SKILL_NODE_TYPES = new Set([
  'header',
  'externalLink',
  'subtreeCard',
  'subtreeFrame',
  'class'
])

const router = useRouter()
const skillTreeStore = useSkillTreeStore()
const settingsStore = useSkillTreeSettingsStore()

const catalog = computed(() => buildSkillTreeCatalog({
  customSkillTrees: settingsStore.customSkillTrees ?? {},
  skillTreeTitles: settingsStore.skillTreeTitles ?? {},
  skillTreeOrder: settingsStore.skillTreeOrder ?? []
}))

const hiddenTreeIds = computed(
  () => new Set(settingsStore.hiddenSkillTrees ?? [])
)

function treeSnapshot(treeId) {
  const storedTree = skillTreeStore.savedTrees.trees?.[treeId]
  const nodes = (storedTree?.nodes ?? catalog.value[treeId]?.skills ?? [])
    .filter(node => node && !NON_SKILL_NODE_TYPES.has(node.type))
  const masteryMax = normalizeMasteryMax(
    storedTree?.masteryMax ?? catalog.value[treeId]?.masteryMax
  )

  const mastered = nodes.filter(node =>
    node.state === 'mastered' || Number(node.mastery) >= masteryMax
  ).length

  const active = nodes.filter(node =>
    node.state === 'active' || Number(node.mastery) >= masteryMax
  ).length

  return {
    id: treeId,
    title: catalog.value[treeId]?.title ?? treeId,
    total: nodes.length,
    mastered,
    active,
    progress: nodes.length > 0 ? mastered / nodes.length : 0,
    isActive: settingsStore.activeSkillTreeId === treeId
  }
}

const focusTrees = computed(() => {
  const validIds = Object.keys(catalog.value)
    .filter(id => !hiddenTreeIds.value.has(id))

  const activeId = settingsStore.activeSkillTreeId
  const candidates = [
    ...(settingsStore.focusViewTreeIds ?? []),
    activeId,
    ...validIds
  ]

  const ids = []

  for (const id of candidates) {
    if (!id || !validIds.includes(id) || ids.includes(id)) {
      continue
    }

    ids.push(id)

    if (ids.length >= 3) {
      break
    }
  }

  return ids.map(treeSnapshot)
})

async function openTree(treeId) {
  settingsStore.activeSkillTreeId = treeId

  // Zielseite lädt den Stand aus dem Storage – deshalb explizit speichern.
  await settingsStore.saveStore()

  router.push('/skill-tree')
}
</script>

<style scoped lang="scss">
.profile-trees {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.profile-trees__row {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 12px;
  border: 1px solid color-mix(in srgb, currentColor 12%, transparent);
  border-radius: 10px;
}

.profile-trees__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 32px;
}

.profile-trees__title-row {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.profile-trees__icon {
  flex: 0 0 auto;
  color: var(--q-primary);
}

.profile-trees__title {
  overflow: hidden;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.profile-trees__active-badge {
  flex: 0 0 auto;
}

.profile-trees__details {
  display: flex;
  flex-direction: column;
  gap: 4px;
  /* Bündig mit dem Titeltext, nicht mit dem Icon. */
  padding-left: 24px;
  padding-right: 2px;
}

.profile-trees__bar {
  background: color-mix(in srgb, currentColor 12%, transparent);
}
</style>
