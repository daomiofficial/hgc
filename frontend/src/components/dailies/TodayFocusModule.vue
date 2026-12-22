<!--
  `today-focus` – kompakte Fokus-Skilltrees (read-only).

  Liest denselben Katalog/dieselben Skilltree-Stores wie das Profil
  (`data/skilltree/focusTrees.js`); kein Zugriff auf Profil-Store-Felder.
-->
<template>
  <q-card class="rlg-module today-card">
    <q-card-section class="today-card__head row items-center no-wrap">
      <q-icon
        name="mdi-sitemap-outline"
        size="18px"
        class="today-card__head-icon"
      />

      <div class="today-card__title">
        {{ moduleData?.title || $t('Dailies.todayFocus.title') }}
      </div>

      <q-space/>

      <BtnWrapper
        icon="mdi-arrow-top-right"
        :size="32"
        :aria-label="$t('Dailies.todayFocus.openFocus')"
        @click="openFocusPage"
      >
        <q-tooltip :delay="500">{{ $t('Dailies.todayFocus.openFocus') }}</q-tooltip>
      </BtnWrapper>
    </q-card-section>

    <q-card-section class="q-pt-none today-card__body">
      <div
        v-if="focusTrees.length"
        class="today-focus__list"
      >
        <TodayJumpArea
          v-for="tree in focusTrees"
          :key="tree.id"
          class="today-focus__row-host"
          :target="tree.target"
          :tooltip="$t('Dailies.jump.openNamed', {name: tree.title})"
          :aria-label="$t('Dailies.jump.openNamed', {name: tree.title})"
        >
          <div class="today-focus__row">
            <div class="today-focus__head">
              <q-icon
                name="mdi-sitemap-outline"
                size="16px"
                class="today-focus__icon"
              />

              <span class="today-focus__title">{{ tree.title }}</span>

              <q-badge
                v-if="tree.isActive"
                color="primary"
                outline
                :label="$t('Dailies.todayFocus.activeBadge')"
              />
            </div>

            <div class="today-focus__meta">
              {{ $t('Dailies.todayFocus.treeMeta', {
                mastered: tree.mastered,
                total: tree.total,
                active: tree.active
              }) }}
            </div>

            <q-linear-progress
              :value="tree.progress"
              color="primary"
              size="5px"
              rounded
              track-color="transparent"
              class="today-focus__bar"
            />
          </div>
        </TodayJumpArea>
      </div>

      <div v-else class="today-card__empty">
        {{ $t('Dailies.todayFocus.empty') }}
      </div>
    </q-card-section>
  </q-card>
</template>

<script setup>
import {computed} from 'vue'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import TodayJumpArea from '@/components/dailies/TodayJumpArea.vue'

import {useModuleInstance} from '@/composables/useModuleInstance'
import {useTodayJump} from '@/composables/useTodayJump'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {buildSkillTreeCatalog} from '@/data/skilltree/catalog'
import {collectFocusTreeSnapshots} from '@/data/skilltree/focusTrees'
import {
  resolveTodayFocusTreeTarget,
  resolveTodayFocusViewTarget
} from '@/data/dailies/todayTargets'

const props = defineProps({
  id: {
    type: [String, Number],
    required: true
  }
})

const {jumpTo} = useTodayJump()
const instance = useModuleInstance(props.id)
const skillTreeStore = useSkillTreeStore()
const settingsStore = useSkillTreeSettingsStore()

const moduleData = computed(() => instance.data.value ?? {})

const catalog = computed(() => buildSkillTreeCatalog({
  customSkillTrees: settingsStore.customSkillTrees ?? {},
  skillTreeTitles: settingsStore.skillTreeTitles ?? {},
  skillTreeOrder: settingsStore.skillTreeOrder ?? [],
  removedSeedTrees: settingsStore.removedSeedTrees ?? [],
}))

const focusTrees = computed(() =>
  collectFocusTreeSnapshots({
    catalog: catalog.value,
    savedTrees: skillTreeStore.savedTrees?.trees ?? {},
    hiddenTreeIds: settingsStore.hiddenSkillTrees ?? [],
    activeId: settingsStore.activeSkillTreeId,
    focusViewTreeIds: settingsStore.focusViewTreeIds,
    limit: 3
  }).map(tree => ({
    ...tree,
    target: resolveTodayFocusTreeTarget(tree.id)
  }))
)

function openFocusPage() {
  jumpTo(resolveTodayFocusViewTarget())
}
</script>

<style scoped lang="scss">
.today-card {
  overflow: hidden;
}

.today-card__head {
  gap: 8px;
  padding: 8px 12px;
  min-height: 44px;
}

.today-card__head-icon {
  flex: none;
  opacity: 0.75;
  color: var(--q-primary);
}

.today-card__title {
  min-width: 0;
  overflow: hidden;
  font-size: 13px;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.today-card__body {
  padding: 0 12px 12px;
}

.today-card__empty {
  padding: 4px 0;
  font-size: 12px;
  opacity: 0.7;
}

.today-focus__list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.today-focus__row-host {
  display: block;
  border-radius: 8px;
}

.today-focus__row {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 8px;
  border: 1px solid color-mix(in srgb, currentColor 10%, transparent);
  border-radius: 8px;
  background: color-mix(in srgb, currentColor 4%, transparent);
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.today-focus__row-host:hover .today-focus__row,
.today-focus__row-host:focus-visible .today-focus__row {
  border-color: color-mix(in srgb, var(--q-primary) 45%, transparent);
  background: color-mix(in srgb, var(--q-primary) 8%, transparent);
}

.today-focus__head {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.today-focus__icon {
  flex: none;
  color: var(--q-primary);
}

.today-focus__title {
  min-width: 0;
  overflow: hidden;
  font-size: 12px;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.today-focus__meta {
  font-size: 11px;
  opacity: 0.68;
  font-variant-numeric: tabular-nums;
}

.today-focus__bar {
  background: color-mix(in srgb, currentColor 12%, transparent);
}
</style>
