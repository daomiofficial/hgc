<template>
  <div class="skill-list">
    <q-input
      :model-value="query"
      class="skill-list__search"
      dense
      outlined
      clearable
      debounce="120"
      :placeholder="placeholder"
      @update:model-value="value => emit('update:query', value ?? '')"
    >
      <template #prepend>
        <q-icon name="mdi-magnify" />
      </template>
    </q-input>

    <div
      v-if="hint"
      class="skill-list__hint"
    >
      {{ hint }}
    </div>

    <div
      v-if="suggestions.length > 0"
      class="skill-list__suggestions"
    >
      <button
        v-for="skill in suggestions"
        :key="`suggestion-${skill.key}`"
        type="button"
        class="skill-list__suggestion"
        @click="emit('suggest', skill)"
      >
        <span class="skill-list__suggestion-icon">{{ skill.icon }}</span>
        <span class="skill-list__suggestion-title">{{ skill.title }}</span>
        <span class="skill-list__suggestion-tree">{{ skill.treeTitles.join(', ') }}</span>
      </button>
    </div>

    <q-list
      dense
      class="skill-list__items"
      tabindex="0"
      @keydown.down.prevent="moveActive(1)"
      @keydown.up.prevent="moveActive(-1)"
      @keydown.enter.prevent="selectActive"
    >
      <q-item
        v-for="skill in items"
        :key="skill.key"
        clickable
        dense
        class="skill-list__item"
        :class="{
          'skill-list__item--selected': skill.key === selectedKey,
          'skill-list__item--active': skill.key === activeKey
        }"
        @click="emit('select', skill)"
      >
        <q-item-section avatar class="skill-list__avatar">
          {{ skill.icon }}
        </q-item-section>

        <q-item-section>
          <q-item-label class="skill-list__item-title">
            {{ skill.title }}
          </q-item-label>
          <q-item-label caption class="skill-list__item-meta">
            <span
              v-if="skill.treeTitles.length > 1"
              class="skill-list__count"
            >{{ skill.treeTitles.length }}× </span>
            {{ skill.treeTitles.join(' · ') }} · {{ rarityText(skill.rarity) }}
            <span
              v-if="skill.trainingLabel"
              class="skill-list__training"
            > · {{ skill.trainingLabel }}</span>
          </q-item-label>
        </q-item-section>

        <q-item-section
          v-if="showJump"
          side
          class="skill-list__side"
        >
          <q-btn
            class="skill-list__link toolbar-btn"
            flat
            dense
            round
            icon="mdi-arrow-top-right"
            size="16px"
            :aria-label="`${skill.title} im Skilltree öffnen`"
            :title="`Im Skilltree öffnen: ${skill.treeTitles[0]}`"
            @click.stop="emit('jump', skill)"
          />
        </q-item-section>
      </q-item>
    </q-list>

    <div
      v-if="items.length === 0"
      class="skill-list__empty"
    >
      Keine Skills gefunden.
    </div>
  </div>
</template>

<script setup>
import {ref, watch} from 'vue'
import {useI18n} from 'vue-i18n'

const props = defineProps({
  // Einträge: {key, title, icon, rarity, treeTitles[], occurrences[]}
  items: {
    type: Array,
    default: () => []
  },

  // Vorschläge erscheinen nur beim Tippen (Autocomplete).
  suggestions: {
    type: Array,
    default: () => []
  },

  query: {
    type: String,
    default: ''
  },

  selectedKey: {
    type: String,
    default: ''
  },

  placeholder: {
    type: String,
    default: 'Skill suchen …'
  },

  hint: {
    type: String,
    default: ''
  },

  // Zeigt den Sprung-Button am Zeilenende (Bibliothek).
  showJump: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:query', 'select', 'suggest', 'jump'])

const {t} = useI18n()

const RARITY_VALUES = ['common', 'uncommon', 'rare', 'epic', 'legendary']

function rarityText(rarity) {
  return RARITY_VALUES.includes(rarity)
    ? t(`SkillTree.rarity.${rarity}`)
    : ''
}

// ── Tastatur-Navigation (↑/↓ + Enter) ──
const activeKey = ref('')

watch(
  [() => props.items, () => props.selectedKey],
  ([items, selected]) => {
    if (!items.length) {
      activeKey.value = ''
      return
    }

    if (selected && items.some(item => item.key === selected)) {
      activeKey.value = selected
      return
    }

    if (!items.some(item => item.key === activeKey.value)) {
      activeKey.value = items[0].key
    }
  },
  {immediate: true}
)

function moveActive(delta) {
  const items = props.items

  if (!items.length) {
    return
  }

  const index = Math.max(
    0,
    items.findIndex(item => item.key === activeKey.value)
  )
  const next = Math.min(items.length - 1, Math.max(0, index + delta))

  activeKey.value = items[next].key
}

function selectActive() {
  const item = props.items.find(entry => entry.key === activeKey.value)

  if (item) {
    emit('select', item)
  }
}
</script>

<style scoped lang="scss">
.skill-list {
  display: flex;
  flex-direction: column;

  min-height: 0;
}

.skill-list__search {
  margin-bottom: 2px;
}

.skill-list__hint {
  margin-bottom: 8px;

  font-size: 11px;
  line-height: 1.35;

  opacity: 0.6;
}

.skill-list__suggestions {
  display: flex;
  flex-direction: column;
  gap: 1px;

  margin-bottom: 8px;
  padding: 3px;

  border-radius: 8px;

  background: rgba(127, 127, 127, 0.1);
}

.skill-list__suggestion {
  display: flex;
  align-items: center;
  gap: 6px;

  width: 100%;

  margin: 0;
  padding: 4px 6px;

  border: 0;
  border-radius: 6px;

  background: none;
  color: inherit;

  font: inherit;
  font-size: 12px;
  text-align: left;

  cursor: pointer;

  &:hover {
    background: rgba(127, 127, 127, 0.16);
  }
}

.skill-list__suggestion-icon {
  flex-shrink: 0;

  width: 16px;

  text-align: center;
}

.skill-list__suggestion-title {
  flex: 1;
  min-width: 0;

  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.skill-list__suggestion-tree {
  flex-shrink: 0;

  max-width: 90px;

  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  font-size: 10px;

  opacity: 0.55;
}

.skill-list__items {
  flex: 1 1 auto;

  min-height: 0;
  max-height: 45vh;

  overflow-y: auto;
}

.skill-list__item {
  border-radius: 8px;

  &--selected {
    background: rgba(127, 127, 127, 0.16);
  }

  &--active {
    box-shadow: inset 0 0 0 1px color-mix(
      in srgb,
      currentColor 30%,
      transparent
    );
  }
}

.skill-list__avatar {
  min-width: 26px;

  font-size: 16px;
}

.skill-list__item-title {
  font-size: 12px;
}

.skill-list__item-meta {
  font-size: 10px;
}

.skill-list__side {
  display: flex;
  flex-direction: row;
  align-items: center;

  flex-shrink: 0;
}

.skill-list__link {
  width: 26px;
  height: 26px;
  min-width: 26px;
  min-height: 26px;
  padding: 0;
}

.skill-list__count {
  font-weight: 700;
}

.skill-list__training {
  color: var(--q-primary);
}

.skill-list__empty {
  padding: 12px;

  font-size: 12px;
  text-align: center;

  opacity: 0.6;
}
</style>
