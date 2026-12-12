<template>
  <QMenuWrapper
    :model-value="modelValue"
    :resizable="dragUnlocked"
    :initial-width="menuWidth"
    class="skill-tree-menu"
    @update:model-value="emit('update:modelValue', $event)"
    @update:width="persistMenuWidth"
    @show="emit('show')"
  >
    <template #header>
      <!-- Ein Header für beide Tabs: Badge links, Suche (+ Breite) rechts. -->
      <div class="skill-tree-menu__toolbar">

        <SkillTreeViewBadge
          :tabs="tabs"
          :active-id="tabId"
          @select="emit('select-tab', $event)"
          @focus="emit('open-focus')"
        />

        <div class="skill-tree-menu__header-actions">
        <q-btn
          class="toolbar-btn skill-tree-menu__search-btn"
          flat
          dense
          round
          icon="mdi-magnify"
          aria-label="Skilltree-Suche"
        >
          <q-tooltip>Suche (Trees, Skills, Inhalte)</q-tooltip>

          <q-menu
            v-model="searchOpenModel"
            anchor="bottom left"
            self="top left"
            class="skill-search-menu"
            @show="focusSearchInput"
          >
            <div class="skill-search">
              <div class="skill-search__sources">
                <q-checkbox
                  :model-value="searchTrees"
                  dense
                  size="sm"
                  label="Trees"
                  @update:model-value="emit('update:searchTrees', $event)"
                />
                <q-checkbox
                  :model-value="searchSkills"
                  dense
                  size="sm"
                  label="Skills"
                  @update:model-value="emit('update:searchSkills', $event)"
                />
                <q-checkbox
                  :model-value="searchContents"
                  dense
                  size="sm"
                  label="Inhalte"
                  @update:model-value="emit('update:searchContents', $event)"
                />
                <q-checkbox
                  :model-value="searchHidden"
                  dense
                  size="sm"
                  label="Versteckt"
                  @update:model-value="emit('update:searchHidden', $event)"
                />
              </div>

              <q-input
                ref="searchInputRef"
                :model-value="searchQuery"
                class="skill-search__input"
                dense
                outlined
                clearable
                hide-bottom-space
                placeholder="Trees, Skills, Inhalte suchen …"
                aria-label="Suche"
                @update:model-value="emit('update:searchQuery', $event)"
                @keydown.enter.prevent="emit('search-enter')"
              >
                <template #prepend>
                  <q-icon name="mdi-magnify" size="18px" />
                </template>
              </q-input>

              <div class="skill-search__results">
                <q-list
                  v-if="searchResults.length > 0"
                  dense
                  class="skill-search__list"
                >
                  <q-item
                    v-for="result in searchResults"
                    :key="result.key"
                    clickable
                    dense
                    class="skill-search__result"
                    @click="emit('open-result', result)"
                  >
                    <q-item-section avatar>
                      <q-icon
                        :name="searchResultIcon(result)"
                        size="18px"
                      />
                    </q-item-section>

                    <q-item-section>
                      <q-item-label class="skill-search__title">
                        {{ result.title }}
                      </q-item-label>

                      <q-item-label caption>
                        {{ result.treeTitle }} · {{ result.typeLabel }}
                      </q-item-label>

                      <q-item-label
                        v-if="result.snippet"
                        caption
                        class="skill-search__snippet"
                      >
                        {{ result.snippet }}
                      </q-item-label>
                    </q-item-section>
                  </q-item>
                </q-list>

                <div
                  v-else-if="searchQuery.trim()"
                  class="skill-search__empty"
                >
                  Keine Treffer.
                </div>
              </div>
            </div>
          </q-menu>
        </q-btn>

        <q-btn
          v-if="dragUnlocked"
          class="toolbar-btn"
          flat
          dense
          round
          :icon="menuWide ? 'mdi-chevron-left' : 'mdi-chevron-right'"
          :aria-label="menuWide ? 'Menü schmaler' : 'Menü breiter'"
          @click="toggleMenuWidth"
        >
          <q-tooltip>
            {{ menuWide ? 'Menü schmaler (320 px)' : 'Menü breiter (640 px)' }}
          </q-tooltip>
        </q-btn>
        </div>
      </div>
    </template>

    <!-- INHALT: Trees oder Skills -->
    <div
      v-if="tabId === 'trees'"
      class="skill-tree-menu__body skill-tree-menu__body--trees"
    >
      <SkillTreeList
        :key="`library-list-${listKey}`"
        variant="library"
        @select="emit('select-tree', $event)"
        @created="emit('created', $event)"
      />
    </div>

    <div
      v-else-if="tabId === 'skills'"
      class="skill-tree-menu__body skill-tree-menu__body--skills"
    >
      <SkillList
        :items="globalItems"
        :suggestions="globalSuggestions"
        :query="globalQuery"
        :selected-key="globalSelectedKey"
        hint="Demo: Skills aus allen Trees, nach Titel gruppiert."
        show-jump
        @update:query="emit('update:globalQuery', $event)"
        @select="emit('update:globalSelectedKey', $event.key)"
        @suggest="emit('apply-suggestion', $event)"
        @jump="emit('jump-skill', $event)"
      />
    </div>

    <template #footer>
      <!-- IMPORT / EXPORT / TEILEN -->
      <div class="skill-tree-menu__io skill-tree-menu__footer-row">
        <q-btn
          flat
          dense
          no-caps
          icon="mdi-upload-outline"
          label="Import"
          class="skill-tree-menu__io-btn toolbar-btn"
          @click="openFilePicker"
        >
          <q-tooltip>Skilltree aus JSON importieren</q-tooltip>
        </q-btn>

        <q-btn
          flat
          dense
          no-caps
          icon="mdi-download-outline"
          label="Export"
          class="skill-tree-menu__io-btn toolbar-btn"
          @click="emit('export')"
        >
          <q-tooltip>Aktuellen Skilltree als JSON speichern</q-tooltip>
        </q-btn>

        <q-btn
          flat
          dense
          no-caps
          icon="mdi-share-variant"
          label="Teilen"
          class="skill-tree-menu__io-btn toolbar-btn"
          @click="emit('share')"
        >
          <q-tooltip>Link zum aktuellen Skilltree erstellen</q-tooltip>
        </q-btn>

        <input
          ref="fileInput"
          type="file"
          accept=".json,application/json"
          class="skill-tree-menu__file"
          @change="emit('import-file', $event)"
        >
      </div>

      <div class="skill-tree-menu__danger skill-tree-menu__footer-row">
        <q-btn
          flat
          dense
          no-caps
          no-wrap
          color="negative"
          icon="mdi-trash-can-outline"
          class="full-width toolbar-btn skill-tree-menu__danger-btn"
          :label="`Tree löschen (${activeTreeTitle})`"
          @click="emit('delete-tree')"
        />
      </div>
    </template>
  </QMenuWrapper>
</template>

<script setup>
import {computed, ref} from 'vue'

import QMenuWrapper from '@/components/general/QMenuWrapper.vue'
import SkillTreeList from '@/components/skilltree/SkillTreeList.vue'
import SkillList from '@/components/skilltree/SkillList.vue'
import SkillTreeViewBadge from '@/components/skilltree/SkillTreeViewBadge.vue'
import {useStoreConfig} from '@/stores/storeConfig'

const props = defineProps({
  modelValue: {type: Boolean, default: false},
  tabId: {type: String, default: 'trees'},
  tabs: {type: Array, default: () => []},
  listKey: {type: [Number, String], default: 0},
  activeTreeTitle: {type: String, default: ''},
  searchOpen: {type: Boolean, default: false},
  searchQuery: {type: String, default: ''},
  searchTrees: {type: Boolean, default: true},
  searchSkills: {type: Boolean, default: true},
  searchContents: {type: Boolean, default: false},
  searchHidden: {type: Boolean, default: false},
  searchResults: {type: Array, default: () => []},
  globalItems: {type: Array, default: () => []},
  globalSuggestions: {type: Array, default: () => []},
  globalQuery: {type: String, default: ''},
  globalSelectedKey: {type: String, default: ''}
})

const emit = defineEmits([
  'update:modelValue',
  'update:searchQuery',
  'update:searchOpen',
  'update:searchTrees',
  'update:searchSkills',
  'update:searchContents',
  'update:searchHidden',
  'update:globalQuery',
  'update:globalSelectedKey',
  'show',
  'select-tab',
  'select-tree',
  'created',
  'open-focus',
  'search-enter',
  'open-result',
  'apply-suggestion',
  'jump-skill',
  'import',
  'import-file',
  'export',
  'share',
  'delete-tree'
])

const searchInputRef = ref(null)
const fileInput = ref(null)

const configStore = useStoreConfig()

// Resize nur im „Reihenfolge bearbeiten“-Modus (Drag aktiv).
const dragUnlocked = computed(
  () => configStore.settings.skillTreeDragUnlocked === true
)

// Zuletzt gesetzte Breite (gerätespezifisch, hgc-config).
const menuWidth = computed(
  () => Number(configStore.settings.skillTreeMenuWidth) || 0
)

const menuWide = computed(() => menuWidth.value >= 640)

function toggleMenuWidth() {
  persistMenuWidth(menuWide.value ? 320 : 640)
}

function persistMenuWidth(width) {
  const next = Number(width) || 0

  if (!next) {
    return
  }

  configStore.settings.skillTreeMenuWidth = next
  void configStore.saveStore?.()
}

const searchOpenModel = computed({
  get: () => props.searchOpen,
  set: value => emit('update:searchOpen', value)
})

function focusSearchInput() {
  void Promise.resolve().then(() => searchInputRef.value?.focus?.())
}

function openFilePicker() {
  if (fileInput.value) {
    fileInput.value.value = ''
    fileInput.value.click()
  }
}

function searchResultIcon(result) {
  if (result?.type === 'tree') {
    return 'mdi-file-tree'
  }

  return result?.type === 'content'
    ? 'mdi-text-box-search-outline'
    : 'mdi-lightning-bolt'
}
</script>

<style scoped lang="scss">
.skill-tree-menu__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;

  padding: 0;
}

.skill-tree-menu__header-actions {
  display: flex;
  align-items: center;
  gap: 2px;
}

.skill-tree-menu__search-btn {
  flex: 0 0 auto;

  width: 28px !important;
  min-width: 28px !important;
  height: 32px !important;
  min-height: 32px !important;
  padding: 0;
}

.skill-search {
  display: flex;
  flex-direction: column;
  gap: 6px;

  width: min(320px, 88vw);
  padding: 8px;
}

.skill-search__sources {
  display: flex;
  flex-wrap: wrap;
  gap: 0 8px;
}

.skill-search__sources :deep(.q-checkbox__label) {
  font-size: 10px;
}

.skill-search__input {
  font-size: 12px;
}

.skill-search__results {
  max-height: min(45vh, 320px);

  overflow-y: auto;
}

.skill-search__list {
  padding: 0;
}

.skill-search__title {
  overflow: hidden;

  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.skill-search__snippet {
  display: -webkit-box;

  overflow: hidden;

  font-size: 10px;
  line-height: 1.35;

  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.skill-search__empty {
  padding: 12px 4px;

  font-size: 11px;
  text-align: center;

  opacity: 0.6;
}

.skill-tree-menu__body {
  width: var(--q-menu-wrapper-width, 320px);
  max-height: min(55vh, 520px);

  padding: 12px;

  overflow-y: auto;
}

.skill-tree-menu__body--trees {
  display: flex;
  flex-direction: column;

  padding: 0;

  overflow: hidden;
}

.skill-tree-menu__body--trees :deep(.skill-tree-manager__toolbar) {
  padding: 4px 8px;
}

.skill-tree-menu__body--trees :deep(.skill-tree-manager__list-card) {
  padding: 0;
}

.skill-tree-menu__body--trees :deep(.skill-tree-manager__row) {
  padding-right: 0;
  padding-left: 6px;
}

.skill-tree-menu__body--trees :deep(.skill-tree-manager__create) {
  padding: 0;
}

.skill-tree-menu__body--trees :deep(.skill-tree-list) {
  display: flex;
  flex-direction: column;

  min-height: 0;
}

.skill-tree-menu__body--trees :deep(.skill-tree-manager) {
  flex: 1 1 auto;

  min-height: 0;
}

.skill-tree-menu__body--trees :deep(.skill-tree-manager__list-card) {
  flex: 1 1 auto;

  min-height: 0;
  max-height: none;
}

.skill-tree-menu__body--skills {
  padding-top: 4px;
}

.skill-tree-menu__footer-row {
  flex-shrink: 0;

  padding: 0;
}

.skill-tree-menu__io {
  display: flex;
  gap: 4px;
}

.skill-tree-menu__io-btn {
  flex: 1;
}

.skill-tree-menu__file {
  display: none;
}

.skill-tree-menu__danger {
  padding: 0;
}

.skill-tree-menu__danger-btn :deep(.q-btn__content) {
  overflow: hidden;

  white-space: nowrap;
  text-overflow: ellipsis;
}

// Mobil keine Breiten-Variable vom Resize nutzen (Menü bleibt kompakt).
@media (max-width: 600px) {
  .skill-tree-menu__body {
    width: 320px;
  }
}
</style>
