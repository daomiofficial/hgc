<!--
  Gemeinsamer Inhalts-Editor für Modul-Items (`ContentItemsView`-Gegenstück).

  - Suche über `fileSearchService`/`FileSearchInput` (Video Library + Sources),
    Treffer antippen fügt beliebig viele Einträge hinzu.
  - Spruch/Text und Bild per URL hinzufügen.
  - Reihenfolge per VueDraggable, Entfernen je Eintrag.
  - Speichert erst auf „Speichern“ (Draft-Kopie im Dialog).
-->
<template>
  <DialogShell
    :model-value="modelValue"
    :title="title"
    :width="560"
    @update:model-value="value => emit('update:modelValue', value)"
  >
    <q-card-section class="content-editor q-pb-none">
      <FileSearchInput
        v-model="searchQuery"
        :types="['video', 'source']"
        :label="$t('Dailies.contentEditor.searchLabel')"
        :placeholder="$t('Dailies.contentEditor.searchPlaceholder')"
        icon="mdi-magnify"
        hide-bottom-space
        @select="addSearchResult"
      />

      <div class="content-editor__add-row">
        <BtnWrapper
          icon="mdi-format-quote-open"
          :label="$t('Dailies.contentEditor.addText')"
          color="primary"
          :size="32"
          @click="toggleAddForm('quote')"
        />

        <BtnWrapper
          icon="mdi-image-plus-outline"
          :label="$t('Dailies.contentEditor.addImage')"
          color="primary"
          :size="32"
          @click="toggleAddForm('image')"
        />
      </div>

      <div v-if="addMode === 'quote'" class="content-editor__form">
        <q-input
          v-model="quoteDraft"
          outlined
          dense
          autogrow
          type="textarea"
          :label="$t('Dailies.contentEditor.quoteLabel')"
          hide-bottom-space
        />

        <BtnWrapper
          icon="mdi-plus"
          :label="$t('Dailies.contentEditor.add')"
          color="primary"
          :size="32"
          :disable="!quoteDraft.trim()"
          @click="addQuote"
        />
      </div>

      <div v-else-if="addMode === 'image'" class="content-editor__form">
        <q-input
          v-model="imageUrlDraft"
          outlined
          dense
          :label="$t('Dailies.contentEditor.imageUrlLabel')"
          hide-bottom-space
        />

        <q-input
          v-model="imageTitleDraft"
          outlined
          dense
          :label="$t('Dailies.contentEditor.imageTitleLabel')"
          hide-bottom-space
        />

        <BtnWrapper
          icon="mdi-plus"
          :label="$t('Dailies.contentEditor.add')"
          color="primary"
          :size="32"
          :disable="!imageUrlDraft.trim()"
          @click="addImage"
        />
      </div>

      <div class="content-editor__list-head">
        {{ $t('Dailies.contentEditor.itemsCount', {count: draft.length}) }}
      </div>

      <VueDraggable
        v-model="draft"
        handle=".draggablehandle"
        class="content-editor__list"
      >
        <q-card
          v-for="item in draft"
          :key="item.id"
          flat
          bordered
          class="content-editor__row"
        >
          <q-icon
            class="draggablehandle cursor-pointer content-editor__drag"
            name="mdi-drag-horizontal-variant"
            size="18px"
          />

          <q-icon
            :name="kindIcon(item.kind)"
            size="16px"
            class="content-editor__kind-icon"
          />

          <div class="content-editor__row-body">
            <div class="content-editor__row-title">
              {{ item.title || item.url || item.mediaRef }}
            </div>

            <div class="content-editor__row-meta">
              {{ kindLabel(item.kind) }}
              <template v-if="item.subtitle"> · {{ item.subtitle }}</template>
            </div>
          </div>

          <BtnWrapper
            icon="mdi-delete-outline"
            color="negative"
            :size="28"
            :aria-label="$t('global.label.delete')"
            @click="removeItem(item.id)"
          >
            <q-tooltip :delay="500">{{ $t('global.label.delete') }}</q-tooltip>
          </BtnWrapper>
        </q-card>
      </VueDraggable>

      <div v-if="!draft.length" class="content-editor__empty">
        {{ $t('Dailies.contentEditor.empty') }}
      </div>
    </q-card-section>

    <template #actions>
      <BtnWrapper
        class="col q-py-sm"
        :label="$t('global.label.cancel')"
        :size="32"
        @click="emit('update:modelValue', false)"
      />

      <BtnWrapper
        class="col q-py-sm"
        color="primary"
        :label="$t('global.label.save')"
        :size="32"
        @click="save"
      />
    </template>
  </DialogShell>
</template>

<script setup>
import {nextTick, ref, watch} from 'vue'
import {useI18n} from 'vue-i18n'
import {VueDraggable} from 'vue-draggable-plus'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import DialogShell from '@/components/dialog/DialogShell.vue'
import FileSearchInput from '@/components/files/FileSearchInput.vue'

import {
  createContentItemFromSearchResult,
  createImageContentItem,
  createQuoteContentItem,
  normalizeContentItems
} from '@/data/dailies/contentItems'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  items: {
    type: Array,
    default: () => []
  },
  title: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['update:modelValue', 'save'])

const {t} = useI18n()

const draft = ref([])
const searchQuery = ref('')
const addMode = ref('')
const quoteDraft = ref('')
const imageUrlDraft = ref('')
const imageTitleDraft = ref('')

watch(
  () => props.modelValue,
  open => {
    if (!open) {
      return
    }

    draft.value = normalizeContentItems(
      JSON.parse(JSON.stringify(props.items ?? []))
    )
    searchQuery.value = ''
    addMode.value = ''
    quoteDraft.value = ''
    imageUrlDraft.value = ''
    imageTitleDraft.value = ''
  }
)

function kindIcon(kind) {
  switch (kind) {
    case 'quote':
      return 'mdi-format-quote-open'
    case 'video':
      return 'mdi-play-circle-outline'
    case 'image':
      return 'mdi-image-outline'
    case 'source':
      return 'mdi-link-variant'
    default:
      return 'mdi-text-box-outline'
  }
}

function kindLabel(kind) {
  return t(`Dailies.content.kinds.${kind}`)
}

function toggleAddForm(mode) {
  addMode.value = addMode.value === mode ? '' : mode
}

function hasDuplicate(item) {
  return draft.value.some(entry =>
    entry.kind === item.kind &&
    (
      (item.mediaRef && entry.mediaRef === item.mediaRef) ||
      (item.url && entry.url === item.url) ||
      (item.kind === 'quote' && entry.title === item.title)
    )
  )
}

function appendItem(item) {
  if (!item || hasDuplicate(item)) {
    return
  }

  draft.value = [...draft.value, item]
}

function addSearchResult(result) {
  appendItem(createContentItemFromSearchResult(result))

  nextTick(() => {
    searchQuery.value = ''
  })
}

function addQuote() {
  const item = createQuoteContentItem(quoteDraft.value)

  if (!item) {
    return
  }

  appendItem(item)
  quoteDraft.value = ''
  addMode.value = ''
}

function addImage() {
  const item = createImageContentItem(
    imageUrlDraft.value,
    imageTitleDraft.value
  )

  if (!item) {
    return
  }

  appendItem(item)
  imageUrlDraft.value = ''
  imageTitleDraft.value = ''
  addMode.value = ''
}

function removeItem(id) {
  draft.value = draft.value.filter(item => item.id !== id)
}

function save() {
  emit('save', normalizeContentItems(draft.value))
  emit('update:modelValue', false)
}
</script>

<style scoped lang="scss">
.content-editor {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.content-editor__add-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.content-editor__form {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: flex-start;
  padding: 8px;
  border: 1px solid color-mix(in srgb, currentColor 10%, transparent);
  border-radius: 8px;
}

.content-editor__list-head {
  margin-top: 4px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.65;
}

.content-editor__list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 280px;
  overflow-y: auto;
}

.content-editor__row {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px;
}

.content-editor__drag {
  flex: none;
  opacity: 0.55;
}

.content-editor__kind-icon {
  flex: none;
  color: var(--q-primary);
}

.content-editor__row-body {
  flex: 1 1 auto;
  min-width: 0;
}

.content-editor__row-title {
  overflow: hidden;
  font-size: 12px;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.content-editor__row-meta {
  overflow: hidden;
  font-size: 11px;
  opacity: 0.65;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.content-editor__empty {
  padding: 8px 0;
  font-size: 12px;
  opacity: 0.65;
}

@media (max-width: 600px) {
  .content-editor__list {
    max-height: 220px;
  }
}
</style>
