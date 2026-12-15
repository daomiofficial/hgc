<template>
  <wrapper-card>
    <q-card-section class="q-pb-none">
      <q-tabs
        v-model="characterView"
        dense
      >
        <q-tab
          name="overview"
          :label="$t('statistics.character.tabOverview')"
        />

        <q-tab
          name="history"
          :label="$t('statistics.character.tabHistory')"
        />
      </q-tabs>
    </q-card-section>

    <q-separator/>
  </wrapper-card>

  <template v-if="characterView === 'overview'">
  <!-- BLOCK 1: Level & Charakter-XP -->
  <wrapper-card>
    <q-card-section>
      <div class="character-block__head">
        <div>
          <div class="character-block__eyebrow">
            {{ $t('statistics.character.xpTitle') }}
          </div>

          <div
            class="character-level"
            :style="levelGradientStyle"
          >
            {{ $t('statistics.character.level', {level: stats.level}) }}
          </div>

          <div class="text-caption text-grey-7">
            {{ $t('statistics.character.xpToLevel', {
              current: stats.levelXp,
              max: stats.xpPerLevel,
              next: stats.level + 1
            }) }}
          </div>
        </div>

        <div class="character-xp-total">
          <div class="character-xp-total__value">
            {{ formatXp(stats.xp) }}
          </div>

          <div class="character-xp-total__label">
            {{ $t('statistics.character.xpTotal') }}
          </div>
        </div>
      </div>

      <q-linear-progress
        :value="stats.levelProgress"
        color="primary"
        size="10px"
        rounded
        track-color="transparent"
        class="q-mt-md"
      />

      <div class="character-subhead">
        {{ $t('statistics.character.xpSources') }}
      </div>

      <div class="character-xp-sources">
        <div
          v-for="source in xpSources"
          :key="source.key"
          class="character-xp-source"
        >
          <div class="character-xp-source__row">
            <span>{{ source.label }}</span>

            <span class="character-xp-source__value">
              {{ formatXp(source.xp) }} XP
            </span>
          </div>

          <q-linear-progress
            :value="source.share"
            color="primary"
            size="5px"
            rounded
            track-color="transparent"
          />

          <div class="character-xp-source__meta">
            {{ formatXp(source.count) }} × {{ source.factor }} XP
          </div>
        </div>
      </div>
    </q-card-section>
  </wrapper-card>

  <!-- BLOCK 2: Mastery & Skill-XP -->
  <wrapper-card>
    <q-card-section>
      <div class="character-block__eyebrow">
        {{ $t('statistics.character.masterySkillXp') }}
      </div>

      <div class="character-tiles">
        <div
          v-for="tile in masteryTiles"
          :key="tile.label"
          class="character-tile"
        >
          <q-icon
            :name="tile.icon"
            size="20px"
            class="character-tile__icon"
          />

          <div class="character-tile__value">
            {{ tile.value }}
          </div>

          <div class="character-tile__label">
            {{ tile.label }}
          </div>
        </div>
      </div>

      <div class="character-subhead">
        {{ $t('statistics.character.masteryLevel') }}
      </div>

      <div class="character-levels">
        <div
          v-for="level in stats.masteryLevels"
          :key="level.level"
          class="character-level-row"
        >
          <span class="character-level-row__label">
            {{ level.level }} · {{ level.label }}
          </span>

          <q-linear-progress
            :value="masteryLevelShare(level.count)"
            color="primary"
            size="6px"
            rounded
            track-color="transparent"
          />

          <span class="character-level-row__count">
            {{ level.count }}
          </span>
        </div>
      </div>

      <template v-if="stats.topSkills.length > 0">
        <div class="character-subhead">
          {{ $t('statistics.character.topSkills') }}
        </div>

        <div class="character-top">
          <div
            v-for="skill in stats.topSkills"
            :key="`${skill.treeId}:${skill.id}`"
            class="character-top__row"
          >
            <div class="character-top__main">
              <div class="character-top__title">
                {{ skill.title }}
              </div>

              <div class="text-caption text-grey-7">
                {{ skill.treeTitle }} · {{ skill.mastery }} /
                {{ skill.masteryMax ?? MASTERY_MAX }}
              </div>
            </div>

            <q-badge
              color="primary"
              outline
              :label="$t('statistics.character.level', {level: skill.masteryLevel})"
            />

            <q-linear-progress
              :value="skill.mastery / (skill.masteryMax ?? MASTERY_MAX)"
              color="primary"
              size="5px"
              rounded
              track-color="transparent"
              class="character-top__bar"
            />
          </div>
        </div>
      </template>
    </q-card-section>
  </wrapper-card>

  <!-- BLOCK 3: Charakterpunkte -->
  <wrapper-card>
    <q-card-section>
      <div class="character-block__head">
        <div>
          <div class="character-block__eyebrow">
            {{ $t('statistics.character.characterPoints') }}
          </div>

          <div class="text-caption text-grey-7">
            {{ $t('statistics.character.characterPointsHint') }}
          </div>
        </div>

        <div class="character-xp-total">
          <div class="character-xp-total__value">
            {{ stats.characterPointTotal }}
          </div>

          <div class="character-xp-total__label">
            {{ $t('statistics.character.pointsTotal') }}
          </div>
        </div>
      </div>

      <div class="character-points-grid">
        <div
          v-for="stat in pointStats"
          :key="stat.id"
          class="character-point"
        >
          <div class="character-point__head">
            <q-icon
              :name="stat.icon"
              :color="stat.color"
              size="20px"
            />

            <span class="character-point__short">
              {{ characterPointShort(stat) }}
            </span>
          </div>

          <div class="character-point__value">
            {{ stat.value }}
          </div>

          <div class="character-point__label">
            {{ stat.label }}
          </div>

          <q-linear-progress
            :value="pointShare(stat.value)"
            :color="stat.color"
            size="6px"
            rounded
            track-color="transparent"
            class="character-point__bar"
          />
        </div>
      </div>

      <div
        v-if="!hasCharacterPoints"
        class="text-caption text-grey-7 q-mt-sm"
      >
        {{ $t('statistics.character.noCharacterPoints') }}
      </div>
    </q-card-section>
  </wrapper-card>
  </template>

  <CharacterHistoryPanel v-else/>
</template>

<script setup>
import {computed, onMounted} from 'vue'
import {storeToRefs} from 'pinia'

import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import CharacterHistoryPanel from '@/components/statistics/CharacterHistoryPanel.vue'
import {useCharacterStats} from '@/composables/useCharacterStats'
import {
  CHARACTER_POINT_BAR_MAX,
  CHARACTER_POINT_STATS,
  characterPointColor,
  characterPointShort
} from '@/data/profile/characterPoints'
import {resolveHeaderGradient} from '@/data/headerGradients'
import {useStoreConfig} from '@/stores/storeConfig'
import {useStoreNutrition} from '@/stores/nutrition/storeNutrition'
import {useStoreStatisticsUi} from '@/stores/storeStatisticsUi'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {MASTERY_MAX} from '@/utils/skilltree/skillProgress'

const numberFormatter = new Intl.NumberFormat('de-DE')

const {stats} = useCharacterStats()

const storeConfig = useStoreConfig()
const nutritionStore = useStoreNutrition()
const skillTreeStore = useSkillTreeStore()
const skillTreeSettingsStore = useSkillTreeSettingsStore()
const storeStatisticsUi = useStoreStatisticsUi()
const {characterView} = storeToRefs(storeStatisticsUi)

// Level-Schrift nutzt denselben Verlauf wie der Header. Über eine
// CSS-Variable bleibt der Fallback (Primary) in älteren Browsern erhalten.
const levelGradientStyle = computed(() => ({
  '--character-level-gradient':
    resolveHeaderGradient(storeConfig.settings.headerGradient).css
}))

onMounted(async () => {
  await Promise.all([
    nutritionStore.loadStore(),
    skillTreeStore.ensureLoaded(),
    skillTreeSettingsStore.loadStore()
  ])
})

const xpSources = computed(() => (
  stats.value.xpSources.map(source => ({
    ...source,
    share: stats.value.xp > 0
      ? source.xp / stats.value.xp
      : 0
  }))
))

const masteryTiles = computed(() => [
  {
    label: 'Skills gesamt',
    value: stats.value.totalSkills,
    icon: 'mdi-account-multiple-outline'
  },
  {
    label: 'Aktiv',
    value: stats.value.activeSkills,
    icon: 'mdi-play-circle-outline'
  },
  {
    label: 'Gemeistert',
    value: stats.value.masteredSkills,
    icon: 'mdi-star-four-points-outline'
  },
  {
    label: 'Ø Mastery',
    value: `${stats.value.masteryAveragePercent} %`,
    icon: 'mdi-chart-donut'
  },
  {
    label: 'Skill-XP',
    value: formatXp(stats.value.skillXpTotal),
    icon: 'mdi-lightning-bolt-outline'
  },
  {
    label: 'Ø XP-Level',
    value: stats.value.skillsWithXp > 0
      ? stats.value.skillXpAverageLevel
      : '–',
    icon: 'mdi-stairs-up'
  }
])

const masteryLevelTotal = computed(() => (
  stats.value.masteryLevels.reduce(
    (sum, level) => sum + level.count,
    0
  )
))

const pointStats = computed(() => (
  CHARACTER_POINT_STATS.map(stat => ({
    ...stat,
    color: characterPointColor(
      stat,
      skillTreeSettingsStore.characterPointPalette || 'default'
    ),
    value: Number(stats.value.characterPoints?.[stat.id]) || 0
  }))
))

const pointMax = computed(() => (
  Math.max(
    CHARACTER_POINT_BAR_MAX,
    ...pointStats.value.map(stat => stat.value)
  )
))

const hasCharacterPoints = computed(() => (
  stats.value.characterPointTotal > 0
))

function formatXp(value) {
  return numberFormatter.format(Number(value) || 0)
}

function masteryLevelShare(count) {
  return masteryLevelTotal.value > 0
    ? count / masteryLevelTotal.value
    : 0
}

function pointShare(value) {
  return pointMax.value > 0
    ? Math.min(Math.max(value, 0) / pointMax.value, 1)
    : 0
}
</script>

<style scoped lang="scss">
.character-block__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.character-block__eyebrow {
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: color-mix(in srgb, currentColor 62%, transparent);
}

.character-level {
  margin-top: 2px;
  font-size: 1.8rem;
  font-weight: 700;
  line-height: 1.1;
  color: var(--q-primary);
}

/*
 * Optionaler Header-Verlauf als Textfüllung. Der Fallback bleibt die
 * Primary-Farbe, falls der Browser `background-clip: text` nicht kann.
 */
@supports ((-webkit-background-clip: text) or (background-clip: text)) {
  .character-level {
    background: var(--character-level-gradient, var(--q-primary));
    -webkit-background-clip: text;
    background-clip: text;
    -webkit-text-fill-color: transparent;
    color: transparent;
  }
}

.character-xp-total {
  flex: none;
  text-align: right;
}

.character-xp-total__value {
  font-size: 1.35rem;
  font-weight: 700;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}

.character-xp-total__label {
  font-size: 0.72rem;
  color: color-mix(in srgb, currentColor 62%, transparent);
}

.character-subhead {
  margin: 20px 0 8px;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: color-mix(in srgb, currentColor 62%, transparent);
}

.character-xp-sources {
  display: grid;
  gap: 12px;
}

.character-xp-source__row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 4px;
}

.character-xp-source__value {
  font-variant-numeric: tabular-nums;
}

.character-xp-source__meta {
  margin-top: 3px;
  font-size: 0.7rem;
  color: color-mix(in srgb, currentColor 52%, transparent);
  font-variant-numeric: tabular-nums;
}

.character-tiles,
.character-points-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

@media (min-width: 600px) {
  .character-tiles,
  .character-points-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

.character-tile {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-height: 92px;
  padding: 14px;
  border: 1px solid color-mix(in srgb, currentColor 14%, transparent);
  border-radius: 12px;
  background:
    linear-gradient(
      145deg,
      color-mix(in srgb, var(--q-primary) 10%, transparent),
      transparent 65%
    );
}

.character-tile__icon {
  margin-bottom: 4px;
  color: var(--q-primary);
}

.character-tile__value {
  font-size: 1.35rem;
  font-weight: 700;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}

.character-tile__label {
  font-size: 0.72rem;
  color: color-mix(in srgb, currentColor 62%, transparent);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.character-levels {
  display: grid;
  gap: 8px;
}

.character-level-row {
  display: grid;
  grid-template-columns: minmax(120px, 1.2fr) 2fr 32px;
  align-items: center;
  gap: 10px;
}

.character-level-row__label {
  font-size: 0.78rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.character-level-row__count {
  text-align: right;
  font-variant-numeric: tabular-nums;
  font-size: 0.78rem;
}

.character-top {
  display: grid;
  gap: 12px;
}

.character-top__row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
}

.character-top__title {
  font-size: 0.85rem;
  font-weight: 500;
}

.character-top__bar {
  grid-column: 1 / -1;
}

.character-point {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-height: 108px;
  padding: 12px;
  border: 1px solid color-mix(in srgb, currentColor 14%, transparent);
  border-radius: 12px;
  background:
    linear-gradient(
      145deg,
      color-mix(in srgb, currentColor 6%, transparent),
      transparent 65%
    );
}

.character-point__head {
  display: flex;
  align-items: center;
  gap: 6px;
}

.character-point__short {
  font-size: 0.66rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: color-mix(in srgb, currentColor 62%, transparent);
}

.character-point__value {
  margin-top: 2px;
  font-size: 1.35rem;
  font-weight: 700;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}

.character-point__label {
  font-size: 0.72rem;
  color: color-mix(in srgb, currentColor 62%, transparent);
}

.character-point__bar {
  margin-top: auto;
}
</style>
