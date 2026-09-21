<template>
  <!-- SKILLTREE CANVAS -->
  <div
    class="skill-tree"
    :class="`skill-tree--${skillTreeDesign.id}`"
  >

    <!-- TOOLBAR -->
    <div class="skill-tree-toolbar">
      <select
        :value="activeSkillTreeId"
        @change="switchSkillTree($event.target.value)"
      >
        <option
          v-for="(skillTree, id) in skillTrees"
          :key="id"
          :value="id"
        >
          {{ skillTree.title }}
        </option>
      </select>

      <!-- + SKILL BUTTON -->
      <button
        type="button"
        @click="addSkill"
      >
        + Neuer Skill
      </button>

      <!-- LAYOUT -->
      <button
        type="button"
        @click="layoutNodes"
      >
        ✨ Layout
      </button>

      <!-- SETTINGS -->
      <div class="skill-tree-settings">
        <button
          type="button"
          class="skill-tree-settings__button"
          @click="showSettings = !showSettings"
        >
          ⚙
        </button>

        <div
          v-if="showSettings"
          class="skill-tree-settings__menu"
        >
          <div class="skill-tree-settings__title">
            Skilltree-Einstellungen
          </div>

          <div class="skill-tree-settings__label">
            Design
          </div>

          <label
            v-for="design in Object.values(skillTreeDesigns)"
            :key="design.id"
            class="skill-tree-settings__option"
          >
            <input
              v-model="skillTreeDesign"
              type="radio"
              :value="design"
            />

            <span>{{ design.name }}</span>
          </label>

          <label class="skill-tree-settings__option">
            <input
              v-model="showMasteryShine"
              type="checkbox"
            />

            <span>XP-Bar Shine</span>
          </label>

          <div class="skill-tree-settings__label">
            Layout
          </div>

          <label class="skill-tree-settings__option">
            <input
              v-model="layoutSpacing"
              type="radio"
              value="narrow"
            />

            <span>Narrow</span>
          </label>

          <label class="skill-tree-settings__option">
            <input
              v-model="layoutSpacing"
              type="radio"
              value="wide"
            />

            <span>Wide</span>
          </label>
        </div>
      </div>
    </div>

    <!-- SKILL TREE -->
    <VueFlow
      ref="vueFlow"
      :zoom-on-pinch="false"
      @wheel.capture="handlePinchZoom"
      :nodes="nodes"
      :edges="edges"
      :node-types="nodeTypes"
      :edge-types="edgeTypes"
      fit-view-on-init
      :min-zoom="0.3"
      :max-zoom="2"
      @node-click="handleNodeClick"
      @pane-click="onPaneClick"
      @nodes-change="handleNodesChange"
      @connect="handleConnect"
    >
      <!--      <Background/>-->
      <Controls/>
    </VueFlow>

    <!-- DETAIL PANEL -->
    <div
      v-if="selectedNode"
      class="skill-detail-panel"
    >
      <div class="skill-detail-panel__header">
        <div class="skill-detail-panel__icon">
          {{ selectedNode.data.icon }}
        </div>

        <div class="skill-detail-panel__title">
          Skill bearbeiten
        </div>
      </div>

      <div class="skill-detail-panel__field">
        <label>Titel</label>

        <input
          :value="selectedNode.data.title"
          type="text"
          @input="updateSkill('title', $event.target.value)"
        />
      </div>

      <div class="skill-detail-panel__field">
        <label>Beschreibung</label>

        <textarea
          :value="selectedNode.data.description"
          rows="4"
          @input="updateSkill('description', $event.target.value)"
        />
      </div>

      <div class="skill-detail-panel__field">
        <label>Icon</label>

        <input
          :value="selectedNode.data.icon"
          type="text"
          @input="updateSkill('icon', $event.target.value)"
        />
      </div>

      <div class="skill-detail-panel__field">
        <label>Rarity</label>

        <div class="rarity-buttons">
          <button
            type="button"
            class="rarity-button common"
            :class="{ active: selectedNode.data.rarity === 'common' }"
            @click="updateSkill('rarity', 'common')"
          >
            ●
          </button>

          <button
            type="button"
            class="rarity-button uncommon"
            :class="{ active: selectedNode.data.rarity === 'uncommon' }"
            @click="updateSkill('rarity', 'uncommon')"
          >
            ●
          </button>

          <button
            type="button"
            class="rarity-button rare"
            :class="{ active: selectedNode.data.rarity === 'rare' }"
            @click="updateSkill('rarity', 'rare')"
          >
            ●
          </button>

          <button
            type="button"
            class="rarity-button epic"
            :class="{ active: selectedNode.data.rarity === 'epic' }"
            @click="updateSkill('rarity', 'epic')"
          >
            ●
          </button>

          <button
            type="button"
            class="rarity-button legendary"
            :class="{ active: selectedNode.data.rarity === 'legendary' }"
            @click="updateSkill('rarity', 'legendary')"
          >
            ●
          </button>
        </div>
      </div>

      <div class="skill-detail-panel__field">
        <label>Mastery</label>

        <input
          :value="selectedNode.data.mastery"
          type="range"
          min="0"
          max="1000"
          step="1"
          @input="updateSkill('mastery', Number($event.target.value))"
        />

        <div class="mastery-value">
          {{ selectedNode.data.mastery }} / 1000
        </div>
      </div>

      <div class="skill-detail-panel__field">
        <label>Status</label>

        <select
          :value="selectedNode.data.state"
          @change="updateSkill('state', $event.target.value)"
        >
          <option value="locked">Gesperrt</option>
          <option value="available">Verfügbar</option>
          <option value="active">Aktiv</option>
          <option value="mastered">Gemeistert</option>
        </select>
      </div>
    </div>
  </div>
</template>

<script setup>
import {h, ref} from "vue";
import {VueFlow, MarkerType, useVueFlow} from '@vue-flow/core'
import {Controls} from '@vue-flow/controls'
import dagre from '@dagrejs/dagre'

import SkillNode from '@/components/skilltree/SkillNode.vue'
import SkillEdge from '@/components/skilltree/SkillEdge.vue'

import {breakdanceSkills, breakdanceConnections} from '@/data/skilltree/breakdance'
import {acrobaticsSkills, acrobaticsConnections} from '@/data/skilltree/acrobatics'

// TOOLBAR
// switchable skilltrees
const activeSkillTreeId = ref('breakdance')

const skillTrees = {
  breakdance: {
    title: 'Breakdance',
    skills: breakdanceSkills,
    connections: breakdanceConnections
  },

  acrobatics: {
    title: 'Akrobatik',
    skills: acrobaticsSkills,
    connections: acrobaticsConnections
  }
}

// settings (switchable tree design)
const skillTreeDesigns = {
  simple: {
    id: 'modern',
    name: 'Modern',
    masteryStyle: 'standard'
  },

  fantasy: {
    id: 'fantasy',
    name: 'Fantasy',
    masteryStyle: 'standard'
  },

  arcane: {
    id: 'arcane',
    name: 'Arcane',
    masteryStyle: 'standard'
  },

  arcaneglow: {
    id: 'arcane',
    name: 'Arcane Glow',
    masteryStyle: 'arcane'
  }
}
const skillTreeDesign = ref(skillTreeDesigns.arcane)
const showSettings = ref(false)
const showMasteryShine = ref(false)

const SkillNodeWithDesign = props => {
  return h(SkillNode, {
    ...props,
    design: skillTreeDesign.value,
    masteryShine: showMasteryShine.value
  })
}

const nodeTypes = {
  skill: SkillNodeWithDesign
}

const edgeTypes = {
  skill: SkillEdge
}

// PINCH ZOOM SPEED FIX
const vueFlow = ref(null)
const {getViewport, setViewport} = useVueFlow()
const pinchZoomFactor = 4
const handlePinchZoom = event => {
  if (!event.ctrlKey) {
    return
  }

  event.preventDefault()

  const viewport = getViewport()

  const factor = Math.pow(
    2,
    -event.deltaY * 0.002 * pinchZoomFactor
  )

  const zoom = Math.max(
    0.3,
    Math.min(
      2,
      viewport.zoom * factor
    )
  )

  const rect = event.currentTarget.getBoundingClientRect()

  const mouseX = event.clientX - rect.left
  const mouseY = event.clientY - rect.top

  const flowX = (mouseX - viewport.x) / viewport.zoom
  const flowY = (mouseY - viewport.y) / viewport.zoom

  setViewport({
    x: mouseX - flowX * zoom,
    y: mouseY - flowY * zoom,
    zoom
  })
}

// CREATE NODES
const createNodes = skills => {
  return skills.map(skill => ({
    id: skill.id,
    type: 'skill',
    position: skill.position,
    data: skill
  }))
}

const createEdges = connections => {
  return connections.map(connection => {
    const edge = {
      id: connection.id,
      type: 'skill',
      source: connection.source,
      target: connection.target,
      data: {
        type: connection.type
      }
    }

    if (connection.type === 'prerequisite') {
      edge.markerEnd = {
        type: MarkerType.ArrowClosed,
        color: '#7C3AED'
      }
    }

    if (connection.type === 'recommended') {
      edge.markerEnd = {
        type: MarkerType.ArrowClosed,
        color: '#0891B2'
      }
    }

    return edge
  })
}

// LAYOUT SPACING
const layoutSpacing = ref('narrow')

const layoutNodes = () => {
  const graph = new dagre.graphlib.Graph()

  graph.setDefaultEdgeLabel(() => ({}))

  const spacing = layoutSpacing.value === 'wide'
    ? {
      nodesep: 140,
      ranksep: 180
    }
    : {
      nodesep: 60,
      ranksep: 100
    }

  graph.setGraph({
    rankdir: 'TB',
    ...spacing
  })

  nodes.value.forEach(node => {
    graph.setNode(node.id, {
      width: 180,
      height: 180
    })
  })

  edges.value.forEach(edge => {
    graph.setEdge(edge.source, edge.target)
  })

  dagre.layout(graph)

  const startPositions = new Map(
    nodes.value.map(node => [
      node.id,
      {...node.position}
    ])
  )

  const targetPositions = new Map(
    nodes.value.map(node => {
      const position = graph.node(node.id)

      return [
        node.id,
        {
          x: position.x - 90,
          y: position.y - 90
        }
      ]
    })
  )

  const startTime = performance.now()
  const duration = 1200

  const animate = now => {
    const progress = Math.min(
      (now - startTime) / duration,
      1
    )

    const eased = 1 - Math.pow(1 - progress, 3)

    nodes.value = nodes.value.map(node => {
      const start = startPositions.get(node.id)
      const target = targetPositions.get(node.id)

      return {
        ...node,
        position: {
          x: start.x + (target.x - start.x) * eased,
          y: start.y + (target.y - start.y) * eased
        }
      }
    })

    if (progress < 1) {
      requestAnimationFrame(animate)
    }
  }

  requestAnimationFrame(animate)
}

const nodes = ref(
  createNodes(skillTrees[activeSkillTreeId.value].skills)
)

const edges = ref(
  createEdges(skillTrees[activeSkillTreeId.value].connections)
)

const selectedNode = ref(null)

const switchSkillTree = skillTreeId => {
  activeSkillTreeId.value = skillTreeId

  const skillTree = skillTrees[skillTreeId]

  nodes.value = createNodes(skillTree.skills)
  edges.value = createEdges(skillTree.connections)

  selectedNode.value = null
}

const handleNodeClick = ({node}) => {
  selectedNode.value = node
}

const onPaneClick = () => {
  selectedNode.value = null
}

const updateSkill = (property, value) => {
  if (!selectedNode.value) {
    return
  }

  const selectedId = selectedNode.value.id

  nodes.value = nodes.value.map(node => {
    if (node.id !== selectedId) {
      return node
    }

    return {
      ...node,
      data: {
        ...node.data,
        [property]: value
      }
    }
  })

  selectedNode.value = nodes.value.find(
    node => node.id === selectedId
  )
}

const addSkill = () => {
  const id = `skill-${Date.now()}`

  const newSkill = {
    id,
    type: 'skill',
    position: {
      x: 300 + nodes.value.length * 30,
      y: 100 + nodes.value.length * 30
    },
    data: {
      title: 'Neuer Skill',
      icon: '✨',
      description: 'Beschreibung des neuen Skills.',
      rarity: 'common',
      mastery: 0,
      state: 'available'
    }
  }

  nodes.value = [
    ...nodes.value,
    newSkill
  ]

  selectedNode.value = newSkill
}

const handleNodesChange = changes => {
  changes.forEach(change => {
    if (change.type !== 'position' || !change.position) {
      return
    }

    nodes.value = nodes.value.map(node => {
      if (node.id !== change.id) {
        return node
      }

      return {
        ...node,
        position: change.position
      }
    })
  })
}

const handleConnect = connection => {
  edges.value = [
    ...edges.value,
    {
      id: `edge-${connection.source}-${connection.target}-${Date.now()}`,
      type: 'skill',
      source: connection.source,
      target: connection.target,
      data: {
        type: 'related'
      }
    }
  ]
}

// region FUNCTIONS

// endregion
</script>

<style>
@import '@vue-flow/core/dist/style.css';
@import '@vue-flow/core/dist/theme-default.css';
</style>

<style scoped lang="scss">
.skill-tree {
  position: relative;
  width: 100%;
  height: 100%;
}

// SKILL DETAIL PANEL
.skill-detail-panel {
  position: absolute;
  top: 24px;
  right: 24px;
  z-index: 1000;

  width: 280px;
  max-height: calc(100% - 48px);
  overflow-y: auto;
  padding: 20px;

  background: white;
  border: 2px solid #ddd;
  border-radius: 16px;

  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.15);

  color: #222;
}

.skill-detail-panel__header {
  display: flex;
  align-items: center;
  gap: 12px;
}

.skill-detail-panel__icon {
  font-size: 36px;
}

.skill-detail-panel__title {
  font-size: 20px;
  font-weight: 700;
}

.skill-detail-panel__field {
  margin-top: 16px;

  label {
    display: block;
    margin-bottom: 6px;

    font-size: 12px;
    font-weight: 600;
    opacity: 0.6;
  }

  input,
  textarea,
  select {
    width: 100%;
    padding: 9px 10px;

    border: 1px solid #ddd;
    border-radius: 8px;

    background: #fafafa;
    color: #222;

    font: inherit;
    font-size: 14px;

    outline: none;

    &:focus {
      border-color: #7C3AED;
      background: white;
    }
  }

  textarea {
    resize: vertical;
  }
}

.rarity-buttons {
  display: flex;
  gap: 8px;
}

.rarity-button {
  width: 32px;
  height: 32px;
  padding: 0;

  border: 2px solid transparent;
  border-radius: 8px;

  background: #f5f5f5;

  font-size: 18px;
  line-height: 1;

  cursor: pointer;

  opacity: 0.5;

  transition: opacity 0.15s ease,
  transform 0.15s ease,
  border-color 0.15s ease;

  &:hover {
    opacity: 0.8;
    transform: scale(1.05);
  }

  &.active {
    opacity: 1;
    border-color: currentColor;
  }

  &.common {
    color: #9ca3af;
  }

  &.uncommon {
    color: #22c55e;
  }

  &.rare {
    color: #3b82f6;
  }

  &.epic {
    color: #a855f7;
  }

  &.legendary {
    color: #f97316;
  }
}

// TOOLBAR
.skill-tree-toolbar {
  position: absolute;
  top: 24px;
  left: 24px;
  z-index: 1000;

  display: flex;
  gap: 8px;
  align-items: center;

  padding: 8px;

  background: white;
  border: 1px solid #ddd;
  border-radius: 12px;

  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);

  select,
  button {
    height: 36px;
    padding: 0 12px;

    border: 0;
    border-radius: 8px;

    background: #f5f5f5;
    color: #222;

    font: inherit;
    font-size: 14px;

    cursor: pointer;
  }

  button {
    background: #7C3AED;
    color: white;
    font-weight: 600;

    &:hover {
      background: #6D28D9;
    }
  }
}

// TOOLBAR -> SETTINGS
// SETTINGS
.skill-tree-settings {
  position: relative;
}

.skill-tree-settings__button {
  width: 36px;
  padding: 0 !important;

  background: #f5f5f5 !important;
  color: #222 !important;

  font-size: 18px !important;

  &:hover {
    background: #e5e5e5 !important;
  }
}

.skill-tree-settings__menu {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  z-index: 1100;

  width: 220px;
  padding: 16px;

  background: white;
  border: 1px solid #ddd;
  border-radius: 12px;

  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);

  color: #222;
}

.skill-tree-settings__title {
  margin-bottom: 16px;

  font-size: 14px;
  font-weight: 700;
}

.skill-tree-settings__label {
  margin-bottom: 8px;

  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.08em;

  opacity: 0.55;
}

.skill-tree-settings__option {
  display: flex;
  align-items: center;
  gap: 8px;

  padding: 7px 0;

  font-size: 14px;

  cursor: pointer;

  input {
    margin: 0;
  }
}

// SKILL NODE DESIGNS
.skill-tree {
  // MODERN

  --skill-node-radius: 16px;
  --skill-node-border-width: 3px;
  --skill-node-border-style: solid;

  --skill-node-mastery-radius: 4px;

  --skill-node-background: #ffffff;

  --skill-node-color-common: #d1d5db;
  --skill-node-color-uncommon: #22c55e;
  --skill-node-color-rare: #3b82f6;
  --skill-node-color-epic: #a855f7;
  --skill-node-color-legendary: #f97316;

  --skill-node-shadow: 0 4px 14px rgba(0, 0, 0, 0.16);

  --skill-node-glow-common: 0 0 8px rgba(156, 163, 175, 0.3);

  --skill-node-glow-uncommon: 0 0 10px rgba(34, 197, 94, 0.45);

  --skill-node-glow-rare: 0 0 12px rgba(59, 130, 246, 0.55);

  --skill-node-glow-epic: 0 0 14px rgba(168, 85, 247, 0.65);

  --skill-node-glow-legendary: 0 0 16px rgba(249, 115, 22, 0.75);

  // DECORATION

  --skill-node-inner-border: inset 0 0 0 1px rgba(120, 80, 30, 0.18);

  --skill-node-corner-size: 0px;
  --skill-node-corner-color: transparent;
  --skill-node-decoration-opacity: 0;
}


// FANTASY

.skill-tree--fantasy {
  --skill-node-radius: 3px;
  --skill-node-border-width: 10px;
  --skill-node-border-style: ridge;

  --skill-node-mastery-radius: 0px;

  --skill-node-background: #fffdf7;
  //
  //--skill-node-shadow:
  //  inset 2px 2px 0 rgba(255, 255, 255, 0.8),
  //  inset -2px -2px 0 rgba(0, 0, 0, 0.15),
  //  0 5px 14px rgba(0, 0, 0, 0.25);

  --skill-node-glow-common: 0 0 5px rgba(156, 163, 175, 0.25);

  --skill-node-glow-uncommon: 0 0 8px rgba(34, 197, 94, 0.45);

  --skill-node-glow-rare: 0 0 10px rgba(59, 130, 246, 0.55);

  --skill-node-glow-epic: 0 0 12px rgba(168, 85, 247, 0.7);

  --skill-node-glow-legendary: 0 0 15px rgba(249, 115, 22, 0.8);

  // DECORATION

  --skill-node-inner-border: inset 1px 1px 4px 2px rgba(120, 80, 30, 0.88);

  --skill-node-corner-size: 0px;
  --skill-node-corner-color: transparent;
  --skill-node-decoration-opacity: 0;
}


// ARCANE

.skill-tree--arcane {
  --skill-node-radius: 0px;
  --skill-node-border-width: 4px;
  --skill-node-border-style: solid;

  --skill-node-mastery-radius: 2px;

  --skill-node-background: linear-gradient(
    135deg,
    #ffffff 0%,
    #f8f5ff 50%,
    #ffffff 100%
  );

  --skill-node-shadow: 0 0 0 1px rgba(124, 58, 237, 0.15),
  0 0 12px rgba(124, 58, 237, 0.15),
  0 6px 18px rgba(0, 0, 0, 0.15);

  --skill-node-glow-common: 0 0 8px rgba(156, 163, 175, 0.2);

  --skill-node-glow-uncommon: 0 0 12px rgba(34, 197, 94, 0.35);

  --skill-node-glow-rare: 0 0 14px rgba(59, 130, 246, 0.45);

  --skill-node-glow-epic: 0 0 16px rgba(168, 85, 247, 0.55);

  --skill-node-glow-legendary: 0 0 20px rgba(249, 115, 22, 0.7);

  // DECORATION
  --skill-node-inner-border: inset 0px 0px 6px 2px rgba(120, 80, 30, 0.88);

  --skill-node-corner-size: 24px;
  --skill-node-corner-width: 4px;
  --skill-node-decoration-opacity: 0.65;
}

</style>
