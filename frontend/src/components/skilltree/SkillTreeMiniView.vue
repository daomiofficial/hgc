<template>
  <div
    class="skill-tree skill-tree--fixed-node-size skill-tree-mini"
    :class="[
      `skill-tree--${designId}`,
      `skill-tree--colors-${colorDesignId}`,
      `skill-tree--glow-${glowSystem}`,
      `skill-tree--dim-${skillTreeSettingsStore.dimLevel}`,
      `skill-tree--node-shape-${nodeShape}`,
      `skill-tree--other-${otherNodeDesign}`,
      `skill-tree--other-color-${otherNodeColor}`,
      {'skill-tree--node-titles-hidden': !skillTreeSettingsStore.nodeTitleVisible},
      `skill-tree--buttons-${skillTreeSettingsStore.buttonDesign}`
    ]"
  >
    <VueFlow
      v-if="flowNodes.length"
      :key="treeId"
      :nodes="flowNodes"
      :edges="flowEdges"
      :node-types="nodeTypes"
      :edge-types="edgeTypes"
      fit-view-on-init
      :zoom-on-pinch="false"
      @wheel.capture="handlePinchZoom"
      :min-zoom="MIN_ZOOM"
      :max-zoom="MAX_ZOOM"
      :nodes-draggable="false"
      :nodes-connectable="false"
      :elements-selectable="false"
      :zoom-on-double-click="false"
      :pan-on-drag="true"
      :prevent-scrolling="true"
      class="skill-tree-mini__flow"
    />

    <div
      v-else
      class="skill-tree-mini__empty"
    >
      Kein Skilltree ausgewählt.
    </div>
  </div>
</template>

<script setup>
import {computed, h, markRaw, nextTick, onBeforeUnmount, provide, watch} from 'vue'
import {useQuasar} from 'quasar'
import {VueFlow, useVueFlow} from '@vue-flow/core'

import SkillNode from '@/components/skilltree/SkillNode.vue'
import SkillHeaderNode from '@/components/skilltree/SkillHeaderNode.vue'
import SkillClassNode from '@/components/skilltree/SkillClassNode.vue'
import SkillExternalLinkNode from '@/components/skilltree/SkillExternalLinkNode.vue'
import SkillEdge from '@/components/skilltree/SkillEdge.vue'
import '@/css/skilltree-flow.css'
import '@/css/skilltree-node-designs.css'
import '@/css/skilltree-other-node-designs.css'
import {seedSkillTrees, skillTreeDesigns} from '@/data/skilltree/catalog'
import {
  PROGRESS_MODES,
  resolveMasteryDisplayMode,
  XP_DISPLAY_MODES
} from '@/utils/skilltree/skillProgress'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'

const props = defineProps({
  // ID des Trees, der in dieser Spalte angezeigt wird.
  treeId: {
    type: String,
    default: ''
  },

  // Optionaler Header-Scope: nur dieser Teil des Trees wird gezeigt.
  scopeRootId: {
    type: String,
    default: ''
  }
})

const $q = useQuasar()
const skillTreeStore = useSkillTreeStore()
const skillTreeSettingsStore = useSkillTreeSettingsStore()

// Mastery-Cap des angezeigten Trees (Dance: 1000). Die Mini-Nodes lesen
// ihn per `provide`, damit Ring/Prozent/Level stimmen.
const masteryMax = computed(() => skillTreeStore.getMasteryMax(props.treeId))
provide('skillTreeMasteryMax', masteryMax)

const xpMax = computed(() => skillTreeStore.getXpMax(props.treeId))
provide('skillTreeXpMax', xpMax)

// Gleiche Zoom-Logik wie im großen Skilltree: Trackpad-Pinch zoomt
// deutlich schneller als Vue Flow standardmäßig.
const MIN_ZOOM = 0.05
const MAX_ZOOM = 8
const PINCH_ZOOM_FACTOR = 4

const {getViewport, setViewport, fitView} = useVueFlow()

function handlePinchZoom(event) {
  if (!event.ctrlKey) {
    return
  }

  event.preventDefault()

  const viewport = getViewport()
  const currentZoom = viewport.zoom || 1
  const factor = Math.pow(
    2,
    -event.deltaY * 0.002 * PINCH_ZOOM_FACTOR
  )
  const zoom = Math.max(
    MIN_ZOOM,
    Math.min(MAX_ZOOM, currentZoom * factor)
  )

  const rect = event.currentTarget.getBoundingClientRect()
  const mouseX = event.clientX - rect.left
  const mouseY = event.clientY - rect.top
  const flowX = (mouseX - viewport.x) / currentZoom
  const flowY = (mouseY - viewport.y) / currentZoom

  setViewport({
    x: mouseX - flowX * zoom,
    y: mouseY - flowY * zoom,
    zoom
  })
}

// Beim Tree-Wechsel den neuen Baum einmal vollständig zentrieren.
// Kurz warten, bis Vue Flow die neuen Nodes gemessen hat; das entspricht
// dem Fit-View-Button der nativen Vue-Flow-Toolbar.
let centerTreeTimer = null

function centerTree() {
  clearTimeout(centerTreeTimer)

  nextTick(() => {
    centerTreeTimer = setTimeout(() => {
      centerTreeTimer = null
      fitView({padding: 0.1, duration: 260})
    }, 120)
  })
}

watch(
  [() => props.treeId, () => props.scopeRootId],
  () => centerTree(),
  {flush: 'post'}
)

onBeforeUnmount(() => {
  clearTimeout(centerTreeTimer)
})

const treeAppearance = computed(
  () => skillTreeSettingsStore.treeAppearance?.[props.treeId] ?? {}
)

const designId = computed(() => {
  const override = treeAppearance.value.design

  if (override && override !== 'default' && skillTreeDesigns[override]) {
    return override
  }

  return skillTreeDesigns[skillTreeSettingsStore.design]
    ? skillTreeSettingsStore.design
    : 'arcane'
})

const colorDesignId = computed(() => {
  const override = treeAppearance.value.colorDesign

  return override && override !== 'default'
    ? override
    : skillTreeSettingsStore.colorDesign
})

const glowSystem = computed(() => {
  const override = treeAppearance.value.glowSystem

  return override && override !== 'default'
    ? override
    : skillTreeSettingsStore.defaultGlowSystem
})

const nodeShape = computed(
  () => treeAppearance.value.nodeShape === 'round' ? 'round' : 'default'
)

const otherNodeDesign = computed(() => {
  const override = treeAppearance.value.otherNodeDesign

  return override && override !== 'default'
    ? override
    : skillTreeSettingsStore.otherNodeDesign
})

const otherNodeColor = computed(() => {
  const override = treeAppearance.value.otherNodeColor

  return override && override !== 'default'
    ? override
    : skillTreeSettingsStore.otherNodeColor
})

// Gespeicherter Stand hat Vorrang; Seeds dienen als Fallback für Trees,
// die noch nie auf der normalen Skilltree-Seite geöffnet wurden.
const savedTree = computed(
  () => (props.treeId ? skillTreeStore.getSkillTree(props.treeId) : null)
)
const seedTree = computed(() => seedSkillTrees[props.treeId] ?? null)

const SUPPORTED_NODE_TYPES = new Set(['skill', 'header', 'externalLink', 'class'])

const rawNodes = computed(() => {
  if (savedTree.value?.nodes?.length) {
    return savedTree.value.nodes
  }

  if (!seedTree.value) {
    return []
  }

  const MINI_NODE_TYPES = ['skill', 'class', 'header', 'externalLink']

  return (seedTree.value.skills ?? []).map(skill => ({
    id: skill.id,
    type: MINI_NODE_TYPES.includes(skill.type) ? skill.type : 'skill',
    position: {...skill.position},
    data: {...skill}
  }))
})

const rawEdges = computed(() => {
  if (savedTree.value?.nodes?.length) {
    return savedTree.value.edges ?? []
  }

  return (seedTree.value?.connections ?? []).map((connection, index) => ({
    id: connection.id ?? `mini-edge-${index + 1}`,
    source: connection.source,
    target: connection.target,
    data: {type: connection.type}
  }))
})

// Header-Scope: Root + Nachfahren über starke Kanten; `related` nur,
// wenn ein Node keine stärkere ausgehende Kante hat (wie Subtree-Drag).
const scopeNodeIds = computed(() => {
  if (!props.scopeRootId) {
    return null
  }

  const nodeIds = new Set(rawNodes.value.map(node => node.id))

  if (!nodeIds.has(props.scopeRootId)) {
    return null
  }

  const outgoing = new Map()

  for (const edge of rawEdges.value) {
    if (!nodeIds.has(edge.source) || !nodeIds.has(edge.target)) {
      continue
    }

    if (!outgoing.has(edge.source)) {
      outgoing.set(edge.source, [])
    }

    outgoing.get(edge.source).push({
      id: edge.target,
      type: edge.data?.type ?? 'related'
    })
  }

  const visited = new Set([props.scopeRootId])
  const queue = [props.scopeRootId]

  while (queue.length > 0) {
    const nodeId = queue.shift()
    const links = outgoing.get(nodeId) ?? []
    const strongLinks = links.filter(link => link.type !== 'related')
    const chosenLinks = strongLinks.length > 0 ? strongLinks : links

    for (const link of chosenLinks) {
      if (visited.has(link.id)) {
        continue
      }

      visited.add(link.id)
      queue.push(link.id)
    }
  }

  return visited
})

const flowNodes = computed(() =>
  rawNodes.value
    .filter(node => SUPPORTED_NODE_TYPES.has(node.type ?? 'skill'))
    .filter(node => !scopeNodeIds.value || scopeNodeIds.value.has(node.id))
    .map(node => ({
      ...node,
      type: node.type ?? 'skill',
      data: {...node.data}
    }))
)

const EDGE_RARITY_COLORS = {
  common: 'var(--skill-node-color-common, #d1d5db)',
  uncommon: 'var(--skill-node-color-uncommon, #22c55e)',
  rare: 'var(--skill-node-color-rare, #3b82f6)',
  epic: 'var(--skill-node-color-epic, #a855f7)',
  legendary: 'var(--skill-node-color-legendary, #f97316)'
}

const EDGE_MASTERED_COLOR = 'var(--skill-node-color-mastered, #f6c453)'

const flowEdges = computed(() => {
  const nodeById = new Map(flowNodes.value.map(node => [node.id, node]))
  const inactiveFallback = $q.dark.isActive ? '#d1d5db' : '#94a3b8'
  const activeEdgeColor = `var(--skill-node-edge-common, ${inactiveFallback})`

  return rawEdges.value
    .filter(edge => nodeById.has(edge.source) && nodeById.has(edge.target))
    .map(edge => {
      const target = nodeById.get(edge.target)
      const state = target?.data?.state ?? 'locked'
      const rarity = target?.data?.rarity ?? 'common'

      let edgeColor = `var(--skill-node-edge-inactive, ${inactiveFallback})`
      let edgeOpacity = 1

      if (state === 'mastered') {
        edgeColor = EDGE_MASTERED_COLOR
      } else if (state === 'active') {
        edgeColor = rarity === 'common'
          ? activeEdgeColor
          : (EDGE_RARITY_COLORS[rarity] ?? activeEdgeColor)
      } else if (state === 'available') {
        edgeOpacity = 0.5
      } else if (target?.type === 'externalLink') {
        edgeOpacity = 1
      } else {
        edgeOpacity = skillTreeSettingsStore.transparentMode ? 0.2 : 0.45
      }

      if (edge.data?.type === 'related') {
        edgeOpacity = 0.2
      }

      return {
        ...edge,
        type: 'skill',
        sourceHandle: 'anchor-bottom',
        targetHandle: 'anchor-top',
        data: {
          ...(edge.data ?? {}),
          edgeColor,
          edgeOpacity,
          connectionStyle: skillTreeSettingsStore.connectionStyle
        }
      }
    })
})

function resolveNodeDesign(data) {
  const override = data?.designOverride

  if (skillTreeDesigns[override]) {
    return override
  }

  return designId.value
}

function resolveXpDisplay(data) {
  const override = data?.progressDisplay?.xp

  if (override === 'hidden') {
    return 'off'
  }

  if (PROGRESS_MODES.includes(override)) {
    return override
  }

  return XP_DISPLAY_MODES.includes(
    skillTreeSettingsStore.skillXpDefaultDisplay
  )
    ? skillTreeSettingsStore.skillXpDefaultDisplay
    : 'off'
}

function resolveMasteryDisplay(data) {
  return resolveMasteryDisplayMode(
    data,
    skillTreeSettingsStore.skillProgressDefaultDisplay
  )
}

// Leichte Wrapper: Sie liefern dem bestehenden Node-Design die Props,
// die im Hauptbaum sonst `SkillNodeWithDesign` setzt. Interaktionen
// (Auswahl, Bearbeiten, Einklappen) bleiben in der Fokus-Ansicht aus.
const MiniSkillNode = markRaw({
  name: 'MiniSkillNode',
  props: {
    data: {
      type: Object,
      required: true
    }
  },
  setup(nodeProps) {
    return () => {
      const currentDesignId = resolveNodeDesign(nodeProps.data)

      return h(SkillNode, {
        data: nodeProps.data,
        design: skillTreeDesigns[currentDesignId],
        designId: currentDesignId,
        masteryShine: skillTreeSettingsStore.masteryShine,
        masteryDisplayMode: resolveMasteryDisplay(nodeProps.data),
        xpDisplayMode: resolveXpDisplay(nodeProps.data),
        progressModes: skillTreeSettingsStore.nodeProgressModes,
        badgePlacement: skillTreeSettingsStore.nodeBadgePlacement,
        levelNamingStyle: skillTreeSettingsStore.levelNamingStyle,
        coverLayout: skillTreeSettingsStore.coverLayout,
        transparentMode: skillTreeSettingsStore.transparentMode,
        hoverHighlight: skillTreeSettingsStore.hoverHighlight,
        collapsed: false,
        descendantCount: 0
      })
    }
  }
})

const MiniHeaderNode = markRaw({
  name: 'MiniHeaderNode',
  props: {
    data: {
      type: Object,
      required: true
    }
  },
  setup(nodeProps) {
    return () => h(SkillHeaderNode, {
      data: nodeProps.data,
      collapsed: false,
      descendantCount: 0
    })
  }
})

const MiniExternalLinkNode = markRaw({
  name: 'MiniExternalLinkNode',
  props: {
    data: {
      type: Object,
      required: true
    }
  },
  setup(nodeProps) {
    return () => h(SkillExternalLinkNode, {
      data: nodeProps.data
    })
  }
})

const MiniClassNode = markRaw({
  name: 'MiniClassNode',
  props: {
    data: {
      type: Object,
      required: true
    }
  },
  setup(nodeProps) {
    return () => h(SkillClassNode, {
      data: nodeProps.data,
      editMode: false
    })
  }
})

const nodeTypes = {
  skill: MiniSkillNode,
  class: MiniClassNode,
  header: MiniHeaderNode,
  externalLink: MiniExternalLinkNode
}

const edgeTypes = {
  skill: markRaw(SkillEdge)
}
</script>

<style scoped>
.skill-tree-mini {
  position: relative;

  width: 100%;
  height: 100%;

  overflow: hidden;
}

.skill-tree-mini__flow {
  width: 100%;
  height: 100%;
}

.skill-tree-mini__empty {
  display: flex;
  align-items: center;
  justify-content: center;

  width: 100%;
  height: 100%;

  font-size: 13px;
  opacity: 0.55;
}
</style>
