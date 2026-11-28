<template>
  <div class="skill-badges">
    <!-- Seltenheit -->
    <span
      class="skill-badges__rarity"
      :style="{'--skill-badges-color': rarityColor}"
      :title="rarityLabel"
    >
      <q-icon
        name="mdi-diamond-stone"
        size="11px"
      />
      {{ rarityLabel }}
    </span>

    <!-- Status (AN/AUS-Anzeige; hier ohne Klick) -->
    <span
      class="skill-badges__state"
      :class="[
        `skill-badges__state--${state}`,
        {'skill-badges__state--mastered': mastered}
      ]"
      :title="stateLabel"
    >
      <span class="skill-badges__state-dot"/>

      {{ stateLabel }}

      <q-icon
        v-if="state === 'locked'"
        name="mdi-lock"
        size="11px"
      />

      <q-icon
        v-else-if="mastered"
        name="mdi-star"
        size="11px"
      />
    </span>

    <!-- Fokus-Stufe -->
    <span
      class="skill-badges__focus"
      :class="`skill-badges__focus--${focusTier}`"
      :title="focusLabel"
    >
      <q-icon
        :name="focusTier === 4 ? 'mdi-map-marker-path' : 'mdi-target'"
        size="15px"
      />

      <span class="skill-badges__focus-label">
        {{ Number(focusTier) ? focusBadge : 'Fokus' }}
      </span>
    </span>
  </div>
</template>

<script setup>
import {computed} from 'vue'
import {useI18n} from 'vue-i18n'

import {FOCUS_TIER_OPTIONS, focusTierBadge} from '@/data/skilltree/focusTiers'
import {MASTERY_MAX} from '@/utils/skilltree/skillProgress'

const props = defineProps({
  rarity: {
    type: String,
    default: 'common'
  },

  state: {
    type: String,
    default: 'available'
  },

  mastery: {
    type: Number,
    default: 0
  },

  // Mastery-Cap des Trees (Dance: 1000, Default 10000).
  masteryMax: {
    type: Number,
    default: MASTERY_MAX
  },

  focusTier: {
    type: Number,
    default: 0
  }
})

const {t} = useI18n()

// Gleiche Palette wie die Skill-Nodes (bewusst hier, weil die Badges auch
// außerhalb des Detail-Panels gerendert werden).
const RARITY_COLORS = {
  common: '#9ca3af',
  uncommon: '#22c55e',
  rare: '#3b82f6',
  epic: '#a855f7',
  legendary: '#f97316'
}

const rarityLabel = computed(() => t(`SkillTree.rarity.${props.rarity}`))

const rarityColor = computed(
  () => RARITY_COLORS[props.rarity] ?? RARITY_COLORS.common
)

// „Gemeistert“ hängt an der vollen Mastery, nicht am An/Aus-Zustand.
const mastered = computed(
  () => (Number(props.mastery) || 0) >= Number(props.masteryMax)
)

const stateActive = computed(
  () => props.state === 'active' || props.state === 'mastered'
)

const stateLabel = computed(() => {
  if (props.state === 'locked') {
    return 'Gesperrt'
  }

  if (mastered.value) {
    return stateActive.value ? 'Gemeistert (AN)' : 'Gemeistert (AUS)'
  }

  return stateActive.value ? 'Aktiv (AN)' : 'Verfügbar (AUS)'
})

const focusBadge = computed(() => focusTierBadge(props.focusTier))

const focusLabel = computed(() => FOCUS_TIER_OPTIONS.find(
  option => option.value === Number(props.focusTier)
)?.label ?? 'Kein Fokus')
</script>

<style scoped lang="scss">
.skill-badges {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}

.skill-badges__rarity,
.skill-badges__state {
  display: inline-flex;
  align-items: center;
  gap: 4px;

  height: 20px;
  padding: 0 7px;

  border-radius: 999px;

  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.06em;
  line-height: 1;
  text-transform: uppercase;
  white-space: nowrap;
}

.skill-badges__rarity {
  color: var(--skill-badges-color, #9ca3af);

  border: 1px solid currentColor;
  background: transparent;
}

.skill-badges__state {
  color: var(--skill-detail-state-color, #64748b);

  border: 1px solid currentColor;
  background: var(--skill-detail-state-bg, rgba(100, 116, 139, 0.12));

  &--available {
    --skill-detail-state-color: #0369a1;
    --skill-detail-state-bg: rgba(3, 105, 161, 0.1);
  }

  &--active {
    --skill-detail-state-color: #0f766e;
    --skill-detail-state-bg: rgba(15, 118, 110, 0.1);
  }

  &--locked {
    --skill-detail-state-color: #64748b;
    --skill-detail-state-bg: rgba(100, 116, 139, 0.12);
  }

  &--mastered {
    --skill-detail-state-color: #b45309;
    --skill-detail-state-bg: rgba(180, 83, 9, 0.1);
  }
}

.skill-badges__state-dot {
  width: 6px;
  height: 6px;

  border-radius: 50%;

  background: currentColor;
}

.skill-badges__focus {
  --focus-color: #64748b;
  --focus-bg: rgba(100, 116, 139, 0.1);

  display: inline-flex;
  align-items: center;
  gap: 4px;

  height: 22px;
  padding: 0 8px;

  border: 1px solid currentColor;
  border-radius: 999px;

  background: var(--focus-bg);
  color: var(--focus-color);

  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  white-space: nowrap;

  &--1 {
    --focus-color: #0891b2;
    --focus-bg: rgba(8, 145, 178, 0.12);
  }

  &--2 {
    --focus-color: #b45309;
    --focus-bg: rgba(180, 83, 9, 0.12);
  }

  &--3 {
    --focus-color: #be185d;
    --focus-bg: rgba(190, 24, 93, 0.14);

    box-shadow: 0 0 8px rgba(190, 24, 93, 0.35);
  }

  &--4 {
    --focus-color: #6d28d9;
    --focus-bg: rgba(124, 58, 237, 0.14);

    box-shadow: 0 0 8px rgba(124, 58, 237, 0.35);
  }
}

.skill-badges__focus-label {
  line-height: 1;
}

body.body--dark .skill-badges__state {
  &--available {
    --skill-detail-state-color: #7dd3fc;
    --skill-detail-state-bg: rgba(125, 211, 252, 0.12);
  }

  &--active {
    --skill-detail-state-color: #5eead4;
    --skill-detail-state-bg: rgba(94, 234, 212, 0.12);
  }

  &--locked {
    --skill-detail-state-color: #94a3b8;
    --skill-detail-state-bg: rgba(148, 163, 184, 0.12);
  }

  &--mastered {
    --skill-detail-state-color: #fbbf24;
    --skill-detail-state-bg: rgba(251, 191, 36, 0.12);
  }
}

body.body--dark .skill-badges__focus {
  --focus-color: #94a3b8;
  --focus-bg: rgba(148, 163, 184, 0.12);

  &--1 {
    --focus-color: #67e8f9;
    --focus-bg: rgba(103, 232, 249, 0.14);
  }

  &--2 {
    --focus-color: #fbbf24;
    --focus-bg: rgba(251, 191, 36, 0.14);
  }

  &--3 {
    --focus-color: #f9a8d4;
    --focus-bg: rgba(249, 168, 212, 0.16);

    box-shadow: 0 0 10px rgba(249, 168, 212, 0.4);
  }

  &--4 {
    --focus-color: #a78bfa;
    --focus-bg: rgba(167, 139, 250, 0.16);

    box-shadow: 0 0 10px rgba(167, 139, 250, 0.4);
  }
}
</style>
