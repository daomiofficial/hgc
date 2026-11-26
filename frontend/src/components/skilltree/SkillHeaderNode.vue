<template>
  <div
    class="skill-header-node"
    :class="{
      'skill-header-node--disabled': isDisabled,
      'skill-header-node--mastered': isMastered,
      'skill-header-node--collapsed': collapsed,
      'skill-header-node--has-collapse': canCollapse,
      'skill-header-node--detail-selected': detailSelected,
      'skill-header-node--collapse-reveal': collapseReveal,
      'skill-header-node--multiline': Boolean(data.multiline),
      'skill-header-node--edit': editMode
    }"
    @pointerenter="handlePointerEnter"
    @pointerleave="handlePointerLeave"
    @pointerdown="handlePointerDown"
  >
    <!-- ANKER: immer exakt am Rahmen, nur für die Kantengeometrie. -->
    <Handle
      id="anchor-top"
      type="target"
      :position="Position.Top"
      :connectable="false"
      class="skill-header-node__handle-anchor"
    />

    <!-- GREIFPUNKT: außerhalb des Rahmens; immer gerendert, damit Vue Flow
         die Bounds messen kann. In der Ansicht unsichtbar. -->
    <Handle
      id="grab-top"
      type="target"
      :position="Position.Top"
      class="skill-header-node__handle-grab"
    />

    <div class="skill-header-node__bubble">
      {{ data.title }}
    </div>

    <!-- ZWEIG EINKLAPPEN (analog zum Skill-Node) -->
    <q-btn
      v-if="canCollapse"
      ref="collapseButtonRef"
      class="skill-header-node__collapse"
      :class="{'skill-header-node__collapse--folded': collapsed}"
      :aria-label="collapseLabel"
      :title="collapseLabel"
      dense
      flat
      round
      @click.stop="handleCollapseClick"
      @pointerdown.stop
    >
      <q-icon
        :name="collapsed ? 'mdi-chevron-down' : 'mdi-chevron-up'"
        size="14px"
      />

      <span
        v-if="collapsed"
        class="skill-header-node__collapse-count"
      >{{ descendantCount }}</span>
    </q-btn>

    <!-- ANKER unten: Endpunkt der Kanten, immer am Rahmen. -->
    <Handle
      id="anchor-bottom"
      type="source"
      :position="Position.Bottom"
      :connectable="false"
      class="skill-header-node__handle-anchor"
    />

    <!-- GREIFPUNKT unten: immer gerendert, in der Ansicht unsichtbar. -->
    <Handle
      id="grab-bottom"
      type="source"
      :position="Position.Bottom"
      class="skill-header-node__handle-grab"
    />

    <!-- EDIT-MODUS: NODE-MENÜ (oben rechts) -->
    <div
      v-if="editMode && !data.embeddedTreeId"
      class="skill-header-node__menu"
      :class="{'skill-header-node__menu--open': isMenuOpen}"
      @pointerdown.stop
    >
      <q-btn
        class="skill-header-node__menu-button toolbar-btn"
        icon="mdi-dots-vertical"
        dense
        flat
        round
        aria-label="Abschnitts-Menü"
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
                Durch Skill ersetzen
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

    <!-- AUSKLAPP-MENÜ (nur wenn willentlich zugeklappte Nodes darunter sind) -->
    <SkillExpandMenu
      ref="expandMenuRef"
      :target="collapseButtonEl"
      :items="foldedDescendants"
      :branch-collapsed="branchCollapsed"
      @expand-all="emit('expand-all', data.id)"
      @expand-keep-folded="emit('expand-keep-folded', data.id)"
      @expand-folded="nodeId => emit('expand-folded', {parentId: data.id, nodeId})"
    />
  </div>
</template>

<script setup>
import {computed, inject, ref} from 'vue'
import {Handle, Position} from '@vue-flow/core'
import SkillExpandMenu from '@/components/skilltree/SkillExpandMenu.vue'

const props = defineProps({
  data: {
    type: Object,
    required: true
  },

  // Einklappen von Zweigen (wie beim Skill-Node).
  collapsed: {
    type: Boolean,
    default: false
  },

  descendantCount: {
    type: Number,
    default: 0
  },

  // true, wenn dieser Header als Zweig eingeklappt ist.
  branchCollapsed: {
    type: Boolean,
    default: false
  },

  // Willentlich zugeklappte Nodes unterhalb dieses Headers ({id, title}).
  foldedDescendants: {
    type: Array,
    default: () => []
  },

  // true, solange dieser Header im Detail-Panel geöffnet ist.
  detailSelected: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits([
  'duplicate-node',
  'copy-node',
  'replace-node',
  'delete-node',
  'toggle-collapse',
  'expand-all',
  'expand-keep-folded',
  'expand-folded'
])

const editMode = inject('skillTreeEditMode', ref(false))

// Menü liegt im Portal: Button sichtbar halten, solange es offen ist.
const isMenuOpen = ref(false)

// Gleiche Hover-Wahrheit wie am Skill-Node: nur echte Maus. Touch/Tablet
// zeigen den Einklapp-Chevron ausschließlich bei Auswahl; zugeklappt
// bleibt er ohnehin dauerhaft sichtbar.
const pointerHover = ref(false)

const collapseReveal = computed(
  () => pointerHover.value || props.detailSelected
)

function handlePointerEnter(event) {
  pointerHover.value = event?.pointerType === 'mouse'
}

function handlePointerLeave() {
  pointerHover.value = false
}

function handlePointerDown(event) {
  if (event?.pointerType !== 'mouse') {
    pointerHover.value = false
  }
}

/*
 * Header sind nie "aktiv". Solange ihre Voraussetzungen nicht erfüllt sind,
 * erscheinen sie ausgegraut – analog zu gesperrten Skill-Nodes.
 */
const isDisabled = computed(() => props.data.state === 'locked')

// Gold nur, wenn der komplette prerequisite-Branch darunter gemeistert
// ist (wird in SkillTree.vue berechnet).
const isMastered = computed(() => props.data.state === 'mastered')

const canCollapse = computed(
  () => props.descendantCount > 0 && !props.data.embeddedTreeId
)

const collapseButtonRef = ref(null)
const expandMenuRef = ref(null)
const collapseButtonEl = computed(
  () => collapseButtonRef.value?.$el ?? undefined
)

const collapseLabel = computed(() => {
  const count = props.descendantCount
  const unit = count === 1 ? 'Node' : 'Nodes'

  return props.collapsed
    ? `${count} ${unit} ausgeblendet – Zweig ausklappen`
    : `Zweig einklappen (${count} ${unit})`
})

function handleCollapseClick() {
  // Beim Ausklappen mit willentlich zugeklappten Nodes: Auswahl-Menü
  // statt alles auf einmal zu öffnen.
  if (props.collapsed && props.foldedDescendants.length > 0) {
    expandMenuRef.value?.openMenu()
    return
  }

  emit('toggle-collapse', props.data.id)
}
</script>

<style scoped lang="scss">
/*
 * HEADER NODE
 *
 * Reiner Abschnitts-Header ohne Orb oder Mastery.
 * Er ist in der Skill-Progression "transparent":
 * Die Availability-Logik schaut durch ihn hindurch
 * auf seine eigenen Prerequisites.
 *
 * Sein data.state ('available' | 'locked') steuert lediglich die
 * Darstellung: Ohne erfüllte Voraussetzungen erscheint er ausgegraut.
 */
.skill-header-node {
  position: relative;

  // Neutraler Rahmen, der sich an Light/Dark anpasst (kein Lila).
  --skill-header-border-color: rgba(0, 0, 0, 0.18);
  --skill-header-border-color-hover: rgba(0, 0, 0, 0.34);
  --skill-header-hover-glow: 0 0 12px rgba(0, 0, 0, 0.12);
  --skill-header-shadow: 0 4px 14px rgba(0, 0, 0, 0.16);

  padding: 10px 24px;

  border: 2px solid var(--skill-header-border-color);
  border-radius: 999px;

  background: var(--skill-node-background, #ffffff);

  box-shadow: var(--skill-header-shadow);

  color: #222;

  text-align: center;

  cursor: default;

  transition: border-color 0.2s ease,
  box-shadow 0.2s ease;

  &__bubble {
    font-size: 15px;
    font-weight: 700;

    text-transform: uppercase;
    letter-spacing: 0.06em;

    white-space: nowrap;
  }

  // Mehrzeilig: Text bricht um und respektiert Zeilenumbrüche aus dem
  // Edit-Feld. Die Pille wird zum abgerundeten Rechteck.
  &--multiline {
    max-width: 360px;
    padding: 12px 20px;

    border-radius: 18px;

    .skill-header-node__bubble {
      white-space: pre-wrap;
      overflow-wrap: anywhere;
      word-break: break-word;
    }
  }

  &:hover {
    border-color: var(--skill-header-border-color-hover);
    box-shadow: var(--skill-header-shadow),
    var(--skill-header-hover-glow);
  }

  /*
   * DISABLED
   *
   * Solange die Voraussetzungen des Abschnitts nicht erfüllt sind,
   * erscheint der Header ausgegraut – analog zu gesperrten Skill-Nodes.
   */
  &--disabled {
    opacity: 0.45;
    filter: grayscale(0.8);

    &:hover {
      border-color: var(--skill-header-border-color);

      box-shadow: var(--skill-header-shadow);
    }
  }

  // Eingeklappte Header bleiben voll sichtbar, damit das Zähl-Badge
  // lesbar ist (analog zum Skill-Node).
  &--disabled#{&}--collapsed {
    opacity: 1;
    filter: none;
  }

  // Hover hebt die Dämpfung bei Headern mit Einklapp-Chevron auf,
  // sonst wäre der Button (Kind des Headers) kaum sichtbar.
  &--disabled#{&}--has-collapse.skill-header-node--pointer-hover {
    opacity: 1;
    filter: none;
  }

  // Touch: Auswahl ersetzt den Hover; am PC bleibt ein ausgewählter
  // deaktivierter Header gedimmt, bis die Maus darüber liegt.
  @media (hover: none) {
    &--disabled#{&}--has-collapse#{&}--detail-selected {
      opacity: 1;
      filter: none;
    }
  }
}

// ─────────────────────────────────────────
// ZWEIG EINKLAPPEN
// ─────────────────────────────────────────

// Kopfzeilen-Badge: eingeklappt immer sichtbar, offen dezent.
.skill-header-node__collapse {
  position: absolute;
  left: 14px;
  bottom: -12px;
  z-index: 5;

  min-width: calc(20px * var(--skilltree-menu-scale, 1));
  min-height: calc(20px * var(--skilltree-menu-scale, 1));
  height: calc(20px * var(--skilltree-menu-scale, 1));
  padding: 0 calc(5px * var(--skilltree-menu-scale, 1));

  color: inherit;
  // Übernimmt die Fläche des Headers, solange kein Overlay-Stil gesetzt ist.
  background: var(--sk-overlay-bg, inherit);
  // MainLayout setzt im Dark Mode global einen grauen 2-px-Rahmen auf
  // alle Buttons – der ist hier spezifischer und muss überschrieben werden.
  border: var(--sk-overlay-border, 1px solid var(--skill-header-border-color-hover)) !important;
  border-radius: 999px;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.18);

  transition: opacity 0.15s ease, box-shadow 0.15s ease;

  -webkit-tap-highlight-color: transparent;

  & :deep(.q-btn__content) {
    flex-wrap: nowrap;
    gap: 2px;
    line-height: 1;
  }

  // Offener Zweig: erst bei Auswahl oder Hover sichtbar, eingeklappt bleibt
  // die Pille mit der Anzahl dauerhaft stehen (auch im Ansichtsmodus).
  // Touch kennt kein Hover – dort zählt nur die Auswahl (Antippen).
  &:not(.skill-header-node__collapse--folded) {
    padding: 0;
    opacity: 0;
    pointer-events: none;
  }

  &:hover {
    box-shadow: 0 3px 10px rgba(0, 0, 0, 0.25);
  }
}

.skill-header-node__collapse-count {
  font-size: calc(11px * var(--skilltree-menu-scale, 1));
  font-weight: 700;
  line-height: 1;
}

.skill-header-node--collapse-reveal .skill-header-node__collapse:not(.skill-header-node__collapse--folded),
.skill-header-node__collapse:not(.skill-header-node__collapse--folded):focus-visible {
  opacity: 1;
  pointer-events: auto;
}

body.body--dark .skill-header-node {
  --skill-header-border-color: rgba(255, 255, 255, 0.18);
  --skill-header-border-color-hover: rgba(255, 255, 255, 0.36);
  --skill-header-hover-glow: 0 0 12px rgba(255, 255, 255, 0.1);
  --skill-header-shadow: 0 4px 14px rgba(0, 0, 0, 0.55);
}

/*
 * MASTERED: Gold, analog zum Mastered-Ring der Skill-Nodes.
 * Der Status wird in SkillTree.vue vergeben, sobald der komplette
 * prerequisite-Branch unter dem Header gemeistert ist.
 *
 * Hintergrund: metallischer Goldverlauf quer durch die Pille (statt des
 * diagonalen Emblem-Washs der Skill-Nodes) mit feiner Textur und
 * statischem Lichtreflex – passend zur breiten Header-Form.
 */
.skill-header-node--mastered,
body.body--dark .skill-header-node--mastered {
  --skill-header-border-color: var(--skill-node-color-mastered, #f6c453);
  --skill-header-border-color-hover: #ffd873;
  --skill-header-hover-glow: 0 0 18px rgba(246, 196, 83, 0.55);
  --skill-header-shadow: 0 0 16px rgba(246, 196, 83, 0.75),
  inset 0 0 0 1px rgba(255, 216, 115, 0.35);

  background:
    linear-gradient(
      180deg,
      rgba(255, 255, 255, 0.32) 0%,
      rgba(255, 255, 255, 0) 52%
    ),
    linear-gradient(
      100deg,
      #c99a26 0%,
      #f6c453 18%,
      #ffe6a0 40%,
      #e8b93f 58%,
      #f9d36f 78%,
      #c99a26 100%
    );

  color: #3b2a06;

  text-shadow: 0 1px 0 rgba(255, 255, 255, 0.3);

  animation: skill-header-mastered-shimmer 5.5s ease-in-out infinite;
}

/* Feine Metall-Textur + außermittiger Lichtreflex, passend zur Pille. */
.skill-header-node--mastered::before {
  content: '';

  position: absolute;
  inset: 0;
  z-index: 0;

  border-radius: inherit;

  pointer-events: none;

  background:
    url("data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='160'%20height='160'%3E%3Cfilter%20id='n'%3E%3CfeTurbulence%20type='fractalNoise'%20baseFrequency='0.85'%20numOctaves='3'%20stitchTiles='stitch'/%3E%3CfeColorMatrix%20type='saturate'%20values='0'/%3E%3C/filter%3E%3Crect%20width='100%25'%20height='100%25'%20filter='url(%23n)'%20opacity='0.22'/%3E%3C/svg%3E") center / 160px 160px,
    radial-gradient(
      90% 220% at 28% -40%,
      rgba(255, 255, 255, 0.65) 0%,
      rgba(255, 248, 220, 0.18) 42%,
      transparent 70%
    );

  mix-blend-mode: soft-light;
}

.skill-header-node--mastered .skill-header-node__bubble {
  position: relative;
  z-index: 1;
}

body.body--dark .skill-header-node.skill-header-node--mastered {
  background:
    linear-gradient(
      180deg,
      rgba(255, 255, 255, 0.2) 0%,
      rgba(255, 255, 255, 0) 55%
    ),
    linear-gradient(
      100deg,
      #b8871f 0%,
      #e3b23c 20%,
      #f8d878 42%,
      #d9a92f 60%,
      #f0c95f 80%,
      #b8871f 100%
    );

  color: #2e2104;

  text-shadow: 0 1px 0 rgba(255, 255, 255, 0.2);
}

@keyframes skill-header-mastered-shimmer {
  0%,
  100% {
    box-shadow: var(--skill-header-shadow);
  }

  50% {
    box-shadow: 0 0 20px rgba(255, 216, 115, 0.9),
    inset 0 0 0 1px rgba(255, 216, 115, 0.5);
  }
}

/*
 * Verbindungspunkte
 *
 * Wie bei den Skill-Nodes: Anker (0 × 0, unsichtbar, exakt auf der
 * Außenkante) für die Kantengeometrie; Greifpunkte nur im Edit-Modus
 * außerhalb des Rahmens.
 */
.skill-header-node :deep(.skill-header-node__handle-anchor) {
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

.skill-header-node :deep(.skill-header-node__handle-anchor.vue-flow__handle-top) {
  top: -1px;
}

.skill-header-node :deep(.skill-header-node__handle-anchor.vue-flow__handle-bottom) {
  bottom: -1px;
}

.skill-header-node:not(.skill-header-node--edit) :deep(.skill-header-node__handle-grab) {
  visibility: hidden;
  pointer-events: none;
}

.skill-header-node--edit :deep(.skill-header-node__handle-grab.vue-flow__handle-top) {
  top: -14px;
}

.skill-header-node--edit :deep(.skill-header-node__handle-grab.vue-flow__handle-bottom) {
  bottom: -14px;
}

// NODE-MENÜ (nur im Edit-Modus)
.skill-header-node__menu {
  position: absolute;
  top: -15px;
  right: -15px;
  z-index: 6;

  // Erst bei Hover sichtbar (wie die Kanten-Bubble). Der Button ragt über
  // den Node hinaus und bleibt über :hover erreichbar, weil er ein Kind
  // des Nodes ist.
  opacity: 0;
  pointer-events: none;

  transition: opacity 0.15s ease;
}

.skill-header-node:hover .skill-header-node__menu,
.skill-header-node:focus-within .skill-header-node__menu,
.skill-header-node__menu--open {
  opacity: 1;
  pointer-events: auto;
}

// Touch-Geräte kennen kein Hover – dort bleibt der Button sichtbar.
@media (hover: none) {
  .skill-header-node__menu {
    opacity: 1;
    pointer-events: auto;
  }
}

.skill-header-node__menu-button {
  width: calc(20px * var(--skilltree-menu-scale, 1));
  height: calc(20px * var(--skilltree-menu-scale, 1));
  min-width: calc(20px * var(--skilltree-menu-scale, 1)) !important;
  min-height: calc(20px * var(--skilltree-menu-scale, 1));
  padding: 0;

  background: var(--sk-overlay-bg, rgba(255, 255, 255, 0.82));
  color: inherit;
  border: var(--sk-overlay-border, 1px solid transparent) !important;

  font-size: calc(12px * var(--skilltree-menu-scale, 1)) !important;

  backdrop-filter: blur(4px);

  transition: background 0.15s ease;

  &:hover {
    background: var(--sk-overlay-bg-hover, rgba(255, 255, 255, 0.95));
  }
}
</style>
