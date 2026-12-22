<template>
  <div class="title-variants-menu">
    <BtnWrapper
      class="title-variants-menu__trigger"
      :class="{'title-variants-menu__trigger--open': open}"
      square
      :size="24"
      icon="mdi-cog-outline"
      icon-size="16"
      :color="open ? 'primary' : undefined"
      :aria-label="triggerLabel"
      :aria-expanded="open"
      :disable="disabled"
      @click.stop="toggleMenu"
      @pointerdown.stop
    >
      <q-tooltip :delay="500">{{ triggerLabel }}</q-tooltip>

      <QMenuWrapper
        v-model="open"
        no-parent-event
        anchor="bottom right"
        self="top right"
        :offset="[0, 6]"
      >
        <template #header>
          <div class="title-variants-menu__header">
            <span class="title-variants-menu__heading">{{ heading }}</span>

            <BtnWrapper
              class="title-variants-menu__mode"
              square
              :size="24"
              :icon="listEditing ? 'mdi-visibility' : 'mdi-pencil-outline'"
              :color="listEditing ? 'primary' : undefined"
              :aria-label="listEditing
                ? 'Titel-Liste ansehen'
                : 'Titel-Liste bearbeiten'"
              :aria-pressed="listEditing"
              @click.stop="toggleListEditing"
            >
              <q-tooltip :delay="500">
                {{ listEditing ? 'Liste ansehen' : 'Liste bearbeiten' }}
              </q-tooltip>
            </BtnWrapper>
          </div>
        </template>

        <div class="title-variants-menu__content">
          <SortableList
            :model-value="draftItems"
            item-key="id"
            :unlocked="listEditing"
            :show-lock="false"
            :editable="false"
            :deletable="false"
            :confirm-delete="false"
            max-height="240px"
            empty-text="Keine Titel"
            @update:model-value="handleReorder"
          >
            <template #item="{item, index}">
              <div class="title-variants-menu__row">
                <q-input
                  v-if="listEditing"
                  :ref="element => setInputRef(item.id, element)"
                  class="title-variants-menu__input"
                  :model-value="item.text"
                  dense
                  outlined
                  hide-bottom-space
                  :maxlength="TITLE_MAX_LENGTH"
                  aria-label="Titel"
                  @update:model-value="updateItemText(item.id, $event)"
                  @blur="commitDraft"
                  @keydown.enter.prevent="commitDraft"
                />

                <span v-else class="title-variants-menu__text">
                  {{ item.text }}
                </span>

                <q-badge
                  v-if="index === 0"
                  class="title-variants-menu__main"
                  color="primary"
                  outline
                  label="Main"
                />
              </div>
            </template>

            <template #actions="{item}">
              <BtnWrapper
                v-if="listEditing"
                class="title-variants-menu__remove"
                square
                :size="24"
                icon="mdi-trash-can-outline"
                color="negative"
                aria-label="Titel entfernen"
                @click.stop="removeItem(item.id)"
              >
                <q-tooltip :delay="500">Titel entfernen</q-tooltip>
              </BtnWrapper>
            </template>
          </SortableList>

          <BtnWrapper
            v-if="listEditing"
            class="title-variants-menu__add"
            icon="mdi-plus"
            label="Titel hinzufügen"
            :size="28"
            :disable="!canAdd"
            @click.stop="addItem"
          />

          <div v-else class="title-variants-menu__hint">
            Klick auf den Titel am Node wechselt durch die Liste.
          </div>
        </div>
      </QMenuWrapper>
    </BtnWrapper>
  </div>
</template>

<script setup>
import {computed, nextTick, ref, watch} from 'vue'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import QMenuWrapper from '@/components/general/QMenuWrapper.vue'
import SortableList from '@/components/general/SortableList.vue'
import {
  MAX_TITLE_COUNT,
  TITLE_MAX_LENGTH,
  normalizeTitleList,
  normalizeTitleText
} from '@/utils/skilltree/titleVariants'

const props = defineProps({
  title: {
    type: String,
    default: ''
  },

  variants: {
    type: Array,
    default: () => []
  },

  disabled: {
    type: Boolean,
    default: false
  },

  heading: {
    type: String,
    default: 'Titel'
  }
})

const emit = defineEmits(['update'])

const open = ref(false)
const listEditing = ref(false)
const draftItems = ref([])
const inputRefs = new Map()
let lastCommittedTexts = []
let itemCounter = 0

const triggerLabel = computed(() => `${props.heading} verwalten`)

const canAdd = computed(
  () => draftItems.value.length < MAX_TITLE_COUNT
)

function nextItemId() {
  itemCounter += 1
  return `title-item-${itemCounter}`
}

function propsTitleList() {
  const variants = Array.isArray(props.variants) ? props.variants : []

  return normalizeTitleList(
    [props.title, ...variants],
    {fallback: props.title}
  )
}

function createItems(texts, existingItems = []) {
  const idsByKey = new Map()

  for (const item of existingItems) {
    const key = normalizeTitleText(item?.text).toLowerCase()

    if (key && !idsByKey.has(key)) {
      idsByKey.set(key, item.id)
    }
  }

  return texts.map(text => ({
    id: idsByKey.get(text.toLowerCase()) ?? nextItemId(),
    text
  }))
}

function resetFromProps() {
  const texts = propsTitleList()

  draftItems.value = createItems(texts)
  lastCommittedTexts = [...texts]
}

watch(
  () => [props.title, props.variants],
  () => {
    if (!open.value) {
      resetFromProps()
    }
  },
  {immediate: true, deep: true}
)

watch(open, visible => {
  if (visible) {
    listEditing.value = false
    resetFromProps()
    return
  }

  commitDraft()
})

/**
 * Übernimmt den lokalen Entwurf: leere Titel fallen raus, Duplikate
 * werden entfernt; wäre die Liste leer, bleibt der vorherige Stand.
 */
function commitDraft() {
  const previous = lastCommittedTexts.length
    ? lastCommittedTexts
    : propsTitleList()
  let list = normalizeTitleList(
    draftItems.value.map(item => item.text)
  )

  if (list.length === 0) {
    list = [...previous]
  }

  if (list.length === 0) {
    list = normalizeTitleList([props.title], {fallback: props.title})
  }

  const changed = JSON.stringify(list) !== JSON.stringify(previous)

  draftItems.value = createItems(list, draftItems.value)
  lastCommittedTexts = [...list]

  if (changed) {
    emit('update', [...list])
  }
}

function toggleMenu() {
  if (props.disabled) {
    return
  }

  open.value = !open.value
}

function toggleListEditing() {
  if (listEditing.value) {
    commitDraft()
  }

  listEditing.value = !listEditing.value
}

function setInputRef(itemId, element) {
  if (element) {
    inputRefs.set(itemId, element)
  } else {
    inputRefs.delete(itemId)
  }
}

function updateItemText(itemId, value) {
  draftItems.value = draftItems.value.map(item => (
    item.id === itemId
      ? {...item, text: String(value ?? '')}
      : item
  ))
}

function addItem() {
  if (!canAdd.value) {
    return
  }

  const id = nextItemId()

  draftItems.value = [
    ...draftItems.value,
    {id, text: ''}
  ]

  listEditing.value = true
  nextTick(() => inputRefs.get(id)?.focus?.())
}

function removeItem(itemId) {
  draftItems.value = draftItems.value.filter(item => item.id !== itemId)
  commitDraft()
}

function handleReorder(items) {
  if (!Array.isArray(items)) {
    return
  }

  draftItems.value = items
  commitDraft()
}
</script>

<style scoped lang="scss">
.title-variants-menu {
  display: flex;
  flex: 0 0 auto;
  margin-left: auto;
}

.title-variants-menu__trigger {
  opacity: 0.5;

  transition:
    opacity 0.15s ease,
    color 0.15s ease;
}

.title-variants-menu__trigger--open {
  opacity: 1;
}

.title-variants-menu__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;

  width: 100%;
}

.title-variants-menu__heading {
  font-size: 12px;
  font-weight: 700;

  opacity: 0.75;
}

.title-variants-menu__content {
  display: flex;
  flex-direction: column;
  gap: 8px;

  box-sizing: border-box;
  width: 280px;
  max-width: calc(100vw - 32px);
  padding: 8px;
}

.title-variants-menu__row {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 6px;

  min-width: 0;
}

.title-variants-menu__text {
  flex: 1;
  min-width: 0;

  overflow: hidden;

  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.title-variants-menu__input {
  flex: 1;
  min-width: 0;

  font-size: 12px;
}

.title-variants-menu__main {
  flex: 0 0 auto;

  font-size: 9px;
}

.title-variants-menu__add {
  align-self: flex-start;
}

.title-variants-menu__hint {
  font-size: 10px;
  line-height: 1.35;

  opacity: 0.55;
}
</style>
