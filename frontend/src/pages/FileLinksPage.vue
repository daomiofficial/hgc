<!--
  FILE-LINKS-SEITE (`/file-links`, Aliase `/filelinks`, `/links`)

  Verwaltende Übersicht über alle File Links aus `hgc-file-links`
  (`storeFileLinks`). Struktur/Optik wie die Bibliotheksseiten
  (WrapperCard + Filterzeile + LibraryPageLayout/Tree + Library-Liste).
  Öffnen läuft über `useFileLinkActions`, Details/Bearbeiten über den
  bestehenden `FileLinkDialog`, Löschen über `storeFileLinks.removeLink`
  (inkl. Grabstein/Persistenz). Keine eigenen Storage-Keys oder Migrationen.
-->
<template>
  <q-page
    ref="pageRef"
    class="file-links-page"
    :style="pageStyle"
  >
    <wrapper-card
      width="full"
      mobile-full
      class="file-links-page__card"
    >
      <wrapper-header
        :title="$t('fileLinksPage.title')"
        enable-back-button
        back-button-route-to="/home"
      >
        <template #info>
          <div class="text-body2 text-left">
            {{ $t('fileLinksPage.intro') }}
          </div>
        </template>
      </wrapper-header>

      <wrapper-text-block>
        <!-- Laden -->
        <div
          v-if="!fileLinks.loaded"
          class="file-links__state"
        >
          <q-spinner-dots color="primary" size="28px" />
          <span>{{ $t('fileLinksPage.loading') }}</span>
        </div>

        <!-- Leerzustand: noch keine File Links vorhanden -->
        <div
          v-else-if="!resolvedLinks.length"
          class="file-links__state file-links__state--empty"
        >
          <q-icon
            name="mdi-link-variant"
            size="44px"
            color="primary"
          />
          <div class="file-links__empty-title">
            {{ $t('fileLinksPage.emptyTitle') }}
          </div>
          <div class="file-links__empty-hint">
            {{ $t('fileLinksPage.emptyHint') }}
          </div>
        </div>

        <template v-else>
          <LibraryFilterSection
            v-model:expanded="filtersExpanded"
            :summary="filterSummaryCompact"
            searchable
            :search="search"
            :search-open="searchOpen"
            :search-placeholder="$t('fileLinksPage.searchPlaceholder')"
            flush
            @update:search="search = $event"
            @update:search-open="searchOpen = $event"
          >
            <LibraryFilterToolbar
              :sort-options="sortOptions"
              :sort="sortKey"
              default-sort="updatedAt"
              :sort-direction="sortDirection"
              @update:sort="sortKey = $event"
              @update:sort-direction="sortDirection = $event"
              @reset="resetFilters"
            >
              <template #filters>
                <QSelectWrapper
                  v-if="tagFilterOptions.length"
                  v-model="selectedTag"
                  class="file-links__filter-select"
                  :options="tagFilterOptions"
                  emit-value
                  map-options
                  clearable
                  :label="$t('fileLinksPage.tagFilter')"
                />
              </template>
            </LibraryFilterToolbar>
          </LibraryFilterSection>

          <LibraryPageLayout
            v-model="treeSelection"
            v-model:expanded="treeExpanded"
            :sections="treeSections"
            section="types"
            :stack-on-mobile="true"
            :tree-border="false"
            tree-width="minmax(190px, 250px)"
            tree-max-height="360px"
            tree-padding="0"
            :gap="16"
            class="q-mt-xs"
          >
            <!-- Liste der File Links -->
            <q-list
              v-if="filteredLinks.length"
              class="text-left q-mt-sm library-list"
              separator
            >
              <q-item
                v-for="link in filteredLinks"
                :key="link.id"
                clickable
                class="library-list-item file-links__row"
                @click="openLink(link)"
              >
                <q-item-section side class="file-links__icon-col">
                  <div
                    class="file-links__icon"
                    :class="{ 'file-links__icon--missing': !link.primaryAsset }"
                  >
                    <q-icon :name="linkIcon(link)" size="22px" />
                  </div>
                </q-item-section>

                <q-item-section class="file-links__main">
                  <q-item-label class="file-links__title-line">
                    <span class="file-links__title">{{ link.title }}</span>
                    <q-badge
                      v-if="link.hasMissing"
                      outline
                      color="orange-8"
                      class="file-links__missing-badge"
                    >
                      {{ $t('fileLinksPage.missingInfo', {count: link.missingCount}) }}
                    </q-badge>
                  </q-item-label>

                  <div
                    v-if="link.assets.length"
                    class="file-links__assets"
                  >
                    <span
                      v-for="asset in link.assets"
                      :key="assetKey(asset.ref)"
                      class="file-links__asset"
                      :class="{ 'file-links__asset--missing': !asset.available }"
                    >
                      <q-icon
                        :name="assetIcon(asset)"
                        size="14px"
                      />
                      <span class="file-links__asset-title">
                        {{ asset.title || asset.ref?.title || asset.ref?.id }}
                      </span>
                      <span class="file-links__asset-type">
                        {{ typeLabel(asset.ref?.store) }}
                      </span>
                      <q-tooltip>
                        {{ asset.available
                          ? $t('fileLinksPage.assetAvailable')
                          : $t('fileLinksPage.assetMissing') }}
                      </q-tooltip>
                    </span>
                  </div>

                  <q-item-label caption class="file-links__meta">
                    {{ $t('fileLinksPage.updatedAt', {date: formatDate(link.updatedAt)}) }}
                  </q-item-label>

                  <div
                    v-if="link.tags.length"
                    class="file-links__tags"
                  >
                    <q-chip
                      v-for="tag in link.tags"
                      :key="tag"
                      dense
                      outline
                      size="sm"
                      class="file-links__tag"
                    >
                      {{ tag }}
                    </q-chip>
                  </div>
                </q-item-section>

                <q-item-section side top class="file-links__side">
                  <BtnWrapper
                    icon="mdi-dots-vertical"
                    :size="28"
                    icon-size="18px"
                    :aria-label="$t('fileLinksPage.actions')"
                    @click.stop="toggleRowMenu(link.id)"
                  >
                    <q-tooltip>{{ $t('fileLinksPage.actions') }}</q-tooltip>

                    <QMenuWrapper
                      :model-value="rowMenuOpenId === link.id"
                      no-parent-event
                      anchor="bottom right"
                      self="top right"
                      @update:model-value="value => setRowMenuOpen(link.id, value)"
                    >
                      <q-list dense style="min-width: 190px">
                        <q-item
                          clickable
                          :disable="!link.primaryAsset"
                          @click.stop="openLinkFromRowMenu(link)"
                        >
                          <q-item-section avatar>
                            <q-icon name="mdi-open-in-new" />
                          </q-item-section>
                          <q-item-section>
                            {{ $t('fileLinksPage.open') }}
                          </q-item-section>
                        </q-item>

                        <q-item
                          clickable
                          @click.stop="openFileLinkDetails(link)"
                        >
                          <q-item-section avatar>
                            <q-icon name="mdi-pencil-outline" />
                          </q-item-section>
                          <q-item-section>
                            {{ $t('fileLinksPage.details') }}
                          </q-item-section>
                        </q-item>

                        <q-item
                          clickable
                          @click.stop="askDeleteLink(link)"
                        >
                          <q-item-section avatar>
                            <q-icon name="mdi-delete-outline" color="negative" />
                          </q-item-section>
                          <q-item-section>
                            {{ $t('fileLinksPage.delete') }}
                          </q-item-section>
                        </q-item>
                      </q-list>
                    </QMenuWrapper>
                  </BtnWrapper>
                </q-item-section>
              </q-item>
            </q-list>

            <!-- Filter/Suche ohne Treffer -->
            <div
              v-else
              class="file-links__state file-links__state--no-results"
            >
              <q-icon
                name="mdi-link-variant-off"
                size="32px"
              />
              <div>{{ $t('fileLinksPage.noResults') }}</div>
              <BtnWrapper
                class="q-mt-sm"
                color="primary"
                icon="mdi-filter-remove-outline"
                :label="$t('libraryFilter.resetAll')"
                @click="resetFilters"
              />
            </div>
          </LibraryPageLayout>
        </template>
      </wrapper-text-block>
    </wrapper-card>

    <!-- Bestehender Dialog für Ansicht + Bearbeiten (Titel/Assets) -->
    <FileLinkDialog
      v-model="fileLinkDialogVisible"
      :link-id="fileLinkDialogId"
      @open-asset="handleFileLinkDialogOpenAsset"
    />

    <!-- Löschen bestätigen -->
    <ConfirmDialog
      :visible="deleteDialogVisible"
      :title="$t('fileLinksPage.deleteTitle')"
      :close-label="$t('global.label.cancel')"
      :ok-label="$t('fileLinksPage.delete')"
      @update:visible="deleteDialogVisible = $event"
      @onCloseEvent="deleteDialogVisible = false"
      @onOkEvent="confirmDeleteLink"
    >
      {{ $t('fileLinksPage.deleteConfirm', {title: linkToDelete?.title || ''}) }}
    </ConfirmDialog>
  </q-page>
</template>

<script setup>
import {computed, ref, watch} from 'vue'
import {Notify} from 'quasar'
import {useI18n} from 'vue-i18n'

import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import WrapperTextBlock from '@/components/wrapper/WrapperTextBlock.vue'
import LibraryFilterSection from '@/components/library/LibraryFilterSection.vue'
import LibraryFilterToolbar from '@/components/library/LibraryFilterToolbar.vue'
import LibraryPageLayout from '@/components/library/LibraryPageLayout.vue'
import BtnWrapper from '@/components/button/BtnWrapper.vue'
import QMenuWrapper from '@/components/general/QMenuWrapper.vue'
import QSelectWrapper from '@/components/general/QSelectWrapper.vue'
import ConfirmDialog from '@/components/dialog/ConfirmDialog.vue'
import FileLinkDialog from '@/components/files/FileLinkDialog.vue'

import {useStoreFileLinks} from '@/stores/files/storeFileLinks'
import {resolveFileLink} from '@/services/files/fileLinkService'
import {useFileLinkActions} from '@/composables/useFileLinkActions'
import {useViewportFitPage} from '@/composables/useViewportFitPage'
import {assetRefKey} from '@/utils/files/fileLinks'

const {t} = useI18n()
const {pageRef, pageStyle} = useViewportFitPage()
const fileLinks = useStoreFileLinks()
const {openFileLinkAsset: launchFileLinkAsset} = useFileLinkActions()

const TYPE_STORES = ['video', 'audio', 'source', 'docs']

// Filter/Suche/Sortierung
const search = ref('')
const searchOpen = ref(false)
const filtersExpanded = ref(true)
const selectedType = ref('')
const selectedTag = ref(null)
const sortKey = ref('updatedAt')
const sortDirection = ref('desc')

// Bibliotheks-Tree (Asset-Art)
const treeSelection = ref('all')
const treeExpanded = ref(['all'])

// Zeilenmenüs + Dialoge
const rowMenuOpenId = ref('')
const fileLinkDialogVisible = ref(false)
const fileLinkDialogId = ref('')
const deleteDialogVisible = ref(false)
const linkToDelete = ref(null)

const sortOptions = computed(() => [
  {label: t('fileLinksPage.sortUpdatedAt'), value: 'updatedAt'},
  {label: t('fileLinksPage.sortTitle'), value: 'title'},
  {label: t('fileLinksPage.sortCreatedAt'), value: 'createdAt'}
])

function typeLabel(store) {
  return TYPE_STORES.includes(store)
    ? t(`fileLinksPage.types.${store}`)
    : String(store || '')
}

function assetIcon(asset) {
  const store = asset?.ref?.store
  const data = asset?.asset

  if (store === 'audio') {
    return 'mdi-music-note'
  }

  if (store === 'source') {
    return asset?.ref?.provider === 'local' || data?.storage === 'local'
      ? 'mdi-folder-outline'
      : 'mdi-link-variant'
  }

  if (store === 'docs') {
    const role = asset?.ref?.role

    if (role === 'image') {
      return 'mdi-image-outline'
    }

    if (role === 'video') {
      return 'mdi-video-outline'
    }

    return 'mdi-file-document-outline'
  }

  return 'mdi-video-outline'
}

function linkIcon(link) {
  const first = link.primaryAsset || link.assets[0]

  return first ? assetIcon(first) : 'mdi-link-variant'
}

function assetKey(ref) {
  return assetRefKey(ref)
}

function formatDate(timestamp) {
  const date = new Date(timestamp)

  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString()
}

/**
 * Löst alle Links gegen die aktuellen Asset-Stores auf (Video/Audio/Source).
 * Fehlende Assets bleiben als `available: false` sichtbar.
 */
const resolvedLinks = computed(() => fileLinks.links.map(link => {
  const resolved = resolveFileLink(link)
  const assets = resolved?.assets ?? []
  const availableAssets = assets.filter(asset => asset.available)
  const missingCount = assets.length - availableAssets.length
  const stores = [...new Set(
    assets.map(asset => asset.ref?.store).filter(store => TYPE_STORES.includes(store))
  )]
  const title = link.title ||
    availableAssets[0]?.title ||
    assets[0]?.title ||
    t('fileLinksPage.fallbackTitle')

  return {
    ...resolved,
    title,
    assets,
    availableAssets,
    missingCount,
    stores,
    hasMissing: missingCount > 0,
    primaryAsset: availableAssets[0] ?? null
  }
}))

const searchedLinks = computed(() => {
  const query = search.value.trim().toLowerCase()

  if (!query) {
    return resolvedLinks.value
  }

  return resolvedLinks.value.filter(link => {
    const haystack = [
      link.title,
      ...link.tags,
      ...link.assets.flatMap(asset => [
        asset.title,
        asset.ref?.title,
        asset.ref?.id,
        typeLabel(asset.ref?.store)
      ])
    ].filter(Boolean).join(' ').toLowerCase()

    return haystack.includes(query)
  })
})

const taggedLinks = computed(() => {
  const tag = selectedTag.value

  if (!tag) {
    return searchedLinks.value
  }

  return searchedLinks.value.filter(link => link.tags.includes(tag))
})

const typeCounts = computed(() => {
  const counts = Object.fromEntries(TYPE_STORES.map(store => [store, 0]))

  for (const link of taggedLinks.value) {
    for (const store of link.stores) {
      counts[store] += 1
    }
  }

  return counts
})

const treeSections = computed(() => [{
  id: 'types',
  label: t('fileLinksPage.allTypes'),
  hint: t('fileLinksPage.treeHint'),
  nodes: [{
    id: 'all',
    label: t('fileLinksPage.allTypes'),
    count: taggedLinks.value.length,
    children: TYPE_STORES.map(store => ({
      id: `type:${store}`,
      label: typeLabel(store),
      count: typeCounts.value[store],
      children: []
    }))
  }]
}])

watch(treeSelection, id => {
  const value = String(id || '')

  selectedType.value = value.startsWith('type:') ? value.slice(5) : ''
})

const tagFilterOptions = computed(() => {
  const tags = new Set()

  for (const link of resolvedLinks.value) {
    link.tags.forEach(tag => tags.add(tag))
  }

  return [...tags]
    .sort((a, b) => a.localeCompare(b, undefined, {sensitivity: 'base'}))
    .map(tag => ({label: tag, value: tag}))
})

const filterSummaryCompact = computed(() => {
  const parts = []

  if (search.value.trim()) {
    parts.push(`"${search.value.trim()}"`)
  }

  if (selectedType.value) {
    parts.push(typeLabel(selectedType.value))
  }

  if (selectedTag.value) {
    parts.push(selectedTag.value)
  }

  if (sortKey.value !== 'updatedAt') {
    const option = sortOptions.value.find(item => item.value === sortKey.value)

    if (option) {
      parts.push(option.label)
    }
  }

  return parts.length > 0 ? parts.join(' · ') : t('libraryFilter.all')
})

const filteredLinks = computed(() => {
  const type = selectedType.value
  const list = type
    ? taggedLinks.value.filter(link => link.stores.includes(type))
    : taggedLinks.value
  const direction = sortDirection.value === 'asc' ? 1 : -1

  return [...list].sort((a, b) => {
    if (sortKey.value === 'title') {
      return a.title.localeCompare(b.title, undefined, {sensitivity: 'base'}) * direction
    }

    const field = sortKey.value === 'createdAt' ? 'createdAt' : 'updatedAt'
    const diff = (Number(a[field]) || 0) - (Number(b[field]) || 0)

    return diff * direction
  })
})

function resetFilters() {
  search.value = ''
  searchOpen.value = false
  selectedType.value = ''
  selectedTag.value = null
  treeSelection.value = 'all'
  sortKey.value = 'updatedAt'
  sortDirection.value = 'desc'
}

// region AKTIONEN (nur bestehende Store-/Service-Pfade)

function openLink(link) {
  if (link.primaryAsset && launchFileLinkAsset(link.primaryAsset)) {
    return
  }

  openFileLinkDetails(link)
}

function toggleRowMenu(linkId) {
  rowMenuOpenId.value = rowMenuOpenId.value === linkId ? '' : linkId
}

function setRowMenuOpen(linkId, value) {
  if (value) {
    rowMenuOpenId.value = linkId
    return
  }

  if (rowMenuOpenId.value === linkId) {
    rowMenuOpenId.value = ''
  }
}

function openLinkFromRowMenu(link) {
  rowMenuOpenId.value = ''

  if (!link.primaryAsset) {
    openFileLinkDetails(link)
    return
  }

  launchFileLinkAsset(link.primaryAsset)
}

function openFileLinkDetails(link) {
  rowMenuOpenId.value = ''
  fileLinkDialogId.value = link.id
  fileLinkDialogVisible.value = true
}

function handleFileLinkDialogOpenAsset(asset) {
  fileLinkDialogVisible.value = false
  launchFileLinkAsset(asset)
}

function askDeleteLink(link) {
  rowMenuOpenId.value = ''
  linkToDelete.value = {id: link.id, title: link.title}
  deleteDialogVisible.value = true
}

async function confirmDeleteLink() {
  const target = linkToDelete.value
  deleteDialogVisible.value = false

  if (!target) {
    return
  }

  const removed = await fileLinks.removeLink(target.id)

  if (removed) {
    if (fileLinkDialogId.value === target.id) {
      fileLinkDialogVisible.value = false
    }

    Notify.create({
      type: 'positive',
      message: t('fileLinksPage.deleted', {title: target.title}),
      timeout: 1800
    })
  }

  linkToDelete.value = null
}

// endregion
</script>

<style scoped>
.file-links__filter-select {
  min-width: 170px;
  max-width: 240px;
}

.file-links__state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;

  padding: 28px 12px;

  color: var(--q-grey-7, #757575);
  font-size: 13px;
  text-align: center;
}

body.body--dark .file-links__state {
  color: var(--q-grey-5, #9e9e9e);
}

.file-links__state--empty,
.file-links__state--no-results {
  max-width: 460px;
  margin: 12px auto 0;
}

.file-links__empty-title {
  font-size: 15px;
  font-weight: 600;
}

.file-links__empty-hint {
  font-size: 12px;
  line-height: 1.45;
  opacity: 0.8;
}

.file-links__row {
  align-items: flex-start;
}

.file-links__icon-col {
  padding-right: 8px;
}

.file-links__icon {
  display: flex;
  align-items: center;
  justify-content: center;

  width: 36px;
  height: 36px;

  border-radius: 8px;

  color: var(--q-primary);
  background: color-mix(in srgb, var(--q-primary) 12%, transparent);
}

.file-links__icon--missing {
  color: var(--q-grey-7, #757575);
  background: color-mix(in srgb, currentColor 12%, transparent);
}

body.body--dark .file-links__icon--missing {
  color: var(--q-grey-5, #9e9e9e);
}

.file-links__main {
  min-width: 0;
}

.file-links__title-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.file-links__title {
  font-weight: 500;
  overflow-wrap: anywhere;
}

.file-links__missing-badge {
  font-size: 10px;
}

.file-links__assets {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;

  margin-top: 4px;
}

.file-links__asset {
  display: inline-flex;
  align-items: center;
  gap: 4px;

  max-width: 100%;

  padding: 2px 6px;

  border: 1px solid color-mix(in srgb, currentColor 18%, transparent);
  border-radius: 6px;

  font-size: 11px;
  line-height: 1.4;
}

.file-links__asset--missing {
  opacity: 0.55;
}

.file-links__asset-title {
  overflow: hidden;

  max-width: 220px;

  text-overflow: ellipsis;
  white-space: nowrap;
}

.file-links__asset-type {
  flex: 0 0 auto;

  opacity: 0.6;
}

.file-links__meta {
  margin-top: 4px;
}

.file-links__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;

  margin-top: 4px;
}

.file-links__tag {
  height: 20px;

  font-size: 10px;
}

.file-links__side {
  display: flex;
  align-items: center;
}

@media (max-width: 599px) {
  .file-links__asset-title {
    max-width: 140px;
  }
}

/* Desktop-Viewport-Fit: Karte endet oberhalb des Audio-Players; Liste scrollt intern. */
@media (min-width: 600px) {
  .file-links-page {
    height: calc(100dvh - var(--viewport-fit-top, 84px));
    min-height: 0 !important;
    overflow: hidden;
  }

  .file-links-page__card {
    display: flex;
    flex-direction: column;
    flex-wrap: nowrap;
    align-items: center;
    justify-content: flex-start;

    height: 100%;
    min-height: 0;
    box-sizing: border-box;
  }

  .file-links-page__card :deep(.wrapper-card__card) {
    display: flex;
    flex: 1 1 0;
    flex-direction: column;
    min-height: 0;
    overflow: hidden;
  }

  .file-links-page :deep(.wrapper-text-block) {
    display: flex;
    flex: 1 1 0;
    flex-direction: column;
    min-height: 0;
    box-sizing: border-box;
  }

  .file-links-page :deep(.library-layout) {
    flex: 1 1 0;
    height: auto;
    min-height: 0;
  }

  .file-links-page :deep(.library-layout__main) {
    min-height: 0;
    overflow-y: auto;
  }
}
</style>
