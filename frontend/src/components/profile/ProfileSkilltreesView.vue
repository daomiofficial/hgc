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
            :label="$t('profilePage.activeBadge')"
            class="profile-trees__active-badge"
          />
        </div>

        <q-btn
          class="toolbar-btn"
          flat
          round
          dense
          icon="mdi-arrow-top-right"
          :aria-label="$t('profilePage.openInSkilltree')"
          @click="openTree(tree.id)"
        >
          <q-tooltip>{{ $t('profilePage.openInSkilltree') }}</q-tooltip>
        </q-btn>
      </div>

      <div class="profile-trees__details">
        <div class="profile-trees__meta text-caption text-grey-7">
          {{ $t('profilePage.treeMeta', {
            mastered: tree.mastered,
            total: tree.total,
            active: tree.active
          }) }}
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
      {{ $t('profilePage.noSkilltree') }}
    </div>
  </div>
</template>

<script setup>
import {computed} from 'vue'
import {useRouter} from 'vue-router'

import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {buildSkillTreeCatalog} from '@/data/skilltree/catalog'
import {collectFocusTreeSnapshots} from '@/data/skilltree/focusTrees'

const router = useRouter()
const skillTreeStore = useSkillTreeStore()
const settingsStore = useSkillTreeSettingsStore()

const catalog = computed(() => buildSkillTreeCatalog({
  customSkillTrees: settingsStore.customSkillTrees ?? {},
  skillTreeTitles: settingsStore.skillTreeTitles ?? {},
  skillTreeOrder: settingsStore.skillTreeOrder ?? [],
  removedSeedTrees: settingsStore.removedSeedTrees ?? [],
}))

const hiddenTreeIds = computed(
  () => new Set(settingsStore.hiddenSkillTrees ?? [])
)

const focusTrees = computed(() => collectFocusTreeSnapshots({
  catalog: catalog.value,
  savedTrees: skillTreeStore.savedTrees?.trees ?? {},
  hiddenTreeIds: hiddenTreeIds.value,
  activeId: settingsStore.activeSkillTreeId,
  focusViewTreeIds: settingsStore.focusViewTreeIds,
  limit: 3
}))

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
