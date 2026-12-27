<template>
  <wrapper-card
    ref="pageRef"
    class="text-center sources-page"
    :width="isWide ? 'full' : 'narrow'"
    mobile-full
    :style="pageStyle"
  >
    <wrapper-header
      :title="$t('knowledge.sources.title')"
      enable-back-button
      back-button-route-to="/knowledge"
    >
      <template #actions>
        <BtnWrapper
          icon="mdi-sync"
          :size="36"
          icon-size="20px"
          :aria-label="$t('libraryInfo.refresh')"
          @click="store.loadStore()"
        >
          <q-tooltip>{{ $t('libraryInfo.refresh') }}</q-tooltip>
        </BtnWrapper>

        <OfflineFilesButton />

        <q-btn
          dense
          flat
          round
          icon="mdi-arrow-left-right"
          class="q-mr-xs toolbar-btn"
          :aria-label="isWide ? $t('musicLibraryPage.narrowView') : $t('musicLibraryPage.wideView')"
          @click="toggleWidth"
        >
          <q-tooltip>{{ isWide ? $t('musicLibraryPage.narrowView') : $t('musicLibraryPage.wideView') }}</q-tooltip>
        </q-btn>

        <SourcesSettingsButton />
      </template>

      <template #info>
        <div class="text-body2 text-left">
          {{ $t('knowledge.sources.intro') }}
        </div>
      </template>
    </wrapper-header>

    <q-separator class="library-separator" />

    <!-- Toolbar: Quellen-Aktionen/Ansicht (Sources hat keine Tabs/Play-Aktionen) -->
    <LibraryToolbar>
      <template #actions>
        <LibraryMoreActionsMenu />

        <LibraryViewMenu
          :view="listView"
          :two-per-row="twoPerRow"
          :mirror-left-column="mirrorLeftColumn"
          :info-centered="infoCentered"
          :auto-jump="autoJump"
          @update:view="setListView"
          @update:two-per-row="twoPerRow = $event"
          @update:mirror-left-column="mirrorLeftColumn = $event"
          @update:info-centered="infoCentered = $event"
          @update:auto-jump="autoJump = $event"
        />
      </template>
    </LibraryToolbar>

    <q-separator class="library-separator" />

    <div class="sources-page__body">
      <!-- FILTERS -->
      <LibraryFilterSection
        v-model:expanded="filtersExpanded"
        :summary="filterSummaryCompact"
        searchable
        :search="search"
        :search-open="searchOpen"
        :search-types="['source']"
        :search-placeholder="$t('knowledge.sources.search')"
        @update:search="search = $event"
        @update:search-open="searchOpen = $event"
        @search-enter="openFirstResult"
      >
        <LibraryFilterToolbar
          :sort-options="sortOptions"
          :sort="sortKey"
          default-sort="createdAt"
          :sort-direction="sortDirection"
          :sort-direction-disabled="sortKey === 'manual'"
          @update:sort="sortKey = $event"
          @update:sort-direction="sortDirection = $event"
          @reset="resetSourceFilters"
        >
          <template #filters>
            <q-select
              v-model="selectedCategory"
              class="filter source-filter-select"
              dense outlined
              clearable
              emit-value
              map-options
              :options="categoryFilterOptions"
              :label="$t('knowledge.sources.category')"
              options-dense
            />
          </template>

        </LibraryFilterToolbar>

      </LibraryFilterSection>

      <LibraryPageLayout
        v-model="sourceTreeSelection"
        v-model:expanded="sourceTreeExpanded"
        v-model:section="sourceTreeSection"
        :sections="sourceTreeSections"
        :stack-on-mobile="true"
        :tree-border="false"
        :resizable="$q.screen.gt.sm"
        :tree-width="treeWidth"
        tree-max-height="none"
        tree-padding="8px"
        :gap="16"
        :tree-add-label="$t('knowledge.sources.add')"
        class="q-mt-sm sources-page__layout"
        :class="{ 'sources-page__body--resizing': resizing }"
        @update:model-value="setSourceTreeSelection"
        @tree-add="showAddMenu = !showAddMenu"
      >

        <template #tree-add-menu>
<q-menu
          v-model="showAddMenu"
          no-parent-event
          anchor="bottom right"
          self="top right"
          :offset="[0, 8]"
          @before-show="resetNewSource"
        >
          <q-card
            class="source-add-menu"
            flat
            @keydown.enter="handleNewSourceEnter"
          >
            <q-card-section class="q-pb-none">
              <div class="text-subtitle1 text-weight-medium">
                {{ $t('knowledge.sources.newSource') }}
              </div>
            </q-card-section>

            <q-card-section class="q-gutter-sm">
              <BtnTabs
                :model-value="newSource.storage"
                :options="storageOptions"
                spread
                class="q-mb-sm"
                @update:model-value="onNewStorageChange"
              />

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

              <template v-if="newSource.storage === 'online'">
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
                  v-model="newSource.provider"
                  :options="providerOptions"
                  emit-value
                  map-options
                  :label="$t('knowledge.sources.provider')"
                  class="q-mb-sm"
                />
              </template>

              <q-input
                v-else
                v-model="newSource.localPath"
                outlined dense
                :label="$t('knowledge.sources.localPath')"
                :hint="$t('knowledge.sources.localPathHint')"
                :error="newLocalPathError"
                :error-message="$t('knowledge.sources.localPathInvalid')"
                @update:model-value="onNewLocalPathChange"
              >
                <template #prepend>
                  <q-icon name="mdi-folder-outline" />
                </template>
              </q-input>

              <QSelectWrapper
                v-model="newSource.kind"
                :options="kindOptions"
                emit-value
                map-options
                :label="$t('knowledge.sources.kind')"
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
        </template>
        <template #resizer>
          <div
            class="library-tree-resizer"
            role="separator"
            aria-orientation="vertical"
            :aria-label="$t('libraryInfo.resizeTree')"
            :aria-valuemin="widthMin"
            :aria-valuemax="widthMax"
            :aria-valuenow="treeWidth"
            tabindex="0"
            @pointerdown="startResize"
            @keydown.left.prevent="nudgeResize(-16)"
            @keydown.right.prevent="nudgeResize(16)"
            @dblclick="resetResize"
          >
            <q-separator vertical />
          </div>
        </template>
          <!-- Quellenliste (Suche + Kategorie-Filter + Sortierung) -->
          <LibraryListWrapper
            v-if="filteredSources.length"
            ref="sourceListRef"
            class="text-left sources-page__list"
            :items="visibleSources"
            item-key="id"
            :view="listView"
            :two-per-row="twoPerRow"
            :mirror-left-column="mirrorLeftColumn"
            :info-centered="infoCentered"
          >
            <template #row="{ item: source, mirror, index }">
          <!-- Quelle -->
          <LibraryRowWrapper
            :index="index"
            :mirror="mirror"
            :clickable="!linkOnlyByButton"
            :data-source-id="source.id"
            @click="openSourceLink(source)"
          >
            <ThumbnailWrapper
              :src="sourceThumbnailUrl(source)"
              :alt="source.name"
              :item-key="source.id"
              :load-full="() => loadSourceFullImage(source)"
            />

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
                class="source-description library-row-extra"
              >
                {{ source.description }}
              </q-item-label>

              <q-item-label caption class="ellipsis source-url library-row-extra">{{ sourceLocation(source) }}</q-item-label>
            </q-item-section>

            <q-item-section side top>
              <div class="source-item-side">
                <span
                  v-if="sortKey === 'createdAt'"
                  class="source-date"
                >
                  {{ formatDate(source.createdAt) }}
                </span>

                <FileLinkMiniTabs
                  v-if="fileLinkForSource(source)"
                  :link="fileLinkForSource(source)"
                  active-store="source"
                  :active-asset-id="source.id"
                  :active-asset-key="source.assetKey || ''"
                  @open="openSourceFileLinkAsset(source, $event)"
                />

                <div class="row q-gutter-xs">
                  <q-btn
                    v-if="linkOnlyByButton && !isLocalSource(source)"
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
                            <q-icon name="mdi-pencil-outline" />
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
                            <q-icon name="mdi-delete-outline" color="negative" />
                          </q-item-section>
                          <q-item-section>
                            {{ $t('knowledge.sources.delete') }}
                          </q-item-section>
                        </q-item>
                      </q-list>
                    </QMenuWrapper>
                  </BtnWrapper>
                </div>
              </div>
            </q-item-section>
          </LibraryRowWrapper>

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

            <template #sentinel>
              <div
                ref="sourceListSentinel"
                class="library-list-sentinel"
                aria-hidden="true"
              />
            </template>
          </LibraryListWrapper>

          <!-- Keine Treffer -->
          <div
            v-else-if="search.trim() || selectedCategory || selectedKind || selectedProvider || selectedStorage"
            class="q-mt-md q-pa-lg text-grey-6"
          >
            {{ $t('knowledge.sources.noResults') }}
          </div>

          <!-- Leerzustand -->
          <div v-else class="q-mt-md q-pa-lg text-grey-6">
            {{ $t('knowledge.sources.empty') }}
          </div>
      </LibraryPageLayout>
    </div>
  </wrapper-card>

  <!-- Quelle bearbeiten -->
  <q-dialog v-model="showEditor">
    <q-card
      class="source-dialog"
      @keydown.enter="handleEditSourceEnter"
    >
      <q-card-section class="q-pb-none">
        <div class="text-h6">
          {{ $t('knowledge.sources.editorEdit') }}
        </div>
      </q-card-section>

      <q-card-section class="q-gutter-md">
        <BtnTabs
          :model-value="form.storage"
          :options="storageOptions"
          spread
          @update:model-value="onFormStorageChange"
        />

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

        <template v-if="form.storage === 'online'">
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
            v-model="form.provider"
            :options="providerOptions"
            emit-value
            map-options
            :label="$t('knowledge.sources.provider')"
            class="q-mb-sm"
          />
        </template>

        <q-input
          v-else
          v-model="form.localPath"
          outlined dense
          :label="$t('knowledge.sources.localPath')"
          :hint="$t('knowledge.sources.localPathHint')"
          :error="localPathError"
          :error-message="$t('knowledge.sources.localPathInvalid')"
          @update:model-value="onFormLocalPathChange"
        >
          <template #prepend>
            <q-icon name="mdi-folder-outline" />
          </template>
        </q-input>

        <QSelectWrapper
          v-model="form.kind"
          :options="kindOptions"
          emit-value
          map-options
          :label="$t('knowledge.sources.kind')"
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
import {computed, nextTick, onMounted, reactive, ref, watch} from 'vue'
import {useQuasar} from 'quasar'
import {storeToRefs} from 'pinia'
import {useI18n} from 'vue-i18n'

import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import LibraryFilterSection from '@/components/library/LibraryFilterSection.vue'
import LibraryFilterToolbar from '@/components/library/LibraryFilterToolbar.vue'
import ThumbnailWrapper from '@/components/library/ThumbnailWrapper.vue'
import LibraryPageLayout from '@/components/library/LibraryPageLayout.vue'
import LibraryListWrapper from '@/components/library/LibraryListWrapper.vue'
import LibraryRowWrapper from '@/components/library/LibraryRowWrapper.vue'
import LibraryMoreActionsMenu from '@/components/library/LibraryMoreActionsMenu.vue'
import LibraryToolbar from '@/components/library/LibraryToolbar.vue'
import LibraryViewMenu from '@/components/library/LibraryViewMenu.vue'
import FileLinkMiniTabs from '@/components/library/FileLinkMiniTabs.vue'
import BtnTabs from '@/components/button/BtnTabs.vue'
import BtnWrapper from '@/components/button/BtnWrapper.vue'
import OfflineFilesButton from '@/components/localFiles/OfflineFilesButton.vue'
import QMenuWrapper from '@/components/general/QMenuWrapper.vue'
import QSelectWrapper from '@/components/general/QSelectWrapper.vue'
import SourcesSettingsButton from '@/components/sources/SourcesSettingsButton.vue'

import {
  SOURCE_KIND_VALUES,
  SOURCE_PROVIDER_VALUES,
  detectSourceLink,
  isLocalSource,
  normalizeSourceUrl,
  suggestSourceKindForLocalPath,
  useStoreSources
} from '@/stores/sources/storeSources'
import {useStoreConfig} from '@/stores/storeConfig'
import {useStoreFileLinks} from '@/stores/files/storeFileLinks'
import {useFileLinkActions} from '@/composables/useFileLinkActions'
import {submitOnEnter} from '@/utils/enterSubmit'
import {isSkillTag, skillIdFromTag} from '@/services/skilltree/skillSources'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {buildSkillTreeCatalog} from '@/data/skilltree/catalog'
import {useMusicPlayer} from '@/composables/useMusicPlayer'
import {useVideoMiniPlayer} from '@/composables/useVideoMiniPlayer'
import {useLibraryTreeResize} from '@/composables/useLibraryTreeResize'
import {useProgressiveList} from '@/composables/useProgressiveList'
import {useViewportFitPage} from '@/composables/useViewportFitPage'
import {
  createLibraryTreeSections,
  treeContainsNode
} from '@/utils/libraryTreeSections'
import {cssEscape, scrollLibraryListToTop, scrollLibraryRowIntoView} from '@/utils/libraryFocus'
import {
  extractYouTubeId,
  extractYouTubeStartTime,
  loadYouTubeFullThumbnail,
  normalizeYouTubeStartTime,
  withYouTubeStartTime,
  youtubeThumbnailUrl,
  youtubeWatchUrl
} from '@/utils/youtube'

// VARIABLES
// store
const $q = useQuasar()
const {pageRef, pageStyle} = useViewportFitPage()
const store = useStoreSources()
const {sources} = storeToRefs(store)
const configStore = useStoreConfig()

// Ziehbare Trennlinie zwischen Quellen-Baum und Liste (pro Gerät gespeichert).
const {
  treeWidth,
  widthMin,
  widthMax,
  resizing,
  startResize,
  nudgeResize,
  resetResize
} = useLibraryTreeResize({
  widthKey: 'sourcesLibraryFolderWidth',
  wideWidthKey: 'sourcesLibraryWideWidth',
  wideSettingKey: 'sourcesLibraryWide'
})

const isWide = computed({
  get: () => configStore.settings.sourcesLibraryWide === true,
  set: value => {
    configStore.settings.sourcesLibraryWide = value === true
    configStore.saveStore?.()
  }
})

function toggleWidth() {
  isWide.value = !isWide.value
}

// Listen-Ansicht (Standard = mit Tag-Zeile, Kompakt = ohne), pro Gerät.
const listView = computed(
  () => configStore.settings.libraryListView === 'compact' ? 'compact' : 'standard'
)

function setListView(value) {
  configStore.settings.libraryListView = value === 'compact' ? 'compact' : 'standard'
  configStore.saveStore?.()
}

// Ansichts-Menü: 2 pro Zeile, Spiegelung, Info-Ausrichtung (gerätespezifisch).
const twoPerRow = computed({
  get: () => configStore.settings.libraryListTwoPerRow === true,
  set: value => {
    configStore.settings.libraryListTwoPerRow = value === true
    configStore.saveStore?.()
  }
})

const mirrorLeftColumn = computed({
  get: () => configStore.settings.libraryListMirrorLeftColumn === true,
  set: value => {
    configStore.settings.libraryListMirrorLeftColumn = value === true
    configStore.saveStore?.()
  }
})



const infoCentered = computed({
  get: () => configStore.settings.libraryListInfoAlign === 'center',
  set: value => {
    configStore.settings.libraryListInfoAlign = value === true ? 'center' : 'top'
    configStore.saveStore?.()
  }
})

const autoJump = computed({
  get: () => configStore.settings.libraryListAutoJump === true,
  set: value => {
    configStore.settings.libraryListAutoJump = value === true
    configStore.saveStore?.()
  }
})
const fileLinks = useStoreFileLinks()
const {
  openMiniPlayer,
  isOpen: miniPlayerOpen,
  activeVideo: miniPlayerVideo
} = useVideoMiniPlayer()
const {
  currentTrack,
  isPlayerVisible,
  isPlaying
} = useMusicPlayer()
const {openFileLinkAsset: launchFileLinkAsset} = useFileLinkActions()
const sourceListRef = ref(null)

// Skill-Namen für die `skill:<nodeId>`-Chips (lazy über den Skilltree-Store).
const skillTreeStore = useSkillTreeStore()
const skillTreeSettings = useSkillTreeSettingsStore()
const skillLabels = ref(new Map())

// i18n
const {t} = useI18n()

// search
const search = ref('')
const searchOpen = ref(false)

// filters
const filtersExpanded = computed({
  get: () => configStore.settings.sourcesFiltersExpanded !== false,
  set: value => {
    configStore.settings.sourcesFiltersExpanded = Boolean(value)
  }
})
const selectedStorage = ref('')
const selectedKind = ref('')
const selectedProvider = ref('')
const selectedCategory = ref(null)
const sortKey = ref('createdAt')
const sortDirection = ref('desc')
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
  storage: 'online',
  url: '',
  localPath: '',
  kind: 'page',
  provider: 'web',
  externalId: '',
  category: ''
})
const newSource = reactive({
  name: '',
  description: '',
  storage: 'online',
  url: '',
  localPath: '',
  kind: 'page',
  provider: 'web',
  externalId: '',
  category: ''
})
const nameError = ref(false)
const urlError = ref(false)
const localPathError = ref(false)
const newNameError = ref(false)
const newUrlError = ref(false)
const newLocalPathError = ref(false)
// Freitext, der im q-select getippt, aber noch nicht mit Enter bestätigt
// wurde – wird beim Speichern als Kategorie übernommen.
const newCategoryInput = ref('')
const formCategoryInput = ref('')

// CONSTANTS
const UNCATEGORIZED = '__uncategorized__'

// COMPUTED
const sortOptions = computed(() => [
  {label: t('knowledge.sources.sortName'), value: 'name'},
  {label: t('knowledge.sources.sortCreatedAt'), value: 'createdAt'},
  {label: t('knowledge.sources.sortLastUsed'), value: 'lastUsedAt'},
  {label: t('knowledge.sources.sortCategory'), value: 'category'},
  {label: t('knowledge.sources.sortManual'), value: 'manual'}
])

const filterSummaryCompact = computed(() => {
  const parts = []

  if (search.value.trim()) {
    parts.push(`"${search.value.trim()}"`)
  }

  if (selectedStorage.value) {
    parts.push(
      selectedStorage.value === 'local'
        ? t('knowledge.sources.storageLocal')
        : t('knowledge.sources.storageOnline')
    )
  }

  if (selectedKind.value) {
    parts.push(kindLabel(selectedKind.value))
  }

  if (selectedProvider.value) {
    parts.push(providerLabel(selectedProvider.value))
  }

  if (selectedCategory.value) {
    parts.push(
      selectedCategory.value === UNCATEGORIZED
        ? t('knowledge.sources.uncategorized')
        : selectedCategory.value
    )
  }

  if (sortKey.value !== 'createdAt') {
    const option = sortOptions.value.find(item => item.value === sortKey.value)
    if (option) {
      parts.push(option.label)
    }
  }

  return parts.length > 0 ? parts.join(' · ') : t('libraryFilter.all')
})

const kindOptions = computed(() =>
  SOURCE_KIND_VALUES.map(value => ({
    value,
    label: kindLabel(value)
  }))
)

const storageOptions = computed(() => [
  {label: t('knowledge.sources.storageOnline'), value: 'online'},
  {label: t('knowledge.sources.storageLocal'), value: 'local'}
])

const providerOptions = computed(() =>
  SOURCE_PROVIDER_VALUES
    .filter(value => value !== 'local')
    .map(value => ({
      value,
      label: providerLabel(value)
    }))
)

function kindLabel(value) {
  return t(`knowledge.sources.kinds.${value}`)
}

function providerLabel(value) {
  return t(`knowledge.sources.providers.${value || 'web'}`)
}

function providerIcon(value) {
  return {
    youtube: 'mdi-youtube',
    web: 'mdi-web',
    local: 'mdi-folder-outline'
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

  return sources.value.filter(source => {
    const haystack = [
      source.name,
      source.url,
      source.localPath,
      source.category
    ].filter(Boolean).join(' ').toLowerCase()

    return haystack.includes(query)
  })
})

function sourceLocation(source) {
  return isLocalSource(source)
    ? (source.localPath || '')
    : (source.url || '')
}

function sourceStorage(source) {
  return isLocalSource(source) ? 'local' : 'online'
}

const categoryFilterOptions = computed(() => {
  const counts = new Map()
  let uncategorized = 0
  const storageKey = selectedStorage.value
  const kindKey = selectedKind.value
  const providerKey = selectedProvider.value

  for (const source of searchedSources.value) {
    if (storageKey && sourceStorage(source) !== storageKey) continue
    if (kindKey && (source.kind || 'page') !== kindKey) continue
    if (providerKey && (source.provider || 'web') !== providerKey) continue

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
const sourceTreeExpanded = ref(['all', 'local', 'online'])
const sourceTreeSection = ref('all')

function sortByList(values, a, b) {
  const diff = values.indexOf(a) - values.indexOf(b)
  return diff !== 0 ? diff : String(a).localeCompare(String(b))
}

function buildSourceTreeRoot(list, {storage, rootId, label}) {
  const byKind = new Map()

  for (const source of list) {
    const kind = source.kind || 'page'
    const provider = storage === 'online'
      ? (source.provider || 'web')
      : 'local'
    const categoryKey = source.category
      ? source.category.toLowerCase()
      : UNCATEGORIZED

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
              id: storage === 'online'
                ? `online|category|${kind}|${provider}|${encodeURIComponent(categoryKey)}`
                : `local|category|${kind}|${encodeURIComponent(categoryKey)}`,
              label: entry.label,
              count: entry.count,
              children: []
            }))

          const providerCount = categories.reduce(
            (sum, entry) => sum + entry.count,
            0
          )
          kindCount += providerCount

          return {
            id: storage === 'online'
              ? `online|provider|${kind}|${provider}`
              : `local|provider|${kind}`,
            label: providerLabel(provider),
            count: providerCount,
            children: categories
          }
        })

      return {
        id: `${storage}|kind|${kind}`,
        label: kindLabel(kind),
        count: kindCount,
        children: storage === 'online'
          ? providers
          : (providers[0]?.children || [])
      }
    })

  return {
    id: rootId,
    label,
    count: list.length,
    children: kinds
  }
}

const localSources = computed(
  () => searchedSources.value.filter(source => isLocalSource(source))
)
const onlineSources = computed(
  () => searchedSources.value.filter(source => !isLocalSource(source))
)

const localTreeRoot = computed(() => buildSourceTreeRoot(
  localSources.value,
  {
    storage: 'local',
    rootId: 'local',
    label: t('knowledge.sources.localSources')
  }
))

const onlineTreeRoot = computed(() => buildSourceTreeRoot(
  onlineSources.value,
  {
    storage: 'online',
    rootId: 'online',
    label: t('knowledge.sources.onlineSources')
  }
))

const sourceTreeSections = computed(() => createLibraryTreeSections({
  localRoot: localTreeRoot.value,
  onlineRoot: onlineTreeRoot.value,
  allCount: searchedSources.value.length,
  labels: {
    all: 'Alle',
    local: 'Lokal',
    online: 'Online',
    allRoot: t('knowledge.sources.allSources')
  }
}))

function setSourceTreeSelection(id) {
  sourceTreeSelection.value = id

  if (['all', 'local', 'online'].includes(id)) {
    selectedStorage.value = id === 'all' ? '' : id
    selectedKind.value = ''
    selectedProvider.value = ''
    selectedCategory.value = null
    return
  }

  const parts = String(id).split('|')
  const storage = parts[0] === 'local' ? 'local' : 'online'
  const level = parts[1] || ''

  selectedStorage.value = storage
  selectedKind.value = parts[2] || ''
  selectedProvider.value = ''
  selectedCategory.value = null

  if (level === 'kind') {
    return
  }

  if (level === 'provider') {
    selectedProvider.value = parts[3] || ''
    return
  }

  if (level !== 'category') {
    return
  }

  let provider = ''
  let rawCategory

  if (storage === 'online') {
    provider = parts[3] || ''
    rawCategory = parts[4] || ''
  } else {
    rawCategory = parts[3] || ''
  }

  selectedProvider.value = provider

  const decoded = decodeURIComponent(rawCategory || UNCATEGORIZED)

  if (decoded === UNCATEGORIZED) {
    selectedCategory.value = UNCATEGORIZED
    return
  }

  const match = searchedSources.value.find(source =>
    sourceStorage(source) === storage &&
    source.category &&
    source.category.toLowerCase() === decoded
  )
  selectedCategory.value = match?.category || decoded
}

const filteredSources = computed(() => {
  const storageKey = selectedStorage.value
  const kindKey = selectedKind.value
  const providerKey = selectedProvider.value
  const isUncategorized = selectedCategory.value === UNCATEGORIZED
  const categoryKey = selectedCategory.value?.toLowerCase()

  const list = searchedSources.value.filter(source => {
    if (storageKey && sourceStorage(source) !== storageKey) return false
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

const {
  visibleItems: visibleSources,
  sentinelRef: sourceListSentinel,
  ensureItem: ensureVisibleSource
} = useProgressiveList(filteredSources, {chunkSize: 35})

// region PLAYER-FOKUS

const activePlayerAudioTrack = computed(() => {
  if (!currentTrack.value || !(isPlayerVisible.value || isPlaying.value)) {
    return null
  }

  return currentTrack.value
})

let sourceFocusReady = false

function sourceMatchesYoutube(source, youtubeId) {
  if (!youtubeId || isLocalSource(source)) {
    return false
  }

  return String(source.externalId || '') === youtubeId ||
    extractYouTubeId(source.url) === youtubeId
}

function resolveActiveSource() {
  if (miniPlayerOpen.value && miniPlayerVideo.value) {
    const video = miniPlayerVideo.value
    const ids = [video.id, video.sourceId].filter(Boolean).map(String)
    const youtubeId = video.youtubeId || extractYouTubeId(video.url || '')
    const match = sources.value.find(source => ids.includes(String(source.id))) ??
      (youtubeId
        ? sources.value.find(source => sourceMatchesYoutube(source, youtubeId))
        : null)

    if (match) {
      return match
    }
  }

  const audio = activePlayerAudioTrack.value

  if (!audio) {
    return null
  }

  const ids = [audio.id, audio.sourceId].filter(Boolean).map(String)

  return sources.value.find(source => ids.includes(String(source.id))) ?? null
}

function sourceSectionNodes(sectionId) {
  return sourceTreeSections.value.find(section => section.id === sectionId)?.nodes || []
}

function sourceSectionHasNode(sectionId, nodeId) {
  return treeContainsNode(sourceSectionNodes(sectionId), nodeId)
}

function sourceTreeCandidates(source) {
  const storage = sourceStorage(source)
  const kind = source.kind || 'page'
  const provider = storage === 'online'
    ? (source.provider || 'web')
    : 'local'
  const categoryKey = source.category
    ? source.category.toLowerCase()
    : UNCATEGORIZED
  const categoryId = storage === 'online'
    ? `online|category|${kind}|${provider}|${encodeURIComponent(categoryKey)}`
    : `local|category|${kind}|${encodeURIComponent(categoryKey)}`
  const providerId = storage === 'online'
    ? `online|provider|${kind}|${provider}`
    : `local|provider|${kind}`
  const kindId = `${storage}|kind|${kind}`

  return storage === 'online'
    ? [categoryId, providerId, kindId, 'online']
    : [categoryId, kindId, 'local']
}

async function selectSourceTreeForSource(source) {
  const candidates = sourceTreeCandidates(source)
  let section = sourceTreeSection.value

  if (!['all', 'local', 'online'].includes(section)) {
    section = 'all'
  }

  let nodeId = candidates.find(candidate =>
    sourceSectionHasNode(section, candidate)
  )

  if (!nodeId) {
    section = sourceStorage(source)
    nodeId = candidates.find(candidate =>
      sourceSectionHasNode(section, candidate)
    )
  }

  if (!nodeId) {
    section = 'all'
    nodeId = candidates.find(candidate =>
      sourceSectionHasNode(section, candidate)
    ) || (sourceSectionHasNode('all', 'all') ? 'all' : '')
  }

  if (!nodeId) {
    return false
  }

  const storage = sourceStorage(source)
  const kind = source.kind || 'page'
  const provider = storage === 'online'
    ? (source.provider || 'web')
    : 'local'
  const expanded = new Set(sourceTreeExpanded.value)

  expanded.add('all')
  expanded.add('local')
  expanded.add('online')
  expanded.add(`${storage}|kind|${kind}`)

  if (storage === 'online') {
    expanded.add(`online|provider|${kind}|${provider}`)
  }

  sourceTreeExpanded.value = [...expanded]
  sourceTreeSection.value = section
  await nextTick()
  setSourceTreeSelection(nodeId)
  await nextTick()
  return true
}

async function scrollSourceRow(sourceId) {
  if (!autoJumpEnabled()) {
    return scrollSourceListToTop()
  }

  await nextTick()
  ensureVisibleSource(item => item.id === sourceId)
  await nextTick()

  const list = sourceListRef.value?.$el ?? sourceListRef.value
  const row = list?.querySelector?.(
    `[data-source-id="${cssEscape(sourceId)}"]`
  )

  return scrollLibraryRowIntoView(row)
}

function autoJumpEnabled() {
  return configStore.settings.libraryListAutoJump === true
}

async function scrollSourceListToTop() {
  await nextTick()
  return scrollLibraryListToTop(sourceListRef.value)
}

async function focusActiveSourcePlayer({entry = false} = {}) {
  if (!autoJumpEnabled()) {
    return scrollSourceListToTop()
  }

  const source = resolveActiveSource()

  if (!source) {
    return false
  }

  if (entry) {
    await selectSourceTreeForSource(source)
    return scrollSourceRow(source.id)
  }

  if (!filteredSources.value.some(item => item.id === source.id)) {
    return false
  }

  return scrollSourceRow(source.id)
}

// Bereits offene Seite: Filter-/Baum-/Sortierwechsel springen nur, wenn
// die aktive Player-Quelle in der aktuellen Ansicht sichtbar ist.
watch(
  () => [
    search.value,
    selectedStorage.value,
    selectedKind.value,
    selectedProvider.value,
    selectedCategory.value,
    sortKey.value,
    sortDirection.value,
    sourceTreeSelection.value,
    sourceTreeSection.value,
    configStore.settings.libraryListAutoJump
  ],
  async () => {
    if (!sourceFocusReady) {
      return
    }

    await nextTick()
    await focusActiveSourcePlayer({entry: false})
  }
)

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

  return sortDirection.value === 'desc' ? -primary : primary
}

function resetSourceFilters() {
  search.value = ''
  searchOpen.value = false
  selectedStorage.value = ''
  selectedKind.value = ''
  selectedProvider.value = ''
  selectedCategory.value = null
  sourceTreeSelection.value = 'all'
  sourceTreeSection.value = 'all'
  sortKey.value = 'createdAt'
  sortDirection.value = 'desc'

  if (!autoJumpEnabled()) {
    void scrollSourceListToTop()
  }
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
  if (target.storage === 'local') {
    return
  }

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

function applyLocalPathDetection(target, value) {
  if (target.storage !== 'local') {
    return
  }

  const suggested = suggestSourceKindForLocalPath(value)

  if (!target.kind || target.kind === 'page') {
    target.kind = suggested
  }
}

function onNewLocalPathChange(value) {
  newLocalPathError.value = false
  applyLocalPathDetection(newSource, value)
}

function onFormLocalPathChange(value) {
  localPathError.value = false
  applyLocalPathDetection(form, value)
}

function applyStorageChange(target, storage) {
  target.storage = storage === 'local' ? 'local' : 'online'

  if (target.storage === 'local') {
    target.provider = 'local'
    target.externalId = ''
    return
  }

  if (target.provider === 'local') {
    target.provider = 'web'
  }

  applyDetectedLink(target, target.url)
}

function onNewStorageChange(storage) {
  newUrlError.value = false
  newLocalPathError.value = false
  applyStorageChange(newSource, storage)
  applyLocalPathDetection(newSource, newSource.localPath)
}

function onFormStorageChange(storage) {
  urlError.value = false
  localPathError.value = false
  applyStorageChange(form, storage)
  applyLocalPathDetection(form, form.localPath)
}

function resetNewSource() {
  newSource.name = ''
  newSource.description = ''
  newSource.storage = 'online'
  newSource.url = ''
  newSource.localPath = ''
  newSource.kind = 'page'
  newSource.provider = 'web'
  newSource.externalId = ''
  newSource.category = ''
  newCategoryInput.value = ''
  newNameError.value = false
  newUrlError.value = false
  newLocalPathError.value = false
}

function isValidHttpUrl(value) {
  try {
    const url = new URL(normalizeSourceUrl(value))

    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

function isValidLocalPath(value) {
  return String(value || '').trim().length > 0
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
  const isLocal = newSource.storage === 'local'

  newNameError.value = !newSource.name.trim()
  newUrlError.value = !isLocal && !isValidHttpUrl(newSource.url)
  newLocalPathError.value = isLocal && !isValidLocalPath(newSource.localPath)

  if (newNameError.value || newUrlError.value || newLocalPathError.value) {
    return
  }

  const detected = isLocal
    ? {provider: 'local', externalId: ''}
    : detectSourceLink(newSource.url)

  store.addSource({
    name: newSource.name,
    description: newSource.description,
    storage: isLocal ? 'local' : 'online',
    url: isLocal ? '' : newSource.url,
    localPath: isLocal ? newSource.localPath : '',
    kind: newSource.kind,
    provider: isLocal ? 'local' : (newSource.provider || detected.provider),
    externalId: isLocal ? '' : (newSource.externalId || detected.externalId),
    libraryMeta: {
      startTime: isLocal ? 0 : (detected.startTime || 0)
    },
    // Noch nicht mit Enter bestätigten Freitext mitnehmen.
    category: resolveCategory(newSource.category || newCategoryInput.value)
  })

  // Neue Quelle sichtbar machen: aktive Suche/Filter lösen.
  search.value = ''
  selectedStorage.value = ''
  selectedKind.value = ''
  selectedProvider.value = ''
  selectedCategory.value = null
  sourceTreeSelection.value = 'all'
  sourceTreeSection.value = 'all'
  resetNewSource()
  showAddMenu.value = false

  if (!autoJumpEnabled()) {
    void scrollSourceListToTop()
  }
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
    skillTreeOrder: skillTreeSettings.skillTreeOrder ?? [],
    removedSeedTrees: skillTreeSettings.removedSeedTrees ?? [],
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

function handleNewSourceEnter(event) {
  submitOnEnter(event, createSource)
}

function handleEditSourceEnter(event) {
  submitOnEnter(event, saveSource)
}

function openEditDialog(source) {
  const isLocal = isLocalSource(source)
  const detected = isLocal
    ? {provider: 'local', externalId: '', suggestedKind: 'doc'}
    : detectSourceLink(source.url)

  editingSource.value = source
  form.name = source.name
  form.description = source.description
  form.storage = isLocal ? 'local' : 'online'
  const editStartTime = normalizeYouTubeStartTime(source.libraryMeta?.startTime) ||
    extractYouTubeStartTime(source.url)
  form.url = isLocal
    ? ''
    : withYouTubeStartTime(source.url || '', editStartTime)
  form.localPath = source.localPath || ''
  form.kind = source.kind || detected.suggestedKind
  form.provider = isLocal ? 'local' : (source.provider || detected.provider)
  form.externalId = isLocal ? '' : (source.externalId ?? detected.externalId)
  form.category = source.category || ''
  formCategoryInput.value = ''
  nameError.value = false
  urlError.value = false
  localPathError.value = false
  showEditor.value = true
}

function saveSource() {
  const isLocal = form.storage === 'local'

  nameError.value = !form.name.trim()
  urlError.value = !isLocal && !isValidHttpUrl(form.url)
  localPathError.value = isLocal && !isValidLocalPath(form.localPath)

  if (nameError.value || urlError.value || localPathError.value) {
    return
  }

  const detected = isLocal
    ? {provider: 'local', externalId: '', startTime: 0}
    : detectSourceLink(form.url)
  const existing = store.getSource(editingSource.value?.id) ??
    editingSource.value

  store.updateSource({
    ...(existing ?? {}),
    name: form.name,
    description: form.description,
    storage: isLocal ? 'local' : 'online',
    url: isLocal ? '' : form.url,
    localPath: isLocal ? form.localPath : '',
    kind: form.kind,
    provider: isLocal ? 'local' : (form.provider || detected.provider),
    externalId: isLocal ? '' : (form.externalId || detected.externalId),
    libraryMeta: {
      ...(existing?.libraryMeta || {}),
      startTime: isLocal ? 0 : (detected.startTime || 0)
    },
    // Noch nicht mit Enter bestätigten Freitext mitnehmen.
    category: resolveCategory(form.category || formCategoryInput.value)
  })

  formCategoryInput.value = ''
  showEditor.value = false
}

function sourceYoutubeId(source) {
  if (isLocalSource(source)) {
    return ''
  }

  return extractYouTubeId(source.externalId) ||
    extractYouTubeId(source.url)
}

function sourceThumbnailUrl(source) {
  return youtubeThumbnailUrl(sourceYoutubeId(source), 'mq')
}

async function loadSourceFullImage(source) {
  const youtubeId = sourceYoutubeId(source)

  return youtubeId
    ? loadYouTubeFullThumbnail(youtubeId)
    : ''
}

function youTubeVideoForSource(source) {
  if (isLocalSource(source)) {
    return null
  }

  const youtubeId = extractYouTubeId(source.externalId) ||
    extractYouTubeId(source.url)

  if (!youtubeId) {
    return null
  }

  const startTime = normalizeYouTubeStartTime(source.libraryMeta?.startTime) ||
    extractYouTubeStartTime(source.url)
  const rawUrl = source.url || youtubeWatchUrl(youtubeId, startTime)

  return {
    id: source.id,
    name: source.name,
    youtubeId,
    url: withYouTubeStartTime(rawUrl, startTime),
    startTime
  }
}

// Listeneintrag: YouTube-Videos starten im globalen Mini-Player (wie in der
// Video Library), alles andere öffnet extern im neuen Tab.
function openSourceLink(source) {
  if (!source) {
    return
  }

  if (isLocalSource(source)) {
    store.markSourceUsed(source.id)
    return
  }

  if (!source.url) {
    return
  }

  store.markSourceUsed(source.id)

  const video = youTubeVideoForSource(source)

  if (video && openMiniPlayer(video, {autoplay: true})) {
    return
  }

  window.open(source.url, '_blank', 'noopener,noreferrer')
}

function fileLinkForSource(source) {
  return fileLinks.linksForAsset('source', source?.id, source?.assetKey)[0] ?? null
}

function openSourceFileLinkAsset(source, entry) {
  if (entry?.active && entry.store === 'source') {
    openSourceLink(source)
    return
  }

  launchFileLinkAsset(entry)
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
  await nextTick()
  await focusActiveSourcePlayer({entry: true})
  sourceFocusReady = true
})
</script>

<style scoped>
.sources-page :deep(.hgc-fade-separator) {
  display: none;
}

/* Volle Kartenbreite ohne Außen-Padding: Filter, Baum und Liste laufen
   bündig bis an die Kartenränder wie in Video-/Musikbibliothek. */
.sources-page__body {
  min-width: 0;
}

/* Feste Abschnittshöhe wie die Video Library: Baum und Quellenliste
   scrollen intern statt die Seite zu verlängern; q-mt-sm bleibt als
   kleiner Abstand über der Liste erhalten. */
.sources-page__body :deep(.sources-page__layout) {
  height: 50vh;
  min-height: 280px;
}

.sources-page__body :deep(.sources-page__layout .library-layout__main) {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  overflow: hidden;
}

.sources-page__body :deep(.sources-page__layout .library-layout__tree) {
  max-height: 100%;
  overflow-y: auto;
}

.sources-page__body :deep(.sources-page__layout .sources-page__list) {
  flex: 1 1 auto;
  min-height: 0;
  max-height: none;
  overflow-y: auto;
}

/*
 * Desktop-Viewport-Fit: Karte + Seite enden oberhalb des Audio-Players;
 * Wrapper-Padding bleibt in der 100dvh-Höhe, Filter bleiben oben fix,
 * Baum/Liste füllen den Rest und scrollen intern.
 */
@media (min-width: 600px) {
  .sources-page {
    display: flex;
    flex-direction: column;
    flex-wrap: nowrap;
    align-items: center;
    justify-content: flex-start;

    height: calc(100dvh - var(--viewport-fit-top, 84px));
    min-height: 0;
    box-sizing: border-box;
    overflow: hidden;
  }

  .sources-page :deep(.wrapper-card__card) {
    display: flex;
    flex: 1 1 0;
    flex-direction: column;
    min-height: 0;
    overflow: hidden;
  }

  .sources-page__body {
    display: flex;
    flex: 1 1 0;
    flex-direction: column;
    min-height: 0;
  }

  .sources-page__body :deep(.sources-page__layout) {
    flex: 1 1 0;
    height: auto;
    min-height: 0;
  }
}

@media (max-width: 1023.98px) {
  .sources-page__body :deep(.sources-page__layout > .library-tree-resizer) {
    display: none;
  }
}

@media (max-width: 700px) {
  .sources-page__body :deep(.sources-page__layout) {
    display: flex;
    flex-direction: column;
    align-items: stretch;
  }

  .sources-page__body :deep(.sources-page__layout .library-layout__main) {
    flex: 1 1 auto;
    height: auto;
  }

  .sources-page__body :deep(.sources-page__layout .library-layout__tree) {
    flex: 0 1 auto;
    max-height: 240px;
  }
}



.source-dialog {
  width: 100%;
  max-width: 520px;
}

.source-add-menu {
  width: 360px;
  max-width: 90vw;
}

.source-filter-select {
  min-width: 170px;
  max-width: 240px;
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
  gap: 4px;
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
