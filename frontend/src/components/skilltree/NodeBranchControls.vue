<template>
  <!--
    Gemeinsame Einklapp-Steuerung für ALLE Node-Typen.
    Drei Chevrons wie am Skill-Node:
    - oben links: Baum isolieren (alles außer diesem Branch ausblenden)
    - darunter: diesen Node am Parent einklappen
    - unten links: Zweig einklappen (mit Anzahl-Badge)
    Sichtbarkeit: Hover (nur Maus) oder Detail-Auswahl; zugeklappt/aktiv
    bleiben die jeweiligen Buttons dauerhaft sichtbar.
  -->
  <div class="node-branch-controls">
    <q-btn
      v-if="data.canIsolate"
      class="node-branch-controls__btn node-branch-controls__isolate"
      :class="{
        'node-branch-controls__btn--active': data.isolated,
        'node-branch-controls__btn--visible': reveal || data.isolated
      }"
      :aria-label="isolateLabel"
      :title="isolateLabel"
      dense
      flat
      round
      @click.stop="emit('toggle-isolate', data.id)"
      @pointerdown.stop
    >
      <q-icon
        :name="data.isolated
          ? 'mdi-chevron-double-up'
          : 'mdi-chevron-double-down'"
      />
      <q-tooltip>{{ isolateLabel }}</q-tooltip>
    </q-btn>

    <q-btn
      v-if="data.canSelfFold"
      class="node-branch-controls__btn node-branch-controls__self-fold"
      :class="{ 'node-branch-controls__btn--visible': reveal }"
      aria-label="Diesen Node am übergeordneten Node einklappen"
      title="Am übergeordneten Node einklappen"
      dense
      flat
      round
      @click.stop="emit('toggle-self-collapse', data.id)"
      @pointerdown.stop
    >
      <q-icon name="mdi-chevron-up" />
      <q-tooltip>Am übergeordneten Node einklappen</q-tooltip>
    </q-btn>

    <q-btn
      v-if="canCollapse"
      ref="collapseButtonRef"
      class="node-branch-controls__btn node-branch-controls__collapse"
      :class="{
        'node-branch-controls__collapse--folded': collapsed,
        'node-branch-controls__btn--visible': reveal || collapsed
      }"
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
      />

      <span
        v-if="collapsed"
        class="node-branch-controls__count"
      >{{ descendantCount }}</span>
    </q-btn>

    <SkillExpandMenu
      v-if="canCollapse"
      ref="expandMenuRef"
      :target="collapseButtonEl"
      :collapsed="collapsed"
      :items="foldedDescendants"
      :branch-collapsed="branchCollapsed"
      @collapse="emit('toggle-collapse', data.id)"
      @expand-all="emit('expand-all', data.id)"
      @expand-one-level="emit('expand-one-level', data.id)"
      @expand-keep-folded="emit('expand-keep-folded', data.id)"
      @expand-tree="emit('expand-tree')"
      @expand-folded="nodeId => emit('expand-folded', {parentId: data.id, nodeId})"
    />
  </div>
</template>

<script setup>
import {computed, onUnmounted, ref} from 'vue'

import SkillExpandMenu from '@/components/skilltree/SkillExpandMenu.vue'

const props = defineProps({
  // Node-Daten aus dem Vue-Flow-Node (enthalten collapsed/descendantCount/
  // branchCollapsed/foldedDescendants/canIsolate/canSelfFold/isolated).
  data: {
    type: Object,
    required: true
  },

  // Hover (nur Maus) oder Detail-Auswahl.
  reveal: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits([
  'toggle-collapse',
  'toggle-isolate',
  'toggle-self-collapse',
  'expand-all',
  'expand-one-level',
  'expand-keep-folded',
  'expand-tree',
  'expand-folded'
])

const collapsed = computed(() => Boolean(props.data?.collapsed))
const descendantCount = computed(
  () => Number(props.data?.descendantCount) || 0
)
const foldedDescendants = computed(
  () => props.data?.foldedDescendants ?? []
)
const branchCollapsed = computed(
  () => Boolean(props.data?.branchCollapsed)
)

// Eingebettete Sub-Trees sind read-only und folgen ihrer Karte.
const canCollapse = computed(
  () => descendantCount.value > 0 && !props.data?.embeddedTreeId
)

const collapseButtonRef = ref(null)
const expandMenuRef = ref(null)
const collapseButtonEl = computed(
  () => collapseButtonRef.value?.$el ?? undefined
)

const collapseLabel = computed(() => {
  const unit = descendantCount.value === 1 ? 'Node' : 'Nodes'

  return collapsed.value
    ? `${descendantCount.value} ${unit} ausgeblendet – Zweig ausklappen`
    : `Von unten einklappen (Zweig, ${descendantCount.value} ${unit})`
})

const isolateLabel = computed(() => props.data?.isolated
  ? 'Baum wieder ausklappen'
  : 'Von oben einklappen (Baum)'
)

let collapseClickTimer = null
let lastDirectToggleAt = 0

/**
 * Ein Klick öffnet nur dann das Menü, wenn es echte Optionen gibt.
 * Gibt es nur „Zweig einklappen" (offen, keine Fold-Kinder), klappt der
 * Klick sofort ein – kein unnötiger Zwischenschritt.
 * Doppelklick/-tap schaltet weiterhin direkt um.
 */
function handleCollapseClick() {
  if (!canCollapse.value) {
    return
  }

  const singleAction = !collapsed.value && foldedDescendants.value.length === 0

  if (singleAction) {
    // Zweiter Klick einer Doppelgeste soll nicht wieder aufklappen.
    const now = Date.now()

    if (now - lastDirectToggleAt > 300) {
      lastDirectToggleAt = now
      emit('toggle-collapse', props.data?.id)
    }

    return
  }

  if (collapseClickTimer) {
    clearTimeout(collapseClickTimer)
    collapseClickTimer = null
    emit('toggle-collapse', props.data?.id)
    return
  }

  collapseClickTimer = setTimeout(() => {
    collapseClickTimer = null
    expandMenuRef.value?.openMenu()
  }, 260)
}

onUnmounted(() => {
  clearTimeout(collapseClickTimer)
  collapseClickTimer = null
})
</script>

<style scoped lang="scss">
.node-branch-controls__btn {
  position: absolute;
  z-index: 5;

  width: calc(20px * var(--skilltree-menu-scale, 1));
  height: calc(20px * var(--skilltree-menu-scale, 1));
  min-width: calc(20px * var(--skilltree-menu-scale, 1)) !important;
  min-height: calc(20px * var(--skilltree-menu-scale, 1));
  padding: 0;

  color: inherit;
  background: var(--sk-overlay-bg, var(--skill-node-background,
    color-mix(in srgb, currentColor 12%, transparent)));
  border: 0.5px solid
    var(--skill-node-frame-color, color-mix(in srgb, currentColor 35%, transparent)) !important;
  border-radius: 999px;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.18);

  font-size: calc(12px * var(--skilltree-menu-scale, 1)) !important;

  opacity: 0;
  pointer-events: none;

  transition: opacity 0.15s ease, background 0.15s ease, box-shadow 0.15s ease;

  -webkit-tap-highlight-color: transparent;

  :deep(.q-btn__content) {
    flex-wrap: nowrap;
    gap: 2px;
    line-height: 1;
  }

  :deep(.q-icon) {
    font-size: 1.25em;
  }

  &:hover {
    box-shadow: 0 3px 10px rgba(0, 0, 0, 0.25);
  }

  &--visible {
    opacity: 1 !important;
    pointer-events: auto !important;
  }

  &--active {
    background: color-mix(in srgb, var(--q-primary) 22%, transparent);
    border-color: var(--q-primary) !important;
    color: var(--q-primary);
  }
}

/* Weiches Button-Design (Skilltree-Einstellung): Rahmen weg. */
:global(.skill-tree--buttons-soft) .node-branch-controls__btn {
  border: 0 !important;
}

.node-branch-controls__isolate {
  left: -15px;
  top: -15px;
}

/* 24-px-Schritt: 20-px-Button + 4-px-Lücke. */
.node-branch-controls__self-fold {
  left: -15px;
  top: calc(-15px + 24px * var(--skilltree-menu-scale, 1));
}

.node-branch-controls__collapse {
  left: -15px;
  bottom: -15px;

  &--folded {
    width: auto;
    padding: 0 calc(4px * var(--skilltree-menu-scale, 1));
  }
}

.node-branch-controls__count {
  font-size: calc(11px * var(--skilltree-menu-scale, 1));
  font-weight: 700;
  line-height: 1;
}
</style>
