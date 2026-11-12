<template>
  <div class="profile-stats">
    <div
      v-for="tile in tiles"
      :key="tile.label"
      class="profile-stats__tile"
    >
      <q-icon
        :name="tile.icon"
        size="22px"
        class="profile-stats__icon"
      />

      <div class="profile-stats__value">
        {{ tile.value }}
      </div>

      <div class="profile-stats__label">
        {{ tile.label }}
      </div>
    </div>
  </div>
</template>

<script setup>
import {computed} from 'vue'

const props = defineProps({
  stats: {
    type: Object,
    required: true
  }
})

const tiles = computed(() => [
  {
    label: 'Quests erledigt',
    value: props.stats.quests,
    icon: 'mdi-check-decagram-outline'
  },
  {
    label: 'Skill-Reps',
    value: props.stats.reps,
    icon: 'mdi-dumbbell'
  },
  {
    label: 'Trainingszeit',
    value: props.stats.trainingSecondsLabel,
    icon: 'mdi-timer-outline'
  },
  {
    label: 'Aktive Tage',
    value: props.stats.activeDays,
    icon: 'mdi-calendar-check-outline'
  },
  {
    label: 'Gemeisterte Skills',
    value: props.stats.masteredSkills,
    icon: 'mdi-star-four-points-outline'
  },
  {
    label: 'Charakter-XP',
    value: props.stats.xp,
    icon: 'mdi-lightning-bolt-outline'
  }
])
</script>

<style scoped lang="scss">
.profile-stats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

@media (min-width: 600px) {
  .profile-stats {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

.profile-stats__tile {
  position: relative;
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

.profile-stats__icon {
  margin-bottom: 4px;
  color: var(--q-primary);
}

.profile-stats__value {
  font-size: 1.35rem;
  font-weight: 700;
  line-height: 1.1;
  word-break: break-word;
}

.profile-stats__label {
  font-size: 0.72rem;
  color: color-mix(in srgb, currentColor 62%, transparent);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
</style>
