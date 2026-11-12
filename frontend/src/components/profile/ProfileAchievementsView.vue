<template>
  <div class="profile-achievements">
    <div
      v-for="achievement in achievements"
      :key="achievement.id"
      class="profile-achievements__row"
      :class="{'profile-achievements__row--locked': !achievement.unlocked}"
    >
      <q-avatar
        size="38px"
        :color="achievement.unlocked ? 'primary' : 'grey-7'"
        text-color="white"
        class="profile-achievements__icon"
      >
        <q-icon :name="achievement.icon" size="20px" />
      </q-avatar>

      <div class="profile-achievements__body">
        <div class="profile-achievements__title-row">
          <span class="profile-achievements__title">
            {{ achievement.title }}
          </span>

          <q-badge
            v-if="achievement.unlocked"
            color="primary"
            outline
            label="offen"
          />
        </div>

        <div class="text-caption text-grey-7">
          {{ achievement.description }}
        </div>

        <div
          v-if="!achievement.unlocked"
          class="profile-achievements__progress text-caption text-grey-7"
        >
          {{ achievement.progressLabel }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import {computed} from 'vue'

import {PROFILE_ACHIEVEMENTS} from '@/data/profile/profileAchievements'

const props = defineProps({
  stats: {
    type: Object,
    required: true
  }
})

function metricValue(metric) {
  return Number(props.stats[metric]) || 0
}

function formatValue(value, unit) {
  return `${value} ${unit}`
}

const achievements = computed(() => PROFILE_ACHIEVEMENTS.map(achievement => {
  const value = metricValue(achievement.metric)
  const unlocked = value >= achievement.target
  const progress = Math.min(value, achievement.target)

  return {
    ...achievement,
    value,
    unlocked,
    progressLabel: `${formatValue(progress, achievement.unit)} / `
      + formatValue(achievement.target, achievement.unit)
  }
}))
</script>

<style scoped lang="scss">
.profile-achievements {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.profile-achievements__row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 8px 4px;
}

.profile-achievements__row--locked {
  opacity: 0.62;
}

.profile-achievements__icon {
  flex: 0 0 auto;
  margin-top: 2px;
}

.profile-achievements__body {
  min-width: 0;
}

.profile-achievements__title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.profile-achievements__title {
  font-weight: 600;
}

.profile-achievements__progress {
  margin-top: 2px;
  font-variant-numeric: tabular-nums;
}
</style>
