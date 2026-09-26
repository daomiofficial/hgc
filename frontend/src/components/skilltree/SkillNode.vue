<template>
  <div
    class="skill-node"
    :class="[
      `skill-node--${data.state}`,
      `skill-node--rarity-${data.rarity}`
    ]"
    @click="handleClick"
  >

    <!-- STANDARD MASTERY -->
    <div
      v-if="design.masteryStyle === 'standard'"
      class="skill-node__mastery-bar"
      :class="{'skill-node__mastery-bar--shine': masteryShine}"
    >
      <div
        class="skill-node__mastery-bar-progress"
        :style="{
      width: `${masteryProgress}%`
    }"
      />
    </div>

    <!-- ARCANE MASTERY -->
    <div
      v-if="design.masteryStyle === 'arcane'"
      class="skill-node__mastery"
    >
      <svg
        class="skill-node__mastery-svg"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <defs>

          <!--
            Der eigentliche Mastery-Pfad.
            Alle Partikel bewegen sich auf genau diesem Pfad.
          -->
          <path
            :id="`mastery-path-${data.id}`"
            d="M 2 2 H 98 V 98 H 2 Z"
            pathLength="100"
          />

          <path
            :id="`mastery-path-a-${data.id}`"
            d="M 2 2 H 98 V 98 H 2 Z"
          />

          <path
            :id="`mastery-path-b-${data.id}`"
            d="M 2 3.5 H 96.5 V 97 H 3.5 Z"
          />

          <path
            :id="`mastery-path-c-${data.id}`"
            d="M 3.5 2 H 98 V 96.5 H 2 Z"
          />

          <!--
            Maske:
            Partikel sind nur dort sichtbar,
            wo bereits Mastery vorhanden ist.
          -->
          <mask :id="`mastery-spark-mask-${data.id}`">
            <use
              :href="`#mastery-path-${data.id}`"
              fill="none"
              stroke="white"
              stroke-width="6"
              :style="{
                strokeDasharray: `${masteryProgress} 100`
              }"
            />
          </mask>

        </defs>

        <!-- Hintergrund -->
        <rect
          class="skill-node__mastery-background"
          x="2"
          y="2"
          width="96"
          height="96"
          rx="2"
          pathLength="100"
        />

        <!-- Mastery -->
        <rect
          v-if="masteryProgress > 0"
          class="skill-node__mastery-progress"
          x="2"
          y="2"
          width="96"
          height="96"
          rx="2"
          pathLength="100"
          :style="{
            strokeDasharray: `${masteryProgress} 100`
          }"
        />

        <!--
          GLITZER-PARTIKEL

          Nur Skills mit Mastery > 0 und nicht gesperrte Skills
          bekommen die animierten Partikel.
        -->
        <g
          v-if="masteryProgress > 0 && data.state !== 'locked'"
          :mask="`url(#mastery-spark-mask-${data.id})`"
        >

          <!-- Partikel 1 -->
          <circle
            class="skill-node__spark"
            cx="0"
            cy="0"
            r="0.8"
            fill="white"
          >
            <animateMotion
              :dur="sparkParticles[0].duration"
              :begin="sparkParticles[0].delay"
              repeatCount="indefinite"
            >
              <mpath :href="`#mastery-path-a-${data.id}`"/>
            </animateMotion>
            <animate
              attributeName="opacity"
              values="0.15;0.8;0.3;1;0.15"
              :dur="sparkParticles[0].twinkle"
              repeatCount="indefinite"
            />
          </circle>

          <!-- Partikel 2 -->
          <circle
            class="skill-node__spark"
            cx="0"
            cy="0"
            r="0.55"
            fill="white"
          >
            <animateMotion
              :dur="sparkParticles[1].duration"
              :begin="sparkParticles[1].delay"
              repeatCount="indefinite"
            >
              <mpath :href="`#mastery-path-b-${data.id}`"/>
            </animateMotion>
            <animate
              attributeName="opacity"
              values="0.2;0.6;0.15;0.9;0.2"
              :dur="sparkParticles[1].twinkle"
              repeatCount="indefinite"
            />
          </circle>

          <!-- Partikel 3 -->
          <circle
            class="skill-node__spark"
            cx="0"
            cy="0"
            r="1"
            fill="white"
          >
            <animateMotion
              :dur="sparkParticles[2].duration"
              :begin="sparkParticles[2].delay"
              repeatCount="indefinite"
            >
              <mpath :href="`#mastery-path-c-${data.id}`"/>
            </animateMotion>
            <animate
              attributeName="opacity"
              values="0.1;1;0.2;0.7;0.1"
              :dur="sparkParticles[2].twinkle"
              repeatCount="indefinite"
            />
          </circle>

          <!-- Partikel 4 -->
          <circle
            class="skill-node__spark"
            cx="0"
            cy="0"
            r="0.65"
            fill="white"
          >
            <animateMotion
              :dur="sparkParticles[3].duration"
              :begin="sparkParticles[3].delay"
              repeatCount="indefinite"
            >
              <mpath :href="`#mastery-path-a-${data.id}`"/>
            </animateMotion>
            <animate
              attributeName="opacity"
              values="0.3;0.9;0.2;0.5;0.3"
              :dur="sparkParticles[3].twinkle"
              repeatCount="indefinite"
            />
          </circle>

          <!-- Partikel 5 -->
          <circle
            class="skill-node__spark"
            cx="0"
            cy="0"
            r="0.45"
            fill="white"
          >
            <animateMotion
              :dur="sparkParticles[4].duration"
              :begin="sparkParticles[4].delay"
              repeatCount="indefinite"
            >
              <mpath :href="`#mastery-path-b-${data.id}`"/>
            </animateMotion>
            <animate
              attributeName="opacity"
              values="0.15;0.7;0.25;0.8;0.15"
              :dur="sparkParticles[4].twinkle"
              repeatCount="indefinite"
            />
          </circle>

          <!-- Partikel 6 -->
          <circle
            class="skill-node__spark"
            cx="0"
            cy="0"
            r="0.9"
            fill="white"
          >
            <animateMotion
              :dur="sparkParticles[5].duration"
              :begin="sparkParticles[5].delay"
              repeatCount="indefinite"
            >
              <mpath :href="`#mastery-path-c-${data.id}`"/>
            </animateMotion>
            <animate
              attributeName="opacity"
              values="0.2;0.9;0.1;0.6;0.2"
              :dur="sparkParticles[5].twinkle"
              repeatCount="indefinite"
            />
          </circle>

          <!-- Partikel 7 -->
          <circle
            class="skill-node__spark"
            cx="0"
            cy="0"
            r="0.5"
            fill="white"
          >
            <animateMotion
              :dur="sparkParticles[6].duration"
              :begin="sparkParticles[6].delay"
              repeatCount="indefinite"
            >
              <mpath :href="`#mastery-path-a-${data.id}`"/>
            </animateMotion>
            <animate
              attributeName="opacity"
              values="0.1;0.8;0.3;0.5;0.1"
              :dur="sparkParticles[6].twinkle"
              repeatCount="indefinite"
            />
          </circle>

          <!-- Partikel 8 -->
          <circle
            class="skill-node__spark"
            cx="0"
            cy="0"
            r="0.7"
            fill="white"
          >
            <animateMotion
              :dur="sparkParticles[7].duration"
              :begin="sparkParticles[7].delay"
              repeatCount="indefinite"
            >
              <mpath :href="`#mastery-path-b-${data.id}`"/>
            </animateMotion>
            <animate
              attributeName="opacity"
              values="0.2;0.7;0.15;1;0.2"
              :dur="sparkParticles[7].twinkle"
              repeatCount="indefinite"
            />
          </circle>

        </g>
      </svg>
    </div>

    <!-- SKILL ORB -->
    <SkillOrb
      :state="data.state"
      :style-type="design.orbStyle"
      @click="handleSkillOrbClick"
    />

    <Handle
      type="target"
      :position="Position.Top"
    />

    <div class="skill-node__corner skill-node__corner--tl"></div>
    <div class="skill-node__corner skill-node__corner--tr"></div>
    <div class="skill-node__corner skill-node__corner--bl"></div>
    <div class="skill-node__corner skill-node__corner--br"></div>

    <div class="skill-node__icon">
      {{ data.icon }}
    </div>

    <div class="skill-node__title">
      {{ data.title }}
    </div>

    <div class="skill-node__state">
      {{ stateLabel }}
    </div>

    <Handle
      type="source"
      :position="Position.Bottom"
    />
  </div>
</template>

<script setup>
import {computed} from 'vue'
import {Handle, Position} from '@vue-flow/core'
import SkillOrb from "@/components/skilltree/SkillOrb.vue";

const props = defineProps({
  data: {
    type: Object,
    required: true
  },

  design: {
    type: Object,
    required: true
  },

  masteryShine: {
    type: Boolean,
    default: true
  }
})

const emit = defineEmits(['select', 'skill-orb-click'])

const masteryProgress = computed(() => {
  return Math.max(
    0,
    Math.min(
      100,
      (props.data.mastery / 1000) * 100
    )
  )
})

/*
 * Nur acht Partikel.
 *
 * Die unterschiedlichen Werte sorgen dafür,
 * dass sie nicht synchron wirken.
 */
const sparkParticles = [
  {
    duration: '4.1s',
    delay: '-0.8s',
    twinkle: '2.7s'
  },
  {
    duration: '5.3s',
    delay: '-3.1s',
    twinkle: '3.4s'
  },
  {
    duration: '3.7s',
    delay: '-1.9s',
    twinkle: '2.3s'
  },
  {
    duration: '4.8s',
    delay: '-4.2s',
    twinkle: '3.8s'
  },
  {
    duration: '6.1s',
    delay: '-2.6s',
    twinkle: '4.1s'
  },
  {
    duration: '4.4s',
    delay: '-0.3s',
    twinkle: '2.9s'
  },
  {
    duration: '5.7s',
    delay: '-4.8s',
    twinkle: '3.6s'
  },
  {
    duration: '3.9s',
    delay: '-2.1s',
    twinkle: '2.5s'
  }
]

const handleClick = () => {
  emit('select', props.data.id)
}

// HANDLE SKILL ORB CLICK
const handleSkillOrbClick = () => {
  emit('skill-orb-click', props.data.id)
}

const stateLabel = computed(() => {
  if (props.data.state === 'locked') {
    return 'Gesperrt'
  }

  if (props.data.state === 'available') {
    return 'Verfügbar'
  }

  if (props.data.state === 'active') {
    return 'Aktiv'
  }

  if (props.data.state === 'mastered') {
    return 'Gemeistert'
  }

  return ''
})
</script>

<style scoped lang="scss">
.skill-node {
  position: relative;

  min-width: 160px;
  padding: 16px;

  border: var(--skill-node-border-width) var(--skill-node-border-style) var(--skill-node-rarity-color);

  border-radius: var(--skill-node-radius);

  background: var(--skill-node-background);
  color: #222;

  text-align: center;

  box-shadow: var(--skill-node-glow),
  var(--skill-node-shadow),
  var(--skill-node-inner-border);

  overflow: visible !important;

  transition: transform 0.2s ease,
  box-shadow 0.2s ease,
  border-color 0.2s ease,
  opacity 0.2s ease;

  // ─────────────────────────────────────────
  // STANDARD MASTERY
  // ─────────────────────────────────────────

  &__mastery-bar {
    position: absolute;
    left: 12px;
    right: 12px;
    bottom: 12px;

    height: 7px;

    background: rgba(0, 0, 0, 0.15);
    border-radius: var(--skill-node-mastery-radius);
    overflow: hidden;
  }

  &__mastery-bar-progress {
    position: relative;
    height: 100%;

    background: linear-gradient(
      90deg,
      var(--skill-node-rarity-color),
      color-mix(
        in srgb,
        var(--skill-node-rarity-color) 70%,
        white
      )
    );
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.5),
    0 0 4px var(--skill-node-rarity-color);

    border-radius: var(--skill-node-mastery-radius);

    transition: width 0.4s ease-out;
    overflow: hidden;
  }

  &__mastery-bar--shine {
    .skill-node__mastery-bar-progress::after {
      content: '';
      position: absolute;
      top: 0;
      bottom: 0;
      width: 20px;

      background: rgba(255, 255, 255, 0.35);

      transform: skewX(-20deg);
      animation: mastery-shine 3s infinite;
    }
  }

  @keyframes mastery-shine {
    from {
      left: -30px;
    }

    to {
      left: 100%;
    }
  }

  // ─────────────────────────────────────────
  // MASTERY FRAME
  // ─────────────────────────────────────────

  &__mastery {
    position: absolute;
    z-index: 1;

    top: -8px;
    left: -8px;

    width: calc(100% + 16px);
    height: calc(100% + 16px);

    pointer-events: none;
  }

  &__mastery-svg {
    display: block;

    width: 100%;
    height: 100%;

    overflow: visible;
  }

  &__mastery-background,
  &__mastery-progress {
    fill: none;
  }

  &__mastery-background {
    stroke: rgba(0, 0, 0, 0.08);
    stroke-width: 3;
  }

  &__mastery-progress {
    //stroke: var(--skill-node-rarity-color);

    stroke: color-mix(
      in srgb,
      var(--skill-node-rarity-color) 65%,
      black
    );

    stroke-width: 3;
    stroke-linecap: round;


    //opacity: 0.6;

    transition: stroke-dasharray 0.3s ease;
  }

  // ─────────────────────────────────────────
  // MASTERY GLITZER
  // ─────────────────────────────────────────

  &__spark {
    pointer-events: none;

    /*
     * Kein Filter, kein Shadow, keine CSS-Animation.
     *
     * Die Bewegung und das Funkeln übernimmt
     * direkt die SVG-Animation.
     */
    fill: #ffffff;

    mix-blend-mode: screen;
  }

  // ─────────────────────────────────────────
  // ARCANE CORNER ORNAMENTS
  // ─────────────────────────────────────────

  &__corner {
    position: absolute;
    z-index: 2;

    width: var(--skill-node-corner-size);
    height: var(--skill-node-corner-size);

    border-color: var(--skill-node-corner-color);
    border-style: solid;
    border-width: 0;

    opacity: var(--skill-node-decoration-opacity);

    pointer-events: none;

    &--tl {
      top: -8px;
      left: -8px;

      width: 32px;
      height: 32px;

      border: none;

      background: linear-gradient(
        to right,
        var(--skill-node-corner-color) 4px,
        transparent 32px
      ) left top / 100% 4px no-repeat,
      linear-gradient(
        to bottom,
        var(--skill-node-corner-color) 4px,
        transparent 32px
      ) left top / 4px 100% no-repeat;
    }

    &--tr {
      top: -8px;
      right: -8px;

      width: 32px;
      height: 32px;

      border: none;

      background: linear-gradient(
        to left,
        var(--skill-node-corner-color) 4px,
        transparent 32px
      ) right top / 100% 4px no-repeat,
      linear-gradient(
        to bottom,
        var(--skill-node-corner-color) 4px,
        transparent 32px
      ) right top / 4px 100% no-repeat;
    }

    &--bl {
      bottom: -8px;
      left: -8px;

      width: 32px;
      height: 32px;

      border: none;

      background: linear-gradient(
        to right,
        var(--skill-node-corner-color) 4px,
        transparent 32px
      ) left bottom / 100% 4px no-repeat,
      linear-gradient(
        to top,
        var(--skill-node-corner-color) 4px,
        transparent 32px
      ) left bottom / 4px 100% no-repeat;
    }

    &--br {
      right: -8px;
      bottom: -8px;

      width: 32px;
      height: 32px;

      border: none;

      background: linear-gradient(
        to left,
        var(--skill-node-corner-color) 4px,
        transparent 32px
      ) right bottom / 100% 4px no-repeat,
      linear-gradient(
        to top,
        var(--skill-node-corner-color) 4px,
        transparent 32px
      ) right bottom / 4px 100% no-repeat;
    }
  }

  // ─────────────────────────────────────────
  // STATES
  // ─────────────────────────────────────────

  &--locked {
    opacity: 0.45;
    filter: grayscale(0.8);
  }

  // ─────────────────────────────────────────
  // RARITY
  // ─────────────────────────────────────────

  &--rarity-common {
    --skill-node-rarity-color: var(--skill-node-color-common);
    --skill-node-glow: var(--skill-node-glow-common);
    --skill-node-corner-color: var(--skill-node-rarity-color);
  }

  &--rarity-uncommon {
    --skill-node-rarity-color: var(--skill-node-color-uncommon);
    --skill-node-glow: var(--skill-node-glow-uncommon);
    --skill-node-corner-color: var(--skill-node-rarity-color);
  }

  &--rarity-rare {
    --skill-node-rarity-color: var(--skill-node-color-rare);
    --skill-node-glow: var(--skill-node-glow-rare);
    --skill-node-corner-color: var(--skill-node-rarity-color);
  }

  &--rarity-epic {
    --skill-node-rarity-color: var(--skill-node-color-epic);
    --skill-node-glow: var(--skill-node-glow-epic);
    --skill-node-corner-color: var(--skill-node-rarity-color);
  }

  &--rarity-legendary {
    --skill-node-rarity-color: var(--skill-node-color-legendary);
    --skill-node-glow: var(--skill-node-glow-legendary);
    --skill-node-corner-color: var(--skill-node-rarity-color);
  }

  // ─────────────────────────────────────────
  // CONTENT
  // ─────────────────────────────────────────

  &__icon {
    margin-bottom: 8px;

    font-size: 32px;
  }

  &__title {
    font-size: 18px;
    font-weight: 600;
  }

  &__state {
    margin-top: 8px;

    font-size: 11px;
    font-weight: 600;

    text-transform: uppercase;
    letter-spacing: 0.08em;

    opacity: 0.55;
  }
}
</style>
