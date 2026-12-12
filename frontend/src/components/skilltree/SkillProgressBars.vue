<template>
  <div class="skill-progress">
    <!-- MASTERY -->
    <div
      v-if="masteryDisplayMode !== 'off'"
      class="skill-progress__row"
    >
      <div class="skill-progress__head">
        <span class="skill-progress__label">Mastery</span>
        <span class="skill-progress__value">{{ masteryText }}</span>
      </div>

      <div
        v-if="masteryDisplayMode !== 'binary'"
        class="skill-progress__track"
      >
        <div
          class="skill-progress__fill"
          :style="{width: `${masteryPercent}%`}"
        />
      </div>
    </div>

    <!-- XP (WISSEN) -->
    <div
      v-if="xpDisplayMode !== 'off'"
      class="skill-progress__row"
    >
      <div class="skill-progress__head">
        <span class="skill-progress__label">XP</span>
        <span class="skill-progress__value">{{ xpText }}</span>
      </div>

      <div
        v-if="xpDisplayMode !== 'binary'"
        class="skill-progress__track"
      >
        <div
          class="skill-progress__fill skill-progress__fill--xp"
          :style="{width: `${xpPercent}%`}"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import {computed} from 'vue'

import {
  getLevelLabels,
  MASTERY_MAX,
  masteryLevelFromValue,
  masteryThresholdsFor,
  percentFromMastery,
  XP_MAX,
  xpLevelFromValue,
  xpPercentFromValue,
  xpThresholdsFor
} from '@/utils/skilltree/skillProgress'

const props = defineProps({
  mastery: {
    type: Number,
    default: 0
  },

  xp: {
    type: Number,
    default: 0
  },

  // Mastery-Cap des Trees (Dance 1000, Default 10000).
  masteryMax: {
    type: Number,
    default: MASTERY_MAX
  },

  // XP-Cap des Trees (Default 3000).
  xpMax: {
    type: Number,
    default: XP_MAX
  },

  // Gleiche Anzeige-Modi wie am Node/Detail-Panel.
  masteryDisplayMode: {
    type: String,
    default: 'bar'
  },

  xpDisplayMode: {
    type: String,
    default: 'off'
  },

  levelNamingStyle: {
    type: String,
    default: 'dreyfus'
  }
})

const masteryPercent = computed(
  () => percentFromMastery(props.mastery, props.masteryMax)
)

const xpPercent = computed(
  () => xpPercentFromValue(props.xp, props.xpMax)
)

const masteryLevel = computed(
  () => masteryLevelFromValue(
    props.mastery,
    masteryThresholdsFor(props.masteryMax)
  )
)

const xpLevel = computed(
  () => xpLevelFromValue(
    props.xp,
    xpThresholdsFor(props.xpMax)
  )
)

const levelLabels = computed(
  () => getLevelLabels(props.levelNamingStyle)
)

const masteryText = computed(() => {
  if (props.masteryDisplayMode === 'percent') {
    return `${masteryPercent.value} %`
  }

  if (props.masteryDisplayMode === 'levels') {
    return masteryLevel.value > 0
      ? `Level ${masteryLevel.value} · ${levelLabels.value[masteryLevel.value - 1]}`
      : 'Noch kein Level'
  }

  if (props.masteryDisplayMode === 'binary') {
    return masteryLevel.value > 0 ? 'Gelernt' : 'Nicht gelernt'
  }

  return `${props.mastery} / 10.000`
})

const xpText = computed(() => {
  if (props.xpDisplayMode === 'percent') {
    return `${xpPercent.value} %`
  }

  if (props.xpDisplayMode === 'levels') {
    return xpLevel.value > 0
      ? `Level ${xpLevel.value} · ${levelLabels.value[xpLevel.value - 1]}`
      : 'Noch kein Level'
  }

  if (props.xpDisplayMode === 'binary') {
    return props.xp > 0 ? 'Wissen vorhanden' : 'Kein Wissen'
  }

  return `${props.xp} / ${props.xpMax} XP`
})
</script>

<style scoped lang="scss">
.skill-progress {
  display: flex;
  flex-direction: column;
  gap: 10px;

  width: 100%;
}

.skill-progress__row {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.skill-progress__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.skill-progress__label {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;

  opacity: 0.6;
}

.skill-progress__value {
  font-size: 11px;
  font-variant-numeric: tabular-nums;

  opacity: 0.85;
}

.skill-progress__track {
  height: 6px;

  overflow: hidden;

  border-radius: 999px;

  background: rgba(127, 127, 127, 0.18);
}

.skill-progress__fill {
  height: 100%;

  border-radius: inherit;

  background: var(--q-primary);

  transition: width 0.3s ease;

  &--xp {
    background: #38bdf8;
  }
}
</style>
