<template>
  <div
    class="skill-node"
    :class="[
      `skill-node--${data.state}`,
      `skill-node--rarity-${data.rarity}`,
      designId ? `skill-node--design-${designId}` : '',
      {
        'skill-node--arcane-mastery': design.masteryStyle === 'arcane',
        'skill-node--cover-layout': coverLayout,
        'skill-node--transparent': transparentMode,
        'skill-node--edit': editMode
      }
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

    <!--
      ANKER für Kanten: immer exakt am Rahmen, unabhängig vom Modus.
      Sie sind unsichtbar und nicht interaktiv – nur die Kantengeometrie
      hängt an ihnen.
    -->
    <Handle
      id="anchor-top"
      type="target"
      :position="Position.Top"
      :connectable="false"
      class="skill-node__handle-anchor"
    />

    <!-- GREIFPUNKT: visuell außerhalb des Nodes. Immer gerendert, damit
         Vue Flow seine Position messen kann; in der Ansicht unsichtbar. -->
    <Handle
      id="grab-top"
      type="target"
      :position="Position.Top"
      class="skill-node__handle-grab"
    />

    <div class="skill-node__corner skill-node__corner--tl"></div>
    <div class="skill-node__corner skill-node__corner--tr"></div>
    <div class="skill-node__corner skill-node__corner--bl"></div>
    <div class="skill-node__corner skill-node__corner--br"></div>

    <!-- DESIGN B: BILD FÜLLT DEN GESAMTEN NODE -->
    <div
      v-if="coverLayout && showImage"
      class="skill-node__cover-image"
    >
      <img
        class="skill-node__cover-image-media"
        :src="data.image"
        :alt="data.title"
        draggable="false"
        @error="imageFailed = true"
      >

      <div class="skill-node__cover-scrim"/>
    </div>

    <!-- BILD ODER ICON
         In Design B bleibt der Platz erhalten, sichtbar ist dort das Cover. -->
    <img
      v-if="showImage"
      class="skill-node__image"
      :src="data.image"
      :alt="data.title"
      draggable="false"
      @error="imageFailed = true"
    >

    <div
      v-else-if="data.icon"
      class="skill-node__icon"
    >
      {{ data.icon }}
    </div>

    <!-- DESIGN B OHNE BILD: GROSSES ICON ALS FALLBACK -->
    <div
      v-if="coverLayout && !showImage && data.icon"
      class="skill-node__cover-icon"
      aria-hidden="true"
    >
      {{ data.icon }}
    </div>

    <!-- TITEL
         In Design B ist der Titel absolut positioniert (Pille auf der oberen
         Kante). Der unsichtbare Platzhalter hält die Node-Größe von Design A. -->
    <div
      v-if="coverLayout"
      class="skill-node__title skill-node__title--sizer"
      aria-hidden="true"
    >
      {{ data.title }}
    </div>

    <div :class="['skill-node__title', {'skill-node__title--pill': coverLayout}]">
      {{ data.title }}
    </div>

    <div
      class="skill-node__state"
      :class="{'skill-node__state--view': !editMode}"
    >
      {{ stateLabel }}
    </div>

    <!-- GOLD EMBLEM WASH (mastered) -->
    <div
      v-if="data.state === 'mastered'"
      class="skill-node__emblem"
    />

    <!-- ANKER unten: Endpunkt der Kanten, immer am Rahmen. -->
    <Handle
      id="anchor-bottom"
      type="source"
      :position="Position.Bottom"
      :connectable="false"
      class="skill-node__handle-anchor"
    />

    <!-- GREIFPUNKT unten: immer gerendert, in der Ansicht unsichtbar. -->
    <Handle
      id="grab-bottom"
      type="source"
      :position="Position.Bottom"
      class="skill-node__handle-grab"
    />

    <!-- EDIT-MODUS: NODE-MENÜ (oben rechts) -->
    <div
      v-if="editMode && !data.embeddedTreeId"
      class="skill-node__menu"
      :class="{'skill-node__menu--open': isMenuOpen}"
      @pointerdown.stop
    >
      <q-btn
        class="skill-node__menu-button toolbar-btn"
        icon="mdi-dots-vertical"
        dense
        flat
        round
        aria-label="Skill-Menü"
        @click.stop
      >
        <q-menu
          anchor="bottom right"
          self="top right"
          @show="isMenuOpen = true"
          @hide="isMenuOpen = false"
        >
          <q-list dense style="min-width: 170px">
            <q-item
              clickable
              v-close-popup
              @click="emit('copy-node', data.id)"
            >
              <q-item-section avatar>
                <q-icon
                  name="mdi-content-copy"
                  size="18px"
                />
              </q-item-section>

              <q-item-section>
                Kopieren
              </q-item-section>
            </q-item>

            <q-item
              clickable
              v-close-popup
              @click="emit('duplicate-node', data.id)"
            >
              <q-item-section avatar>
                <q-icon
                  name="mdi-content-duplicate"
                  size="18px"
                />
              </q-item-section>

              <q-item-section>
                Duplizieren
              </q-item-section>
            </q-item>

            <q-item
              clickable
              v-close-popup
              @click="emit('replace-node', data.id)"
            >
              <q-item-section avatar>
                <q-icon
                  name="mdi-swap-horizontal"
                  size="18px"
                />
              </q-item-section>

              <q-item-section>
                Durch Header ersetzen
              </q-item-section>
            </q-item>

            <q-separator/>

            <q-item
              clickable
              v-close-popup
              class="text-negative"
              @click="emit('delete-node', data.id)"
            >
              <q-item-section avatar>
                <q-icon
                  name="mdi-trash-can-outline"
                  size="18px"
                />
              </q-item-section>

              <q-item-section>
                Löschen
              </q-item-section>
            </q-item>
          </q-list>
        </q-menu>
      </q-btn>
    </div>
  </div>
</template>

<script setup>
import {computed, inject, ref, watch} from 'vue'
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

  // Nur bei Test-/Vergleichs-Nodes: eigenes Design unabhängig vom Tree.
  designId: {
    type: String,
    default: ''
  },

  masteryShine: {
    type: Boolean,
    default: true
  },

  coverLayout: {
    type: Boolean,
    default: false
  },

  transparentMode: {
    type: Boolean,
    default: true
  }
})

const emit = defineEmits([
  'select',
  'skill-orb-click',
  'duplicate-node',
  'copy-node',
  'replace-node',
  'delete-node'
])

// Edit-Modus kommt als Ref vom SkillTree. Dadurch reagieren die Nodes
// sofort auf den Toolbar-Umschalter, ohne dass Vue Flow neu rendern muss.
const editMode = inject('skillTreeEditMode', ref(false))

// Eine defekte Bild-URL darf den Node nicht kaputt machen: In dem Fall
// fällt die Darstellung wieder auf das Icon zurück.
const imageFailed = ref(false)

// Das Menü liegt in einem Portal außerhalb des Nodes – solange es offen
// ist, muss der 3-Punkte-Button sichtbar bleiben, auch wenn der Zeiger
// den Node verlässt.
const isMenuOpen = ref(false)

watch(
  () => props.data.image,
  () => {
    imageFailed.value = false
  }
)

const showImage = computed(
  () => Boolean(props.data.image) && !imageFailed.value
)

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
  // Rahmen-Akzent (Border, Ring, Ornamente). Bei "mastered" wird das
  // auf Gold gesetzt – die Rarity-Farbe (--skill-node-rarity-color)
  // bleibt erhalten, damit der Orb die Rarity weiter anzeigt.
  --skill-node-frame-color: var(--skill-node-rarity-color);

  min-width: 160px;
  padding: 16px;

  border: var(--skill-node-border-width) var(--skill-node-border-style) var(--skill-node-frame-color);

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
      var(--skill-node-frame-color),
      color-mix(
        in srgb,
        var(--skill-node-frame-color) 70%,
        white
      )
    );
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.5),
    0 0 4px var(--skill-node-frame-color);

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
    //stroke: var(--skill-node-frame-color);

    stroke: color-mix(
      in srgb,
      var(--skill-node-frame-color) 65%,
      black
    );

    stroke-width: 3;
    stroke-linecap: round;


    //opacity: 0.6;

    transition: stroke-dasharray 0.3s ease;
  }

  // ─────────────────────────────────────────
  // RING-MASTERY LAYERING (arcaneglow)
  //
  // Die XP-Linie läuft um den Node herum.
  // Reihenfolge von vorne nach hinten:
  // innerer Rahmen > XP-Linie > äußerer Rahmen
  // ─────────────────────────────────────────

  &--arcane-mastery {
    // Inneren Rahmen oberhalb der XP-Linie nachzeichnen,
    // damit die Linie den Rahmen nicht überlagert.
    &::before {
      content: '';

      position: absolute;
      inset: calc(-1 * var(--skill-node-border-width));
      z-index: 3;

      border: var(--skill-node-border-width) var(--skill-node-border-style) var(--skill-node-frame-color);
      border-radius: inherit;

      pointer-events: none;
    }

    .skill-node__mastery {
      z-index: 2;
    }

    .skill-node__corner {
      z-index: 1;
    }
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
  // DESIGN B: BILD-COVER
  // ─────────────────────────────────────────

  &--cover-layout {
    // Bewusst KEINE eigene Größe: Das Bild liegt hinter dem Inhalt, die
    // Node-Maße kommen weiterhin ausschließlich aus dem normalen Fluss
    // (Padding, Bildfläche, Titel, Status) und sind damit identisch zu
    // Design A.
    isolation: isolate;

    .skill-node__cover-image {
      position: absolute;
      inset: 0;
      z-index: 0;

      border-radius: inherit;

      background: var(--skill-node-background);

      overflow: hidden;

      pointer-events: none;
    }

    .skill-node__cover-image-media {
      display: block;

      width: 100%;
      height: 100%;

      object-fit: cover;
    }

    .skill-node__cover-scrim {
      position: absolute;
      inset: 0;

      background: linear-gradient(
        to bottom,
        rgba(0, 0, 0, 0.08) 0%,
        transparent 28%,
        transparent 58%,
        rgba(0, 0, 0, 0.55) 100%
      );
    }

    // Kleines Bild/Icon nur noch als Platzhalter: unsichtbar, aber die
    // Fläche bleibt reserviert.
    .skill-node__image,
    .skill-node__icon {
      visibility: hidden;
    }

    // Ohne (ladbares) Bild: großes Icon mittig über dem Cover.
    .skill-node__cover-icon {
      position: absolute;
      inset: 0;
      z-index: 1;

      display: flex;
      align-items: center;
      justify-content: center;

      padding-bottom: 18px;

      font-size: 64px;
      line-height: 1;

      filter: drop-shadow(0 3px 8px rgba(0, 0, 0, 0.45));
    }

    // Unsichtbarer Platzhalter mit den Titel-Maßen aus Design A. Er hält
    // Breite und Höhe des Nodes, während die Pille frei schweben kann.
    .skill-node__title--sizer {
      visibility: hidden;
    }

    // Titel liegt auf der oberen Kante und läuft halb darüber hinaus.
    .skill-node__title--pill {
      position: absolute;
      // Absolut positionierte Kinder beziehen sich auf die Innenkante des
      // Rahmens. Der negative Border-Offset setzt die Pillenmitte exakt auf
      // die Außenkante – unabhängig von der Rahmenbreite des Designs.
      top: calc(-1 * var(--skill-node-border-width));
      left: 50%;
      z-index: 4;

      // Ohne max-content würde die absolut positionierte Pill auf die halbe
      // Node-Breite geschrumpft und selbst kurze Titel mehrzeilig umbrechen.
      width: max-content;
      max-width: calc(100% + 16px);

      // Kompaktere Pille: Bei zweizeiligen Titeln wirkte der Wrapper
      // sonst schnell zu hoch/klobig.
      padding: 2px 10px;

      border: 1px solid color-mix(
        in srgb,
        var(--skill-node-frame-color) 55%,
        white
      );
      border-radius: 999px;

      background: color-mix(
        in srgb,
        var(--skill-node-frame-color) 12%,
        white
      );

      box-shadow: 0 3px 10px rgba(0, 0, 0, 0.25);

      font-size: 15px;
      line-height: 1.1;

      text-align: center;
      overflow-wrap: anywhere;

      transform: translate(-50%, -50%);
    }

    // Status bleibt im Fluss (gleiche Position und damit gleiche Node-Höhe
    // wie in Design A), nur eben lesbar auf dem Bild.
    .skill-node__state {
      position: relative;
      z-index: 2;

      color: white;

      opacity: 0.9;

      text-shadow: 0 1px 4px rgba(0, 0, 0, 0.85);
    }

    .skill-node__mastery-bar {
      z-index: 2;
    }
  }

  // ─────────────────────────────────────────
  // STATES
  // ─────────────────────────────────────────

  // Ohne transparentes Design: verfügbar sieht aus wie aktiv, gesperrt
  // bleibt abgedunkelt und entsättigt.
  &--locked {
    opacity: 0.45;
    filter: grayscale(0.8);
  }

  // Transparentes Design (Standard): nur die noch nicht erreichten
  // Zustände treten in den Hintergrund.
  &--transparent#{&}--available {
    opacity: 0.5;
    filter: grayscale(1);
  }

  &--transparent#{&}--locked {
    opacity: 0.2;
    filter: grayscale(1);
  }

  // ─────────────────────────────────────────
  // RARITY
  // ─────────────────────────────────────────

  &--rarity-common {
    --skill-node-rarity-color: var(--skill-node-color-common);
    --skill-node-glow: var(--skill-node-glow-common);
    --skill-node-corner-color: var(--skill-node-frame-color);
  }

  &--rarity-uncommon {
    --skill-node-rarity-color: var(--skill-node-color-uncommon);
    --skill-node-glow: var(--skill-node-glow-uncommon);
    --skill-node-corner-color: var(--skill-node-frame-color);
  }

  &--rarity-rare {
    --skill-node-rarity-color: var(--skill-node-color-rare);
    --skill-node-glow: var(--skill-node-glow-rare);
    --skill-node-corner-color: var(--skill-node-frame-color);
  }

  &--rarity-epic {
    --skill-node-rarity-color: var(--skill-node-color-epic);
    --skill-node-glow: var(--skill-node-glow-epic);
    --skill-node-corner-color: var(--skill-node-frame-color);
  }

  &--rarity-legendary {
    --skill-node-rarity-color: var(--skill-node-color-legendary);
    --skill-node-glow: var(--skill-node-glow-legendary);
    --skill-node-corner-color: var(--skill-node-frame-color);
  }

  // ─────────────────────────────────────────
  // MASTERED FRAME (golden, übersteuert Rarity)
  // ─────────────────────────────────────────

  &--mastered {
    // Nur Rahmen/Akzent auf Gold setzen – die Rarity-Farbe bleibt
    // erhalten, damit der Orb die Rarity weiterhin anzeigt.
    --skill-node-frame-color: var(--skill-node-color-mastered);
    --skill-node-glow: var(--skill-node-glow-mastered);

    // Blend-Kontext, damit der Gold-Wash (multiply) nur mit dem
    // Node selbst verrechnet wird – nicht mit der Karte dahinter.
    isolation: isolate;

    animation: skill-node-mastered-shimmer 5.5s ease-in-out infinite;
  }

  // Sanfter Gold-Wash über den gesamten Node (Emblem-Look).
  &__emblem {
    position: absolute;
    inset: 0;
    z-index: 2;

    border-radius: inherit;

    pointer-events: none;

    background:
      // feine, unregelmäßige Metall-Textur (bricht das Streifenmuster)
      url("data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='160'%20height='160'%3E%3Cfilter%20id='n'%3E%3CfeTurbulence%20type='fractalNoise'%20baseFrequency='0.85'%20numOctaves='3'%20stitchTiles='stitch'/%3E%3CfeColorMatrix%20type='saturate'%20values='0'/%3E%3C/filter%3E%3Crect%20width='100%25'%20height='100%25'%20filter='url(%23n)'%20opacity='0.28'/%3E%3C/svg%3E") center / 160px 160px,
      // außermittiger Glanzpunkt (Lichtquelle)
      radial-gradient(
        68% 130% at 24% -12%,
        rgba(255, 252, 232, 0.6) 0%,
        rgba(255, 240, 190, 0.18) 42%,
        transparent 70%
      ),
      // breite, asymmetrische Reflexion (kein gleichmäßiger Rhythmus)
      linear-gradient(
        118deg,
        rgba(88, 64, 14, 0.85) 0%,
        rgba(150, 112, 26, 0.6) 24%,
        rgba(255, 244, 200, 0.55) 39%,
        rgba(190, 144, 16, 0.55) 51%,
        rgba(104, 78, 18, 0.78) 70%,
        rgba(214, 172, 66, 0.5) 86%,
        rgba(96, 72, 16, 0.8) 100%
      ),
      // leichte Vignette für Emblem-Tiefe
      radial-gradient(
        135% 135% at 50% 50%,
        transparent 58%,
        rgba(88, 64, 14, 0.32) 100%
      );

    mix-blend-mode: multiply;
  }

  // Zarter Gold-Schimmer, der diagonal über den Node zieht.
  &--mastered::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: 3;

    border-radius: inherit;

    pointer-events: none;

    background: linear-gradient(
      115deg,
      transparent 38%,
      rgba(255, 226, 140, 0.16) 47%,
      rgba(255, 250, 224, 0.3) 50%,
      rgba(255, 226, 140, 0.16) 53%,
      transparent 62%
    );
    background-size: 250% 100%;
    background-position: 200% 0;

    opacity: 0;

    animation: skill-node-mastered-sheen 8s ease-in-out infinite;
  }

  // ─────────────────────────────────────────
  // CONTENT
  // ─────────────────────────────────────────

  &__image {
    display: block;

    width: 48px;
    height: 48px;

    margin: 0 auto 8px;

    border-radius: 12px;

    background: rgba(0, 0, 0, 0.06);

    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.18);

    object-fit: cover;

    user-select: none;
    pointer-events: none;
  }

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

    // In der Ansicht bleibt der Platz erhalten (stabile Node-Größe),
    // der Status-Text wird aber ausgeblendet.
    &--view {
      visibility: hidden;
    }
  }
}

// ─────────────────────────────────────────
// MASTERED ANIMATIONS
// ─────────────────────────────────────────

@keyframes skill-node-mastered-shimmer {
  0%, 100% {
    box-shadow: var(--skill-node-glow),
    var(--skill-node-shadow),
    var(--skill-node-inner-border);
  }

  50% {
    box-shadow: var(--skill-node-glow-mastered-strong),
    var(--skill-node-shadow),
    var(--skill-node-inner-border);
  }
}

@keyframes skill-node-mastered-sheen {
  0% {
    background-position: 200% 0;
    opacity: 0;
  }

  12% {
    opacity: 1;
  }

  58% {
    background-position: -200% 0;
    opacity: 1;
  }

  72%, 100% {
    background-position: -200% 0;
    opacity: 0;
  }
}

/*
 * Verbindungspunkte
 *
 * Vue Flow setzt das Kantenende auf die Kante des Handles (oben die
 * Oberkante, unten die Unterkante), nicht auf dessen Mitte. Ein normal
 * großer Handle würde die Linie daher um eine halbe Handle-Höhe plus
 * Rahmenbreite verschieben.
 *
 * Deshalb gibt es zwei Arten von Handles:
 *  - Anker: 0 × 0 px, unsichtbar, immer exakt auf der Außenkante des
 *    Rahmens. An ihnen hängen alle Kanten (sourceHandle/targetHandle).
 *  - Greifpunkte: sichtbar und nur im Edit-Modus, außerhalb des Nodes,
 *    damit man sie frei greifen kann.
 */
.skill-node :deep(.skill-node__handle-anchor) {
  width: 0;
  height: 0;
  min-width: 0;
  min-height: 0;

  border: 0;
  background: transparent;
  box-shadow: none;

  opacity: 0;
  pointer-events: none;
}

// Anker exakt auf der Außenkante (Positionierung bezieht sich auf die
// Innenkante des Rahmens).
.skill-node :deep(.skill-node__handle-anchor.vue-flow__handle-top) {
  top: calc(-1 * var(--skill-node-border-width, 2px));
}

.skill-node :deep(.skill-node__handle-anchor.vue-flow__handle-bottom) {
  bottom: calc(-1 * var(--skill-node-border-width, 2px));
}

// Greifpunkte im Edit-Modus nach außen schieben; in der Ansicht unsichtbar
// (aber im Layout, damit Vue Flow die Bounds messen kann).
.skill-node:not(.skill-node--edit) :deep(.skill-node__handle-grab) {
  visibility: hidden;
  pointer-events: none;
}

.skill-node--edit :deep(.skill-node__handle-grab.vue-flow__handle-top) {
  top: -16px;
}

.skill-node--edit :deep(.skill-node__handle-grab.vue-flow__handle-bottom) {
  bottom: -24px;
}

// Design B: Pille ragt über die Oberkante – Punkt im Edit-Modus darüber setzen.
.skill-node--edit.skill-node--cover-layout :deep(.skill-node__handle-grab.vue-flow__handle-top) {
  top: -32px;
}

@media (prefers-reduced-motion: reduce) {
  .skill-node--mastered,
  .skill-node--mastered::after {
    animation: none;
  }
}

// NODE-MENÜ (nur im Edit-Modus)
// Bubble hängt halb über der oberen rechten Ecke, damit sie sichtbar
// zum Node gehört, aber nicht im Inhalt liegt.
.skill-node__menu {
  position: absolute;
  top: -15px;
  right: -15px;
  z-index: 6;

  // Wie die 3-Punkte-Bubble an den Verbindungen: erst bei Hover sichtbar.
  // Der Button ragt über den Node hinaus; da er ein Kind des Nodes ist,
  // gilt :hover auch dann weiter, wenn der Zeiger auf dem Überstand liegt.
  opacity: 0;
  pointer-events: none;

  transition: opacity 0.15s ease;
}

.skill-node:hover .skill-node__menu,
.skill-node:focus-within .skill-node__menu,
.skill-node__menu--open {
  opacity: 1;
  pointer-events: auto;
}

// Touch-Geräte kennen kein Hover – dort bleibt der Button sichtbar.
@media (hover: none) {
  .skill-node__menu {
    opacity: 1;
    pointer-events: auto;
  }
}

.skill-node__menu-button {
  width: calc(22px * var(--skilltree-menu-scale, 1));
  height: calc(22px * var(--skilltree-menu-scale, 1));
  min-width: calc(22px * var(--skilltree-menu-scale, 1)) !important;
  min-height: calc(22px * var(--skilltree-menu-scale, 1));
  padding: 0;

  background: rgba(255, 255, 255, 0.82);
  color: rgba(0, 0, 0, 0.7);

  font-size: calc(12px * var(--skilltree-menu-scale, 1)) !important;

  backdrop-filter: blur(4px);

  transition: background 0.15s ease;

  &:hover {
    background: rgba(255, 255, 255, 0.95);
  }
}

// Dark Mode: gleiche Optik wie die 3-Punkte-Bubble an den Verbindungen.
body.body--dark .skill-node__menu-button {
  background: rgba(34, 32, 42, 0.92);
  color: #f0f0f0;

  &:hover {
    background: rgba(48, 45, 60, 0.96);
  }
}
</style>
