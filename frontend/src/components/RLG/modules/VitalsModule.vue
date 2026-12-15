<template>
  <q-card
    class="rlg-module"
    :square="windowWidth < contentMaxWidth"
  >
    <q-card-section class="q-py-sm">
      <div
        v-if="modelData.title"
        class="h-2 q-mb-xs"
        :style="'font-size:' + rlgSettingsStore.settings.moduleTitleSize + 'px'"
      >
        {{ modelData.title }}
      </div>

      <!-- Drei Werte-Balken: XP und Mastery live, HP vorerst Demo. -->
      <div
        v-for="bar in bars"
        :key="bar.key"
        class="vitals-bar"
        :style="{ '--vitals-color': bar.color }"
      >
        <!-- Über dem XP-Balken: aktuelle Charakter-Stufe. -->
        <div
          v-if="bar.level !== null"
          class="vitals-bar__level"
        >
          {{ $t('RLG.vitals.level') }} {{ bar.level }}
        </div>

        <div class="vitals-bar__head">
          <span class="vitals-bar__label">{{ bar.label }}</span>
          <span class="vitals-bar__value">
            {{ bar.valueLabel }}
          </span>
        </div>

        <q-linear-progress
          class="vitals-bar__progress"
          rounded
          size="12px"
          :value="bar.value"
          :color="bar.color"
        />
      </div>
    </q-card-section>
  </q-card>
</template>

<script setup>
import {computed, onMounted, onUnmounted, ref} from 'vue'
import {debounce, getCssVar} from 'quasar'

import {rewardStyles} from '@/data/rewardStyles'
import {useRLGSettingsStore} from '@/stores/RLG/settings-store'
import {useModulePageStore} from '@/composables/useModuleInstance'
import {useCharacterStats} from '@/composables/useCharacterStats'
import {contentMaxWidth} from '@/utils/layoutUtils'

// Anzeige-Obergrenze der Mastery-Leiste (bewusst größer als ein einzelner
// Skill-Cap, damit die Gesamt-Mastery über alle Skills hineinpasst).
const MASTERY_BAR_MAX = 100000
const HP_DEMO = Object.freeze({value: 68, max: 100})

const props = defineProps({
  id: {
    type: String,
    required: true
  }
})

// region VARIABLES

// framework
const rlgSettingsStore = useRLGSettingsStore()
const modulePageStore = useModulePageStore()
const {stats} = useCharacterStats()

const modelData = computed(() => {
  return modulePageStore.findModule(props.id)?.data?.[0] ?? {}
})

const windowWidth = ref(window.innerWidth)

/**
 * Begrenzt einen Wert auf 0…1 für q-linear-progress.
 * @param {number} current
 * @param {number} max
 * @returns {number}
 */
function ratio(current, max) {
  const safeMax = Number(max) || 0

  if (safeMax <= 0) {
    return 0
  }

  return Math.min(1, Math.max(0, (Number(current) || 0) / safeMax))
}

const bars = computed(() => {
  const levelXp = Number(stats.value.levelXp) || 0
  const xpPerLevel = Number(stats.value.xpPerLevel) || 0
  const masteryTotal = Number(stats.value.masteryTotal) || 0
  const hp = Number(modelData.value.hp ?? HP_DEMO.value)
  const hpMax = Number(modelData.value.hpMax ?? HP_DEMO.max)

  return [
    {
      key: 'xp',
      label: 'XP',
      level: Number(stats.value.level) || 1,
      value: ratio(levelXp, xpPerLevel),
      valueLabel: `${levelXp.toLocaleString()} / ${xpPerLevel.toLocaleString()}`,
      // Gleiche Farbe wie die XP-Floating-Animation.
      color: rewardStyles.xp.color
    },
    {
      key: 'mastery',
      label: 'MASTERY',
      level: null,
      value: ratio(masteryTotal, MASTERY_BAR_MAX),
      valueLabel: `${masteryTotal.toLocaleString()} / ${MASTERY_BAR_MAX.toLocaleString()}`,
      // Gleiche Farbe wie die Mastery-Floating-Animation.
      color: rewardStyles.mastery.color
    },
    {
      key: 'hp',
      label: 'HP',
      level: null,
      value: ratio(hp, hpMax),
      valueLabel: `${hp.toLocaleString()} / ${hpMax.toLocaleString()}`,
      color: getCssVar('negative') || '#c10015'
    }
  ]
})

// endregion

// region LIFECYCLE HOOKS

const handleResize = debounce(() => {
  windowWidth.value = window.innerWidth
}, 100)

onMounted(() => {
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
})

// endregion
</script>

<style lang="scss">
.vitals-bar + .vitals-bar {
  margin-top: 8px;
}

.vitals-bar__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 2px;
}

// Stufe über dem XP-Balken: klein, gesperrt, in der XP-Farbe.
.vitals-bar__level {
  margin-bottom: 2px;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--vitals-color);
  text-shadow:
    0 0 6px color-mix(in srgb, var(--vitals-color) 75%, transparent),
    0 0 14px color-mix(in srgb, var(--vitals-color) 40%, transparent);
}

.vitals-bar__label {
  font-size: 10px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  opacity: 0.75;
}

.vitals-bar__value {
  font-size: 10px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  color: var(--vitals-color, inherit);
  text-shadow:
    0 0 6px color-mix(in srgb, var(--vitals-color) 75%, transparent),
    0 0 14px color-mix(in srgb, var(--vitals-color) 40%, transparent);
}

// Neon: heller Verlauf im Balken, dunkler Track, weicher Außen-Glow.
.vitals-bar__progress {
  filter: drop-shadow(
    0 0 5px color-mix(in srgb, var(--vitals-color) 65%, transparent)
  );
}

// Nicht ausgefüllter Teil: gleiches Design wie der Balken, aber 80 % Dark-Mix.
.vitals-bar__progress .q-linear-progress__track {
  opacity: 1;
  background-color: transparent;
  background-image: linear-gradient(
    90deg,
    color-mix(in srgb, var(--vitals-color) 20%, #000 80%),
    color-mix(in srgb, var(--vitals-color) 30%, #000 70%)
  );
  box-shadow:
    inset 0 1px 2px rgba(255, 255, 255, 0.12),
    0 0 6px color-mix(in srgb, var(--vitals-color) 25%, transparent);
}

.vitals-bar__progress .q-linear-progress__model {
  background-image: linear-gradient(
    90deg,
    var(--vitals-color),
    color-mix(in srgb, var(--vitals-color) 55%, white)
  );
  box-shadow:
    0 0 6px var(--vitals-color),
    0 0 16px color-mix(in srgb, var(--vitals-color) 55%, transparent),
    inset 0 1px 2px rgba(255, 255, 255, 0.45);
}
</style>
