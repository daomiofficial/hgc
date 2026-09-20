<template>
  <div class="skill-tree">
    <!-- + SKILL BUTTON -->
    <button
      type="button"
      class="add-skill-button"
      @click="addSkill"
    >
      + Neuer Skill
    </button>

    <!-- SKILL TREE -->
    <VueFlow
      :nodes="nodes"
      :edges="edges"
      :node-types="nodeTypes"
      :edge-types="edgeTypes"
      fit-view-on-init
      @node-click="handleNodeClick"
      @nodes-change="handleNodesChange"
      @connect="handleConnect"
    >
      <Background/>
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
        <label>Kategorie</label>

        <input
          :value="selectedNode.data.category"
          type="text"
          @input="updateSkill('category', $event.target.value)"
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
        <label>Level</label>

        <div class="level-selector">
          <button
            v-for="level in 5"
            :key="level"
            type="button"
            :class="{ 'level-selector__button--active': level <= selectedNode.data.level }"
            @click="updateSkill('level', level)"
          >
            ★
          </button>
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

    <!-- STATE MENU -->
    <div
      v-if="selectedNode"
      class="state-menu"
    >
      <button @click="setState('locked')">
        🔒
      </button>

      <button @click="setState('available')">
        🟢
      </button>

      <button @click="setState('active')">
        🔵
      </button>

      <button @click="setState('mastered')">
        ⭐
      </button>
    </div>
  </div>
</template>

<script setup>
import {ref} from "vue";
import {VueFlow, MarkerType} from '@vue-flow/core'
import {Background} from '@vue-flow/background'
import {Controls} from '@vue-flow/controls'

import SkillNode from '@/components/skilltree/SkillNode.vue'
import SkillEdge from '@/components/skilltree/SkillEdge.vue'

import {breakdanceSkills, breakdanceConnections} from '@/data/skilltree/breakdance'

const nodeTypes = {
  skill: SkillNode
}

const edgeTypes = {
  skill: SkillEdge
}

const nodes = ref(breakdanceSkills.map(skill => ({
  id: skill.id,
  type: 'skill',
  position: skill.position,
  data: skill
})))

const edges = ref(
  breakdanceConnections.map(connection => {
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
)

const selectedNode = ref(null)

const handleNodeClick = ({node}) => {
  selectedNode.value = node
}

const setState = state => {
  updateSkill('state', state)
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
      category: 'Neue Kategorie',
      description: 'Beschreibung des neuen Skills.',
      level: 1,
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

<style scoped>
.skill-tree {
  position: relative;
  width: 100%;
  height: 100%;
}

.state-menu {
  position: absolute;
  right: 24px;
  bottom: 24px;

  display: flex;
  gap: 8px;

  padding: 8px;

  background: white;
  border: 1px solid #ddd;
  border-radius: 12px;

  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.15);

  z-index: 10;

  button {
    width: 40px;
    height: 40px;

    border: none;
    border-radius: 8px;

    background: #f5f5f5;

    font-size: 20px;

    cursor: pointer;

    transition: background 0.15s ease,
    transform 0.15s ease;

    &:hover {
      background: #e8e8e8;
      transform: translateY(-1px);
    }
  }
}

.skill-detail-panel {
  position: absolute;
  top: 24px;
  right: 24px;
  z-index: 1000;

  width: 280px;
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

.level-selector {
  display: flex;
  gap: 4px;
}

.level-selector__button {
  width: 32px;
  height: 32px;
  padding: 0;

  border: 0;
  background: transparent;

  color: #ccc;
  font-size: 20px;

  cursor: pointer;

  &--active {
    color: #D97706;
  }
}

.add-skill-button {
  position: absolute;
  top: 24px;
  left: 24px;
  z-index: 1000;

  padding: 10px 16px;

  border: 0;
  border-radius: 10px;

  background: #7C3AED;
  color: white;

  font-size: 14px;
  font-weight: 600;

  cursor: pointer;

  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);

  &:hover {
    background: #6D28D9;
  }
}
</style>
