<template>
  <button
    type="button"
    class="skill-orb toolbar-btn"
    :class="[
    `skill-orb--${state}`,
    `skill-orb--${styleType}`,
    animation ? `skill-orb--animation-${animation}` : ''
  ]"
    :aria-label="skillOrbLabel"
    :disabled="state === 'locked'"
    @pointerdown.stop
    @click.stop="handleClick"
    @animationend="handleAnimationEnd"
  >
    <!-- MAGIC GEM ENERGY RING -->
    <span
      v-if="styleType === 'gem' && animation === 'activate'"
      class="skill-orb__energy-ring"
    />

    <!-- MAGIC GEM ENERGY PARTICLES -->
    <span
      v-if="styleType === 'gem' && animation === 'activate'"
      class="skill-orb__particles"
    >
    <span class="skill-orb__particle skill-orb__particle--1"/>
    <span class="skill-orb__particle skill-orb__particle--2"/>
    <span class="skill-orb__particle skill-orb__particle--3"/>
    <span class="skill-orb__particle skill-orb__particle--4"/>
  </span>

    <!-- DEFAULT ORB -->
    <template v-if="styleType === 'default'">
      <span class="skill-orb__core"/>
      <span class="skill-orb__highlight"/>
    </template>

    <!-- MAGIC GEM -->
    <template v-else-if="styleType === 'gem'">
      <span class="skill-orb__gem">
        <span class="skill-orb__gem-core"/>
        <span class="skill-orb__gem-facet skill-orb__gem-facet--left"/>
        <span class="skill-orb__gem-facet skill-orb__gem-facet--right"/>
        <span class="skill-orb__gem-highlight"/>
      </span>
    </template>

    <!-- CRYSTAL -->
    <template v-else-if="styleType === 'crystal'">

      <!-- ENERGY RING -->
      <span class="skill-orb__crystal-ring"/>

      <!-- CRYSTAL -->
      <span class="skill-orb__crystal">
        <span class="skill-orb__crystal-body"/>
        <span class="skill-orb__crystal-core"/>
        <span class="skill-orb__crystal-beam"/>
        <span class="skill-orb__crystal-facet skill-orb__crystal-facet--left"/>
        <span class="skill-orb__crystal-facet skill-orb__crystal-facet--right"/>
        <span class="skill-orb__crystal-highlight"/>
      </span>

    </template>
  </button>
</template>

<script setup>
import {computed, watch, ref} from 'vue'

const props = defineProps({
  state: {
    type: String,
    default: 'locked'
  },

  styleType: {
    type: String,
    default: 'default'
  }
})

const emit = defineEmits(['click'])

const animation = ref('')

// WATCH ORB STATE
watch(
  () => props.state,
  (newState, oldState) => {
    if (newState === oldState) {
      return
    }

    if (oldState === 'available' && newState === 'active') {
      animation.value = 'activate'
    }

    if (oldState === 'active' && newState === 'available') {
      animation.value = 'deactivate'
    }
  }
)

// HANDLE ANIMATION END
const handleAnimationEnd = () => {
  animation.value = ''
}

// HANDLE ORB CLICK
const handleClick = () => {
  emit('click')
}

// ORB ACCESSIBILITY LABEL
const skillOrbLabel = computed(() => {
  const labels = {
    locked: 'Skill locked',
    available: 'Activate skill',
    active: 'Deactivate skill',
    mastered: 'Skill mastered'
  }

  return labels[props.state] || 'Skill'
})
</script>

<style lang="scss" scoped>

.skill-orb {
  position: absolute;
  z-index: 5;
  left: 50%;
  bottom: -11px;
  width: 22px;
  height: 22px;
  padding: 0;
  border: 1px solid var(--skill-node-rarity-color);
  border-radius: 50%;
  background: rgba(15, 15, 25, 0.95);
  cursor: pointer;
  transform: translateX(-50%);

  box-shadow: 0 0 6px var(--skill-node-rarity-color),
  0 0 15px var(--skill-node-rarity-color),
  0 0 10px rgba(0, 0, 0, 0.5);

  transition: transform 0.15s ease,
  box-shadow 0.2s ease,
  background 0.2s ease,
  border-color 0.2s ease;

  &:hover {
    transform: translateX(-50%) scale(1.18);

    box-shadow: 0 0 8px var(--skill-node-rarity-color),
    0 0 20px var(--skill-node-rarity-color);
  }

  &:active {
    transform: translateX(-50%) scale(0.92);
  }
}


// ORB CORE
.skill-orb__core {
  position: absolute;
  inset: 4px;
  border-radius: 50%;
  background: var(--skill-node-rarity-color);

  box-shadow: 0 0 7px var(--skill-node-rarity-color),
  inset 1px 1px 2px rgba(255, 255, 255, 0.75);

  transition: background 0.2s ease,
  box-shadow 0.2s ease;
}


// ORB HIGHLIGHT
.skill-orb__highlight {
  position: absolute;
  top: 4px;
  left: 5px;
  width: 5px;
  height: 3px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.8);
  transform: rotate(-35deg);
  pointer-events: none;
}


// AVAILABLE
.skill-orb--available:not(.skill-orb--gem) {
  animation: skill-orb-pulse 2s ease-in-out infinite;
}


// ACTIVE
.skill-orb--active {
  background: var(--skill-node-rarity-color);

  box-shadow: 0 0 9px var(--skill-node-rarity-color),
  0 0 22px var(--skill-node-rarity-color);

  .skill-orb__core {
    background: white;

    box-shadow: 0 0 5px white,
    0 0 10px var(--skill-node-rarity-color),
    inset 1px 1px 2px rgba(255, 255, 255, 0.9);
  }
}


// LOCKED
.skill-orb--locked {
  border-color: rgba(120, 120, 120, 0.5);
  background: rgba(10, 10, 15, 0.8);
  cursor: not-allowed;
  box-shadow: none;

  .skill-orb__core {
    background: rgba(100, 100, 110, 0.35);
    box-shadow: none;
  }

  .skill-orb__highlight {
    opacity: 0.2;
  }
}


// MASTERED
.skill-orb--mastered {
  // Mastered soll optisch identisch zu "active" aussehen,
  // darf aber nicht anklickbar/deaktivierbar sein.
  background: var(--skill-node-rarity-color);

  box-shadow: 0 0 7px var(--skill-node-rarity-color),
  0 0 18px var(--skill-node-rarity-color);

  cursor: default;

  .skill-orb__core {
    background: white;

    box-shadow: 0 0 5px white,
    0 0 10px var(--skill-node-rarity-color),
    inset 1px 1px 2px rgba(255, 255, 255, 0.9);
  }
}


// ORB PULSE
@keyframes skill-orb-pulse {
  0%, 100% {
    box-shadow: 0 0 5px var(--skill-node-rarity-color),
    0 0 10px var(--skill-node-rarity-color);
  }

  50% {
    box-shadow: 0 0 7px var(--skill-node-rarity-color),
    0 0 18px var(--skill-node-rarity-color);
  }
}

// MAGIC GEM
.skill-orb--gem {
  border: none;
  outline: none;
  padding: 0;
  background: transparent;
  box-shadow: none;
  appearance: none;
  overflow: visible;

  animation: none;

  // Gem itself
  .skill-orb__gem {
    position: absolute;
    top: 50%;
    left: 50%;
    width: 18px;
    height: 18px;

    transform: translate(-50%, -50%) rotate(45deg);

    filter: drop-shadow(0 0 4px var(--skill-node-rarity-color)) drop-shadow(0 0 7px rgba(255, 255, 255, 0.15));

    transition: transform 0.2s ease,
    filter 0.2s ease;
  }

  // Main crystal body
  .skill-orb__gem-core {
    position: absolute;
    inset: 0;

    border: 1px solid rgba(255, 255, 255, 0.55);
    border-radius: 3px;

    background: linear-gradient(
      135deg,
      rgba(255, 255, 255, 0.8) 0%,
      var(--skill-node-rarity-color) 28%,
      var(--skill-node-rarity-color) 70%,
      rgba(0, 0, 0, 0.45) 100%
    );

    box-shadow: inset 2px 2px 3px rgba(255, 255, 255, 0.5),
    inset -2px -2px 3px rgba(0, 0, 0, 0.35);
  }

  // Left facet
  .skill-orb__gem-facet--left {
    position: absolute;
    left: 1px;
    top: 2px;
    width: 5px;
    height: 14px;

    background: rgba(255, 255, 255, 0.2);

    clip-path: polygon(
      0 0,
      100% 18%,
      100% 82%,
      0 100%
    );
  }

  // Right facet
  .skill-orb__gem-facet--right {
    position: absolute;
    right: 1px;
    top: 2px;
    width: 5px;
    height: 14px;

    background: rgba(0, 0, 0, 0.2);

    clip-path: polygon(
      0 18%,
      100% 0,
      100% 100%,
      0 82%
    );
  }

  // Gem highlight
  .skill-orb__gem-highlight {
    position: absolute;
    top: 2px;
    left: 3px;
    width: 5px;
    height: 2px;

    border-radius: 50%;
    background: rgba(255, 255, 255, 0.9);

    transform: rotate(-35deg);

    pointer-events: none;
  }

  // Hover
  &:hover {
    transform: translateX(-50%) scale(1.15);

    box-shadow: none;

    .skill-orb__gem {
      transform: translate(-50%, -50%) rotate(45deg) scale(1.08);

      filter: drop-shadow(0 0 5px var(--skill-node-rarity-color)) drop-shadow(0 0 10px var(--skill-node-rarity-color));
    }
  }

  // Active
  &.skill-orb--active {
    .skill-orb__gem {
      filter: drop-shadow(0 0 5px white) drop-shadow(0 0 10px var(--skill-node-rarity-color)) drop-shadow(0 0 18px var(--skill-node-rarity-color));
    }

    .skill-orb__gem-core {
      background: linear-gradient(
        135deg,
        white 0%,
        rgba(255, 255, 255, 0.85) 20%,
        var(--skill-node-rarity-color) 55%,
        white 100%
      );

      box-shadow: inset 2px 2px 3px white,
      inset -2px -2px 3px rgba(0, 0, 0, 0.2);
    }
  }

  // Locked
  &.skill-orb--locked {
    opacity: 0.4;

    .skill-orb__gem {
      filter: grayscale(1);
    }

    .skill-orb__gem-core {
      background: linear-gradient(
        135deg,
        rgba(255, 255, 255, 0.25),
        rgba(70, 70, 80, 0.5)
      );

      border-color: rgba(150, 150, 160, 0.35);
      box-shadow: none;
    }
  }

  // Mastered — wie "active" (kein separater Mastered-Look für Gem)
  &.skill-orb--mastered {
    .skill-orb__gem {
      filter: drop-shadow(0 0 5px white) drop-shadow(0 0 10px var(--skill-node-rarity-color)) drop-shadow(0 0 18px var(--skill-node-rarity-color));
    }

    .skill-orb__gem-core {
      background: linear-gradient(
        135deg,
        white 0%,
        rgba(255, 255, 255, 0.85) 20%,
        var(--skill-node-rarity-color) 55%,
        white 100%
      );

      box-shadow: inset 2px 2px 3px white,
      inset -2px -2px 3px rgba(0, 0, 0, 0.2);
    }
  }
}


// MAGIC GEM PULSE
@keyframes skill-gem-pulse {
  0%, 100% {
    transform: translate(-50%, -50%) rotate(45deg) scale(1);
  }

  50% {
    transform: translate(-50%, -50%) rotate(45deg) scale(1.08);
  }
}

// GENERIC SKILL ACTIVATION ANIMATION
// Currently unused — reserved for future orb styles.
//
//.skill-orb--animation-activate {
//  animation: skill-orb-activate 0.55s ease-out !important;
//}
//
//@keyframes skill-orb-activate {
//  0% {
//    transform: translateX(-50%) scale(1);
//    filter: brightness(1);
//  }
//
//  20% {
//    transform: translateX(-50%) scale(1.25);
//    filter: brightness(2);
//  }
//
//  45% {
//    transform: translateX(-50%) scale(1.12);
//    filter: brightness(1.6);
//  }
//
//  70% {
//    transform: translateX(-50%) scale(1.05);
//    filter: brightness(1.25);
//  }
//
//  100% {
//    transform: translateX(-50%) scale(1);
//    filter: brightness(1);
//  }
//}

// MAGIC GEM ACTIVATION
.skill-orb--gem.skill-orb--animation-activate {
  .skill-orb__gem {
    animation: skill-gem-activate 0.55s ease-out;
  }

  .skill-orb__gem-core {
    animation: skill-gem-core-activate 0.55s ease-out;
  }
}

@keyframes skill-gem-activate {
  0% {
    transform: translate(-50%, -50%) rotate(45deg) scale(1);
    filter: drop-shadow(0 0 4px var(--skill-node-rarity-color)) drop-shadow(0 0 7px rgba(255, 255, 255, 0.15));
  }

  25% {
    transform: translate(-50%, -50%) rotate(45deg) scale(1.3);
    filter: drop-shadow(0 0 8px white) drop-shadow(0 0 18px var(--skill-node-rarity-color)) drop-shadow(0 0 28px var(--skill-node-rarity-color));
  }

  55% {
    transform: translate(-50%, -50%) rotate(45deg) scale(1.12);
    filter: drop-shadow(0 0 6px white) drop-shadow(0 0 14px var(--skill-node-rarity-color)) drop-shadow(0 0 22px var(--skill-node-rarity-color));
  }

  100% {
    transform: translate(-50%, -50%) rotate(45deg) scale(1);
    filter: drop-shadow(0 0 5px var(--skill-node-rarity-color)) drop-shadow(0 0 10px var(--skill-node-rarity-color));
  }
}

@keyframes skill-gem-core-activate {
  0% {
    filter: brightness(1);
  }

  25% {
    filter: brightness(2.8);
  }

  55% {
    filter: brightness(1.7);
  }

  100% {
    filter: brightness(1);
  }
}

// MAGIC GEM DEACTIVATION
.skill-orb--gem.skill-orb--animation-deactivate {
  .skill-orb__gem {
    animation: skill-gem-deactivate 0.4s ease-in;
  }

  .skill-orb__gem-core {
    animation: skill-gem-core-deactivate 0.4s ease-in;
  }
}

@keyframes skill-gem-deactivate {
  0% {
    transform: translate(-50%, -50%) rotate(45deg) scale(1);
    filter: drop-shadow(0 0 6px white) drop-shadow(0 0 14px var(--skill-node-rarity-color)) drop-shadow(0 0 22px var(--skill-node-rarity-color));
  }

  40% {
    transform: translate(-50%, -50%) rotate(45deg) scale(0.85);
    filter: drop-shadow(0 0 5px var(--skill-node-rarity-color)) drop-shadow(0 0 8px var(--skill-node-rarity-color));
  }

  100% {
    transform: translate(-50%, -50%) rotate(45deg) scale(1);
    filter: drop-shadow(0 0 4px var(--skill-node-rarity-color)) drop-shadow(0 0 7px rgba(255, 255, 255, 0.15));
  }
}

@keyframes skill-gem-core-deactivate {
  0% {
    filter: brightness(1.5);
  }

  40% {
    filter: brightness(0.5);
  }

  100% {
    filter: brightness(0.8);
  }
}

// MAGIC ENERGY RING
.skill-orb__energy-ring {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 10px;
  height: 10px;

  border: 1px solid var(--skill-node-rarity-color);
  border-radius: 50%;

  transform: translate(-50%, -50%);
  pointer-events: none;

  box-shadow: 0 0 5px var(--skill-node-rarity-color),
  0 0 10px var(--skill-node-rarity-color);

  animation: skill-energy-ring 0.55s ease-out forwards;
}

@keyframes skill-energy-ring {
  0% {
    opacity: 1;
    width: 8px;
    height: 8px;

    border-color: white;

    box-shadow: 0 0 5px white,
    0 0 10px var(--skill-node-rarity-color);
  }

  35% {
    opacity: 0.9;

    border-color: var(--skill-node-rarity-color);

    box-shadow: 0 0 8px var(--skill-node-rarity-color),
    0 0 18px var(--skill-node-rarity-color);
  }

  100% {
    opacity: 0;
    width: 34px;
    height: 34px;

    border-color: var(--skill-node-rarity-color);

    box-shadow: 0 0 3px var(--skill-node-rarity-color);
  }
}

// MAGIC ENERGY PARTICLES
.skill-orb__particles {
  position: absolute;
  inset: 0;

  pointer-events: none;
}

.skill-orb__particle {
  position: absolute;
  top: 50%;
  left: 50%;

  width: 3px;
  height: 3px;

  border-radius: 50%;
  background: white;

  box-shadow: 0 0 4px white,
  0 0 8px var(--skill-node-rarity-color);

  transform: translate(-50%, -50%);
  opacity: 0;

  animation: skill-energy-particle 0.5s ease-out forwards;
}


// PARTICLE 1 — TOP RIGHT
.skill-orb__particle--1 {
  --particle-x: 14px;
  --particle-y: -14px;
}

// PARTICLE 2 — BOTTOM RIGHT
.skill-orb__particle--2 {
  --particle-x: 14px;
  --particle-y: 14px;
}

// PARTICLE 3 — BOTTOM LEFT
.skill-orb__particle--3 {
  --particle-x: -14px;
  --particle-y: 14px;
}

// PARTICLE 4 — TOP LEFT
.skill-orb__particle--4 {
  --particle-x: -14px;
  --particle-y: -14px;
}


// PARTICLE ANIMATION
@keyframes skill-energy-particle {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.4);
  }

  20% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
  }

  100% {
    opacity: 0;
    transform: translate(
      calc(-50% + var(--particle-x)),
      calc(-50% + var(--particle-y))
    ) scale(0.2);
  }
}

// MAGIC CRYSTAL
.skill-orb--crystal {
  border: none;
  outline: none;
  padding: 0;
  background: transparent;
  box-shadow: none;
  appearance: none;
  overflow: visible;

  animation: none;

  // CRYSTAL BODY
  .skill-orb__crystal {
    position: absolute;
    z-index: 2;
    top: 50%;
    left: 50%;

    width: 15px;
    height: 23px;

    transform: translate(-50%, -50%);

    filter: drop-shadow(0 0 4px var(--skill-node-rarity-color)) drop-shadow(0 0 7px rgba(255, 255, 255, 0.15));

    transition: transform 0.2s ease,
    filter 0.2s ease;
  }

  // CRYSTAL BODY
  .skill-orb__crystal-body {
    position: absolute;
    inset: 0;

    clip-path: polygon(
      50% 0%,
      72% 13%,
      88% 36%,
      100% 76%,
      50% 100%,
      0% 76%,
      12% 36%,
      28% 13%
    );

    border-radius: 2px;

    background: linear-gradient(
      145deg,
      rgba(255, 255, 255, 0.9) 0%,
      var(--skill-node-rarity-color) 25%,
      var(--skill-node-rarity-color) 65%,
      rgba(35, 35, 45, 0.85) 100%
    );

    box-shadow: inset 2px 2px 4px rgba(255, 255, 255, 0.65),
    inset -2px -3px 5px rgba(0, 0, 0, 0.45);

    // CRYSTAL BEACON
    .skill-orb__crystal-beam {
      position: absolute;
      left: 50%;
      bottom: 18px;

      width: 3px;
      height: 48px;

      transform: translateX(-50%) scaleY(0);
      transform-origin: bottom;

      border-radius: 50%;

      background: linear-gradient(
        to top,
        white 0%,
        rgba(255, 255, 255, 0.9) 12%,
        var(--skill-node-rarity-color) 45%,
        transparent 100%
      );

      box-shadow:
        0 0 4px white,
        0 0 9px var(--skill-node-rarity-color),
        0 0 18px var(--skill-node-rarity-color);

      opacity: 0;

      pointer-events: none;
    }  }

  // CRYSTAL INNER CORE
  .skill-orb__crystal-core {
    position: absolute;
    top: 3px;
    left: 4px;

    width: 5px;
    height: 17px;

    clip-path: polygon(
      50% 0%,
      100% 18%,
      78% 100%,
      22% 100%,
      0% 18%
    );

    background: linear-gradient(
      180deg,
      rgba(255, 255, 255, 0.75),
      rgba(255, 255, 255, 0.18)
    );

    opacity: 0.55;

    pointer-events: none;
  }

  // CRYSTAL ENERGY BEAM
  .skill-orb__crystal-beam {
    position: absolute;
    left: 50%;
    bottom: 18px;

    width: 3px;
    height: 38px;

    filter: blur(0.2px);

    transform: translateX(-50%) scaleY(0);
    transform-origin: bottom;

    border-radius: 50%;

    background: white;

    box-shadow:
      0 0 3px white,
      0 0 6px white,
      0 0 10px var(--skill-node-rarity-color),
      0 0 18px var(--skill-node-rarity-color);

    opacity: 0;

    pointer-events: none;
  }

  // CRYSTAL BEACON AURA
  .skill-orb__crystal-beam::before {
    content: '';

    position: absolute;
    left: 50%;
    bottom: 0;

    width: 14px;
    height: 100%;

    transform: translateX(-50%);

    border-radius: 50%;

    background: linear-gradient(
      to top,
      var(--skill-node-rarity-color),
      transparent 85%
    );

    filter: blur(5px);

    opacity: 0.45;

    pointer-events: none;
  }

  .skill-orb__crystal-facet {
    position: absolute;
    pointer-events: none;
  }

  // CRYSTAL LEFT FACET
  .skill-orb__crystal-facet--left {
    top: 2px;
    left: 1px;

    width: 7px;
    height: 19px;

    clip-path: polygon(
      100% 0%,
      100% 100%,
      0% 76%,
      0% 30%
    );

    background: rgba(255, 255, 255, 0.28);
  }

  // CRYSTAL RIGHT FACET
  .skill-orb__crystal-facet--right {
    top: 2px;
    right: 1px;

    width: 7px;
    height: 19px;

    clip-path: polygon(
      0% 0%,
      100% 30%,
      100% 76%,
      0% 100%
    );

    background: rgba(0, 0, 0, 0.25);
  }

  .skill-orb__crystal-highlight {
    position: absolute;
    top: 3px;
    left: 4px;

    width: 4px;
    height: 6px;

    border-radius: 50%;

    background: rgba(255, 255, 255, 0.8);

    transform: rotate(18deg);

    opacity: 0.8;

    pointer-events: none;
  }

  // AVAILABLE
  &.skill-orb--available {
    .skill-orb__crystal {
      animation: skill-crystal-pulse 2s ease-in-out infinite;

      filter: drop-shadow(0 0 4px var(--skill-node-rarity-color)) drop-shadow(0 0 7px rgba(255, 255, 255, 0.15));
    }

    .skill-orb__crystal-body {
      background: linear-gradient(
        135deg,
        rgba(255, 255, 255, 0.2),
        rgba(70, 70, 80, 0.5)
      );

      box-shadow: none;
    }

    .skill-orb__crystal-core {
      opacity: 0.15;
    }

    .skill-orb__crystal-highlight {
      opacity: 0.2;
    }
  }

  // ACTIVE
  &.skill-orb--active {
    .skill-orb__crystal {
      animation: skill-crystal-pulse 2s ease-in-out infinite;

      filter: drop-shadow(0 0 5px var(--skill-node-rarity-color)) drop-shadow(0 0 12px var(--skill-node-rarity-color)) drop-shadow(0 0 18px rgba(255, 255, 255, 0.15));
    }

    .skill-orb__crystal-body {
      background: linear-gradient(
        145deg,
        rgba(255, 255, 255, 0.2) 0%,
        var(--skill-node-rarity-color) 25%,
        var(--skill-node-rarity-color) 65%,
        rgba(35, 35, 45, 0.85) 100%
      );

      box-shadow: inset 2px 2px 4px rgba(255, 255, 255, 0.45),
      inset -2px -3px 5px rgba(0, 0, 0, 0.45);
    }

    .skill-orb__crystal-core {
      opacity: 0.7;
      filter: brightness(1.25);

      box-shadow: 0 0 5px rgba(255, 255, 255, 0.5),
      0 0 10px var(--skill-node-rarity-color);
    }
  }

  // LOCKED
  &.skill-orb--locked {
    opacity: 0.55;

    .skill-orb__crystal {
      filter: grayscale(0.85) brightness(0.65) drop-shadow(0 0 2px rgba(80, 80, 90, 0.4));
    }

    .skill-orb__crystal-body {
      background: linear-gradient(
        145deg,
        rgba(110, 110, 120, 0.18) 0%,
        rgba(55, 55, 65, 0.55) 45%,
        rgba(25, 25, 32, 0.72) 100%
      );

      box-shadow: inset 1px 1px 3px rgba(255, 255, 255, 0.12),
      inset -2px -3px 4px rgba(0, 0, 0, 0.6);
    }

    .skill-orb__crystal-core {
      opacity: 0.06;
    }

    .skill-orb__crystal-facet--left {
      background: rgba(255, 255, 255, 0.08);
    }

    .skill-orb__crystal-facet--right {
      background: rgba(0, 0, 0, 0.32);
    }

    .skill-orb__crystal-highlight {
      opacity: 0.08;
    }
  }

  // MASTERED — wie "active" (kein separater Mastered-Look für Crystal)
  &.skill-orb--mastered {
    .skill-orb__crystal {
      filter: drop-shadow(0 0 5px var(--skill-node-rarity-color)) drop-shadow(0 0 12px var(--skill-node-rarity-color)) drop-shadow(0 0 18px rgba(255, 255, 255, 0.15));
    }

    .skill-orb__crystal-body {
      background: linear-gradient(
        145deg,
        rgba(255, 255, 255, 0.2) 0%,
        var(--skill-node-rarity-color) 25%,
        var(--skill-node-rarity-color) 65%,
        rgba(35, 35, 45, 0.85) 100%
      );

      box-shadow: inset 2px 2px 4px rgba(255, 255, 255, 0.45),
      inset -2px -3px 5px rgba(0, 0, 0, 0.45);
    }

    .skill-orb__crystal-core {
      opacity: 0.7;
      filter: brightness(1.25);

      box-shadow: 0 0 5px rgba(255, 255, 255, 0.5),
      0 0 10px var(--skill-node-rarity-color);
    }
  }
}

// CRYSTAL PULSE
@keyframes skill-crystal-pulse {
  0%, 100% {
    transform: translate(-50%, -50%) scale(1);
    filter: drop-shadow(0 0 4px var(--skill-node-rarity-color)) drop-shadow(0 0 7px rgba(255, 255, 255, 0.15));
  }

  50% {
    transform: translate(-50%, -50%) scale(1.07);
    filter: drop-shadow(0 0 6px var(--skill-node-rarity-color)) drop-shadow(0 0 12px var(--skill-node-rarity-color));
  }
}

// CRYSTAL ACTIVATION
.skill-orb--crystal.skill-orb--animation-activate {
  .skill-orb__crystal-core {
    animation: skill-crystal-energy 0.65s ease-out;
  }

  .skill-orb__crystal {
    animation: skill-crystal-activate 0.65s ease-out;
  }

  .skill-orb__crystal-beam {
    animation: skill-crystal-beam 0.55s ease-out;
  }

  .skill-orb__crystal-ring {
    animation: skill-crystal-ring 0.9s ease-out;
  }

  .skill-orb__crystal-ring::before {
    animation: skill-crystal-ring-wave 0.9s ease-out;
  }
}

// CRYSTAL ENERGY RING ANIMATION
@keyframes skill-crystal-ring {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.35);

    box-shadow:
      0 0 3px white,
      0 0 7px var(--skill-node-rarity-color),
      0 0 14px var(--skill-node-rarity-color);
  }

  12% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(0.7);
  }

  30% {
    opacity: 0.95;
    transform: translate(-50%, -50%) scale(1.3);
  }

  50% {
    opacity: 0.75;
    transform: translate(-50%, -50%) scale(2);

    box-shadow:
      0 0 2px white,
      0 0 6px var(--skill-node-rarity-color),
      0 0 12px var(--skill-node-rarity-color);
  }

  65% {
    opacity: 0.5;
    transform: translate(-50%, -50%) scale(2.5);

    box-shadow:
      0 0 2px rgba(255, 255, 255, 0.5),
      0 0 5px var(--skill-node-rarity-color),
      0 0 8px var(--skill-node-rarity-color);
  }

  80% {
    opacity: 0.25;
    transform: translate(-50%, -50%) scale(2.9);

    box-shadow:
      0 0 3px var(--skill-node-rarity-color);
  }

  92% {
    opacity: 0.07;
    transform: translate(-50%, -50%) scale(3.15);

    box-shadow:
      0 0 2px rgba(255, 255, 255, 0.2);
  }

  100% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(3.3);

    box-shadow: none;
  }
}

// MAGIC ENERGY WAVE ANIMATION
@keyframes skill-crystal-ring-wave {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.7);
  }

  15% {
    opacity: 0.8;
  }

  35% {
    opacity: 0.7;
  }

  55% {
    opacity: 0.45;
  }

  75% {
    opacity: 0.18;
    transform: translate(-50%, -50%) scale(1.15);
  }

  90% {
    opacity: 0.05;
    transform: translate(-50%, -50%) scale(1.25);
  }

  100% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(1.35);
  }
}

// CRYSTAL BEACON ACTIVATION
@keyframes skill-crystal-beam {
  0% {
    opacity: 0;

    transform:
      translateX(-50%)
      scaleY(0);
  }

  8% {
    opacity: 1;

    transform:
      translateX(-50%)
      scaleY(0.15);
  }

  22% {
    opacity: 0.95;

    transform:
      translateX(-50%)
      scaleY(0.55);
  }

  38% {
    opacity: 0.75;

    transform:
      translateX(-50%)
      scaleY(0.9);
  }

  55% {
    opacity: 0.45;

    transform:
      translateX(-50%)
      scaleY(1);
  }

  75% {
    opacity: 0.2;

    transform:
      translateX(-50%)
      scaleY(1);
  }

  100% {
    opacity: 0;

    transform:
      translateX(-50%)
      scaleY(1);
  }
}

// CRYSTAL ENERGY FLASH
.skill-orb--crystal.skill-orb--animation-activate {
  .skill-orb__crystal-highlight {
    animation: skill-crystal-flash 0.65s ease-out;
  }
}

@keyframes skill-crystal-flash {
  0% {
    opacity: 0.2;
    filter: brightness(1);
  }

  35% {
    opacity: 0.5;
    filter: brightness(1.5);
  }

  55% {
    opacity: 1;
    filter: brightness(3);
  }

  70% {
    opacity: 0.8;
    filter: brightness(1.5);
  }

  100% {
    opacity: 0.8;
    filter: brightness(1);
  }
}

@keyframes skill-crystal-energy {
  0% {
    opacity: 0.2;
    transform: scaleY(0.3);
    filter: brightness(1);
  }

  35% {
    opacity: 1;
    transform: scaleY(1);
    filter: brightness(3);
  }

  65% {
    opacity: 1;
    filter: brightness(2);
  }

  100% {
    opacity: 0.9;
    transform: scaleY(1);
    filter: brightness(1.5);
  }
}

@keyframes skill-crystal-activate {
  0% {
    transform: translate(-50%, -50%) scale(0.85);
    filter: drop-shadow(0 0 3px var(--skill-node-rarity-color));
  }

  35% {
    transform: translate(-50%, -50%) scale(1.12);
    filter: drop-shadow(0 0 8px white) drop-shadow(0 0 18px var(--skill-node-rarity-color)) drop-shadow(0 0 28px var(--skill-node-rarity-color));
  }

  65% {
    transform: translate(-50%, -50%) scale(1.04);
  }

  100% {
    transform: translate(-50%, -50%) scale(1);
    filter: drop-shadow(0 0 5px var(--skill-node-rarity-color)) drop-shadow(0 0 10px var(--skill-node-rarity-color));
  }
}

// MAGIC ENERGY RING
.skill-orb__crystal-ring {
  position: absolute;
  z-index: 1;

  top: 50%;
  left: 50%;

  width: 18px;
  height: 7px;

  border: 1.5px solid var(--skill-node-rarity-color);
  border-radius: 50%;

  transform: translate(-50%, -50%) scale(0.35);

  opacity: 0;

  box-shadow:
    0 0 3px white,
    0 0 7px var(--skill-node-rarity-color),
    0 0 14px var(--skill-node-rarity-color);

  pointer-events: none;

  // SOFT ENERGY WAVE
  &::before {
    content: '';

    position: absolute;
    top: 50%;
    left: 50%;

    width: 100%;
    height: 100%;

    transform: translate(-50%, -50%);

    border-radius: 50%;

    background: radial-gradient(
      ellipse,
      transparent 0%,
      transparent 30%,
      rgba(255, 255, 255, 0.08) 45%,
      var(--skill-node-rarity-color) 72%,
      transparent 100%
    );

    filter: blur(2px);

    pointer-events: none;
  }
}
</style>
