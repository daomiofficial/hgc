<template>
  <div class="world-peace-chapters">
    <!--
      KAPITEL-LEISTE

      Eingeklappt ist nur der Handle sichtbar (schmale, hohe Leiste am
      rechten Rand). Ein Klick klappt die Leiste auf; die Kapitel stehen
      dann hochkant als Segmente darin.
    -->
    <aside
      class="world-peace-chapters__menu"
      :class="{'world-peace-chapters__menu--open': open}"
      aria-label="Kapitel"
    >
      <button
        type="button"
        class="world-peace-chapters__toggle"
        :aria-expanded="open"
        aria-controls="world-peace-chapter-tabs"
        :aria-label="open ? 'Kapitel-Leiste einklappen' : 'Kapitel-Leiste ausklappen'"
        @click="toggleMenu"
      >
        <template v-if="open">
          <span
            class="world-peace-chapters__chevron"
            aria-hidden="true"
          >›</span>
        </template>

        <template v-else>
          <span
            class="world-peace-chapters__chevron world-peace-chapters__chevron--collapsed"
            aria-hidden="true"
          >‹</span>

          <span class="world-peace-chapters__handle-label">
            Kapitel
          </span>
        </template>
      </button>

      <div
        v-if="open"
        id="world-peace-chapter-tabs"
        class="world-peace-chapters__tabs"
      >
        <button
          v-for="phase in phases"
          :key="phase.id"
          type="button"
          class="world-peace-chapters__tab"
          :class="{
            'world-peace-chapters__tab--active': phase.id === active
          }"
          :style="{'--accent': phase.accent}"
          :aria-expanded="phase.id === active"
          aria-controls="world-peace-chapter-panel"
          @click="selectPhase(phase)"
        >
          <span class="world-peace-chapters__tab-label">
            {{ phase.number }} · {{ phase.shortLabel }}
          </span>
        </button>
      </div>
    </aside>

    <!-- KAPITEL-BESCHREIBUNG -->
    <Transition name="world-peace-chapters-panel">
      <aside
        v-if="activePhase"
        id="world-peace-chapter-panel"
        class="world-peace-chapters__panel"
        :style="{'--accent': activePhase.accent}"
        role="region"
        :aria-label="`Kapitel ${activePhase.number}: ${activePhase.label}`"
      >
        <button
          type="button"
          class="world-peace-chapters__close"
          aria-label="Kapitel schließen"
          @click="closePanel"
        >
          ×
        </button>

        <div class="world-peace-chapters__scroll">
          <div class="world-peace-chapters__overline">
            Kapitel {{ activePhase.number }}
          </div>

          <h2 class="world-peace-chapters__title">
            {{ activePhase.label }}
          </h2>

          <div
            class="world-peace-chapters__rule"
            aria-hidden="true"
          />

          <p class="world-peace-chapters__description">
            {{ activePhase.description }}
          </p>
        </div>
      </aside>
    </Transition>
  </div>
</template>

<script setup>
import {computed, onBeforeUnmount, onMounted, watch} from 'vue'

import {worldPeacePhases} from '@/data/worldpeace/phases'

const props = defineProps({
  // Leiste aufgeklappt?
  open: {
    type: Boolean,
    default: false
  },

  // ID des Kapitels, dessen Beschreibung offen ist (null = keine).
  active: {
    type: String,
    default: null
  }
})

const emit = defineEmits(['update:open', 'update:active'])

const phases = worldPeacePhases

const activePhase = computed(() =>
  phases.find(phase => phase.id === props.active) ?? null
)

const toggleMenu = () => {
  emit('update:open', !props.open)
}

// Erneuter Klick auf das aktive Kapitel schließt die Beschreibung.
const selectPhase = phase => {
  emit('update:active', props.active === phase.id ? null : phase.id)
}

const closePanel = () => {
  emit('update:active', null)
}

// Wird die Leiste eingeklappt, verschwindet auch die Beschreibung.
watch(
  () => props.open,
  open => {
    if (!open && props.active) {
      emit('update:active', null)
    }
  }
)

const handleKeydown = event => {
  if (event.key !== 'Escape') {
    return
  }

  if (props.active) {
    closePanel()
    return
  }

  if (props.open) {
    toggleMenu()
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<style scoped lang="scss">
.world-peace-chapters {
  position: absolute;
  inset: 0;

  // Nur Leiste und Panel fangen Klicks ab — die Karte bleibt bedienbar.
  pointer-events: none;

  z-index: 900;
}

// KAPITEL-LEISTE

.world-peace-chapters__menu {
  position: absolute;
  top: 12px;
  right: 0;
  bottom: 12px;

  display: flex;
  flex-direction: column;

  width: 44px;

  overflow: hidden;

  background:
    radial-gradient(
      ellipse at right center,
      #f4dfaa 0%,
      #e8c987 70%,
      #d5b36c 100%
    );

  color: #3d2a16;

  border: 2px solid #76552d;
  border-right: none;
  border-radius: 10px 0 0 10px;

  outline: 1px solid rgba(90, 55, 20, 0.35);
  outline-offset: 2px;

  box-shadow:
    -3px 3px 10px rgba(40, 25, 10, 0.4),
    inset 0 0 12px rgba(90, 55, 20, 0.18);

  font-family: Georgia, 'Times New Roman', serif;

  pointer-events: auto;

  transition: width 0.22s ease;

  z-index: 2;
}

.world-peace-chapters__menu--open {
  width: 88px;
}

.world-peace-chapters__toggle {
  flex: none;

  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;

  width: 100%;
  min-height: 46px;

  padding: 0;

  background: transparent;
  border: none;

  color: #3d2a16;

  font-family: Georgia, 'Times New Roman', serif;

  cursor: pointer;
}

// Eingeklappt füllt der Griff die ganze Leiste aus.
.world-peace-chapters__menu:not(.world-peace-chapters__menu--open)
  .world-peace-chapters__toggle {
  flex: 1;
}

.world-peace-chapters__handle-label {
  writing-mode: vertical-rl;

  transform: rotate(180deg);

  font-size: 12px;
  font-weight: bold;

  text-transform: uppercase;
  letter-spacing: 2.5px;

  opacity: 0.75;
}

.world-peace-chapters__chevron {
  font-size: 26px;
  line-height: 1;

  opacity: 0.7;

  transition:
    transform 0.2s ease,
    opacity 0.2s ease;
}

// Eingeklappt zeigt der Chevron nach links: "hier geht es auf".
.world-peace-chapters__chevron--collapsed {
  font-size: 22px;

  opacity: 0.65;
}

.world-peace-chapters__toggle:hover .world-peace-chapters__chevron {
  opacity: 1;
}

.world-peace-chapters__toggle:hover .world-peace-chapters__chevron--collapsed {
  transform: translateX(-2px);
}

.world-peace-chapters__toggle:hover .world-peace-chapters__handle-label {
  opacity: 1;
}

// KAPITEL-SEGMENTE (hochkant)
//
// `column-reverse` dreht nur die Anzeige: Kapitel I steht unten, V oben —
// genau wie auf der Karte, wo die Route unten beginnt. Die Reihenfolge im
// DOM bleibt I…V, damit Screenreader und Tab-Reihenfolge der Erzählung
// folgen und nicht der Optik.

.world-peace-chapters__tabs {
  flex: 1;
  min-height: 0;

  display: flex;
  flex-direction: column-reverse;
  gap: 4px;

  padding: 8px 6px 4px;
}

.world-peace-chapters__tab {
  position: relative;

  flex: 1;
  min-height: 0;

  display: flex;
  align-items: center;
  justify-content: center;

  overflow: hidden;

  padding: 10px 0;

  background:
    radial-gradient(
      ellipse at center,
      #f4dfaa 0%,
      #e8c987 70%,
      #d5b36c 100%
    );

  color: #3d2a16;

  border: 1px solid #76552d;
  border-radius: 6px;

  box-shadow:
    1px 2px 4px rgba(40, 25, 10, 0.28),
    inset 0 0 8px rgba(90, 55, 20, 0.15);

  font-family: Georgia, 'Times New Roman', serif;

  cursor: pointer;

  transition:
    transform 0.18s ease,
    border-color 0.18s ease,
    background-color 0.18s ease,
    box-shadow 0.18s ease;
}

.world-peace-chapters__tab:hover {
  transform: translateX(-3px);
}

.world-peace-chapters__tab--active {
  transform: translateX(-6px);

  background:
    radial-gradient(
      ellipse at center,
      #f8e8bf 0%,
      color-mix(in srgb, var(--accent) 18%, #e8c987) 100%
    );

  border-color: var(--accent);

  box-shadow:
    2px 3px 8px rgba(40, 25, 10, 0.4),
    inset 0 0 10px rgba(90, 55, 20, 0.2);
}

// Kapitel-Akzent als schmaler Streifen an der Innenseite.
.world-peace-chapters__tab::before {
  content: '';

  position: absolute;
  top: 6px;
  bottom: 6px;
  left: 4px;

  width: 3px;

  background: var(--accent);
  border-radius: 2px;

  opacity: 0.5;

  pointer-events: none;
}

.world-peace-chapters__tab--active::before {
  opacity: 1;
}

.world-peace-chapters__tab-label {
  writing-mode: vertical-rl;

  transform: rotate(180deg);

  font-size: 12px;
  font-weight: bold;

  letter-spacing: 0.4px;

  white-space: nowrap;
}

// KAPITEL-BESCHREIBUNG

.world-peace-chapters__panel {
  position: absolute;
  top: 12px;
  right: 96px;
  bottom: 12px;

  display: flex;
  flex-direction: column;

  width: 400px;
  max-width: calc(100% - 120px);

  overflow: hidden;

  background:
    radial-gradient(
      ellipse at center,
      #f4dfaa 0%,
      #e8c987 70%,
      #d5b36c 100%
    );

  color: #3d2a16;

  border: 2px solid #76552d;
  border-radius: 2px;

  outline: 1px solid rgba(90, 55, 20, 0.35);
  outline-offset: 3px;

  box-shadow:
    3px 4px 12px rgba(40, 25, 10, 0.45),
    inset 0 0 16px rgba(90, 55, 20, 0.18);

  font-family: Georgia, 'Times New Roman', serif;

  pointer-events: auto;

  z-index: 1;
}

// Innere gestrichelte Kartenkante (wie im Detail-Panel).
.world-peace-chapters__panel::before {
  content: '';

  position: absolute;
  inset: 5px;

  border: 1px dashed rgba(90, 55, 20, 0.3);

  pointer-events: none;
}

.world-peace-chapters__scroll {
  position: relative;
  z-index: 1;

  flex: 1;
  min-height: 0;

  overflow-y: auto;

  padding: 22px 26px 26px;
}

.world-peace-chapters__close {
  position: absolute;
  top: 2px;
  right: 2px;

  z-index: 2;

  width: 34px;
  height: 34px;

  padding: 0;

  background: transparent;
  border: none;

  color: #3d2a16;

  font-family: Georgia, 'Times New Roman', serif;
  font-size: 24px;
  line-height: 1;

  cursor: pointer;
  opacity: 0.55;

  transition: opacity 0.15s ease;
}

.world-peace-chapters__close:hover {
  opacity: 1;
}

.world-peace-chapters__overline {
  font-size: 11px;
  font-weight: bold;

  text-transform: uppercase;
  letter-spacing: 1.5px;

  opacity: 0.65;
}

.world-peace-chapters__title {
  margin: 4px 0 0;

  font-size: 22px;
  line-height: 1.2;
  letter-spacing: 0.3px;
}

.world-peace-chapters__rule {
  width: 56px;
  height: 2px;

  margin: 12px 0 14px;

  background: var(--accent);

  opacity: 0.8;
}

.world-peace-chapters__description {
  margin: 0;

  font-size: 15px;
  line-height: 1.55;

  white-space: pre-line;
}

// EIN-/AUSGLEITEN
//
// Das Panel gleitet hinter der Leiste hervor (Leiste liegt auf z-index 2).

.world-peace-chapters-panel-enter-active,
.world-peace-chapters-panel-leave-active {
  transition:
    transform 0.24s ease,
    opacity 0.24s ease;
}

.world-peace-chapters-panel-enter-from,
.world-peace-chapters-panel-leave-to {
  transform: translateX(100%);
  opacity: 0;
}

// Sehr niedrige Viewports: Die 5 Segmente werden kurz, Labels kleiner.
@media (max-height: 640px) {
  .world-peace-chapters__tab-label {
    font-size: 10px;
    letter-spacing: 0;
  }

  .world-peace-chapters__handle-label {
    font-size: 10px;
    letter-spacing: 1.5px;
  }
}

// MOBILE

@media (max-width: 600px) {
  .world-peace-chapters__menu {
    top: 0;
    bottom: 0;

    width: 40px;

    border-radius: 0;
  }

  .world-peace-chapters__menu--open {
    width: 74px;
  }

  .world-peace-chapters__tab-label {
    font-size: 11px;
  }

  .world-peace-chapters__panel {
    top: 0;
    right: 0;
    bottom: 0;
    left: 0;

    width: auto;
    max-width: none;

    border: none;
    border-radius: 0;
    outline: none;

    z-index: 3;
  }

  .world-peace-chapters__panel::before {
    display: none;
  }

  .world-peace-chapters__scroll {
    padding: 56px 20px 28px;
  }

  .world-peace-chapters__close {
    top: 10px;
    right: 10px;

    font-size: 28px;
  }

  .world-peace-chapters__title {
    font-size: 20px;
  }

  .world-peace-chapters__description {
    font-size: 14px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .world-peace-chapters__menu,
  .world-peace-chapters__tab,
  .world-peace-chapters-panel-enter-active,
  .world-peace-chapters-panel-leave-active {
    transition: none;
  }
}
</style>
