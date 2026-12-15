<template>
  <wrapper-card class="text-center" width="full" mobile-full>
    <wrapper-header
      :title="$t('knowledge.sources.title')"
      enable-back-button
      back-button-route-to="/knowledge"
    >
      <template #actions>
        <SourcesSettingsButton />
      </template>

      <template #info>
        <div class="text-body2 text-left">
          {{ $t('knowledge.sources.intro') }}
        </div>
      </template>
    </wrapper-header>

    <wrapper-text-block>
      <!-- Suche + neue Quelle -->
      <div class="row items-center no-wrap q-gutter-sm q-mt-md">
        <FileSearchInput
          v-model="search"
          :types="['source']"
          class="col"
          hide-bottom-space
          :placeholder="$t('knowledge.sources.search')"
          :aria-label="$t('knowledge.sources.search')"
          @keyup.enter="openFirstResult"
        />

        <q-btn
          class="source-add-btn"
          color="primary"
          icon="add"
          :aria-label="$t('knowledge.sources.add')"
        >
          <q-menu
            v-model="showAddMenu"
            anchor="bottom right"
            self="top right"
            :offset="[0, 8]"
            @before-show="resetNewSource"
          >
            <q-card class="source-add-menu" flat>
              <q-card-section class="q-pb-none">
                <div class="text-subtitle1 text-weight-medium">
                  {{ $t('knowledge.sources.newSource') }}
                </div>
              </q-card-section>

              <q-card-section class="q-gutter-sm">
                <q-input
                  v-model="newSource.name"
                  outlined dense
                  autofocus
                  :label="$t('knowledge.sources.name')"
                  :error="newNameError"
                  :error-message="$t('knowledge.sources.required')"
                  @update:model-value="newNameError = false"
                />

                <q-input
                  v-model="newSource.description"
                  outlined dense
                  autogrow
                  type="textarea"
                  :label="$t('knowledge.sources.description')"
                />

                <q-input
                  v-model="newSource.url"
                  outlined dense
                  type="url"
                  :label="$t('knowledge.sources.url')"
                  :hint="$t('knowledge.sources.urlHint')"
                  :error="newUrlError"
                  :error-message="$t('knowledge.sources.urlInvalid')"
                  @update:model-value="onNewUrlChange"
                />

                <QSelectWrapper
                  v-model="newSource.kind"
                  :options="kindOptions"
                  emit-value
                  map-options
                  :label="$t('knowledge.sources.kind')"
                  class="q-mb-sm"
                />

                <QSelectWrapper
                  v-model="newSource.provider"
                  :options="providerOptions"
                  emit-value
                  map-options
                  :label="$t('knowledge.sources.provider')"
                  class="q-mb-sm"
                />

                <q-select
                  v-model="newSource.category"
                  outlined dense
                  clearable
                  use-input
                  input-debounce="0"
                  new-value-mode="add-unique"
                  :options="categoryNames"
                  :label="$t('knowledge.sources.category')"
                  :hint="$t('knowledge.sources.categoryHint')"
                  options-dense
                  @input-value="newCategoryInput = $event"
                />
              </q-card-section>

              <q-card-actions align="right">
                <q-btn
                  class="toolbar-btn"
                  flat
                  no-caps
                  :label="$t('knowledge.sources.cancel')"
                  v-close-popup
                />
                <q-btn
                  color="primary"
                  no-caps
                  :label="$t('knowledge.sources.save')"
                  @click="createSource"
                />
              </q-card-actions>
            </q-card>
          </q-menu>
        </q-btn>
      </div>

      <div class="source-layout q-mt-sm">
        <MediaFileTree
          :model-value="sourceTreeSelection"
          :expanded="sourceTreeExpanded"
          scope="online"
          :scopes="sourceTreeScopes"
          :nodes-by-scope="sourceTreeNodesByScope"
          class="source-tree"
          @update:model-value="setSourceTreeSelection"
          @update:expanded="sourceTreeExpanded = $event"
        />

        <div class="source-main">
          <!-- Filter: Kategorie + Sortierung -->
          <div class="source-filters">
            <q-select
              v-model="selectedCategory"
              class="source-filter"
              dense outlined
              clearable
              emit-value
              map-options
              :options="categoryFilterOptions"
              :label="$t('knowledge.sources.category')"
              options-dense
            />

            <q-select
              v-model="sortKey"
              class="source-filter"
              dense outlined
              emit-value
              map-options
              :options="sortOptions"
              :label="$t('knowledge.sources.sortBy')"
              options-dense
            />

            <q-btn
              flat round
              class="toolbar-btn"
              :icon="sortDesc ? 'mdi-sort-descending' : 'mdi-sort-ascending'"
              :disable="sortKey === 'manual'"
              :aria-label="sortDesc
                ? $t('knowledge.sources.sortDescending')
                : $t('knowledge.sources.sortAscending')"
              @click="toggleSortDirection"
            >
              <q-tooltip>
                {{ sortDesc
                  ? $t('knowledge.sources.sortDescending')
                  : $t('knowledge.sources.sortAscending') }}
              </q-tooltip>
            </q-btn>

            <BtnWrapper
              :icon="editMode ? 'mdi-lock-open-variant-outline' : 'mdi-lock-outline'"
              :size="36"
              icon-size="18px"
              :aria-label="editMode
                ? $t('knowledge.sources.lockEdit')
                : $t('knowledge.sources.unlockEdit')"
              @click="toggleEditMode"
            >
              <q-tooltip>
                {{ editMode
                  ? $t('knowledge.sources.lockEdit')
                  : $t('knowledge.sources.unlockEdit') }}
              </q-tooltip>
            </BtnWrapper>
          </div>

          <!-- Quellenliste (Suche + Kategorie-Filter + Sortierung) -->
          <q-list v-if="filteredSources.length" class="text-left q-mt-md" separator>
        <template v-for="source in filteredSources" :key="source.id">

          <!-- Quelle -->
          <q-item
            :clickable="!linkOnlyByButton"
            @click="openSourceLink(source)"
          >
            <q-item-section avatar>
              <q-icon name="link" color="primary" size="xs"/>
            </q-item-section>

            <q-item-section>
              <div class="source-meta-overline">
                <q-icon
                  v-if="source.provider"
                  :name="providerIcon(source.provider)"
                  size="12px"
                  class="source-meta-icon"
                  :title="providerLabel(source.provider)"
                  role="img"
                  :aria-label="providerLabel(source.provider)"
                />
                <q-icon
                  v-if="source.kind"
                  :name="kindIcon(source.kind)"
                  size="12px"
                  class="source-meta-icon"
                  :title="kindLabel(source.kind)"
                  role="img"
                  :aria-label="kindLabel(source.kind)"
                />
                <span class="source-meta-overline__category">
                  {{ source.category || $t('knowledge.sources.uncategorized') }}
                </span>
              </div>

              <q-item-label>
                <span class="source-name">{{ source.name }}</span>

                <q-badge
                  v-if="skillTagsOf(source).length"
                  class="source-skill-badge"
                  outline
                  color="primary"
                >
                  <q-icon name="mdi-sitemap" size="11px" class="q-mr-xs" />
                  {{ skillTagsOf(source).length }}
                  <q-tooltip>
                    {{ $t('knowledge.sources.skillTagsHint') }}
                  </q-tooltip>
                </q-badge>
              </q-item-label>

              <q-item-label
                v-if="source.description"
                caption
                class="source-description"
              >
                {{ source.description }}
              </q-item-label>

              <q-item-label caption class="ellipsis source-url">{{ source.url }}</q-item-label>
            </q-item-section>

            <q-item-section side top>
              <div class="source-item-side">
                <span
                  v-if="sortKey === 'createdAt'"
                  class="source-date"
                >
                  {{ formatDate(source.createdAt) }}
                </span>

                <div class="row q-gutter-xs">
                  <q-btn
                    v-if="linkOnlyByButton"
                    class="toolbar-btn"
                    flat round dense
                    icon="open_in_new"
                    :href="source.url"
                    target="_blank"
                    rel="noopener noreferrer"
                    :aria-label="$t('knowledge.sources.visit')"
                    @click.stop="store.markSourceUsed(source.id)"
                  />

                  <BtnWrapper
                    v-if="!editMode"
                    icon="mdi-dots-vertical"
                    :size="28"
                    icon-size="18px"
                    :aria-label="$t('knowledge.sources.actions')"
                    @click.stop="toggleRowMenu(source.id)"
                  >
                    <q-tooltip>{{ $t('knowledge.sources.actions') }}</q-tooltip>

                    <QMenuWrapper
                      :model-value="rowMenuOpenId === source.id"
                      no-parent-event
                      anchor="bottom right"
                      self="top right"
                      @update:model-value="value => setRowMenuOpen(source.id, value)"
                    >
                      <q-list dense style="min-width: 170px">
                        <q-item
                          clickable
                          @click.stop="openEditFromRowMenu(source)"
                        >
                          <q-item-section avatar>
                            <q-icon name="edit" />
                          </q-item-section>
                          <q-item-section>
                            {{ $t('knowledge.sources.edit') }}
                          </q-item-section>
                        </q-item>

                        <q-item
                          clickable
                          @click.stop="openDeleteFromRowMenu(source)"
                        >
                          <q-item-section avatar>
                            <q-icon name="delete" color="negative" />
                          </q-item-section>
                          <q-item-section>
                            {{ $t('knowledge.sources.delete') }}
                          </q-item-section>
                        </q-item>
                      </q-list>
                    </QMenuWrapper>
                  </BtnWrapper>

                  <template v-else>
                    <q-btn
                      class="toolbar-btn"
                      flat round dense
                      icon="edit"
                      :aria-label="$t('knowledge.sources.edit')"
                      @click.stop="openEditDialog(source)"
                    />

                    <q-btn
                      class="toolbar-btn"
                      flat round dense
                      icon="delete"
                      color="negative"
                      :aria-label="$t('knowledge.sources.delete')"
                      @click.stop="openDeleteDialog(source)"
                    />
                  </template>
                </div>
              </div>
            </q-item-section>
          </q-item>

          <!-- Unterlinks der Quelle -->
          <div v-if="source.subLinks && source.subLinks.length" class="source-sublinks">
            <q-item
              v-for="subLink in source.subLinks"
              :key="subLink.url || subLink.name"
              dense
              clickable
              tag="a"
              :href="subLink.url"
              target="_blank"
              rel="noopener noreferrer"
              @click="store.markSourceUsed(source.id)"
            >
              <q-item-section avatar>
                <q-icon name="subdirectory_arrow_right" color="primary" size="xs"/>
              </q-item-section>

              <q-item-section>
                <q-item-label>{{ subLink.name }}</q-item-label>
                <q-item-label v-if="subLink.description" caption>{{ subLink.description }}</q-item-label>
              </q-item-section>

              <q-item-section side>
                <q-icon name="open_in_new" size="xs"/>
              </q-item-section>
            </q-item>
          </div>

        </template>
      </q-list>

          <!-- Keine Treffer -->
          <div
            v-else-if="search.trim() || selectedCategory || selectedKind || selectedProvider"
            class="q-mt-md q-pa-lg text-grey-6"
          >
            {{ $t('knowledge.sources.noResults') }}
          </div>

          <!-- Leerzustand -->
          <div v-else class="q-mt-md q-pa-lg text-grey-6">
            {{ $t('knowledge.sources.empty') }}
          </div>
        </div>
      </div>
    </wrapper-text-block>
    <br>
  </wrapper-card>

  <!-- Quelle bearbeiten -->
  <q-dialog v-model="showEditor">
    <q-card class="source-dialog">
      <q-card-section class="q-pb-none">
        <div class="text-h6">
          {{ $t('knowledge.sources.editorEdit') }}
        </div>
      </q-card-section>

      <q-card-section class="q-gutter-md">
        <q-input
          v-model="form.name"
          outlined dense
          autofocus
          :label="$t('knowledge.sources.name')"
          :error="nameError"
          :error-message="$t('knowledge.sources.required')"
          @update:model-value="nameError = false"
        />

        <q-input
          v-model="form.description"
          outlined dense
          autogrow
          type="textarea"
          :label="$t('knowledge.sources.description')"
        />

        <q-input
          v-model="form.url"
          outlined dense
          type="url"
          :label="$t('knowledge.sources.url')"
          :hint="$t('knowledge.sources.urlHint')"
          :error="urlError"
          :error-message="$t('knowledge.sources.urlInvalid')"
          @update:model-value="onFormUrlChange"
        />

        <QSelectWrapper
          v-model="form.kind"
          :options="kindOptions"
          emit-value
          map-options
          :label="$t('knowledge.sources.kind')"
          class="q-mb-sm"
        />

        <QSelectWrapper
          v-model="form.provider"
          :options="providerOptions"
          emit-value
          map-options
          :label="$t('knowledge.sources.provider')"
          class="q-mb-sm"
        />

        <q-select
          v-model="form.category"
          outlined dense
          clearable
          use-input
          input-debounce="0"
          new-value-mode="add-unique"
          :options="categoryNames"
          :label="$t('knowledge.sources.category')"
          :hint="$t('knowledge.sources.categoryHint')"
          options-dense
          @input-value="formCategoryInput = $event"
        />

        <div
          v-if="editingSource && skillTagsOf(editingSource).length"
          class="source-tags"
        >
          <div class="source-tags__title">
            {{ $t('knowledge.sources.skillTags') }}
          </div>

          <div class="source-tags__row">
            <q-chip
              v-for="tag in skillTagsOf(editingSource)"
              :key="tag"
              class="source-skill-chip"
              dense
              removable
              outline
              color="primary"
              text-color="primary"
              icon="mdi-sitemap"
              @remove="removeSkillTag(editingSource, tag)"
            >
              {{ skillTagLabel(tag) }}

              <q-tooltip>
                {{ $t('knowledge.sources.skillTagsHint') }}
              </q-tooltip>
            </q-chip>
          </div>
        </div>
      </q-card-section>

      <q-card-actions align="right">
        <q-btn
          class="toolbar-btn"
          flat
          no-caps
          :label="$t('knowledge.sources.cancel')"
          v-close-popup
        />
        <q-btn
          color="primary"
          no-caps
          :label="$t('knowledge.sources.save')"
          @click="saveSource"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- Quelle löschen -->
  <q-dialog v-model="showDelete">
    <q-card class="source-dialog">
      <q-card-section class="text-h6">
        {{ $t('knowledge.sources.delete') }}
      </q-card-section>

      <q-card-section>
        {{ $t('knowledge.sources.deleteConfirm', {name: sourceToDelete?.name}) }}
      </q-card-section>

      <q-card-actions align="right">
        <q-btn
          class="toolbar-btn"
          flat
          no-caps
          :label="$t('knowledge.sources.cancel')"
          v-close-popup
        />
        <q-btn
          color="negative"
          no-caps
          :label="$t('knowledge.sources.delete')"
          @click="deleteSourceConfirmed"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {computed, onMounted, reactive, ref} from 'vue'
import {storeToRefs} from 'pinia'
import {useI18n} from 'vue-i18n'

import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import WrapperTextBlock from '@/components/wrapper/WrapperTextBlock.vue'
import MediaFileTree from '@/components/files/MediaFileTree.vue'
import FileSearchInput from '@/components/files/FileSearchInput.vue'
import BtnWrapper from '@/components/button/BtnWrapper.vue'
import QMenuWrapper from '@/components/general/QMenuWrapper.vue'
import QSelectWrapper from '@/components/general/QSelectWrapper.vue'
import SourcesSettingsButton from '@/components/sources/SourcesSettingsButton.vue'

import {
  SOURCE_KIND_VALUES,
  SOURCE_PROVIDER_VALUES,
  detectSourceLink,
  normalizeSourceUrl,
  useStoreSources
} from '@/stores/sources/storeSources'
import {useStoreConfig} from '@/stores/storeConfig'
import {isSkillTag, skillIdFromTag} from '@/services/skilltree/skillSources'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {buildSkillTreeCatalog} from '@/data/skilltree/catalog'
import {useVideoMiniPlayer} from '@/composables/useVideoMiniPlayer'
import {extractYouTubeId} from '@/utils/youtube'

// VARIABLES
// store
const store = useStoreSources()
const {sources} = storeToRefs(store)
const configStore = useStoreConfig()
const {openMiniPlayer} = useVideoMiniPlayer()

// Skill-Namen für die `skill:<nodeId>`-Chips (lazy über den Skilltree-Store).
const skillTreeStore = useSkillTreeStore()
const skillTreeSettings = useSkillTreeSettingsStore()
const skillLabels = ref(new Map())

// i18n
const {t} = useI18n()

// search
const search = ref('')

// filters
const selectedKind = ref('')
const selectedProvider = ref('')
const selectedCategory = ref(null)
const sortKey = ref('createdAt')
const sortDesc = ref(true)
const editMode = ref(false)
const rowMenuOpenId = ref('')
const linkOnlyByButton = computed(
  () => configStore.settings.sourcesLinkOnlyByButton === true
)

// dialogs
const showAddMenu = ref(false)
const showEditor = ref(false)
const showDelete = ref(false)

// models
const editingSource = ref(null)
const sourceToDelete = ref(null)
const form = reactive({
  name: '',
  description: '',
  url: '',
  kind: 'page',
  provider: 'web',
  externalId: '',
  category: ''
})
const newSource = reactive({
  name: '',
  description: '',
  url: '',
  kind: 'page',
  provider: 'web',
  externalId: '',
  category: ''
})
const nameError = ref(false)
const urlError = ref(false)
const newNameError = ref(false)
const newUrlError = ref(false)
// Freitext, der im q-select getippt, aber noch nicht mit Enter bestätigt
// wurde – wird beim Speichern als Kategorie übernommen.
const newCategoryInput = ref('')
const formCategoryInput = ref('')

// CONSTANTS
const UNCATEGORIZED = '__uncategorized__'

// COMPUTED
const sortOptions = computed(() => [
  {label: t('knowledge.sources.sortCreatedAt'), value: 'createdAt'},
  {label: t('knowledge.sources.sortLastUsed'), value: 'lastUsedAt'},
  {label: t('knowledge.sources.sortName'), value: 'name'},
  {label: t('knowledge.sources.sortCategory'), value: 'category'},
  {label: t('knowledge.sources.sortManual'), value: 'manual'}
])

const kindOptions = computed(() =>
  SOURCE_KIND_VALUES.map(value => ({
    value,
    label: kindLabel(value)
  }))
)

const providerOptions = computed(() =>
  SOURCE_PROVIDER_VALUES.map(value => ({
    value,
    label: providerLabel(value)
  }))
)

function kindLabel(value) {
  return t(`knowledge.sources.kinds.${value}`)
}

function providerLabel(value) {
  return t(`knowledge.sources.providers.${value}`)
}

function providerIcon(value) {
  return {
    youtube: 'mdi-youtube',
    web: 'mdi-web'
  }[value] || 'mdi-web'
}

function kindIcon(value) {
  return {
    video: 'mdi-video-outline',
    music: 'mdi-music',
    page: 'mdi-web',
    doc: 'mdi-file-document-outline'
  }[value] || 'mdi-link-variant'
}

const categoryNames = computed(() => {
  const seen = new Map()

  for (const source of sources.value) {
    if (!source.category) continue

    const key = source.category.toLowerCase()

    if (!seen.has(key)) {
      seen.set(key, source.category)
    }
  }

  return [...seen.values()].sort(
    (a, b) => a.localeCompare(b, undefined, {sensitivity: 'base'})
  )
})

const searchedSources = computed(() => {
  const query = search.value.trim().toLowerCase()

  if (!query) {
    return sources.value
  }

  return sources.value.filter(source =>
    source.name.toLowerCase().includes(query) ||
    source.url.toLowerCase().includes(query)
  )
})

const categoryFilterOptions = computed(() => {
  const counts = new Map()
  let uncategorized = 0

  for (const source of searchedSources.value) {
    if (!source.category) {
      uncategorized++
      continue
    }

    const key = source.category.toLowerCase()
    const entry = counts.get(key)

    if (entry) {
      entry.count++
    } else {
      counts.set(key, {label: source.category, count: 1})
    }
  }

  const options = [...counts.values()]
    .sort((a, b) => a.label.localeCompare(b.label, undefined, {sensitivity: 'base'}))
    .map(entry => ({
      label: `${entry.label} (${entry.count})`,
      value: entry.label
    }))

  if (uncategorized > 0) {
    options.push({
      label: `${t('knowledge.sources.uncategorized')} (${uncategorized})`,
      value: UNCATEGORIZED
    })
  }

  return options
})

const sourceTreeSelection = ref('all')
const sourceTreeExpanded = ref(['all'])
const sourceTreeScopes = [{label: 'Online', value: 'online'}]

function sortByList(values, a, b) {
  const diff = values.indexOf(a) - values.indexOf(b)
  return diff !== 0 ? diff : String(a).localeCompare(String(b))
}

/**
 * Baum-Reihenfolge: Kind → Provider → Kategorie (Kategorien alphabetisch,
 * "Ohne Kategorie" zuletzt). Der Baum filtert die Liste über die drei
 * Auswahlstufen; Klick auf eine höhere Ebene setzt die tieferen zurück.
 */
const sourceTreeNodesByScope = computed(() => {
  const byKind = new Map()

  for (const source of searchedSources.value) {
    const kind = source.kind || 'page'
    const provider = source.provider || 'web'
    const categoryKey = source.category ? source.category.toLowerCase() : UNCATEGORIZED

    if (!byKind.has(kind)) byKind.set(kind, new Map())
    const byProvider = byKind.get(kind)
    if (!byProvider.has(provider)) byProvider.set(provider, new Map())
    const byCategory = byProvider.get(provider)
    const entry = byCategory.get(categoryKey)

    if (entry) {
      entry.count++
      if (!entry.label || categoryKey !== UNCATEGORIZED) {
        entry.label = source.category || entry.label
      }
    } else {
      byCategory.set(categoryKey, {
        label: source.category || t('knowledge.sources.uncategorized'),
        count: 1
      })
    }
  }

  const kinds = [...byKind.entries()]
    .sort(([a], [b]) => sortByList(SOURCE_KIND_VALUES, a, b))
    .map(([kind, providerMap]) => {
      let kindCount = 0

      const providers = [...providerMap.entries()]
        .sort(([a], [b]) => sortByList(SOURCE_PROVIDER_VALUES, a, b))
        .map(([provider, categoryMap]) => {
          const categories = [...categoryMap.entries()]
            .sort(([keyA, a], [keyB, b]) => {
              if (keyA === UNCATEGORIZED) return 1
              if (keyB === UNCATEGORIZED) return -1

              return a.label.localeCompare(b.label, undefined, {sensitivity: 'base'})
            })
            .map(([categoryKey, entry]) => ({
              id: `category|${kind}|${provider}|${encodeURIComponent(categoryKey)}`,
              label: entry.label,
              count: entry.count,
              children: []
            }))

          const providerCount = categories.reduce((sum, entry) => sum + entry.count, 0)
          kindCount += providerCount

          return {
            id: `provider|${kind}|${provider}`,
            label: providerLabel(provider),
            count: providerCount,
            children: categories
          }
        })

      return {
        id: `kind|${kind}`,
        label: kindLabel(kind),
        count: kindCount,
        children: providers
      }
    })

  return {
    online: [{
      id: 'all',
      label: t('knowledge.sources.allSources'),
      count: searchedSources.value.length,
      children: kinds
    }]
  }
})

function setSourceTreeSelection(id) {
  sourceTreeSelection.value = id

  if (id === 'all') {
    selectedKind.value = ''
    selectedProvider.value = ''
    selectedCategory.value = null
    return
  }

  const [level, kind = '', provider = '', categoryKey = ''] = String(id).split('|')
  selectedKind.value = kind
  selectedProvider.value = level === 'kind' ? '' : provider

  if (level !== 'category') {
    selectedCategory.value = null
    return
  }

  const decoded = decodeURIComponent(categoryKey || UNCATEGORIZED)

  if (decoded === UNCATEGORIZED) {
    selectedCategory.value = UNCATEGORIZED
    return
  }

  const match = searchedSources.value.find(source =>
    source.category && source.category.toLowerCase() === decoded
  )
  selectedCategory.value = match?.category || decoded
}

const filteredSources = computed(() => {
  const kindKey = selectedKind.value
  const providerKey = selectedProvider.value
  const isUncategorized = selectedCategory.value === UNCATEGORIZED
  const categoryKey = selectedCategory.value?.toLowerCase()

  const list = searchedSources.value.filter(source => {
    if (kindKey && (source.kind || 'page') !== kindKey) return false
    if (providerKey && (source.provider || 'web') !== providerKey) return false
    if (isUncategorized) return !source.category
    if (categoryKey) return source.category?.toLowerCase() === categoryKey

    return true
  })

  if (sortKey.value === 'manual') {
    return list
  }

  return list.sort(compareSources)
})

// FUNCTIONS
function compareSources(a, b) {
  let primary = 0

  switch (sortKey.value) {
  case 'createdAt':
    primary = a.createdAt - b.createdAt
    break
  case 'lastUsedAt':
    primary = (a.lastUsedAt ?? 0) - (b.lastUsedAt ?? 0)
    break
  case 'name':
    primary = a.name.localeCompare(b.name, undefined, {sensitivity: 'base'})
    break
  case 'category':
    primary = a.category.localeCompare(b.category, undefined, {sensitivity: 'base'})
    break
  }

  // Gleiche Werte immer A–Z – die Richtung gilt nur für das Sortierfeld.
  if (primary === 0) {
    return a.name.localeCompare(b.name, undefined, {sensitivity: 'base'})
  }

  return sortDesc.value ? -primary : primary
}

function toggleSortDirection() {
  sortDesc.value = !sortDesc.value
}

function toggleEditMode() {
  editMode.value = !editMode.value
  rowMenuOpenId.value = ''
}

function toggleRowMenu(sourceId) {
  rowMenuOpenId.value = rowMenuOpenId.value === sourceId ? '' : sourceId
}

function setRowMenuOpen(sourceId, open) {
  if (open) {
    rowMenuOpenId.value = sourceId
  } else if (rowMenuOpenId.value === sourceId) {
    rowMenuOpenId.value = ''
  }
}

function openEditFromRowMenu(source) {
  rowMenuOpenId.value = ''
  openEditDialog(source)
}

function openDeleteFromRowMenu(source) {
  rowMenuOpenId.value = ''
  openDeleteDialog(source)
}

function formatDate(timestamp) {
  return new Date(timestamp).toLocaleDateString()
}

function applyDetectedLink(target, value) {
  const detected = detectSourceLink(value)

  target.provider = detected.provider
  target.externalId = detected.externalId

  // Nur automatische Vorgabe (leer/Seite) überschreiben; manuelle Wahl
  // (z. B. Musik bei einem YouTube-Link) bleibt erhalten.
  if (!target.kind || target.kind === 'page') {
    target.kind = detected.suggestedKind
  }
}

function onNewUrlChange(value) {
  newUrlError.value = false
  applyDetectedLink(newSource, value)
}

function onFormUrlChange(value) {
  urlError.value = false
  applyDetectedLink(form, value)
}

function resetNewSource() {
  newSource.name = ''
  newSource.description = ''
  newSource.url = ''
  newSource.kind = 'page'
  newSource.provider = 'web'
  newSource.externalId = ''
  newSource.category = ''
  newCategoryInput.value = ''
  newNameError.value = false
  newUrlError.value = false
}

function isValidHttpUrl(value) {
  try {
    const url = new URL(normalizeSourceUrl(value))

    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

/**
 * Nutzt die vorhandene Schreibweise einer Kategorie, wenn sie schon
 * existiert (case-insensitiv) – verhindert "Ernährung" vs "ernährung".
 */
function resolveCategory(value) {
  const trimmed = String(value || '').trim()

  if (!trimmed) {
    return ''
  }

  return categoryNames.value.find(
    name => name.toLowerCase() === trimmed.toLowerCase()
  ) || trimmed
}

function createSource() {
  newNameError.value = !newSource.name.trim()
  newUrlError.value = !isValidHttpUrl(newSource.url)

  if (newNameError.value || newUrlError.value) {
    return
  }

  const detected = detectSourceLink(newSource.url)

  store.addSource({
    name: newSource.name,
    description: newSource.description,
    url: newSource.url,
    kind: newSource.kind,
    provider: newSource.provider || detected.provider,
    externalId: newSource.externalId || detected.externalId,
    // Noch nicht mit Enter bestätigten Freitext mitnehmen.
    category: resolveCategory(newSource.category || newCategoryInput.value)
  })

  // Neue Quelle sichtbar machen: aktive Suche/Filter lösen.
  search.value = ''
  selectedKind.value = ''
  selectedProvider.value = ''
  selectedCategory.value = null
  sourceTreeSelection.value = 'all'
  resetNewSource()
  showAddMenu.value = false
}

const skillTagsOf = source =>
  (Array.isArray(source?.tags) ? source.tags : []).filter(isSkillTag)

const skillTagLabel = tag =>
  skillLabels.value.get(skillIdFromTag(tag)) ?? 'Skill'

function buildSkillLabelMap() {
  const map = new Map()
  const catalog = buildSkillTreeCatalog({
    customSkillTrees: skillTreeSettings.customSkillTrees ?? {},
    skillTreeTitles: skillTreeSettings.skillTreeTitles ?? {},
    skillTreeOrder: skillTreeSettings.skillTreeOrder ?? []
  })

  for (const [treeId, tree] of Object.entries(catalog)) {
    const treeTitle = tree?.title || treeId

    for (const skill of tree?.skills ?? []) {
      if (skill?.id) {
        map.set(skill.id, `${treeTitle} · ${skill.title || 'Skill'}`)
      }
    }

    const savedNodes = skillTreeStore.savedTrees?.[treeId]?.nodes ?? []

    for (const node of savedNodes) {
      const data = node?.data ?? node

      if (node?.id) {
        map.set(node.id, `${treeTitle} · ${data?.title || 'Skill'}`)
      }
    }
  }

  return map
}

/**
 * Entfernt einen Skill-Chip. Die Quelle bleibt bestehen und gilt danach als
 * allgemeine Quelle: Der Skill löscht sie beim Entfernen des Blocks nicht
 * mehr, sondern löst nur seine Verknüpfung.
 */
function removeSkillTag(source, tag) {
  const nextTags = (Array.isArray(source?.tags) ? source.tags : [])
    .filter(item => item !== tag)

  store.updateSource({
    ...source,
    tags: nextTags,
    origin: 'manual'
  })

  if (editingSource.value?.id === source.id) {
    editingSource.value = store.getSource(source.id)
  }
}

function openEditDialog(source) {
  const detected = detectSourceLink(source.url)

  editingSource.value = source
  form.name = source.name
  form.description = source.description
  form.url = source.url
  form.kind = source.kind || detected.suggestedKind
  form.provider = source.provider || detected.provider
  form.externalId = source.externalId ?? detected.externalId
  form.category = source.category
  formCategoryInput.value = ''
  nameError.value = false
  urlError.value = false
  showEditor.value = true
}

function saveSource() {
  nameError.value = !form.name.trim()
  urlError.value = !isValidHttpUrl(form.url)

  if (nameError.value || urlError.value) {
    return
  }

  const detected = detectSourceLink(form.url)

  store.updateSource({
    ...(store.getSource(editingSource.value?.id) ?? editingSource.value),
    name: form.name,
    description: form.description,
    url: form.url,
    kind: form.kind,
    provider: form.provider || detected.provider,
    externalId: form.externalId || detected.externalId,
    // Noch nicht mit Enter bestätigten Freitext mitnehmen.
    category: resolveCategory(form.category || formCategoryInput.value)
  })

  formCategoryInput.value = ''
  showEditor.value = false
}

function youTubeVideoForSource(source) {
  const youtubeId = extractYouTubeId(source.externalId) ||
    extractYouTubeId(source.url)

  if (!youtubeId) {
    return null
  }

  return {
    id: source.id,
    name: source.name,
    youtubeId,
    url: source.url
  }
}

// Listeneintrag: YouTube-Videos starten im globalen Mini-Player (wie in der
// Video Library), alles andere öffnet extern im neuen Tab.
function openSourceLink(source) {
  if (!source?.url) {
    return
  }

  store.markSourceUsed(source.id)

  const video = youTubeVideoForSource(source)

  if (video && openMiniPlayer(video, {autoplay: true})) {
    return
  }

  window.open(source.url, '_blank', 'noopener,noreferrer')
}

function openFirstResult() {
  if (!search.value.trim() || !filteredSources.value.length) {
    return
  }

  openSourceLink(filteredSources.value[0])
}

function openDeleteDialog(source) {
  sourceToDelete.value = source
  showDelete.value = true
}

function deleteSourceConfirmed() {
  if (sourceToDelete.value) {
    store.deleteSource(sourceToDelete.value.id)
  }

  sourceToDelete.value = null
  showDelete.value = false
}

// LIFECYCLE HOOKS
onMounted(async () => {
  await store.loadStore()

  try {
    await skillTreeStore.loadStore()
  } catch {
    // Quellen funktionieren auch ohne Skilltree-Daten; dann bleibt der Chip
    // bei „Skill“ statt „Tree · Skill“.
  }

  skillLabels.value = buildSkillLabelMap()
})
</script>

<style scoped>
.source-dialog {
  width: 100%;
  max-width: 520px;
}

.source-layout {
  display: grid;
  grid-template-columns: minmax(190px, 250px) minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}

.source-main {
  min-width: 0;
}

.source-tree {
  max-height: 360px;
  overflow-y: auto;
}

@media (max-width: 700px) {
  .source-layout {
    grid-template-columns: minmax(0, 1fr);
  }

  .source-tree {
    max-height: 240px;
  }
}

.source-add-menu {
  width: 360px;
  max-width: 90vw;
}

/* Quadratisch, exakt so hoch wie das dense Suchfeld (40 px),
   nur leicht abgerundet statt rund. */
.source-add-btn {
  flex: 0 0 40px;
  width: 40px;
  min-width: 40px;
  height: 40px;
  padding: 0;
  border-radius: 6px;
}

.source-filters {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  width: 100%;
}

.source-filter {
  flex: 1 1 0;
  min-width: 0;
}

.source-meta-overline {
  display: flex;
  align-items: center;
  gap: 4px;

  margin-bottom: 2px;

  font-size: 9px;
  line-height: 1.1;
  letter-spacing: 0.08em;
  text-transform: uppercase;

  opacity: 0.6;
}

.source-meta-icon {
  flex: 0 0 auto;
}

.source-meta-overline__category {
  font-weight: 400;
}

.source-name {
  overflow-wrap: anywhere;
}

.source-description {
  font-size: 11px;
}

.source-url {
  opacity: 0.5;
}

.source-item-side {
  display: flex;
  align-items: center;
  gap: 8px;
}

.source-date {
  font-size: 11px;
  white-space: nowrap;
  opacity: 0.65;
  font-variant-numeric: tabular-nums;
}

/* Skill-Verknüpfung: bewusst anders als die Kategorie (Icon + Primärfarbe). */
.source-skill-badge {
  margin-left: 6px;
  vertical-align: middle;
}

.source-tags {
  margin-top: 12px;
}

.source-tags__title {
  margin-bottom: 4px;

  font-size: 12px;
  opacity: 0.7;
}

.source-tags__row {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.source-skill-chip {
  max-width: 100%;
  height: 22px;

  font-size: 11px;
}

/* Lange „Tree · Skill“-Labels kürzen; voller Text bleibt im Tooltip. */
.source-skill-chip :deep(.q-chip__content) {
  display: block;

  max-width: min(240px, 60vw);
  overflow: hidden;

  white-space: nowrap;
  text-overflow: ellipsis;
}

.source-sublinks {
  margin-left: 24px;
  padding-left: 8px;
  border-left: 1px solid rgba(128, 128, 128, 0.4);
}
</style>
